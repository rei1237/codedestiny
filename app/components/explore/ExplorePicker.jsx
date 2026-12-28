'use client';
import { useEffect, useRef, useState } from 'react';
import { PICK_CONCERNS, PICK_MODES, drawPicks, pickCandidates, pickReasons } from '@/lib/marketing/explore-picks.mjs';
import { fill } from '@/lib/marketing/explore-view.mjs';
import ExploreCard, { Poster } from './ExploreCard';
import s from './Explore.module.css';

const at = (tree, path) => path.split('.').reduce((node, key) => node?.[key], tree);
const suits = { people:'reunion-reading', work:'money-bowl', year:'new-year-2027', self:'noble-and-foe' };

// 내린 카드와 이미 확인한 카드만 보존한다. 회전 중 화면을 떠나면 이전 동작은 취소한다.
function Deck({ picks, pick, text, onReveal, onAll }) {
  const deck = useRef(null);
  const locked = useRef(false);
  const [turn, setTurn] = useState(null);
  const [dealing, setDealing] = useState(() => Boolean(pick.round && pick.deal));
  const busy = dealing || turn !== null;

  useEffect(() => {
    if (!busy) return;
    let cancelled = false;
    // 동작 줄이기에서는 CSS 애니메이션이 없으므로 대기 없이 바로 다음 단계로 간다.
    const animations = deck.current.getAnimations?.({ subtree:true }) || [];
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (cancelled) return;
      if (dealing) setDealing(false);
      else onReveal(turn);
    });
    return () => { cancelled = true; };
  }, [busy, dealing, turn, onReveal]);

  function reveal(id) {
    if (busy || locked.current) return;
    locked.current = true;
    setTurn(id);
  }

  return (
    <>
      <p className={s.deckNote}>{text.deckNote}</p>
      <div ref={deck} className={s.deck} aria-busy={busy} data-dealing={dealing || undefined} data-turning={turn || undefined}>
        {picks.map(({ card }, index) => {
          const known = pick.opened?.includes(card.id);
          return (
            <button type="button" key={card.id} disabled={busy} data-selected={turn === card.id || undefined}
              aria-label={known ? card.n : fill(text.openCard, { n:index + 1 })} onClick={() => reveal(card.id)}>
              {known
                ? <Poster portrait name={card.img || card.id} sizes="138px" eager />
                : <span className={s.lotus} />}
            </button>
          );
        })}
      </div>
      <button type="button" className={s.link} disabled={turn !== null} onClick={onAll}>{text.all}</button>
    </>
  );
}

/** 뽑은 결과와 펼친 카드는 부모가 보관하므로 상담을 다녀와도 그대로 이어 볼 수 있다. */
export default function ExplorePicker({ cards, copy, promo, until, pick, onPick, onClose }) {
  const root = useRef(null);
  const lastTap = useRef(null);
  const text = copy.pick;
  const { concern, mode, ids, seen, round } = pick;
  const candidates = mode ? pickCandidates(cards, concern, mode, promo) : [];
  const picks = ids.map(id => candidates.find(item => item.card.id === id)).filter(Boolean);
  const reasons = picks.length ? pickReasons(picks, concern, mode, promo) : [];
  const chosen = picks.find(item => item.card.id === pick.selected);
  const step = !concern ? 'concern' : !mode ? 'mode' : !picks.length ? 'empty'
    : pick.view === 'deck' ? 'deck' : chosen ? 'prize' : 'all';
  const heading = { concern:text.concern, mode:text.mode, deck:text.deck, prize:text.chosen, all:text.title, empty:copy.none.filtered }[step];
  const category = mode ? text.concerns[concern] + ' · ' + text.modes[mode] : text.concerns[concern] || text.asking;

  useEffect(() => {
    if (!round) return;
    const box = root.current;
    box.querySelector('h2')?.focus({ preventScroll:true });
    const smooth = round > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = box.getBoundingClientRect().top;
    if (top < parseFloat(getComputedStyle(box).scrollMarginTop) - 1 || top > innerHeight * .4) box.scrollIntoView({ block:'start', behavior:smooth ? 'smooth' : 'instant' });
  }, [round]);

  const move = patch => onPick({ concern:null, mode:null, ids:[], seen:[], ...patch, round:round + 1 });
  const draw = (nextMode, before) => {
    const drawn = drawPicks(pickCandidates(cards, concern, nextMode, promo), { seen:before }).map(item => item.card.id);
    move({ concern, mode:nextMode, ids:drawn, seen:[...before, ...drawn], view:'deck', deal:true });
  };
  const back = () => {
    if (step === 'all' || step === 'prize') move({ ...pick, view:'deck', selected:null, deal:false });
    else move(mode ? { concern } : {});
  };
  const all = () => move({ ...pick, view:'all', selected:null, deal:false });
  const reveal = id => move({ ...pick, view:'prize', selected:id, opened:[...new Set([...(pick.opened || []), id])], deal:false });

  // 단계가 바뀐 자리에 새 버튼이나 실제 상품 링크가 이어져도 두 번째 탭은 넘기지 않는다.
  function guardTap(event) {
    if (!event.detail || !event.target.closest('button, a')) return;
    const { timeStamp:time, clientX:x, clientY:y } = event;
    const last = lastTap.current;
    if (last && time - last.time < 320 && Math.hypot(x - last.x, y - last.y) < 30) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    lastTap.current = { time, x, y };
  }

  return (
    <section id="yeoni-card-pick" className={s.picker} ref={root} aria-label={copy.strip.title}
      data-stage={step} onClickCapture={guardTap} onKeyDown={event => { if (event.key === 'Escape') onClose(); }}>
      {concern && <button type="button" className={s.prev} aria-label={text.back} onClick={back}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
      </button>}
      <button type="button" className={s.close} aria-label={text.close} onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
      <p className={s.category}>{category}</p>
      <h2 tabIndex={-1}>{heading}</h2>
      {step === 'concern' && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- 공용 추천 안내 그림 */}
          <img className={s.guide} src="/images/explore/yeoni-mascot.webp" width="768" height="768" alt="" decoding="async" />
          <div className={s.suits}>
            {PICK_CONCERNS.map(({ id }) => (
              <button key={id} type="button" onClick={() => move({ concern:id })}>
                {/* eslint-disable-next-line @next/next/no-img-element -- 꽃정원 표지 */}
                <img src={`/images/home/garden-v1/${suits[id]}.webp`} width="480" height="600" alt="" decoding="async" />
                <b>{text.concerns[id]}</b>
              </button>
            ))}
          </div>
        </>
      )}
      {step === 'mode' && (
        <div className={s.modes}>
          {PICK_MODES.map(id => (
            <button key={id} type="button" onClick={() => draw(id, [])}>
              <span><b>{text.modes[id]}</b><small>{text.modeNotes[id]}</small></span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
            </button>
          ))}
        </div>
      )}
      {step === 'deck' && <Deck picks={picks} text={text} pick={pick} onReveal={reveal} onAll={all} />}
      {(step === 'all' || step === 'prize') && (
        <div className={chosen ? s.prize : s.picks}>
          {picks.map((item, index) => (!chosen || chosen === item) && (
            <ExploreCard key={item.card.id} card={item.card} copy={copy} promo={promo} until={until}
              sizes={chosen ? '(min-width:480px) 376px, 80vw' : '(min-width:900px) 300px, 104px'}
              recommended eager why={at(copy.reason, reasons[index])} action={chosen ? text.open : null} />
          ))}
        </div>
      )}
      {step === 'prize' && <button type="button" className={s.link} onClick={all}>{text.all}</button>}
      {(step === 'all' || step === 'empty') && (
        <div className={s.again}>
          {step === 'all' && <button type="button" className={s.primary} onClick={() => draw(mode, seen)}>{text.again}</button>}
          <button type="button" className={s.link} onClick={() => move({})}>{text.restart}</button>
        </div>
      )}
    </section>
  );
}
