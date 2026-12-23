"use client";
// 카카오톡 '나에게 보내기' 링크의 도착 화면. 주소에는 뜻 없는 참조만 있고, 로그인한 계정이
// 보낸 계정과 같은지·결과를 여전히 볼 수 있는지는 서버가 열 때마다 다시 확인한다.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { authFetch } from '@/app/_lib/auth-client';
import { getAuthState, refreshAuth, useAuthStore } from '@/app/_lib/auth-store';
import RecordFrame, { recordButton } from '../RecordFrame';

const NOTICE: Record<string, [string, string]> = {
  WRONG_ACCOUNT: ['다른 계정으로 받은 링크예요', '이 링크를 카카오톡으로 받은 계정으로 로그인하면 열 수 있어요.'],
  LINK_EXPIRED: ['링크 사용 기간이 지났어요', '결과는 보관함에 그대로 있어요. 보관함에서 다시 열어 보세요.'],
  RESULT_REVOKED: ['지금은 열 수 없는 결과예요', '취소·환불된 결과는 다시 열리지 않아요. 결제 내역에서 상태를 확인해 주세요.'],
  LINK_UNAVAILABLE: ['링크를 확인할 수 없어요', '보관함에서 저장해 둔 결과를 찾아 주세요.'],
  ERROR: ['잠시 연결이 고르지 않아요', '조금 뒤 다시 시도하거나 보관함에서 열어 주세요.'],
};
export default function OpenSavedResultClient() {
  const token = useSearchParams()?.get('t') || '', auth = useAuthStore();
  const [code, setCode] = useState(''), [retry, setRetry] = useState(0);
  const valid = /^[a-f0-9]{96}$/.test(token);
  useEffect(() => { if (!getAuthState().authReady) void refreshAuth({ silent: true }).catch(() => {}); }, []);
  useEffect(() => {
    if (!valid) { setCode('LINK_UNAVAILABLE'); return; }
    if (!auth.authReady || !auth.isAuthenticated) return;
    let cancelled = false; setCode('');
    authFetch(`/api/kakao-delivery/resolve?t=${token}`, { cache: 'no-store' }).then(async response => {
      const data = await response.json().catch(() => ({}));
      if (cancelled) return;
      if (response.ok && typeof data.href === 'string' && data.href.startsWith('/') && !data.href.startsWith('//')) window.location.replace(data.href);
      else setCode(NOTICE[data.code] ? data.code : 'ERROR');
    }).catch(() => { if (!cancelled) setCode('ERROR'); });
    return () => { cancelled = true; };
  }, [auth.authReady, auth.isAuthenticated, token, valid, retry]);
  const notice = NOTICE[code];
  return <RecordFrame title="저장해 둔 결과" view="result">
    {valid && auth.authReady && !auth.isAuthenticated ? <section className="space-y-3"><h2 className="text-xl font-semibold">로그인하면 바로 열어 드려요</h2><p>결과를 받은 계정으로 로그인해 주세요. 본인 확인 뒤 전체 내용이 열려요.</p><a className={recordButton} href={`/login/?next=${encodeURIComponent(`/records/open/?t=${token}`)}`}>로그인하기</a></section>
      : notice ? <section role="alert" className="space-y-3"><h2 className="text-xl font-semibold">{notice[0]}</h2><p>{notice[1]}</p><div className="flex flex-wrap gap-2"><a className={recordButton} href="/records/">보관함으로 가기</a>{code === 'ERROR' && <button type="button" className={recordButton} onClick={() => setRetry(old => old + 1)}>다시 시도하기</button>}</div></section>
      : <p role="status">본인 확인 중이에요…</p>}
  </RecordFrame>;
}
