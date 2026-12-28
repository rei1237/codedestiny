"use client";

import { Archive, Compass, House } from "lucide-react";
import { usePathname } from "next/navigation";
import { ACTIVE_MOBILE_TABS } from "@/app/_lib/mobile-tabs";
import { localeFromPathname, localeUrlSegment } from "@/lib/i18n/locales";
import { MOBILE_NAV_SSR_COPY } from "@/lib/i18n/mobile-nav-ssr-copy";
import { useLocale, useTPick } from "@/lib/i18n/useT";
import styles from "./ExploreNav.module.css";

const ICONS = { home: House, explore: Compass, library: Archive };
const plain = path => path.replace(/index\.html$/, "").replace(/\/+$/, "") || "/";

// 언어별 주소가 실제로 있는 홈·둘러보기만 바꾼다. 언어 주소가 없는 화면의 외국어 홈은 다국어 셸이다.
function tabHref({ key, href }, pathLocale, locale) {
  if (pathLocale && (key === "home" || key === "explore")) return `/${localeUrlSegment(pathLocale)}${href}`;
  return key === "home" && locale !== "ko" ? "/ggulggul/" : href;
}

// 이미 그 화면이면 다시 읽지 않고 맨 위로 올린다. 조건이 걸린 둘러보기는 이동해서 조건을 푼다.
function reselect(event, key, active) {
  if (event.defaultPrevented || event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
  if (key === "ask" || active !== key || (key === "explore" && window.location.search)) return;
  if (plain(event.currentTarget.pathname) !== plain(window.location.pathname)) return;
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: "instant" });
}

export function ExploreItems({ active = "", id = "" }) {
  const pick = useTPick();
  const locale = useLocale();
  const pathLocale = localeFromPathname(usePathname() ?? "/");
  const initial = pathLocale ? MOBILE_NAV_SSR_COPY[pathLocale] : undefined;
  const text = (key, original) => pick(key, initial?.[key] ?? original);
  return (
    <div className={styles.items} id={id || undefined} data-explore-nav="">
      {ACTIVE_MOBILE_TABS.map(tab => {
        const Icon = ICONS[tab.key];
        return (
          <a key={tab.key} href={tabHref(tab, pathLocale, locale)} className={styles.item}
            data-explore-key={tab.key} data-nav-key={tab.key}
            aria-label={text(tab.ariaTransKey, tab.ariaLabel)}
            aria-current={active === tab.key ? "page" : undefined}
            onClick={event => reselect(event, tab.key, active)}>
            {Icon ? <Icon size={22} strokeWidth={1.85} aria-hidden="true" /> :
              <span className={styles.cat} aria-hidden="true">
                <img src="/assets/yeongnyangi/original/avatar.webp" width="38" height="38" alt="" />
              </span>}
            <span>{text(tab.transKey, tab.label)}</span>
          </a>
        );
      })}
    </div>
  );
}

export default function ExploreNav({ active = "home" }) {
  return (
    <nav className={styles.dock} aria-label="주요 화면">
      <ExploreItems active={active} />
    </nav>
  );
}
