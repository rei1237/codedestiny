'use client';
import { memo, useEffect, useRef, useState } from 'react';
import { accessOf, fill, tidy } from '@/lib/marketing/explore-view.mjs';
import s from './Explore.module.css';

const SPARE = '/images/home/illustrated/yeoni-joy-160.webp';

// 그림을 못 받으면 연이 그림으로, 그것도 안 되면 빈칸으로 둔다. 깨진 그림 표시는 보이지 않는다.
// 카드 그림은 정사각, 질문형 상담(concept)만 3:4 포스터다.
export function CardArt({ id, concept, pos, sizes, eager, first }) {
  const [broken, setBroken] = useState(0);
  const image = useRef(null);
  useEffect(() => {
    const node = image.current;
    if (node?.complete && node.currentSrc && !node.naturalWidth) setBroken(1);
  }, []);
  const base = (concept ? '/images/posters/' : '/images/explore/cards/') + id;
  const [small, large] = concept ? [360, 720] : [320, 640];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 크기별로 미리 만든 webp
    <img
      ref={image} src={broken ? SPARE : `${base}-${small}.webp`} srcSet={broken ? undefined : `${base}-${small}.webp ${small}w, ${base}-${large}.webp ${large}w`}
      sizes={broken ? undefined : sizes} width={small} height={concept ? 480 : small} alt="" loading={eager || first ? 'eager' : 'lazy'}
      fetchPriority={first ? 'high' : undefined} decoding="async" hidden={broken > 1} style={pos ? { objectPosition:pos } : undefined} onError={() => setBroken(step => step + 1)}
    />
  );
}

const hosts = (card, by) => card.by.map(id => by[id]).filter(name => name && !card.n.includes(name)).join('·');

function Price({ card, copy, promo, until }) {
  const { k, w } = accessOf(card, promo);
  const text = copy.price;
  const free = ['free', 'start', 'mostly'].includes(k);
  const purchasable = k === 'won' || k === 'from';
  const label = purchasable ? fill(text[k], { n:Number(w).toLocaleString('ko-KR') }) : text[k];
  const need = copy.need[card.need];
  const dated = free && card.after && promo !== false;
  // 시각을 아직 모를 때(첫 HTML)는 무료 기간을 반드시 함께 적는다.
  const notes = [k === 'start' && text.startNote, promo === null && dated ? until : need || (dated && until), purchasable && card.light && text.light].filter(Boolean);
  return (
    <span className={s.p}>
      <b
        className={free ? s.free : purchasable ? s.won : undefined} data-free={free}
        data-cd-play-price={purchasable ? '' : undefined} data-cd-play-feature={card.fk} data-catalog-won={w || undefined}
        suppressHydrationWarning // 앱에서는 스토어 가격 스크립트가 React 보다 먼저 이 글자를 바꾼다.
      >{label}</b>
      {notes.map(note => <i key={note}>{note}</i>)}
    </span>
  );
}

function ExploreCard({ card, copy, promo, until, sizes, eager, first, why, order }) {
  const art = <CardArt id={card.id} concept={card.concept} pos={card.pos} sizes={sizes} eager={eager} first={first} />;
  const dealt = order !== undefined;
  const by = hosts(card, copy.by);
  return (
    <a className={s.card} href={card.href} data-explore-service={card.id} data-cd-card={dealt ? 'home.explore.pick.' + card.id : undefined} style={dealt ? { '--i':order } : undefined}>
      {dealt ? (
        <span className={s.flip}>
          {art}
          {/* eslint-disable-next-line @next/next/no-img-element -- 크기별로 미리 만든 webp */}
          <img className={s.back} src="/images/explore/card-back-256.webp" width="256" height="256" alt="" />
        </span>
      ) : art}
      <span className={s.q}>{tidy(card.q)}</span>
      <span className={s.n}>{card.n}{by && <> · <span>{by}</span></>}</span>
      <Price card={card} copy={copy} promo={promo} until={until} />
      {why && <span className={s.why}>{why}</span>}
    </a>
  );
}

export default memo(ExploreCard);
