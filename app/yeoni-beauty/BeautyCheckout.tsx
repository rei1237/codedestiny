'use client';
import { focusStoryStart } from "@/app/consultations/story-start";
import { SAME_DAY_DELIVERY, SAME_DAY_NOTICE } from '@/lib/consultation-delivery.mjs';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { authFetch } from '@/app/_lib/auth-client';
import { getAuthState, useAuthStore } from '@/app/_lib/auth-store';
import { isMobileAppRuntime } from '@/app/_lib/billing-client';
import checkoutEntry, { type DirectPayMethodId } from '@/js/core/checkout-entry.js';
import { fetchPortOneCheckoutConfig, requestPortOneSinglePayment } from '@/lib/payment/portone';
import { YEONI_BEAUTY_ORDER_ID, YEONI_BEAUTY_PRODUCT as product } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { BEAUTY_KRW_ORDER_METHODS, BEAUTY_PAYMENT_METHODS, type resolveYeoniBeautySaleTerms } from '@/lib/lifestyle/yeoni-beauty-sale.mjs';
import BeautyPreferenceFields, { describeBeautyPreferences, readBeautyForm } from './BeautyPreferenceFields';
import styles from '../dev/yeoni-beauty/preview.module.css';

type Terms = NonNullable<ReturnType<typeof resolveYeoniBeautySaleTerms>>;
type Method = typeof BEAUTY_PAYMENT_METHODS[number];
type Quote = { amount: number; currency: string; providedWithinMinutes: number | null; deliveryRule?: string; retention: string; version: string; processorNoticeVersion: string; method: Method; monthlyCost: number };
type Prepared = { id: string; quote: Quote; preferences: string[]; profile: string; channel?: DirectPayMethodId };
type Profile = { profileId: string; name?: string };
const methods: Record<Method, string> = { single_purchase: '단건 결제', membership_pass: '이용권', moonlight_stone: '월정석' };
const owner = () => {
  const { user } = getAuthState();
  return String(user?.id || user?._id || user?.userId || '');
};
const orderPath = (id: string) => `${product.path}?orderId=${id}`;
const orderStatusPath = (id: string) => `${orderPath(id)}#beauty-owned`;
const won = new Intl.NumberFormat('ko-KR');

async function request(operation: 'prepare' | 'fund', body: object) {
  const response = await authFetch(`/api/yeoni-beauty/${operation}`, {
    method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return response.json();
}

async function payDirect(prepared: Prepared, isCurrentOwner: () => boolean) {
  const { id, quote, channel } = prepared;
  if (!channel || !checkoutEntry.isDirectPayMethodEnabled(channel) || !checkoutEntry.setSelectedDirectPayMethod(channel)) return { ok: false };
  const payFields = checkoutEntry.resolveDirectPayFields('');
  checkoutEntry.clearSelectedDirectPayMethod();
  const orderMethod = payFields.orderMethod || 'card_general';
  if (!BEAUTY_KRW_ORDER_METHODS.includes(orderMethod)) return { ok: false };
  const response = await authFetch('/api/payments/prepare', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ featureKey: product.key, requestId: id, paymentAmount: quote.amount, paymentMethod: orderMethod }),
  });
  const { order } = await response.json();
  if (!response.ok || !isCurrentOwner() || order?.featureKey !== product.key || order?.idempotencyKey !== id
    || order?.paymentAmount !== quote.amount || !/^cd[a-f0-9]{38}$/.test(order?.merchantUid)
    || !['KRW', 'CURRENCY_KRW'].includes(order?.currency) || !order?.customer) return { ok: false };
  const pg = await requestPortOneSinglePayment({
    apiBase: '', paymentId: order.merchantUid, orderName: order.orderName, totalAmount: order.paymentAmount,
    redirectPath: orderPath(id), customer: { ...order.customer, customerId: order.merchantUid }, customData: { featureKey: product.key },
    storeId: order.storeId, channelKey: order.channelKey, payFields,
  });
  if (!pg.ok || pg.paymentId !== order.merchantUid || !isCurrentOwner()) return { ok: false };
  return authFetch(`/api/payments/orders/${encodeURIComponent(order.merchantUid)}/confirm`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
  });
}

export default function BeautyCheckout({ terms }: { terms: Terms }) {
  const [start, setStart] = useState(false);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('orderId') || '';
    setStart(!YEONI_BEAUTY_ORDER_ID.test(id));
  }, []);
  return start ? <BeautyIntake terms={terms} /> : null;
}

function BeautyIntake({ terms }: { terms: Terms }) {
  const auth = useAuthStore();
  const account = String(auth.user?.id || auth.user?._id || auth.user?.userId || '');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [method, setMethod] = useState<Method>(terms.methods[0]);
  const [channels, setChannels] = useState<DirectPayMethodId[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const review = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (method !== 'single_purchase' || !auth.isAuthenticated || isMobileAppRuntime()) return;
    let active = true;
    setChannels(null);
    void fetchPortOneCheckoutConfig('').then(config => {
      if (!active) return;
      checkoutEntry.setDirectPayMethodAvailability(config.raw);
      setChannels(checkoutEntry.DIRECT_PAY_METHOD_ORDER.filter(id =>
        BEAUTY_KRW_ORDER_METHODS.includes(id === 'CARD' ? 'card_general' : id.toLowerCase()) && checkoutEntry.isDirectPayMethodEnabled(id)));
    }).catch(() => { if (active) setChannels([]); });
    return () => { active = false; };
  }, [method, account, auth.isAuthenticated]);
  useEffect(() => {
    const controller = new AbortController();
    setProfiles([]); setLoaded(false); setProfileError(false); setPrepared(null); setMessage('');
    if (!auth.isAuthenticated || !account) return;
    void authFetch('/api/yeoni-beauty/profiles', { method: 'POST', signal: controller.signal, cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.profiles)) throw new Error('PROFILE_LIST_UNAVAILABLE');
        if (!controller.signal.aborted) setProfiles(payload.profiles.filter((profile: Profile) => Boolean(profile.profileId)));
      }).catch(() => { if (!controller.signal.aborted) setProfileError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoaded(true); });
    return () => controller.abort();
  }, [account, auth.isAuthenticated]);
  useEffect(() => { if (prepared) review.current?.focus(); }, [prepared]);

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = readBeautyForm(event.currentTarget);
    const fields = new FormData(event.currentTarget);
    const method = fields.get('method');
    const channel = channels?.find(id => id === fields.get('channel'));
    if (method === 'single_purchase' && (!channel || isMobileAppRuntime())) return;
    if (!input || typeof method !== 'string' || !terms.methods.includes(method as Method) || lock.current || account !== owner()) return;
    lock.current = true; setBusy(true); setMessage('');
    try {
      const data = await request('prepare', { input, method });
      if (account !== owner()) return;
      if (data.ok && typeof data.id === 'string' && YEONI_BEAUTY_ORDER_ID.test(data.id) && data.quote?.method === method
        && data.quote?.version === terms.policyVersion && data.quote?.retention === terms.retention
        && data.quote?.processorNoticeVersion === terms.processorNoticeVersion && data.quote?.currency === 'KRW'
        && data.quote?.deliveryRule === terms.deliveryRule && data.quote?.providedWithinMinutes === terms.providedWithinMinutes && data.quote?.amount === product.priceKRW) {
        const index = profiles.findIndex(profile => profile.profileId === fields.get('profileId'));
        const profile = profiles[index]?.name || (index >= 0 ? `프로필 ${index + 1}` : '선택한 사주 프로필');
        setPrepared({ id: data.id, quote: data.quote, preferences: describeBeautyPreferences(input), profile, channel });
      } else {
        setMessage(data.code?.startsWith('PRODUCT_SALE_') ? '지금은 새 주문을 받지 않아요.' : '오행을 확인할 수 있는 프로필과 주문 내용을 다시 확인해 주세요.');
      }
    } catch {
      if (account === owner()) setMessage('주문 내용을 준비하지 못했어요. 잠시 후 다시 확인해 주세요.');
    } finally { lock.current = false; setBusy(false); }
  }

  async function pay() {
    if (!prepared || lock.current || account !== owner()) return;
    const { id, quote } = prepared;
    if (quote.method === 'single_purchase' && isMobileAppRuntime()) {
      setMessage('앱 안에서는 이 상품의 단건 결제를 지원하지 않아요.'); return;
    }
    lock.current = true; setBusy(true); setMessage('');
    try {
      const result = quote.method === 'single_purchase'
        ? await payDirect(prepared, () => account === owner())
        : await request('fund', { orderId: id });
      if (account !== owner()) return;
      if (result.ok) { window.location.assign(orderStatusPath(id)); return; }
      setMessage('결제 상태를 확인해 주세요. 결제나 차감이 완료됐다면 같은 주문에서 이어서 확인할 수 있어요.');
    } catch {
      if (account === owner()) setMessage('결제 응답을 확인하지 못했어요. 주문 상태를 먼저 확인해 주세요.');
    } finally { lock.current = false; setBusy(false); }
  }

  return <section id="beauty-order" ref={focusStoryStart} className={styles.panel} aria-labelledby="beauty-order-title">
    <h2 id="beauty-order-title">내 취향으로 시작하기</h2>
    {!auth.authReady ? <p role="status">로그인을 확인하고 있어요.</p>
      : !auth.isAuthenticated ? <a className={styles.primary} href="/login/?next=%2Fyeoni-beauty%2F%23beauty-order">로그인하고 시작하기</a>
      : !loaded ? <p role="status">저장된 사주 프로필을 불러오고 있어요.</p>
      : profileError ? <p role="alert">프로필을 불러오지 못했어요. 화면을 새로고침해 주세요.</p>
      : profiles.length === 0 ? <p>먼저 <a href="/profile/">사주 프로필을 등록</a>해 주세요.</p>
      : <form className={styles.inputPreview} hidden={Boolean(prepared)} method="post" action="/api/yeoni-beauty/prepare" onSubmit={prepare}>
        <label className={styles.profileField}>사주 프로필
          <select name="profileId" required defaultValue="">
            <option value="" disabled>내 프로필 선택</option>
            {profiles.map((profile, index) => <option key={profile.profileId} value={profile.profileId}>{profile.name || `프로필 ${index + 1}`}</option>)}
          </select>
        </label>
        <BeautyPreferenceFields />
        <label>결제 수단
          <select name="method" value={method} onChange={event => setMethod(event.target.value as Method)}>{terms.methods.map(method => <option key={method} value={method}>{methods[method as Method]}</option>)}</select>
        </label>
        {method === 'single_purchase' && (isMobileAppRuntime() ? <p>앱에서는 이 상품의 단건 결제를 지원하지 않아요.</p>
          : channels?.length ? <label>단건 결제수단
            <select name="channel" required defaultValue=""><option value="" disabled>결제수단 선택</option>
              {channels.map(id => <option key={id} value={id}>{checkoutEntry.directPayMethodLabel(id)}</option>)}
            </select></label>
          : <p role="status">{channels ? '이용 가능한 결제수단을 확인하지 못했어요. 새로고침하거나 다른 결제 방식을 선택해 주세요.' : '결제수단을 확인하고 있어요.'}</p>)}
        <div className={styles.actions}><button className={styles.primary} disabled={busy || (method === 'single_purchase' && !channels?.length)}>주문 내용 확인하기</button></div>
      </form>}
    {prepared && <div className={styles.checkout}>
      <h3 ref={review} tabIndex={-1}>주문 내용 확인</h3>
      <dl>
        <div><dt>상품</dt><dd>{product.title}</dd></div>
        <div><dt>상담 대상</dt><dd>{prepared.profile}</dd></div>
        <div><dt>선택 내용</dt><dd>{prepared.preferences.join(' · ')}</dd></div>
        <div><dt>결제 수단</dt><dd>{prepared.channel && prepared.quote.method === 'single_purchase' ? `단건 결제 · ${checkoutEntry.directPayMethodLabel(prepared.channel)}` : methods[prepared.quote.method]}</dd></div>
        <div><dt>이번 주문</dt><dd>{prepared.quote.method === 'single_purchase' ? `${won.format(prepared.quote.amount)}원`
          : prepared.quote.method === 'moonlight_stone' ? `월정석 ${prepared.quote.monthlyCost}개`
            : '이용권의 단건 이용 한도 사용'}</dd></div>
        <div><dt>제공 시기</dt><dd>{prepared.quote.deliveryRule === SAME_DAY_DELIVERY ? SAME_DAY_NOTICE : `결제 확인 후 ${prepared.quote.providedWithinMinutes}분 이내`}</dd></div>
        <div><dt>재열람</dt><dd>서비스 운영 기간 동안 보관함에서 볼 수 있어요.</dd></div>
      </dl>
      <p>내 프로필의 오행·신살과 취향으로 구성하는 스타일 리포트예요. 검증된 결과를 열 수 있기 전에는 주문 상태 화면에서 취소를 요청할 수 있어요.</p>
      <p><a href="/terms/">이용약관</a> · <a href="/refund/">취소·환급 안내</a> · <a href="/privacy/">개인정보처리방침</a></p>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={() => void pay()} disabled={busy}>{prepared.quote.method === 'single_purchase' ? '결제 창 열기' : '이 결제 수단으로 주문하기'}</button>
        <button type="button" className={styles.secondary} onClick={() => { setPrepared(null); setMessage(''); }} disabled={busy}>선택 수정하기</button>
        <a href={orderStatusPath(prepared.id)} className={styles.textLink}>같은 주문 상태 확인</a>
      </div>
    </div>}
    <p role="status" className={styles.feedback}>{message || (busy ? '주문을 확인하고 있어요.' : '')}</p>
  </section>;
}
