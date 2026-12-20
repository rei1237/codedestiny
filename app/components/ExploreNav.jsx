"use client";

import { Archive, House, Search, Shapes } from "lucide-react";
import styles from "./ExploreNav.module.css";

const tabs = [
  { key: "home", label: "홈", href: "/", icon: House },
  { key: "play", label: "놀이터", href: "/#play", icon: Shapes },
  { key: "ask", label: "질문하기", href: "/yeongnyangi/fortune/?flow=question" },
  { key: "search", label: "검색", href: "/#search", icon: Search },
  { key: "library", label: "보관함", href: "/records/", icon: Archive },
];

function selectList(event, key, active) {
  if (event.defaultPrevented || event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
  const { pathname, hash } = window.location;
  if (key === "library" && active === key && /^\/records\/?$/.test(pathname)) {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  if (pathname !== "/" || !["home", "play", "search"].includes(key)) return;
  const fragment = key === "home" ? "" : "#" + key;
  // Keep campaign parameters and let the browser own hashchange and Back.
  event.preventDefault();
  if (hash !== fragment) window.location.hash = fragment;
  else if (active === key) window.scrollTo({ top: 0, behavior: "instant" });
}

export function ExploreItems({ active = "", id = "" }) {
  return (
    <div className={styles.items} id={id || undefined} data-explore-nav="">
      {tabs.map(({ key, label, href, icon: Icon }) => (
        <a key={key} href={href} className={styles.item} data-explore-key={key}
          aria-current={active === key ? "page" : undefined}
          onClick={event => selectList(event, key, active)}>
          {Icon ? <Icon size={22} strokeWidth={1.85} aria-hidden="true" /> :
            <span className={styles.cat} aria-hidden="true">
              <img src="/assets/yeongnyangi/original/hero-800.webp" width="38" height="38" alt="" />
            </span>}
          <span>{label}</span>
        </a>
      ))}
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
