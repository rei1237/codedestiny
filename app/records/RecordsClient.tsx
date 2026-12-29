"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowUpRight, BookOpen, MessageCircleHeart } from 'lucide-react';
import { authFetch } from '@/app/_lib/auth-client';
import { getAuthState, refreshAuth, useAuthStore } from '@/app/_lib/auth-store';
import { useLocale } from '@/lib/i18n/useT';
import { recordsCopy } from '@/lib/records/copy';
import RecordFrame, { recordButton } from './RecordFrame';
import { recordService } from '@/lib/records/service-registry';
import styles from './records.module.css';
import { isCompleteRecord } from '@/lib/records/saved-record-next.mjs';
import DeliveryProgress from './DeliveryProgress';
import RecordsBenefits from './RecordsBenefits';
import KakaoSendToMe, { KakaoCompletionNotice, useKakaoMemo } from '../components/KakaoSendToMe';
import { reviewWriteHref } from '@/app/components/review/review-ui';
import AccountStateCard, { accountLoginHref } from '@/app/components/account/AccountStateCard';

export type SavedRecord = { id: string; source: string; key: string; serviceId: string; serviceName: string; title: string; question: string; createdAt: string | null; status: string; character: string; group: string; href: string; startHref: string; nativeHref: string; recoveryHref?: string; reviewProductId?: string };
type Page = { ok: boolean; items: SavedRecord[]; failures: { source: string; name: string }[]; nextCursor?: string | null; retryCursor?: string };
export default function RecordsClient({ showWebReception = true, refreshKey = 0, paymentSurface = 'web' }: { showWebReception?: boolean; refreshKey?: number; paymentSurface?: 'web' | 'toss' } = {}) {
  const auth = useAuthStore(), locale = useLocale(), c = recordsCopy(locale);
  const userKey = String(auth.user?.id || auth.user?.userId || auth.user?._id || auth.user?.uid || '').trim();
  const [stage, setStage] = useState('all');
  const kakao = useKakaoMemo(paymentSurface === 'web' && locale === 'ko' && auth.authReady);
  const [search, setSearch] = useState(''), [group, setGroup] = useState('all');
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Seoul' }), [locale]);
  const [draft, setDraft] = useState('');
  const composing = useRef(false);
  const [items, setItems] = useState<SavedRecord[]>([]), [failures, setFailures] = useState<Page['failures']>([]);
  const [cursor, setCursor] = useState<string | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState<'denied' | 'unavailable' | ''>(''), [retry, setRetry] = useState(0);
  const [readyUser, setReadyUser] = useState('');
  // ?source=yeongnyangi 로 들어오면 영냥이 상담만 모아 본다(옛 /yeongnyangi/library/ 가 이리로 온다). 허용한 값 말고는 무시한다.
  const [sourceFilter, setSourceFilter] = useState<'' | 'yeongnyangi'>(''), [allHref, setAllHref] = useState('/records/');
  const epoch = useRef(0), restore = useRef({ y: 0, pages: 1 }), pages = useRef(0);
  const pendingScroll = useRef(0);
  const key = `records:preferences:${userKey}`;
  useEffect(() => { if (!getAuthState().authReady) void refreshAuth({ silent: true }).catch(() => {}); }, []);
  useEffect(() => {
    epoch.current++; setItems([]); setFailures([]); setCursor(null); setError('');
    let saved: { search?: string; group?: string; stage?: string; y?: number; pages?: number } = {};
    try { saved = JSON.parse(sessionStorage.getItem(key) || '{}'); } catch { /* Preferences are optional. */ }
    composing.current = false;
    setStage(locale === 'ko' && paymentSurface === 'web' && ['active','done','check'].includes(saved.stage || '') ? saved.stage! : 'all');
    setDraft(saved.search || '');
    const params = new URLSearchParams(window.location.search), only = params.get('source') === 'yeongnyangi' ? 'yeongnyangi' : '';
    params.delete('source'); params.delete('kakaoSend'); setAllHref(`/records/${params.toString() ? `?${params}` : ''}`); setSourceFilter(only);
    setSearch(saved.search || ''); setGroup(!only && ['all','report','chat','chart'].includes(saved.group || '') ? saved.group! : 'all');
    restore.current = { y: Math.max(0, Number(saved.y) || 0), pages: Math.max(1, Number(saved.pages) || 1) };
    pages.current = 0; setReadyUser(userKey);
  }, [userKey, key, locale, paymentSurface]);
  useEffect(() => {
    if (!userKey || userKey !== readyUser) return;
    let timer = 0;
    const save = () => { try { sessionStorage.setItem(key, JSON.stringify({ search, group, stage, y: window.scrollY, pages: pages.current })); } catch { /* No result content is cached. */ } };
    const scheduleSave = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 180);
    };
    window.addEventListener('pagehide', save);
    window.addEventListener('scroll', scheduleSave, { passive: true });
    return () => {
      window.clearTimeout(timer);
      save();
      window.removeEventListener('pagehide', save);
      window.removeEventListener('scroll', scheduleSave);
    };
  }, [search, group, stage, key, userKey, readyUser]);
  function changeSearch(value: string) {
    setDraft(value);
    if (composing.current || search === value) return;
    restore.current = { y: 0, pages: 1 };
    pendingScroll.current = 0;
    setSearch(value);
  }
  async function requestPage(next: string | null, signal?: AbortSignal): Promise<Page> {
    const query = new URLSearchParams({ q: search.trim(), group }); if (sourceFilter) query.set('source', sourceFilter); if (next) query.set('cursor', next);
    const response = await authFetch(`/api/records?${query}`, { cache: 'no-store', signal });
    const data = await response.json().catch(() => null) as (Page & { code?: string; error?: { code?: string } }) | null;
    if (!response.ok || !data?.ok) throw Object.assign(new Error('RECORD_QUERY_FAILED'), { status: response.status, code: data?.code || data?.error?.code });
    return data;
  }
  useEffect(() => {
    if (!auth.authReady || !auth.isAuthenticated || readyUser !== userKey || (paymentSurface === 'toss' && !userKey)) { if (auth.authReady && !auth.isAuthenticated) setLoading(false); return; }
    const controller = new AbortController(), current = ++epoch.current;
    // authFetch skips its own time limit when a signal is passed, so a stalled request is cut here.
    // `disposed` tells an unmount (stay silent) apart from that limit (show the retry state).
    let disposed = false, limit = 0;
    const timeout = window.setTimeout(() => {
      limit = window.setTimeout(() => controller.abort(), 25_000);
      setLoading(true); setError(''); setItems([]); setFailures([]); pages.current = 0;
      void (async () => {
        let next: string | null = null, collected: SavedRecord[] = [], missing: Page['failures'] = [];
        try {
          do {
            const data = await requestPage(next, controller.signal);
            if (disposed || epoch.current !== current) return;
            collected = mergeRecords(collected, data.items); missing = data.failures || []; next = data.nextCursor || null; pages.current++;
            // 복귀 중에도 먼저 읽어 온 기록부터 열 수 있게 한다.
            setItems(collected);
          } while (next && !missing.length && pages.current < restore.current.pages);
          setFailures(missing); setCursor(next);
          const y = restore.current.y; restore.current = { y: 0, pages: 1 };
          pendingScroll.current = y;
        } catch (cause) {
          if (!disposed && epoch.current === current) {
            setItems([]);
            setError(paymentSurface === 'toss' && isAccessDenied(cause) ? 'denied' : 'unavailable');
            setCursor(null);
          }
        }
        finally { window.clearTimeout(limit); if (epoch.current === current) setLoading(false); }
      })();
    }, search.trim() && !restore.current.y ? 250 : 0);
    return () => { disposed = true; window.clearTimeout(timeout); window.clearTimeout(limit); controller.abort(); };
    // requestPage intentionally captures the current search and filter for this epoch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.authReady, auth.isAuthenticated, readyUser, userKey, search, group, sourceFilter, retry, refreshKey, paymentSurface]);
  useEffect(() => {
    if (loading || !items.length || !pendingScroll.current) return;
    const y = pendingScroll.current; pendingScroll.current = 0;
    const frame = requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior }));
    return () => cancelAnimationFrame(frame);
  }, [loading, items]);
  async function loadMore() {
    if (loading || !cursor) return;
    const current = epoch.current; setLoading(true); setError('');
    try { const data = await requestPage(cursor); if (current !== epoch.current) return; setItems(old => mergeRecords(old, data.items)); setFailures(data.failures || []); setCursor(data.nextCursor || null); pages.current++; }
    catch (cause) { if (current === epoch.current) { const denied = paymentSurface === 'toss' && isAccessDenied(cause); if (paymentSurface === 'toss') { setItems([]); setFailures([]); setCursor(null); } setError(denied ? 'denied' : 'unavailable'); } }
    finally { if (current === epoch.current) setLoading(false); }
  }
  const statusLabel = (status: string) => (c as Record<string, string>)[status] || c.saved;
  // 검색·필터 없이 0건이면 도구(검색·칩·정렬)를 숨기고 제목 아래 카드 한 장만 남긴다.
  // The records endpoint paginates by type. Never infer a free purchase from the chart type.
  const stageFilter = locale === 'ko' && paymentSurface === 'web' ? stage : 'all';
  const displayed = items.filter(item => {
    if (stageFilter === 'all') return true;
    if (isCompleteRecord(item)) return stageFilter === 'done';
    return ['generating','partial'].includes(item.status) ? stageFilter === 'active' : stageFilter === 'check';
  });
  const bareEmpty = !loading && !error && !failures.length && !items.length && !cursor && !search && group === 'all';
  // 첫 조회가 실패해 보여 줄 기록이 하나도 없으면 검색·필터도 쓸 데가 없다 — 오류 카드 한 장만 남긴다.
  const bareError = Boolean(error) && !items.length && !failures.length && !search && group === 'all';
  return <RecordFrame title={c.title} lead={c.lead} paymentSurface={paymentSurface}>
    {kakao.outcome && <p role="status" className={styles.kakaoOutcome}>{kakao.outcome}</p>}
    {sourceFilter === 'yeongnyangi' && <section className={styles.sourceBanner} aria-label={c.onlyYeongnyangi}>
      <p>{c.onlyYeongnyangi} <a href={allHref}>{c.showAll}</a></p>
      {/* 주문번호 찾기는 따로 된 주소가 없다 — 영냥이 고객센터(FAQ)에서 멈춘 결제 상담 찾기·주문번호 열기를 함께 안내한다. */}
      <p><a href="/yeongnyangi/faq/#yn-support-title">{c.supportDesk} · {c.orderLookup}</a></p>
    </section>}
    {auth.status === 'error' || auth.status === 'temporarilyOffline' ? <AccountStateCard state="error" tone="garden" message={c.errorState} action={{ label: c.retry, onClick: () => void refreshAuth({ silent: true }).catch(() => {}) }} /> : auth.authReady && !auth.isAuthenticated ? <AccountStateCard state="logged-out" tone="garden" message={c.loginLead} action={{ label: c.login, href: accountLoginHref(sourceFilter ? '/records/?source=yeongnyangi' : '/records/') }} /> : paymentSurface === 'toss' && auth.authReady && auth.isAuthenticated && !userKey ? <section role="alert"><p>로그인 계정을 확인하지 못했어요. 다시 시도해 주세요.</p><button className={recordButton} onClick={() => void refreshAuth({ silent: true }).catch(() => {})}>{c.retry}</button></section> : !auth.authReady || readyUser !== userKey ? <p role="status" suppressHydrationWarning data-cd-copy="records.loading">{c.loading}</p> : <>
      {error ? <AccountStateCard state="error" tone="garden" message={error === 'denied' ? '구매 내역에 접근할 권한을 확인할 수 없어요. 구매한 계정과 주문 내역을 확인해 주세요.' : c.errorState} action={{ label: c.retry, onClick: () => cursor ? void loadMore() : setRetry(old => old + 1), disabled: loading }} /> : bareEmpty ? <AccountStateCard state="empty" tone="garden" emptyCopyKey="records.emptyState" message={c.emptyState} action={{ label: c.hub, href: paymentSurface === 'toss' ? '/' : '/ggulggul/services/?view=consult' }} /> : null}
      {showWebReception && !sourceFilter && locale === 'ko' && <p className={styles.neoRecords}><a href="/neo-consultation/#neo-records">네오 작전 결정서 접수 내역 확인하기</a> · 답변은 받으신 이메일에서 확인해 주세요.</p>}
      {paymentSurface === 'web' && userKey && <RecordsBenefits userKey={userKey} locale={locale} />}
      {paymentSurface === 'web' && locale === 'ko' && userKey && <DeliveryProgress userId={userKey} quietError={Boolean(error)} />}
      {!bareEmpty && !bareError && <div className={styles.tools}>
        <label className={styles.search}><Search size={20} aria-hidden /><span className="sr-only">{c.search}</span><input type="search" value={draft}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={event => { composing.current = false; changeSearch(event.currentTarget.value); }}
          onChange={event => changeSearch(event.currentTarget.value)} placeholder={c.search} className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none" /></label>
        {!sourceFilter && <div className={styles.filters} aria-label={c.title}>{(['all','report','chat','chart'] as const).map(value => <button key={value} type="button" className={recordButton} aria-pressed={group === value} onClick={() => { restore.current = { y: 0, pages: 1 }; setGroup(value); }} suppressHydrationWarning data-cd-copy={`records.${value}`}>{c[value]}</button>)}</div>}
        {locale === 'ko' && paymentSurface === 'web' && <div className={styles.filters} role="group" aria-label="불러온 기록의 진행 상태">
          {Object.entries({all:'모든 상태',active:'분석 중',done:'완료',check:'확인 필요'}).map(([value,label]) =>
            <button key={value} type="button" className={recordButton} aria-pressed={stage===value} onClick={()=>setStage(value)}>{label}</button>)}
        </div>}
        <p className={styles.sortLabel} suppressHydrationWarning data-cd-copy="records.latest">{c.latest}</p>
      </div>}
      {!!failures.length && !error && <section role="status" className="mb-5 rounded-[var(--cd-r-card)] border border-[var(--cd-border)] p-4"><p className="font-semibold">{c.partialError}</p><p className="my-2 text-sm">{failures.map(item => item.name).join(' · ')}</p><button className={recordButton} onClick={() => void loadMore()} disabled={loading}>{c.retry}</button></section>}
      {!loading && items.length > 0 && !displayed.length && <p role="status">불러온 기록 중 이 상태의 상담이 없어요. {cursor ? '이전 기록을 더 불러올 수 있어요.' : '다른 상태를 선택해 보세요.'}</p>}
      <div className={styles.shelf}>{displayed.map(item => {
        const service = recordService(item.source);
        return <article key={item.key} className={styles.record}>
          {service?.image ? <img className={styles.recordArt} src={service.image} alt="" width="76" height="100" loading="lazy" /> : <span className={styles.recordSymbol} aria-hidden="true">{item.group === 'chat' ? <MessageCircleHeart size={26} /> : <BookOpen size={26} />}</span>}
          <div className={styles.recordBody}>
            <div className={styles.recordMeta}>{item.serviceName !== item.title && <strong>{item.serviceName}</strong>}<span className={styles.recordStatus}>{statusLabel(item.status)}</span>{item.character && <span>{item.character === 'neo' ? '네오' : item.character === 'yeongnyangi' ? '영냥이' : '연이'}</span>}</div>
            {/* 제목도 결과로 가는 길이다 — 행이 길어 "다시 보기"가 하단 내비 아래로 밀려도 첫 화면에서 1탭으로 연다. */}
            <h2 className="line-clamp-2"><a className={styles.recordTitleLink} href={item.href}>{item.title}</a></h2>{item.question && <p className={`${styles.recordQuestion} line-clamp-1 sm:line-clamp-2`}>{item.question}</p>}
            <div className={styles.recordFooter}>
              {item.createdAt && <time dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time>}
              <div className={styles.recordActions}>
                {['completed', 'conversation', 'saved'].includes(item.status) && locale === 'ko' && <a className={styles.recordReview} href={reviewWriteHref(item.reviewProductId)} suppressHydrationWarning data-cd-copy="records.review">후기 쓰기</a>}
                {item.status === 'retry_available' && item.recoveryHref && <a className={styles.recordReview} href={item.recoveryHref}>{c.retryAction}<ArrowUpRight size={16} aria-hidden /></a>}
                <a className={styles.recordOpen} href={item.href}>{['completed', 'conversation', 'saved'].includes(item.status) ? c.open : c.result}<ArrowUpRight size={16} aria-hidden /></a>
              </div>
            </div>
            {kakao.state?.memo && item.source !== 'saju-bundle' && isCompleteRecord(item) && <KakaoSendToMe key={userKey} className={styles.kakaoAction} availability={kakao.state} source={item.source} id={item.id} />}
            {kakao.state?.completionNotice && item.source !== 'saju-bundle' && ['generating', 'partial'].includes(item.status) && <KakaoCompletionNotice key={`notice-${userKey}`} className={styles.kakaoAction} availability={kakao.state} source={item.source} id={item.id} />}
          </div>
        </article>;
      })}</div>
      {loading && <div role="status" className="my-5 space-y-3"><p className="text-sm">{c.loading}</p>{!items.length && [1,2,3].map(id => <div key={id} aria-hidden className="h-36 animate-pulse rounded-[var(--cd-r-card)] bg-[var(--cd-surface)]" />)}</div>}
      {!loading && !error && !failures.length && !items.length && cursor && <p role="status" suppressHydrationWarning data-cd-copy="records.more">일치하는 기록을 더 확인할 수 있어요.</p>}
      {!loading && !error && !failures.length && !items.length && !cursor && !bareEmpty && <section className={styles.emptyState}>
        <img data-cd-image="records.art" src="/images/yeoni/garden/yeoni-garden-library-empty-v1-320.webp" width="160" height="160" alt="" />
        <h2 className="text-xl font-semibold" suppressHydrationWarning data-cd-copy="records.emptySearch">{c.emptySearch}</h2>
        <button className={recordButton} onClick={() => { setGroup('all'); changeSearch(''); }}>{c.back}</button>
      </section>}
      {cursor && !loading && !failures.length && !error && <button className={`${recordButton} mt-5 w-full`} onClick={() => void loadMore()} suppressHydrationWarning data-cd-copy="records.loadMore">{c.more}</button>}
    </>}
  </RecordFrame>;
}
function isAccessDenied(cause: unknown) { return !!cause && typeof cause === 'object' && (('status' in cause && cause.status === 403) || ('code' in cause && cause.code === 'ACCESS_DENIED')); }
export function mergeRecords(previous: SavedRecord[], next: SavedRecord[]) {
  return [...new Map([...previous, ...next].map(item => [item.key, item])).values()].sort((a,b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0) || b.key.localeCompare(a.key));
}
