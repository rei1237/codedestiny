/**
 * 그날의 일진·천체 위치와 각 띠·별자리의 실제 관계를 계산한다.
 *
 * 왜 필요한가: 일일 패키지의 문장만 쓰면 24개 페이지가 "오늘의 카피 + 고정 해설"로 끝난다.
 * 여기서 계산하는 값은 날짜가 바뀌면 반드시 바뀌고 띠마다 다르므로, 페이지마다 그날에만
 * 해당하는 문장이 생긴다. 임의 생성이 아니라 명리·점성의 기본 관계다.
 *
 *  - 띠   : 십이지 삼합(三合)·충(沖)·비화(比和). 일진 간지의 두 번째 글자(지지)로 판정한다.
 *  - 별자리: 날짜로 정해지는 태양궁과, 일일 패키지가 담고 있는 그날의 달 자리.
 */
import { sunSignForDate } from "@/scripts/lib/moon-sky.mjs";
import {
  aspectLabelKo,
  normalizeSignId,
  zodiacLeadBadgeKo,
  zodiacLeadKind,
  zodiacRelationReadingKo,
  zodiacSkyAspects,
} from "./zodiac-sky-reading.mjs";
import type { SignProfile } from "./sign-profiles";
import { zodiacNameKoFromEn } from "./sign-profiles";
import { ANIMAL_KEY_BY_BRANCH, BRANCH_KEY, SIGN_KEY, TRINE_KEY, ref, type MarkedText } from "./i18n-marker";

/** 띠 → 십이지 지지 */
const BRANCH_BY_ANIMAL: Record<string, string> = {
  rat: "子",
  ox: "丑",
  tiger: "寅",
  rabbit: "卯",
  dragon: "辰",
  snake: "巳",
  horse: "午",
  goat: "未",
  monkey: "申",
  rooster: "酉",
  dog: "戌",
  pig: "亥",
};

const BRANCH_KO: Record<string, string> = {
  子: "자",
  丑: "축",
  寅: "인",
  卯: "묘",
  辰: "진",
  巳: "사",
  午: "오",
  未: "미",
  申: "신",
  酉: "유",
  戌: "술",
  亥: "해",
};

const ANIMAL_KO_BY_BRANCH: Record<string, string> = {
  子: "쥐",
  丑: "소",
  寅: "범",
  卯: "토끼",
  辰: "용",
  巳: "뱀",
  午: "말",
  未: "양",
  申: "원숭이",
  酉: "닭",
  戌: "개",
  亥: "돼지",
};

/** 삼합(三合) — 세 지지가 한 국(局)을 이룬다 */
const TRINES: { members: string[]; label: string }[] = [
  { members: ["申", "子", "辰"], label: "수국(水局)" },
  { members: ["亥", "卯", "未"], label: "목국(木局)" },
  { members: ["寅", "午", "戌"], label: "화국(火局)" },
  { members: ["巳", "酉", "丑"], label: "금국(金局)" },
];

/** 충(沖) — 정면으로 마주 보는 관계 */
const CLASHES: Record<string, string> = {
  子: "午",
  午: "子",
  丑: "未",
  未: "丑",
  寅: "申",
  申: "寅",
  卯: "酉",
  酉: "卯",
  辰: "戌",
  戌: "辰",
  巳: "亥",
  亥: "巳",
};

export type DayRelationKind = "trine" | "clash" | "same" | "neutral";

export interface DayRelation {
  kind: DayRelationKind;
  /** 화면에 붙는 짧은 배지 */
  badge: string;
  /** 한 문단 설명 — 매일 달라진다 */
  detail: string;
  /**
   * 같은 문장의 런타임 치환 재료. `detail`·`badge` 는 한국어 원문 그대로 남는다
   * (기존 소비자와 AdSense 의 서버 렌더 분량을 건드리지 않기 위해). 뷰가 이 두 필드를
   * `data-cd-trans` / `data-cd-vars` 로 내보내면 비-ko 화면에서 번역된다.
   */
  detailI18n?: MarkedText;
  badgeI18n?: MarkedText;
}

/**
 * 한자 천간·지지 → 오행.
 *
 * 오행끼리의 생극 판정은 여기서 다시 구현하지 않는다 — lib/lock-screen-daily-fortune.ts 의
 * `elementRelation` 이 정본이고 이 파일은 "한자 → 오행" 변환만 책임진다. 그 모듈은 한글
 * 오행명(목화토금수)을 쓰므로 값도 한글로 맞춘다.
 */
const STEM_ELEMENT_HANJA: Record<string, string> = {
  甲: "목", 乙: "목",
  丙: "화", 丁: "화",
  戊: "토", 己: "토",
  庚: "금", 辛: "금",
  壬: "수", 癸: "수",
};

const BRANCH_ELEMENT_HANJA: Record<string, string> = {
  寅: "목", 卯: "목",
  巳: "화", 午: "화",
  申: "금", 酉: "금",
  亥: "수", 子: "수",
  辰: "토", 戌: "토", 丑: "토", 未: "토",
};

/** 일진 간지("辛酉")에서 천간 한 글자를 뽑는다 */
export function dayStemOf(ilchin: string): string | null {
  const stem = Array.from(String(ilchin || "").trim())[0];
  return stem && STEM_ELEMENT_HANJA[stem] ? stem : null;
}

export function elementOfStem(stem: string): string | null {
  return STEM_ELEMENT_HANJA[stem] || null;
}

export function elementOfBranch(branch: string): string | null {
  return BRANCH_ELEMENT_HANJA[branch] || null;
}

/** 띠 → 지지. 별자리에는 지지가 없으므로 null 이다. */
export function branchOfAnimal(animalId: string): string | null {
  return BRANCH_BY_ANIMAL[animalId] || null;
}

/** 일진 간지("辛酉")에서 지지 한 글자를 뽑는다 */
export function dayBranchOf(ilchin: string): string | null {
  const chars = Array.from(String(ilchin || "").trim());
  const branch = chars[chars.length - 1];
  return branch && BRANCH_KO[branch] ? branch : null;
}

const STEM_KO: Record<string, string> = {
  甲: "갑", 乙: "을", 丙: "병", 丁: "정", 戊: "무",
  己: "기", 庚: "경", 辛: "신", 壬: "임", 癸: "계",
};

/** 천간·지지 한 글자의 한글 독음. 표에 없으면 null. */
export function hanjaKo(char: string): string | null {
  return STEM_KO[char] || BRANCH_KO[char] || null;
}

/** 일진 간지 "丙戌" → "병술(丙戌)". 읽을 수 없는 글자가 있으면 원문을 돌려준다. */
export function ganjiKo(ilchin: string): string {
  const raw = String(ilchin || "").trim();
  const chars = Array.from(raw);
  const ko = chars.map(hanjaKo);
  return chars.length > 0 && ko.every(Boolean) ? `${ko.join("")}(${raw})` : raw;
}

export function animalDayRelation(animalId: string, ilchin: string): DayRelation | null {
  const own = BRANCH_BY_ANIMAL[animalId];
  const day = dayBranchOf(ilchin);
  if (!own || !day) return null;

  const dayKo = `${BRANCH_KO[day]}(${day})`;
  const dayAnimal = ANIMAL_KO_BY_BRANCH[day];

  if (own === day) {
    return {
      kind: "same",
      badge: "비화 · 같은 기운",
      badgeI18n: { key: "fortuneTpl.animalSameBadge", vars: {} },
      detailI18n: { key: "fortuneTpl.animalSame", vars: { branch: ref(BRANCH_KEY, day, dayKo) } },
      detail: `기준일 일진의 지지가 ${dayKo}로 이 띠와 같습니다. 같은 기운이 겹치는 비화(比和)의 날이라 평소 성향이 그대로, 그리고 조금 더 진하게 나옵니다. 강점도 습관도 함께 커지므로 잘하던 방식을 밀고 나가되 과해지지 않도록만 살피세요.`,
    };
  }

  if (CLASHES[own] === day) {
    return {
      kind: "clash",
      badge: `충 · ${BRANCH_KO[own]}${BRANCH_KO[day]}충`,
      badgeI18n: { key: "fortuneTpl.animalClashBadge", vars: { own: BRANCH_KO[own], day: BRANCH_KO[day] } },
      detailI18n: { key: "fortuneTpl.animalClash", vars: { branch: ref(BRANCH_KEY, day, dayKo) } },
      detail: `기준일 일진의 지지 ${dayKo}는 이 띠와 정면으로 부딪히는 충(沖)입니다. 흉한 날이라는 뜻이 아니라 변동 폭이 커지는 날입니다. 이동·연락·계획이 예정대로 가지 않을 수 있으니 여유를 두고, 감정이 실린 결정은 하루 미루면 대개 정리됩니다.`,
    };
  }

  const trine = TRINES.find((t) => t.members.includes(own) && t.members.includes(day));
  if (trine) {
    const partner = trine.members.filter((m) => m !== own && m !== day)[0];
    return {
      kind: "trine",
      badge: `삼합 그룹 · ${trine.label}`,
      badgeI18n: { key: "fortuneTpl.animalTrineBadge", vars: { trine: ref(TRINE_KEY, trine.label, trine.label) } },
      detailI18n: {
        key: "fortuneTpl.animalTrine",
        vars: {
          branch: ref(BRANCH_KEY, day, dayKo),
          trine: ref(TRINE_KEY, trine.label, trine.label),
          a1: ref(ANIMAL_KEY_BY_BRANCH, day, dayAnimal),
          a2: ref(ANIMAL_KEY_BY_BRANCH, partner, ANIMAL_KO_BY_BRANCH[partner]),
        },
      },
      detail: `기준일 일진의 지지 ${dayKo}와 이 띠는 ${trine.label} 삼합 그룹의 두 지지입니다. ${dayAnimal}띠·${ANIMAL_KO_BY_BRANCH[partner]}띠가 연결된 그룹이지만, 두 글자만으로 삼합의 완성이나 합화를 확정하지 않습니다. 협업을 떠올리는 참고로 읽고, 실제로는 역할과 기대를 먼저 맞춰보세요.`,
    };
  }

  return {
    kind: "neutral",
    badge: `일진 ${dayKo}`,
    badgeI18n: { key: "fortuneTpl.animalNeutralBadge", vars: { branch: ref(BRANCH_KEY, day, dayKo) } },
    detailI18n: { key: "fortuneTpl.animalNeutral", vars: { branch: ref(BRANCH_KEY, day, dayKo) } },
    detail: `기준일 일진의 지지는 ${dayKo}입니다. 이 표시는 삼합·충·비화에 해당하지 않는다는 뜻이며, 육합 등 다른 관계는 점수의 산출 근거에서 따로 확인합니다. 이것만으로 외부 변수가 적거나 준비한 대로 결과가 나온다고 예측할 수는 없습니다.`,
  };
}

/** 기존 천문 엔진으로 KST 정오의 열대황도 태양궁을 계산한다. 출생 별자리 판정과는 별개다. */
export function sunSignIdOf(ymd: string): string | null {
  return sunSignForDate(ymd);
}

export function zodiacDayRelation(
  profile: SignProfile,
  ymd: string,
  moonSignEn: string,
): DayRelation | null {
  const sunId = sunSignIdOf(ymd);
  const moonId = normalizeSignId(moonSignEn);
  const moonMatches = moonId === profile.id;

  if (sunId === profile.id) {
    return {
      kind: "same",
      badge: "태양이 머무는 자리",
      badgeI18n: { key: "fortuneTpl.zodiacSunHomeBadge", vars: {} },
      detailI18n: { key: "fortuneTpl.zodiacSunHome", vars: { sign: ref(SIGN_KEY, profile.id, profile.nameKo) } },
      detail: `기준일 태양은 ${profile.nameKo}에 머물러 있습니다. 자기 궁에 태양이 있는 시기라 존재감과 주도권이 올라가고, 시작한 일에 힘이 실립니다. 한 해 중 자기 이야기를 꺼내기 가장 좋은 구간입니다.`,
    };
  }

  if (moonMatches) {
    return {
      kind: "trine",
      badge: "달이 머무는 자리",
      badgeI18n: { key: "fortuneTpl.zodiacMoonHomeBadge", vars: {} },
      detailI18n: { key: "fortuneTpl.zodiacMoonHome", vars: { sign: ref(SIGN_KEY, profile.id, profile.nameKo) } },
      detail: `기준일 달이 ${profile.nameKo}를 지납니다. 달은 약 2~3일마다 궁을 옮기는데, 자기 궁에 달이 든 날은 감정이 선명해지고 직관이 잘 맞습니다. 마음이 기우는 쪽을 신뢰해도 좋은 날입니다.`,
    };
  }

  const sunProfileName = sunId ? SUN_SIGN_KO[sunId] : null;
  const aspects = zodiacSkyAspects(profile.id, sunId, moonId);
  if (!sunProfileName || !sunId || !aspects.sun) {
    return {
      kind: "neutral",
      badge: "기준일의 하늘",
      badgeI18n: { key: "fortuneTpl.zodiacSkyBadge", vars: {} },
      detailI18n: { key: "fortuneTpl.zodiacNeutralNoSun", vars: { sign: ref(SIGN_KEY, profile.id, profile.nameKo) } },
      detail: `${profile.nameKo}에게 기준일은 외부 기운의 개입이 적은 날입니다. 자기 계획대로 움직이세요.`,
    };
  }

  // 🔴 태양도 달도 내 자리가 아닌 날 — 예전에는 여기서 언제나 "외부 기운이 강하게 끌어당기지 않는
  //    구간"이라고 썼다. 달이 맞은편(대립)이나 사각에 있어도 그랬다(2026-12-19 게자리·달 양자리 실측).
  //    이제 해·달과 이 별자리의 별자리 단위 각을 계산해 판정과 설명을 정한다(zodiac-sky-reading.mjs).
  //    각과 해설도 별자리 이름처럼 사전 키로 전달해야 언어를 전환할 때 한국어가 섞이지 않는다.
  const sunAspect = aspectLabelKo(aspects.sun);
  const leadBadge = zodiacLeadBadgeKo(aspects);
  const reading = zodiacRelationReadingKo(aspects);
  const sun = ref(SIGN_KEY, sunId, sunProfileName);
  const sign = ref(SIGN_KEY, profile.id, profile.nameKo);
  const sunAngle = `@fortuneVar.sky.angle.${aspects.sun.key}`;
  const sunReading = `@fortuneVar.sky.sun.${aspects.sun.key}`;
  const aspect = aspects.lead?.aspect
    ? `@fortuneVar.sky.${aspects.lead.body}Badge.${aspects.lead.aspect.key}`
    : "@fortuneVar.sky.noMajor";
  const shared: Pick<DayRelation, "kind" | "badge" | "badgeI18n"> = {
    kind: zodiacLeadKind(aspects),
    badge: `태양 ${sunProfileName} · ${leadBadge}`,
    badgeI18n: { key: "fortuneTpl.zodiacSunBadge", vars: { sun, aspect } },
  };
  if (!moonId || !aspects.moon) {
    return {
      ...shared,
      detailI18n: { key: "fortuneTpl.zodiacSunOnly", vars: { sun, sign, sunAspect: sunAngle, sunReading } },
      detail: `기준일 태양은 ${sunProfileName}에 있습니다. ${profile.nameKo}에서 보면 태양은 ${sunAspect} 자리입니다. ${reading}`,
    };
  }
  const moonKo = zodiacNameKoFromEn(moonSignEn);
  const moonAspect = aspectLabelKo(aspects.moon);
  return {
    ...shared,
    detailI18n: {
      key: "fortuneTpl.zodiacNeutral",
      vars: {
        sun, sign,
        moon: ref(SIGN_KEY, moonId, moonKo),
        moonAspect: `@fortuneVar.sky.angle.${aspects.moon.key}`,
        sunAspect: sunAngle,
        moonReading: `@fortuneVar.sky.moon.${aspects.moon.key}`,
        sunReading,
      },
    },
    detail: `기준일 태양은 ${sunProfileName}, 달은 ${moonKo}에 있습니다. ${profile.nameKo}에서 보면 달은 ${moonAspect}, 태양은 ${sunAspect} 자리입니다. ${reading}`,
  };
}

const SUN_SIGN_KO: Record<string, string> = {
  aries: "양자리",
  taurus: "황소자리",
  gemini: "쌍둥이자리",
  cancer: "게자리",
  leo: "사자자리",
  virgo: "처녀자리",
  libra: "천칭자리",
  scorpio: "전갈자리",
  sagittarius: "궁수자리",
  capricorn: "염소자리",
  aquarius: "물병자리",
  pisces: "물고기자리",
};
