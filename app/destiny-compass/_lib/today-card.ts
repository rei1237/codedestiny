/**
 * 오늘의 카드 — 실제로 뽑는다(브라우저 난수). 같은 사람은 그날 한 장만 뽑고, 뽑은 카드는 이 기기에 남겨
 * 하루 안에 다시 계산해도 바뀌지 않는다. 결과 스냅샷(input.tarotCard)에도 함께 저장된다.
 */
import { TAROT_CARD_COUNT } from "../_engine/adapters/tarotAdapter";

const STORAGE_KEY = "cd-compass:today-card.v1";

function draw(count: number): number {
  // 나머지 치우침 없이 고르게 뽑는다.
  const limit = Math.floor(0x1_0000_0000 / count) * count;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer); while (buffer[0] >= limit);
  return buffer[0] % count;
}

/** @param owner 사람을 가르는 해시(생년 정보 원문을 저장하지 않는다) */
export function drawTodayCard(dateSeed: string, owner: string): number {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") as { date?: string; owner?: string; card?: number } | null;
    if (saved?.date === dateSeed && saved.owner === owner && Number.isInteger(saved.card) && saved.card! >= 0 && saved.card! < TAROT_CARD_COUNT) return saved.card!;
  } catch {
    /* 저장소를 못 쓰면 새로 뽑는다 */
  }
  const card = draw(TAROT_CARD_COUNT);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: dateSeed, owner, card }));
  } catch {
    /* 저장 실패 — 이번 결과 스냅샷에는 카드가 남는다 */
  }
  return card;
}
