'use client';

// FLOW_V2 STEP 4 결제 직전 로그인 시트. 화면을 떠나지 않고 소셜/이메일 로그인을 고르게 한다.
// 소셜 시작은 로그인 화면과 같은 헬퍼(app/_lib/social-login-start.ts — 앱은 커스텀탭 우선)를 쓴다.
// 🔴 nextPath 에는 복귀 경로와 불투명 토큰(`?lw=`)만 싣는다. 개인정보는 넣지 않는다.
// 신규 가입 약관·출생연도 확인은 기존 /signup 마무리 화면이 그대로 받는다(이 시트는 바꾸지 않는다).
import { useEffect, useMemo, useRef, useState } from 'react';
import { getApiBaseUrl } from '@/app/_lib/api-config';
import { isMobileAppRuntime } from '@/app/_lib/auth-client';
import { startSocialLogin, type SocialProvider } from '@/app/_lib/social-login-start';
import styles from './LoginSheet.module.css';

const COPY = {
  title: (product: string) => `${product} 이어서 볼게요`,
  sub: '결과를 보관함에 저장하려면 로그인이 필요해요',
  kakao: '카카오로 계속하기',
  naver: '네이버로 계속하기',
  google: 'Google로 계속하기',
  apple: 'Apple로 계속하기',
  email: '이메일로 계속하기',
  moving: '인증 화면으로 이동 중…',
  close: '닫기',
  keep: '입력한 내용은 이 기기에 30분 동안 보관했다가 로그인 뒤 그대로 이어 드려요',
  agree: '처음이면 가입하면서 아래에 동의하는 것으로 봅니다.',
  terms: '이용약관',
  privacy: '개인정보처리방침',
  network: '잠시 연결이 불안정해요. 입력한 내용은 그대로 유지했어요.',
  unavailable: '인증을 잠시 사용할 수 없어요. 조금 뒤 다시 시도해 주세요.',
} as const;

const SOCIAL: readonly SocialProvider[] = ['kakao', 'naver', 'google'];

export default function LoginSheet({ open, productTitle, nextPath, onClose }: {
  open: boolean; productTitle: string; nextPath: string; onClose: () => void;
}) {
  const apiBase = useMemo(() => getApiBaseUrl(), []);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const [error, setError] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open || isMobileAppRuntime()) return undefined;
    let alive = true;
    fetch(`${apiBase}/api/auth/oauth/providers`, { credentials: 'omit' })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => { if (alive) setAppleAvailable(payload?.providers?.apple === true); })
      .catch(() => { if (alive) setAppleAvailable(false); });
    return () => { alive = false; };
  }, [apiBase, open]);

  // 커스텀탭을 인증 없이 닫으면 브릿지가 이 이벤트를 쏜다(scripts/app-native-bridge.js notifyAuthCancelled).
  useEffect(() => {
    const release = () => setBusy(null);
    window.addEventListener('cd:auth-cancelled', release);
    return () => window.removeEventListener('cd:auth-cancelled', release);
  }, []);

  // 열릴 때 포커스를 시트로 옮기고, 닫힐 때 연 자리로 되돌린다. Tab 은 시트 안에서만 돈다.
  useEffect(() => {
    if (!open) return undefined;
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusables = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') || []);
    window.requestAnimationFrame(() => focusables()[0]?.focus());
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); return; }
      if (event.key !== 'Tab') return;
      const list = focusables();
      if (!list.length) return;
      const first = list[0], last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      else if (!panelRef.current?.contains(document.activeElement)) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      restoreRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const start = (provider: SocialProvider) => {
    if (busy) return;
    setError(''); setBusy(provider);
    startSocialLogin({
      provider, flow: 'login', nextPath, apiBase,
      onRelease: () => setBusy(null),
      onError: (reason, message) => { setError(reason === 'network' ? COPY.network : message || COPY.unavailable); setBusy(null); },
    });
  };
  const emailHref = `/login/?${new URLSearchParams({ next: nextPath, returnTo: nextPath })}`;
  const providers: SocialProvider[] = appleAvailable ? [...SOCIAL, 'apple'] : [...SOCIAL];

  return <div className={styles.backdrop} data-login-sheet onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={panelRef} className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="login-sheet-title" aria-describedby="login-sheet-sub">
      <div className={styles.head}>
        <h2 id="login-sheet-title" className={styles.title}>{COPY.title(productTitle)}</h2>
        <button type="button" className={styles.close} aria-label={COPY.close} onClick={onClose}>×</button>
      </div>
      <p id="login-sheet-sub" className={styles.sub}>{COPY.sub}</p>
      <div className={styles.buttons}>
        {providers.map((provider) => <button key={provider} type="button" className={styles.provider} data-provider={provider}
          disabled={Boolean(busy)} onClick={() => start(provider)}>{busy === provider ? COPY.moving : COPY[provider]}</button>)}
        <a className={styles.email} href={emailHref} data-provider="email">{COPY.email}</a>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <p className={styles.note}>{COPY.keep}</p>
      <p className={styles.note}>{COPY.agree} <a href="/terms/" target="_blank" rel="noopener">{COPY.terms}</a> · <a href="/privacy/" target="_blank" rel="noopener">{COPY.privacy}</a></p>
    </div>
  </div>;
}
