'use client';
import { memo, useEffect, useRef, useState } from 'react';
import { cardArtUrl } from '@/lib/catalog/question-shelf.mjs';
import { accessOf, fill, tidy } from '@/lib/marketing/explore-view.mjs';
import s from './Explore.module.css';
import { findPopularService, serviceArtwork } from '@/js/core/popular-services.mjs';

const SPARE = '/images/home/illustrated/yeoni-joy-160.webp';

// 새 표지를 공유하는 상담만 가로로 펼친다. 나머지는 둘러보기 전용 그림과 질문형 포스터를 유지한다.
const SHARED_COVERS = new Set(['fusion-fortune','new-year-ai','karma-destiny-ai', 'heukwol', 'naming-ai', 'saju-sibyl', 'tarot-mindscan', 'nakshatra-ai']);

// 둘러보기에서 이름과 id가 바뀐 상담도 대표 키로 같은 표지를 찾는다.
export function CardArt({ card, sizes, eager, first }) {
  const { id, concept, pos, fk } = card;
  const [broken, setBroken] = useState(0);
  const image = useRef(null);
  useEffect(() => {
    const node = image.current;
    if (node?.complete && node.currentSrc && !node.naturalWidth) setBroken(1);
  }, []);
  const serviceId = findPopularService(fk)?.id || id;
  const artwork = !broken && !concept && SHARED_COVERS.has(serviceId) && serviceArtwork(serviceId);
  const cover = width => concept ? cardArtUrl(id, width) : `/images/explore/cards/${id}-${width}.webp`;
  const [small, large] = concept ? [360, 720] : [320, 640];
  const src = artwork?.src || (broken ? SPARE : cover(small));
  const srcSet = artwork?.srcSet || (broken ? undefined : `${cover(small)} ${small}w, ${cover(large)} ${large}w`);
  return (
    <picture>
      {/* eslint-disable-next-line @next/next/no-img-element -- 크기별로 미리 만든 webp */}
      <img
        ref={image} src={src} srcSet={srcSet} sizes={broken ? undefined : sizes}
        width={artwork ? 480 : small} height={artwork ? 320 : concept ? 480 : small} data-wide={artwork ? '' : undefined}
        alt="" loading={eager || first ? 'eager' : 'lazy'} {...(first && { fetchPriority:'high' })} decoding="async"
        hidden={broken > 1} style={pos && !artwork ? { objectPosition:pos } : undefined}
        onError={() => setBroken(step => step + 1)}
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
        suppressHydrationWarning // 앱에서는 스토어 가격 스크립트가 React 보다 먼저 이 글자를 바꾼다.
      >{label}</b>
      {notes.map(note => <i key={note}>{note}</i>)}
    </span>
  );
}

function EntryCard({ card, by, copy, promo, until, first, eager }) {
  const [failed, setFailed] = useState(false);
  const { href, title, intro, art } = card.entry;
  // 휴대폰에서는 실제 폭(84vw)보다 작게 알려 480px 그림(약 41KB)을 받게 한다. 그대로 두면 960px(약 115KB)을 받아 첫 화면이 늦다.
  const sizes = '(min-width: 920px) 324px, (min-width: 640px) 44vw, (min-resolution: 2.5dppx) 40vw, 60vw';
  return (
    <article className={s.entry} aria-label={card.n}>
      <a className={s.entryGuide} href={href} data-explore-service={card.id} aria-label={card.n + ' 상담 내용 보기'}>
        {failed ? <CardArt card={card} sizes={sizes} eager={eager} first={first} /> : (
          <picture>
            {/* eslint-disable-next-line @next/next/no-img-element -- approved responsive covers */}
            <img src={art[0].src} srcSet={art.map(image => image.src + ' ' + image.width + 'w').join(', ')}
              width={480} height={270} sizes={sizes} alt="" decoding="async"
              loading={first || eager ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'}
              onError={() => setFailed(true)} />
          </picture>
        )}
        <span className={s.entryName}>{card.n}{by && <> · {by}</>}</span>
        <strong>{tidy(title)}</strong>
        <span className={s.entryIntro}>{intro}</span>
        <Price card={card} copy={copy} promo={promo} until={until} />
        <span className={s.guideButton}>상담 내용 보기</span>
      </a>
      <a className={s.start} href={card.href} data-explore-direct={card.id} aria-label={card.n + ' 바로 시작하기'}>
        바로 시작하기
      </a>
    </article>
  );
}

function ExploreCard({ card, copy, promo, until, sizes, eager, first, why, recommended, action }) {
  const by = hosts(card, copy.by);
  if (card.entry && !recommended && !action) {
    return <EntryCard card={card} by={by} copy={copy} promo={promo} until={until} first={first} eager={eager} />;
  }
  return (
    <a className={s.card} href={card.href} data-explore-service={card.id} data-cd-card={recommended ? 'home.explore.pick.' + card.id : undefined}>
      <CardArt card={card} sizes={sizes} eager={eager} first={first} />
      <span className={s.q}>{tidy(card.q)}</span>
      <span className={s.n}>{card.n}{by && <> · <span>{by}</span></>}</span>
      <Price card={card} copy={copy} promo={promo} until={until} />
      {why && <span className={s.why}>{why}</span>}
      {action && <span className={s.primary}>{action}</span>}
    </a>
  );
}

export default memo(ExploreCard);
