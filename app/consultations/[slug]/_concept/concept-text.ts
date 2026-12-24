"use client";
import { useCallback } from "react";
import koConcept from "@/public/i18n/ko/concept.json";
import { useTPick } from "@/lib/i18n/useT";

import { conceptLookup } from "./concept-lookup";

export type ConceptText = (key: string, vars?: Record<string, string | number>) => string;

/** 컨셉 상담 문구. 한국어 원문은 public/i18n/ko/concept.json 하나이고, 다른 언어는 concept 네임스페이스에서 덮는다. */
export function useConceptText(): ConceptText {
  const pick = useTPick("concept", "ko");
  return useCallback((key, vars) => {
    const value = pick(key, conceptLookup(koConcept, key)) || "";
    return vars ? value.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : value;
  }, [pick]);
}
