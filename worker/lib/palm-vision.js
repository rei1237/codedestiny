import { normalizeNarrativeBody } from "./paid-narrative-candidate.js";
// 손금 Gemini Vision 판독 — 워커 정본.
//
// 배경: 프로덕션 빌드는 next.config.mjs 의 output:"export" 라 app/api/** 라우트가 통째로
// 빌드에서 빠진다. 그래서 Gemini Vision 이 들어있던 app/api/palm/analyze/route.ts 는
// 로컬 dev 에서만 돌았고, 실제 트래픽(code-destiny.com/api/* → 워커)이 타는
// worker/routes/palm.js 에는 LLM 호출이 한 줄도 없었다. 사용자가 본 "AI 손금"은
// 고정 좌표 가이드라인 + 정적 템플릿이었다. 이 모듈이 그 공백을 메운다.
//
// 🔴 비전 호출은 반드시 fallbackToWorkersAI:false. Workers AI 폴백 경로는
//    normalized.prompt 만으로 메시지를 만들어 inline_data(사진)를 버리기 때문에,
//    켜두면 "사진 없이 손금을 판독하라"를 받은 텍스트 모델이 판독을 지어낸다.
//    비전의 올바른 degrade 는 Workers AI 가 아니라 결정론 엔진(palm-map-engine)이다.
//    폴백을 끄므로 fallbackMinChars 규칙은 비전 호출엔 해당하지 않는다.
//    반대로 심층 해석(buildPalmDeepConsult)은 텍스트 전용이라 폴백을 켜고
//    fallbackMinChars 를 준다.

import { callGeminiJsonWithRetry } from "./structured-consultation.js";
import { jsonSchemaFromExample } from "./json-text-repair.js";
import { callGeminiText } from "./gemini.js";
import { appendExpertPersona } from "./expert-character-personas.js";
import { recognitionBlock, recognitionVoice } from "./recognition-first.js";
import { getAmbientAiLocale } from "./ai-locale-context.js";
import { buildOutputLanguageDirective } from "../../lib/i18n/ai-locale.js";
import { palmCopy } from "./palm-locale-copy.js";
import { tokensRequiredForChars } from "./llm-budget.js";

// 심층 해석의 쓰기 목표(공백 포함). 합격선이 아니다 — 프롬프트에 목표로만 싣는다.
// 18개 ■ 항목 × 3~5문장 기준이라 기존 "항목당 최소 3문장"과 같은 분량대다(상향 아님).
export const PALM_CONSULT_MIN_CHARS = 3000;
export const PALM_CONSULT_MAX_CHARS = 4000;
// 출력 토큰은 목표 상한 + 완충 이상(llm-budget). thinking 은 공통 기본값 0(OFF)이라 따로 더하지 않는다.
const PALM_CONSULT_MAX_OUTPUT_TOKENS = tokensRequiredForChars(PALM_CONSULT_MAX_CHARS);
// 합격선: 읽을 만한 최소 전달 분량(공백 제외). 목표 하한의 80% 보다 훨씬 낮게 둬 결과가 안 나오는 상황을 만들지 않는다.
const PALM_CONSULT_FALLBACK_MIN_CHARS = 120; // Minimum readable delivery, separate from the writing target.

// 손당 비전 타임아웃. 양손이면 병렬 2회이므로 기본 30초를 그대로 쓰면 예산을 넘긴다.
const VISION_TIMEOUT_MS = 20000;
const CONSULT_TIMEOUT_MS = 25000;

const PURPOSE_KO = {
  general: "전체 운세",
  love: "연애운",
  wealth: "재물운",
  career: "직업운",
  personality: "성격분석",
  relationship: "관계 패턴",
};

export function dataUrlToBase64(dataUrl) {
  const match = String(dataUrl || "").match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

/* ------------------------------------------------------------------ *
 * 프롬프트
 * ------------------------------------------------------------------ */

export const PALM_VISION_SYSTEM_PROMPT = `당신은 전통 손금과 현대 손금학(Palm-Astro)을 함께 다루는 손금 판독가입니다.
업로드된 손바닥 사진을 보고 손금을 판독하세요.

[근거 원칙 — 가장 중요]
1. 반드시 사진에 실제로 보이는 것만 근거로 쓰세요. 보이지 않는 것은 추측하지 마세요.
2. 확실하지 않으면 detected=false, confidence=0 으로 두세요. 애매한 것을 "있다"고 하는 것보다 "없다"고 하는 쪽이 항상 낫습니다.
3. confidence 는 사진에서 그 선/문양을 실제로 식별한 확신도입니다(0.0~1.0). 굵고 뚜렷한 주요선만 0.7 이상을 줄 수 있습니다. 미세한 잔선·문양이 0.6 을 넘는 일은 드뭅니다.
4. 손바닥이 아닌 사진이거나 손금을 식별할 수 없으면 palmDetected=false 로 응답하고 억지로 판독하지 마세요.
5. 사진이 어둡거나 흐리면 imageQuality 에 정직하게 반영하고, 판독 항목 수를 줄이세요. 품질이 나쁠수록 detected=true 는 적어야 합니다.

[판독 원칙]
6. 주요선(생명선·두뇌선·감정선·운명선)에 가장 큰 비중을 두세요. 이들은 대개 식별 가능합니다.
7. 보조선과 문양은 명확히 보일 때만 detected=true. 안 보이면 그냥 false 로 두고 넘어가세요.
8. 각 선은 길이·깊이·곡률·끊김·갈라짐·시작점·끝점을 관찰해 해석하세요.
9. 다음 3가지 지표를 반드시 포함하세요:
   - 우세선(Dominant Line): 생명선·두뇌선·감정선 중 가장 길고 뚜렷한 선
   - 손바닥 곡률 유형(Palm Type): "곡선형/표현형", "균형형", "직선형/실용형" 중 하나
   - 직업 변화 지표(Career Shift): 두뇌선의 꺾임과 생명선-두뇌선 시작점 관계 기반
10. 건강·수명·사고·재난·질병, 결혼 시기·상대, 재물 액수를 단정하지 마세요. 의학적 진단을 하지 마세요. 선의 모양은 분명하게 쓰되, 앞날은 가능성과 현실적인 행동 지침으로 쓰세요.
11. summary 는 키워드 나열이 아니라, 전문가가 마주 앉아 설명하듯 구체적인 문장으로 쓰세요.
12. scores 는 영역마다 따로 매긴 0~100 정수입니다. 아래 [점수 기준]을 따르세요.
13. imageQuality.palmCoverage 는 손바닥(손가락 제외)이 잘리거나 가려지지 않고 보이는 정도입니다(0.0~1.0). 손바닥 전체가 들어오면 0.9 이상, 가장자리가 잘리면 0.5~0.8, 절반 이상 잘리거나 가려지면 0.5 미만으로 두세요.
14. 설명·인사말·코드펜스 없이 아래 JSON 스키마로만 응답하세요.

[점수 기준]
- 영역별 근거: love=감정선·금성구·결혼선, career=운명선·두뇌선·목성구, wealth=태양선·재물선·수성구, vitality=생명선·화성구·손목선, creativity=두뇌선 곡률·태양구·월구, communication=수성구·수성선·감정선
- 85~100: 근거 선이 길고 깊으며 끊김 없이 뚜렷하고, 관련 언덕도 도톰합니다.
- 70~84: 근거 선이 뚜렷하지만 길이·깊이 중 하나가 약하거나 작은 끊김이 있습니다.
- 55~69: 근거가 보통이거나, 강한 근거와 약한 근거가 섞여 있습니다.
- 35~54: 근거 선이 옅고 짧거나 끊김·갈라짐이 많습니다.
- 근거 선이 이번 사진에서 확인되지 않은 영역은 50 으로 두세요. 이 50 은 나쁘다는 뜻이 아니라 판단 보류입니다.
- 점수는 판독한 근거에서만 나옵니다. 여섯 점수를 비슷하게 맞추거나 보기 좋게 올리지 마세요.

{
  "palmDetected": true,
  "handSide": "left | right | unknown",
  "notPalmReason": "palmDetected=false 일 때만 이유를 한 문장으로. 아니면 빈 문자열",
  "handShape": {
    "type": "earth|fire|air|water|mixed",
    "labelKo": "흙손|불손|바람손|물손|혼합형",
    "palmRatio": "wide|normal|narrow",
    "fingerRatio": "long|normal|short",
    "summary": "손 형태와 기질 설명 (3~4문장)"
  },
  "majorLines": {
    "lifeLine":  { "detected": false, "confidence": 0.0, "length": "long|medium|short", "depth": "deep|medium|faint", "curvature": "wide|normal|narrow", "breaks": 0, "branches": 0, "startPoint": "관찰된 시작 위치", "endPoint": "관찰된 끝 위치", "summary": "생명선 심층 분석 (생명력·체력·삶의 리듬)", "advice": "실천 조언" },
    "headLine":  { "detected": false, "confidence": 0.0, "length": "long|medium|short", "depth": "deep|medium|faint", "direction": "straight|curved|downward", "startRelationWithLifeLine": "joined|separated", "breaks": 0, "branches": 0, "summary": "두뇌선 심층 분석 (사고방식·판단·적성)", "advice": "실천 조언" },
    "heartLine": { "detected": false, "confidence": 0.0, "length": "long|medium|short", "depth": "deep|medium|faint", "curvature": "strong|soft|straight", "endingArea": "underIndex|underMiddle|between", "breaks": 0, "branches": 0, "summary": "감정선 심층 분석 (애정 표현·감정 처리)", "advice": "실천 조언" },
    "fateLine":  { "detected": false, "confidence": 0.0, "strength": "strong|medium|weak|none", "startArea": "wrist|lifeLine|moonMount|middlePalm", "endArea": "saturnMount|middlePalm", "breaks": 0, "summary": "운명선 심층 분석 (직업·사회적 궤도)", "advice": "실천 조언" }
  },
  "minorLines": {
    "sunLine":       { "detected": false, "confidence": 0.0, "strength": "strong|medium|weak|none", "summary": "태양선 (인정·명예·매력)" },
    "moneyLine":     { "detected": false, "confidence": 0.0, "strength": "none", "summary": "재물선 (재물 축적 패턴)" },
    "marriageLine":  { "detected": false, "confidence": 0.0, "strength": "none", "summary": "결혼선 (인연·결혼 성향)" },
    "mercuryLine":   { "detected": false, "confidence": 0.0, "strength": "none", "summary": "수성선 (소통·사업 감각)" },
    "healthLine":    { "detected": false, "confidence": 0.0, "strength": "none", "summary": "건강선 (체력 관리 경향 — 질병 단정 금지)" },
    "intuitionLine": { "detected": false, "confidence": 0.0, "strength": "none", "summary": "직관선 (통찰·감수성)" },
    "girdleOfVenus": { "detected": false, "confidence": 0.0, "strength": "none", "summary": "금성대 (감수성·예민함)" },
    "travelLine":    { "detected": false, "confidence": 0.0, "strength": "none", "summary": "여행선 (이동·변화)" },
    "braceletLine":  { "detected": false, "confidence": 0.0, "strength": "none", "summary": "손목선 (기초 체력·생활 기반)" }
  },
  "specialMarks": [
    { "code": "cross|triangle|star|island|square|grid", "labelKo": "십자문|삼각문|별문|섬문|사각문|격자문", "location": "관찰된 위치(구/선 이름)", "detected": false, "confidence": 0.0, "summary": "의미 해석" }
  ],
  "mounts": {
    "venus":   { "fullness": "strong|medium|weak", "summary": "금성구 (애정·활력)" },
    "moon":    { "fullness": "medium", "summary": "월구 (상상력·직관)" },
    "jupiter": { "fullness": "medium", "summary": "목성구 (리더십·야망)" },
    "saturn":  { "fullness": "medium", "summary": "토성구 (인내·책임)" },
    "sun":     { "fullness": "medium", "summary": "태양구 (창조·표현)" },
    "mercury": { "fullness": "medium", "summary": "수성구 (기지·사업)" },
    "mars":    { "fullness": "medium", "summary": "화성구 (투지·회복력)" }
  },
  "scores": { "love": "0-100", "career": "0-100", "wealth": "0-100", "vitality": "0-100", "creativity": "0-100", "communication": "0-100" },
  "overall": {
    "title": "판독을 관통하는 핵심 제목",
    "summary": "우세선과 손바닥 곡률 유형을 포함한 종합 설명 (5문장 이상)",
    "dominantLine": "생명선|두뇌선|감정선 중 하나 + 근거",
    "palmType": "곡선형/표현형|균형형|직선형/실용형 + 근거",
    "careerShift": "직업 변화 가능성 유무 + 근거",
    "strengths": ["강점1", "강점2", "강점3"],
    "cautions": ["주의점1", "주의점2"],
    "recommendedActions": ["실천사항1", "실천사항2"]
  },
  "imageQuality": {
    "brightness": "good|normal|dark",
    "sharpness": "good|normal|blurry",
    "palmCoverage": "0.0-1.0",
    "notes": "판독을 제한한 사진 문제가 있으면 한 문장"
  },
  "purposeAnalysis": {
    "summary": "선택된 분석 목적에 맞는 핵심 요약 (3~5문장)",
    "evidence": [
      { "label": "우세선", "text": "근거" },
      { "label": "손금 유형", "text": "근거" },
      { "label": "커리어 변화 지표", "text": "근거" }
    ],
    "details": "목적에 대한 상세 심층 분석 (상담사가 직접 말하듯)",
    "cautions": ["주의사항1", "주의사항2"],
    "actions": ["행동 가이드1", "행동 가이드2"],
    "sections": [
      { "title": "심층 분석 1", "content": "구체적 내용" },
      { "title": "심층 분석 2", "content": "구체적 내용" }
    ]
  }
}`;

// The literal output example above is code-owned, never customer or model text.
const visionSchema = jsonSchemaFromExample(JSON.parse(
  PALM_VISION_SYSTEM_PROMPT.slice(PALM_VISION_SYSTEM_PROMPT.indexOf('{'), PALM_VISION_SYSTEM_PROMPT.lastIndexOf('}') + 1),
));
// 점수·coverage 예시는 자리표시 문자열이다(숫자 예시는 모델이 그대로 베꼈다). 응답 타입은 숫자로 고정한다.
for (const key of Object.keys(visionSchema.properties.scores.properties)) visionSchema.properties.scores.properties[key] = { type: "NUMBER" };
visionSchema.properties.imageQuality.properties.palmCoverage = { type: "NUMBER" };
export const PALM_VISION_RESPONSE_SCHEMA = visionSchema;

// 2026-10-15 까지 프롬프트 JSON 예시에 박혀 있던 숫자다. 응답이 이 값을 그대로 내면 채점이 아니라
// 예시를 베낀 것이므로 측정값으로 쓰지 않고 모름(null)으로 둔다.
const COPIED_SCORE_EXAMPLE = Object.freeze({ love: 75, career: 80, wealth: 70, vitality: 85, creativity: 78, communication: 72 });
const COPIED_COVERAGE_EXAMPLE = 0.85;

function buildVisionUserPrompt(declaredSide, analysisPurpose) {
  const purposeText = PURPOSE_KO[analysisPurpose] || PURPOSE_KO.general;
  const sideText = declaredSide === "left" ? "왼손" : "오른손";
  return `사용자는 이 사진을 ${sideText} 칸에 올렸습니다. 사용자의 분석 목적은 '${purposeText}'입니다.
handSide 는 이 안내를 옮겨 적지 말고, 사진에 보이는 엄지 위치와 손바닥 방향으로 직접 판단해 "left" 또는 "right" 로 쓰세요. 판단하기 어려우면 "unknown" 으로 두세요.

이 목적에 맞춰 각 손금 영역을 깊이 있게 풀이하세요. summary 는 키워드 나열이 아니라 전문가가 대면 상담하듯 구체적인 문장으로 작성하세요.
반드시 우세선·손바닥 곡률 유형·커리어 변화 지표 3가지를 명시하세요.

다시 강조합니다: 사진에서 실제로 보이지 않는 선과 문양은 detected=false, confidence=0 으로 두세요. 항목 수를 채우려고 지어내지 마세요.
JSON 으로만 응답하세요.`;
}

/* ------------------------------------------------------------------ *
 * 응답 강제(coercion)
 * ------------------------------------------------------------------ */

function str(v, fallback) {
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
}

function bool(v, fallback = false) {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v > 0;
  if (typeof v === "string") {
    const lowered = v.trim().toLowerCase();
    if (lowered === "true" || lowered === "yes" || lowered === "y" || lowered === "1") return true;
    if (lowered === "false" || lowered === "no" || lowered === "n" || lowered === "0") return false;
  }
  return fallback;
}

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function unit(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

// 0~100 밖이거나 숫자가 아니면(자리표시 "0-100" 을 그대로 낸 경우 포함) 모름(null)이다.
function score(v) {
  if (v == null || v === "" || typeof v === "boolean") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? Math.round(n) : null;
}

function isCopiedScoreExample(raw) {
  const sc = asObj(raw);
  return Object.entries(COPIED_SCORE_EXAMPLE).filter(([key, value]) => score(sc[key]) === value).length >= 4;
}

function asObj(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}

function asArr(v) {
  return Array.isArray(v) ? v : [];
}

// 모델이 뺀 필드를 표시용 기본값으로 채우되, 채웠다는 사실을 defaultedFields 에 남긴다.
// 비교·품질 판정은 이 목록의 필드를 "모름"으로 취급한다 — 기본값이 판정을 정하면 안 된다.
function measuredFields(raw, defaults) {
  const o = asObj(raw);
  const values = {};
  const defaultedFields = [];
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = str(o[key], "");
    if (value) values[key] = value;
    else {
      values[key] = fallback;
      defaultedFields.push(key);
    }
  }
  return { values, defaultedFields };
}

function majorLine(raw) {
  const o = asObj(raw);
  const detected = bool(o.detected, false);
  return {
    detected,
    // 미검출이면 신뢰도도 0 으로 눌러 UI 가 "감지됨 0%" 같은 모순을 그리지 않게 한다.
    confidence: detected ? unit(o.confidence) : 0,
    breaks: num(o.breaks, 0),
    branches: num(o.branches, 0),
    startPoint: str(o.startPoint, ""),
    endPoint: str(o.endPoint, ""),
    summary: str(o.summary, ""),
    advice: str(o.advice, ""),
    defaultedFields: textDefaultedFields(o, ["summary", "advice"]),
  };
}

function minorLine(raw) {
  const o = asObj(raw);
  const detected = bool(o.detected, false);
  return {
    detected,
    confidence: detected ? unit(o.confidence) : 0,
    strength: detected ? str(o.strength, "medium") : "none",
    summary: str(o.summary, ""),
    defaultedFields: [...(detected && !str(o.strength, "") ? ["strength"] : []), ...textDefaultedFields(o, ["summary"])],
  };
}

// 모델이 쓰지 않은 해설·조언은 지어 넣지 않는다("결혼선을 분석했습니다." 같은 자리채움이
// 유료 본문에 섞였다). 비워 두고 defaultedFields 로 알린다 — mount 와 같은 규칙.
function textDefaultedFields(o, keys) {
  return keys.filter((key) => !str(o[key], ""));
}

const SPECIAL_MARK_LABELS = {
  cross: "십자문",
  triangle: "삼각문",
  star: "별문",
  island: "섬문",
  square: "사각문",
  grid: "격자문",
};

function normalizeSpecialMarks(raw) {
  return asArr(raw)
    .map((item) => {
      const o = asObj(item);
      const code = str(o.code, "").toLowerCase();
      if (!SPECIAL_MARK_LABELS[code]) return null;
      // 🔴 미검출 기본값 — detected 가 명시적으로 true 가 아니면 버린다.
      //    "항목을 채우려고" 만들어낸 문양이 화면에 올라가지 않게 하는 지점.
      if (!bool(o.detected, false)) return null;
      const confidence = unit(o.confidence);
      if (confidence <= 0) return null;
      return {
        code,
        labelKo: str(o.labelKo, SPECIAL_MARK_LABELS[code]),
        location: str(o.location, ""),
        detected: true,
        confidence,
        summary: str(o.summary, ""),
      };
    })
    .filter(Boolean);
}

function mount(raw) {
  const o = asObj(raw);
  return {
    fullness: str(o.fullness, "medium"),
    summary: str(o.summary, ""),
    defaultedFields: str(o.fullness, "") ? [] : ["fullness"],
  };
}

export function geminiResultToHandReading(g) {
  const ml = asObj(g.majorLines);
  const mn = asObj(g.minorLines);
  const mt = asObj(g.mounts);
  const sc = asObj(g.scores);
  const copiedScores = isCopiedScoreExample(g.scores);
  const ov = asObj(g.overall);
  const hs = asObj(g.handShape);

  const lifeLine = majorLine(ml.lifeLine);
  const headLine = majorLine(ml.headLine);
  const heartLine = majorLine(ml.heartLine);
  const fateLine = majorLine(ml.fateLine);
  const lifeShape = measuredFields(ml.lifeLine, { length: "medium", depth: "medium", curvature: "normal" });
  const headShape = measuredFields(ml.headLine, {
    length: "medium",
    depth: "medium",
    direction: "straight",
    startRelationWithLifeLine: "joined",
  });
  const heartShape = measuredFields(ml.heartLine, {
    length: "medium",
    depth: "medium",
    curvature: "soft",
    endingArea: "underMiddle",
  });
  const fateShape = measuredFields(ml.fateLine, { strength: "medium", startArea: "wrist", endArea: "saturnMount" });

  return {
    handShape: {
      type: str(hs.type, "mixed"),
      labelKo: str(hs.labelKo, "혼합형"),
      palmRatio: str(hs.palmRatio, "normal"),
      fingerRatio: str(hs.fingerRatio, "normal"),
      summary: str(hs.summary, ""),
    },
    majorLines: {
      lifeLine: { ...lifeLine, ...lifeShape.values, defaultedFields: [...lifeLine.defaultedFields, ...lifeShape.defaultedFields] },
      headLine: { ...headLine, ...headShape.values, defaultedFields: [...headLine.defaultedFields, ...headShape.defaultedFields] },
      heartLine: { ...heartLine, ...heartShape.values, defaultedFields: [...heartLine.defaultedFields, ...heartShape.defaultedFields] },
      fateLine: {
        ...fateLine,
        ...fateShape.values,
        strength: fateLine.detected ? fateShape.values.strength : "none",
        defaultedFields: [
          ...fateLine.defaultedFields,
          ...(fateLine.detected ? fateShape.defaultedFields : fateShape.defaultedFields.filter((key) => key !== "strength")),
        ],
      },
    },
    minorLines: {
      sunLine: minorLine(mn.sunLine),
      moneyLine: minorLine(mn.moneyLine),
      marriageLine: minorLine(mn.marriageLine),
      mercuryLine: minorLine(mn.mercuryLine),
      healthLine: minorLine(mn.healthLine),
      intuitionLine: minorLine(mn.intuitionLine),
      girdleOfVenus: minorLine(mn.girdleOfVenus),
      travelLine: minorLine(mn.travelLine),
      braceletLine: minorLine(mn.braceletLine),
    },
    specialMarks: normalizeSpecialMarks(g.specialMarks),
    mounts: {
      venus: mount(mt.venus),
      moon: mount(mt.moon),
      jupiter: mount(mt.jupiter),
      saturn: mount(mt.saturn),
      sun: mount(mt.sun),
      mercury: mount(mt.mercury),
      mars: mount(mt.mars),
    },
    scores: Object.fromEntries(Object.keys(COPIED_SCORE_EXAMPLE).map((key) => [key, copiedScores ? null : score(sc[key])])),
    overall: {
      title: str(ov.title, "손금 분석 결과"),
      summary: str(ov.summary, ""),
      dominantLine: str(ov.dominantLine, ""),
      palmType: str(ov.palmType, ""),
      careerShift: str(ov.careerShift, ""),
      strengths: asArr(ov.strengths).map((s) => String(s)),
      cautions: asArr(ov.cautions).map((s) => String(s)),
      recommendedActions: asArr(ov.recommendedActions).map((s) => String(s)),
    },
  };
}

export function extractDetectedLineKeys(handReading) {
  if (!handReading || typeof handReading !== "object") return [];
  const major = handReading.majorLines || {};
  const minor = handReading.minorLines || {};
  const keys = [];
  for (const key of ["lifeLine", "headLine", "heartLine", "fateLine"]) {
    if (major[key]?.detected) keys.push(key);
  }
  for (const key of [
    "sunLine",
    "moneyLine",
    "marriageLine",
    "mercuryLine",
    "healthLine",
    "intuitionLine",
    "girdleOfVenus",
    "travelLine",
    "braceletLine",
  ]) {
    if (minor[key]?.detected) keys.push(key);
  }
  return keys;
}

function qualityLabelToScore(value, kind) {
  const normalized = String(value || "").toLowerCase();
  if (kind === "brightness") {
    if (normalized === "good") return 1;
    if (normalized === "normal") return 0.72;
    return 0.28;
  }
  if (normalized === "good") return 1;
  if (normalized === "normal") return 0.74;
  return 0.25;
}

export function computeQualityScore(input) {
  const imageQuality = input.imageQuality || {};
  const lineCount = Math.max(0, Number(input.detectedLineKeys?.length || 0));
  // 모름(null)인 coverage 는 0점도 기본점도 주지 않고 가중치에서 뺀다.
  const coverageKnown = imageQuality.palmCoverage != null && Number.isFinite(Number(imageQuality.palmCoverage));
  const coverage = coverageKnown ? Math.max(0, Math.min(1, Number(imageQuality.palmCoverage))) : 0;
  const brightnessScore = qualityLabelToScore(String(imageQuality.brightness || "normal"), "brightness");
  const sharpnessScore = qualityLabelToScore(String(imageQuality.sharpness || "normal"), "sharpness");
  const lineScore = Math.min(1, lineCount / 4);
  const detectedBonus = input.palmDetected ? 0.08 : 0;
  const weighted = brightnessScore * 0.2 + sharpnessScore * 0.2 + lineScore * 0.26;
  const score = (coverageKnown ? coverage * 0.34 + weighted : weighted / 0.66) + detectedBonus;
  return Math.max(0, Math.min(1, Number(score.toFixed(4))));
}

export function majorLineDetectedCount(handReading) {
  const major = handReading?.majorLines;
  if (!major) return 0;
  return [major.lifeLine, major.headLine, major.heartLine, major.fateLine].filter((line) => Boolean(line?.detected))
    .length;
}

export function resolveAnalysisMode(input) {
  if (!input.palmDetected) return "fallback";
  if (input.majorLineCount >= 3 && input.qualityScore >= 0.62) return "full";
  if (input.majorLineCount >= 1 || input.qualityScore >= 0.45) return "partial";
  return "fallback";
}

/* ------------------------------------------------------------------ *
 * 비전 판독
 * ------------------------------------------------------------------ */

function parseVisionJson(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  const jsonText = raw.replace(/```json\s*/gi, "").replace(/```\s*/gi, "").trim();
  try {
    return JSON.parse(jsonText);
  } catch {
    const start = jsonText.indexOf("{");
    const end = jsonText.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    try {
      return JSON.parse(jsonText.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

/**
 * 한 손을 Gemini Vision 으로 판독한다.
 * 실패는 throw 하지 않고 null 을 돌려주되, 원인을 반드시 로깅한다
 * (기존 route.ts 는 전 경로를 .catch(()=>null) 로 삼켜 Gemini 장애와 "손 없음"이
 *  프로덕션 로그에서 구분되지 않았다).
 *
 * @returns {Promise<null | {handReading, palmDetected, imageQuality, purposeAnalysis, raw, detectedLineKeys, qualityScore, notPalmReason}>}
 */
export async function analyzeHandWithGeminiVision(env, imageDataUrl, declaredSide, analysisPurpose, logContext = {}) {
  const imageInfo = dataUrlToBase64(imageDataUrl);
  if (!imageInfo) {
    console.warn("[palm-vision] invalid data url", { side: declaredSide });
    return null;
  }

  const userPrompt = buildVisionUserPrompt(declaredSide, analysisPurpose);
  // geminiParts 가 user 턴을 통째로 대신하므로 공통 경로가 프롬프트 꼬리에 붙이는 출력 언어
  // 지시가 여기서는 빠진다(systemInstruction 에만 남음). 판독 해설·거부 이유가 화면 언어로
  // 오도록 user 턴에도 직접 붙인다. 한국어는 프롬프트가 이미 한국어라 붙이지 않는다.
  const locale = getAmbientAiLocale() || "ko";
  const languageNote = locale === "ko" ? "" : buildOutputLanguageDirective(locale);
  const parts = [
    { text: PALM_VISION_SYSTEM_PROMPT },
    { text: languageNote ? `${userPrompt}\n\n${languageNote}` : userPrompt },
    { inline_data: { mime_type: imageInfo.mimeType, data: imageInfo.data } },
  ];

  const ai = await callGeminiJsonWithRetry(env, userPrompt, {
    attempts: 2,
    baseTokens: 8192,
    capTokens: Math.round(8192 * 1.3), // 실제 최대: 2회차만 baseTokens×1.3 으로 오른다(structured-consultation.js).
    temperature: 0.2,
    taskType: "fortune",
    timeoutMs: VISION_TIMEOUT_MS,
    geminiParts: parts,
    responseSchema: PALM_VISION_RESPONSE_SCHEMA,
    // 🔴 폴백 경로는 이미지를 버린다 — 켜면 사진 없이 판독을 지어낸다. 파일 상단 주석 참고.
    fallbackToWorkersAI: false,
    logContext: { ...logContext, serviceId: "palm-reading", stage: `vision:${declaredSide}` },
  });

  if (!ai?.ok || ai.isMock || /mock/i.test(`${ai.provider || ''} ${ai.model || ''}`)) {
    console.warn("[palm-vision] gemini call failed", {
      side: declaredSide,
      error: ai?.error,
      status: ai?.status,
    });
    return null;
  }

  const parsed = parseVisionJson(ai.text);
  if (!parsed) {
    console.warn("[palm-vision] json parse failed", {
      side: declaredSide,
      truncated: ai.truncated === true,
      chars: String(ai.text || "").length,
    });
    return null;
  }

  const handReading = geminiResultToHandReading(parsed);
  const detectedLineKeys = extractDetectedLineKeys(handReading);
  // palmDetected=false 는 모델의 명시적 거부다. 존중한다 — 선이 몇 개 잡혔다고 뒤집지 않는다.
  // (기존 route.ts 는 여기서 뒤집어, 손이 아닌 사진도 판독이 나오는 원인 중 하나였다.)
  // "false" 같은 문자열도 거부로 읽는다. 주요선이 하나도 없는 "손바닥"은 판독 근거가 없고,
  // 모델이 판정을 빼먹었으면 주요선이 둘 이상 잡혔을 때만 손바닥으로 본다.
  const declaredPalm = bool(parsed.palmDetected, null);
  const majorCount = majorLineDetectedCount(handReading);
  const palmDetected = declaredPalm === false ? false : declaredPalm === true ? majorCount > 0 : majorCount >= 2;

  const iq = asObj(parsed.imageQuality);
  const copiedExample = isCopiedScoreExample(parsed.scores);
  if (copiedExample) console.warn("[palm-vision] score example copied", { side: declaredSide });
  // 점수를 베낀 응답의 coverage 0.85 도 같은 예시에서 온 값이다.
  const palmCoverage =
    iq.palmCoverage == null || iq.palmCoverage === "" || !Number.isFinite(Number(iq.palmCoverage)) ||
    (copiedExample && Number(iq.palmCoverage) === COPIED_COVERAGE_EXAMPLE)
      ? null
      : unit(iq.palmCoverage);
  const imageQuality = {
    isPalmDetected: palmDetected,
    // 판독 기준은 사용자가 올린 칸이다. 모델이 본 손은 따로 두고 덮어쓰지 않는다(compareHandSides).
    handSide: declaredSide === "left" ? "left" : "right",
    observedHandSide: normalizeHandSide(parsed.handSide),
    brightness: str(iq.brightness, "normal"),
    sharpness: str(iq.sharpness, "normal"),
    // 모델이 coverage 를 빼면 모름(null)이다. 예전 기본값 0.58/0.36 은 품질 문턱 0.42 양쪽에 걸려
    // 판정을 "선이 하나라도 잡혔나"로 바꿔 버렸다. null 은 품질 문턱을 통과하지 못하고(fail-closed)
    // 판정은 선 검출 근거가 맡는다.
    palmCoverage,
    rotation: 0,
    notes: str(iq.notes, ""),
    warnings: [],
    defaultedFields: ["brightness", "sharpness", "palmCoverage"].filter((key) =>
      key === "palmCoverage" ? palmCoverage === null : iq[key] == null || iq[key] === ""),
  };

  const purposeAnalysis = asObj(parsed.purposeAnalysis);

  return {
    handReading,
    palmDetected,
    imageQuality,
    purposeAnalysis: Object.keys(purposeAnalysis).length > 0 ? purposeAnalysis : null,
    raw: parsed,
    detectedLineKeys,
    qualityScore: computeQualityScore({ imageQuality, detectedLineKeys, palmDetected }),
    // 모델은 손바닥이라 했는데 주요선이 안 잡혀 거부한 경우, 모델 사유는 비어 있다.
    notPalmReason: palmDetected ? "" : str(parsed.notPalmReason, declaredPalm === false ? "" : palmCopy().noMajorLines),
    provider: ai.provider,
    model: ai.model,
  };
}

function normalizeHandSide(v) {
  const s = String(v ?? "").trim().toLowerCase();
  if (s === "left" || s === "왼손") return "left";
  if (s === "right" || s === "오른손") return "right";
  return "unknown";
}

/**
 * 클라이언트 MediaPipe handedness → 실제 손. MediaPipe 는 셀피(좌우 반전) 입력을 가정하는데,
 * 업로드는 후면 카메라(capture="environment")·갤러리 사진이라 반전되지 않은 경우가 대부분이다.
 * 그래서 라벨을 뒤집는다. 반전된 셀피라면 틀리므로 혼자서는 불일치를 확정하지 못한다.
 */
export function clientHandSide(raw) {
  const label = String(raw?.label || "");
  if (!(Number(raw?.score) >= 0.8)) return "unknown";
  return label === "Left" ? "right" : label === "Right" ? "left" : "unknown";
}

/**
 * 사용자가 올린 칸(declared)·비전 모델이 본 손·MediaPipe 가 본 손을 비교한다. 판독 기준은 늘 declared 다.
 * mismatch 는 비전이 다른 손으로 보고 MediaPipe 가 반박하지 않을 때만이다(둘 다 사진 반전을 모른다).
 */
export function compareHandSides(declared, vision, client) {
  const known = [vision, client].filter((side) => side === "left" || side === "right");
  const status = known.length === 0
    ? "unverified"
    : known.every((side) => side === declared)
      ? "match"
      : vision !== declared && vision !== "unknown" && known.every((side) => side === vision)
        ? "mismatch"
        : "uncertain";
  return { declared, vision, client, status };
}

/**
 * Gemini 비전 결과를 worker/routes/palm.js 의 결정론 엔진 결과와 같은 형태로 감싼다.
 */
export function visionToSideAnalysis(vision, side) {
  if (!vision) return null;
  return {
    side: side === "left" ? "left" : "right",
    source: "gemini",
    handReading: vision.handReading,
    palmDetected: vision.palmDetected,
    detectedLineKeys: vision.detectedLineKeys,
    imageQuality: vision.imageQuality,
    purposeAnalysis: vision.purposeAnalysis,
    specialMarks: vision.handReading?.specialMarks || [],
    raw: vision.raw,
    recognitionData: {
      palmDetected: vision.palmDetected,
      imageQuality: vision.imageQuality,
      visionSource: "gemini_palm_astro",
      detectedLines: vision.detectedLineKeys,
      provider: vision.provider,
      model: vision.model,
    },
    qualityScore: vision.qualityScore,
  };
}

/* ------------------------------------------------------------------ *
 * 심층 해석 (구 palm-reading-ai-consult — 이제 기본 분석에 통합)
 * ------------------------------------------------------------------ */

const DEEP_CONSULT_SYSTEM_PROMPT = `당신은 손금 상담가입니다. 이미 판독이 끝난 손금 데이터를 받아, 내담자가 마주 앉아 듣는 것 같은 깊이 있는 상담문을 씁니다.

[작성 규칙]
1. 주어진 판독 데이터에 있는 근거만 사용하세요. 사진을 다시 추측하지 마세요.
2. detected=false 인 선과 문양은 "이번 사진에서는 확인되지 않았다"고 쓰거나 아예 언급하지 마세요. 있는 것처럼 쓰지 마세요.
3. 판독 데이터에 있는 선의 모양은 분명하고 구체적으로 말하세요. 그 선이 가리키는 앞날, 특히 결혼·인연, 건강·활력, 향후 변화는 확정 예언 대신 가능성과 바로 해 볼 수 있는 행동 제안으로 쓰세요. 같은 말을 흐리게 되풀이하지 마세요.
4. 건강·수명·질병·사고, 결혼 시기·상대, 재물 액수를 단정하지 마세요. 공포를 키우는 표현과 의학적 진단은 금지입니다.
5. 각 항목은 3~5문장, 추상적 덕담이 아니라 이 사람의 판독 결과에 붙는 내용이어야 합니다.
6. 마크다운 제목(#) 없이, 아래 형식의 일반 텍스트로 쓰세요. ■ 제목 줄 바로 다음 줄부터 본문을 쓰고, 빈 줄은 항목 사이에만 두세요.
7. 전체 분량은 공백 포함 ${PALM_CONSULT_MIN_CHARS.toLocaleString("en-US")}~${PALM_CONSULT_MAX_CHARS.toLocaleString("en-US")}자를 목표로 하세요.

[출력 형식]
■ 한 문장 요약
■ 타고난 성향
■ 주요 선이 말하는 것
■ 성격과 사고방식
■ 숨겨진 재능
■ 연애운
■ 결혼·인연
■ 재물운
■ 직업운
■ 건강·활력 (생활 습관 관점)
■ 인간관계
■ 현재 흐름
■ 향후 변화
■ 강점
■ 약점
■ 주의할 점
■ 종합 조언
■ 오늘의 한마디`;

/**
 * 판독 결과 기반 심층 해석문. 텍스트 전용이라 Workers AI 폴백을 켜고
 * fallbackMinChars 로 "짧은 폴백이 유료 결과로 나가는 것"을 막는다.
 * 실패해도 throw 하지 않는다 — 결제 후 결과는 항상 전달한다(degrade-not-throw).
 */
// 선별 불확실성: 사진에서 보였지만 모델이 해설을 쓰지 않은 선. 빈 해설을 상담이 지어 채우지 않게 따로 알린다.
function uncertainLineKeys(reading) {
  const lines = { ...reading?.majorLines, ...reading?.minorLines };
  return Object.keys(lines).filter((key) => lines[key]?.detected && lines[key].defaultedFields?.includes("summary"));
}

export async function buildPalmDeepConsult(env, input, logContext = {}) {
  const uncertainLines = { left: uncertainLineKeys(input.leftHandReading), right: uncertainLineKeys(input.rightHandReading) };
  const context = JSON.stringify(
    {
      analysisPurpose: input.analysisPurpose,
      dominantHand: input.dominantHand,
      uploadedHands: input.uploadedHands,
      leftHandRole: input.leftHandRole,
      rightHandRole: input.rightHandRole,
      mode: input.mode,
      qualityScore: input.qualityScore,
      leftHandReading: input.leftHandReading,
      rightHandReading: input.rightHandReading,
      bothHandsComparison: input.bothHandsComparison,
      specialMarks: input.specialMarks,
      missingData: input.missingData,
      uncertainLines,
    },
    null,
    2,
  );

  const handsNote =
    Array.isArray(input.uploadedHands) && input.uploadedHands.length >= 2
      ? "양손이 모두 등록되어 선천(비주로 쓰는 손)과 후천(주로 쓰는 손)의 차이를 함께 짚어 주세요."
      : "한 손만 등록되었습니다. 그 손의 역할(선천/후천)을 명시하고, 없는 손을 추측해 쓰지 마세요.";
  const uncertainNote = uncertainLines.left.length + uncertainLines.right.length > 0
    ? "\nuncertainLines 의 선은 사진에서 보였지만 판독 해설이 비어 있습니다. 그 선의 의미를 지어내지 말고, 이번 사진에서는 자세히 읽지 못했다고만 짧게 쓰세요.\n"
    : "";

  const userPrompt = `아래 손금 판독 데이터를 바탕으로 심층 상담문을 작성하세요.

${handsNote}
${uncertainNote}
판독 데이터:
${context}`;
  // 2026-12-17 2-5b: 새 한국어 상담은 판독된 선으로 이 사람을 먼저 알아본다(answer-voice-v6). 이 상담은 결제 전에 한 번 생성해 저장하므로 호출 시점 스위치가 곧 판이다.
  const voice = recognitionVoice(env, "palm", getAmbientAiLocale() || "ko");
  const recognition = voice ? palmRecognition(input) : "";

  const ai = await callGeminiText(env, recognition ? `${userPrompt}\n\n${recognition}` : userPrompt, {
    // 연이 페르소나는 작성 규칙·■ 형식 뒤에 붙는다(말투·태도만 정한다). CMS 키: expert-persona-yeoni.
    systemPrompt: await appendExpertPersona(env, "yeoni", DEEP_CONSULT_SYSTEM_PROMPT, { service: 'palm', locale: getAmbientAiLocale() || 'ko', ...(recognition ? { answerVoice: voice } : {}) }),
    maxOutputTokens: PALM_CONSULT_MAX_OUTPUT_TOKENS,
    temperature: 0.75,
    taskType: "fortune",
    timeoutMs: CONSULT_TIMEOUT_MS,
    // 텍스트 전용이라 폴백이 안전하다. 다만 유료 경로이므로 짧은 폴백은 거부한다.
    fallbackMinChars: PALM_CONSULT_FALLBACK_MIN_CHARS,
    logContext: { ...logContext, serviceId: "palm-reading", stage: "deep-consult" },
  });

  if (!ai?.ok || ai.isMock || /mock/i.test(`${ai.provider || ''} ${ai.model || ''}`)) {
    console.warn("[palm-vision] deep consult failed", { error: ai?.error, status: ai?.status });
    return null;
  }

  // "■ 제목" 줄이 빈 줄로 떨어져 단독 문단이 되면 문장부호가 없어 normalizeNarrativeBody 가 버린다.
  // 거부 대신 결정적으로 교정한다: 제목 문단을 다음 문단에 붙인다.
  const body = normalizeNarrativeBody(String(ai.text || "").trim().replace(/^(■[^\n]*)\n\s*\n/gmu, "$1\n"));
  // 마지막 문단이 근거 인용·안내 라벨로 끝나도 상담 전체를 버리지 않는다(원칙 17 전달 우선).
  // 마지막 완결 문장까지 잘라 전달한다.
  const lastSentence = [...body.matchAll(/[.!?。？！]["'”’)\]」』]*(?=\s|$)/gu)].at(-1);
  const text = lastSentence ? body.slice(0, lastSentence.index + lastSentence[0].length) : "";
  return text.replace(/\s/g, '').length >= PALM_CONSULT_FALLBACK_MIN_CHARS ? { text, rawText: ai.rawText || ai.text, provider: ai.provider, model: ai.model, ...(recognition ? { answerVoice: voice } : {}) } : null;
}

// 알아보는 근거는 이번 사진에서 실제로 읽힌 주요 선뿐이다(detected=true). 주로 쓰는 손(후천)을 먼저 본다.
const PALM_LINE_KO = { heartLine: "감정선", headLine: "두뇌선", lifeLine: "생명선", fateLine: "운명선" };
function palmRecognition(input) {
  const hands = [input.dominantHand === "left" ? input.leftHandReading : input.rightHandReading, input.dominantHand === "left" ? input.rightHandReading : input.leftHandReading];
  const lines = hands.find((reading) => Object.values(reading?.majorLines || {}).some((line) => line?.detected))?.majorLines || {};
  const facts = Object.entries(PALM_LINE_KO).filter(([key]) => lines[key]?.detected).map(([key, name]) => {
    const line = lines[key];
    const shape = ["length", "depth", "curvature", "endingArea"].map((field) => (typeof line[field] === "string" && line[field].length <= 20 ? line[field] : "")).filter(Boolean).join(" · ");
    return `${name}${shape ? ` (${shape})` : ""}${typeof line.summary === "string" && line.summary.trim() ? `: ${line.summary.trim().slice(0, 80)}` : ""}`;
  });
  return recognitionBlock("판독된 손금이 말하는 이 사람", facts, "첫 항목(■ 한 문장 요약)과 ■ 타고난 성향의 첫 문장은 이 선들 가운데 가장 뚜렷한 하나로 이 사람을 알아보는 말로 쓰고, 둘째 항목부터 차례로 깊게 푼다.");
}
