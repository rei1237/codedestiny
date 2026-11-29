'use client';

import { useState, type FormEvent } from 'react';
import { YEONI_BEAUTY_INPUT_OPTIONS, YEONI_BEAUTY_PREFERENCE_KEYS, parseYeoniBeautyInput } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import styles from './preview.module.css';
import BeautyResultPreview, { type BeautyPreviewResult } from './BeautyResultPreview';

const API = '/api/mock/yeoni-beauty';
const keys = YEONI_BEAUTY_PREFERENCE_KEYS as readonly (keyof typeof YEONI_BEAUTY_INPUT_OPTIONS)[];
const labels = {
  goal: '관리 목표',
  texturePreference: '사용감',
  fragrancePreference: '향',
  budgetKRW: '화장품 예산',
  routineMinutes: '회당 관리 시간',
};
const choices: Record<string, string> = {
  any: '선호 없음', null: '선호 없음', unknown: '잘 모르겠어요',
  simple: '기본 관리', moisturizing: '보습', daytime: '낮 관리',
  light: '가벼운 사용감', rich: '풍부한 사용감', fragrance_free: '향료 무첨가 선호',
  0: '보유 제품 활용', 30000: '3만 원까지', 60000: '6만 원까지', 3: '3분', 5: '5분', 10: '10분',
};
const feedback: Record<string, string> = {
  INVALID_INPUT: '선택 항목을 다시 확인해 주세요.',
  THEME_PENDING: '가상 프로필의 출생 시간이 없어 오행 후보를 보류했어요.',
  PROFILE_NOT_FOUND: '가상 프로필을 찾지 못했어요.',
  NOT_FOUND: '이 세션에서 결과를 찾지 못했어요.',
  RESULT_UNAVAILABLE: '개인화 결과 검증을 마치지 못했어요. 완료된 결과가 없어요.',
};

type Saved = { orderId: string; state: 'delivered' | 'deleted' | 'unavailable' | 'generating' | 'failed'; result?: BeautyPreviewResult };

export default function BeautyInputPreview() {
  const [record, setRecord] = useState<Saved | null>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  async function changeRecord(operation: '' | '/read' | '/delete', payload: object) {
    setPending(true);
    setMessage('');
    try {
      const response = await fetch(`${API}${operation}`, {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        if (data.state === 'failed') setRecord(data);
        else if (!operation) setRecord(null);
        setMessage(feedback[data.code] || '잠시 후 가상 데이터로 다시 시도해 주세요.');
        return;
      }
      setRecord(data);
      setMessage(data.state === 'deleted' ? '입력과 결과를 삭제했어요.'
        : data.state === 'delivered' ? '이 세션에서 결과를 확인했어요.'
          : data.state === 'generating' ? '결과를 만드는 중이에요.' : '결과를 열 수 없어요.');
    } catch {
      setMessage('잠시 후 가상 데이터로 다시 시도해 주세요.');
    } finally {
      setPending(false);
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
    if (input && !pending) void changeRecord('', input);
  }

  return (
    <section className={styles.terms} aria-labelledby="beauty-input-heading">
      <h2 id="beauty-input-heading">가상 데이터로 입력 확인</h2>
      <p>개발용 프로필로 입력, 결과 저장, 재열람과 삭제를 확인할 수 있어요.</p>
      <form className={styles.inputPreview} method="post" action={API} onSubmit={submit}>
        <label>
          개발용 프로필
          <select name="profileId" defaultValue="mock-beauty-ready">
            <option value="mock-beauty-ready">오행 후보 확인 가능</option>
            <option value="mock-beauty-pending">출생 시간 모름</option>
          </select>
        </label>
        {keys.map(key => (
          <label key={key}>
            {labels[key]}
            <select name={key} defaultValue="unknown">
              {YEONI_BEAUTY_INPUT_OPTIONS[key].map(value => (
                <option key={String(value)} value={String(value)}>{choices[String(value)]}</option>
              ))}
            </select>
          </label>
        ))}
        <button className={styles.previewLink} disabled={pending}>가상 결과 만들기</button>
      </form>
      <p role="status">{pending ? '가상 데이터를 처리하고 있어요.' : message}</p>
      {record?.result && <BeautyResultPreview result={record.result} />}
      {record && record.state !== 'deleted' && (
        <div className={styles.resultActions}>
          <button type="button" className={styles.previewLink} disabled={pending} onClick={() => void changeRecord('/read', { orderId: record.orderId })}>결과 다시 보기</button>
          <button type="button" className={styles.previewLink} disabled={pending} onClick={() => void changeRecord('/delete', { orderId: record.orderId })}>가상 결과 삭제</button>
        </div>
      )}
    </section>
  );
}
