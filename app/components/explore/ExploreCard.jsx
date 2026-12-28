'use client';
import { memo, useEffect, useRef, useState } from 'react';
import { accessOf, fill, tidy } from '@/lib/marketing/explore-view.mjs';
import s from './Explore.module.css';
import { serviceArtwork } from '@/js/core/popular-services.mjs';

const SPARE = '/images/home/illustrated/yeoni-joy-160.webp';
const set = (base, type) => `${base}-360.${type} 360w, ${base}-720.${type} 720w`;

// 그림을 못 받으면 연이 그림으로, 그것도 안 되면 빈칸으로 둔다. 깨진 그림 표시는 보이지 않는다.
export function Poster({ name, pos, sizes, eager, first, portrait = false }) {
  const [broken, setBroken] = useState(0);
  const image = useRef(null);
  useEffect(() => {
    const node = image.current;
    if (node?.complete && node.currentSrc && !node.naturalWidth) setBroken(1);
  }, []);
  const base = '/images/posters/' + name;
  const featured = portrait && serviceArtwork(name);
  const artwork = broken ? null : featured;
  const spare = broken > (featured ? 1 : 0);
  const src = artwork?.src || (spare ? SPARE : base + '-360.webp');
  return (
    <picture>
      {!artwork && !spare && <source type="image/avif" srcSet={set(base, 'avif')} sizes={sizes} />}
      <img
        ref={image} src={src} srcSet={artwork?.srcSet || (spare ? undefined : set(base, 'webp'))} sizes={spare ? undefined : sizes}
        width={artwork ? 480 : 360} height={artwork ? 320 : 480} data-wide={artwork ? '' : undefined} alt="" loading={eager || first ? 'eager' : 'lazy'} {...(first && { fetchPriority:'high' })} decoding="async" hidden={broken > (featured ? 2 : 1)}
        style={pos && !artwork ? { objectPosition:pos } : undefined} onError={() => setBroken(step => step + 1)}
      />
    </picture>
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
      >{label}</b>
      {notes.map(note => <i key={note}>{note}</i>)}
    </span>
  );
}

function ExploreCard({ card, copy, promo, until, sizes, eager, first, why, recommended, action }) {
  const poster = <Poster portrait name={card.img || card.id} pos={card.pos} sizes={sizes} eager={eager} first={first} />;
  const by = hosts(card, copy.by);
  return (
    <a className={s.card} href={card.href} data-explore-service={card.id} data-cd-card={recommended ? 'home.explore.pick.' + card.id : undefined}>
      {poster}
      <span className={s.q}>{tidy(card.q)}</span>
      <span className={s.n}>{card.n}{by && <> · <span>{by}</span></>}</span>
      <Price card={card} copy={copy} promo={promo} until={until} />
      {why && <span className={s.why}>{why}</span>}
      {action && <span className={s.primary}>{action}</span>}
    </a>
  );
}

export default memo(ExploreCard);
