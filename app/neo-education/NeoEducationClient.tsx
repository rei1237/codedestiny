'use client';
import { SAME_DAY_NOTICE } from '@/lib/consultation-delivery.mjs';
import { useEffect, useState } from 'react';
import { authFetch } from '@/app/_lib/auth-client';
import { getAuthState, refreshAuth, useAuthStore } from '@/app/_lib/auth-store';
import { createNeoEducationIntakeDefaults, getNeoEducationQuestions, NEO_EDUCATION_SCHOOL_STAGES, NEO_EDUCATION_BIRTH_TIME_OPTIONS } from '@/lib/neo-education/intake.mjs';
import { NEO_EDUCATION_SAMPLE_REPORT, NEO_EDUCATION_SAMPLE_NOTICE } from '@/lib/neo-education/sample.mjs';
import { canStartNeoEducationPurchase } from '@/lib/neo-education/product.mjs';
import type { NeoEducationPaymentMethod, NeoEducationQuote } from './checkout';
import NeoReportBook from './NeoReportBook';
import type { NeoReport } from './report-types';
import styles from './neo.module.css';

type Option = { value: string; label: string };
type Question = { id: string; label: string; options: Option[] };
type Group = 'parentObservations' | 'childExpressions' | 'parentConcerns';
type Intake = { profileId: string; consentReceiptId: string; schoolStage: string; birthTimeCertainty: string } & Record<Group, Record<string, string>>;
type Profile = { profileId: string; nickname: string; personalizationAllowed: boolean; consentReceiptId?: string };
type Order = { orderId: string; state: string; stage: string; deliveryDueAt?: string; nickname?: string; createdAt?: string; retryAllowed?: boolean; result?: NeoReport; quote?: NeoEducationQuote };
const pending = ['queued', 'generating', 'validating', 'persisted'];
const statusLabels: Record<string, string> = {
  awaiting_payment: '결제 확인을 기다리고 있어요', funding_pending: '서버에서 결제를 확인하고 있어요',
  queued: '아이의 명식을 살펴볼 차례를 기다리고 있어요', generating: '성장 가이드북을 작성하고 있어요',
  analyzing: '아이의 명식을 살펴보고 있어요', structure: '학업과 관련된 명리 구조를 정리하고 있어요',
  curating: '다양한 전공과 진로 정보를 살펴보고 있어요', writing: '성장 로드맵을 작성하고 있어요',
  validating: '해석의 근거와 리포트 내용을 확인하고 있어요', persisting: '완성된 리포트를 저장하고 있어요', persisted: '저장된 리포트의 열람 권한을 확인하고 있어요',
  completed: '우리 아이의 성장 기록이 준비됐어요', failed: '리포트를 완성하지 못했어요. 이 주문에서 다시 시도할 수 있는지 확인해 주세요.',
  refund_pending: '취소 요청을 접수했어요. 원 결제수단의 환급·복원을 확인하고 있어요.', refund_review: '환급을 확인 중이에요. 고객센터에서 이어서 도와드려요.',
  refunded: '환급·복원 처리가 완료됐어요', cancelled: '주문을 취소했어요', content_deleted: '개인화 결과를 삭제했어요', unavailable: '이 결과를 현재 열 수 없어요',
};

export default function NeoEducationClient() {
  const auth = useAuthStore(), owner = String(auth.user?.id || auth.user?.userId || '');
  const [step, setStep] = useState(0), [input, setInput] = useState<Intake>(() => createNeoEducationIntakeDefaults() as Intake);
  const [profiles, setProfiles] = useState<Profile[]>([]), [orders, setOrders] = useState<Order[]>([]), [order, setOrder] = useState<Order | null>(null);
  const [returnPaymentId, setReturnPaymentId] = useState('');
  const [initialId, setInitialId] = useState(''), [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [intakeMessage, setIntakeMessage] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false), [withdrawConfirm, setWithdrawConfirm] = useState(false);
  const [method, setMethod] = useState<NeoEducationPaymentMethod>('single_purchase');
  const saleEnabled = canStartNeoEducationPurchase();
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const id = query.get('orderId') || '';
    const paymentId = query.get('paymentId') || '';
    if (/^cd[a-f0-9]{38}$/.test(paymentId)) setReturnPaymentId(paymentId);
    if (/^ne-[a-f0-9]{32}$/.test(id)) setInitialId(id);
    void refreshAuth({ silent: true }).catch(() => {});
  }, []);
  useEffect(() => { setProfiles([]); setOrders([]); setOrder(null); setInput(createNeoEducationIntakeDefaults() as Intake); setMessage(''); setDeleteConfirm(false); setWithdrawConfirm(false); }, [owner]);
  const isCurrentOwner = () => owner === String(getAuthState().user?.id || getAuthState().user?.userId || '');
  async function request(operation: string, body: object) {
    const response = await authFetch(`/api/neo-education/${operation}`, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return response.json();
  }
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('orderId') || '';
    if (!owner || !auth.isAuthenticated || !/^ne-[a-f0-9]{32}$/.test(id)) return;
    let active = true;
    async function reopen() {
      let status = await request('status', { orderId: id });
      if (!active || !isCurrentOwner()) return;
      const paymentId = new URLSearchParams(window.location.search).get('paymentId');
      if (status.ok && !status.paymentConfirmed && paymentId && status.checkoutOrderId === paymentId
          && ['awaiting_payment', 'funding_pending'].includes(status.state)) {
        await authFetch('/api/payments/orders/' + encodeURIComponent(paymentId) + '/confirm', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
        });
        if (!active || !isCurrentOwner()) return;
        status = await request('status', { orderId: id });
        if (!active || !isCurrentOwner()) return;
      }
      const saved = status.ok && status.state === 'completed' ? await request('read', { orderId: id }) : status;
      if (!active || !isCurrentOwner()) return;
      if (saved.ok) setOrder(saved);
      else setMessage('이 주문을 열 수 없어요. 구매 내역을 확인하거나 고객센터에 문의해 주세요.');
    }
    void reopen().catch(() => {
      if (active && isCurrentOwner()) setMessage('상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.');
    });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, auth.isAuthenticated]);
  async function loadProfiles() {
    setBusy(true); setIntakeMessage('');
    try {
      const response = await authFetch('/api/neo-education/intake/profiles', { cache: 'no-store' });
      const data = await response.json();
      if (!isCurrentOwner()) return;
      setProfiles(data.ok && Array.isArray(data.profiles) ? data.profiles : []);
      if (!data.ok || !data.profiles?.length) setIntakeMessage('동의와 정보주체 확인이 완료된 자녀 프로필이 아직 없어요. 지금은 아래의 일반 예시를 살펴볼 수 있어요.');
    } catch { setIntakeMessage('프로필을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.'); }
    finally { setBusy(false); }
  }
  async function prepare() {
    if (!input.schoolStage) { setIntakeMessage('개인화 상담에는 학령 구분이 필요해요. 첫 화면에서 선택하거나 입력 없이 일반 예시를 살펴보세요.'); return; }
    if (!auth.isAuthenticated || !input.profileId) { setIntakeMessage('개인정보 처리 근거가 확인된 프로필을 먼저 선택해 주세요.'); return; }
    setBusy(true);
    try {
      const result = await request('intake/prepare', input);
      if (isCurrentOwner()) setIntakeMessage(result.ok ? '입력과 동의 상태를 확인했어요. 현재 신규 판매는 준비 중입니다.' : '개인정보 처리 근거를 확인하지 못해 개인화 상담을 진행할 수 없어요. 일반 예시를 이용해 주세요.');
    } catch { setIntakeMessage('입력을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  async function checkout(resume?: Order) {
    if (busy || !auth.isAuthenticated) return;
    setBusy(true); setMessage('');
    try {
      const payment = await import('./checkout');
      const result = resume?.quote
        ? await payment.resumeNeoEducationCheckout(resume.orderId, resume.quote.method, resume.quote)
        : await payment.purchaseNeoEducation({ input, method, onPrepared: id => setInitialId(id) });
      if (!isCurrentOwner()) return;
      const stored = await request('status', { orderId: result.orderId });
      if (isCurrentOwner() && stored.ok) {
        const report = stored.state === 'completed' ? await request('read', { orderId: result.orderId }) : stored;
        if (isCurrentOwner() && report.ok) setOrder(report);
      }
    } catch (error) { if (isCurrentOwner()) setMessage(error instanceof Error ? error.message : '같은 주문에서 결제 상태를 다시 확인해 주세요.'); }
    finally { setBusy(false); }
  }
  async function orderAction(op: string, id?: string, quiet = false) {
    if (!auth.isAuthenticated || (busy && !quiet)) return;
    if (!quiet) { setBusy(true); setMessage(''); }
    try {
      let result = await request(op, id ? { orderId: id } : {});
      if (!isCurrentOwner()) return;
      if (op === 'list' && result.ok) { setOrders(result.orders || []); return; }
      if (result.ok && result.state === 'completed' && op !== 'read') result = await request('read', { orderId: result.orderId });
      if (!isCurrentOwner()) return;
      if (result.ok) { setOrder(result); setDeleteConfirm(false); }
      else if (!quiet) setMessage(result.code === 'NOT_FOUND' ? '이 계정에서 확인할 주문이 없어요.' : '이 주문을 열 수 없어요. 구매 내역을 확인하거나 고객센터에 문의해 주세요.');
    } catch { if (!quiet) setMessage('상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'); }
    finally { if (!quiet) setBusy(false); }
  }
  useEffect(() => {
    if (!auth.isAuthenticated || !order || !pending.includes(order.state)) return;
    const readVisible = () => { if (document.visibilityState === 'visible') void orderAction('status', order.orderId, true); };
    const timer = window.setTimeout(readVisible, 8000);
    document.addEventListener('visibilitychange', readVisible);
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', readVisible); };
    // A server response schedules the next bounded status read. No simulated progress.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, auth.isAuthenticated]);
  async function revoke() {
    setBusy(true);
    try {
      const result = await request('intake/consent/revoke', { receiptId: input.consentReceiptId });
      if (!isCurrentOwner()) return;
      setIntakeMessage(result.ok ? '동의를 철회했어요. 처리 중단 및 필요한 거래 처리를 확인합니다.' : '철회 처리를 확인하지 못했어요. 고객센터에 문의해 주세요.');
      if (result.ok) { setInput(createNeoEducationIntakeDefaults() as Intake); setProfiles([]); }
    } catch { setIntakeMessage('철회 요청을 확인하지 못했어요. 다시 시도하거나 고객센터에 문의해 주세요.'); }
    finally { setBusy(false); setWithdrawConfirm(false); }
  }
  const questions = getNeoEducationQuestions(input.schoolStage) as { instruction: string; groups: Record<Group, readonly Question[]> };
  const groups: Group[] = step === 1 ? ['childExpressions', 'parentObservations'] : ['parentConcerns'];
  return <>
    <section className={styles.section} id="intake" aria-labelledby="intake-title"><p className={styles.eyebrow}>A LITTLE ABOUT YOUR CHILD</p><h2 id="intake-title">아이를 이해하는 첫 페이지</h2><p>약 1~2분의 선택형 질문입니다. 모르는 내용은 건너뛰세요. 입력하지 않은 내용을 아이의 사실로 추정하지 않습니다.</p>
      <ol className={styles.steps}>{['자녀 프로필', '관심사와 배움', '부모의 질문'].map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined}><span>{index + 1}</span>{label}</li>)}</ol>
      <div className={styles.intakePanel}>
        {step === 0 ? <><h3>누구의 성장 기록을 펼칠까요?</h3><p>실명 대신 별명으로 구분합니다. 성인 구매자와 자녀의 개인정보 처리 근거는 각각 확인합니다.</p>
          {!auth.isAuthenticated ? <a className={styles.secondary} href={initialId ? '/login/?next=' + encodeURIComponent('/neo-education/?orderId=' + initialId + (returnPaymentId ? '&paymentId=' + returnPaymentId : '') + '#my-report') : '/login/?next=%2Fneo-education%2F'}>로그인하고 프로필 확인</a> : <button className={styles.secondary} disabled={busy} onClick={() => void loadProfiles()}>내 자녀 프로필 확인</button>}
          <div className={styles.choices}>{profiles.map(profile => <label key={profile.profileId}><input type="radio" name="child" value={profile.profileId} disabled={!profile.personalizationAllowed} checked={input.profileId === profile.profileId} onChange={() => setInput({ ...input, profileId: profile.profileId, consentReceiptId: profile.consentReceiptId || '' })} /><span>{profile.nickname}{!profile.personalizationAllowed && <small>동의 확인 필요</small>}</span></label>)}</div>
          <p className={styles.small}>법정대리인·정보주체 확인 체계를 준비하고 있어 새 자녀의 출생정보는 수집하지 않습니다. 주민등록번호나 가족관계 서류를 업로드하지 마세요.</p>
          <label className={styles.selectLabel}>학령<select value={input.schoolStage} onChange={event => setInput({ ...input, schoolStage: event.target.value })}><option value="">선택하지 않음</option>{(NEO_EDUCATION_SCHOOL_STAGES as Option[]).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
          <label className={styles.selectLabel}>출생 시간의 확실성<select value={input.birthTimeCertainty} onChange={event => setInput({ ...input, birthTimeCertainty: event.target.value })}>{(NEO_EDUCATION_BIRTH_TIME_OPTIONS as Option[]).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label><p className={styles.small}>시간을 모르거나 대략 알면 확인되지 않은 시주와 시기 판단은 제외합니다.</p>
        </> : <><h3>{step === 1 ? '아이가 즐거워한 순간을 떠올려 보세요' : '어떤 이야기를 함께 살펴볼까요?'}</h3><p>{questions.instruction || '아직 모른다면 건너뛰어도 괜찮습니다.'}</p>{groups.map(group => <div key={group}><p className={styles.groupLabel}>{group === 'childExpressions' ? '아이가 직접 말한 내용' : group === 'parentObservations' ? '부모가 관찰한 내용' : '부모의 질문 · 아이의 희망과 구분해요'}</p>{questions.groups[group].map(question => <fieldset className={styles.question} key={question.id}><legend>{question.label}</legend><div className={styles.choices}>{question.options.map(option => <label key={option.value}><input type="radio" name={`${group}-${question.id}`} checked={input[group][question.id] === option.value} onChange={() => setInput({ ...input, [group]: { ...input[group], [question.id]: option.value } })} /><span>{option.label}</span></label>)}</div></fieldset>)}</div>)}</>}
        <div className={styles.actions}>{step > 0 && <button className={styles.secondary} onClick={() => setStep(step - 1)}>이전</button>}{step < 2 ? <button className={styles.primary} onClick={() => setStep(step + 1)}>다음</button> : <button className={styles.primary} disabled={busy} onClick={() => void prepare()}>입력·동의 상태 확인하기</button>}<a href="#sample">입력 없이 일반 예시 보기</a></div>
        <p role="status">{busy ? '확인하고 있어요.' : intakeMessage}</p>{step === 2 && <><p>{SAME_DAY_NOTICE}</p><label className={styles.selectLabel}>결제 방식<select value={method} onChange={event => setMethod(event.target.value as NeoEducationPaymentMethod)}><option value="single_purchase">단건 결제</option><option value="membership_pass">이용권</option><option value="moonlight_stone">월정석</option></select></label><p className={styles.small}>이용권·월정석 적용 여부와 차감량은 기존 서버 정책으로 확인합니다.{!saleEnabled && ' 새 개인화 상담은 판매 준비 중입니다.'}</p><button className={styles.primary} disabled={!saleEnabled || busy || !input.profileId || !input.schoolStage} onClick={() => void checkout()}>{saleEnabled ? '주문 조건 확인하고 결제하기' : '신규 판매 준비 중'}</button></>}
        {input.consentReceiptId && <div className={styles.actions}>{withdrawConfirm ? <><p>동의를 철회하면 개인화 처리와 결과 접근이 중단됩니다. 필요한 거래 기록과 환급 처리는 별도로 확인합니다.</p><button disabled={busy} onClick={() => void revoke()}>동의 철회하기</button><button onClick={() => setWithdrawConfirm(false)}>돌아가기</button></> : <button onClick={() => setWithdrawConfirm(true)}>이 자녀의 동의·권리 관리</button>}</div>}
      </div>
    </section>
    <section className={styles.section} id="my-report" aria-labelledby="owned-title"><p className={styles.eyebrow}>YOUR SAVED PAGES</p><h2 id="owned-title">우리 가족의 성장 기록</h2><p>화면을 닫아도 확인된 주문의 생성은 서버에서 이어집니다. 이미 저장된 결과는 다시 생성하지 않습니다.</p>
      {!auth.isAuthenticated ? <a className={styles.secondary} href="/login/?next=%2Fneo-education%2F">로그인하고 결과 보기</a> : <div className={styles.actions}><button className={styles.primary} disabled={busy} onClick={() => void orderAction(initialId ? 'status' : 'latest', initialId || undefined)}>내 성장 기록 열기</button><button className={styles.secondary} disabled={busy} onClick={() => void orderAction('list')}>자녀별 기록 보기</button><a href="/records/">통합 보관함</a><a href="/points/history/">구매 내역</a></div>}
      {orders.length > 0 && <ul className={styles.orderList}>{orders.map(item => <li key={item.orderId}><button disabled={busy} onClick={() => void orderAction('status', item.orderId)}>{item.nickname || '아이'} · {item.createdAt ? new Date(item.createdAt).toLocaleDateString('ko-KR') : '생성일 확인 중'}<span>{statusLabels[item.state] || '상태 확인하기'}</span></button></li>)}</ul>}
      <p role="status">{message || (busy ? '주문을 확인하고 있어요.' : '')}</p>
      {order && <><div className={styles.orderStatus} role="status"><p>{order.nickname || '아이'}의 성장 기록</p>{order.deliveryDueAt && <p>완성본 제공 기한 · {new Date(order.deliveryDueAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })} 자정 전 (한국시간)</p>}<h3>{statusLabels[order.stage] || statusLabels[order.state] || '주문 상태를 확인하고 있어요'}</h3>{pending.includes(order.state) && <img src="/images/neo-education/generating-480.webp" width="480" height="600" alt="별빛 지도를 정리하는 네오" loading="lazy" />}</div>
        <div className={styles.actions}><button className={styles.secondary} disabled={busy} onClick={() => void orderAction('status', order.orderId)}>상태 새로 확인</button>{order.quote && ['awaiting_payment', 'funding_pending'].includes(order.state) && <button className={styles.secondary} disabled={busy} onClick={() => void checkout(order)}>이 주문의 결제 확인·이어서 진행</button>}{order.retryAllowed && <button className={styles.secondary} disabled={busy} onClick={() => void orderAction('retry', order.orderId)}>추가 결제 없이 다시 시도</button>}{['awaiting_payment', 'funding_pending', 'queued', 'generating', 'validating', 'persisted', 'failed'].includes(order.state) && <button className={styles.secondary} disabled={busy} onClick={() => void orderAction('cancel', order.orderId)}>결과 제공 전 취소 요청</button>}<a href="/contact/">하자·누락·환급 문의</a></div>
        {order.result && <><NeoReportBook report={order.result} /><div className={styles.actions}>{deleteConfirm ? <><p>개인화 입력과 결과를 삭제하면 다시 열 수 없어요. 거래 기록과 법정 권리는 별도로 유지됩니다.</p><button disabled={busy} onClick={() => void orderAction('erase', order.orderId)}>결과 삭제하기</button><button onClick={() => setDeleteConfirm(false)}>돌아가기</button></> : <button onClick={() => setDeleteConfirm(true)}>개인화 결과 삭제</button>}</div></>}
      </>}
    </section>
    <section className={styles.section} id="sample" aria-labelledby="sample-title"><p className={styles.eyebrow}>A BOOK TO KEEP AND REVISIT</p><h2 id="sample-title">한 번 읽고 끝나는 운세보다,<br />곁에 두고 펼치는 성장 가이드</h2><p>{NEO_EDUCATION_SAMPLE_NOTICE}</p><NeoReportBook report={NEO_EDUCATION_SAMPLE_REPORT as NeoReport} sample /></section>
  </>;
}
