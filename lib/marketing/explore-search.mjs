// 둘러보기 검색. 카탈로그를 통째로 읽으므로 검색을 시작할 때만 불러온다(첫 화면 JS 에 넣지 않는다).
import { catalogEntries, exploreOnlyEntries, searchExplore } from './explore-catalog.mjs';
import { CONCERNS, EXPLORE_CONCEPTS } from '../catalog/service-discovery.mjs';

// texts: 외국어 화면이면 그 언어의 화면 문구(explore.json). 번역된 질문·이름·주제·방식으로도 찾히게 더한다.
const localWords = (card, texts) => (texts ? [
  card.q, card.n, texts.method[card.m], ...card.t.map(topic => texts.topic[topic]),
  ...CONCERNS.filter(concern => concern.items.includes(card.id)).map(concern => texts.worry[concern.id]),
] : []);

export function searchIndex({ registry, copy, cards, texts = null, now = Date.now() }) {
  const byId = new Map(cards.map(card => [card.id, card]));
  const rows = [...catalogEntries(registry, copy, now), ...exploreOnlyEntries()].filter(entry => byId.has(entry.id)).map(entry => (
    texts ? { ...entry, synonyms:[...entry.synonyms, ...localWords(byId.get(entry.id), texts)] } : entry));
  const concepts = cards.filter(card => card.concept).map(card => {
    const meta = EXPLORE_CONCEPTS[card.id];
    return { id:card.id, name:card.n, displayName:card.n, question:card.q, desc:meta.desc,
      keywords:[card.n, card.q, meta.desc, ...meta.k, ...meta.s].join(' '), cardKeywords:meta.k,
      synonyms:[...meta.s, ...localWords(card, texts)], topics:[], legacy:[], brandName:[], free:false };
  });
  return [...rows, ...concepts];
}

export function findCards(index, query) {
  const { matches, suggestions } = searchExplore(index, query);
  return { matches:matches.map(item => item.id), suggestions:suggestions.map(item => item.id) };
}
