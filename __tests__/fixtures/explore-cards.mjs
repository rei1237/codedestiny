// 둘러보기(/ggulggul/services/) 한국어 카드. 화면과 같은 함수로 만들어 시험이 실제 진입점을 본다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exploreCards, exploreConceptCards } from '../../lib/marketing/explore-cards.mjs';

const json = file => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
export const cards = exploreCards(json('lib/marketing/yehwa-home.generated.json'), json('public/i18n/ko/catalog.json'));
// 질문형 상담 카드(판매 상태가 열린 것만 화면에 더해진다).
export const conceptCards = exploreConceptCards(json('public/i18n/ko/concept.json'));
export function exploreCard(id) {
  const found = cards.filter(card => card.id === id);
  assert.equal(found.length, 1, '둘러보기 카드는 하나여야 한다: ' + id);
  return found[0];
}
// 상담 문안의 식별자 → 둘러보기 카드(같은 상품이라도 카드 이름은 고민 중심이다).
export const SIGNATURE_CARDS = {
  heukwol: 'year-caution', 'master-love-codex': 'love-pattern', 'fortune-tea-house': 'tarot-three', 'love-secret-ai': 'love-now',
  'neo-operation-room': 'neo-direct-strategy', 'new-year-ai': 'new-year-2027', 'life-book-ai': 'life-golden-map', 'fusion-fortune': 'six-arts-fusion',
};
