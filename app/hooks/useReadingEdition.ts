"use client";

import { useEffect, useState } from "react";
import { authFetch } from "@/app/_lib/auth-client";

/**
 * 화면이 그릴 글을 이 사람의 문구 판으로 바꾸는 함수를 준다(js/core/reading-edition.mjs 의 React 판).
 * 서버가 답하기 전이거나 실패하면, 또는 옛 판이면 받은 글을 그대로 돌려준다. 접근·결제 판정과 무관하다.
 */
export function useReadingEdition(featureKey: string, texts: string[], enabled = true): (text: string) => string {
  const [copy, setCopy] = useState<Record<string, string>>({});
  const key = enabled ? JSON.stringify(Array.from(new Set(texts))) : "[]";
  useEffect(() => {
    const unique = JSON.parse(key) as string[];
    if (!unique.length) return undefined;
    let alive = true;
    authFetch("/api/reading-edition", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ featureKey, texts: unique }) })
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (alive && result?.ok && result.edition >= 2 && result.texts?.length === unique.length) {
          setCopy(Object.fromEntries(unique.map((text, index) => [text, result.texts[index]])));
        }
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [featureKey, key]);
  return (text) => copy[text] ?? text;
}
