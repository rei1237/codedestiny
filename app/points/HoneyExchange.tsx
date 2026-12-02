'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { authFetch } from '@/app/_lib/auth-client';
import { getApiUrl } from '@/app/_lib/api-config';
import css from './honey-exchange.module.css';

type Offer = { featureKey: string; title: string; href: string; price: number; stoneCost: number };
type Policy = { drops: number; stones: number; discountKRW: number; ttlMs: number; minimumPrice: number; directChatDrops: number; consultations: Offer[] };
type Receipt = { spent: number; granted: number; honeyBalance: number; stoneBalance: number; expiresAt: string };
type Intent = { bundles: number; requestId: string };
const number = (n: number) => n.toLocaleString('ko-KR');
const date = (d: string | number) => new Date(d).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });

function HoneyComic({ policy }: { policy: Policy }) {
  const scenes = [
    ['영냥이가 꿀방울을 향해 혀를 쏙 내밀어요. 연이는 두 앞발로 빈 유리병을 받쳐 들어요.', '영냥이', '딱 한 방울만. 차가 좀 심심해서 그래.', '연이', '날름 금지! 오늘 출석해서 받은 마지막 한 방울이에요.'],
    ['영냥이가 턱을 괴고 주판을 들여다봐요. 연이가 탁자 위의 보랏빛 월정석을 가리켜요.', '영냥이', `잠깐. 방금 그거까지 ${number(policy.drops)}방울인데?`, '연이', `맞아요. 모아 둔 ${number(policy.drops)}방울을 바꾸면 월정석 ${number(policy.stones)}개예요.`],
    ['연이가 묶어 둔 주머니에 한쪽 앞발을 얹고, 다른 앞발로 영냥이에게 운세 카드를 건네요.', '영냥이', '그럼 오늘 운세는 얼마야? 방금 부자 됐거든.', '연이', '그 주머니 닫으셔도 돼요. 무료 운세는 오늘도 그냥 펼쳐 보세요.'],
    ['영냥이가 꼬리로 월정석 주머니를 감싸고 차를 따라요. 연이는 앞발로 입을 가리고 웃어요.', '연이', `이 상담에 월정석 ${number(policy.stones)}개를 쓰면 ${number(policy.discountKRW)}원 할인돼요. 필요한 만큼 모으면 전액도 쓸 수 있어요.`, '영냥이', '…차는 그냥 마시자. 내 꿀은 이제 상담용이야.'],
  ];
  return <ol className={css.comic}>{scenes.map(([alt, first, a, second, b], i) => <li key={alt}>
    <div role="img" aria-label={alt} className={css.scene} style={{ backgroundPosition: ['left top', 'right top', 'left bottom', 'right bottom'][i] }} />
    <p><b>{first}</b> {a}</p><p><b>{second}</b> {b}</p>
  </li>)}</ol>;
}

export default function HoneyExchange({ owner, onGrant }: { owner: string; onGrant: (balance: number) => void }) {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [honey, setHoney] = useState<number | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Intent | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [comic, setComic] = useState(false);
  const [offers, setOffers] = useState(false);
  const lock = useRef(false);
  const alive = useRef(true);
  const key = 'cd.honey-exchange.pending.' + owner;

  useEffect(() => {
    alive.current = true;
    try {
      const intent = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (owner && intent && Number.isSafeInteger(intent.bundles) && intent.bundles > 0 && typeof intent.requestId === 'string') {
        setPending(intent); setQuantity(String(intent.bundles));
      }
    } catch { /* An in-memory intent still protects retries in this tab. */ }
    function openAnchor() {
      const id = window.location.hash.slice(1);
      if (id === 'honey-comic') setComic(true);
      if (id === 'honey-comic' || id === 'honey-exchange') document.getElementById(id)?.scrollIntoView();
    }
    openAnchor();
    window.addEventListener('hashchange', openAnchor);
    return () => { alive.current = false; window.removeEventListener('hashchange', openAnchor); };
  }, [key, owner]);

  useEffect(() => {
    let active = true;
    setLoadFailed(false);
    const catalog = fetch(getApiUrl('/api/honey/catalog'), { cache: 'no-store' })
      .then(async r => { const data = await r.json(); if (!r.ok || !data.exchange) throw Error(); if (active) setPolicy(data.exchange); });
    const balance = owner && authFetch(getApiUrl('/api/honey/attendance'), { credentials: 'include', cache: 'no-store' })
      .then(async r => { const data = await r.json(); if (!r.ok || !Number.isSafeInteger(data.balance)) throw Error(); if (active) setHoney(data.balance); });
    Promise.all([catalog, balance]).catch(() => { if (active) setLoadFailed(true); });
    return () => { active = false; };
  }, [owner, revision]);

  const bundles = Number(quantity);
  const valid = !!policy && honey !== null && Number.isSafeInteger(bundles) && bundles >= 1 && bundles <= Math.floor(honey / policy.drops);
  async function exchange() {
    if (!owner || lock.current || (!valid && !pending)) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const intent = pending || { bundles, requestId: crypto.randomUUID() };
      setPending(intent);
      try { sessionStorage.setItem(key, JSON.stringify(intent)); } catch { /* memory fallback */ }
      const response = await authFetch(getApiUrl('/api/honey/exchange'), { method: 'POST', credentials: 'include', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(intent) });
      const data = await response.json();
      if (!alive.current) return;
      if (!response.ok || !data.ok) {
        if (['INSUFFICIENT_HONEY_DROPS', 'INVALID_BUNDLES', 'HONEY_REQUEST_MISMATCH', 'INVALID_REQUEST_ID'].includes(data.code)) {
          setPending(null); try { sessionStorage.removeItem(key); } catch { /* memory fallback */ }
          setRevision(n => n + 1);
        }
        throw Error(data.message || '같은 요청으로 교환 결과를 다시 확인해 주세요.');
      }
      setReceipt(data); setHoney(data.honeyBalance); setQuantity('1'); setPending(null);
      try { sessionStorage.removeItem(key); } catch { /* The server deduplicates a persisted intent. */ }
      onGrant(data.stoneBalance);
    } catch (e) { if (alive.current) setError(e instanceof TypeError ? '연결이 끊겼어요. 같은 요청으로 결과를 다시 확인해 주세요.' : e instanceof Error ? e.message : '교환 결과를 다시 확인해 주세요.'); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }

  return <section className={css.exchange} id="honey-exchange" aria-labelledby="honey-title">
    <h2 id="honey-title">연이와 영냥이의 꿀방울 교환소</h2>
    {policy && <p className={css.rate}>꿀방울 {policy.drops}방울 → 월정석 {number(policy.stones)}개<br /><strong>대상 상담에서 {number(policy.discountKRW)}원 할인</strong></p>}
    {loadFailed && <p role="alert">교환 정보를 불러오지 못했어요. <button onClick={() => setRevision(n => n + 1)}>다시 확인하기</button></p>}
    {!policy && !loadFailed && <p role="status">교환 기준을 확인하고 있어요.</p>}
    {policy && <>
      <p>무료 운세는 그대로 펼쳐 보세요. 월정석은 {number(policy.minimumPrice)}원 이상 대상 상담에서 쓸 수 있어요.</p>
      {owner ? <>
        <p>내 꿀단지 <b>{honey === null ? '확인 중' : number(honey) + '방울'}</b>
          {honey !== null && honey < policy.drops && <> · 다음 교환까지 {policy.drops - honey}방울</>}</p>
        <label className={css.quantity}>교환할 묶음 수 <input type="number" min="1" step="1" inputMode="numeric" disabled={busy || !!pending}
          max={honey === null ? undefined : Math.floor(honey / policy.drops)} value={quantity} onChange={e => { setQuantity(e.target.value); setError(''); }} /></label>
        {valid && honey !== null && <p aria-live="polite">꿀방울 {number(bundles * policy.drops)}방울 사용 · 남은 꿀방울 {number(honey - bundles * policy.drops)}방울<br />
          받을 월정석 <b>{number(bundles * policy.stones)}개</b> · 대상 상담 할인 {number(bundles * policy.discountKRW)}원<br />
          오늘 교환하면 {date(Date.now() + policy.ttlMs)} 만료 예정</p>}
        {!valid && honey !== null && honey >= policy.drops && !pending && <p>1~{number(Math.floor(honey / policy.drops))}묶음 중 선택해 주세요.</p>}
        <button className={css.action} type="button" disabled={busy || (!pending && !valid)} onClick={exchange}>{busy ? '교환 확인 중' : pending ? '교환 결과 다시 확인하기' : '교환하기'}</button>
      </> : <Link className={css.action} href="/login/?next=%2Fpoints%2F%23honey-exchange">로그인하고 교환하기</Link>}
      {error && <p role="alert">{error}</p>}
      {receipt && <div role="status" className={css.receipt}><b>월정석 {number(receipt.granted)}개를 받았어요.</b><br />
        현재 꿀방울 {number(receipt.honeyBalance)}방울 · 월정석 {number(receipt.stoneBalance)}개<br />받은 월정석은 {date(receipt.expiresAt)}에 만료돼요.</div>}
      <p><Link href="/fortune-chat/">연이 운명 상담</Link>은 교환 없이 꿀방울 {policy.directChatDrops}방울로도 이용할 수 있어요.</p>
      <details open={offers} onToggle={e => setOffers(e.currentTarget.open)}><summary>월정석 쓸 수 있는 상담 보기</summary>
        <ul>{policy.consultations.map(o => <li key={o.featureKey}><Link href={o.href}>{o.title}</Link> · {number(o.price)}원
          {receipt && receipt.stoneBalance >= o.stoneCost && <> · 월정석 {number(o.stoneCost)}개로 전액 이용 가능</>}</li>)}</ul>
      </details>
    </>}
    <details id="honey-comic" open={comic} onToggle={e => setComic(e.currentTarget.open)}><summary>네 컷 웹툰 · 영냥아, 그 꿀은 차에 넣는 게 아니에요!</summary>
      {comic && policy && <HoneyComic policy={policy} />}</details>
  </section>;
}
