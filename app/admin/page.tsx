"use client";

// /admin — 별빛 운영본부 홈. 롤백(classic) 상태면 예전처럼 /admin/content 로 보낸다.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, FileSearch, Wrench, PencilLine } from "lucide-react";
import { ScreenEditorButton, isScreenAction } from "./_components/ScreenEditor";
import AdminErrorState from "./_components/AdminErrorState";
import { adminFetch } from "./_lib/admin-api";
import { LevelUpBurst, LoadingBlock } from "./_hq/components";
import { readQuery, useHqResource, writeQuery } from "./_hq/useHqResource";
import { useAdminUiMode } from "./_hq/ui-mode";
import HomeView, { HOME_RANGES } from "./_hq/views/HomeView";
import type { HqSummary } from "./_hq/types";

const RANGE_IDS = new Set<string>(HOME_RANGES.map((item) => item.id));

export default function AdminHqHomePage() {
  const { mode } = useAdminUiMode();
  return <>
    {mode === "hq" && <nav aria-label="운영 바로가기" className="mb-5">
      <h1 className="mb-3 text-xl font-semibold">운영 대시보드</h1>
      <div className="grid gap-3 md:grid-cols-3">
        {[
          {href:"/admin/result-review/",label:"구매 결과 확인",hint:"주문번호로 상담과 열람 상태 찾기",Icon:FileSearch},
          {href:"/admin/result-review/recovery/",label:"문제가 있는 구매",hint:"생성 실패와 결과 누락 확인하기",Icon:Wrench},
          {href:"#screen-edit",label:"화면 편집",hint:"화면에서 문구와 이미지 바꾸기",Icon:PencilLine},
          {href:"#screen-catalog",label:"전체 문구",hint:"서비스별 안내와 결과 해설 찾기",Icon:FileSearch},
        ].map(({href,label,hint,Icon})=>{
          const Action = isScreenAction(href) ? ScreenEditorButton : "a";
          return <Action key={href} href={href} className="cd-adm-card group flex min-h-16 items-center gap-3 rounded-xl p-4 hover:border-[var(--cd-adm-accent)] focus-visible:outline">
            <Icon aria-hidden size={20} className="shrink-0 text-[var(--cd-adm-accent-ink)]"/>
            <span className="min-w-0 grow">
              <strong className="block font-semibold group-hover:underline">{label}</strong>
              <span className="block text-sm text-[var(--cd-adm-ink-quiet)]">{hint}</span>
            </span>
            <ArrowUpRight size={16} aria-hidden className="shrink-0"/>
          </Action>;})}
      </div>
    </nav>}
    <HqSummaryView/>
  </>;
}

function HqSummaryView() {
  const router = useRouter();
  const { mode } = useAdminUiMode();
  const [range, setRange] = useState<string | null>(null);
  const [burstDismissed, setBurstDismissed] = useState(false);

  useEffect(() => {
    const requested = readQuery().get("range") || "";
    setRange(RANGE_IDS.has(requested) ? requested : "7d");
  }, []);

  useEffect(() => {
    if (mode === "classic") router.replace("/admin/content/");
  }, [mode, router]);

  const summary = useHqResource<HqSummary>(
    mode === "hq" && range ? `/api/admin/hq/summary?range=${range}` : null,
    "운영본부 요약을 불러오지 못했습니다.",
  );

  const onRangeChange = useCallback((next: string) => {
    setRange(next);
    writeQuery({ range: next === "7d" ? null : next });
  }, []);

  const onTrendSelect = useCallback((date: string, metric: string) => {
    router.push(metric === "questsDone" ? `/admin/quests/?from=${date}&to=${date}` : `/admin/growth/?date=${date}`);
  }, [router]);

  // 레벨업 연출은 서버 ackLevel 기준으로 한 번만. 닫으면 서버에 확인을 남긴다(실패해도 이번 화면에서는 다시 띄우지 않는다).
  const pending = summary.data?.xp.pendingLevelUp || null;
  const closeBurst = useCallback(() => {
    setBurstDismissed(true);
    adminFetch("/api/admin/hq/xp/ack", { method: "POST", body: {} }).catch(() => {});
  }, []);

  if (mode === "classic") return <LoadingBlock lines={1} label="예전 관리자 화면으로 이동하는 중" />;

  if (summary.error && !summary.data) {
    return <AdminErrorState view={summary.error} onRetry={summary.reload} retrying={summary.loading} />;
  }

  if (!summary.data) {
    return (
      <div className="cd-hq-page space-y-4">
        <div className="cd-hq-hero p-6"><LoadingBlock lines={3} label="운영본부를 여는 중" /></div>
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="cd-adm-card rounded-[var(--cd-adm-radius-lg)] p-4 lg:col-span-8"><LoadingBlock lines={5} /></div>
          <div className="cd-adm-card rounded-[var(--cd-adm-radius-lg)] p-4 lg:col-span-4"><LoadingBlock lines={4} /></div>
        </div>
      </div>
    );
  }

  return (
    <>
      {summary.error ? <div className="mb-3"><AdminErrorState view={summary.error} onRetry={summary.reload} retrying={summary.loading} compact /></div> : null}
      <HomeView
        data={summary.data}
        range={range || "7d"}
        onRangeChange={onRangeChange}
        onRefresh={summary.reload}
        refreshing={summary.loading}
        onTrendSelect={onTrendSelect}
      />
      {pending && !burstDismissed ? (
        <LevelUpBurst from={pending.from} to={pending.to} title={summary.data.xp.title} onClose={closeBurst} />
      ) : null}
    </>
  );
}
