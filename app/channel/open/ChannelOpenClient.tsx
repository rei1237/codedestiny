"use client";
// 카카오톡 채널 챗봇 버튼의 도착 화면. 주소의 코드는 어느 안내로 갈지만 뜻하고 한 번만 쓸 수 있다.
// 누구인지는 여기서 정하지 않는다. 개인 내용은 이동한 화면에서 로그인한 뒤에만 보인다.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getApiUrl } from '@/app/_lib/api-config';
import { ONE_QUESTION_HREF } from '@/lib/marketing/one-question-entry.mjs';
import styles from '../page.module.css';

export default function ChannelOpenClient() {
  const code = useSearchParams()?.get('c') || '';
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!/^[0-9a-f]{32}$/.test(code)) { setFailed(true); return; }
    let cancelled = false;
    fetch(getApiUrl('/api/kakao-delivery/handoff'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }), cache: 'no-store' }).then(async response => {
      const data = await response.json().catch(() => ({}));
      if (cancelled) return;
      if (response.ok && typeof data.href === 'string' && data.href.startsWith('/') && !data.href.startsWith('//')) window.location.replace(data.href);
      else setFailed(true);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [code]);
  return <main className={styles.page}>
    <h1>채널에서 이어 가기</h1>
    {failed ? <><p role="alert">이 버튼은 이미 썼거나 시간이 지났어요. 아래에서 바로 이동할 수 있어요.</p>
      <a className={styles.primary} href="/records/">내 상담 이어보기</a>
      <p><a href={ONE_QUESTION_HREF}>연이의 한 질문 상담</a></p><p><a href="/contact/">문의 남기기</a></p></>
      : <p role="status">안내 화면으로 이동하고 있어요…</p>}
  </main>;
}
