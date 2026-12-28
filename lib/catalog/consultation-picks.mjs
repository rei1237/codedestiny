// 상담 상세 하단 「다음 상담, 카드 한 장」 덱의 후보(2026-12-22 사용자 요청: 이미지 + 타로 카드 한 장 뽑기 연출).
// 순수 함수다. 서버(page.tsx)가 catalogEntries() 결과를 넘겨 계산하고, 화면에는 필요한 필드만 props 로 보낸다.
export const CARD_SPREAD_SIZE = 5;
// 같은 고민 묶음은 둘까지만 앞에 둔다. 덱 전체가 한 주제로 채워지지 않게 나머지는 다른 묶음에서 카탈로그 순서로 채운다.
const SAME_GROUP_FIRST = 2;

/**
 * @param {Array<{id:string,name:string,desc?:string,image?:string,price?:string,consultHref?:string,group?:string,featureKey?:string}>} entries
 * @param {{ currentId?: string, featureKey?: string }} [current]
 */
export function pickConsultations(entries, { currentId = '', featureKey = '' } = {}, size = CARD_SPREAD_SIZE) {
  const pool = entries.filter(entry => entry.consultHref && entry.image);
  const self = pool.find(entry => entry.id === currentId || (featureKey && entry.featureKey === featureKey));
  const others = pool.filter(entry => entry !== self);
  const group = self?.group;
  const near = group ? others.filter(entry => entry.group === group) : [];
  const far = others.filter(entry => !near.includes(entry));
  return [...near.slice(0, SAME_GROUP_FIRST), ...far, ...near.slice(SAME_GROUP_FIRST)]
    .slice(0, size)
    // pool 이 consultHref·image 가 있는 항목만 남기므로 ?? '' 는 타입만 좁힌다.
    .map(({ id, name, desc = '', image, price = '', consultHref }) => ({ id, name, desc, image: image ?? '', price, href: consultHref ?? '' }));
}
