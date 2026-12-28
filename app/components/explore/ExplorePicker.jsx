'use client';
import { useEffect, useRef } from 'react';
import { PICK_CONCERNS, PICK_MODES, drawPicks, pickCandidates, pickReasons } from '@/lib/marketing/explore-picks.mjs';
import { fill } from '@/lib/marketing/explore-view.mjs';
import ExploreCard from './ExploreCard';
import s from './Explore.module.css';

const at = (tree, path) => path.split('.').reduce((node, key) => node?.[key], tree);

function Question({ label, options, names, onAnswer }) {
  return (
    <>
      <h3 className={s.ask} tabIndex={-1} data-step>{label}</h3>
      <div className={s.answers}>
        {options.map(id => <button key={id} type="button" onClick={() => onAnswer(id)}>{names[id]}</button>)}
      </div>
    </>
  );
}

/** 두 번 고르면 카드 세 장을 뽑는다. 뽑은 결과(pick)는 부모가 들고 있어 상품에 다녀와도 그대로 있다. */
export default function ExplorePicker({ cards, copy, promo, until, pick, onPick }) {
  const root = useRef(null);
  const text = copy.pick;
  const { concern, mode, ids, seen, round } = pick;
  const step = concern ? (mode ? 'cards' : 'mode') : 'concern';

  useEffect(() => {
    if (!round) return;
    const target = root.current?.querySelector('[data-step]');
    target?.focus({ preventScroll:true });
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 위에 붙어 있는 머리글에 제목이 가리지 않을 만큼은 .picker 의 scroll-margin-top 이 정한다.
    const top = root.current.getBoundingClientRect().top;
    if (top < parseFloat(getComputedStyle(root.current).scrollMarginTop) - 1 || top > innerHeight * .4) root.current.scrollIntoView({ block:'start', behavior:smooth ? 'smooth' : 'instant' });
  }, [round]);

  const candidates = step === 'cards' ? pickCandidates(cards, concern, mode, promo) : [];
  const picks = ids.map(id => candidates.find(item => item.card.id === id)).filter(Boolean);
  const reasons = picks.length ? pickReasons(picks, concern, mode, promo) : [];

  const move = patch => onPick({ concern:null, mode:null, ids:[], seen:[], ...patch, round:round + 1 });
  const draw = (nextMode, before) => {
    const drawn = drawPicks(pickCandidates(cards, concern, nextMode, promo), { seen:before }).map(item => item.card.id);
    move({ concern, mode:nextMode, ids:drawn, seen:[...before, ...drawn] });
  };

  return (
    <section className={s.picker} ref={root} aria-label={copy.strip.title}>
      <header>
        {/* eslint-disable-next-line @next/next/no-img-element -- 크기별로 미리 만든 webp */}
        <img className={s.face} src="/images/explore/yeoni-guide-160.webp" srcSet="/images/explore/yeoni-guide-160.webp 160w, /images/explore/yeoni-guide-320.webp 320w" sizes="(min-width:900px) 112px, 60px" width="160" height="160" alt="" />
        <h2 {...(step === 'cards' && { tabIndex:-1, 'data-step':true })}>{step === 'cards' ? text.title : text.asking}</h2>
      </header>
      {concern && (
        <ol className={s.asked}>
          <li><span>{text.concern}</span><button type="button" aria-label={fill(text.change, { answer:text.concerns[concern] })} onClick={() => move({})}>{text.concerns[concern]}</button></li>
          {mode && <li><span>{text.mode}</span><button type="button" aria-label={fill(text.change, { answer:text.modes[mode] })} onClick={() => move({ concern })}>{text.modes[mode]}</button></li>}
        </ol>
      )}
      {step === 'concern' && <Question label={text.concern} options={PICK_CONCERNS.map(item => item.id)} names={text.concerns} onAnswer={id => move({ concern:id })} />}
      {step === 'mode' && <Question label={text.mode} options={PICK_MODES} names={text.modes} onAnswer={id => draw(id, [])} />}
      {step === 'cards' && (
        <>
          <div className={s.three} key={round} data-deal={round ? '' : undefined}>
            {picks.map((item, index) => (
              <ExploreCard key={item.card.id} card={item.card} copy={copy} promo={promo} until={until} sizes="(min-width:900px) 128px, 96px" eager order={index} why={at(copy.reason, reasons[index])} />
            ))}
          </div>
          <div className={s.again}>
            <button type="button" className={s.primary} onClick={() => draw(mode, seen)}>{text.again}</button>
            <button type="button" onClick={() => move({})}>{text.restart}</button>
          </div>
        </>
      )}
    </section>
  );
}
