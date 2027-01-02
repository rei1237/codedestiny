'use client';

// FLOW_V2 STEP 3 상품 화면: 헤더 → 진행 요약 → 깊이 → 입력 → 고정 CTA → 접힌 안내.
// lib/flow-v2/flags.mjs FLOW_V2 가 true 일 때만 app/consultations/[slug]/page.tsx 가 이 화면을 렌더한다.
// CTA 는 결제를 하지 않는다. 입력을 기존 상품 페이지 채널에 넘기고 그 페이지로 이동한다(startCheckout).
// STEP 4: 비로그인이면 CTA 가 초안을 30분 맡기고(URL 엔 ?lw=<토큰>만) 로그인 시트를 연다. 로그인 뒤 이 화면으로
// 돌아오면 초안을 복원하고 확인 패널만 띄운다 — 이동·결제창은 사용자가 CTA 를 다시 눌러야만 일어난다.
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import MasterInputGuide from '@/app/components/MasterInputGuide';
import ReviewProof from '@/app/components/ReviewProof';
import CutReader from '@/app/components/webtoon/CutReader';
import TrustRecordLine from '@/app/components/conversion/TrustRecordLine';
import { exploreTopics } from '@/lib/marketing/explore-topics.mjs';
import type { Edition } from '@/lib/marketing/consultation-editions.mjs';
import type { ProductGuide } from './product-guide';
import { benefitGuide } from './benefit-guide.mjs';
import koCatalog from '@/public/i18n/ko/catalog.json';
import { useLocale, useT } from '@/lib/i18n/useT';
import { getCatalogItem, type CatalogDepth, type CatalogItem } from '@/lib/catalog/product-catalog';
import { resolveDisplayPrice } from '@/lib/catalog/display-price.mjs';
import { resolvePassApplicability } from '@/lib/catalog/benefit-eligibility.mjs';
import { CURRENT_PASS_PLANS } from '@/lib/payment/pass-policy.js';
import { readSubscriptionSnapshotForUser } from '@/app/_lib/billing-client';
import { needsTeaCup, teaCupId, type FlowV2Person } from '@/lib/catalog/checkout-adapters';
import { teaHouseCups } from '@/src/features/fortune-tea-house/data/teaCups';
import { getTeaCupSprite } from '@/src/features/fortune-tea-house/data/teaCupSpriteMap';
import type { AiPrefillSeed } from '@/app/_lib/ai-prefill-seed';
import SavedBirthProfilePicker from '@/app/components/SavedBirthProfilePicker';
import { maskBirthDateInput } from '@/lib/birthDateInput';
import { FLOW_V2_COPY as C, FLOW_V2_QUESTION_EXAMPLES } from './copy';
import { useCatalogDraft } from './useCatalogDraft';
import { startCheckout } from './startCheckout';
import { getAuthState, refreshAuth } from '@/app/_lib/auth-store';
import { decideCheckoutAuth } from '@/lib/catalog/checkout-auth-gate';
import { buildResumeNextPath, LOGIN_RESUME_QUERY, saveLoginResumeDraft, takeLoginResumeDraft } from '@/app/_lib/login-resume-draft';
import LoginSheet from '@/app/components/auth/LoginSheet';
import styles from './flow-v2.module.css';
import { detailTheme } from '../../detail-theme';
import ConsultationCardSpread, { type SpreadPick } from '../../ConsultationCardSpread';
import TutorialWebtoon from '@/components/tutorial/TutorialWebtoon';
import PassPaymentTutorial from '@/components/tutorial/PassPaymentTutorial';
import { tutorialGuideFor } from '@/lib/tutorial/tutorial-webtoons.mjs';

function lookup(source: unknown, key: string | null): string {
  if (!key) return '';
  let node: unknown = source;
  for (const part of key.split('.')) {
    if (!node || typeof node !== 'object') return '';
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : '';
}

function useCatalogT() {
  const locale = useLocale();
  const translate = useT('catalog');
  return useCallback((key: string | null) => (!key ? '' : locale === 'ko' ? lookup(koCatalog, key) : translate(key)), [locale, translate]);
}

/** 받는 것·진행 그림 한 칸. 뜻은 옆 글이 전하므로 장식(alt="")이고, 칸 비율이 고정이라 늦게 떠도 자리가 밀리지 않는다. */
function GuideArt({ art, className }: { art: { src: string; w: number; h: number; fit?: string; pos?: string }; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={className} data-fit={art.fit}><img src={art.src} alt="" width={art.w} height={art.h} loading="lazy" decoding="async" style={art.pos ? { objectPosition: art.pos } : undefined}/></span>;
}

const won = (amount: number) => `${amount.toLocaleString('ko-KR')}원`;

/** 가격 옆 받는 것 한 줄. 값이 있는 항목만 잇는다(없으면 빈 문자열). */
function receiptOf(facts: ProductGuide['facts']) {
  return (Object.keys(C.factLines) as (keyof typeof C.factLines)[]).filter(key => facts?.[key])
    .map(key => C.factLines[key].replace('{count}', String(facts![key]))).join(' · ');
}

function priceOf(item: CatalogItem, depth: CatalogDepth) {
  return resolveDisplayPrice(item, { channel: 'web', depth }).amountKRW ?? (depth === 'deep' && item.deep ? item.deep.price : item.price);
}

/** 보유 이용권이 이 깊이의 결제를 전액 덮는지(표시용). 월 잔여를 모르면 0원을 약속하지 않는다(fail-closed). */
function usePassCovers(item: CatalogItem, depth: CatalogDepth) {
  const [snapshot, setSnapshot] = useState<ReturnType<typeof readSubscriptionSnapshotForUser>>(null);
  useEffect(() => setSnapshot(readSubscriptionSnapshotForUser()), []);
  return useMemo(() => {
    if (!snapshot || snapshot.state !== 'active' || snapshot.stale) return false;
    const remaining = snapshot.monthlySpendRemainingCoin;
    const plan = (CURRENT_PASS_PLANS as Record<string, { monthlyLimitCoin: number } | undefined>)[snapshot.tier];
    if (!plan || typeof remaining !== 'number' || !Number.isFinite(remaining)) return false;
    const priceKRW = priceOf(item, depth);
    const purchase = depth === 'deep' && item.deep?.legacy ? item.deep.legacy : item.legacy;
    if (snapshot.passLimitCoin && Math.ceil(priceKRW / 100) > snapshot.passLimitCoin) return false;
    return resolvePassApplicability({
      featureKey: purchase.productId, priceKRW,
      pass: { tier: snapshot.tier, usedCoinThisMonth: Math.max(0, plan.monthlyLimitCoin - remaining) },
    }).applies;
  }, [snapshot, item, depth]);
}

function seedToPerson(seed: AiPrefillSeed, card: { id?: string; profileId?: string }): FlowV2Person {
  return {
    name: seed.name || '',
    birthDate: seed.birthDate || '',
    birthTime: seed.birthTimeUnknown ? '' : seed.birthTime || '',
    timeUnknown: Boolean(seed.birthTimeUnknown),
    calendarType: seed.isLeapMonth ? 'lunar_leap' : seed.calendarType === 'lunar' ? 'lunar' : 'solar',
    gender: seed.gender === 'male' || seed.gender === 'female' ? seed.gender : '',
    profileId: seed.profileId || card.profileId || card.id || '',
  };
}

// 입력 구획 등장 모션(시각 전용). 서버와 첫 그리기는 항상 보이는 상태('static')이고, 구획이 아직 화면 아래에 있을 때만
// 숨겼다가('hidden') 화면에 들어오면 칸들이 짧은 시차로 떠오른다('shown'). 모션 줄이기에서는 'static' 그대로다.
// 시간은 모션 토큰 값(--cd-dur-fast/base/emph = 0.12/0.22/0.38s), 곡선은 --cd-ease-out 과 같다. transform·opacity 만 쓴다.
type RiseState = 'static' | 'hidden' | 'primed' | 'shown';
const EASE_OUT = [0.22, 0.61, 0.36, 1] as const;
const RiseContext = createContext<{ state: RiseState; reduced: boolean }>({ state: 'static', reduced: false });

function useRiseState(el: HTMLElement | null, reduced: boolean): RiseState {
  const [state, setState] = useState<RiseState>('static');
  useEffect(() => {
    if (!el || reduced || typeof IntersectionObserver === 'undefined') { setState('static'); return; }
    let armed = false;
    let frame = 0;
    const io = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry.isIntersecting) {
        io.disconnect();
        if (!armed) return; // 이미 보이는 내용은 숨기지 않는다.
        // 두 프레임 먼저 '숨김' 값을 모션 쪽에 다시 심는다. 가림 CSS 를 걷는 순간 한 프레임 번쩍이지 않게 한다.
        setState('primed');
        frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setState('shown')); });
        return;
      }
      if (!armed && entry.boundingClientRect.top > 0) { armed = true; setState('hidden'); }
    });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
  }, [el, reduced]);
  return state;
}

/**
 * 순서(order)만큼 25ms 씩 늦게 떠오른다. 마지막 칸도 0.5초 안에 끝난다(최대 0.2s 지연 + 0.22s).
 * 모션 기능은 늦게 실린다(LazyMotion). 그 전에 숨긴 칸은 CSS([data-rise] [data-rise-item])가 가린다.
 * onUpdate 를 달아 투명도를 매 프레임 인라인 값으로 그리게 한다. 브라우저 가속 애니메이션에 맡기면
 * 끝나는 순간 인라인 값(숨김)이 한 프레임 비친다(실측).
 */
const keepInline = () => {};
const riseProps = (state: RiseState, order: number, emph = false) => ({
  initial: false as const,
  'data-rise-item': '',
  onUpdate: keepInline,
  animate: state === 'hidden' ? { opacity: 0, y: emph ? 20 : 14 }
    : state === 'primed' ? { opacity: 0.001, y: emph ? 20 : 14 } : { opacity: 1, y: 0 },
  transition: state === 'shown' ? { duration: emph ? 0.38 : 0.22, delay: Math.min(order, 8) * 0.025, ease: EASE_OUT } : { duration: 0 },
});
function useRise() {
  const { state } = useContext(RiseContext);
  return (order: number) => riseProps(state, order);
}

/** 선택 칸의 선택 표시. 같은 layoutId 끼리 미끄러지듯 옮겨 간다(모션 줄이기에서는 즉시). */
function SegmentPill({ id }: { id: string }) {
  const { reduced } = useContext(RiseContext);
  return <m.span layoutId={id} aria-hidden="true" className={styles.pill} style={{ borderRadius: 12 }}
    transition={{ duration: reduced ? 0 : 0.22, ease: EASE_OUT }}/>;
}

/**
 * 찻잔 그림(장식). 찻집 본 화면과 같은 스프라이트 좌표를 쓰되, 이 화면의 카드 안에서만 쓰는 고정 크기 틀로 자른다.
 * 틀 크기는 CSS(높이)와 비율(aspect-ratio)로 미리 정해져 그림이 늦게 와도 배치가 밀리지 않는다.
 */
function TeaCupArt({ id }: { id: string }) {
  const s = getTeaCupSprite(id);
  const pct = (value: number, base: number) => `${(value / base) * 100}%`;
  return <span className={styles.cupArt} aria-hidden="true" style={{ aspectRatio: `${s.width} / ${s.height}` }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={s.src} srcSet={s.mobileSrc ? `${s.mobileSrc} ${s.mobileSheetWidth}w, ${s.src} ${s.sheetWidth}w` : undefined}
      sizes={s.mobileSrc ? '(max-width:768px) 362px, 534px' : undefined} alt="" loading="lazy" decoding="async" draggable={false}
      style={{ width: pct(s.sheetWidth, s.width), height: pct(s.sheetHeight, s.height), left: pct(-s.x, s.width), top: pct(-s.y, s.height) }}/>
  </span>;
}

const TEA_CUPS = teaHouseCups.filter((cup) => teaCupId(cup.id));
const CUP_KEY_STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** 찻잔 그림 카드 격자(라디오 그룹). 화살표 키는 선택과 포커스를 함께 옮기고, Tab 은 그룹에 한 번만 멈춘다. */
function TeaCupCards({ cupId, onPick }: { cupId: string; onPick: (id: string) => void }) {
  const picked = TEA_CUPS.find((cup) => cup.id === cupId);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = CUP_KEY_STEP[event.key];
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-tea-cup]');
    if (!step || !current) return;
    event.preventDefault();
    const index = TEA_CUPS.findIndex((cup) => cup.id === current.dataset.teaCup);
    const next = TEA_CUPS[(index + step + TEA_CUPS.length) % TEA_CUPS.length];
    onPick(next.id);
    event.currentTarget.querySelector<HTMLElement>(`[data-tea-cup="${next.id}"]`)?.focus();
  };
  return <>
    <div role="radiogroup" aria-labelledby="flowv2-tea-cup" className={`${styles.cups} grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-3`} onKeyDown={onKeyDown}>
      {TEA_CUPS.map((cup, index) => <button key={cup.id} type="button" role="radio" className={styles.cup}
        aria-checked={cupId === cup.id} aria-label={`${cup.topic} · ${cup.name}`} data-tea-cup={cup.id}
        tabIndex={(picked ? picked.id === cup.id : index === 0) ? 0 : -1} onClick={() => onPick(cup.id)}>
        <TeaCupArt id={cup.id}/>
        <strong>{cup.topic}</strong>
        <small>{cup.name}</small>
        <span className={styles.cupCheck} aria-hidden="true"/>
      </button>)}
    </div>
    <p className={styles.cupDesc} aria-live="polite" data-flow-v2-tea-cup-desc>
      {picked && <span key={picked.id}><span className="sr-only">{picked.name}: </span>{picked.description}</span>}
    </p>
  </>;
}

function PersonFields({ title, hint, person, onChange, withPicker, order = 0 }: {
  title: string; hint?: string; person: FlowV2Person; onChange: (next: FlowV2Person) => void; withPicker?: boolean; order?: number;
}) {
  const id = useId();
  const rise = useRise();
  const set = (patch: Partial<FlowV2Person>) => onChange({ ...person, ...patch, ...(('profileId' in patch) ? {} : { profileId: '' }) });
  const calendar = person.calendarType || 'solar';
  return <fieldset className={styles.person}>
    <m.legend {...rise(order)} className={styles.blockTitle}>{title}</m.legend>
    <m.div {...rise(order)}>
      {hint && <p className={styles.groupLabel}>{hint}</p>}
      {withPicker && <SavedBirthProfilePicker label={C.savedProfile} className={styles.picker} onHasProfilesChange={() => {}}
        onSelect={(seed, card) => onChange(seedToPerson(seed, card))}/>}
    </m.div>
    <m.div {...rise(order + 1)} className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
      <label className={styles.field} htmlFor={`${id}-name`}>{C.name}
        <input id={`${id}-name`} type="text" autoComplete="off" maxLength={20} value={person.name || ''} onChange={(e) => set({ name: e.target.value })}
          data-valid={person.name?.trim() ? 'true' : undefined}/>
      </label>
      <label className={styles.field} htmlFor={`${id}-date`}>{C.birthDate}
        <input id={`${id}-date`} type="text" inputMode="numeric" autoComplete="bday" placeholder="YYYY-MM-DD" maxLength={10}
          value={person.birthDate || ''} onChange={(e) => set({ birthDate: maskBirthDateInput(e.target.value) })}
          data-valid={/^\d{4}-\d{2}-\d{2}$/.test(person.birthDate || '') ? 'true' : undefined}/>
      </label>
    </m.div>
    <m.div {...rise(order + 2)} role="radiogroup" aria-label={C.calendar} className={`${styles.track} grid grid-flow-col auto-cols-fr gap-1 p-1`}>
      {([['solar', C.solar], ['lunar', C.lunar], ['lunar_leap', C.lunarLeap]] as const).map(([value, label]) =>
        <button key={value} type="button" role="radio" aria-checked={calendar === value}
          onClick={() => set({ calendarType: value })}>{calendar === value && <SegmentPill id={`${id}-calendar-pill`}/>}<span className="relative">{label}</span></button>)}
    </m.div>
    <m.div {...rise(order + 3)} className={styles.timeRow}>
      <label className={styles.field} htmlFor={`${id}-time`}>{C.birthTime}
        <input id={`${id}-time`} type="time" disabled={person.timeUnknown} value={person.timeUnknown ? '' : person.birthTime || ''}
          onChange={(e) => set({ birthTime: e.target.value })} data-valid={!person.timeUnknown && person.birthTime ? 'true' : undefined}/>
      </label>
      <label className={styles.check}><input type="checkbox" checked={Boolean(person.timeUnknown)}
        onChange={(e) => set({ timeUnknown: e.target.checked, ...(e.target.checked ? { birthTime: '' } : {}) })}/>{C.timeUnknown}</label>
    </m.div>
    <m.div {...rise(order + 4)}>
      <p className={styles.groupLabel} id={`${id}-gender`}>{C.gender} · {title}</p>
      <div role="radiogroup" aria-labelledby={`${id}-gender`} className={`${styles.track} grid grid-flow-col auto-cols-fr gap-1 p-1`}>
        {([['female', C.female], ['male', C.male]] as const).map(([value, label]) =>
          <button key={value} type="button" role="radio" aria-checked={person.gender === value} onClick={() => set({ gender: value })}>{person.gender === value && <SegmentPill id={`${id}-gender-pill`}/>}<span className="relative">{label}</span></button>)}
      </div>
    </m.div>
  </fieldset>;
}

export default function FlowV2ProductScreen({ catalogId, guide, picks = [], edition, pages }: { catalogId: string; guide: ProductGuide; picks?: SpreadPick[]; edition?: Edition; pages?: {title:string; text:string}[] }) {
  const item = getCatalogItem(catalogId) as CatalogItem;
  const t = useCatalogT();
  const copy = useLocale() === 'ko' ? edition : undefined;
  const edit = (part:string) => ({ 'data-cd-copy': 'detail.'+catalogId+'.'+part, suppressHydrationWarning: true });
  const [pageIndex, setPageIndex] = useState(0);
  const [atForm, setAtForm] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [form, setForm] = useState<HTMLDivElement|null>(null);
  useEffect(() => {
    if (!form || !copy) return;
    const updateBar = () => setAtForm(form.getBoundingClientRect().top < window.innerHeight * .86);
    const focus = () => setKeyboard(Boolean(form.querySelector('input:focus, textarea:focus, select:focus')));
    updateBar();
    window.addEventListener('scroll', updateBar, {passive:true});
    window.addEventListener('resize', updateBar);
    form.addEventListener('focusin', focus);
    form.addEventListener('focusout', focus);
    return () => {
      window.removeEventListener('scroll',updateBar);
      window.removeEventListener('resize',updateBar);
      form.removeEventListener('focusin',focus);
      form.removeEventListener('focusout',focus);
    };
  }, [form,copy]);
  const { draft, update, ready } = useCatalogDraft(catalogId);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<{ nextPath: string; token: string | null } | null>(null);
  const [authNotice, setAuthNotice] = useState('');
  const [resume, setResume] = useState<'restored' | 'expired' | null>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const [inputEl, setInputEl] = useState<HTMLElement | null>(null);
  const reduced = Boolean(useReducedMotion());
  const riseState = useRiseState(inputEl, reduced);
  const riseValue = useMemo(() => ({ state: riseState, reduced }), [riseState, reduced]);
  const rise = (order: number, emph = false) => riseProps(riseState, order, emph);
  const depth: CatalogDepth = draft.depth === 'deep' && item.deep ? 'deep' : 'base';
  const price = priceOf(item, depth);
  const passCovers = usePassCovers(item, depth);
  // 기존 인계 경로가 받을 수 있는 정보만 한 번 묻는다. 기본 궁합과 네오는 자체 입력 화면을 쓴다.
  const inputAtDestination = item.id === 'neo-direct-strategy' ? C.neoIntake
    : item.id === 'compatibility' && depth === 'base' ? C.compatIntake : '';
  const savedProfileOnly = item.id === 'saju-reading' || item.id === 'saju-question';
  const questionId = useId();
  const narrator = item.narrator ? C.narrators[item.narrator] : item.host ? C.hosts[item.host] : '';
  const examples = FLOW_V2_QUESTION_EXAMPLES[item.id] || [];
  const themes = (exploreTopics as Record<string, string[]>)[item.id] || [];
  const depthLabel = depth === 'deep' && item.deep ? t(item.deep.labelKey) : C.baseLabel;
  const receipt = receiptOf(guide.facts);
  const benefits = benefitGuide(item);
  const teaCup = needsTeaCup(item, depth);
  const cupId = teaCupId(draft.cupId);
  const blocked = teaCup && !cupId ? C.ctaNeedTeaCup : '';

  // 로그인 판정을 미리 데워 둔다(CTA 때 기다림을 줄임). 실패(503 등)는 CTA 에서 '다시 시도'로 다룬다.
  useEffect(() => { if (!getAuthState().authReady) void refreshAuth({ silent: true }).catch(() => {}); }, []);

  // 로그인에서 돌아온 경우(?lw=): 초안을 한 번만 꺼내 복원하고 토큰을 주소에서 지운다. 자동 이동·결제는 없다.
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has(LOGIN_RESUME_QUERY)) return;
    const payload = takeLoginResumeDraft(url.searchParams.get(LOGIN_RESUME_QUERY), item.id);
    url.searchParams.delete(LOGIN_RESUME_QUERY);
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    if (payload) {
      update({ ...payload.draft, depth: payload.depth === 'deep' && item.deep ? 'deep' : 'base' });
      setResume(payload.autoOpen ? 'restored' : null);
    } else setResume('expired');
  }, [ready, item, update]);
  useEffect(() => { if (resume) ctaRef.current?.focus(); }, [resume]);

  const closeSheet = () => {
    // 로그인하지 않고 닫으면 맡긴 초안을 바로 버린다(개인정보를 30분 동안 남기지 않게).
    if (sheet?.token) takeLoginResumeDraft(sheet.token, item.id);
    setSheet(null);
  };

  const onStart = async () => {
    if (blocked || busy) return;
    setAuthNotice('');
    let decision = decideCheckoutAuth(getAuthState());
    if (decision === 'refresh') {
      setBusy(true);
      try { await refreshAuth({ silent: true }); } catch { /* temporarilyOffline → retry */ }
      decision = decideCheckoutAuth(getAuthState());
      if (decision === 'refresh') decision = 'retry';
    }
    const handoff = { me: draft.me, partner: draft.partner, question: draft.question, cupId };
    if (decision === 'proceed') {
      setBusy(true);
      startCheckout(item, depth, handoff);
      return;
    }
    setBusy(false);
    if (decision === 'retry') { setAuthNotice(C.authRetry); return; }
    const token = saveLoginResumeDraft(item.id, { depth, draft: handoff });
    setSheet({ nextPath: (token && buildResumeNextPath(item.id, token)) || `/consultations/${item.id}/`, token });
  };

  const art = copy && '/images/service-introductions/'+copy.art;
  const author = item.host==='yeoni+seohanbi' ? C.hosts[item.host] : item.id==='love-pattern' ? '서한비'
    : item.id==='year-caution' ? '연이·네오' : narrator;
  const portrait = item.id==='love-pattern'?'hanbi-profile':item.host==='yun'?'yun-profile':item.narrator==='neo'?'neo-profile'
    : item.narrator==='yeongnyangi'?'neo-mascot':item.narrator==='yeoni'&&!item.host?'yeoni-profile':null;
  const samplePage = pages?.[pageIndex];
  const startLink = copy && <a className={styles.firstStep} href="#flowv2-prepare">
    <span {...edit('cta')}>{copy.cta}</span><span aria-hidden="true">→</span>
  </a>;
  return <main data-edition={copy?.tone} className={copy ? `${styles.page} moon-paper-field` : styles.page} lang="ko" data-flow-v2-product={item.id} data-fv-master={item.narrator === 'yeongnyangi' || item.narrator === 'neo' ? item.narrator : 'yeoni'} data-yn-night={item.narrator === 'yeongnyangi' ? '' : undefined} data-cd-no-trans
    data-moon-detail={copy ? 'flow' : undefined} data-moon-theme={copy ? detailTheme(item.id) : undefined}>
    <nav className={styles.nav} aria-label="상담 둘러보기">
      <a href="/">운세 홈</a>
      <a href="#flowv2-faq">이용 안내</a>
      <a href={item.narrator === 'yeongnyangi' ? '/yeongnyangi/library/' : '/records/'}>보관함</a>
    </nav>
    {copy && art ? <>
      <link rel="stylesheet" href="/styles/service-intro-fonts.css"/>
      <header className={styles.scene} data-moon-cover="">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.sceneImage} src={art+'.webp'} srcSet={art+'-640.webp 640w, '+art+'.webp '+(item.id==='six-arts-fusion'?1200:1536)+'w'}
          sizes="(min-width: 1120px) 660px, (min-width: 760px) 58vw, 100vw" width={1536} height={1024} alt="" fetchPriority="high" decoding="async"/>
        <div className={styles.sceneText}>
          <p className={styles.seal}>{author && <>{author}　·　</>}{t(item.titleKey)}</p>
          <h1 {...edit('title')}>{copy.title}</h1>
          <p {...edit('intro')}>{copy.intro}</p>
          <div className={styles.quote}><span>{item.deep ? depthLabel : '단건 결제'} <strong>{won(price)}</strong></span>
            {item.deep ? <a href="#flowv2-depth">풀이 범위 비교 ↓</a> : receipt && <span>{receipt}</span>}</div>
          {startLink}
        </div>
      </header>
      <nav className={styles.index} aria-label="이 상담 살펴보기">
        {guide.sample && <a href="#flowv2-sample">결과 예시</a>}
        <a href="#flowv2-outline">풀이 구성</a>
        {guide.episode && <a href="#flowv2-comic" onClick={() => { const comic=document.getElementById("flowv2-comic"); if (comic instanceof HTMLDetailsElement) comic.open=true; }}>소개 웹툰</a>}
        <a href="#flowv2-steps">이용 방법</a><a href="#flowv2-faq">자주 묻는 질문</a>
      </nav>
      <section className={styles.recognize}>
        <h2 {...edit('concern')}>{copy.concern}</h2>
        <p {...edit('reason')}>{copy.reason}</p>
      </section>
    </> : <header className={styles.header}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {guide.image && <img className={styles.cover} src={guide.image} srcSet={guide.imageSrcSet} sizes={guide.imageSrcSet ? '(max-width:560px) 55vw, 290px' : undefined}
        alt="" width={120} height={120} loading="eager" fetchPriority="high" decoding="async"/>}
      {t(item.worldNameKey) && <p className={styles.world}>{t(item.worldNameKey)}</p>}
      <h1 className={styles.title}>{t(item.titleKey)}</h1>
      {t(item.hookKey) && <p className={styles.hook}>{t(item.hookKey)}</p>}
      {narrator && <p className={styles.narrator}>{C.narratorPrefix} · {narrator}</p>}
      {themes.length > 0 && <ul className={styles.themes} aria-label="풀이 주제">
        {themes.map(topic => <li key={topic}>{topic}</li>)}
      </ul>}
    </header>}

    {guide.sample && <section className={styles.card} aria-labelledby="flowv2-sample" data-flow-v2-sample>
      <h2 id="flowv2-sample" className={styles.blockTitle}>{C.sampleTitle} <span className={styles.badge}>{C.sampleBadge}</span></h2>
      <figure className={styles.example}>
        <figcaption>{guide.sample.title}</figcaption>
        <p>{guide.sample.text}</p>
        {guide.sample.action && <p>{guide.sample.action}</p>}
      </figure>
      {copy && pages && samplePage && <div className={styles.excerpts}>
        <div aria-live="polite">
          <p className={styles.folio}>가상 사례　/　{String(pageIndex+1).padStart(2,'0')} — {String(pages.length).padStart(2,'0')}</p>
          <h3>{samplePage.title}</h3><p>{samplePage.text}</p>
        </div>
        <div className={styles.turn}>
          <button type="button" disabled={!pageIndex} onClick={()=>setPageIndex(pageIndex-1)}>← 이전 예시</button>
          <button type="button" disabled={pageIndex+1===pages.length} onClick={()=>setPageIndex(pageIndex+1)}>다음 예시 →</button>
        </div>
      </div>}
      <p className={styles.groupLabel}>{C.sampleNote}</p>
    </section>}

    {copy && <>
      <section className={styles.outline} id="flowv2-outline">
        <h2>{item.id==='tarot-three'?'찻집 이용 순서':'함께 살펴볼 주제'}</h2>
        <ol>{Object.entries(copy.chapters).map(([id,[label,body]])=><li key={id}>
          <div><h3 {...edit('chapter.'+id+'.title')}>{label}</h3>
          <p {...edit('chapter.'+id+'.body')}>{body}</p></div>
        </li>)}</ol>
      </section>
      <section className={styles.author}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {portrait && <img loading="lazy" decoding="async" src={'/images/home/atelier-v2/'+portrait+'.webp'} alt="" width="84" height="84"/>}
        <div><h2>{author ? author+'의 풀이' : '풀이의 기준'}</h2><p {...edit('voice')}>{copy.voice}</p></div>
      </section>
    </>}
    {/* 만든 사람: 정본 한 줄(lib/marketing/trust-record.mjs)에 근거 글과 제작자 소개 링크를 붙인다. 이 화면에는 여기 한 번만 둔다. */}
    <aside className={styles.maker} aria-label={C.makerTitle} data-flow-v2-maker>
      <p className={styles.makerHead}><span>{C.makerTitle}</span><a href={C.makerAboutHref}>{C.makerAbout}</a></p>
      <TrustRecordLine variant="short"/>
    </aside>

    {guide.episode && <details id="flowv2-comic" className={styles.story} aria-labelledby="flowv2-story" data-flow-v2-episode={guide.episode.id}>
      <summary className={styles.storyHead}>
        <h2 id="flowv2-story">{C.storyTitle} <span>{guide.episode.title}</span></h2>
        <p>{C.storyNote}</p>
      </summary>
      <CutReader label={guide.episode.title} cuts={guide.episode.cuts} tone="night" eager={0}/>
    </details>}

    {/* 받는 것은 그림 카드로, 진행은 입력 → 풀이 → 결과 세 그림으로 보여 준다. 그림·문구 키는 benefit-guide.mjs 한 곳에 있다. */}
    {benefits.cards.length > 0 && <section className={`${styles.card} ${styles.guideCard}`} aria-labelledby="flowv2-delivery">
      <h2 id="flowv2-delivery" className={styles.blockTitle}>{C.receiveTitle}</h2>
      <ul className={styles.benefits}>{benefits.cards.map(card => <li key={card.titleKey} className={styles.benefit} data-flow-v2-benefit>
        <GuideArt art={card.art} className={styles.benefitArt}/>
        <p><strong>{t(card.titleKey)}</strong><span>{t(card.textKey)}</span></p>
      </li>)}</ul>
      {benefits.sample && <figure className={styles.sampleShot} data-flow-v2-sample-shot>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={benefits.sample.art.src} alt={t(benefits.sample.altKey)} width={benefits.sample.art.w} height={benefits.sample.art.h} loading="lazy" decoding="async"/>
        <figcaption>{t(benefits.sample.captionKey)}</figcaption>
      </figure>}
    </section>}
    <section className={`${styles.card} ${styles.guideCard}`} aria-labelledby="flowv2-steps">
      <h2 id="flowv2-steps" className={styles.blockTitle}>{C.deliveryTitle}</h2>
      <ol className={styles.steps}>{benefits.steps.map(step => <li key={step.id} className={styles.step} data-flow-v2-step={step.id}>
        <GuideArt art={step.art} className={styles.stepArt}/>
        <p><strong>{t(step.labelKey)}</strong><span>{step.id === 'input' ? inputAtDestination || C.inputsLineFor[item.id] || C.inputsLine[item.inputs]
          : step.id === 'result' ? (item.narrator === 'yeongnyangi' ? C.recordsLineYeongnyangi : C.recordsLine) : t(step.textKey)}</span></p>
      </li>)}</ol>
      <p className={styles.stepFacts} aria-live="polite">{depthLabel} · {won(price)}{receipt && <small className={styles.receipt} data-flow-v2-receipt>{receipt}</small>}</p>
      {/* 이용권·월정석 풀이는 가격 줄 아래 접힌 한 줄로만 둔다(자동으로는 한 번, 웹에서만). */}
      <PassPaymentTutorial tone={item.narrator === 'yeongnyangi' ? 'night' : undefined}/>
    </section>

    {/* 구매 인증 후기가 있을 때만 보인다(0건·불러오는 중·실패는 그리지 않음). */}
    {guide.reviewProductId && <ReviewProof brand={item.narrator === 'yeongnyangi' ? 'yeongnyangi' : 'ggulggul'} productId={guide.reviewProductId}
      headingLevel={2} factsFallback={false}/>}

    <div id="flowv2-prepare" ref={setForm} tabIndex={-1} className={styles.prepare}>
    {item.deep && <section className={styles.card} aria-labelledby="flowv2-depth">
      <h2 id="flowv2-depth" className={styles.blockTitle}>{C.depthLegend}</h2>
      <div role="radiogroup" aria-labelledby="flowv2-depth" className={styles.segment}>
        {(['base', 'deep'] as const).map((value) => <button key={value} type="button" role="radio" aria-checked={depth === value}
          data-flow-v2-depth={value} onClick={() => update({ depth: value })}>
          <span>{value === 'deep' ? t(item.deep!.labelKey) : C.baseLabel}</span>
          <strong>{won(priceOf(item, value))}</strong>
        </button>)}
      </div>
    </section>}

    {/* 입력 직전: 이 상담이 어떻게 진행되는지 담당 안내자가 접힌 한 줄로 알려 준다(자동으로는 한 번). */}
    <TutorialWebtoon id="consultation-flow" guide={tutorialGuideFor(item)} noDepth={!item.deep} tone={item.narrator === 'yeongnyangi' ? 'night' : undefined}
      hereHref={inputAtDestination ? '#flowv2-cta-note' : '#flowv2-input'}/>
    {inputAtDestination && <MasterInputGuide service={item.id} image={guide.image}/>}
    {!inputAtDestination && <section ref={setInputEl} data-rise={riseState} className={`${styles.card} ${styles.inputCard}`} id="flowv2-input" aria-label="상담 정보"><RiseContext.Provider value={riseValue}>
      <m.div {...rise(0, true)}><MasterInputGuide service={item.id} image={guide.image} lead/></m.div>
      {teaCup && <m.div {...rise(1)} className={styles.question} data-flow-v2-tea-cups>
        <p className={styles.blockTitle} id="flowv2-tea-cup">{C.teaCupTitle}</p>
        <p className={`${styles.groupLabel} ${styles.cupHint}`}>{C.teaCupHint}</p>
        <TeaCupCards cupId={cupId} onPick={(id) => update({ cupId: id })}/>
      </m.div>}
      {item.inputs === 'me+question' && <m.div {...rise(teaCup ? 2 : 1)} className={styles.question}>
        <label className={styles.blockTitle} htmlFor={questionId}>{C.questionTitle}</label>
        <textarea id={questionId} rows={3} maxLength={1000} placeholder={(teaCup && TEA_CUPS.find((cup) => cup.id === cupId)?.questionPlaceholder) || C.questionPlaceholder} value={draft.question || ''}
          onChange={(e) => update({ question: e.target.value })} data-valid={draft.question?.trim() ? 'true' : undefined}/>
        {examples.length > 0 && !draft.question?.trim() && <div className={styles.chips} role="group" aria-label={C.questionExamples}>
          {examples.map((text) => <button key={text} type="button" className={styles.chip} onClick={() => { update({ question: text }); document.getElementById(questionId)?.focus(); }}>{text}</button>)}
        </div>}
      </m.div>}
      {savedProfileOnly ? <m.div {...rise(2)}>
        <p className={styles.groupLabel}>{C.savedProfileOnly}</p>
        <SavedBirthProfilePicker label={C.savedProfile} className={styles.picker} onHasProfilesChange={() => {}}
          onClear={() => update({ me: {} })} onSelect={(seed, card) => update({ me: seedToPerson(seed, card) })}/>
      </m.div> : <PersonFields title={C.meTitleFor[item.id] || C.meTitle} hint={teaCup ? C.teaIntake : C.meHintFor[item.id]} person={draft.me || {}} withPicker
        order={3} onChange={(me) => update({ me })}/>}
      {item.inputs === 'me+partner' && <PersonFields title={C.partnerTitle} person={draft.partner || {}} order={8} onChange={(partner) => update({ partner })}/>}
    </RiseContext.Provider></section>}

    </div>
    <section className={styles.below} aria-labelledby="flowv2-faq">
      <h2 id="flowv2-faq" className={styles.blockTitle}>{C.faqTitle}</h2>
      {copy && <details className={styles.faq}><summary><span {...edit('question')}>{copy.question}</span></summary><p {...edit('answer')}>{copy.answer}</p></details>}
      {C.faq.map((row) => <details key={row.q} className={styles.faq}><summary>{row.q}</summary><p>{row.a}</p></details>)}
      <p className={styles.links}><a href={C.refundHref}>{C.refund}</a><a href={C.termsHref}>{C.terms}</a></p>
    </section>

    <ConsultationCardSpread picks={picks} from={`/consultations/${item.id}/`}/>

    <div className={styles.startBar} data-dock={copy && (!atForm || keyboard) && !resume && !authNotice ? "inline" : undefined} data-flow-v2-cta>
      {resume === 'restored' && <div className={styles.resume} role="status" data-flow-v2-resume="restored">
        <strong>{C.resumeTitle}</strong><p>{C.resumeBody}</p></div>}
      {resume === 'expired' && <p className={styles.resume} role="status" data-flow-v2-resume="expired">{C.resumeExpired}</p>}
      {authNotice && <p className={styles.authNotice} role="alert" data-flow-v2-auth-retry>{authNotice}</p>}
      <p className={styles.ctaNote} id="flowv2-cta-note" role={blocked ? 'status' : undefined}>
        {blocked ? <a href="#flowv2-tea-cup">{blocked}</a> : item.id==='compatibility' && depth==='base' ? C.compatIntake : C.ctaNote}
      </p>
      <button ref={ctaRef} type="button" className={styles.startButton} disabled={busy || Boolean(blocked)} aria-describedby="flowv2-cta-note"
        onClick={() => { void onStart(); }}>{busy ? C.ctaBusy : `${passCovers ? C.ctaPass : won(price)} · ${C.ctaSuffix}`}</button>
    </div>
    <LoginSheet open={Boolean(sheet)} productTitle={t(item.titleKey)} nextPath={sheet?.nextPath || `/consultations/${item.id}/`} onClose={closeSheet}/>
  </main>;
}
