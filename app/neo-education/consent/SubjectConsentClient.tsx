'use client';
import { useEffect, useState } from 'react';
import { NEO_EDUCATION_CONSENT_NOTICE } from '@/lib/neo-education/consent.mjs';
import styles from '../neo.module.css';

type View = { state: 'loading' | 'ready' | 'invalid' | 'verified' | 'declined' | 'error' };
async function post(body: object) {
  const response = await fetch('/api/neo-education/intake/subject-consent', { method: 'POST', cache: 'no-store', credentials: 'omit',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
}

/** The one-time link carries its token in the URL fragment, so it never reaches server logs or referrers. */
export default function SubjectConsentClient() {
  const [token, setToken] = useState(''), [view, setView] = useState<View>({ state: 'loading' }), [busy, setBusy] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get('t') || '';
    window.history.replaceState(null, '', window.location.pathname);
    if (!/^[a-f0-9]{64}$/.test(value)) { setView({ state: 'invalid' }); return; }
    setToken(value);
    post({ token: value }).then(result => setView({ state: result.ok ? 'ready' : 'invalid' })).catch(() => setView({ state: 'error' }));
  }, []);
  async function decide(decision: 'agree' | 'decline') {
    setBusy(true);
    try {
      const result = await post({ token, decision });
      setView({ state: result.ok ? (decision === 'agree' ? 'verified' : 'declined') : 'invalid' });
    } catch { setView({ state: 'error' }); }
    finally { setBusy(false); }
  }
  if (view.state === 'loading') return <p role="status">링크를 확인하고 있어요.</p>;
  if (view.state === 'invalid') return <p role="status">이 링크는 이미 사용했거나 기간(72시간)이 지났어요. 보호자에게 동의 메일을 다시 보내 달라고 해 주세요.</p>;
  if (view.state === 'error') return <p role="status">확인하지 못했어요. 잠시 후 메일의 링크를 다시 눌러 주세요.</p>;
  if (view.state === 'verified') return <p role="status">동의해 주셨어요. 이제 보호자가 진로 리포트를 신청할 수 있어요. 동의는 언제든 고객센터로 철회할 수 있어요.</p>;
  if (view.state === 'declined') return <p role="status">동의하지 않음으로 기록했어요. 리포트는 만들어지지 않아요.</p>;
  return <>
    <p>보호자가 <strong>네오의 별빛 진로 지도</strong>를 신청하려고 해요. 사주로 공부 방식과 진로의 여러 가능성을 살펴보는 리포트예요. 만 14세 이상이면 내 정보는 내가 직접 동의해야 해요.</p>
    <dl className={styles.small}>{NEO_EDUCATION_CONSENT_NOTICE.items.map(item => <div key={item.label}><dt><strong>{item.label}</strong></dt><dd>{item.text}</dd></div>)}</dl>
    <p className={styles.small}>동의하지 않아도 불이익은 없어요. 성적·합격을 판정하는 검사가 아니에요.</p>
    <div className={styles.actions}><button className={styles.primary} disabled={busy} onClick={() => void decide('agree')}>동의해요</button><button className={styles.secondary} disabled={busy} onClick={() => void decide('decline')}>동의하지 않아요</button></div>
  </>;
}
