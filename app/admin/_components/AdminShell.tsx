"use client";

// 관리자 공용 셸 — 좌측 네비 + 인증 게이트.
//
// 예전에는 공용 네비가 없어 화면마다 <Link> 를 하드코딩했다. 그 결과 /admin/orders 는 나가는
// 링크가 하나도 없는 막다른 길이었고, /admin/cache-status 는 어디서도 도달할 수 없었으며,
// 프롬프트 랩과 CMS 는 라벨 없는 아이콘 버튼 하나로만 갈 수 있었다.
//
// 메뉴는 이 파일의 ADMIN_NAV 하나가 정본이다. 화면을 추가하면 여기 한 줄만 넣는다.
// 2026-10 별빛 운영본부: 항목에 group 을 붙여 묶어 보여 줄 뿐, 기존 주소는 하나도 바뀌지 않는다.
// 롤백(ui-mode.tsx)이 켜지면 hqOnly 항목을 빼고 예전 순서의 평면 메뉴로 돌아간다.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Compass,
  FileText,
  Gem,
  Home,
  LayoutGrid,
  LayoutList,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PencilLine,
  ClipboardCheck,
  RotateCcw,
  Radar,
  Receipt,
  ScrollText,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";

import { normalizeAppPathname } from "@/app/app/_lib/app-route";
import { useReadingIdentityReset } from "@/app/_lib/use-reading-identity-reset";
import { AdminRequestError, AdminSessionContext, operatorRequest, statusOf, useAdminSession, type Session } from "./AdminSession";
import { redirectToAdminLogin } from "../_lib/admin-api";
import { AdminUiModeProvider, useAdminUiMode } from "../_hq/ui-mode";
import { adminButton } from "./ui";
import { ScreenEditorButton, isScreenAction, canSeeContentMenu } from "./ScreenEditor";
import AdminTaskReminder from "./AdminTaskReminder";

export type AdminNavGroup = "operations" | "hq" | "vault" | "library" | "parlor" | "workshop" | "control";

export interface AdminNavItem {
  href: string;
  /** 실제 기능명. 게임식 이름이 있어도 항상 이 이름이 함께 보인다. */
  label: string;
  Icon: typeof FileText;
  hint: string;
  group: AdminNavGroup;
  /** 게임식 이름(별빛 운영본부 전용 화면만). */
  game?: string;
  /** 롤백(classic) 모드에서는 숨기는 새 화면. */
  hqOnly?: boolean;
  /** 사이드바에는 그리지 않는다(모바일 하단 탭·제목 조회 전용). */
  navHidden?: boolean;
}

/** 그룹 머리말 — 게임식 이름 · 실제 기능 묶음. 순서가 곧 사이드바의 그룹 순서다. */
export const ADMIN_NAV_GROUPS: { id: AdminNavGroup; game: string; label: string; keeper: string }[] = [
  { id: "operations", game: "달빛", label: "운영 메뉴", keeper: "연이" },
  { id: "hq", game: "별빛 운영본부", label: "운영 현황", keeper: "영냥이" },
  { id: "vault", game: "별빛 금고", label: "주문과 결제", keeper: "네오" },
  { id: "library", game: "연이의 서재", label: "콘텐츠 관리", keeper: "연이" },
  { id: "parlor", game: "연이의 응접실", label: "고객 경험", keeper: "연이" },
  { id: "workshop", game: "성장 공방", label: "마케팅 운영", keeper: "영냥이" },
  { id: "control", game: "네오의 관제실", label: "안정성", keeper: "네오" },
];

/** 좌측 네비의 단일 정본. 기존 11개 항목은 예전 순서 그대로 두어 롤백 시 그 순서가 돌아온다. */
export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "운영 대시보드", Icon: Compass, hint: "오늘의 할 일과 운영 지표", group: "operations", hqOnly: true },
  { href: "#screen-edit", label: "실시간 화면 편집", Icon: LayoutGrid, hint: "홈페이지에서 직접 수정", group: "operations" },
  { href: "#screen-catalog", label: "전체 문구", Icon: LayoutList, hint: "서비스별 문구와 결과 해설 검색", group: "operations" },
  { href: "/admin/cms", label: "콘텐츠 관리", Icon: LayoutList, hint: "기존 콘텐츠와 발행 설정 관리", group: "operations" },
  { href: "/admin/orders", label: "구매 및 결제 관리", Icon: Receipt, hint: "주문 조회와 환불", group: "operations" },
  { href: "/admin/result-review", label: "상담 결과 검수함", Icon: FileText, hint: "구매별 상담 제공 상태와 실제 결과", group: "operations" },
  { href: "/admin/result-review/recovery", label: "생성 실패 및 복구 관리", Icon: Activity, hint: "문제 구매 확인과 복구", group: "operations" },
  { href: "/admin/copy-review", label: "기존 결과 문구 검수", Icon: FileText, hint: "보관된 해설의 변경 내용 확인", group: "operations" },
  { href: "#screen-qa", label: "발행 연습", Icon: PencilLine, hint: "고객 화면과 분리해 발행과 복원 연습", group: "operations" },
  { href: "#screen-history", label: "발행 기록", Icon: ScrollText, hint: "이전 버전 비교 및 복원", group: "operations" },
  { href: "/admin/audit", label: "운영 활동 기록", Icon: Radar, hint: "관리자 작업과 처리 결과", group: "operations" },
  { href: "/admin/settings", label: "관리자 설정", Icon: LayoutList, hint: "현재 권한과 화면 설정", group: "operations" },
  ...(['staging','production-test'].includes(process.env.NEXT_PUBLIC_EDITION_WORKSHOP || '') || (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_EDITION_WORKSHOP === '1')
    ? [{href:'/admin/editions',label:'한정판 공방',Icon:Gem,hint:'굿즈 한도 확정과 발행 기록',group:'workshop' as const}] : []),
  { href: "/admin/threads", label: "Threads 작업실", game: "연이의 대화 원정", Icon: FileText, hint: "짧은 원고·검토·발행 기록", group: "hq", hqOnly: true },
  { href: "/admin/wordpress", label: "WordPress 작업실", game: "연이의 편집 원정", Icon: FileText, hint: "원고 검토·검색 점검·초안 편집", group: "hq", hqOnly: true },
  { href: "/admin/quests", label: "퀘스트 게시판", game: "별빛 퀘스트", Icon: ScrollText, hint: "WordPress·관측·운영 작업과 완료 증빙", group: "hq", hqOnly: true },
  { href: "/admin/growth", label: "성과와 XP", game: "성장 기록", Icon: TrendingUp, hint: "운영 XP·레벨·업적·지표", group: "hq", hqOnly: true },
  { href: "/admin/manage", label: "전체 관리 메뉴", game: "관리 허브", Icon: LayoutGrid, hint: "기존 관리 기능 모음", group: "hq", hqOnly: true, navHidden: true },
  { href: "/admin/recommendations", label: "생활 추천", Icon: LayoutList, hint: "승인 전 상품·공식 링크 검수", group: "workshop" },
  { href: "/admin/kakao-crm", label: "카카오 CRM", Icon: MessageSquare, hint: "소재·발송 검토·비용 정산", group: "workshop" },
  { href: "/admin/email-marketing", label: "광고 이메일", Icon: Mail, hint: "주간 발송 켜기·상한·발송 현황", group: "workshop" },
  { href: "/admin/content", label: "글 편집", Icon: FileText, hint: "블로그·인사이트 작성과 발행", group: "library" },
  { href: "/admin/prompts", label: "프롬프트 랩", Icon: Sparkles, hint: "운세별 프롬프트를 결제 없이 확인", group: "library" },
  { href: "/admin/neo-consultations", label: "네오 이메일 상담", Icon: Mail, hint: "질문별 답변 검수·통합 이메일", group: "parlor" },
  { href: "/admin/reviews", label: "리뷰", Icon: MessageSquare, hint: "리뷰 승인과 관리", group: "parlor" },
  { href: "/admin/feedback", label: "버그 제보", Icon: MessageSquare, hint: "제보 확인과 보상 지급", group: "parlor" },
  { href: "/admin/monthly-credits", label: "월정석 지급", Icon: Gem, hint: "마케팅 월정석 지급", group: "workshop" },
  { href: "/admin/insights", label: "콘텐츠 진단", Icon: Activity, hint: "발행·메타·피드 상태 점검", group: "library" },
  { href: "/admin/connections", label: "연결 상태", game: "관측소 연결", Icon: Radar, hint: "결제·발행·분석 원천 동기화", group: "control", hqOnly: true },
  { href: "/admin/cache-status", label: "배포 · 캐시", Icon: Activity, hint: "배포 버전과 캐시 헤더", group: "control" },
];

/** 모바일 하단 탭 4개. 나머지 기능은 "관리" 탭(/admin/manage)에서 그룹별로 연다. */
const MOBILE_TABS: { href: string; label: string; Icon: typeof FileText; match: string[] }[] = [
  { href: "/admin", label: "본부", Icon: Compass, match: ["/admin"] },
  { href: "/admin/quests", label: "퀘스트", Icon: ScrollText, match: ["/admin/quests"] },
  { href: "/admin/growth", label: "성과", Icon: TrendingUp, match: ["/admin/growth"] },
  { href: "/admin/manage", label: "관리", Icon: LayoutGrid, match: [] },
];

const OPS_TABS = [
  { href:"/admin", label:"홈", Icon:Home, permission:"admin.access" },
  { href:"#screen-edit", label:"화면 편집", Icon:PencilLine, permission:"content.edit" },
  { href:"/admin/result-review", label:"검수함", Icon:ClipboardCheck, permission:"results.read" },
  { href:"/admin/result-review/recovery", label:"복구", Icon:RotateCcw, permission:"results.read" },
];

function OperationsTabs({pathname}:{pathname:string}) {
  const session = useAdminSession();
  const tabs = OPS_TABS.filter(tab=>session?.permissions.includes(tab.permission));
  if (tabs.length<2) return null;
  return <nav aria-label="운영 바로가기" className="cd-adm-tabbar cd-adm-ops-tabs">
    {tabs.map(({href,label,Icon})=>{
      const Navigation = isScreenAction(href) ? ScreenEditorButton : Link;
      return <Navigation key={href} href={isScreenAction(href) ? href : href+"/"} className="cd-adm-tab"
        aria-current={isActive(pathname,href) ? "page" : undefined}>
        <Icon size={19} aria-hidden="true"/><span>{label}</span>
      </Navigation>;
    })}
  </nav>;
}

/** 셸을 씌우지 않는 경로. 로그인 화면은 네비가 있으면 안 된다. */
const BARE_ROUTES = new Set(["/admin/login"]);

const COLLAPSE_KEY = "cd_admin_nav_collapsed";

function isActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  // "/admin" 은 모든 관리자 경로의 접두어라 정확히 일치할 때만 활성이다.
  if (href === "/admin" || href === "/admin/result-review") return false;
  return pathname.startsWith(`${href}/`);
}

function isMobileTabActive(pathname: string, tab: (typeof MOBILE_TABS)[number]): boolean {
  if (tab.match.some((href) => isActive(pathname, href))) return true;
  if (tab.href !== "/admin/manage") return false;
  // 본부·퀘스트·성과가 아닌 모든 관리 화면에서는 "관리" 탭이 켜진다.
  return !MOBILE_TABS.slice(0, 3).some((other) => other.match.some((href) => isActive(pathname, href)));
}

function NavLink({ item, active, collapsed }: { item: AdminNavItem; active: boolean; collapsed: boolean }) {
  const Navigation = isScreenAction(item.href) ? ScreenEditorButton : Link;
  return (
    <Navigation
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? `${item.game ? `${item.game} · ` : ""}${item.label} — ${item.hint}` : item.hint}
      aria-label={collapsed ? item.label : undefined}
      className={`cd-adm-nav-item${collapsed ? " cd-adm-nav-item--icon" : ""}`}
    >
      <item.Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {collapsed ? null : (
        <span className="min-w-0">
          <span className="block truncate">{item.label}</span>
          {item.game ? <span className="cd-adm-nav-game">{item.game}</span> : null}
        </span>
      )}
    </Navigation>
  );
}

// 운영본부 신규 화면만 셸이 여백을 준다. 기존 관리 화면은 각자 여백·전폭 레이아웃을 가지므로 건드리지 않는다.
const HQ_PADDED_ROUTES = new Set(["/admin", "/admin/threads", "/admin/wordpress", "/admin/quests", "/admin/growth", "/admin/connections", "/admin/manage"]);

function ShellFrame({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  const { mode, localClassic, serverDisabled, setLocalClassic } = useAdminUiMode();
  const hq = mode === "hq";
  const operations = hq && (["/admin","/admin/settings","/admin/audit"].includes(pathname) || pathname.startsWith("/admin/result-review"));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try { setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1"); } catch { /* 저장 불가 */ }
  }, []);

  // 경로가 바뀌면 모바일 서랍을 닫는다 — 안 닫으면 이동 후에도 메뉴가 화면을 덮는다.
  useEffect(() => { setDrawerOpen(false); }, [pathname]);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try { window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0"); } catch { /* 저장 불가 */ }
      return next;
    });
  }, []);

  const [logoutFailed, setLogoutFailed] = useState(false);
  const logout = useCallback(async () => {
    try {
      await operatorRequest("/api/admin/session/logout", undefined, {});
      try { localStorage.setItem("cd-operator-logout", String(Date.now())); } catch { /* offline storage unavailable */ }
      redirectToAdminLogin();
    } catch { setLogoutFailed(true); }
  }, []);

  const session = useAdminSession();
  const items = ADMIN_NAV.filter((item) => (hq || !item.hqOnly) && canSeeContentMenu(item.href,session));
  const current = items.find((item) => isActive(pathname, item.href));
  // 서랍(모바일)에서는 접힘 상태를 무시한다 — 아이콘만 남은 서랍은 쓸 수 없다.
  const railCollapsed = hq && collapsed;

  const renderList = (asRail: boolean) => {
    if (!hq) {
      return (
        <ul className="space-y-0.5 p-3">
          {items.map((item) => (
            <li key={item.href}>
              <NavLink item={item} active={isActive(pathname, item.href)} collapsed={false} />
            </li>
          ))}
        </ul>
      );
    }
    return (
      <div className="space-y-3 p-3">
        {ADMIN_NAV_GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group.id && !item.navHidden);
          if (groupItems.length === 0) return null;
          return (
            <section key={group.id} aria-label={`${group.game} · ${group.label}`}>
              {asRail ? (
                <div className="mx-2 mb-1 border-t border-[var(--cd-adm-line)]" aria-hidden="true" />
              ) : (
                <p className="cd-adm-nav-group">
                  <span>{group.game}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="cd-adm-nav-group-label">{group.label}</span>
                </p>
              )}
              <ul className="space-y-0.5">
                {groupItems.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} active={isActive(pathname, item.href)} collapsed={asRail} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    );
  };

  return (
    <div className={`cd-admin min-h-screen${hq ? " cd-admin--hq" : ""}${operations ? " cd-adm-operations" : ""}`}>
      {/* 모바일 상단바 */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--cd-adm-line)] bg-[var(--cd-adm-nav)] px-4 py-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          className={adminButton("neutral", { size: "sm" })}
          aria-label={drawerOpen ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={drawerOpen}
        >
          {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          메뉴
        </button>
        <span className="min-w-0 truncate text-right text-sm font-semibold">
          {current?.game ? <span className="mr-1.5 font-normal text-[var(--cd-adm-ink-quiet)]">{current.game}</span> : null}
          {current?.label || "관리자"}
        </span>
      </header>

      <div className={railCollapsed ? "cd-adm-workspace lg:grid lg:grid-cols-[72px_1fr]" : "cd-adm-workspace lg:grid lg:grid-cols-[248px_1fr]"}>
        {/* relative 는 cd-adm-nav::after(금빛 가장자리 실선)의 기준이다. CSS 쪽에서 position 을
            정하면 lg:sticky 와 특이도가 같아 로드 순서에 따라 데스크톱 sticky 가 죽는다. */}
        <nav
          className={`${drawerOpen ? "block" : "hidden"} cd-adm-nav relative border-b lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r`}
          aria-label="관리자 메뉴"
        >
          <div className="hidden items-center gap-2.5 border-b border-[var(--cd-adm-line)] px-4 py-3 lg:flex">
            <span className="cd-adm-brand-disc" aria-hidden="true" />
            {railCollapsed ? null : (
              hq ? (
                <span className="min-w-0 flex-1">
                  <span className="cd-adm-brand block truncate">CODE DESTINY</span>
                  <span className="cd-adm-nav-game block truncate">별빛 운영본부</span>
                </span>
              ) : (
                <span className="cd-adm-brand min-w-0 flex-1 truncate">Code Destiny 관리자</span>
              )
            )}
          {hq ? (
              <button
                type="button"
                onClick={toggleCollapsed}
                className="cd-adm-nav-item cd-adm-nav-item--icon cd-adm-nav-item--quiet ml-auto"
                aria-label={collapsed ? "메뉴 펼치기" : "메뉴 접기"}
                aria-expanded={!collapsed}
                title={collapsed ? "메뉴 펼치기" : "메뉴 접기"}
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" /> : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
              </button>
            ) : null}
          </div>

          <div className="px-3 pt-3">
            <button
              type="button" onClick={()=>window.location.assign("/")}
              className={`cd-adm-nav-item cd-adm-nav-item--quiet mb-1${railCollapsed ? " lg:justify-center" : ""}`}
              aria-label="서비스 홈으로 돌아가기"
              title="서비스 홈으로 돌아가기"
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className={railCollapsed ? "lg:sr-only" : ""}>서비스 홈으로 돌아가기</span>
            </button>
          </div>

          {/* 모바일 서랍은 항상 펼친 목록, 데스크톱 레일은 접힘 상태를 따른다. */}
          <div className="lg:hidden">{renderList(false)}</div>
          <div className="hidden lg:block">{renderList(railCollapsed)}</div>

          <div className="border-t border-[var(--cd-adm-line)] p-3">
            {/* 이 브라우저만 예전 화면으로 돌린 경우의 복귀 버튼 — 관리 허브가 숨겨져 있어 여기 둔다. */}
            {localClassic && !serverDisabled ? (
              <button type="button" onClick={() => setLocalClassic(false)} className="cd-adm-nav-item cd-adm-nav-item--quiet mb-1 w-full">
                운영본부 화면으로 돌아가기
              </button>
            ) : null}
            <button
              type="button"
              onClick={logout}
              className={`cd-adm-nav-item cd-adm-nav-item--quiet w-full${railCollapsed ? " lg:justify-center" : ""}`}
              aria-label="로그아웃"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className={railCollapsed ? "lg:sr-only" : ""}>로그아웃</span>
            </button>
            {logoutFailed && <p role="alert">로그아웃하지 못했습니다. 다시 시도해 주세요.</p>}
          </div>
        </nav>

        <div className={`min-w-0 cd-adm-content${HQ_PADDED_ROUTES.has(pathname) ? " px-4 pt-4 lg:px-6 lg:pt-6" : ""}${hq && !operations ? " pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0" : ""}`}>
          {hq && !operations ? (
            <div className={HQ_PADDED_ROUTES.has(pathname) ? "" : "px-4 pt-4 lg:px-6 lg:pt-6"}><AdminTaskReminder /></div>
          ) : null}
          {children}
        </div>
      </div>

      {operations ? <OperationsTabs pathname={pathname}/> : hq ? (
        <nav className="cd-adm-tabbar lg:hidden" aria-label="운영본부 하단 탭">
          {MOBILE_TABS.map((tab) => {
            const active = isMobileTabActive(pathname, tab);
            return (
              <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined} className="cd-adm-tab">
                <tab.Icon className="h-5 w-5" aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  // 🔴 후행 슬래시를 반드시 벗기고 비교한다. trailingSlash:true 라 배포본의 pathname 은
  //    "/admin/login/" 이고, BARE_ROUTES 는 슬래시 없는 형태다. 정규화를 빼면 로그인 화면이
  //    자기 인증 게이트에 걸려 무한 리다이렉트가 된다(2026-08-13 회귀 → 08-30 수정).
  const pathname = normalizeAppPathname(usePathname() || "");
  const bare = BARE_ROUTES.has(pathname);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ key: string; session?: Session; status?: number }>();
  const key = pathname + ":" + version;
  const retry = useCallback(() => setVersion(v => v + 1), []);
  useReadingIdentityReset(retry, { resetOnHistory: false });

  useEffect(() => {
    if (bare) {setState(undefined);return;}
    const controller = new AbortController();
    const { signal } = controller;
    operatorRequest<Session>("/api/admin/session", signal).then(session => {
      if (signal.aborted) return;
      if (!session.ok || !session.permissions?.includes("admin.access")) {
        setState({ key, status: 403 });
      } else {
        setState({ key, session });
      }
    }).catch(error => {
      if (signal.aborted) return;
      if (statusOf(error) === 401 && !pathname.startsWith("/admin/result-review")) {
        redirectToAdminLogin();
        return;
      }
      setState({ key, status: statusOf(error) });
    });
    const restore = (event: PageTransitionEvent) => { if (event.persisted) retry(); };
    window.addEventListener("pageshow", restore);
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", restore);
    };
  }, [bare, key, pathname, retry]);

  // On resuming a private view, invalidate the tree if the session or grants changed.
  useEffect(() => {
    const session = state?.session;
    if (!session || state?.key !== key || bare || (!pathname.startsWith("/admin/result-review") && pathname !== "/admin/audit" && pathname !== "/admin/copy-review")) return;
    let controller: AbortController | undefined;
    const verify = () => {
      if (document.hidden) return;
      controller?.abort();
      controller = new AbortController();
      const {signal} = controller;
      operatorRequest<Session>("/api/admin/session",signal).then(next => {
        if (!signal.aborted && (!next.ok || next.userId !== session.userId ||
          next.permissions.join() !== session.permissions.join())) retry();
      }).catch(e => {
        if (!signal.aborted) setState({key,status:statusOf(e)});
      });
    };
    document.addEventListener("visibilitychange",verify);
    return () => {controller?.abort();document.removeEventListener("visibilitychange",verify);};
  }, [state, bare, key, pathname, retry]);

  if (bare) return <>{children}</>;
  const ready = state?.key === key ? state : undefined;
  const review = pathname.startsWith("/admin/result-review");
  if (!ready?.session) return <div className="cd-admin flex min-h-screen items-center justify-center p-4">
    {ready?.status != null ? <AdminRequestError status={ready.status} retry={retry} review={review}/> :
      <p role="status">관리자 권한 확인 중</p>}
  </div>;
  const permission = review ? "results.read" : pathname === "/admin/audit" ? "audit.read" : pathname === "/admin/copy-review" ? "content.edit" : null;
  const blocked = permission && !ready.session.permissions.includes(permission);
  return <AdminSessionContext.Provider value={ready.session}>
    <AdminUiModeProvider active={!blocked}>
      <ShellFrame pathname={pathname}>{blocked ?
        <AdminRequestError status={403} retry={retry} review={review}/> : children}
      </ShellFrame>
    </AdminUiModeProvider>
  </AdminSessionContext.Provider>;
}
