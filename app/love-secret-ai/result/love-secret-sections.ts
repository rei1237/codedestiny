/**
 * 상담 섹션 → 화면 그룹 매핑.
 *
 * 백엔드 계약은 평평한 `{title, body}[]` 하나다(그룹이 6개든 섹션이 28개든 변하지 않는다).
 * 그래서 프론트는 **제목 정규식으로 그룹핑**한다. 백엔드가 섹션을 더하거나 이름을 바꿔도
 * 렌더러를 다시 쓰지 않기 위한 장치다.
 *
 * 불변 조건 3개:
 *   1. 미매칭 섹션은 절대 버려지지 않는다 — 항상 `insight`(catch-all)로 흡수된다.
 *   2. 그룹 내부 순서는 백엔드가 준 원본 순서를 유지한다.
 *   3. 빈 그룹은 렌더하지 않는다(백엔드가 주제를 줄여도 빈 카드가 남지 않는다).
 */

import { LOVE_ADVICE_TITLES } from "@/worker/lib/love-secret-advice.js";

const ADVICE_GROUPS = new Map<string, "timing" | "action">();
for (const { timing, action } of Object.values(LOVE_ADVICE_TITLES)) {
  ADVICE_GROUPS.set(timing, "timing");
  ADVICE_GROUPS.set(action, "action");
}

export type LoveCardVariant =
  | "nature"
  | "summary"
  | "insight"
  | "strategy"
  | "practice"
  | "luck"
  | "timing"
  | "caution"
  | "letter";

export type LovePlacement = "flow" | "deck";

export type LoveSectionInput = { title: string; body: string };

export type LoveSectionGroupSpec = {
  id: LoveCardVariant;
  label: string;
  lead: string;
  iconKey: "flame" | "heart" | "book" | "compass" | "check" | "talisman" | "calendar" | "shield" | "letter";
  variant: LoveCardVariant;
  placement: LovePlacement;
  match: RegExp;
  fallback?: true;
};

export type LoveSectionGroup = {
  spec: LoveSectionGroupSpec;
  sections: LoveSectionInput[];
};

/** 배열 순서 = 화면 표시 순서. 요청한 서사 순서를 그대로 따른다. */
export const LOVE_SECTION_GROUPS: readonly LoveSectionGroupSpec[] = Object.freeze([
  {
    // 질문에 답하기 전에 먼저 보여 주는 공감 카드. 예전(6개 그룹) 상담에는 이 제목이 없어 카드가 생기지 않는다.
    id: "nature",
    label: "타고난 연애 기질",
    lead: "질문에 답하기 전에, 당신이 사랑하는 방식부터 비춰 봅니다.",
    iconKey: "flame",
    variant: "nature",
    placement: "flow",
    match: /타고난\s*연애\s*기질|타고난\s*나의\s*연애\s*성향|이런\s*순간\s*마음/,
  },
  {
    id: "summary",
    label: "한눈에 보는 연애 비책",
    lead: "지금 관계가 어디에 서 있는지부터 짚습니다.",
    iconKey: "heart",
    variant: "summary",
    placement: "flow",
    match: /핵심\s*연애운|현재\s*관계|질문의\s*핵심|요약|한\s*줄\s*진단/,
  },
  {
    id: "insight",
    label: "깊이 읽기",
    lead: "명식이 사랑에서 반복하는 방식과 상대의 결을 길게 풉니다.",
    iconKey: "book",
    variant: "insight",
    placement: "deck",
    match: /반복하는\s*방식|십성|오행|조후|장점|약점|이상형|애정\s*표현|연애\s*심리|기운과\s*감정|상대의\s*타고난|끌림|속궁합|원하는\s*연애/,
    fallback: true,
  },
  {
    id: "strategy",
    label: "관계 전략",
    lead: "다가가는 방법과 건네는 말을 구체적으로 좁힙니다.",
    iconKey: "compass",
    variant: "strategy",
    placement: "deck",
    match: /썸|재회|결혼운|대화\s*문장|단계별\s*실행|전략/,
  },
  {
    id: "practice",
    label: "실천 가이드",
    lead: "오늘부터 할 수 있는 행동만 남겼습니다.",
    iconKey: "check",
    variant: "practice",
    placement: "flow",
    match: /실천|7일|30일|흐름\s*처방|가이드|행동/,
  },
  {
    id: "luck",
    label: "행운 포인트",
    lead: "기운을 끌어올리는 이미지와 색, 말투입니다.",
    iconKey: "talisman",
    variant: "luck",
    placement: "flow",
    // "매력적으로 보이는 방법"이 곧 개운(색·이미지·분위기) 카드다 — 전략 덱이 아니라 여기에 둔다.
    // 5판의 "사주로 찾는 나의 매력"과 "인연을 만나기 좋은 장소와 시간 — 방위…"도 이 카드다.
    match: /행운|개운|부적|색상|방위|아이템|매력적으로|나의\s*매력/,
  },
  {
    id: "timing",
    label: "좋은 날짜와 시기",
    lead: "계산된 일진에서 고른 날들입니다.",
    iconKey: "calendar",
    variant: "timing",
    placement: "flow",
    match: /좋은\s*날짜|타이밍|올해\s*연애운|시기|길일/,
  },
  {
    id: "caution",
    label: "주의사항",
    lead: "붙잡을 것과 놓을 것을 나눕니다.",
    iconKey: "shield",
    variant: "caution",
    placement: "flow",
    match: /주의|피해야|자기\s*보호|바람기|갈등|싸움\s*패턴|흩어지는/,
  },
  {
    id: "letter",
    label: "응원 메시지",
    lead: "",
    iconKey: "letter",
    variant: "letter",
    placement: "flow",
    match: /마지막|한마디|응원|편지|맺음/,
  },
]);

// 구체 → 일반 순으로 시도한다. 배열 순서(표시 순서)와 매칭 우선순위는 다르다.
const MATCH_ORDER: readonly LoveCardVariant[] = Object.freeze([
  "nature",
  "letter",
  "caution",
  "timing",
  "practice",
  "luck",
  "strategy",
  "summary",
  "insight",
]);

const SPEC_BY_ID = new Map(LOVE_SECTION_GROUPS.map((spec) => [spec.id, spec]));
const FALLBACK_SPEC = LOVE_SECTION_GROUPS.find((spec) => spec.fallback) || LOVE_SECTION_GROUPS[1];

function resolveSpec(title: string): LoveSectionGroupSpec {
  const value = String(title || "");
  // 실천 카드에 붙는 비책 목록을 주제별 조언과 함께 유지한다.
  if (ADVICE_GROUPS.has(value)) return SPEC_BY_ID.get("practice")!;
  for (const id of MATCH_ORDER) {
    const spec = SPEC_BY_ID.get(id);
    if (spec && !spec.fallback && spec.match.test(value)) return spec;
  }
  return FALLBACK_SPEC;
}

/** 섹션 목록을 표시 순서의 그룹 배열로 접는다. 빈 그룹은 결과에 담기지 않는다. */
export function groupLoveSections(sections: readonly LoveSectionInput[] = []): LoveSectionGroup[] {
  const buckets = new Map<LoveCardVariant, LoveSectionInput[]>();
  sections.forEach((section) => {
    if (!section?.body) return;
    const spec = resolveSpec(section.title);
    if (!buckets.has(spec.id)) buckets.set(spec.id, []);
    buckets.get(spec.id)!.push(section);
  });
  return LOVE_SECTION_GROUPS
    .filter((spec) => buckets.get(spec.id)?.length)
    .map((spec) => ({ spec, sections: buckets.get(spec.id)! }));
}

export type LoveSpeaker = "yeoni" | "hanbi";

// 백엔드 LOVE_SPEAKER_BY_GROUP 의 partner·compat·risk·timing 그룹 고정 제목(5판의 궁합 부 포함). 카드 그룹은 백엔드 그룹과
// 1:1이 아니라서(예: 이상형은 insight, 결혼운은 strategy) 섹션 제목 단위로 판정한다.
const HANBI_TITLE = /궁합|상대의\s*기운|상대의\s*타고난|끌림이\s*살아나는|끌림\s*포인트|싸움\s*패턴|속궁합|이상형|상대가\s*원하는|갈등|바람기|재회\s*가능성|피해야|자기\s*보호|타이밍|올해\s*연애운|좋은\s*날짜|결혼운|30일/;

/** 그 섹션을 쓴 상담자. 제목만 보므로 화자 정보가 없는 예전 저장 결과에도 그대로 쓴다. */
export function resolveLoveSpeaker(title: string): LoveSpeaker {
  const group = ADVICE_GROUPS.get(title);
  if (group) return group === "timing" ? "hanbi" : "yeoni";
  return HANBI_TITLE.test(String(title || "")) ? "hanbi" : "yeoni";
}

// ── 장(章) 메타 ─────────────────────────────────────────────────────────────
// worker/lib/love-secret-ai-prompt.js 의 LOVE_SECRET_AI_GROUPS(V2) 를 그대로 옮긴 표다.
// 제목·순서·화자가 워커와 같은지 __tests__/ui/love-secret-speaker.test.mjs 가 확인한다.
export type LoveChapterGroup = { key: string; label: string; speaker: LoveSpeaker; titles: readonly string[] };

export const LOVE_SECRET_CHAPTER_GROUPS: readonly LoveChapterGroup[] = Object.freeze([
  { key: "nature", label: "타고난 연애 기질", speaker: "yeoni", titles: ["타고난 연애 기질 — 당신이 사랑하는 방식의 원형", "그래서 이런 순간 마음이 먼저 움직여요"] },
  { key: "core", label: "핵심 연애운과 질문의 답", speaker: "yeoni", titles: ["현재 관계의 자리와 질문의 핵심", "핵심 연애운 — 명식이 사랑에서 그리는 큰 결", "오행과 조후로 보는 감정의 온도"] },
  { key: "self", label: "나의 연애 성향 — 장점·약점·심리", speaker: "yeoni", titles: ["나의 명식이 사랑에서 반복하는 방식", "십성으로 보는 애착과 표현 방식", "연애 장점 — 상대가 먼저 알아보는 힘", "연애 약점 — 반복해서 걸려 넘어지는 자리", "애정 표현 스타일과 연애 심리"] },
  { key: "partner", label: "상대·궁합·이상형", speaker: "hanbi", titles: ["상대의 기운과 감정 거리감", "두 사람 사이 끌림이 살아나는 조건", "속궁합과 친밀감 리듬", "이상형 분석 — 내 명식이 끌리는 사람", "상대가 원하는 연애 스타일"] },
  { key: "risk", label: "갈등·바람기·재회·자기 보호", speaker: "hanbi", titles: ["갈등의 뿌리와 회복 방식", "바람기와 마음이 흩어지는 조건", "재회 가능성과 그 조건", "피해야 할 선택과 자기 보호"] },
  { key: "timing", label: "대운·올해·좋은 날짜·결혼운", speaker: "hanbi", titles: ["연락/고백/재회/관계 진전 타이밍", "올해 연애운 — 좋은 달과 조심할 달", "좋은 날짜 — 계산된 일진으로 고른 날", "결혼운과 인연이 굳어지는 시기", "30일 관계 흐름 처방"] },
  { key: "action", label: "썸 전략·대화·매력·실천", speaker: "yeoni", titles: ["썸에서 확신으로 가는 전략", "관계 단계별 실행 비책", "상대에게 다가가는 대화 문장", "매력적으로 보이는 방법 — 이미지·말투·스타일", "7일 실천 가이드", "마지막 상담사의 한마디"] },
].map((group) => Object.freeze({ ...group, titles: Object.freeze(group.titles) as readonly string[] }) as LoveChapterGroup));

/** 현재(V2) 계획의 섹션 제목 30개, 워커 순서 그대로. */
export const LOVE_SECRET_SECTION_TITLES: readonly string[] = Object.freeze(LOVE_SECRET_CHAPTER_GROUPS.flatMap((group) => group.titles));
/** 예전(V1, 6개 그룹) 계획의 제목 28개. 타고난 연애 기질 두 장만 없다. */
export const LOVE_SECRET_SECTION_TITLES_V1: readonly string[] = Object.freeze(LOVE_SECRET_CHAPTER_GROUPS.filter((group) => group.key !== "nature").flatMap((group) => group.titles));

/**
 * 4판(사주+자미두수) 계획에서 이름이 바뀐 장 다섯 개: 옛 제목 → 새 제목. 워커 LOVE_SECRET_DUAL_TITLES 와 같다.
 * 옛 제목은 지우지 않는다. 이미 받은 상담은 자기 제목 그대로 열려야 한다.
 */
export const LOVE_SECRET_DUAL_TITLES: Readonly<Record<string, string>> = Object.freeze({
  "타고난 연애 기질 — 당신이 사랑하는 방식의 원형": "타고난 나의 연애 성향 — 사랑할 때 나는 이런 사람",
  "상대의 기운과 감정 거리감": "상대의 타고난 연애 성향 — 그 사람은 이렇게 사랑해요",
  "두 사람 사이 끌림이 살아나는 조건": "끌림 포인트 — 서로에게 빠지는 순간",
  "속궁합과 친밀감 리듬": "속궁합 — 친밀감과 스킨십 리듬",
  "갈등의 뿌리와 회복 방식": "싸움 패턴과 화해 공식",
});
/** 4판 계획의 섹션 제목 30개, 워커 순서 그대로. */
export const LOVE_SECRET_SECTION_TITLES_DUAL: readonly string[] = Object.freeze(LOVE_SECRET_SECTION_TITLES.map((title) => LOVE_SECRET_DUAL_TITLES[title] || title));

/**
 * 5판(궁합 부 신설, 8부 34장) 계획. 워커 LOVE_SECRET_AI_COMPAT_GROUPS 와 같다(__tests__/ui/love-secret-compat-plan.test.mjs).
 * 4판까지의 표는 그대로 둔다. 이미 받은 상담은 자기 제목 그대로 열려야 한다.
 */
const COMPAT_PARTNER_TITLES = ["상대의 타고난 성격 — 그 사람은 이런 사람", "상대의 타고난 연애 성향 — 그 사람은 이렇게 사랑해요", "상대가 원하는 연애 스타일", "이상형 분석 — 내 명식이 끌리는 사람"];
const COMPAT_PAIR_TITLES = ["궁합 총평 — 두 사람이 만나면 생기는 일", "끌림 포인트 — 서로에게 빠지는 순간", "성격 궁합 — 잘 맞는 점과 부딪히는 점", "속궁합 — 친밀감과 스킨십 리듬", "오래가는 궁합 — 함께 지내는 생활과 미래"];
const COMPAT_ACTION_TITLES = ["썸에서 확신으로 가는 전략", "관계 단계별 실행 비책", "상대에게 다가가는 대화 문장", "사주로 찾는 나의 매력 — 색·스타일·말투·첫인상", "인연을 만나기 좋은 장소와 시간 — 방위·공간·분위기", "마지막 상담사의 한마디"];
export const LOVE_SECRET_CHAPTER_GROUPS_COMPAT: readonly LoveChapterGroup[] = Object.freeze(LOVE_SECRET_CHAPTER_GROUPS.flatMap((group): LoveChapterGroup[] => {
  const dual = (titles: readonly string[]) => titles.map((title) => LOVE_SECRET_DUAL_TITLES[title] || title);
  if (group.key === "partner") return [
    { key: "partner", label: "상대는 어떤 사람인가", speaker: "hanbi", titles: COMPAT_PARTNER_TITLES },
    { key: "compat", label: "두 사람의 궁합", speaker: "hanbi", titles: COMPAT_PAIR_TITLES },
  ];
  if (group.key === "action") return [{ key: "action", label: "썸 전략·대화·매력·만남", speaker: "yeoni", titles: COMPAT_ACTION_TITLES }];
  return [{ ...group, titles: dual(group.titles) }];
}).map((group) => Object.freeze({ ...group, titles: Object.freeze([...group.titles]) as readonly string[] }) as LoveChapterGroup));
/** 5판 계획의 섹션 제목 34개, 워커 순서 그대로. */
export const LOVE_SECRET_SECTION_TITLES_COMPAT: readonly string[] = Object.freeze(LOVE_SECRET_CHAPTER_GROUPS_COMPAT.flatMap((group) => group.titles));

const COMPAT_GROUP_BY_TITLE = new Map(LOVE_SECRET_CHAPTER_GROUPS_COMPAT.flatMap((group) => group.titles.map((title) => [title, group] as const)));
// 4판에 없던 제목. 상담에 이 가운데 하나라도 있으면 5판 상담이다.
const COMPAT_ONLY_TITLES = new Set(LOVE_SECRET_SECTION_TITLES_COMPAT.filter((title) => !LOVE_SECRET_SECTION_TITLES_DUAL.includes(title)));
/** 섹션 제목 목록이 5판 상담의 것인지. */
export function isLoveCompatPlan(titles: readonly string[] = []): boolean {
  return titles.some((title) => COMPAT_ONLY_TITLES.has(String(title || "").trim()));
}

const CHAPTER_GROUP_BY_TITLE = new Map(LOVE_SECRET_CHAPTER_GROUPS.flatMap((group) => group.titles.flatMap((title) => [
  [title, group] as const,
  ...(LOVE_SECRET_DUAL_TITLES[title] ? [[LOVE_SECRET_DUAL_TITLES[title], group] as const] : []),
])));

/**
 * 섹션이 속한 상담 부의 이름(장 머리의 작은 제목). 모르는 제목이면 빈 문자열.
 * 4판과 5판이 함께 쓰는 제목(끌림 포인트·속궁합 등)은 부가 다르다. 같은 상담의 제목 목록을 넘기면 그 상담의 판으로 고른다.
 */
export function loveChapterKicker(title: string, planTitles: readonly string[] = []): string {
  const key = String(title || "").trim();
  const adviceGroup = ADVICE_GROUPS.get(key);
  if (adviceGroup) return LOVE_SECRET_CHAPTER_GROUPS.find((group) => group.key === adviceGroup)?.label || "";
  const group = isLoveCompatPlan(planTitles) ? COMPAT_GROUP_BY_TITLE.get(key) || CHAPTER_GROUP_BY_TITLE.get(key) : CHAPTER_GROUP_BY_TITLE.get(key) || COMPAT_GROUP_BY_TITLE.get(key);
  return group?.label || "";
}

/**
 * 저장된 상담 본문(answer = "제목\n본문" 을 빈 줄로 이은 것)을 알려진 제목으로 다시 나눈다.
 * 보관함은 llmMeta 를 지우고 messages 만 남기므로 섹션 구조를 여기서 되살린다.
 * 알려진 제목이 빈 줄 뒤에 한 줄로 서 있는 자리에서만 자르고, 첫 제목 앞의 글은 첫 장에 붙여 버리지 않는다.
 */
export function splitLoveSecretAnswerByTitles(text: string): LoveSectionInput[] {
  const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
  const known = new Set([...LOVE_SECRET_SECTION_TITLES, ...LOVE_SECRET_SECTION_TITLES_DUAL, ...LOVE_SECRET_SECTION_TITLES_COMPAT, ...ADVICE_GROUPS.keys()]);
  const parts: Array<{ title: string; lines: string[] }> = [];
  const preface: string[] = [];
  lines.forEach((line, index) => {
    const title = line.trim();
    if (known.has(title) && (index === 0 || !lines[index - 1].trim())) {
      parts.push({ title, lines: [] });
      return;
    }
    (parts.length ? parts[parts.length - 1].lines : preface).push(line);
  });
  const sections = parts.map((part) => ({ title: part.title, body: part.lines.join("\n").trim() }));
  const lead = preface.join("\n").trim();
  if (lead && sections.length) sections[0] = { ...sections[0], body: `${lead}\n\n${sections[0].body}`.trim() };
  return sections.filter((section) => section.body);
}
