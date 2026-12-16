/**
 * 운명의 나침반 하우스 — 상수/매핑 데이터(순수 데이터, 로직 없음 · STEP 5-1).
 * 근거: docs/destiny-compass/step3-architecture.md §3.
 * 방향 라벨의 12로케일 i18n 사전은 _lib/copy.ts 의 directionLabel/directionShortLabel 로 등록되었다.
 */
import type {
  DirectionKey,
  EmotionKey,
  ScoreBand,
  Weather,
} from "./types";

// 방향 도메인 목록(나침반 8방향)
export const DIRECTION_KEYS: readonly DirectionKey[] = [
  "career", "venture", "study", "relationship",
  "love", "wealth", "health", "rest",
] as const;

// 감정 체크인 목록 + ko 라벨
export const EMOTION_KEYS: readonly EmotionKey[] = [
  "tired", "anxious", "confused", "numb", "hopeful", "excited",
] as const;

export const EMOTION_LABEL_KO: Record<EmotionKey, string> = {
  tired: "지침",
  anxious: "불안",
  confused: "혼란",
  numb: "무덤덤",
  hopeful: "기대",
  excited: "설렘",
};

// 스코어 밴드 임계값(0..100): >=strong→strong, >=steady→steady, 그 외 caution
export const BAND_THRESHOLD: Record<Exclude<ScoreBand, "caution">, number> = {
  strong: 70,
  steady: 45,
};

// momentum(0..100) → weather. 큰 값부터 매칭.
export const WEATHER_THRESHOLD: ReadonlyArray<readonly [number, Weather]> = [
  [75, "clear"],
  [55, "breeze"],
  [35, "fog"],
  [0, "storm"],
] as const;

// 자미 12궁(palace id) → 방향 기여. palace id는 ziwei-types.ts ZiweiPalaceId 정본.
export const ZIWEI_PALACE_DIRECTION: Record<string, ReadonlyArray<readonly [DirectionKey, number]>> = {
  career: [["career", 1]],
  wealth: [["wealth", 1]],
  property: [["wealth", 1], ["rest", 0.5]],
  spouse: [["love", 1]],
  friends: [["relationship", 1]],
  siblings: [["relationship", 1]],
  travel: [["venture", 1], ["career", 0.5]],
  children: [["venture", 1]],
  health: [["health", 1]],
  fortune: [["rest", 1], ["health", 0.5]],
  parents: [["relationship", 1], ["study", 0.5]],
  ming: [], // 명궁 = 전역 강도 부스트(로직에서 처리)
};

// 자미 보좌성 → study 기여(문서·학문)
export const ZIWEI_STUDY_STARS: readonly string[] = ["문창", "문곡"] as const;
