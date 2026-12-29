"use client";

import { usePathname } from "next/navigation";
import { memo, useEffect } from "react";
import { ExploreItems } from "./ExploreNav";
import { resolveActiveTabKey } from "@/app/_lib/mobile-tabs";
import { type LoadingLocale } from "@/constants/loadingMessages";
import { useLocale } from "@/lib/i18n/useT";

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

function MobileBottomNav() {
  const pathname = usePathname() ?? "/";
  const locale = useLocale();

  useEffect(() => {
    document.body.classList.add("cd-mnav-mounted");
    return () => document.body.classList.remove("cd-mnav-mounted");
  }, []);

  return (
    <nav className="cd-mnav" aria-label={getNavAriaLabel(locale)}>
      <ExploreItems id="cd-mnav-list" active={resolveActiveTabKey(pathname) ?? ""} />
    </nav>
  );
}

export default memo(MobileBottomNav);
