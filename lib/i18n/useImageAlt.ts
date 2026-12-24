"use client";

import { useCallback } from "react";
import { useTPick } from "./useT";

/**
 * 이미지 대체 문구(alt) 전용 번역 훅.
 *
 * 한국어 원문은 호출부에 그대로 둔다(서버 렌더와 사전 로딩 전에는 원문이 그대로 나간다).
 * 다른 언어는 `imageAlt` 네임스페이스(`i18n/authored/imageAlt-01.json`)에서 읽고,
 * 값이 없으면 원문을 유지한다.
 */
export function useImageAlt(): (key: string, ko: string) => string {
  const pick = useTPick("imageAlt", "ko");
  return useCallback((key: string, ko: string) => pick(`imageAlt.${key}`, ko) || ko, [pick]);
}
