import { resolveChemiGrade } from "@/lib/idol-chemi";
import { josa } from "./favoriteDestinyContent";

type GradeMeta = {
  destinyGrade: string;
  gradeTitle: string;
  pairingTitle: string;
};

// 오라·무드·한마디는 이름 해시가 아니라 두 사람의 사주에서 나온다(2026-12-16).
//   오라 이름 = 최애의 일간 / 카드 재질 = 내 일간에서 본 최애의 십성 / 색 = 최애 일간의 오행
//   에디션 = 가장 높은 지표 / 무드 = 지표 순위와 도화·화개·충 신호 / 한마디 = 십성 갈래
const AURA_BY_STEM: Record<string, string> = {
  甲: "맑은 공명", 乙: "코튼 스타", 丙: "선셋 벨벳", 丁: "별빛 공명", 戊: "가을의 울림",
  己: "장미 성운", 庚: "블루 플레어", 辛: "유리 새벽", 壬: "네온 심연", 癸: "오로라 리듬",
};
const AURA_REASON: Record<string, string> = {
  甲: "곧게 뻗는 큰 나무", 乙: "부드럽게 감기는 꽃가지", 丙: "한낮의 태양", 丁: "어둠 속 등불", 戊: "묵직한 큰 산",
  己: "꽃을 키우는 밭", 庚: "벼려지는 강철", 辛: "맑게 깎인 보석", 壬: "깊은 바다", 癸: "새벽을 적시는 비",
};
const STEM_KO: Record<string, string> = { 甲: "갑목", 乙: "을목", 丙: "병화", 丁: "정화", 戊: "무토", 己: "기토", 庚: "경금", 辛: "신금", 壬: "임수", 癸: "계수" };
const COLOR_BY_STEM: Record<string, string> = {
  甲: "#2DD4BF", 乙: "#2DD4BF", 丙: "#FB7185", 丁: "#F472B6", 戊: "#F59E0B", 己: "#F59E0B", 庚: "#A78BFA", 辛: "#C084FC", 壬: "#60A5FA", 癸: "#22D3EE",
};
const MATERIAL_BY_TEN_GOD: Record<string, string> = {
  비견: "Silver Echo", 겁재: "Neon Prism", 식신: "Clear Velvet", 상관: "Crystal Haze", 편재: "Starlight Chrome",
  정재: "Rose Quartz Film", 편관: "Midnight Opal", 정관: "Starlight Chrome", 편인: "Midnight Opal", 정인: "Aurora Glass",
};
type ScoreAxis = "emotion" | "excitement" | "stability" | "fanBias" | "longTerm" | "communication";
const AXES: ScoreAxis[] = ["excitement", "emotion", "fanBias", "stability", "longTerm", "communication"];
const MOOD_BY_AXIS: Record<ScoreAxis, string> = { emotion: "치유형", excitement: "설렘형", stability: "안정형", fanBias: "응원형", longTerm: "서사형", communication: "직진형" };
const EDITION_BY_AXIS: Record<ScoreAxis, string> = {
  excitement: "LIMITED AURA CARD", emotion: "FANSIGN EDITION", communication: "FANSIGN EDITION", fanBias: "BACKSTAGE PASS", stability: "DESTINY VERIFIED", longTerm: "DESTINY VERIFIED",
};
const FANSIGN_BY_GROUP: Record<string, string> = {
  비겁: "우리는 같은 기운으로 태어났어요. 네가 웃는 순간을 나는 먼저 알아봐요.",
  식상: "너를 보면 내 안의 말이 노래가 돼요. 오늘의 마음은 글로 남겨요.",
  재성: "너는 내가 손을 뻗게 하는 별이에요. 오늘은 한 걸음만 더 가까이 가요.",
  관성: "너를 보면 등이 곧게 펴져요. 오늘 할 일 하나를 끝내고 만나러 갈게요.",
  인성: "너는 나를 쉬게 하는 빛이에요. 지친 날의 첫 곡은 늘 네 노래예요.",
};
const GROUP_OF: Record<string, string> = { 비견: "비겁", 겁재: "비겁", 식신: "식상", 상관: "식상", 편재: "재성", 정재: "재성", 편관: "관성", 정관: "관성", 편인: "인성", 정인: "인성" };

/** 두 사람의 사주에서 이미 계산된 사실. 이름은 들어오지 않는다. */
export type BiasMetaFacts = {
  favoriteDayStem: string;
  /** 내 일간에서 본 최애의 십성 */
  tenGod: string;
  scores: Record<ScoreAxis, number>;
  /** 최애 일지의 도화·화개, 두 사람 연지·일지 사이의 충 */
  hasCharm: boolean;
  hasMystic: boolean;
  hasClash: boolean;
};

const rankedAxes = (scores: BiasMetaFacts["scores"]) => [...AXES].sort((x, y) => scores[y] - scores[x] || AXES.indexOf(x) - AXES.indexOf(y));

/** 등급표 정본은 lib/idol-chemi/engine/score.js(서버 공유 스냅샷도 같은 표를 쓴다). */
export function getDestinyGrade(score: number): GradeMeta {
  const row = resolveChemiGrade(score);
  return { destinyGrade: row.grade, gradeTitle: row.gradeTitle, pairingTitle: row.pairingTitle };
}

export function getAuraTheme(facts: BiasMetaFacts) {
  const stem = AURA_BY_STEM[facts.favoriteDayStem] ? facts.favoriteDayStem : "戊";
  return {
    auraType: AURA_BY_STEM[stem],
    auraReason: `${STEM_KO[stem]} 일간, ${AURA_REASON[stem]}의 빛`,
    auraMaterial: MATERIAL_BY_TEN_GOD[facts.tenGod] || "Silver Echo",
    energyColor: COLOR_BY_STEM[stem],
    editionLabel: EDITION_BY_AXIS[rankedAxes(facts.scores)[0]],
  };
}

/** 사주 신호가 먼저 서고, 남은 자리는 높은 지표 순서로 채운다. */
export function getMoodKeywords(facts: BiasMetaFacts, count = 3) {
  const signals = [facts.hasMystic ? "몽환형" : "", facts.hasClash ? "폭발형" : "", facts.hasCharm ? "설렘형" : ""].filter(Boolean).slice(0, 2);
  return [...new Set([...signals, ...rankedAxes(facts.scores).map((axis) => MOOD_BY_AXIS[axis])])].slice(0, count);
}

export function getFansignMessage(facts: BiasMetaFacts) {
  return FANSIGN_BY_GROUP[GROUP_OF[facts.tenGod] || "비겁"];
}

export function getPairingAlias(userName: string, biasName: string, score: number) {
  const compactUser = String(userName || "YOU").trim().slice(0, 10) || "YOU";
  const compactBias = String(biasName || "BIAS").trim().slice(0, 10) || "BIAS";

  if (score >= 90) return `${compactUser} x ${compactBias} Miracle Unit`;
  if (score >= 75) return `${compactUser} x ${compactBias} Glow Unit`;
  if (score >= 60) return `${compactUser} x ${compactBias} Spark Unit`;
  if (score >= 40) return `${compactUser} x ${compactBias} Rhythm Unit`;
  return `${compactUser} x ${compactBias} Signal Unit`;
}

export function getStageAuraComment(score: number, auraType: string) {
  const aura = josa(auraType, "이가");
  if (score >= 90) return `무대 한가운데에서 ${aura} 크게 번져 온 객석이 함께 물드는 사이`;
  if (score >= 75) return `조명이 켜지는 순간 ${aura} 살아나 눈을 뗄 수 없는 사이`;
  if (score >= 60) return `공연이 끝난 뒤에도 ${aura} 남아 천천히 깊어지는 사이`;
  if (score >= 40) return `만날 때마다 ${aura} 한 겹씩 더해지는 사이`;
  return `멀리서도 ${aura} 은은하게 닿아 궁금해지는 사이`;
}

export function getCheerPoint(score: number, relationMood: string) {
  if (score >= 90) return `두 기운이 크게 울리는 사이예요. ${relationMood}답게 짧은 한마디만 남겨도 오래 기억돼요.`;
  if (score >= 75) return `마음이 잘 통하는 사이예요. 하루 한 번 ${relationMood}답게 인사를 남기면 여운이 길게 이어져요.`;
  if (score >= 60) return `쌓일수록 단단해지는 사이예요. 같은 요일, 같은 시간에 ${relationMood}답게 마음을 이어 가면 도움이 돼요.`;
  if (score >= 40) return `천천히 열리는 사이예요. 한 주에 두 번만 ${relationMood}답게 마음을 전하면 도움이 돼요.`;
  return `결이 달라서 더 궁금한 사이예요. 내 하루를 먼저 돌본 다음 ${relationMood}답게 마음을 보내면 도움이 돼요.`;
}
