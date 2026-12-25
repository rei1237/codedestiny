'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { authFetch } from '@/app/_lib/auth-client';
import { getApiUrl } from '@/app/_lib/api-config';
import css from './honey-exchange.module.css';
import { useImageAlt } from '@/lib/i18n/useImageAlt';

type Offer = { featureKey: string; title: string; href: string; price: number; stoneCost: number };
type EventOffer = Offer & { maxQuantity: number; maxDiscountKRW: number };
type Policy = {
  drops: number; stones: number; discountKRW: number; ttlMs: number; minimumPrice: number;
  directChatDrops: number; consultations: Offer[]; maxPercent: number; eventConsultations: EventOffer[];
};
type Wallet = {
  legacyBalance: number; eventBalance: number; eventStoneBalance: number;
  eventStoneExpiresAt: string | null; eventStoneUnavailable?: boolean;
};
type Source = 'event' | 'legacy';
type Receipt = Wallet & { source: Source; spent: number; granted: number; honeyBalance: number; stoneBalance: number; expiresAt: string };
type Intent = { bundles: number; requestId: string; source: Source };
const number = (n: number) => n.toLocaleString('ko-KR');
const date = (d: string | number) => new Date(d).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });
const sourceName = (source: Source) => source === 'event' ? '출석 이벤트' : '일반';

function DiscountPreview({ offers, incoming, owned }: { offers: EventOffer[]; incoming: number; owned: number | null }) {
  const [selected, setSelected] = useState('');
  const offer = offers.find(o => o.featureKey === selected) || offers[0];
  if (!offer) return null;
  const available = (owned ?? 0) + incoming;
  const quantity = Math.min(offer.maxQuantity, available);
  const discount = Math.min(offer.maxDiscountKRW, Math.floor(quantity * offer.price / offer.stoneCost));
  return <div className={css.preview}>
    <label className={css.quantity}>할인 가능한 상담
      <select value={offer.featureKey} onChange={e => setSelected(e.target.value)}>
        {offers.map(o => <option key={o.featureKey} value={o.featureKey}>{o.title}</option>)}
      </select>
    </label>
    <div className={css.row}><Link href={offer.href}>{offer.title} 보기</Link><b>{number(offer.price)}원</b></div>
    {owned === null ? <p>보유 월정석을 제외한 예상 금액이에요.</p> : null}
    {available > 0 ? <div aria-live="polite">
      <div className={css.row}><span>이벤트 월정석 {number(quantity)}개 사용 시</span><b>−{number(discount)}원</b></div>
      <div className={css.row}><span>예상 결제액</span><strong>{number(offer.price - discount)}원</strong></div>
      <small>할인 후 남는 이벤트 월정석 {number(available - quantity)}개</small>
    </div> : <div className={css.row}><span>이 상담에서 최대</span><b>{number(offer.maxDiscountKRW)}원 할인</b></div>}
  </div>;
}

export default function HoneyExchange({ owner, onGrant }: { owner: string; onGrant: (balance: number) => void }) {
  const imgAlt = useImageAlt();
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [source, setSource] = useState<Source>('event');
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Intent | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [guide, setGuide] = useState(false);
  const lock = useRef(false);
  const alive = useRef(true);
  const key = 'cd.honey-exchange.pending.' + owner;

  useEffect(() => {
    alive.current = true;
    try {
      const intent = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (owner && intent && Number.isSafeInteger(intent.bundles) && intent.bundles > 0 && typeof intent.requestId === 'string') {
        // Requests saved before the split can only refer to the original balance.
        const source = intent.source === 'event' ? 'event' : 'legacy';
        setPending({ source, bundles: intent.bundles, requestId: intent.requestId });
        setSource(source); setQuantity(String(intent.bundles));
      }
    } catch { /* An in-memory intent still protects retries in this tab. */ }
    function openAnchor() {
      const id = window.location.hash.slice(1);
      if (id === 'honey-comic') setGuide(true);
      if (id === 'honey-comic' || id === 'honey-exchange') document.getElementById(id)?.scrollIntoView();
    }
    openAnchor();
    window.addEventListener('hashchange', openAnchor);
    return () => { alive.current = false; window.removeEventListener('hashchange', openAnchor); };
  }, [key, owner]);

  useEffect(() => {
    let active = true;
    setLoadFailed(false); setPolicy(null);
    const catalog = fetch(getApiUrl('/api/honey/catalog'), { cache: 'no-store' })
      .then(async r => { const data = await r.json(); if (!r.ok || !data.exchange) throw Error(); return data.exchange as Policy; });
    const balance = owner ? authFetch(getApiUrl('/api/honey/attendance'), { credentials: 'include', cache: 'no-store' })
      .then(async r => {
        const data = await r.json();
        if (!r.ok || !Number.isSafeInteger(data.legacyBalance) || !Number.isSafeInteger(data.eventBalance)) throw Error();
        return data as Wallet;
      }) : null;
    Promise.all([catalog, balance]).then(([next, honey]) => {
      if (active) { setPolicy(next); setWallet(honey); }
    }).catch(() => { if (active) setLoadFailed(true); });
    return () => { active = false; };
  }, [owner, revision]);

  const event = source === 'event';
  const offers = policy?.eventConsultations?.filter(o => o.price >= policy.minimumPrice && o.maxQuantity > 0 && o.maxDiscountKRW > 0 && o.stoneCost > 0) || [];
  const available = event ? offers.length > 0 : true;
  const honey = wallet ? (event ? wallet.eventBalance : wallet.legacyBalance) : 0;
  const bundles = Number(quantity);
  const limit = policy ? Math.floor(honey / policy.drops) : 0;
  const valid = !!policy && !!wallet && available && Number.isSafeInteger(bundles) && bundles >= 1 && bundles <= limit;
  function clearPending() {
    setPending(null);
    try { sessionStorage.removeItem(key); } catch { /* The server deduplicates a persisted intent. */ }
  }
  async function exchange() {
    if (!owner || lock.current || (!valid && !pending)) return;
    lock.current = true; setBusy(true); setError(''); setReceipt(null);
    try {
      const intent = pending || { bundles, requestId: crypto.randomUUID(), source };
      setPending(intent);
      try { sessionStorage.setItem(key, JSON.stringify(intent)); } catch { /* memory fallback */ }
      const response = await authFetch(getApiUrl('/api/honey/exchange'), { method: 'POST', credentials: 'include', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(intent) });
      const data = await response.json();
      if (!alive.current) return;
      if (!response.ok || !data.ok) {
        if (['INSUFFICIENT_HONEY_DROPS', 'INVALID_BUNDLES', 'HONEY_REQUEST_MISMATCH', 'INVALID_REQUEST_ID', 'INVALID_HONEY_SOURCE', 'HONEY_EVENT_UNAVAILABLE'].includes(data.code)) {
          clearPending(); setRevision(n => n + 1);
        }
        throw Error(data.message || '같은 요청으로 교환 결과를 다시 확인해 주세요.');
      }
      setReceipt(data); setWallet(data); setQuantity('1'); clearPending();
      try { localStorage.setItem('cd:honey-refresh', String(Date.now())); } catch { /* Cross-tab hint only. */ }
      window.dispatchEvent(new Event('cd:honey-refresh'));
      onGrant(data.stoneBalance);
    } catch (e) { if (alive.current) setError(e instanceof TypeError ? '연결이 끊겼어요. 같은 요청으로 결과를 다시 확인해 주세요.' : e instanceof Error ? e.message : '교환 결과를 다시 확인해 주세요.'); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }

  return <section className={css.exchange} id="honey-exchange" aria-labelledby="honey-title">
    <div className={css.hero}>
      <div>
        <h2 id="honey-title">꿀방울 교환소</h2>
        {policy && <p>꿀방울 {number(policy.drops)}방울을<br />월정석 {number(policy.stones)}개로</p>}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/consultation/saju-yeoni-neo-joint-v1-640.webp" width="640" height="427" alt={imgAlt('yeoniNeoReadingBook', '책을 함께 보는 연이와 네오')} />
    </div>
    {loadFailed && <p role="alert">교환 정보를 불러오지 못했어요. <button onClick={() => setRevision(n => n + 1)}>다시 확인하기</button></p>}
    {!policy && !loadFailed && <p role="status">교환 기준을 확인하고 있어요.</p>}
    {policy && <>
      {wallet && (wallet.legacyBalance > 0 || !event) && <label className={css.quantity}>교환할 꿀방울
        <select value={source} disabled={busy || !!pending} onChange={e => {
          setSource(e.target.value as Source); setQuantity('1'); setError(''); setReceipt(null);
        }}>
          <option value="event">이벤트 {number(wallet.eventBalance)}방울</option>
          <option value="legacy">기존 {number(wallet.legacyBalance)}방울</option>
        </select>
      </label>}
      {event ? <>
        {wallet && <div className={css.row}><b>내 이벤트 꿀방울</b><strong>{number(wallet.eventBalance)}방울</strong></div>}
        {wallet && wallet.eventStoneBalance > 0 && <p>출석 이벤트 월정석 <b>{number(wallet.eventStoneBalance)}개</b>
          {wallet.eventStoneExpiresAt && <> · {date(wallet.eventStoneExpiresAt)}부터 순차 만료</>}</p>}
        {available ? <>
          <p className={css.rate}>{number(policy.minimumPrice)}원 이상 대상 상담에서 <strong>최대 {policy.maxPercent}% 할인</strong></p>
          <p>영냥이 웹 원화 단건 결제에만 쓸 수 있어요. 일반 월정석과 함께 쓰거나 전액 결제할 수 없어요.</p>
        </> : <p role="status" className={css.preview}><b>지금은 할인 가능한 상담이 없어요.</b><br />모은 꿀방울은 그대로 남아요. 출석과 적립은 계속할 수 있어요.</p>}
      </> : <>
        <p>기존 꿀방울은 일반 월정석으로 교환해요. 새로 모은 이벤트 꿀방울과 합칠 수 없어요.</p>
        <p><Link href="/fortune-chat/">연이 운명 상담</Link>은 기존 꿀방울 {number(policy.directChatDrops)}방울로도 이용할 수 있어요.</p>
        <details><summary>일반 월정석 사용처 보기</summary>
          <ul>{policy.consultations.map(o => <li key={o.featureKey}><Link href={o.href}>{o.title}</Link> · {number(o.price)}원</li>)}</ul>
        </details>
      </>}
      {available && <p>교환일부터 {Math.floor(policy.ttlMs / 86400000)}일간 사용할 수 있어요.</p>}
      {wallet && !receipt && available && (limit > 0 || pending) && <>
        <label className={css.quantity}>교환할 묶음 수
          <input type="number" min="1" step="1" inputMode="numeric" disabled={busy || !!pending} max={limit}
            value={quantity} onChange={e => { setQuantity(e.target.value); setError(''); setReceipt(null); }} />
        </label>
        {valid ? <p aria-live="polite">{number(bundles * policy.drops)}방울 사용 · {number(honey - bundles * policy.drops)}방울 남음<br />
          받을 {sourceName(source)} 월정석 <b>{number(bundles * policy.stones)}개</b> · {date(Date.now() + policy.ttlMs)} 만료 예정</p>
          : !pending && <p>1~{number(limit)}묶음 중 선택해 주세요.</p>}
      </>}
      {wallet && available && limit === 0 && !pending && <p>{event ? '다음 교환까지 ' + (policy.drops - honey) + '방울 남았어요.' : '기존 꿀방울이 한 묶음보다 적어요.'}</p>}
      {event && available && <DiscountPreview offers={offers} incoming={valid && !receipt ? bundles * policy.stones : 0}
        owned={wallet?.eventStoneUnavailable ? null : wallet?.eventStoneBalance ?? 0} />}
      {receipt && available && limit > 0 ? <button className={css.action} type="button" onClick={() => setReceipt(null)}>추가 교환 수량 선택하기</button>
        : pending || (owner && available && limit > 0)
        ? <button className={css.action} type="button" disabled={busy || (!pending && !valid)} onClick={exchange}>
            {busy ? '교환 확인 중' : pending ? '교환 결과 다시 확인하기' : '월정석으로 교환하기'}
          </button>
        : !owner && available && <Link className={css.action} href="/login/?next=%2Fpoints%2F%23honey-exchange">로그인하고 교환하기</Link>}
    </>}
    {error && <p role="alert">{error}</p>}
    {receipt && <div role="status" className={css.receipt}><b>{sourceName(receipt.source)} 월정석 {number(receipt.granted)}개로 교환했어요.</b><br />
      남은 꿀방울 {number(receipt.honeyBalance)}방울 · {sourceName(receipt.source)} 월정석 {number(receipt.source === 'event' ? receipt.eventStoneBalance : receipt.stoneBalance)}개<br />
      이번 월정석은 {date(receipt.expiresAt)}에 만료돼요.</div>}
    <details id="honey-comic" open={guide} onToggle={e => setGuide(e.currentTarget.open)}>
      <summary>꿀방울은 어떻게 모으나요?</summary>
      <p>매일 출석하고 연속 출석 보너스를 받아 보세요. 같은 친구에게 먹이를 주고 함께 놀면 하루 한 방울, 로그인 후 연이 찻집에서 상담 결과를 받을 때마다 한 방울씩 쌓여요.</p>
      <Link href="/diary/#daily-home-title">출석부 보기</Link>
    </details>
  </section>;
}
