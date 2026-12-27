"use client";

import Link from "next/link";
import { ExploreItems } from "./ExploreNav";
import { targetsStaticShellHome } from "@/lib/navigation/shellHome";
import { usePathname } from "next/navigation";
import { memo, useCallback, useEffect, useState, type MouseEvent } from "react";
import { BookOpen, Archive, MessageCircleHeart, Sparkles, Sun, UserCircle } from "lucide-react";
import {
  ACTIVE_MOBILE_TABS,
  MNAV_TOGGLE_LABEL_KO,
  MNAV_TOGGLE_TRANS_KEY,
  resolveActiveTabKey,
  readStoredTabKey,
  readMnavCollapsed,
  writeStoredTabKey,
  writeMnavCollapsed,
  type MobileTab,
  type MobileTabKey,
} from "@/app/_lib/mobile-tabs";
import { type LoadingLocale } from "@/constants/loadingMessages";
import { useLocale, useTPick } from "@/lib/i18n/useT";
import { MOBILE_NAV_SSR_COPY } from "@/lib/i18n/mobile-nav-ssr-copy";
import { localeFromPathname } from "@/lib/i18n/locales";
import { IS_APP_BUILD } from "@/lib/app-build-target";

const NAV_ARIA_LABEL: Partial<Record<LoadingLocale, string>> = {
  ko: "주요 화면",
  en: "Main screens",
  ja: "メインメニュー",
  "zh-CN": "主菜单",
  "zh-TW": "主選單",
  vi: "Màn hình chính",
  hi: "मुख्य स्क्रीन",
  es: "Pantallas principales",
  fr: "Écrans principaux",
  de: "Hauptbereiche",
  nl: "Hoofdschermen",
  ms: "Skrin utama",
};

function getNavAriaLabel(locale: LoadingLocale): string {
  return NAV_ARIA_LABEL[locale] || NAV_ARIA_LABEL.en || "Main screens";
}

const ICON_CLASS = "cd-mnav__icon";

// 이동이 시작되지 않는 최악의 경우에도 네비가 영구히 잠기지 않게 하는 안전장치.
const TAB_PENDING_FAILSAFE_MS = 6000;

function TabIcon({ tabKey }: { tabKey: MobileTabKey }) {
  switch (tabKey) {
    case "home":
      return <span className={`${ICON_CLASS} cd-mnav__icon--home`} aria-hidden="true" />;
    case "fortunes":
      return <Sparkles className={ICON_CLASS} strokeWidth={1.9} aria-hidden="true" />;
    case "webtoon":
      return <BookOpen className={ICON_CLASS} strokeWidth={1.9} aria-hidden="true" />;
    case "consult":
      return <MessageCircleHeart className={ICON_CLASS} strokeWidth={1.9} aria-hidden="true" />;
    case "today":
      return <Sun className={ICON_CLASS} strokeWidth={1.9} aria-hidden="true" />;
    case "library":
      return <Archive className={ICON_CLASS} strokeWidth={1.9} aria-hidden="true" />;
    default:
      return <UserCircle className={ICON_CLASS} strokeWidth={1.9} aria-hidden="true" />;
  }
}

function MobileBottomNav() {
  const pathname = usePathname() ?? "/";
  // useSearchParams 는 output:"export" 프리렌더에서 Suspense 경계를 요구하므로 location 을 직접 읽는다.
  // 활성 표시는 클라이언트 전용 정보라 마운트 이후에 확정해도 문제가 없다.
  const [activeKey, setActiveKey] = useState<MobileTabKey | null>(null);
  const [pendingKey, setPendingKey] = useState<MobileTabKey | null>(null);
  // 프리페인트 스크립트가 먼저 붙인 body.cd-mnav-collapsed 를 첫 커밋에서 지우지 않도록
  // 마운트 전에는 null 로 둔다. effect 에서 저장값을 읽어 실제 토글 상태를 확정한다.
  const [collapsed, setCollapsed] = useState<boolean | null>(null);
  const locale = useLocale();
  // 탭 라벨·aria 문구는 정적 셸이 쓰던 코어 사전 키를 그대로 읽는다. useTPick 은 값이
  // 없으면 넘긴 한국어를 돌려주므로 한국어 화면이 비지 않는다.
  const pick = useTPick();
  const pathLocale = localeFromPathname(pathname);
  // 한국어 화면은 손잡이 없는 5탭(ExploreItems)을 쓴다. 접기는 다국어 4탭에만 남긴다.
  const koreanTabs = locale === "ko" && !pathLocale;
  const initialCopy = pathLocale ? MOBILE_NAV_SSR_COPY[pathLocale] : undefined;
  const navText = (key: string, original: string) => pick(key, initialCopy?.[key] ?? original);

  useEffect(() => {
    const sync = () => {
      const urlKey = resolveActiveTabKey(window.location.pathname, window.location.search);
      if (urlKey) writeStoredTabKey(urlKey);
      setActiveKey(urlKey ?? readStoredTabKey());
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, [pathname]);

  useEffect(() => {
    document.body.classList.add("cd-mnav-mounted");
    setCollapsed(readMnavCollapsed());
    return () => document.body.classList.remove("cd-mnav-mounted");
  }, []);

  useEffect(() => {
    // 한국어 5탭에는 다시 펼칠 손잡이가 없다 — 예전에 저장된 접힘 상태(preflight 가 붙인 클래스 포함)를
    // 무시해 탭이 사라지지 않게 한다. 저장값 자체는 다국어 탭이 쓰므로 지우지 않는다.
    if (koreanTabs) {
      document.body.classList.remove("cd-mnav-collapsed");
      return;
    }
    if (collapsed === null) return;
    document.body.classList.toggle("cd-mnav-collapsed", collapsed);
  }, [collapsed, koreanTabs]);

  // 경로가 실제로 바뀌면 대기 표시를 내린다.
  useEffect(() => {
    setPendingKey(null);
  }, [pathname]);

  useEffect(() => {
    if (!pendingKey) return;
    const timer = window.setTimeout(() => setPendingKey(null), TAB_PENDING_FAILSAFE_MS);
    return () => window.clearTimeout(timer);
  }, [pendingKey]);

  const handleTabClick = useCallback((event: MouseEvent<HTMLAnchorElement>, tab: MobileTab) => {
    writeStoredTabKey(tab.key);
    setActiveKey(tab.key);

    // 새 탭·수정키 클릭은 브라우저 기본 동작에 맡긴다.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    // 전환 중 재탭 흡수 — 목적지 라우트가 무거워 전환에 시간이 걸리는 동안의 연타를 삼킨다.
    if (pendingKey) {
      event.preventDefault();
      return;
    }
    setPendingKey(tab.key);

    if (targetsStaticShellHome(tab.href)) {
      event.preventDefault();
      window.location.assign(tab.href);
      return;
    }
    // React 라우트(/fortune-chat)는 next/link 기본 이동에 맡기고 대기 표시만 남긴다.
  }, [pendingKey]);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((previous) => {
      const next = !(previous ?? readMnavCollapsed());
      writeMnavCollapsed(next);
      return next;
    });
  }, []);

  return (
    <nav className="cd-mnav" aria-label={getNavAriaLabel(locale)}>
      {!koreanTabs && (
        <button
          type="button"
          className="cd-mnav__handle"
          aria-expanded={collapsed !== true}
          aria-controls="cd-mnav-list"
          aria-label={navText(MNAV_TOGGLE_TRANS_KEY, MNAV_TOGGLE_LABEL_KO)}
          onClick={toggleCollapsed}
        >
          <span className="cd-mnav__chevron" aria-hidden="true" />
        </button>
      )}
      {koreanTabs ? (
        <ExploreItems id="cd-mnav-list" active={/^\/records\/?$/.test(pathname) ? "library" : ""} />
      ) : <ul className="cd-mnav__list" id="cd-mnav-list">
        {ACTIVE_MOBILE_TABS.map((tab) => {
          const isActive = activeKey === tab.key;
          const loading = pendingKey === tab.key;
          return (
            <li key={tab.key} className="cd-mnav__item">
              <Link
                href={tab.href}
                // 정적 셸 홈은 클릭을 handleTabClick 이 문서 로드로 가로채므로 클라이언트 라우팅이
                // 절대 쓰이지 않는다. 그런데 prefetch 는 살아 있어 "/" 의 RSC 페이로드(/index.txt)를
                // 받고 그 안의 Float 힌트가 홈 전용 CSS 청크를 preload 한다 — 끝내 쓰이지 않아
                // 브라우저 경고("preloaded but not used")와 함께 전 페이지에서 헛다운로드가 된다.
                // 앱은 다른 탭도 번들에 있으므로 선택할 때만 읽는다. 웹의 기존 예외는 유지한다.
                prefetch={IS_APP_BUILD || targetsStaticShellHome(tab.href) ? false : undefined}
                className={loading ? "cd-mnav__link opacity-70" : "cd-mnav__link"}
                data-nav-key={tab.key}
                aria-label={navText(tab.ariaTransKey, tab.ariaLabel)}
                aria-current={isActive ? "page" : undefined}
                aria-busy={loading}
                onClick={(event) => handleTabClick(event, tab)}
              >
                <TabIcon tabKey={tab.key} />
                <span className="cd-mnav__label">{navText(tab.transKey, tab.label)}</span>
              </Link>
            </li>
          );
        })}
      </ul>}
    </nav>
  );
}

export default memo(MobileBottomNav);
