"use client";
import { useEffect, useRef, useState } from 'react';
import { authFetch } from '../_lib/auth-client';
import { getApiBaseUrl } from '../_lib/api-config';

type Turn = { id: string; question: string; answer: string };
type Conversation = { limit: number; exchanges: Turn[]; pending: { id: string; question: string; state: string } | null };

export function FusionFollowup({ id }: { id: string }) {
  const [data, setData] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const requestId = useRef('');
  const revision = useRef(0);
  const apiBase = getApiBaseUrl();
  const url = apiBase + '/api/fusion-fortune/follow-up?id=' + encodeURIComponent(id);
  const waiting = !!data?.pending && data.pending.state !== 'retryable';

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      const version = revision.current;
      try {
        const response = await authFetch(url,{credentials:'include',cache:'no-store',signal:controller.signal},{retryOn401:true,apiBase});
        if (controller.signal.aborted || version !== revision.current) return;
        if ([401,403,404].includes(response.status)) { setData(null); setError(''); return; }
        if (!response.ok) throw Error();
        const next: Conversation = await response.json();
        if (controller.signal.aborted || version !== revision.current) return;
        setData(next); setError('');
        if (next.pending && next.pending.state !== 'retryable') timer = setTimeout(load, 6000);
      } catch {
        if (!controller.signal.aborted && version === revision.current) setError('상담 기록을 불러오지 못했어요. 다시 확인해 주세요.');
      }
    }
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  },[apiBase,url,reload,waiting]);

  async function submit() {
    if (busy || !data || waiting) return;
    const question = data.pending?.question || draft.trim();
    if (question.length < 2) return;
    const questionId = data.pending?.id || requestId.current || crypto.randomUUID();
    requestId.current = questionId;
    revision.current++;
    setBusy(true); setError('');
    try {
      const response = await authFetch(url,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({question,questionId})},{retryOn401:true,apiBase});
      const next = await response.json();
      if (Array.isArray(next.exchanges)) setData(next);
      if (!response.ok) throw Error();
      setDraft(''); requestId.current=''; setReload(n=>n+1);
    } catch { setError('접수 상태를 다시 확인해 주세요. 저장된 답변만 횟수에 포함돼요.'); }
    finally { setBusy(false); }
  }
  if (!data && !error) return null;
  const remaining = data ? data.limit - data.exchanges.length : 0;
  return <section className="my-5 rounded-2xl border border-current/20 p-5" aria-label="초융합 추가 상담">
    <h2 className="font-display text-lg">상담서에 이어 묻기</h2>
    {data && <p className="mt-1 text-sm">추가 질문 {remaining}회 남음 · 총 {data.limit}회</p>}
    {data?.exchanges.map(turn=><article key={turn.id} className="mt-5">
      <h3 className="font-semibold">{turn.question}</h3><p className="mt-2 whitespace-pre-line leading-8">{turn.answer}</p>
    </article>)}
    {data && remaining>0 && <form className="mt-4 grid gap-3" onSubmit={e=>{e.preventDefault();void submit();}}>
      <label className="grid gap-2">더 자세히 알고 싶은 점
        <textarea rows={3} maxLength={1200} value={data.pending?.question ?? draft} disabled={!!data.pending || busy}
          onChange={e=>{setDraft(e.target.value);requestId.current='';}} className="w-full rounded-xl border border-current/25 bg-transparent p-3"/>
      </label>
      {waiting ? <p role="status">답변을 준비하고 있어요. 보관함에서도 이어 볼 수 있어요.</p> :
        <button type="submit" disabled={busy || !(data.pending || draft.trim().length>=2)} className="min-h-11 justify-self-start rounded-full border border-current/40 px-5 disabled:opacity-50">
          {busy?'접수 중':data.pending?'같은 질문 다시 시도하기':'추가 질문 보내기'}
        </button>}
    </form>}
    {error && <p role="alert" className="mt-3">{error} <button type="button" className="min-h-11 underline" onClick={()=>setReload(n=>n+1)}>상태 확인</button></p>}
  </section>;
}
