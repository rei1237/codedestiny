'use client';
import { useFortunePromoActive } from '@/app/hooks/useFortunePromo';
import { isFree } from '@/lib/marketing/explore-view.mjs';
import ExploreCard from './ExploreCard';
import s from './Explore.module.css';
import f from '../../free/free.module.css';

const SIZES = '(min-width:900px) 247px, (min-resolution:2.5dppx) 24vw, 38vw';

/**
 * 무료 목록의 카드. 둘러보기와 같은 카드를 쓴다.
 * 첫 HTML에는 모든 링크를 싣고, 무료 기간이 끝나면 유료가 되는 카드는 data-dated 를 붙여 두고 행사 표시(main 의 data-promo-hold)가 없으면 CSS로 숨긴다.
 */
export default function FreeCards({ groups, copy, until }) {
  const promo = useFortunePromoActive();
  const shown = groups
    .map(group => ({ ...group, cards: promo === null ? group.cards : group.cards.filter(card => isFree(card, promo)) }))
    .filter(group => group.cards.length);
  // 시계를 읽기 전(첫 HTML)에만 붙는다. 읽은 뒤에는 위에서 이미 걸러졌다. 묶음 전체가 유료로 바뀌면 그 묶음과 바로 가기 버튼도 함께 숨는다.
  const dated = (...cards) => (promo === null && !cards.some(card => isFree(card, false)) ? '' : undefined);
  return (
    <>
      <nav className={f.jump} aria-label="주제별 바로 가기">
        {shown.map(({ id, title, cards }) => <a key={id} href={`#${id}`} data-dated={dated(...cards)}>{title}</a>)}
      </nav>
      {shown.map(({ id, title, cards }, row) => (
        <section key={id} id={id} className={f.group} data-dated={dated(...cards)} aria-labelledby={`free-${id}`}>
          <h2 id={`free-${id}`}>{title}</h2>
          <div className={s.grid}>
            {cards.map((card, index) => (
              <div key={card.id} className={f.slot} data-dated={dated(card)}>
                <ExploreCard card={card} copy={copy} promo={promo} until={until} sizes={SIZES} first={!row && index < 2} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
