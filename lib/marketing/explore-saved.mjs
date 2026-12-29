// 이 기기에 남은 즐겨찾기와 최근 본 운세. 옛 "모든 운세" 창이 쓰던 자리를 그대로 이어 쓴다.
const RECENT_NAME = 'cd.fortuneRecent.v1';
const FAVORITES_NAME = 'cd.fortuneFavorites.v1';
const RECENT_LIMIT = 8;
const SHELF_LIMIT = 12;

// 옛 창에서 쓰던 이름 → 둘러보기 카드 이름
export const OLD_IDS = {
  heukwol:'year-caution', 'master-love-codex':'love-pattern', 'fortune-tea-house':'tarot-three', 'love-secret-ai':'love-now',
  'neo-operation-room':'neo-direct-strategy', 'new-year-ai':'new-year-2027', 'life-book-ai':'life-golden-map', 'naming-ai':'baby-naming',
  'fusion-fortune':'six-arts-fusion', 'today-hub':'daily-fortune', 'saju-compatibility':'compatibility',
};

function read(key) {
  try {
    const list = JSON.parse(globalThis.localStorage.getItem(key));
    return Array.isArray(list) ? [...new Set(list.filter(id => typeof id === 'string' && id).map(id => (Object.hasOwn(OLD_IDS, id) ? OLD_IDS[id] : id)))] : [];
  } catch { return []; }
}

function write(key, list) {
  try { globalThis.localStorage.setItem(key, JSON.stringify(list)); } catch { /* 저장이 막힌 브라우저에서는 남기지 않는다. */ }
}

export function readSaved() {
  const kept = read(FAVORITES_NAME);
  return { kept, ids:[...new Set([...kept, ...read(RECENT_NAME)])] };
}

export const savedCards = (cards, ids) => ids.map(id => cards.find(card => card.id === id)).filter(Boolean).slice(0, SHELF_LIMIT);

export function noteRecent(id) {
  write(RECENT_NAME, [id, ...read(RECENT_NAME).filter(other => other !== id)].slice(0, RECENT_LIMIT));
}

export function toggleKept(id) {
  const before = read(FAVORITES_NAME);
  const kept = before.includes(id) ? before.filter(other => other !== id) : [id, ...before];
  write(FAVORITES_NAME, kept);
  return kept;
}
