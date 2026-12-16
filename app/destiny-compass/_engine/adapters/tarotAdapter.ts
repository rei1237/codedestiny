/**
 * 타로(메이저 아르카나) 어댑터 — 오늘 실제로 뽑은 카드(input.tarotCard, 0~21)를
 * 전통 정위(upright) 상징 의미에 근거해 8방위 기여로 변환한다.
 * 뽑기는 세션(_lib/today-card.ts)이 하루 한 번 하고 그날은 같은 카드를 쓴다. 여기서는 뽑힌 번호만 읽는다.
 */
import type { EngineAdapter } from "./types";
import type { CompassInput, DirectionKey, EngineContribution } from "../types";

interface Arcana {
  /** 카드명(한국어) */
  ko: string;
  /** 핵심 키워드(근거 표시) */
  keyword: string;
  /** 방위 기여(합 ≈ 1) */
  dirs: [DirectionKey, number][];
}

// 메이저 아르카나 22매 → 방위. 전통 정위 의미 기반(상징 원형).
const MAJOR_ARCANA: readonly Arcana[] = [
  { ko: "바보", keyword: "새로운 시작·도약", dirs: [["venture", 0.6], ["study", 0.4]] },
  { ko: "마법사", keyword: "의지·실현", dirs: [["venture", 0.55], ["career", 0.45]] },
  { ko: "여사제", keyword: "직관·내면", dirs: [["study", 0.55], ["rest", 0.45]] },
  { ko: "여황제", keyword: "풍요·돌봄", dirs: [["love", 0.5], ["wealth", 0.5]] },
  { ko: "황제", keyword: "권위·구조", dirs: [["career", 0.6], ["wealth", 0.4]] },
  { ko: "교황", keyword: "배움·가르침", dirs: [["study", 0.55], ["relationship", 0.45]] },
  { ko: "연인", keyword: "결합·선택", dirs: [["love", 0.6], ["relationship", 0.4]] },
  { ko: "전차", keyword: "추진·승리", dirs: [["career", 0.5], ["venture", 0.5]] },
  { ko: "힘", keyword: "용기·인내", dirs: [["health", 0.55], ["love", 0.45]] },
  { ko: "은둔자", keyword: "성찰·고요", dirs: [["study", 0.5], ["rest", 0.5]] },
  { ko: "운명의 수레바퀴", keyword: "전환·기회", dirs: [["wealth", 0.55], ["venture", 0.45]] },
  { ko: "정의", keyword: "균형·공정", dirs: [["career", 0.5], ["relationship", 0.5]] },
  { ko: "매달린 사람", keyword: "멈춤·새 관점", dirs: [["rest", 0.6], ["study", 0.4]] },
  { ko: "죽음", keyword: "변화·매듭", dirs: [["rest", 0.5], ["venture", 0.5]] },
  { ko: "절제", keyword: "조화·절도", dirs: [["health", 0.55], ["relationship", 0.45]] },
  { ko: "악마", keyword: "집착 점검", dirs: [["wealth", 0.5], ["health", 0.5]] },
  { ko: "탑", keyword: "급변·재정비", dirs: [["rest", 0.55], ["venture", 0.45]] },
  { ko: "별", keyword: "희망·치유", dirs: [["study", 0.5], ["health", 0.5]] },
  { ko: "달", keyword: "직관·불확실", dirs: [["rest", 0.55], ["love", 0.45]] },
  { ko: "태양", keyword: "성취·활력", dirs: [["career", 0.5], ["love", 0.5]] },
  { ko: "심판", keyword: "각성·부름", dirs: [["venture", 0.55], ["study", 0.45]] },
  { ko: "세계", keyword: "완성·성취", dirs: [["career", 0.5], ["relationship", 0.5]] },
];

export const TAROT_CARD_COUNT = MAJOR_ARCANA.length;

export const tarotAdapter: EngineAdapter = {
  system: "tarot",
  baseWeight: 0.15,
  isAvailable(input: CompassInput): boolean {
    return Number.isInteger(input.tarotCard) && Boolean(MAJOR_ARCANA[input.tarotCard as number]);
  },
  async contribute(input: CompassInput): Promise<EngineContribution> {
    const card = MAJOR_ARCANA[input.tarotCard as number];
    const directions: Partial<Record<DirectionKey, number>> = Object.fromEntries(card.dirs);

    return {
      directions,
      // 상징 신호 — 명식 확정 신호(사주·자미)보다 낮은 품질.
      dataQuality: 0.7,
      // 🔴 evidence[0] 고정 — CompassReport가 이 term으로 운명 도감 카드를 수집한다(`tarot:바보`).
      //    역방향(역위)은 이 엔진이 뽑지 않는다. 없는 것을 근거로 만들지 않기 위해 정위만 남긴다.
      evidence: [
        { system: "tarot", term: `${card.ko}(정위)`, detail: card.keyword, id: "tarot.card", group: "today" },
        {
          system: "tarot",
          term: "카드가 가리키는 방향",
          detail: card.dirs.map(([dir, w]) => `${dir} ${Math.round(w * 100)}%`).join(" · "),
          id: "tarot.dirs",
          group: "today",
        },
      ],
    };
  },
};
