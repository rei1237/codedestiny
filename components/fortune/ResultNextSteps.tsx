"use client";

// 완료된 결과 아래의 다음 단계(FLOW_V2 STEP 6, 공용).
// (a) 지금 상품이 아닌 추천 상품 한 장 — "다시 상담하기"(새 결제) 버튼 자리를 대신한다.
// (b) 저장된 프로필이 하나도 없는 로그인 사용자에게만 "이 정보를 프로필로 저장할까요?" 한 줄.
//     저장은 기존 프로필 저장 경로(ProfileForm 과 같은 POST /api/yeongnyangi/profiles)를 그대로 쓴다.
//     새 저장소·스키마를 만들지 않는다. 결과 화면이 출생 정보를 넘길 때만 보인다.
// (c) "결과 공유"(FLOW_V2 STEP 7c) — 결과 화면이 shareContent(요약 한 줄 + 발췌 하나)를 넘길 때만 보인다.
//     누를 때만 링크를 만든다(POST /api/fortune/result-share, 로그인 필요). 이름·생년월일은 서버가 한 번 더
//     지운다. 만든 사람은 "공유 해제"로 링크를 닫을 수 있다. 🔴 공유 보상은 주지 않는다(의도적으로 꺼 둠).
//     추천은 lib/catalog/result-next-step.mjs 의 규칙 표로 고른다. 첫 렌더는 서버와 같은 기본 카드, 마운트 뒤
//     홈에서 고른 고민(sessionStorage)과 닫은 상품(localStorage)을 읽어 보정한다. 이유 문구·닫기 이름은
//     public/i18n/ko/catalog.json 의 catalog.nextStep 에 둔다. 카드 묶음의 data-cd-cross-sell 표식이
//     js/core/analytics.js 위임으로 cross_sell_click 을, 보정이 끝난 뒤 result_next_view 를 1회 남긴다.
// 🔴 진행 중·실패 화면에는 올리지 않는다(호출하는 쪽이 완료 상태에서만 렌더한다).
// 🔴 색은 --cd-* 토큰만 쓴다. 360px 에서 넘치지 않게 한 줄 레이아웃은 줄바꿈을 허용한다.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { authFetch } from "@/app/_lib/auth-client";
import { readDestinyProfileAccountId } from "@/app/_lib/profile-card-storage";
import { invalidateProfileCache } from "@/app/_lib/user-session-cache";
import { useSavedBirthProfiles } from "@/app/hooks/useSavedBirthProfiles";
import { trackEvent } from "@/lib/analytics";
import { catalogItemHref, pickNextRecommendation } from "@/lib/catalog/result-next-step.mjs";
import { normalizeConcern } from "@/lib/marketing/home-concerns.mjs";
import koCatalog from "@/public/i18n/ko/catalog.json";
import styles from "./ResultNextSteps.module.css";

/** 공유할 결과 조각. 요약은 결과의 한 줄 요약·첫 줄, 발췌는 한 장의 일부. 이름 등은 redactTerms 로 지운다. */
export type ResultShareContent = {
  summary?: string | null;
  excerpt?: { heading?: string | null; body?: string | null } | null;
  /** 결과 본문에서 지울 이름(내 이름·상대 이름). 서버가 ○○ 로 바꾼다. */
  redactTerms?: Array<string | null | undefined>;
};

type CreatedShare = { shareId: string; shareUrl: string; title: string; shareText: string };
type KakaoSdk = { isInitialized?: () => boolean; Share?: { sendDefault: (data: object) => void } };

/** GiftSharing·PremiumResultShare 와 같은 순서: 카카오 → 기기 공유 창 → 링크 복사. */
async function deliverShare(share: CreatedShare): Promise<string> {
  const text = `${share.title} — ${share.shareText}`;
  const kakao = (window as unknown as { Kakao?: KakaoSdk }).Kakao;
  if (kakao?.isInitialized?.() && kakao.Share?.sendDefault) {
    try {
      kakao.Share.sendDefault({ objectType: "text", text, link: { mobileWebUrl: share.shareUrl, webUrl: share.shareUrl }, buttonTitle: "결과 보기" });
      return "카카오톡 공유 창을 열었어요.";
    } catch { /* 아래 방법으로 넘어간다 */ }
  }
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: share.title, text, url: share.shareUrl });
      return "공유 창에서 보낼 곳을 골랐어요.";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "보내기를 취소했어요. 링크는 그대로 있어요.";
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${share.shareUrl}`);
    return "링크를 복사했어요. 보낼 곳에 붙여 넣어 주세요.";
  } catch {
    return "아래 링크를 길게 눌러 복사해 주세요.";
  }
}

function ResultShareLine({ catalogId, content, ownerName }: { catalogId: string; content: ResultShareContent; ownerName?: string }) {
  const [state, setState] = useState<"idle" | "creating" | "shared" | "revoking" | "revoked" | "failed" | "login">("idle");
  const [share, setShare] = useState<CreatedShare | null>(null);
  const [notice, setNotice] = useState("");

  async function create() {
    if (state === "creating") return;
    setState("creating"); setNotice("");
    try {
      const excerptBody = String(content.excerpt?.body || "").trim();
      const response = await authFetch("/api/fortune/result-share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          catalogId,
          summary: String(content.summary || "").trim(),
          excerpt: excerptBody ? { heading: String(content.excerpt?.heading || "").trim(), body: excerptBody } : null,
          redactTerms: [ownerName, ...(content.redactTerms || [])].map((term) => String(term || "").trim()).filter(Boolean),
        }),
      });
      if (response.status === 401) { setState("login"); return; }
      const payload = await response.json().catch(() => null) as (CreatedShare & { ok?: boolean; message?: string }) | null;
      if (!response.ok || !payload?.shareUrl) {
        setNotice(payload?.message || "공유 링크를 만들지 못했어요. 잠시 후 다시 눌러 주세요.");
        setState("failed");
        return;
      }
      const created = { shareId: payload.shareId, shareUrl: payload.shareUrl, title: payload.title, shareText: payload.shareText };
      setShare(created);
      setState("shared");
      setNotice(await deliverShare(created));
    } catch {
      setNotice("공유 링크를 만들지 못했어요. 잠시 후 다시 눌러 주세요.");
      setState("failed");
    }
  }

  async function revoke() {
    if (!share || state === "revoking") return;
    setState("revoking");
    try {
      const response = await authFetch(`/api/fortune/result-share/${encodeURIComponent(share.shareId)}/revoke`, { method: "POST" });
      if (!response.ok) throw new Error("revoke-failed");
      setShare(null);
      setState("revoked");
      setNotice("");
    } catch {
      setState("shared");
      setNotice("공유를 해제하지 못했어요. 다시 눌러 주세요.");
    }
  }

  if (state === "login") {
    return <p className={styles.saveLine} role="status">로그인한 뒤 결과를 공유할 수 있어요.</p>;
  }
  if ((state === "shared" || state === "revoking") && share) {
    return (
      <div className={styles.saveLine} data-result-share="shared">
        <span role="status" aria-live="polite">{notice || "공유 링크를 만들었어요."} <a href={share.shareUrl} target="_blank" rel="noopener noreferrer">{share.shareUrl.replace(/^https?:\/\//, "")}</a></span>
        <button type="button" className={styles.saveButton} onClick={() => void deliverShare(share).then(setNotice)}>다시 보내기</button>
        <button type="button" className={styles.laterButton} onClick={() => void revoke()} disabled={state === "revoking"}>
          {state === "revoking" ? "해제 중" : "공유 해제"}
        </button>
      </div>
    );
  }
  return (
    <p className={styles.saveLine} data-result-share={state}>
      <span role="status" aria-live="polite">
        {state === "revoked" ? "공유를 해제했어요. 링크를 열어도 내용이 보이지 않아요."
          : state === "failed" ? notice
            : "이름·생년월일은 빼고 요약 한 줄과 일부만 보여 줘요."}
      </span>
      <button type="button" className={styles.saveButton} onClick={() => void create()} disabled={state === "creating"}>
        {state === "creating" ? "링크 만드는 중" : "결과 공유"}
      </button>
    </p>
  );
}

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

type CatalogCopy = { catalog: {
  items: Record<string, { title?: string; hook?: string; world?: string }>;
  nextStep?: { dismiss?: string; reasons?: Record<string, string> };
} };
const ITEMS = (koCatalog as CatalogCopy).catalog.items;
const NEXT_COPY = (koCatalog as CatalogCopy).catalog.nextStep || {};

// 홈 고민 칩이 남긴 값(app/_entry/ConcernPicker.tsx 와 같은 키)과 이 기기에서 닫은 추천 상품.
const CONCERN_KEY = "cd:home-concern";
const DISMISSED_KEY = "cd:result-next-dismissed";
const DISMISSED_LIMIT = 24;
const SERVER_INPUTS = "server";
const subscribeNever = () => () => {};

function readDismissedIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(DISMISSED_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string" && /^[a-z0-9-]{1,64}$/.test(id)).slice(-DISMISSED_LIMIT)
      : [];
  } catch {
    return [];
  }
}

/** 추천 보정에 쓰는 기기 정보. 문자열로 돌려 useSyncExternalStore 가 값으로 비교하게 한다. */
function readNextInputs(): string {
  let concern = "";
  try { concern = normalizeConcern(window.sessionStorage.getItem(CONCERN_KEY)) || ""; } catch { /* 저장소를 못 읽으면 고민 없이 고른다 */ }
  return JSON.stringify({ concern, dismissedIds: readDismissedIds() });
}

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

export default function ResultNextSteps({ catalogId, profileDraft, shareContent, className }: {
  /** 지금 결과의 상품(lib/catalog/product-catalog.mjs 의 id). 추천에서 뺀다. */
  catalogId: string;
  /** 결과 화면이 가진 출생 정보. 없으면 저장 줄을 보이지 않는다. */
  profileDraft?: ResultProfileDraft | null;
  /** 결과 공유에 쓸 요약·발췌. 요약이 없으면 "결과 공유" 줄을 보이지 않는다. */
  shareContent?: ResultShareContent | null;
  className?: string;
}) {
  // 서버·하이드레이션에서는 SERVER_INPUTS(옵션 없는 기본 카드), 그 뒤에 기기 정보로 다시 고른다.
  const inputs = useSyncExternalStore(subscribeNever, readNextInputs, () => SERVER_INPUTS);
  const [closed, setClosed] = useState(false);
  const tracked = useRef(false);
  const ready = inputs !== SERVER_INPUTS;
  // seenIds: 이미 본 상품을 알려 주는 로컬 정보가 아직 없어 비워 둔다(새 API 호출을 만들지 않는다).
  const pick = pickNextRecommendation(catalogId, ready ? JSON.parse(inputs) as { concern: string; dismissedIds: string[] } : undefined);
  const next = closed ? null : pick?.item || null;
  const nextId = next?.id || "";
  const reasonKey = pick?.reasonKey || "";
  useEffect(() => {
    if (!ready || !nextId || tracked.current) return;
    tracked.current = true;
    try {
      trackEvent("result_next_view", { from_item: catalogId, to_item: nextId, reason: reasonKey });
    } catch {
      // 계측 실패는 화면에 영향을 주지 않는다.
    }
  }, [ready, catalogId, nextId, reasonKey]);
  const shareable = Boolean(String(shareContent?.summary || "").trim());
  if (!next && !shareable) return null;
  const copy = next ? ITEMS[next.id] || {} : {};
  const title = next ? copy.title || next.id : "";
  const reason = NEXT_COPY.reasons?.[reasonKey] || copy.hook || "";

  function dismiss(id: string) {
    try {
      window.localStorage.setItem(DISMISSED_KEY, JSON.stringify([...readDismissedIds().filter((item) => item !== id), id].slice(-DISMISSED_LIMIT)));
    } catch {
      // 저장하지 못해도 이번 화면에서는 숨긴다.
    }
    setClosed(true);
  }

  return (
    <section className={[styles.root, className].filter(Boolean).join(" ")} aria-label="다음에 볼 만한 상담" lang="ko" data-cd-no-trans data-result-next-steps={catalogId}>
      {shareable && shareContent ? <ResultShareLine catalogId={catalogId} content={shareContent} ownerName={profileDraft?.name} /> : null}
      {validDraft(profileDraft) ? <ProfileSaveLine draft={profileDraft} /> : null}
      {next ? (
        <>
          <p className={styles.kicker}>이어서 보면 좋은 상담</p>
          <div className={styles.pick} data-cd-cross-sell={`/result/${catalogId}/`}>
            <a className={styles.card} href={catalogItemHref(next)} data-cd-catalog-id={next.id} data-cd-next-reason={reasonKey}>
              <span className={styles.title}>{title}</span>
              {reason ? <span className={styles.hook}>{reason}</span> : null}
              <span className={styles.cta}>자세히 보기</span>
            </a>
            <button type="button" className={styles.dismiss} aria-label={NEXT_COPY.dismiss} onClick={() => dismiss(next.id)}>
              <span aria-hidden="true">×</span>
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
