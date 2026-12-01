"use client";

import { reviewDayPillarLabel } from "@/js/review-public-contract.mjs";
import { Check, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getApiBaseUrl } from "../../_lib/api-config";
import { adminFetch, describeAdminError, type AdminErrorView } from "../_lib/admin-api";
import { normalizeReviewSocialProof, REVIEW_SOCIAL_CHANNELS } from "@/js/review-sharing.mjs";
import { type ReviewRewardPolicy } from "../../components/ReviewRewardBanner";
import { reviewRewardLabel } from "@/js/review-reward-copy.mjs";
import AdminErrorState from "../_components/AdminErrorState";
import { ADMIN_CARD, ADMIN_INPUT, ADMIN_TOOLBAR, adminButton, adminChip } from "../_components/ui";

type ReviewStatus = "pending" | "approved" | "rejected" | "hidden";
type TabValue = ReviewStatus | "all" | "create";

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ListResponse {
  items?: ReviewItem[];
  counts?: Record<string, number>;
  pagination?: PaginationInfo;
}

interface ReviewItem {
  id: string;
  userId: string;
  authorName: string;
  authorImage: string;
  productId: string;
  productName: string;
  featureKey: string;
  orderId: string;
  rating: number;
  title: string;
  body: string;
  locale: string;
  status: ReviewStatus;
  isVerifiedPurchase: boolean;
  createdByAdmin: boolean;
  autoFlagReasons: string[];
  adminNote: string;
  reviewedBy: string;
  socialProof?: { platform: string; url: string; disclosed: boolean };
  rewardMailState?: string;
  publicDisplay?: {authorName: string; dayPillar: string};
  publicationState?: string;
  publicConsent: boolean;
  privacyHold: boolean;
  reviewReward?: { granted: boolean; amount: number; grantedAt?: string | null };
  approvedAt?: string | null;
  displayedAt?: string | null;
  createdAt?: string | null;
}

interface ProductOption {
  productId: string;
  name: string;
  total: number;
  average: number;
}

interface SeedForm {
  productId: string;
  userId: string;
  authorName: string;
  authorImage: string;
  rating: number;
  title: string;
  body: string;
  displayedAt: string;
  status: Extract<ReviewStatus, "approved" | "pending">;
}

const STATUS_TABS: Array<{ value: TabValue; label: string }> = [
  { value: "pending", label: "검수 대기" },
  { value: "approved", label: "승인 완료" },
  { value: "rejected", label: "반려" },
  { value: "all", label: "전체" },
  { value: "create", label: "리뷰 생성" },
];

const FLAG_LABELS: Record<string, string> = {
  profanity: "욕설",
  advertising: "광고",
  personal_info: "개인정보",
  spam: "도배",
  competitor: "타 서비스",
  false_purchase_claim: "허위 구매",
};

const EMPTY_SEED: SeedForm = {
  productId: "",
  userId: "",
  authorName: "",
  authorImage: "",
  rating: 5,
  title: "",
  body: "",
  displayedAt: "",
  status: "approved",
};

// 톤·크기·포커스는 app/admin/_components/ui.ts 와 styles/admin-yehwa.css 한 곳에서 정한다.
// 함수 이름을 그대로 두어 호출부는 건드리지 않는다.
function commandButtonClass(tone: "neutral" | "primary" | "success" | "warn" | "danger" = "neutral"): string {
  return adminButton(tone);
}

interface RewardOutcome {
  granted?: boolean;
  idempotent?: boolean;
  amount?: number;
  reason?: string;
}

const REWARD_SKIP_LABELS: Record<string, string> = {
  SOCIAL_REVIEW_UNVERIFIED: "SNS 게시글과 보상 참여 표시를 확인한 후 다시 지급해 주세요.",
  ADMIN_SEEDED_REVIEW: "관리자가 직접 작성한 리뷰입니다.",
  NO_AUTHOR_ACCOUNT: "작성자 계정이 연결되어 있지 않습니다.",
  TARGET_USER_NOT_FOUND: "작성자 계정을 찾을 수 없습니다.",
  TARGET_USER_WITHDRAWN: "탈퇴한 계정입니다.",
};

function statusBadgeClass(status?: ReviewStatus): string {
  if (status === "approved") return "border-emerald-700 bg-emerald-950 text-emerald-200";
  if (status === "pending") return "border-amber-700 bg-amber-950 text-amber-200";
  if (status === "rejected") return "border-rose-700 bg-rose-950 text-rose-200";
  if (status === "hidden") return "border-slate-700 bg-slate-900 text-slate-400";
  return "border-slate-700 bg-slate-900 text-slate-400";
}

// 승인 응답의 reward 필드를 사람이 읽는 한 문장으로 바꾼다. 지급 실패가 승인을 막지 않으므로
// (worker/lib/review-reward.js) 여기서 알리지 않으면 관리자가 누락을 영영 모른다.
function describeRewardOutcome(raw: unknown): string {
  const reward = raw as RewardOutcome | undefined;
  if (!reward) return "";
  if (reward.granted) {
    if (reward.idempotent) return " 보상은 이미 지급된 건이라 추가 지급은 없습니다.";
    return ` 작성자에게 월정석 ${reward.amount || 0}개를 지급했습니다.`;
  }
  const reason = REWARD_SKIP_LABELS[String(reward.reason || "")];
  return reason ? ` 보상은 지급하지 않았습니다 — ${reason}` : " 보상 지급에 실패했습니다. 다시 승인 처리하면 재시도합니다.";
}

function statusLabel(status?: ReviewStatus): string {
  if (status === "approved") return "승인";
  if (status === "pending") return "대기";
  if (status === "rejected") return "반려";
  if (status === "hidden") return "숨김";
  return "-";
}

function formatDate(value?: string | null): string {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" });
}

function toDateTimeLocalValue(value?: string | null): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const offsetMs = parsed.getTime() - parsed.getTimezoneOffset() * 60000;
  return new Date(offsetMs).toISOString().slice(0, 16);
}

function StarPicker({ value, onChange }: { value: number; onChange: (next: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          aria-label={`별점 ${star}점`}
          className={`text-xl leading-none transition-colors ${star <= value ? "text-amber-300" : "text-slate-600 hover:text-slate-400"}`}
        >
          ★
        </button>
      ))}
      <span className="ml-2 text-xs text-slate-400">{value}.0</span>
    </div>
  );
}

export default function AdminReviewsPage() {
  const apiBase = useMemo(() => getApiBaseUrl(), []);
  // 상품 목록만 공개 라우트라 직접 fetch 한다 — 401 이 날 수 없는 경로에 관리자 인증·리다이렉트를 붙일 이유가 없다.
  const productsEndpoint = `${apiBase || ""}/api/reviews/products`;

  const [rewardPolicy, setRewardPolicy] = useState<ReviewRewardPolicy | null>(null);
  const [activeTab, setActiveTab] = useState<TabValue>("pending");
  const [productFilter, setProductFilter] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<ReviewItem | null>(null);
  const [seed, setSeed] = useState<SeedForm>(EMPTY_SEED);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorView, setErrorView] = useState<AdminErrorView | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch(productsEndpoint, { method: "GET", cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return;
      setProducts(Array.isArray(data?.items) ? data.items : []);
      setRewardPolicy(data?.rewardPolicy || null);
    } catch {
      setProducts([]);
    }
  }, [productsEndpoint]);

  const loadList = useCallback(async () => {
    if (activeTab === "create") return;

    setLoading(true);
    setErrorView(null);
    try {
      const params = new URLSearchParams();
      if (activeTab !== "all") params.set("status", activeTab);
      if (productFilter) params.set("productId", productFilter);
      if (flaggedOnly) params.set("flagged", "1");
      params.set("page", String(page));

      const data = await adminFetch<ListResponse>(`/api/admin/reviews?${params.toString()}`);
      setItems(Array.isArray(data?.items) ? data.items : []);
      setCounts(data?.counts && typeof data.counts === "object" ? data.counts : {});
      setPagination(data?.pagination ?? null);
    } catch (caught) {
      setErrorView(describeAdminError(caught, "리뷰 목록을 불러오지 못했습니다."));
    } finally {
      setLoading(false);
    }
  }, [activeTab, flaggedOnly, page, productFilter]);

  useEffect(() => { void loadProducts(); }, [loadProducts]);
  useEffect(() => { void loadList(); }, [loadList]);

  const selected = useMemo(() => items.find((item) => item.id === selectedId) || null, [items, selectedId]);

  useEffect(() => {
    setDraft(selected ? { ...selected } : null);
  }, [selected]);

  const mutate = useCallback(async (path: string, method: string, payload?: unknown) => {
    setBusy(true);
    setErrorView(null);
    setMessage("");
    try {
      return await adminFetch<Record<string, unknown>>(path, { method, body: payload });
    } catch (caught) {
      setErrorView(describeAdminError(caught, "요청을 처리하지 못했습니다."));
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const updateStatus = useCallback(async (id: string, status: ReviewStatus, verifiedSocialUrl?: string) => {
    const result = await mutate(`/api/admin/reviews/${id}/status`, "POST", { status, verifiedSocialUrl });
    if (!result) return;
    const item = result.item as ReviewItem | undefined;
    const visibility = item?.publicationState === "published" ? " 공개 후기에 반영됐습니다." : item?.publicationState === "privacy_hold" ? " 개인정보 보호 확인 전까지 비공개입니다." : item?.publicationState === "consent_required" ? " 작성자의 공개 동의가 없어 비공개입니다." : " 공개되지 않습니다.";
    setMessage(`리뷰를 ${statusLabel(status)} 처리했습니다.${visibility}${describeRewardOutcome(result.reward)}`);
    await loadList();
  }, [loadList, mutate]);

  const saveDraft = useCallback(async () => {
    if (!draft) return;
    const result = await mutate(`/api/admin/reviews/${draft.id}`, "PATCH", {
      rating: draft.rating,
      title: draft.title,
      body: draft.body,
      authorName: draft.authorName,
      authorImage: draft.authorImage,
      adminNote: draft.adminNote,
      productId: draft.productId,
      displayedAt: draft.displayedAt || undefined,
    });
    if (!result) return;
    setMessage("리뷰를 저장했습니다.");
    await loadList();
  }, [draft, loadList, mutate]);

  const removeReview = useCallback(async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm("이 리뷰를 삭제할까요? 되돌릴 수 없습니다.")) return;
    const result = await mutate(`/api/admin/reviews/${id}`, "DELETE");
    if (!result) return;
    setSelectedId("");
    setMessage("리뷰를 삭제했습니다.");
    await loadList();
  }, [loadList, mutate]);

  const createSeedReview = useCallback(async () => {
    if (!seed.productId) {
      setErrorView({ message: "상품을 선택해 주세요.", retryable: false, diagnostic: "" });
      return;
    }
    if (!seed.userId.trim() && !seed.authorName.trim()) {
      setErrorView({ message: "사용자 ID 또는 닉네임 중 하나는 입력해야 합니다.", retryable: false, diagnostic: "" });
      return;
    }
    if (seed.body.trim().length < 10) {
      setErrorView({ message: "리뷰 내용을 10자 이상 입력해 주세요.", retryable: false, diagnostic: "" });
      return;
    }

    const result = await mutate("/api/admin/reviews", "POST", {
      productId: seed.productId,
      userId: seed.userId.trim(),
      authorName: seed.authorName.trim(),
      authorImage: seed.authorImage.trim(),
      rating: seed.rating,
      title: seed.title.trim(),
      body: seed.body.trim(),
      status: seed.status,
      displayedAt: seed.displayedAt ? new Date(seed.displayedAt).toISOString() : undefined,
    });
    if (!result) return;

    setMessage("관리자 리뷰를 생성했습니다.");
    setSeed((prev) => ({ ...EMPTY_SEED, productId: prev.productId, status: prev.status }));
    await loadProducts();
  }, [loadProducts, mutate, seed]);

  return (
    <main className="min-h-screen">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[380px_1fr]">
        <aside className="border-b border-slate-800 bg-[#10121b] lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <div>
              <h1 className="text-base font-semibold">리뷰 관리</h1>
              <p className="text-xs text-slate-400">
                검수 대기 {counts.pending || 0} · 승인 {counts.approved || 0} · 반려 {counts.rejected || 0}
              </p>
            </div>
          </div>

          <div className="space-y-3 border-b border-slate-800 p-4">
            <div className="grid grid-cols-3 gap-2">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => { setActiveTab(tab.value); setSelectedId(""); setPage(1); }}
                  className={adminChip(activeTab === tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "create" ? null : (
              <>
                <select
                  value={productFilter}
                  onChange={(event) => { setProductFilter(event.target.value); setPage(1); }}
                  aria-label="상품 필터"
                  className={ADMIN_INPUT}
                >
                  <option value="">모든 상품</option>
                  {products.map((product) => (
                    <option key={product.productId} value={product.productId}>
                      {product.name} ({product.total})
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={flaggedOnly}
                    onChange={(event) => { setFlaggedOnly(event.target.checked); setPage(1); }}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-950"
                  />
                  자동 필터에 걸린 리뷰만 보기
                </label>
                <button type="button" onClick={() => { void loadList(); }} disabled={loading} className={commandButtonClass()}>
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  새로고침
                </button>
              </>
            )}
          </div>

          {activeTab === "create" ? (
            <div className="p-4 text-xs leading-5 text-slate-400">
              오른쪽 폼에서 초기 운영용 리뷰를 생성할 수 있습니다. 생성된 리뷰는 관리자 화면에서만
              &quot;관리자 작성&quot;으로 표시되고, 구매 인증 배지는 붙지 않습니다.
            </div>
          ) : (
            <div className="max-h-[calc(100vh-260px)] overflow-y-auto">
              {loading ? (
                <div className="p-4 text-sm text-slate-400">불러오는 중...</div>
              ) : errorView ? (
                <div className="p-4">
                  <AdminErrorState view={errorView} onRetry={() => { void loadList(); }} retrying={loading} />
                </div>
              ) : items.length === 0 ? (
                <div className="p-4 text-sm text-slate-400">리뷰가 없습니다.</div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full px-4 py-3 text-left hover:bg-slate-900 ${selectedId === item.id ? "bg-slate-900" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-medium text-slate-100">{item.authorName}</p>
                        <span className={`shrink-0 rounded-lg border px-2 py-0.5 text-[11px] ${statusBadgeClass(item.status)}`}>
                          {statusLabel(item.status)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-400">
                        <span className="text-amber-300">{"★".repeat(item.rating)}</span> · {item.productName}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.title || item.body}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className="text-[11px] text-slate-600">{formatDate(item.createdAt)}</span>
                        {item.createdByAdmin ? (
                          <span className="rounded border border-sky-800 bg-sky-950 px-1.5 py-0.5 text-[10px] text-sky-200">관리자 작성</span>
                        ) : null}
                        {item.isVerifiedPurchase ? (
                          <span className="rounded border border-emerald-800 bg-emerald-950 px-1.5 py-0.5 text-[10px] text-emerald-200">구매 인증</span>
                        ) : null}
                        {item.reviewReward?.granted ? (
                          <span className="rounded border border-violet-800 bg-violet-950 px-1.5 py-0.5 text-[10px] text-violet-200">월정석 {item.reviewReward.amount} 지급</span>
                        ) : null}
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] ${item.publicConsent ? "border-cyan-800 bg-cyan-950 text-cyan-200" : "border-slate-700 bg-slate-900 text-slate-400"}`}>{item.publicConsent ? "익명 공개 동의" : "서비스 내 비공개"}</span>
                        {item.privacyHold ? <span className="rounded border border-rose-800 bg-rose-950 px-1.5 py-0.5 text-[10px] text-rose-200">개인정보 보호 보류</span> : null}
                        {item.autoFlagReasons.map((flag) => (
                          <span key={flag} className="rounded border border-rose-800 bg-rose-950 px-1.5 py-0.5 text-[10px] text-rose-200">
                            🚩 {FLAG_LABELS[flag] || flag}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {pagination && pagination.totalPages > 1 ? (
                <div className="flex items-center justify-between gap-2 border-t border-slate-800 p-3">
                  <button
                    type="button"
                    aria-label="이전 페이지"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className={adminButton("neutral", { size: "sm" })}
                  >
                    이전
                  </button>
                  <span className="text-[11px] text-slate-500">{pagination.page} / {pagination.totalPages} · 총 {pagination.total}건</span>
                  <button
                    type="button"
                    aria-label="다음 페이지"
                    disabled={page >= pagination.totalPages || loading}
                    onClick={() => setPage((prev) => prev + 1)}
                    className={adminButton("neutral", { size: "sm" })}
                  >
                    다음
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </aside>

        <section className="min-w-0">
          <div className={ADMIN_TOOLBAR}>
            <p className="text-xs text-slate-400">
              {activeTab === "create"
                ? "리뷰 생성 — 초기 운영용 시딩"
                : selected
                  ? `${selected.productName} · ${selected.authorName}`
                  : "왼쪽에서 리뷰를 선택하세요"}
            </p>
            {message ? <p className="mt-2 text-xs text-sky-200">{message}</p> : null}
            {/* 변경 실패는 자동 재시도하지 않는다(삭제가 이 경로에 있다) — 안내만 한다. */}
            {errorView ? <div className="mt-2"><AdminErrorState view={errorView} compact /></div> : null}
          </div>

          {activeTab === "create" ? (
            <div className="mx-auto max-w-3xl space-y-4 p-4">
              <div className="rounded-xl border border-slate-800 bg-[#13131f] p-4 text-xs leading-5 text-slate-400">
                관리자가 생성한 리뷰는 <span className="text-slate-200">구매 인증 배지가 붙지 않습니다</span>.
                구매 인증은 실제 결제·이용 기록이 있는 리뷰에만 표시되는 사실 정보이기 때문입니다.
                일반 사용자 화면에서는 다른 리뷰와 동일한 카드로 노출됩니다.
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300" htmlFor="seed-product">상품</label>
                <select
                  id="seed-product"
                  value={seed.productId}
                  onChange={(event) => setSeed((prev) => ({ ...prev, productId: event.target.value }))}
                  className={ADMIN_INPUT}
                >
                  <option value="">상품을 선택하세요</option>
                  {products.map((product) => (
                    <option key={product.productId} value={product.productId}>
                      {product.name} (현재 {product.total}개 · 평균 {product.average || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300" htmlFor="seed-user">사용자 ID (선택)</label>
                  <input
                    id="seed-user"
                    value={seed.userId}
                    onChange={(event) => setSeed((prev) => ({ ...prev, userId: event.target.value }))}
                    placeholder="24자리 ObjectId"
                    className={ADMIN_INPUT}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300" htmlFor="seed-nickname">닉네임</label>
                  <input
                    id="seed-nickname"
                    value={seed.authorName}
                    onChange={(event) => setSeed((prev) => ({ ...prev, authorName: event.target.value }))}
                    placeholder="행복한별"
                    className={ADMIN_INPUT}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300" htmlFor="seed-image">프로필 이미지 URL (선택)</label>
                <input
                  id="seed-image"
                  value={seed.authorImage}
                  onChange={(event) => setSeed((prev) => ({ ...prev, authorImage: event.target.value }))}
                  placeholder="https://..."
                  className={ADMIN_INPUT}
                />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-slate-300">평점</span>
                <StarPicker value={seed.rating} onChange={(rating) => setSeed((prev) => ({ ...prev, rating }))} />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300" htmlFor="seed-title">리뷰 제목 (선택)</label>
                <input
                  id="seed-title"
                  value={seed.title}
                  onChange={(event) => setSeed((prev) => ({ ...prev, title: event.target.value }))}
                  maxLength={60}
                  className={ADMIN_INPUT}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300" htmlFor="seed-body">리뷰 내용</label>
                <textarea
                  id="seed-body"
                  value={seed.body}
                  onChange={(event) => setSeed((prev) => ({ ...prev, body: event.target.value }))}
                  rows={6}
                  maxLength={1000}
                  className={ADMIN_INPUT}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300" htmlFor="seed-date">작성 날짜 (선택)</label>
                  <input
                    id="seed-date"
                    type="datetime-local"
                    value={seed.displayedAt}
                    onChange={(event) => setSeed((prev) => ({ ...prev, displayedAt: event.target.value }))}
                    className={ADMIN_INPUT}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300" htmlFor="seed-status">공개 여부</label>
                  <select
                    id="seed-status"
                    value={seed.status}
                    onChange={(event) => setSeed((prev) => ({ ...prev, status: event.target.value as SeedForm["status"] }))}
                    className={ADMIN_INPUT}
                  >
                    <option value="approved">즉시 공개</option>
                    <option value="pending">검수 상태</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
                <button type="button" onClick={() => { void createSeedReview(); }} disabled={busy} className={commandButtonClass("primary")}>
                  <Plus className="h-4 w-4" />
                  리뷰 생성
                </button>
                <button type="button" onClick={() => setSeed(EMPTY_SEED)} disabled={busy} className={commandButtonClass()}>
                  초기화
                </button>
              </div>
            </div>
          ) : !draft ? (
            <div className="p-6 text-sm text-slate-400">
              <p>왼쪽 목록에서 검수할 리뷰를 선택하세요.</p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {reviewRewardLabel(rewardPolicy)}. 승인 건별 지급이며 계정·상품별 참여 횟수 제한은 없습니다. 낮은 별점이나 아쉬운 의견도 동일한 기준으로 검토해 주세요.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-4 p-4">
              <div className="rounded-xl border border-slate-800 bg-[#13131f] p-4 text-xs leading-5 text-slate-400">
                {draft.rewardMailState && <p>보상 안내 메일 · {({ pending: "발송 대기", sending: "발송 중", sent: "발송 완료", retry: "재시도 대기", no_email: "수신 주소 없음", needs_review: "발송 이력 확인 필요" } as Record<string, string>)[draft.rewardMailState]}</p>}
                <p>공개 작성자: {draft.publicDisplay?.authorName || "익명의 운세손님"} {reviewDayPillarLabel(draft.publicDisplay?.dayPillar)}</p>
                <p>작성자 ID: <span className="text-slate-200">{draft.userId || "(익명 시딩)"}</span></p>
                <p>featureKey: <span className="text-slate-200">{draft.featureKey || "-"}</span> · 주문: <span className="text-slate-200">{draft.orderId || "-"}</span></p>
                <p>작성일: <span className="text-slate-200">{formatDate(draft.createdAt)}</span> · 승인일: <span className="text-slate-200">{formatDate(draft.approvedAt)}</span></p>
                <p>구매 인증: <span className="text-slate-200">{draft.isVerifiedPurchase ? "예" : "아니오"}</span> · 관리자 작성: <span className="text-slate-200">{draft.createdByAdmin ? "예" : "아니오"}</span></p>
                <p>서비스 내 공개: <span className="text-slate-200">{draft.publicConsent ? "익명 공개 동의" : "비공개"}</span> · 개인정보 보호 보류: <span className="text-slate-200">{draft.privacyHold ? "예" : "아니오"}</span></p>
                {draft.autoFlagReasons.length ? (
                  <p className="mt-1 text-rose-300">
                    🚩 자동 필터: {draft.autoFlagReasons.map((flag) => FLAG_LABELS[flag] || flag).join(", ")}
                  </p>
                ) : null}
              </div>

              <div className={`${ADMIN_CARD} space-y-3 rounded-xl p-4 text-sm leading-6`}>
                <p>{reviewRewardLabel(rewardPolicy)}. 승인 건별 지급이며 작성 기한과 참여 횟수 제한은 없습니다. 낮은 별점이나 아쉬운 의견도 동일한 기준으로 검토해 주세요.</p>
                {draft.socialProof?.url && <>
                  <p>SNS: {REVIEW_SOCIAL_CHANNELS.find((channel) => channel.id === draft.socialProof?.platform)?.label || draft.socialProof.platform}</p>
                  {normalizeReviewSocialProof(draft.socialProof.platform, draft.socialProof.url) && <a href={draft.socialProof.url} target="_blank" rel="noopener noreferrer" className={adminButton("neutral", { size: "lg" })}>후기 게시글 확인하기</a>}
                  <p>보상 참여 표시: {draft.socialProof.disclosed ? "작성자 확인 완료 · 게시글에서 확인해 주세요" : "미확인"}</p>
                </>}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300" htmlFor="edit-product">상품</label>
                <select
                  id="edit-product"
                  value={draft.productId}
                  onChange={(event) => setDraft((prev) => (prev ? { ...prev, productId: event.target.value } : prev))}
                  className={ADMIN_INPUT}
                >
                  {products.map((product) => (
                    <option key={product.productId} value={product.productId}>{product.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300" htmlFor="edit-author">닉네임</label>
                  <input
                    id="edit-author"
                    value={draft.authorName}
                    onChange={(event) => setDraft((prev) => (prev ? { ...prev, authorName: event.target.value } : prev))}
                    className={ADMIN_INPUT}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300" htmlFor="edit-date">노출 날짜</label>
                  <input
                    id="edit-date"
                    type="datetime-local"
                    value={toDateTimeLocalValue(draft.displayedAt)}
                    onChange={(event) => setDraft((prev) => (prev ? { ...prev, displayedAt: event.target.value ? new Date(event.target.value).toISOString() : "" } : prev))}
                    className={ADMIN_INPUT}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-slate-300">평점</span>
                <StarPicker value={draft.rating} onChange={(rating) => setDraft((prev) => (prev ? { ...prev, rating } : prev))} />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300" htmlFor="edit-title">제목</label>
                <input
                  id="edit-title"
                  value={draft.title}
                  onChange={(event) => setDraft((prev) => (prev ? { ...prev, title: event.target.value } : prev))}
                  maxLength={60}
                  className={ADMIN_INPUT}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300" htmlFor="edit-body">내용</label>
                <textarea
                  id="edit-body"
                  value={draft.body}
                  onChange={(event) => setDraft((prev) => (prev ? { ...prev, body: event.target.value } : prev))}
                  rows={8}
                  maxLength={1000}
                  className={ADMIN_INPUT}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300" htmlFor="edit-note">검수 메모 (관리자 전용)</label>
                <textarea
                  id="edit-note"
                  value={draft.adminNote}
                  onChange={(event) => setDraft((prev) => (prev ? { ...prev, adminNote: event.target.value } : prev))}
                  rows={2}
                  maxLength={500}
                  className={ADMIN_INPUT}
                />
              </div>

              <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
                <button type="button" onClick={() => { void saveDraft(); }} disabled={busy} className={commandButtonClass("primary")}>
                  <Save className="h-4 w-4" />
                  저장
                </button>
                <button
                  type="button"
                  onClick={() => { void updateStatus(draft.id, "approved", draft.socialProof?.url); }}
                  disabled={busy || (draft.status === "approved" && (draft.reviewReward?.granted || draft.createdByAdmin))}
                  className={adminButton("success", { size: "lg" })}
                >
                  <Check className="h-4 w-4" />
                  {draft.createdByAdmin || draft.reviewReward?.granted ? "공개 승인하기" : draft.socialProof?.url ? "SNS 게시글 확인 완료 · 승인하고 지급" : draft.status === "approved" ? "월정석 지급 재시도" : "승인하고 월정석 지급"}
                </button>
                <button
                  type="button"
                  onClick={() => { void updateStatus(draft.id, "rejected"); }}
                  disabled={busy || draft.status === "rejected"}
                  className={commandButtonClass("warn")}
                >
                  <X className="h-4 w-4" />
                  반려
                </button>
                <button type="button" onClick={() => { void removeReview(draft.id); }} disabled={busy} className={commandButtonClass("danger")}>
                  <Trash2 className="h-4 w-4" />
                  삭제
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
