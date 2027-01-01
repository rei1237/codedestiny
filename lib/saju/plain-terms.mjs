// 일간과 십성을 쉬운 말로 푸는 공용 표(2026-12-31 사용자 요청: "병화이면 당신은 태양의 기운을 타고났다").
// 지시문의 근거와 화면이 함께 읽는다. 명식을 계산하지 않고, 이미 계산된 값에 뜻만 붙인다.
// 비유는 worker/lib/trait-profile/saju-kb.js 의 symbol, 십성 뜻은 paid-natal-reading.src.js 의 한 줄 풀이와 같은 계열이다.

/** 천간 → 이름 · 자연의 모습 · 드러나는 결. */
export const DAY_MASTERS = Object.freeze({
  甲: { ko: "갑", name: "갑목", image: "하늘로 곧게 뻗는 큰 나무", trait: "방향을 세우고 앞장서는 힘이 크고 자존심이 단단한 편" },
  乙: { ko: "을", name: "을목", image: "바람에 휘어도 꺾이지 않는 화초와 덩굴", trait: "부드럽지만 끈기 있고 생활력이 강한 편" },
  丙: { ko: "병", name: "병화", image: "만물을 비추는 태양", trait: "밝고 표현력이 크며 존재감이 뚜렷한 편" },
  丁: { ko: "정", name: "정화", image: "어둠을 밝히는 촛불과 별빛", trait: "섬세하고 따뜻하며 속이 깊은 편" },
  戊: { ko: "무", name: "무토", image: "모든 것을 품는 큰 산", trait: "듬직하고 신용을 중시하며 중심이 단단한 편" },
  己: { ko: "기", name: "기토", image: "씨앗을 키우는 기름진 밭", trait: "실속 있고 포용력이 크며 현실 감각이 좋은 편" },
  庚: { ko: "경", name: "경금", image: "다듬어지기 전의 바위와 강철", trait: "결단력과 의리가 강하고 승부욕이 있는 편" },
  辛: { ko: "신", name: "신금", image: "정교하게 세공된 보석", trait: "감각이 예민하고 기준이 높으며 미적 감각이 뛰어난 편" },
  壬: { ko: "임", name: "임수", image: "깊고 넓은 바다와 큰 강", trait: "생각의 폭이 넓고 융통성과 포용력이 큰 편" },
  癸: { ko: "계", name: "계수", image: "땅을 적시는 비와 이슬", trait: "총명하고 감수성이 섬세하며 은근한 생명력이 있는 편" },
});

/** 십성 → 쉬운 뜻. 성격을 못 박는 말이 아니라 그 글자가 맡은 역할이다. */
export const TEN_GOD_MEANINGS = Object.freeze({
  비견: "스스로 정하고 스스로 책임지려는 자기 기준의 기운",
  겁재: "함께 달리는 사람이 있을 때 더 힘이 나는 경쟁과 협력의 기운",
  식신: "좋아하는 일을 꾸준히 다듬고 나누는 표현과 여유의 기운",
  상관: "익숙한 틀에 질문을 던지고 더 나은 방법을 찾는 재치의 기운",
  편재: "넓은 세상을 누비며 기회를 잡고 사람을 움직이는 활동의 기운",
  정재: "차곡차곡 쌓고 꼼꼼히 지키는 성실한 관리의 기운",
  편관: "어려운 일을 버텨 내고 책임을 지는 극복의 기운",
  정관: "바른 길을 지키며 신뢰를 쌓는 책임과 질서의 기운",
  편인: "남다른 시선으로 숨은 이치를 알아보는 직관의 기운",
  정인: "배우고 보살핌을 주고받으며 마음의 뿌리를 키우는 기운",
});

/** "丙" · "병" · "병화" 를 모두 받는다. 천간이 아니면 null. */
export function dayMasterOf(value) {
  const first = String(value ?? "").trim().charAt(0);
  return DAY_MASTERS[first] || Object.values(DAY_MASTERS).find((row) => row.ko === first) || null;
}

/** 화면용: "당신은 만물을 비추는 태양의 기운을 타고났어요." */
export const dayMasterSentence = (row, who = "당신은") => `${who} ${row.image}의 기운을 타고났어요.`;

/** 지시문 근거용: "병화 — 만물을 비추는 태양의 기운을 타고난 사람. 밝고 …한 편". */
export function dayMasterPlain(value) {
  const row = dayMasterOf(value);
  return row ? `${row.name} — ${row.image}의 기운을 타고난 사람. ${row.trait}` : "";
}

/** 문장에 나온 십성 이름. 분포 문장에서 값이 0인 십성은 명식에 없으므로 뺀다. */
export function tenGodsIn(value) {
  const text = String(value ?? "");
  return Object.keys(TEN_GOD_MEANINGS).filter((name) => [...text.matchAll(new RegExp(`${name}(?:\\s*(\\d+(?:\\.\\d+)?))?`, "gu"))]
    .some(([, count]) => count === undefined || Number(count) > 0));
}

/** 지시문 근거용: "겁재 = …기운 / 편인 = …기운". */
export const tenGodsPlain = (value) => tenGodsIn(value).map((name) => `${name} = ${TEN_GOD_MEANINGS[name]}`).join(" / ");

/**
 * 결과 화면의 "타고난 기운" 칸. 저장된 근거(facts)만 읽으므로 예전에 받은 풀이에도 나온다.
 * 명식을 세우지 않는 상품은 null.
 */
export function natalTerms(facts) {
  const rows = Array.isArray(facts) ? facts : [];
  const fact = (id) => rows.find((row) => row?.id === id);
  const pair = fact("pairDayMasters")?.detail;
  const me = dayMasterOf(fact("dayMaster")?.value || pair?.me);
  const partner = dayMasterOf(pair?.partner);
  const gods = tenGodsIn(["tenGods", "pairTenGods", "partnerTenGods"].map((id) => fact(id)?.value || "").join(" / "));
  return me || gods.length ? { me, partner, gods: gods.map((name) => ({ name, meaning: TEN_GOD_MEANINGS[name] })) } : null;
}

/** 사주가 든 새 상담의 지시문에 붙이는 한 줄. 말투(해요체·반말)는 각 상담의 규칙을 따른다. */
export const SAJU_TERMS_RULE = '일간은 처음 말할 때 한 번, 병화라면 태양의 기운을 타고난 사람이라는 식으로 그 글자의 자연 모습에 빗대어 푼다. 십성은 이름을 처음 부를 때 쉬운 뜻을 바로 붙이고, 그 뒤에는 다시 풀지 않는다.';
/** 새 성향 묶음에 저장하는 표시. 표시가 없는 저장본(이미 시작한 상담)의 지시문은 한 글자도 바뀌지 않는다. */
export const SAJU_TERMS_VERSION = 'saju-terms-20270101';
