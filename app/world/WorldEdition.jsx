"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import {
  NOVEL_LOCALES, NOVEL_LANGUAGE_LABELS, watchNovelLocale, chooseNovelLocale, novelHref, localizeNovelTitle,
} from "../../lib/stories/vn/locales.mjs";
import english from "../../content/novel/world-en.json";
import japanese from "../../content/novel/world-ja.json";
import simplified from "../../content/novel/world-zh-CN.json";
import traditional from "../../content/novel/world-zh-TW.json";

const editions = { en: english, ja: japanese, "zh-CN": simplified, "zh-TW": traditional };
const WorldLocale = createContext("ko");

function translate(locale, source) {
  return editions[locale]?.[source.replace(/\s+/g, " ").trim()] || source;
}

export function WorldEdition({ children }) {
  const [locale, setLocale] = useState("ko");
  useEffect(() => watchNovelLocale(window, setLocale), []);
  useEffect(() => localizeNovelTitle(document, locale, translate(locale, "캐릭터와 세계관")), [locale]);
  return (
    <WorldLocale.Provider value={locale}>
      <main className="cd-main-shell cd-world-page" lang={locale} translate="no" data-cd-no-trans="">
        <label className="mb-4 flex flex-wrap items-center gap-3 text-sm">
          {translate(locale, "읽기 언어")}
          <select
            className="min-h-11 max-w-full rounded-lg border border-white/20 bg-slate-950 px-3 py-2 text-base"
            value={locale}
            onChange={({ target }) => {
              chooseNovelLocale(window, target.value);
              setLocale(target.value);
            }}
          >
            {NOVEL_LOCALES.map(value => <option key={value} value={value}>{NOVEL_LANGUAGE_LABELS[value]}</option>)}
          </select>
        </label>
        {children}
      </main>
    </WorldLocale.Provider>
  );
}

export function WorldText({ children }) {
  const locale = useContext(WorldLocale);
  if (locale === "ko") return children;
  return <bdi style={{ wordBreak: "normal", overflowWrap: "anywhere" }}>{translate(locale, children)}</bdi>;
}

export function WorldImage({ alt, ...props }) {
  const locale = useContext(WorldLocale);
  return <img {...props} alt={translate(locale, alt)} />;
}

export function WorldLink({ href, ...props }) {
  const target = novelHref(href, useContext(WorldLocale));
  if (href.startsWith("/codedestiny-novel")) return <a {...props} href={target} />;
  return <Link {...props} href={target} />;
}

export function WorldNav(props) {
  const locale = useContext(WorldLocale);
  return <nav {...props} aria-label={translate(locale, props["aria-label"])} />;
}

export function WorldAside(props) {
  const locale = useContext(WorldLocale);
  return <aside {...props} aria-label={translate(locale, props["aria-label"])} />;
}
