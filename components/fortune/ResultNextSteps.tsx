"use client";

// 완료된 결과 아래의 다음 단계(FLOW_V2 STEP 6, 공용).
// (a) 지금 상품이 아닌 추천 상품 한 장 — "다시 상담하기"(새 결제) 버튼 자리를 대신한다.
// (b) 저장된 프로필이 하나도 없는 로그인 사용자에게만 "이 정보를 프로필로 저장할까요?" 한 줄.
//     저장은 기존 프로필 저장 경로(ProfileForm 과 같은 POST /api/yeongnyangi/profiles)를 그대로 쓴다.
//     새 저장소·스키마를 만들지 않는다. 결과 화면이 출생 정보를 넘길 때만 보인다.
// 🔴 진행 중·실패 화면에는 올리지 않는다(호출하는 쪽이 완료 상태에서만 렌더한다).
// 🔴 색은 --cd-* 토큰만 쓴다. 360px 에서 넘치지 않게 한 줄 레이아웃은 줄바꿈을 허용한다.

import { useState } from "react";
import { authFetch } from "@/app/_lib/auth-client";
import { readDestinyProfileAccountId } from "@/app/_lib/profile-card-storage";
import { invalidateProfileCache } from "@/app/_lib/user-session-cache";
import { useSavedBirthProfiles } from "@/app/hooks/useSavedBirthProfiles";
import { catalogItemHref, pickNextCatalogItem } from "@/lib/catalog/result-next-step.mjs";
import koCatalog from "@/public/i18n/ko/catalog.json";
import styles from "./ResultNextSteps.module.css";

/** 결과 화면이 이미 가진 출생 정보. 프로필 저장 API 의 profile 모양과 같다. */
export type ResultProfileDraft = {
  name?: string;
  gender?: string;
  birth: {
    year: number;
    month: number;
    day: number;
    hour?: number | null;
    minute?: number | null;
    timeUnknown?: boolean;
    calType?: string;
  };
};

type CatalogCopy = { catalog: { items: Record<string, { title?: string; hook?: string; world?: string }> } };
const ITEMS = (koCatalog as CatalogCopy).catalog.items;

/**
 * 결과 화면의 흔한 출생 정보 모양(birthDate "YYYY-MM-DD", birthTime "HH:MM")을 저장 모양으로 옮긴다.
 * 날짜를 읽지 못하면 null — 저장 줄을 숨긴다(추측해 채우지 않는다).
 */
export function profileDraftFromBirthInfo(info?: {
  name?: string | null; gender?: string | null; birthDate?: string | null; birthTime?: string | null;
  birthTimeUnknown?: boolean | null; calendarType?: string | null;
} | null): ResultProfileDraft | null {
  const date = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(info?.birthDate || ""));
  if (!date) return null;
  const time = /^(\d{1,2}):(\d{2})/.exec(String(info?.birthTime || ""));
  const unknown = Boolean(info?.birthTimeUnknown) || !time;
  const gender = String(info?.gender || "").trim().toLowerCase();
  const calendar = String(info?.calendarType || "").toLowerCase();
  return {
    name: String(info?.name || "").trim() || undefined,
    gender: ["m", "male", "남", "남성"].includes(gender) ? "M" : ["f", "female", "여", "여성"].includes(gender) ? "F" : undefined,
    birth: {
      year: Number(date[1]), month: Number(date[2]), day: Number(date[3]),
      hour: unknown || !time ? null : Number(time[1]), minute: unknown || !time ? null : Number(time[2]),
      timeUnknown: unknown,
      calType: calendar.includes("leap") ? "lunar_leap" : calendar.startsWith("lunar") ? "lunar" : "solar",
    },
  };
}

function validDraft(draft?: ResultProfileDraft | null): draft is ResultProfileDraft {
  const birth = draft?.birth;
  // 성별을 모르면 다른 상담에서 쓸 프로필이 되지 않아 줄을 숨긴다(지어 채우지 않는다).
  return Boolean(birth && ["M", "F"].includes(String(draft?.gender)) && [birth.year, birth.month, birth.day].every((value) => Number.isInteger(value) && value > 0));
}

function ProfileSaveLine({ draft }: { draft: ResultProfileDraft }) {
  const { profiles, loading, error, owner } = useSavedBirthProfiles(null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed" | "dismissed">("idle");
  if (state === "dismissed") return null;
  if (state === "saved") return <p className={styles.saveLine} role="status">프로필에 저장했어요. 다음 상담부터 바로 고를 수 있어요.</p>;
  if (!owner || loading || error || profiles.length > 0) return null;

  async function save() {
    if (state === "saving") return;
    const account = readDestinyProfileAccountId();
    if (!account) return;
    setState("saving");
    try {
      const birth = draft.birth;
      const unknown = Boolean(birth.timeUnknown || birth.hour == null);
      const response = await authFetch("/api/yeongnyangi/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: {
          profileId: `yn_${crypto.randomUUID()}`,
          name: draft.name || "나",
          gender: draft.gender,
          birth: { year: birth.year, month: birth.month, day: birth.day,
            hour: unknown ? null : birth.hour, minute: unknown ? null : (birth.minute ?? 0),
            timeUnknown: unknown, calType: birth.calType || "solar" },
        } }),
      });
      if (!response.ok || account !== readDestinyProfileAccountId()) throw new Error("save-failed");
      invalidateProfileCache("yeongnyangi-profile-created");
      setState("saved");
    } catch {
      setState("failed");
    }
  }

  return (
    <p className={styles.saveLine}>
      <span>{state === "failed" ? "저장하지 못했어요. 다시 눌러 주세요." : "이 정보를 프로필로 저장할까요?"}</span>
      <button type="button" className={styles.saveButton} onClick={() => void save()} disabled={state === "saving"}>
        {state === "saving" ? "저장 중" : "저장하기"}
      </button>
      <button type="button" className={styles.laterButton} onClick={() => setState("dismissed")}>나중에</button>
    </p>
  );
}

export default function ResultNextSteps({ catalogId, profileDraft, className }: {
  /** 지금 결과의 상품(lib/catalog/product-catalog.mjs 의 id). 추천에서 뺀다. */
  catalogId: string;
  /** 결과 화면이 가진 출생 정보. 없으면 저장 줄을 보이지 않는다. */
  profileDraft?: ResultProfileDraft | null;
  className?: string;
}) {
  const next = pickNextCatalogItem(catalogId);
  if (!next) return null;
  const copy = ITEMS[next.id] || {};
  const title = copy.title || next.id;
  return (
    <section className={[styles.root, className].filter(Boolean).join(" ")} aria-label="다음에 볼 만한 상담" lang="ko" data-cd-no-trans data-result-next-steps={catalogId}>
      {validDraft(profileDraft) ? <ProfileSaveLine draft={profileDraft} /> : null}
      <p className={styles.kicker}>이어서 보면 좋은 상담</p>
      <a className={styles.card} href={catalogItemHref(next)} data-cd-catalog-id={next.id}>
        <span className={styles.title}>{title}</span>
        {copy.hook ? <span className={styles.hook}>{copy.hook}</span> : null}
        <span className={styles.cta}>자세히 보기</span>
      </a>
    </section>
  );
}
