// 네오 작전실의 계산 요약을 프롬프트용 [계산 확정값] 표로 바꾼다.
//
// 🔴 왜 있는가: 예전에는 methodSummary 객체를 JSON.stringify 로 통째로 프롬프트에 실었다.
//    거기에 "[계산 요약 데이터]에 실제로 있는 항목명을 데이터에 적힌 이름 그대로 인용한다"는
//    지시가 붙어 있어서, 모델이 시키는 대로 camelCase 키를 상담문에 그대로 인용했다
//    ("sanFangSiZheng.lifePalace.mainStars 에서 확인된다"). 지시가 잘못된 게 아니라
//    가리키는 대상이 잘못돼 있었다 — 다른 기능들은 같은 문장을 한글 라벨 표에 붙여 쓴다
//    (worker/lib/fortune-reasoning-contract.js:67-71 주석이 네오를 콕 집어 언급한다).
//
// 🔴 핵심 설계: **키 이름은 프롬프트에 넣지 않는다.** 사람이 읽을 라벨은 어댑터가 직접 붙이고,
//    어댑터가 모르는 중첩 구조는 `valuesOf` 가 **값만** 뽑아 잇는다. 라벨 표를 술수 4종 ×
//    수십 키로 유지하는 방식은 필드가 늘 때마다 조용히 새는 쪽으로 실패하지만, 값만 흘리는
//    방식은 새로운 필드가 들어와도 키가 샐 수 없다.
//
// groups 의 key 는 챕터별 데이터 슬라이싱(중복 방지)에도 쓰인다 — 각 챕터는 자기가 볼
// 그룹만 받으므로, 14개 챕터가 같은 12궁 표를 각자 다시 푸는 일이 구조적으로 불가능해진다.

import { basisGroup, basisItem } from "./analysis-basis-contract.js";
import { formatStarWithBrightness } from "./ziwei-ai-chart.js";

/** 챕터가 `basisGroups` 로 선언할 수 있는 그룹 키. 술수 4종이 같은 어휘를 쓴다. */
export const NEO_BASIS_GROUP_KEYS = Object.freeze(["core", "strength", "topic", "timing", "compat"]);

const GROUP_TITLES = Object.freeze({
  core: "중심 지표",
  strength: "강약 분포",
  topic: "자리별 판독",
  timing: "시기 흐름",
  compat: "두 사람 교차",
});

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function isBlank(value) {
  return value === null || value === undefined || value === "";
}

/**
 * 객체/배열에서 **값만** 뽑아 사람이 읽을 문자열로 잇는다. 키 이름은 버린다.
 * 불리언은 값이 아니라 플래그라 버리고, 중첩은 2단까지만 본다(요약이지 덤프가 아니다).
 */
function valuesOf(value, depth = 0) {
  if (isBlank(value) || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (depth >= 2) return "";
  if (Array.isArray(value)) {
    return value.map((item) => valuesOf(item, depth + 1)).filter(Boolean).join(" · ");
  }
  if (typeof value === "object") {
    return Object.values(value).map((item) => valuesOf(item, depth + 1)).filter(Boolean).join(" ");
  }
  return "";
}

/** label 과 value 를 받아 basisItem 을 만들되, 값이 비면 항목 자체를 버린다. */
function item(label, value) {
  const text = typeof value === "string" || typeof value === "number" ? String(value).trim() : valuesOf(value);
  return text ? basisItem(label, text) : null;
}

function group(key, items) {
  const kept = items.filter(Boolean);
  return kept.length ? basisGroup(key, GROUP_TITLES[key] || key, kept) : null;
}

// ─── 사주 ──────────────────────────────────────────────────────────────────
// 🔴 valuesOf 로 뭉개면 "오행 분포: 1 0 2 4 1" 처럼 어느 수치가 어느 오행인지 사라지고(R2),
//    합충 객체는 2단 중첩이라 아예 빈 값이 된다. 사주 표만은 라벨을 직접 붙인다.
//    붙이는 이름은 엔진이 쓰는 한글 키(목·화, 비견·편인…)뿐이다 — 영문 키는 여전히 싣지 않는다.
const HANGUL_KEY = /^[가-힣]+$/;

function countLine(counts) {
  if (!counts || typeof counts !== "object") return "";
  return Object.entries(counts)
    .filter(([name, value]) => HANGUL_KEY.test(name) && Number.isFinite(Number(value)) && !isBlank(value))
    .map(([name, value]) => `${name}${Number(value)}`)
    .join(" ");
}

function seasonLine(balance) {
  if (!balance || typeof balance !== "object") return valuesOf(balance);
  const month = balance.monthBranch
    ? `월지 ${balance.monthBranch}${[balance.season, balance.seasonElement].filter(Boolean).length ? `(${[balance.season, balance.seasonElement].filter(Boolean).join(", ")})` : ""}`
    : "";
  return [
    month,
    balance.climate ? `계절감 ${balance.climate}` : "",
    balance.dayMasterSeasonalState || "",
    balance.dayElement ? `일간 오행 ${balance.dayElement}` : "",
    balance.adjustment ? `조후 보완 ${balance.adjustment}` : "",
  ].filter(Boolean).join(" · ");
}

function interactionLine(interactions) {
  if (!interactions || typeof interactions !== "object") return valuesOf(interactions);
  const entries = Object.values(interactions).flatMap(asArray).filter((entry) => entry?.label);
  if (!entries.length) return Object.keys(interactions).length ? "두드러진 합·충·형·파·해 없음" : "";
  return entries.map((entry) => {
    const where = asArray(entry.pillarLabels).filter(Boolean).join("·");
    const notes = [where, entry.element].filter(Boolean).join(", ");
    return `${entry.type ? `${entry.type} ` : ""}${entry.label}${notes ? `(${notes})` : ""}`;
  }).join(" · ");
}

function luckPillar(entry) {
  return `${entry?.pillar || ""}${entry?.stemTenGod ? `(${entry.stemTenGod})` : ""}`;
}

// S15: 운 판정 한 줄 = "간지 판정 — 바탕 문장 / 크게 움직인 작용".
function luckJudgementLine(entry) {
  if (!entry?.pillar) return "";
  return `${entry.pillar} ${entry.verdict || ""} — ${asArray(entry.reasons).filter(Boolean).join(" / ")}`.trim();
}

function sajuGroups(summary) {
  const pillars = summary.pillars || {};
  const majorLuck = summary.majorLuck || {};
  const current = majorLuck.currentCycle || null;
  const yearly = asArray(summary.yearlyLuck);
  const judgement = summary.luckJudgement || {};
  const natal = judgement.natal || null;
  return [
    group("core", [
      // 네 기둥을 다 실으면 본문이 연·월·일·시주를 그대로 나열한다(R2). 해석의 축인 일주만 둔다.
      item("일주", pillars.day),
      item("일간", pillars.dayMaster),
      item("신강약", summary.strength),
      item("격국", summary.gyeokguk),
      item("격국 판단", summary.gyeokgukReason),
      item("용신", summary.usefulGod),
      item("기신", summary.unfavorableGod),
      item("용신 판단", natal?.yongsin ? `${natal.yongsin.method} → ${natal.yongsin.yongsin}${natal.yongsin.reason ? ` (${natal.yongsin.reason})` : ""}` : ""),
    ]),
    group("strength", [
      item("오행 분포", countLine(summary.fiveElements) || summary.fiveElements),
      item("십성 분포", countLine(summary.tenGods) || summary.tenGods),
      item("조후", seasonLine(summary.seasonalBalance)),
      item("원국 합충", interactionLine(summary.natalInteractions)),
      item("온도·습도 판정", natal?.climate ? `${natal.climate.type}${natal.climate.severity ? `(${natal.climate.severity})` : ""}: ${natal.climate.summary || ""}` : ""),
      item("천간 짝", asArray(natal?.stemPairs).join(" · ")),
    ]),
    group("topic", [
      item("가장 강한 십성", asArray(summary.strongestTenGods).map((entry) => valuesOf(entry)).filter(Boolean).join(" · ")),
    ]),
    group("timing", [
      item("현재 대운", current ? `${current.pillar || ""} (${current.startAge ?? "?"}-${current.endAge ?? "?"}세${current.stemTenGod ? `, 천간 ${current.stemTenGod}` : ""})`.trim() : ""),
      item("대운 방향", majorLuck.direction),
      item("대운 흐름", asArray(majorLuck.cycles).filter((cycle) => cycle?.pillar).map((cycle) => `${cycle.pillar}(${cycle.startAge ?? "?"}세~${cycle.stemTenGod ? `, ${cycle.stemTenGod}` : ""})`).join(" · ")),
      item("올해 세운", yearly[0] ? `${yearly[0].year || ""}년 ${yearly[0].pillar || ""}${yearly[0].stemTenGod ? ` (${yearly[0].stemTenGod})` : ""}`.trim() : ""),
      item("다가오는 세운", yearly.slice(1).filter((entry) => entry?.pillar).map((entry) => `${entry.year || ""}년 ${luckPillar(entry)}`.trim()).join(" · ")),
      item("현재 대운 판정", luckJudgementLine(judgement.daeun)),
      item("올해 운 판정", luckJudgementLine(judgement.year)),
    ]),
    compatGroup("saju", summary.compat),
  ];
}

// ─── 자미두수 ──────────────────────────────────────────────────────────────
const ZIWEI_TRANSFORMATION_LABELS = Object.freeze({ huaLu: "화록", huaQuan: "화권", huaKe: "화과", huaJi: "화기" });

// 저장된 궁의 별과 강약만 사용한다. 보좌성·살성이 있어도 주성은 비어 있을 수 있다.
export function neoZiweiStars(palace, { withBranch = true, mainOnly = false } = {}) {
  const line = (label, stars) => {
    const names = asArray(stars).filter(Boolean).map(star => formatStarWithBrightness(star, palace.brightness?.[star]));
    return names.length ? `${label} ${names.join("·")}` : "";
  };
  return [
    withBranch && palace.earthlyBranch && `${palace.earthlyBranch}궁`,
    line("주성", palace.mainStars) || "주성 없음",
    !mainOnly && line("보좌성", palace.assistantStars),
    !mainOnly && line("살성", palace.maleficStars),
  ].filter(Boolean).join(", ");
}

function sanFangLine(node) {
  if (!node || typeof node !== "object") return valuesOf(node);
  return [
    node.self ? `본궁 ${node.self}` : "",
    asArray(node.palaceNames).length ? `삼합 ${asArray(node.palaceNames).join(" · ")}` : "",
    asArray(node.mainStars).length ? `주성 ${asArray(node.mainStars).join(" · ")}` : "",
    asArray(node.transformations).length ? `사화 ${asArray(node.transformations).join(" · ")}` : "",
    node.opposite ? `대궁 ${node.opposite}` : "",
  ].filter(Boolean).join(", ");
}

function ziweiGroups(summary) {
  const palaces = asArray(summary.palaces);
  const lifePalace = palaces.find((palace) => palace?.name && palace.name === summary.mingGong) || null;
  const sihua = summary.fourTransformations || {};
  const sanFang = summary.sanFangSiZheng || {};
  const yearly = summary.yearlyLuck || null;
  return [
    group("core", [
      item("명궁", lifePalace ? neoZiweiStars(lifePalace) : summary.mingGong),
      item("신궁", summary.shenGong),
      item("생년 사화", Object.entries(ZIWEI_TRANSFORMATION_LABELS)
        .map(([key, label]) => (sihua[key] ? `${label} ${sihua[key]}` : ""))
        .filter(Boolean)
        .join(" · ")),
    ]),
    group("strength", [
      item("핵심 별", asArray(summary.keyStars).map((star) => valuesOf(star)).filter(Boolean).join(" · ")),
      item("주성별 강약", palaces.filter(p => p?.mainStars?.length)
        .map(p => `${p.name} ${neoZiweiStars(p, { mainOnly: true })}`).join(" / ")),
    ]),
    group("topic", [
      // 근거 한 칸은 300자로 제한된다. 12궁을 한 줄에 합치면 끝의 궁들이 잘린다.
      ...palaces.filter(p => p?.name).map(p => item(`${p.name} 배치`, neoZiweiStars(p))),
      // 🔴 여기가 "sanFangSiZheng.lifePalace.mainStars" 가 새어 나오던 지점이다.
      //    valuesOf 로 뭉개면 어느 값이 대궁이고 어느 값이 주성인지 알 수 없어져 근거가 못 되므로
      //    이 구조만은 라벨을 직접 붙인다.
      item("삼방사정(명궁)", sanFangLine(sanFang.lifePalace)),
      item("삼방사정 축", sanFang.core),
    ]),
    group("timing", [
      item("대한 흐름", asArray(summary.majorLuck).map((cycle) => valuesOf(cycle)).filter(Boolean).join(" · ")),
      item("올해 유년", yearly ? `${yearly.year || ""}년 ${yearly.palaceName || yearly.earthlyBranch || ""}${asArray(yearly.mainStars).length ? ` (${asArray(yearly.mainStars).join(" · ")})` : ""}`.trim() : ""),
    ]),
    // 궁합 모드에서만. 1인 모드는 compat 이 없어 group() 이 null 을 돌려주고 그룹째 사라진다.
    compatGroup("ziwei", summary.compat),
  ];
}

/**
 * 상대 차트 요약을 라벨 줄로 편다. 술수마다 담는 값이 다르므로 여기서만 갈라진다.
 * 🔴 상대의 전체 차트를 싣지 않는다 — buildNeoCompat 의 partnerDigest 가 이미 몇 줄로
 *    끊어 놨고, 그 이유(챕터가 "상대의 1인 상담"을 쓰기 시작한다)가 거기 주석에 있다.
 */
const COMPAT_PARTNER_ITEMS = Object.freeze({
  ziwei: (digest) => [
    item("상대 명궁", [digest.mingGong, digest.mingGongStars].filter(Boolean).join(" — ")),
    item("상대 신궁", digest.shenGong),
    item("상대 부부궁", digest.spousePalaceStars),
    item("상대 복덕궁", digest.fortunePalaceStars),
    item("상대 생년 사화", digest.fourTransformations),
    item("상대 국수", digest.bureau),
  ],
  saju: (digest) => [
    item("상대 일주", [digest.dayPillar, digest.dayMaster ? `일간 ${digest.dayMaster}` : ""].filter(Boolean).join(" — ")),
    item("상대 월주", digest.monthPillar),
    item("상대 신강약", digest.strength),
    item("상대 용신", digest.usefulGod),
    item("상대 기신", digest.unfavorableGod),
  ],
  // 나크샤트라는 highlights 가 가나·주재성까지 붙여 싣는다 — 여기 또 적으면 표에 두 줄이 된다.
  vedic: (digest) => [
    item("상대 라그나", digest.lagna),
    item("상대 달 사인", digest.moonSign),
  ],
  astrology: (digest) => [
    item("상대 태양", digest.sun),
    item("상대 달", digest.moon),
    item("상대 금성", digest.venus),
    item("상대 화성", digest.mars),
    item("상대 상승궁", digest.ascendant),
  ],
});

/**
 * 두 사람 교차 확정값. 술수 4종이 같은 함수를 쓴다 — 갈라지는 건 상대 차트 요약뿐이고,
 * 교차 판독(highlights)·관계 지표·관계 상태는 buildNeoCompat 이 이미 같은 모양으로 낸다.
 *
 * 🔴 낙궁·교차는 sanFangLine 과 같은 이유로 `valuesOf` 로 뭉개지 않는다 — "무엇이 어디에
 *    떨어졌는가"가 사라지면 근거가 못 되고, 모델이 방향을 뒤집어 쓴다.
 */
function compatGroup(method, compat) {
  if (!compat || typeof compat !== "object") return null;
  const digest = compat.partnerDigest || {};
  const partnerItems = COMPAT_PARTNER_ITEMS[method];
  return group("compat", [
    item("상대 성별", compat.partnerGenderLabel),
    ...(partnerItems ? partnerItems(digest) : []),
    // 교차 판독은 항목마다 한 칸씩 — 한 칸에 합치면 basisItem 의 300자 상한에 뒤쪽이 잘린다.
    ...asArray(compat.highlights).map((entry) => item(entry?.label, entry?.value)),
    // 🔴 축은 술수마다 다르다. 이름을 박지 말고 서버가 낸 라벨을 그대로 읽는다 — 박아 두면
    //    술수가 늘 때 표에서 조용히 빠지고 measureNeoBasisCoverage 가 그제야 잡는다.
    item("관계 지표", compatScoreLine(compat.scores)),
    item("관계 상태", compat.relationshipStatusLabel),
    item("상대 출생시간", compat.uncertainty?.partnerBirthTimeUnknown ? "미상(정오 기준으로 계산됨)" : ""),
  ]);
}

function compatScoreLine(scores) {
  if (!scores || typeof scores !== "object") return "";
  return [
    Number.isFinite(scores.overall) ? `종합 ${scores.overall}` : "",
    ...asArray(scores.axes)
      .filter((axis) => axis && Number.isFinite(axis.value))
      .map((axis) => `${axis.label} ${axis.value}`),
  ].filter(Boolean).join(" · ");
}

// ─── 베다점 ────────────────────────────────────────────────────────────────
function vedicGroups(summary) {
  const dasha = summary.dasha || {};
  return [
    group("core", [
      item("라그나", summary.lagna),
      item("달", summary.moon),
      item("태양", summary.sun),
    ]),
    group("strength", [
      item("행성 배치", asArray(summary.planets).map((planet) => valuesOf(planet)).filter(Boolean).join(" / ")),
      item("요가", asArray(summary.yogas).map((yoga) => valuesOf(yoga)).filter(Boolean).join(" · ")),
    ]),
    group("topic", [
      item("하우스", asArray(summary.houses).map((house) => valuesOf(house)).filter(Boolean).join(" / ")),
    ]),
    group("timing", [
      item("현재 마하다샤", dasha.currentMahadasha),
      item("현재 안타르다샤", dasha.currentAntardasha),
      item("다가오는 다샤", asArray(dasha.upcoming).map((period) => valuesOf(period)).filter(Boolean).join(" · ")),
      item("고차라", summary.transits),
    ]),
    compatGroup("vedic", summary.compat),
  ];
}

// ─── 점성술 ────────────────────────────────────────────────────────────────
function astrologyGroups(summary) {
  return [
    group("core", [
      item("태양", summary.sun),
      item("달", summary.moon),
      item("상승", summary.ascendant),
    ]),
    group("strength", [
      item("행성 사인", asArray(summary.planets).map((planet) => valuesOf(planet)).filter(Boolean).join(" / ")),
    ]),
    group("topic", [
      item("하우스", asArray(summary.houses).map((house) => valuesOf(house)).filter(Boolean).join(" / ")),
      item("주요 애스펙트", asArray(summary.aspects).map((aspect) => valuesOf(aspect)).filter(Boolean).join(" · ")),
    ]),
    group("timing", [
      item("시기 신호", summary.timingInsights),
    ]),
    compatGroup("astrology", summary.compat),
  ];
}

const ADAPTERS = Object.freeze({
  saju: sajuGroups,
  ziwei: ziweiGroups,
  vedic: vedicGroups,
  astrology: astrologyGroups,
});

/**
 * methodSummary → { groups } (analysis-basis-contract 형태).
 * 알 수 없는 술수면 빈 groups 를 돌려준다(호출부가 evidenceSummary 로 폴백).
 * @param {Record<string, unknown>} methodSummary
 * @returns {{ groups: unknown[] }}
 */
export function buildNeoBasisPayload(methodSummary) {
  const summary = methodSummary && typeof methodSummary === "object" ? methodSummary : {};
  const adapter = ADAPTERS[String(summary.method || "")];
  return { groups: adapter ? adapter(summary).filter(Boolean) : [] };
}

/**
 * 챕터가 볼 그룹만 남긴다. 이게 챕터 간 중복 서술을 막는 본체다 —
 * 시기 표를 못 본 챕터는 대운을 다시 풀 수 없다.
 * @param {{ groups?: unknown[] }} payload
 * @param {readonly string[]|"*"} allowed 챕터의 basisGroups 선언
 */
export function sliceNeoBasisPayload(payload, allowed) {
  const groups = asArray(payload?.groups);
  if (allowed === "*") return { groups };
  const keys = new Set(asArray(allowed));
  return { groups: groups.filter((entry) => keys.has(entry?.key)) };
}

/**
 * 프롬프트에 실린 표가 원본 계산값을 얼마나 담고 있는지 검사한다(가드 전용).
 * 라벨 표로 바꾸면서 데이터가 조용히 사라지면 20,000자 상담의 근거가 얕아지므로,
 * 스칼라 리프 값이 표 안에 남아 있는지 비율로 본다.
 * @returns {{ total: number, covered: number, missing: string[] }}
 */
export function measureNeoBasisCoverage(methodSummary, payload) {
  const rendered = asArray(payload?.groups)
    .flatMap((entry) => asArray(entry?.items).map((basis) => `${basis?.label} ${basis?.value}`))
    .join("\n");
  const leaves = [];
  const collect = (value, depth = 0) => {
    if (depth > 5) return;
    if (typeof value === "string" || typeof value === "number") {
      const text = String(value).trim();
      // 2자 미만은 지지 한 글자 등 노이즈, evidenceTokens/calculationMeta 는 표의 대상이 아니다.
      if (text.length >= 2) leaves.push(text);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((entry) => collect(entry, depth + 1));
      return;
    }
    if (value && typeof value === "object") {
      for (const [key, entry] of Object.entries(value)) {
        if (key === "evidenceTokens" || key === "calculationMeta" || key === "evidenceSummary" || key === "summary" || key === "method") continue;
        collect(entry, depth + 1);
      }
    }
  };
  collect(methodSummary);
  const missing = [...new Set(leaves)].filter((leaf) => !rendered.includes(leaf));
  const total = new Set(leaves).size;
  return { total, covered: total - missing.length, missing };
}
