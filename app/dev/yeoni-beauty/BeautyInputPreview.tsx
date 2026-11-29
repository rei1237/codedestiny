'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  YEONI_BEAUTY_INPUT_OPTIONS, YEONI_BEAUTY_PREFERENCE_KEYS, parseYeoniBeautyInput,
} from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from '@/lib/lifestyle/yeoni-beauty-policy.mjs';
import BeautyResultPreview, { type BeautyPreviewResult } from './BeautyResultPreview';
import styles from './preview.module.css';

const API = '/api/mock/yeoni-beauty';
const keys = YEONI_BEAUTY_PREFERENCE_KEYS as readonly (keyof typeof YEONI_BEAUTY_INPUT_OPTIONS)[];
const labels = {
  goal: '관리 목표', texturePreference: '사용감', fragrancePreference: '향',
  budgetKRW: '화장품 예산', routineMinutes: '회당 관리 시간',
};
const options: Record<string, string> = {
  any: '선호 없음', null: '선호 없음', unknown: '잘 모르겠어요',
  simple: '기본 관리', moisturizing: '보습', daytime: '낮 관리',
  light: '가벼운 사용감', rich: '풍부한 사용감', fragrance_free: '향료 무첨가 선호',
  0: '보유 제품 활용', 30000: '3만 원까지', 60000: '6만 원까지', 3: '3분', 5: '5분', 10: '10분',
};
const phaseLabels = {
  paymentChecking: '결제를 확인하고 있어요',
  checkingInput: '입력하신 내용을 확인하고 있어요',
  generating: '관리 정보를 정리하고 있어요',
  saving: '결과를 저장하고 있어요',
  delivered: '뷰티 레시피가 준비됐어요',
} as const;
const errors: Record<string, string> = {
  INVALID_INPUT: '선택 항목을 다시 확인해 주세요.',
  THEME_PENDING: '오행 후보를 확인하려면 출생 시간이 있는 프로필을 선택해 주세요.',
  PROFILE_NOT_FOUND: '선택한 가상 프로필을 찾을 수 없어요.',
  NOT_FOUND: '이 미리보기 세션에는 저장한 뷰티 레시피가 없어요.',
  ALREADY_DELIVERED: '이미 결과가 준비됐어요. 주문 상태를 다시 확인해 주세요.',
};
const networkMessage = '연결을 확인한 뒤 주문 상태를 다시 확인해 주세요.';
type Phase = keyof typeof phaseLabels;
type Order = {
  orderId: string;
  state: Phase | 'review' | 'failed' | 'cancelled' | 'deleted' | 'unavailable';
  payment: 'unconfirmed' | 'verified' | 'restored';
  phases: Phase[];
  amount: number;
  result?: BeautyPreviewResult;
};

async function mockRequest(operation: string, body: object, signal?: AbortSignal) {
  const response = await fetch(`${API}/${operation}`, {
    method: 'POST', credentials: 'same-origin', cache: 'no-store', signal,
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (response.headers.get('X-Code-Destiny-Mock') !== '1') throw new Error('MOCK_REQUIRED');
  return response.json();
}

function isWorking(state?: Order['state']) {
  return state === 'paymentChecking' || state === 'checkingInput' || state === 'generating' || state === 'saving';
}

export default function BeautyInputPreview() {
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  const viewHeading = useRef<HTMLHeadingElement>(null);
  const currentView = order?.state === 'delivered' ? 'result'
    : order?.state === 'review' ? 'review' : order ? 'status' : 'input';
  const lastView = useRef(currentView);
  const orderId = order?.orderId;
  const polling = isWorking(order?.state) && !message && !busy;

  useEffect(() => {
    if (lastView.current !== currentView) viewHeading.current?.focus();
    lastView.current = currentView;
  }, [currentView]);

  useEffect(() => {
    if (!polling || !orderId) return;
    const controller = new AbortController();
    let next: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const data = await mockRequest('status', { orderId }, controller.signal);
        if (controller.signal.aborted) return;
        if (!data.ok) { setMessage(errors[data.code] ?? networkMessage); return; }
        setOrder(data);
        if (isWorking(data.state)) next = setTimeout(poll, 850);
      } catch {
        if (!controller.signal.aborted) setMessage(networkMessage);
      }
    }
    next = setTimeout(poll, 500);
    return () => { clearTimeout(next); controller.abort(); };
  }, [orderId, polling]);

  async function act(operation: string, body: object, returnToInput = false) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const data = await mockRequest(operation, body);
      if (!data.ok) { setMessage(errors[data.code] ?? networkMessage); return; }
      setOrder(returnToInput ? null : data);
    } catch {
      setMessage(networkMessage);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = parseYeoniBeautyInput({
      profileId: form.get('profileId'),
      ...Object.fromEntries(keys.map(key => [
        key, YEONI_BEAUTY_INPUT_OPTIONS[key].find(value => String(value) === form.get(key)),
      ])),
    });
    if (!input) { setMessage(errors.INVALID_INPUT); return; }
    setSelection(keys.map(key => `${labels[key]} ${options[String(input[key])]}`));
    void act('checkout', input);
  }

  const working = isWorking(order?.state);
  const result = order?.state === 'delivered' ? order.result : null;
  const status = order?.state && Object.hasOwn(phaseLabels, order.state) ? phaseLabels[order.state as Phase] : '';
  const transaction = order?.payment === 'verified' ? '모의 결제 확인됨'
    : order?.payment === 'restored' ? '모의 결제 취소됨' : '모의 결제 확인 전';
  const lookup = () => act('latest', {});
  const clear = () => { setOrder(null); setMessage(''); };

  return (
    <section className={styles.panel} id="beauty-order" aria-labelledby="beauty-flow-heading">
      <header className={styles.sectionLead}>
        <p className={styles.tag}>개발용 모의 체험</p>
        <h2 tabIndex={-1} ref={viewHeading} id="beauty-flow-heading">
          {currentView === 'input' ? '내 취향으로 시작하기' : currentView === 'review' ? '주문 내용 확인' : currentView === 'result' ? '내 뷰티 레시피' : '주문 상태'}
        </h2>
        {currentView === 'input' && <p>가상 사주 프로필과 오늘의 선호를 골라 모의 레시피를 만들어 보세요.</p>}
      </header>

      <form className={styles.inputPreview} hidden={currentView !== 'input'} method="post" action={API + '/checkout'} onSubmit={submit}>
        <label className={styles.profileField}>사주 프로필
          <select name="profileId" defaultValue="mock-beauty-ready">
            <option value="mock-beauty-ready">가상 프로필 · 오행 확인 가능</option>
            <option value="mock-beauty-pending">가상 프로필 · 출생 시간 미확인</option>
          </select>
        </label>
        {keys.map(key => (
          <label key={key}>{labels[key]}
            <select name={key} defaultValue="unknown">
              {YEONI_BEAUTY_INPUT_OPTIONS[key].map(value => (
                <option key={String(value)} value={String(value)}>{options[String(value)]}</option>
              ))}
            </select>
          </label>
        ))}
        <div className={styles.actions}>
          <button className={styles.primary} disabled={busy}>주문 내용 확인하기</button>
          <button type="button" className={styles.secondary} disabled={busy} onClick={() => void lookup()}>내 뷰티 레시피 보기</button>
        </div>
      </form>

      {order?.state === 'review' && (
        <div className={styles.checkout}>
          <dl><div><dt>상품</dt><dd>연이의 오행 뷰티 레시피</dd></div>
            <div><dt>선택 내용</dt><dd>{selection.join(' · ')}</dd></div>
            <div><dt>결제 수단</dt><dd>단건 결제 · 모의</dd></div>
            <div><dt>설정 가격</dt><dd className={styles.price}>{new Intl.NumberFormat('ko-KR').format(order.amount)}원</dd></div></dl>
          <p>테스트 주문이에요. 결제 정보를 받지 않으며 실제 청구는 없어요.</p>
          <p>{YEONI_BEAUTY_POLICY.scope}</p>
          <p>{YEONI_BEAUTY_POLICY.delivery}</p>
          <details><summary>취소·환급 및 개인정보 안내</summary>
            <p>{YEONI_BEAUTY_POLICY.cancellation}</p><p>{YEONI_BEAUTY_POLICY.remedies}</p>
            <p>{YEONI_BEAUTY_POLICY.restoration}</p><p>{YEONI_BEAUTY_POLICY.privacy}</p>
          </details>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} disabled={busy} onClick={() => void act('confirm', { orderId })}>모의 결제하고 결과 받기</button>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => void act('cancel', { orderId }, true)}>선택 수정하기</button>
            {message && <button type="button" className={styles.textLink} disabled={busy} onClick={() => void act('status', { orderId })}>현재 주문 확인하기</button>}
          </div>
        </div>
      )}

      <p role="status" className={styles.feedback}>
        {message || (busy ? '요청을 확인하고 있어요.' : status)}
      </p>

      {order && currentView === 'status' && (
        <div className={styles.checkout}>
          {order.payment && <p>{transaction}</p>}
          {order.phases?.some(phase => Object.hasOwn(phaseLabels, phase)) && <ol className={styles.progress} aria-label="서버 확인 단계">
            {order.phases.filter(phase => Object.hasOwn(phaseLabels, phase)).map(phase =>
              <li key={phase} aria-current={order.state === phase ? 'step' : undefined}>{phaseLabels[phase]}</li>)}
          </ol>}
          {working && !message && <p>서버에서 확인된 상태를 표시하고 있어요.</p>}
          {order.state === 'failed' && <p>결과를 저장하지 못했어요. 같은 주문의 상태를 다시 확인하거나 모의 주문을 취소할 수 있어요.</p>}
          {order.state === 'cancelled' && <p>테스트 주문을 취소했어요.</p>}
          {['deleted', 'unavailable'].includes(order.state) && <p>이 주문에서 열 수 있는 결과가 없어요.</p>}
          <div className={styles.actions}>
            {(working || order.state === 'failed') && <><button className={styles.secondary} type="button" disabled={busy} onClick={() => void act('status', { orderId })}>주문 상태 다시 확인</button>
              <button className={styles.secondary} type="button" disabled={busy} onClick={() => void act('cancel', { orderId })}>모의 주문 취소</button></>}
            {order.state === 'failed' && <Link className={styles.textLink} href="/contact/" prefetch={false}>문의 안내</Link>}
            {['cancelled', 'deleted', 'unavailable'].includes(order.state) && <button className={styles.secondary} type="button" onClick={clear}>선택 화면으로 돌아가기</button>}
          </div>
        </div>
      )}

      {result && <>
        <BeautyResultPreview result={result} />
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} disabled={busy} onClick={() => void act('status', { orderId })}>저장된 결과 다시 보기</button>
          <button type="button" className={styles.secondary} disabled={busy} onClick={() => void act('delete', { orderId })}>가상 결과 삭제</button>
          <button type="button" className={styles.textLink} onClick={clear}>새 선택으로 시작</button>
        </div>
      </>}
    </section>
  );
}
