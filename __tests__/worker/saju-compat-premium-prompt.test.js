/**
 * 사주 고급 궁합 프롬프트 모듈 계약.
 * 그룹 파싱·결정적 교정(단정 문장 제거, 긴 문단 분할), 완성 판정, 완성본만 조립을 지킨다.
 */
import {
  SAJU_COMPAT_PREMIUM_ACCEPT_RATIO,
  SAJU_COMPAT_PREMIUM_GROUP_MAX_CHARS,
  SAJU_COMPAT_PREMIUM_GROUP_MIN_CHARS,
  SAJU_COMPAT_PREMIUM_GROUPS,
  SAJU_COMPAT_PREMIUM_PARAGRAPH_MAX_CHARS,
  assembleSajuCompatPremiumResult,
  buildSajuCompatPremiumGroupPrompt,
  findSajuCompatPremiumGroup,
  isSajuCompatPremiumComplete,
  isSajuCompatPremiumGroupUsable,
  parseSajuCompatPremiumGroupResponse,
  scrubSajuCompatPremiumSentences,
  splitLongParagraphs,
} from "../../worker/lib/saju-compat-premium-prompt.js";
import { createHash } from "node:crypto";
import { sajuCompatPremiumRequest, startSajuCompatPremiumFacts, supplementSajuCompatPremiumTraits } from "../../worker/lib/saju-compat-premium-traits.js";
import {
  calculateSajuCompatPremiumFacts,
  normalizeSajuCompatPremiumInput,
} from "../../worker/lib/saju-compat-premium-facts.js";

const NORMALIZED = normalizeSajuCompatPremiumInput({
  self: { birthDate: "1990-05-15", birthTime: "14:30", gender: "male" },
  partner: { birthDate: "1992-11-03", birthTimeUnknown: true, gender: "female" },
  relationType: "dating",
});
const FACTS = calculateSajuCompatPremiumFacts(NORMALIZED.input, { nowMs: Date.UTC(2026, 10, 20) });

const TOPICS = ["햇살", "강물", "바람", "흙길", "별빛", "새벽", "노을", "숲길", "파도", "달빛", "봄비", "들꽃"];
function body(seed, count = 20) {
  return Array.from({ length: count }, (_, index) => {
    const topic = TOPICS[(seed + index) % TOPICS.length];
    return `${seed}번째 장의 ${index + 1}번 문장은 ${topic}처럼 두 사람이 서로의 속도를 맞추는 장면을 차분하게 그려 보입니다.`;
  }).reduce((acc, sentence, index) => acc + (index && index % 4 === 0 ? "\n\n" : index ? " " : "") + sentence, "");
}

function groupResponse(group, seed) {
  const payload = { sections: group.sections.map((item, index) => ({ title: item.title, body: body(seed * 10 + index) })) };
  if (group.emits.includes("header")) Object.assign(payload, { summaryTitle: "물과 쇠의 궁합", oneLine: "서로를 식히고 다듬는 관계입니다.", keywords: ["보완", "대화"] });
  if (group.emits.includes("actions")) payload.actionTips = ["이번 주에는 하루 10분 대화합니다."];
  if (group.emits.includes("closing")) payload.finalMessage = "천천히 함께 가면 됩니다.";
  return JSON.stringify(payload);
}

describe("saju-compat-premium prompt", () => {
  test("그룹은 4장이고 신뢰 장 프롬프트는 단정·비난 금지와 이름 없는 사실만 싣는다", () => {
    expect(SAJU_COMPAT_PREMIUM_GROUPS.map((group) => group.label)).toEqual(["관계 총론", "성향·소통", "신뢰·이성 기질", "시기·실천"]);
    const prompt = buildSajuCompatPremiumGroupPrompt(FACTS, findSajuCompatPremiumGroup("trust"));
    expect(prompt).toMatch(/단정·비난 표현은 쓰지 않는다/);
    expect(prompt).toMatch(/\[상대 이성 기질\] 등급/);
    expect(prompt).toMatch(/시주 미사용/);
  });

  test("정상 응답은 계획 제목으로 고정되고 완성으로 판정된다", () => {
    const group = findSajuCompatPremiumGroup("overview");
    const row = parseSajuCompatPremiumGroupResponse(`\`\`\`json\n${groupResponse(group, 1)}\n\`\`\``, group);
    expect(row.issues).toEqual([]);
    expect(row.ok).toBe(true);
    expect(row.sections.map((item) => item.title)).toEqual(group.sections.map((item) => item.title));
    expect(row.extras.summaryTitle).toBe("물과 쇠의 궁합");
    expect(isSajuCompatPremiumGroupUsable(row, group)).toBe(true);
  });

  test("짧은 응답과 파싱 실패는 거부 사유를 남긴다", () => {
    const group = findSajuCompatPremiumGroup("temperament");
    const short = parseSajuCompatPremiumGroupResponse(JSON.stringify({ sections: [{ title: group.sections[0].title, body: "짧습니다." }] }), group);
    expect(short.ok).toBe(false);
    expect(short.issues).toEqual(expect.arrayContaining(["REQUIRED_SECTIONS_INCOMPLETE", "LENGTH_SHORT"]));
    expect(parseSajuCompatPremiumGroupResponse("응답 없음", group).reason).toBe("PARSE_FAILED");
  });

  test("목표 분량은 1,900~2,600자이고 프롬프트 분량 줄에 그대로 실린다", () => {
    expect(SAJU_COMPAT_PREMIUM_GROUP_MIN_CHARS).toBe(1900);
    expect(SAJU_COMPAT_PREMIUM_GROUP_MAX_CHARS).toBe(2600);
    // 받는 하한은 목표 하한의 80% 이하(규칙 17).
    expect(SAJU_COMPAT_PREMIUM_GROUP_MIN_CHARS * SAJU_COMPAT_PREMIUM_ACCEPT_RATIO).toBeLessThanOrEqual(SAJU_COMPAT_PREMIUM_GROUP_MIN_CHARS * 0.8);
    const prompt = buildSajuCompatPremiumGroupPrompt(FACTS, findSajuCompatPremiumGroup("overview"));
    expect(prompt).toContain("## 분량: 이 부분 전체 1,900~2,600자(공백 제외)");
  });

  test("🔴 마지막 시도는 분량 미달 응답을 거부하지 않고 받는다(shortAccepted), 빈 섹션은 그대로 거부한다", () => {
    const group = findSajuCompatPremiumGroup("overview");
    const short = JSON.stringify({
      sections: group.sections.map((item, index) => ({ title: item.title, body: body(index + 1, 4) })),
      summaryTitle: "물과 쇠의 궁합", oneLine: "서로를 식히는 관계입니다.", keywords: ["보완"],
    });
    const normal = parseSajuCompatPremiumGroupResponse(short, group);
    expect(normal.chars).toBeLessThan(Math.round(SAJU_COMPAT_PREMIUM_GROUP_MIN_CHARS * SAJU_COMPAT_PREMIUM_ACCEPT_RATIO));
    expect(normal.ok).toBe(false);
    expect(normal.issues).toContain("LENGTH_SHORT");
    const final = parseSajuCompatPremiumGroupResponse(short, group, { finalAttempt: true });
    expect(final.ok).toBe(true);
    expect(final.issues).toEqual([]);
    expect(final.shortAccepted).toBe(true);
    expect(final.acceptedIssues).toContain("LENGTH_SHORT");
    expect(isSajuCompatPremiumGroupUsable(final, group)).toBe(true);

    const oneEmpty = JSON.stringify({ sections: [{ title: group.sections[0].title, body: body(1, 4) }, { title: group.sections[1].title, body: "" }] });
    const emptyFinal = parseSajuCompatPremiumGroupResponse(oneEmpty, group, { finalAttempt: true });
    expect(emptyFinal.ok).toBe(false);
    expect(emptyFinal.issues).toContain("REQUIRED_SECTIONS_INCOMPLETE");
    expect(emptyFinal.shortAccepted).toBeUndefined();
    expect(parseSajuCompatPremiumGroupResponse("응답 없음", group, { finalAttempt: true }).reason).toBe("PARSE_FAILED");
  });

  test("운영 사고 분량(1,427자)은 새 하한(1,140자)에서 첫 시도부터 받는다", () => {
    const group = findSajuCompatPremiumGroup("overview");
    let count = 4;
    let row;
    do {
      count += 1;
      row = parseSajuCompatPremiumGroupResponse(JSON.stringify({ sections: group.sections.map((item, index) => ({ title: item.title, body: body(index + 1, count) })) }), group);
    } while (row.chars < 1300 && count < 40);
    expect(row.chars).toBeGreaterThanOrEqual(1140);
    expect(row.chars).toBeLessThan(1440);
    expect(row.ok).toBe(true);
  });

  test("단정·비난·메타 문장만 덜어 내고 긴 문단은 문장 경계에서 나눈다", () => {
    const scrubbed = scrubSajuCompatPremiumSentences("상대는 따뜻합니다. 상대는 바람둥이입니다. 대화가 중요합니다. JSON 으로 답합니다.");
    expect(scrubbed).toEqual({ body: "상대는 따뜻합니다. 대화가 중요합니다.", dropped: 2 });
    const long = Array.from({ length: 20 }, (_, index) => `${index}번째 문장은 관계를 천천히 돌아보는 내용입니다.`).join(" ");
    const parts = splitLongParagraphs(long).split("\n\n");
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((part) => part.length <= SAJU_COMPAT_PREMIUM_PARAGRAPH_MAX_CHARS)).toBe(true);
  });

  test("네 그룹이 모두 완성돼야만 결과를 조립한다", () => {
    const rows = SAJU_COMPAT_PREMIUM_GROUPS.map((group, index) => parseSajuCompatPremiumGroupResponse(groupResponse(group, index + 1), group));
    expect(rows.every((row) => row.ok)).toBe(true);
    expect(isSajuCompatPremiumComplete(rows.slice(0, 3))).toBe(false);
    expect(assembleSajuCompatPremiumResult(rows.slice(0, 3), FACTS)).toBeNull();
    const result = assembleSajuCompatPremiumResult(rows, FACTS);
    expect(result.chapters.map((chapter) => chapter.key)).toEqual(["overview", "temperament", "trust", "timing"]);
    expect(result.actionTips).toHaveLength(1);
    expect(result.staticCards.partner.timeUnknown).toBe(true);
    expect(result.staticCards.pastLife.title).toBe(FACTS.pastLife.title);
    expect(result.temperamentCaution).toBe(FACTS.partnerTemperament.caution);
  });
});

describe("두 사람의 타고난 성향으로 여는 새 상담(2-3b)", () => {
  const PAIR = normalizeSajuCompatPremiumInput({
    self: { birthDate: "1990-05-15", birthTime: "10:30", gender: "female" },
    partner: { birthDate: "1988-11-03", birthTime: "21:00", gender: "male" },
    relationType: "dating",
  }).input;
  const options = { nowMs: Date.UTC(2026, 10, 20), authorityEnabled: true };
  const ON = { TRAIT_PROFILE_V2: "saju-compat-premium" };
  const fresh = startSajuCompatPremiumFacts(ON, PAIR, options);
  const text = (facts) => SAJU_COMPAT_PREMIUM_GROUPS.map((group, index) => {
    const request = sajuCompatPremiumRequest(facts, group, { repairLines: ["x"] });
    return index ? request.prompt : [request.systemPrompt, request.prompt].join("\u0000");
  }).join("\u0000");

  test("묶음이 없는 기록은 지시문이 예전과 글자까지 같다", () => {
    // 2-3b 이전 소스(577aea8201)로 잰 값.
    const old = calculateSajuCompatPremiumFacts(PAIR, options);
    expect(createHash("sha256").update(text(old)).digest("hex")).toBe("69a6837f3d88664c62936f506a406a6e308f21a146ba494123b053c28dc9f506");
    expect(startSajuCompatPremiumFacts({}, PAIR, options)).toEqual(old);
    expect(startSajuCompatPremiumFacts(ON, PAIR, { ...options, locale: "en" })).toEqual(old);
  });

  test("첫 장은 두 사람을 먼저 알아보고, 뒤 장은 다른 성향으로 열며, 장과 절의 수는 그대로다", () => {
    const at = (key) => sajuCompatPremiumRequest(fresh, findSajuCompatPremiumGroup(key));
    const first = at("overview");
    expect(first.systemPrompt).toMatch(/answer-voice-v6/);
    expect(first.systemPrompt).not.toMatch(/경향일 뿐|한 번만 짧게 밝힙니다|겁주거나 단정하지 않고/);
    expect(first.group.sections).toHaveLength(2);
    expect(first.prompt).toMatch(/\[타고난 성향 근거: 본인\]\n- 대표 성향: 초여름 불 앞에 놓인 쇠[\s\S]*\[타고난 성향 근거: 상대\]\n- 대표 성향: 메마른 언덕에 막힌 늦가을 물/);
    expect(first.prompt.split("[타고난 성향 근거: 상대]")[1]).not.toMatch(/속마음:/);
    for (const key of ["overview", "temperament", "trust", "timing"]) {
      expect(at(key).prompt).not.toMatch(/후보|보류|추가 판정|· 주의:|상담자|undefined/);
      if (key !== "overview") expect(at(key).prompt).toMatch(/이미 말한 성향: 초여름 불 앞에 놓인 쇠/);
    }
    expect(JSON.parse(JSON.stringify(fresh))).toEqual(fresh);
  });

  test("상대의 태어난 시각을 몰라도 두 사람의 성향이 실린다", () => {
    const facts = startSajuCompatPremiumFacts(ON, { ...PAIR, partner: { ...PAIR.partner, birthTime: "", birthTimeUnknown: true } }, options);
    expect(sajuCompatPremiumRequest(facts, findSajuCompatPremiumGroup("overview")).prompt).toMatch(/\[타고난 성향 근거: 상대\]/);
  });

  test("빠진 성향은 저장한 문장으로 채우고, 새 제목의 장도 완성으로 조립된다", () => {
    let spoken = "";
    const rows = SAJU_COMPAT_PREMIUM_GROUPS.map((group, index) => {
      const plan = sajuCompatPremiumRequest(fresh, group).group;
      const parsed = parseSajuCompatPremiumGroupResponse(groupResponse(plan, index + 1), plan);
      const row = supplementSajuCompatPremiumTraits(parsed, fresh, spoken);
      expect(row.chars).toBe(parsed.chars);
      expect(scrubSajuCompatPremiumSentences(row.sections[0].body).dropped).toBe(0);
      spoken += row.sections.map((item) => item.body).join("\n");
      return row;
    });
    const result = assembleSajuCompatPremiumResult(rows, fresh);
    expect(result.chapters).toHaveLength(4);
    expect(result.chapters[0].sections[0].title).toBe("타고난 두 사람, 그리고 만나는 자리");
    expect(result.chapters[0].sections[0].body).toMatch(/^먼저 어떤 분인지부터 말할게요\.[\s\S]*\n\n상대는 이런 사람이에요\./);
    expect(result.temperamentCaution).toBe("");
    expect(supplementSajuCompatPremiumTraits(rows[0], fresh).sections).toEqual(rows[0].sections);
    expect(supplementSajuCompatPremiumTraits(rows[0], FACTS)).toBe(rows[0]);
  });
});
