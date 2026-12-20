"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { trackEvent } from "@/lib/analytics";
import type { PaymentLoadingProps } from "./common/PaymentLoading";
import LoadingProgressMotion, {
  type LoadingMotionPhase,
  type LoadingMotionTone,
} from "./common/LoadingProgressMotion";
import { PaymentPigVisual } from "./common/PaymentPigVisual";
import { isPaymentReturnDocument } from "../_lib/payment-return-document";
import {
  paymentFailureStageCopy,
  paymentStageForbidsRepay,
  type PaymentFailureStage,
} from "../_lib/payment-failure-stage";

type PaymentLoadingVariant = NonNullable<PaymentLoadingProps["variant"]>;
type LoadingStage = "pg_processing" | "result_loading" | "access_check";
type PaymentType = "subscription" | "single" | "pass";
type PaymentProcessingAction = {
  label: string;
  onClick: () => void;
};

const PAYMENT_LOADING_LOCALES = ["ko", "en", "ja", "zh-CN", "zh-TW", "vi", "hi", "es", "fr", "de", "nl", "ms"] as const;
type LoadingLocale = (typeof PAYMENT_LOADING_LOCALES)[number];
type LoadingMessage = { title: string; sub: string };

function normalizeLoadingLocale(value?: string | null): LoadingLocale {
  const normalized = String(value || "").trim().replace("_", "-").toLowerCase();
  if (normalized === "zh" || normalized === "zh-cn" || normalized === "zh-hans") return "zh-CN";
  if (normalized === "zh-tw" || normalized === "zh-hant" || normalized === "zh-hk" || normalized === "zh-mo") return "zh-TW";
  if (normalized === "vi-vn") return "vi";
  return PAYMENT_LOADING_LOCALES.find((locale) => locale.toLowerCase() === normalized) || "ko";
}

function getCurrentLoadingLocale(): LoadingLocale {
  if (typeof window === "undefined") return "ko";
  try {
    const runtimeLang = (window as typeof window & { cdGetCurrentLanguage?: () => string }).cdGetCurrentLanguage?.();
    if (runtimeLang) return normalizeLoadingLocale(runtimeLang);
  } catch {}
  try {
    const params = new URLSearchParams(window.location.search || "");
    const fromQuery = params.get("lang");
    if (fromQuery) return normalizeLoadingLocale(fromQuery);
  } catch {}
  try {
    const fromStorage = window.localStorage.getItem("cd_lang");
    if (fromStorage) return normalizeLoadingLocale(fromStorage);
  } catch {}
  try {
    const match = document.cookie.match(/(?:^|;\s*)cd_locale=([^;]+)/);
    if (match?.[1]) return normalizeLoadingLocale(decodeURIComponent(match[1]));
  } catch {}
  return "ko";
}

const PAYMENT_OVERLAY_FALLBACK_COPY: Record<LoadingLocale, { title: string; sub: string }> = {
  ko: { title: "결제 확인 화면을 여는 중입니다.", sub: "창을 닫지 말고 잠시만 기다려 주세요." },
  en: { title: "Opening the payment check screen.", sub: "Please don't close this window — it will only take a moment." },
  ja: { title: "決済確認画面を開いています。", sub: "ウィンドウを閉じずに少々お待ちください。" },
  "zh-CN": { title: "正在打开支付确认画面。", sub: "请勿关闭窗口，请稍候片刻。" },
  "zh-TW": { title: "正在開啟付款確認畫面。", sub: "請勿關閉視窗，請稍候片刻。" },
  vi: { title: "Đang mở màn hình xác nhận thanh toán.", sub: "Vui lòng không đóng cửa sổ này, chỉ mất một chút thời gian." },
  hi: { title: "भुगतान पुष्टि स्क्रीन खोली जा रही है.", sub: "कृपया विंडो बंद न करें, बस थोड़ी देर लगेगी." },
  es: { title: "Abriendo la pantalla de confirmación de pago.", sub: "No cierres esta ventana, solo tomará un momento." },
  fr: { title: "Ouverture de l'écran de confirmation du paiement.", sub: "Veuillez ne pas fermer cette fenêtre, cela ne prendra qu'un instant." },
  de: { title: "Der Zahlungsbestätigungsbildschirm wird geöffnet.", sub: "Bitte schließe dieses Fenster nicht, es dauert nur einen Moment." },
  nl: { title: "Het betaalbevestigingsscherm wordt geopend.", sub: "Sluit dit venster niet, het duurt maar even." },
  ms: { title: "Membuka skrin pengesahan bayaran.", sub: "Sila jangan tutup tetingkap ini, ia hanya mengambil masa sebentar." },
};

function PaymentOverlayFallback() {
  const copy = PAYMENT_OVERLAY_FALLBACK_COPY[getCurrentLoadingLocale()] || PAYMENT_OVERLAY_FALLBACK_COPY.ko;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[2147483001] flex items-end justify-center bg-slate-950/62 px-0 backdrop-blur-sm sm:items-center sm:px-4"
    >
      <div
        className="w-full rounded-t-[8px] border border-white/15 bg-slate-950/92 p-5 text-white shadow-[0_18px_60px_rgba(2,6,23,.5)] sm:max-w-[420px] sm:rounded-[8px]"
        style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" />
        <p className="m-0 text-sm font-black">{copy.title}</p>
        <p className="mt-2 text-xs font-semibold leading-relaxed text-slate-300">
          {copy.sub}
        </p>
      </div>
    </div>
  );
}

const DeferredPaymentProcessingOverlay = dynamic<PaymentLoadingProps>(
  () => import("./PaymentProcessingOverlay"),
  {
    ssr: false,
    loading: () => <PaymentOverlayFallback />,
  },
);

type PaymentProcessingContextValue = {
  isProcessing: boolean;
  isPaymentLoading: boolean;
  processingMessage: string;
  startProcessing: (message?: string, variant?: PaymentLoadingVariant) => void;
  stopProcessing: () => void;
  setProcessingMessage: (message: string) => void;
  setProcessingAction: (action: PaymentProcessingAction | null) => void;
  startPayment: (message?: string, variant?: PaymentLoadingVariant) => void;
  endPayment: () => void;
  setPaymentMessage: (message: string) => void;
};

type PaymentProcessingProviderProps = {
  children: React.ReactNode;
};

type PaidFeatureGateStatus =
  | "idle"
  | "opening"
  | "checkingEntitlement"
  | "hasEntitlement"
  | "noEntitlement"
  | "loadingProducts"
  | "readyToPay"
  | "paymentProcessing"
  | "paymentSuccess"
  | "paymentFailed"
  | "error"
  | "paymentPreparing"
  | "paymentWindowOpen"
  | "savingUnlock"
  | "unlockSaving"
  | "cancelled";

type PaidFeatureGateDetail = {
  featureId?: string;
  featureKey?: string;
  requestId?: string;
  title?: string;
  message?: string;
  status?: PaidFeatureGateStatus;
  cost?: number;
  paymentMode?: string;
  accessType?: string;
  accessMethod?: string;
  paymentMethod?: string;
  startedAt?: number;
  // 2026-12-19: 결제가 끝나지 않은 이유(취소·거절·결제 후 지연·결과 모름·결제 전 확인 실패). 있으면
  // 호출부 제목·문구 대신 단계 문구를 쓴다 — 취소가 "이용권 확인 실패"로 보이지 않게.
  paymentStage?: PaymentFailureStage | null;
};

type PaidFeatureGateState = Required<Pick<PaidFeatureGateDetail, "featureId" | "requestId" | "title" | "message">> & {
  open: boolean;
  status: PaidFeatureGateStatus;
  cost: number | null;
  seq: number;
  startedAt: number;
  paymentStage?: PaymentFailureStage | null;
};

type PaidFeatureGateContextValue = {
  state: PaidFeatureGateState;
  open: (detail: PaidFeatureGateDetail) => number;
  update: (detail: PaidFeatureGateDetail) => void;
  close: (requestId?: string) => void;
  preload: () => void;
};

const DEFAULT_PROCESSING_MESSAGE = "처리 중이에요\n잠시만 기다려 주세요";

const PAID_GATE_DEFAULT_TITLE = "결제/이용권 확인";
const ACCESS_CHECKING_MESSAGE = "이용권 확인 중이에요\n잠시만 기다려 주세요";
const PAID_GATE_DEFAULT_MESSAGE = ACCESS_CHECKING_MESSAGE;

type PaidGateCopy = { label: string; title: string; message: string };
type PaidGateUiCopy = {
  closeLabel: string;
  costPrefix: string;
  costSuffix: string;
  payAction: string;
  genericLabel: string;
  progressLabel: string;
  progressSteps: readonly [string, string, string];
};

const KOREAN_TEXT_PATTERN = /[가-힣]/;

const PAID_GATE_COPY: Record<PaidFeatureGateStatus, PaidGateCopy> = {
  idle: { label: "대기", title: PAID_GATE_DEFAULT_TITLE, message: PAID_GATE_DEFAULT_MESSAGE },
  opening: { label: "준비", title: "이용권 확인", message: ACCESS_CHECKING_MESSAGE },
  checkingEntitlement: { label: "확인 중", title: "이용권 확인", message: ACCESS_CHECKING_MESSAGE },
  hasEntitlement: { label: "이용 가능", title: "이용권 확인 완료", message: "이용권 확인이 끝났어요\n결과를 준비하고 있어요" },
  noEntitlement: { label: "결제 필요", title: PAID_GATE_DEFAULT_TITLE, message: "사용 가능한 이용권이 없어 결제가 필요합니다." },
  loadingProducts: { label: "확인 중", title: "이용권/결제 확인", message: ACCESS_CHECKING_MESSAGE },
  readyToPay: { label: "선택 대기", title: "결제 수단 선택", message: "이 콘텐츠를 열 수 있는 결제 수단을 선택해 주세요." },
  paymentProcessing: { label: "처리 중", title: "결제 처리 중", message: "결제 승인과 이용 권한을 확인하고 있어요\n창을 닫지 말아 주세요" },
  paymentSuccess: { label: "완료", title: "결제 확인 완료", message: "결제는 끝났어요\n이제 결과를 작성하고 있어요" },
  paymentFailed: { label: "실패", title: "결제 확인 실패", message: "결제를 완료하지 못했습니다. 다시 시도해 주세요." },
  // 🔴 `error` 는 네트워크 실패·결제 증빙 확인 실패까지 함께 받는 범용 상태다. 여기서 "이용권"을
  //    특정하면 카드로 결제를 끝낸 사용자에게 "이용권 확인 실패"가 뜬다(운명 찻집 실사고). 수단을
  //    특정하지 않는다 — en 카피("Please check your network and try again.")와 같은 태도다.
  error: { label: "오류", title: "확인 실패", message: "확인에 실패했습니다. 잠시 후 다시 시도해 주세요." },
  paymentPreparing: { label: "결제 준비", title: "단건 결제 준비 중", message: "주문 정보와 인증 흐름이 조용히 맞춰지고 있어요\n창을 닫지 말아 주세요" },
  paymentWindowOpen: { label: "결제 진행", title: "단건 결제 준비 중", message: "주문 정보와 인증 흐름이 조용히 맞춰지고 있어요\n창을 닫지 말아 주세요" },
  savingUnlock: { label: "저장 중", title: "이용 권한 저장 중", message: "결과 화면으로 이어지도록 이용 권한을 저장하고 있습니다." },
  unlockSaving: { label: "저장 중", title: "이용 권한 저장 중", message: "결과 화면으로 이어지도록 이용 권한을 저장하고 있습니다." },
  cancelled: { label: "취소됨", title: "결제를 취소했어요", message: "돈은 빠져나가지 않았어요.\n필요할 때 다시 결제할 수 있어요." },
};

const PAID_GATE_LOCALIZED_COPY: Record<Exclude<LoadingLocale, "ko">, Partial<Record<PaidFeatureGateStatus, PaidGateCopy>>> = {
  en: {
    idle: { label: "Waiting", title: "Payment/pass check", message: "Checking your pass." },
    opening: { label: "Preparing", title: "Checking your pass", message: "Checking your pass.\nPlease wait a moment." },
    checkingEntitlement: { label: "Checking", title: "Checking your pass", message: "Checking your pass.\nPlease wait a moment." },
    hasEntitlement: { label: "Available", title: "Pass confirmed", message: "Your pass has been confirmed.\nPreparing your result." },
    noEntitlement: { label: "Payment needed", title: "Payment/pass check", message: "No usable pass was found." },
    loadingProducts: { label: "Checking", title: "Payment/pass check", message: "Checking your pass.\nPlease wait a moment." },
    readyToPay: { label: "Choose payment", title: "Choose a payment method", message: "Select a payment method to open this content." },
    paymentProcessing: { label: "Processing", title: "Processing payment", message: "Confirming your payment and access.\nPlease don't close this window." },
    paymentSuccess: { label: "Complete", title: "Payment confirmed", message: "Your payment is done.\nWe are now writing your result." },
    paymentFailed: { label: "Failed", title: "Payment check failed", message: "Payment could not be completed." },
    error: { label: "Error", title: "Check failed", message: "Please check your network and try again." },
    paymentPreparing: { label: "Preparing", title: "Preparing your payment", message: "Setting up your order and verification.\nPlease don't close this window." },
    paymentWindowOpen: { label: "In progress", title: "Preparing your payment", message: "Setting up your order and verification.\nPlease don't close this window." },
    savingUnlock: { label: "Saving", title: "Saving your access", message: "Saving your access so we can show your result." },
    unlockSaving: { label: "Saving", title: "Saving your access", message: "Saving your access so we can show your result." },
    cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like." },
  },
  ja: {
    idle: { label: "待機中", title: "決済・利用券の確認", message: "利用券を確認しています。" },
    opening: { label: "準備中", title: "利用券を確認しています", message: "利用券を確認しています。\n少々お待ちください。" },
    checkingEntitlement: { label: "確認中", title: "利用券を確認しています", message: "利用券を確認しています。\n少々お待ちください。" },
    hasEntitlement: { label: "利用可能", title: "利用券の確認が完了しました", message: "利用券の確認が終わりました。\n結果を準備しています。" },
    noEntitlement: { label: "決済が必要", title: "決済・利用券の確認", message: "利用できる利用券が見つかりませんでした。" },
    loadingProducts: { label: "確認中", title: "決済・利用券の確認", message: "利用券を確認しています。\n少々お待ちください。" },
    readyToPay: { label: "選択待ち", title: "決済方法の選択", message: "このコンテンツを開く決済方法を選んでください。" },
    paymentProcessing: { label: "処理中", title: "決済処理中", message: "決済の承認と利用権限を確認しています。\nウィンドウを閉じないでください。" },
    paymentSuccess: { label: "完了", title: "決済確認完了", message: "決済は完了しました。\nいま結果を作成しています。" },
    paymentFailed: { label: "失敗", title: "決済確認に失敗しました", message: "お支払いを完了できませんでした。" },
    error: { label: "エラー", title: "確認に失敗しました", message: "通信状況を確認して、もう一度お試しください。" },
    paymentPreparing: { label: "決済準備", title: "決済を準備しています", message: "注文情報と認証を確認しています。\nウィンドウを閉じないでください。" },
    paymentWindowOpen: { label: "決済進行中", title: "決済を準備しています", message: "注文情報と認証を確認しています。\nウィンドウを閉じないでください。" },
    savingUnlock: { label: "保存中", title: "利用権限を保存しています", message: "結果画面に進めるよう、利用権限を保存しています。" },
    unlockSaving: { label: "保存中", title: "利用権限を保存しています", message: "結果画面に進めるよう、利用権限を保存しています。" },
    cancelled: { label: "キャンセル", title: "決済をキャンセルしました", message: "料金は発生していません。\n必要なときにまた決済できます。" },
  },
  "zh-CN": {
    idle: { label: "等待", title: "支付/通行券确认", message: "正在确认通行券。" },
    opening: { label: "准备中", title: "正在确认通行券", message: "正在确认通行券。\n请稍候。" },
    checkingEntitlement: { label: "确认中", title: "正在确认通行券", message: "正在确认通行券。\n请稍候。" },
    hasEntitlement: { label: "可使用", title: "通行券确认完成", message: "通行券确认已完成。\n正在准备结果。" },
    noEntitlement: { label: "需要支付", title: "支付/通行券确认", message: "未找到可用的通行券。" },
    loadingProducts: { label: "确认中", title: "支付/通行券确认", message: "正在确认通行券。\n请稍候。" },
    readyToPay: { label: "等待选择", title: "选择支付方式", message: "请选择可打开此内容的支付方式。" },
    paymentProcessing: { label: "处理中", title: "正在处理支付", message: "正在确认支付和使用权限。\n请勿关闭窗口。" },
    paymentSuccess: { label: "完成", title: "支付已确认", message: "支付已完成。\n现在正在撰写结果。" },
    paymentFailed: { label: "失败", title: "支付确认失败", message: "未能完成支付。" },
    error: { label: "错误", title: "确认失败", message: "请检查网络状态后重试。" },
    paymentPreparing: { label: "支付准备", title: "正在准备支付", message: "正在核对订单信息和验证流程。\n请勿关闭窗口。" },
    paymentWindowOpen: { label: "支付进行中", title: "正在准备支付", message: "正在核对订单信息和验证流程。\n请勿关闭窗口。" },
    savingUnlock: { label: "保存中", title: "正在保存使用权限", message: "正在保存使用权限，以便跳转到结果页面。" },
    unlockSaving: { label: "保存中", title: "正在保存使用权限", message: "正在保存使用权限，以便跳转到结果页面。" },
    cancelled: { label: "已取消", title: "已取消付款", message: "没有产生扣款。\n需要时可以再次付款。" },
  },
  "zh-TW": {
    idle: { label: "等待", title: "付款/通行券確認", message: "正在確認通行券。" },
    opening: { label: "準備中", title: "正在確認通行券", message: "正在確認通行券。\n請稍候。" },
    checkingEntitlement: { label: "確認中", title: "正在確認通行券", message: "正在確認通行券。\n請稍候。" },
    hasEntitlement: { label: "可使用", title: "通行券確認完成", message: "通行券確認已完成。\n正在準備結果。" },
    noEntitlement: { label: "需要付款", title: "付款/通行券確認", message: "找不到可用的通行券。" },
    loadingProducts: { label: "確認中", title: "付款/通行券確認", message: "正在確認通行券。\n請稍候。" },
    readyToPay: { label: "等待選擇", title: "選擇付款方式", message: "請選擇可開啟此內容的付款方式。" },
    paymentProcessing: { label: "處理中", title: "正在處理付款", message: "正在確認付款與使用權限。\n請勿關閉視窗。" },
    paymentSuccess: { label: "完成", title: "付款已確認", message: "付款已完成。\n現在正在撰寫結果。" },
    paymentFailed: { label: "失敗", title: "付款確認失敗", message: "未能完成付款。" },
    error: { label: "錯誤", title: "確認失敗", message: "請檢查網路狀態後再試一次。" },
    paymentPreparing: { label: "付款準備", title: "正在準備付款", message: "正在核對訂單資訊與驗證流程。\n請勿關閉視窗。" },
    paymentWindowOpen: { label: "付款進行中", title: "正在準備付款", message: "正在核對訂單資訊與驗證流程。\n請勿關閉視窗。" },
    savingUnlock: { label: "儲存中", title: "正在儲存使用權限", message: "正在儲存使用權限，以便前往結果畫面。" },
    unlockSaving: { label: "儲存中", title: "正在儲存使用權限", message: "正在儲存使用權限，以便前往結果畫面。" },
    cancelled: { label: "已取消", title: "已取消付款", message: "沒有產生扣款。\n需要時可以再次付款。" },
  },
  vi: {
    idle: { label: "Đang chờ", title: "Kiểm tra thanh toán/vé", message: "Đang kiểm tra vé sử dụng." },
    opening: { label: "Đang chuẩn bị", title: "Đang kiểm tra vé sử dụng", message: "Đang kiểm tra vé sử dụng.\nVui lòng chờ trong giây lát." },
    checkingEntitlement: { label: "Đang kiểm tra", title: "Đang kiểm tra vé sử dụng", message: "Đang kiểm tra vé sử dụng.\nVui lòng chờ trong giây lát." },
    hasEntitlement: { label: "Có thể dùng", title: "Đã xác nhận vé sử dụng", message: "Đã xác nhận vé sử dụng.\nĐang chuẩn bị kết quả." },
    noEntitlement: { label: "Cần thanh toán", title: "Kiểm tra thanh toán/vé", message: "Không tìm thấy vé có thể dùng." },
    loadingProducts: { label: "Đang kiểm tra", title: "Kiểm tra thanh toán/vé", message: "Đang kiểm tra vé sử dụng.\nVui lòng chờ trong giây lát." },
    readyToPay: { label: "Chờ chọn", title: "Chọn phương thức thanh toán", message: "Chọn phương thức thanh toán để mở nội dung này." },
    paymentProcessing: { label: "Đang xử lý", title: "Đang xử lý thanh toán", message: "Đang xác nhận thanh toán và quyền sử dụng.\nVui lòng không đóng cửa sổ này." },
    paymentSuccess: { label: "Hoàn tất", title: "Thanh toán hoàn tất", message: "Thanh toán đã hoàn tất.\nĐang chuẩn bị kết quả." },
    paymentFailed: { label: "Thất bại", title: "Xác nhận thanh toán thất bại", message: "Không thể hoàn tất thanh toán." },
    error: { label: "Lỗi", title: "Kiểm tra thất bại", message: "Vui lòng kiểm tra mạng rồi thử lại." },
    paymentPreparing: { label: "Chuẩn bị thanh toán", title: "Đang chuẩn bị thanh toán", message: "Đang chuẩn bị thông tin đơn hàng và xác thực.\nVui lòng không đóng cửa sổ này." },
    paymentWindowOpen: { label: "Đang thanh toán", title: "Đang chuẩn bị thanh toán", message: "Đang chuẩn bị thông tin đơn hàng và xác thực.\nVui lòng không đóng cửa sổ này." },
    savingUnlock: { label: "Đang lưu", title: "Đang lưu quyền sử dụng", message: "Đang lưu quyền sử dụng để chuyển sang màn hình kết quả." },
    unlockSaving: { label: "Đang lưu", title: "Đang lưu quyền sử dụng", message: "Đang lưu quyền sử dụng để chuyển sang màn hình kết quả." },
    cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like." },
  },
  hi: {
    idle: { label: "प्रतीक्षा", title: "भुगतान/पास जाँच", message: "आपका पास जाँचा जा रहा है." },
    opening: { label: "तैयारी", title: "पास जाँचा जा रहा है", message: "आपका पास जाँचा जा रहा है.\nकृपया थोड़ी प्रतीक्षा करें." },
    checkingEntitlement: { label: "जाँच जारी", title: "पास जाँचा जा रहा है", message: "आपका पास जाँचा जा रहा है.\nकृपया थोड़ी प्रतीक्षा करें." },
    hasEntitlement: { label: "उपलब्ध", title: "पास की पुष्टि हो गई", message: "आपका पास सत्यापित हो गया है.\nपरिणाम तैयार किया जा रहा है." },
    noEntitlement: { label: "भुगतान आवश्यक", title: "भुगतान/पास जाँच", message: "उपयोग योग्य पास नहीं मिला." },
    loadingProducts: { label: "जाँच जारी", title: "भुगतान/पास जाँच", message: "आपका पास जाँचा जा रहा है.\nकृपया थोड़ी प्रतीक्षा करें." },
    readyToPay: { label: "चयन प्रतीक्षा", title: "भुगतान विधि चुनें", message: "इस सामग्री को खोलने के लिए भुगतान विधि चुनें." },
    paymentProcessing: { label: "प्रक्रिया जारी", title: "भुगतान संसाधित हो रहा है", message: "भुगतान और पहुँच अधिकार की पुष्टि की जा रही है.\nकृपया यह विंडो बंद न करें." },
    paymentSuccess: { label: "पूर्ण", title: "भुगतान पूर्ण", message: "आपका भुगतान पूर्ण हो गया है.\nपरिणाम तैयार किया जा रहा है." },
    paymentFailed: { label: "विफल", title: "भुगतान पुष्टि विफल", message: "भुगतान पूरा नहीं हो सका." },
    error: { label: "त्रुटि", title: "जाँच विफल", message: "कृपया नेटवर्क स्थिति जाँचकर फिर प्रयास करें." },
    paymentPreparing: { label: "भुगतान तैयारी", title: "भुगतान तैयार किया जा रहा है", message: "ऑर्डर जानकारी और सत्यापन तैयार किया जा रहा है.\nकृपया यह विंडो बंद न करें." },
    paymentWindowOpen: { label: "भुगतान जारी", title: "भुगतान तैयार किया जा रहा है", message: "ऑर्डर जानकारी और सत्यापन तैयार किया जा रहा है.\nकृपया यह विंडो बंद न करें." },
    savingUnlock: { label: "सहेजा जा रहा", title: "पहुँच अधिकार सहेजे जा रहे हैं", message: "परिणाम स्क्रीन पर जाने के लिए पहुँच अधिकार सहेजे जा रहे हैं." },
    unlockSaving: { label: "सहेजा जा रहा", title: "पहुँच अधिकार सहेजे जा रहे हैं", message: "परिणाम स्क्रीन पर जाने के लिए पहुँच अधिकार सहेजे जा रहे हैं." },
    cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like." },
  },
  es: {
    idle: { label: "En espera", title: "Comprobación de pago/pase", message: "Comprobando tu pase." },
    opening: { label: "Preparando", title: "Comprobando tu pase", message: "Comprobando tu pase.\nEspera un momento." },
    checkingEntitlement: { label: "Comprobando", title: "Comprobando tu pase", message: "Comprobando tu pase.\nEspera un momento." },
    hasEntitlement: { label: "Disponible", title: "Pase confirmado", message: "Tu pase ha sido confirmado.\nPreparando tu resultado." },
    noEntitlement: { label: "Pago necesario", title: "Comprobación de pago/pase", message: "No se encontró un pase disponible." },
    loadingProducts: { label: "Comprobando", title: "Comprobación de pago/pase", message: "Comprobando tu pase.\nEspera un momento." },
    readyToPay: { label: "Elegir pago", title: "Elige un método de pago", message: "Selecciona un método de pago para abrir este contenido." },
    paymentProcessing: { label: "Procesando", title: "Procesando el pago", message: "Confirmando tu pago y acceso.\nNo cierres esta ventana." },
    paymentSuccess: { label: "Completado", title: "Pago completado", message: "Tu pago se ha completado.\nPreparando tu resultado." },
    paymentFailed: { label: "Falló", title: "Falló la confirmación del pago", message: "No se pudo completar el pago." },
    error: { label: "Error", title: "Falló la comprobación", message: "Revisa la conexión e inténtalo de nuevo." },
    paymentPreparing: { label: "Preparando pago", title: "Preparando tu pago", message: "Configurando tu pedido y verificación.\nNo cierres esta ventana." },
    paymentWindowOpen: { label: "Pago en curso", title: "Preparando tu pago", message: "Configurando tu pedido y verificación.\nNo cierres esta ventana." },
    savingUnlock: { label: "Guardando", title: "Guardando tu acceso", message: "Guardando tu acceso para mostrar el resultado." },
    unlockSaving: { label: "Guardando", title: "Guardando tu acceso", message: "Guardando tu acceso para mostrar el resultado." },
    cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like." },
  },
  fr: {
    idle: { label: "En attente", title: "Vérification paiement/pass", message: "Vérification de votre pass." },
    opening: { label: "Préparation", title: "Vérification de votre pass", message: "Vérification de votre pass.\nVeuillez patienter un instant." },
    checkingEntitlement: { label: "Vérification", title: "Vérification de votre pass", message: "Vérification de votre pass.\nVeuillez patienter un instant." },
    hasEntitlement: { label: "Disponible", title: "Pass confirmé", message: "Votre pass a été confirmé.\nPréparation de votre résultat." },
    noEntitlement: { label: "Paiement requis", title: "Vérification paiement/pass", message: "Aucun pass utilisable n'a été trouvé." },
    loadingProducts: { label: "Vérification", title: "Vérification paiement/pass", message: "Vérification de votre pass.\nVeuillez patienter un instant." },
    readyToPay: { label: "Choix du paiement", title: "Choisir un moyen de paiement", message: "Sélectionnez un moyen de paiement pour ouvrir ce contenu." },
    paymentProcessing: { label: "Traitement", title: "Traitement du paiement", message: "Confirmation de votre paiement et de votre accès.\nVeuillez ne pas fermer cette fenêtre." },
    paymentSuccess: { label: "Terminé", title: "Paiement terminé", message: "Votre paiement est terminé.\nPréparation de votre résultat." },
    paymentFailed: { label: "Échec", title: "Échec de la confirmation du paiement", message: "Le paiement n'a pas pu être terminé." },
    error: { label: "Erreur", title: "Échec de la vérification", message: "Vérifiez votre connexion puis réessayez." },
    paymentPreparing: { label: "Préparation du paiement", title: "Préparation de votre paiement", message: "Configuration de votre commande et de la vérification.\nVeuillez ne pas fermer cette fenêtre." },
    paymentWindowOpen: { label: "Paiement en cours", title: "Préparation de votre paiement", message: "Configuration de votre commande et de la vérification.\nVeuillez ne pas fermer cette fenêtre." },
    savingUnlock: { label: "Enregistrement", title: "Enregistrement de votre accès", message: "Enregistrement de votre accès pour afficher le résultat." },
    unlockSaving: { label: "Enregistrement", title: "Enregistrement de votre accès", message: "Enregistrement de votre accès pour afficher le résultat." },
    cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like." },
  },
  de: {
    idle: { label: "Warten", title: "Zahlung/Pass wird geprüft", message: "Dein Pass wird geprüft." },
    opening: { label: "Wird vorbereitet", title: "Dein Pass wird geprüft", message: "Dein Pass wird geprüft.\nBitte einen Moment warten." },
    checkingEntitlement: { label: "Wird geprüft", title: "Dein Pass wird geprüft", message: "Dein Pass wird geprüft.\nBitte einen Moment warten." },
    hasEntitlement: { label: "Verfügbar", title: "Pass bestätigt", message: "Dein Pass wurde bestätigt.\nDein Ergebnis wird vorbereitet." },
    noEntitlement: { label: "Zahlung nötig", title: "Zahlung/Pass wird geprüft", message: "Es wurde kein nutzbarer Pass gefunden." },
    loadingProducts: { label: "Wird geprüft", title: "Zahlung/Pass wird geprüft", message: "Dein Pass wird geprüft.\nBitte einen Moment warten." },
    readyToPay: { label: "Zahlung wählen", title: "Zahlungsmethode wählen", message: "Wähle eine Zahlungsmethode, um diesen Inhalt zu öffnen." },
    paymentProcessing: { label: "Wird verarbeitet", title: "Zahlung wird verarbeitet", message: "Deine Zahlung und dein Zugriff werden bestätigt.\nBitte schließe dieses Fenster nicht." },
    paymentSuccess: { label: "Abgeschlossen", title: "Zahlung abgeschlossen", message: "Deine Zahlung ist abgeschlossen.\nDein Ergebnis wird vorbereitet." },
    paymentFailed: { label: "Fehlgeschlagen", title: "Zahlungsprüfung fehlgeschlagen", message: "Die Zahlung konnte nicht abgeschlossen werden." },
    error: { label: "Fehler", title: "Prüfung fehlgeschlagen", message: "Bitte prüfe deine Verbindung und versuche es erneut." },
    paymentPreparing: { label: "Zahlung wird vorbereitet", title: "Deine Zahlung wird vorbereitet", message: "Bestellung und Verifizierung werden eingerichtet.\nBitte schließe dieses Fenster nicht." },
    paymentWindowOpen: { label: "Zahlung läuft", title: "Deine Zahlung wird vorbereitet", message: "Bestellung und Verifizierung werden eingerichtet.\nBitte schließe dieses Fenster nicht." },
    savingUnlock: { label: "Wird gespeichert", title: "Zugriff wird gespeichert", message: "Dein Zugriff wird gespeichert, damit dein Ergebnis angezeigt werden kann." },
    unlockSaving: { label: "Wird gespeichert", title: "Zugriff wird gespeichert", message: "Dein Zugriff wird gespeichert, damit dein Ergebnis angezeigt werden kann." },
    cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like." },
  },
  nl: {
    idle: { label: "Wachten", title: "Betaling/pas controleren", message: "Je pas wordt gecontroleerd." },
    opening: { label: "Voorbereiden", title: "Je pas wordt gecontroleerd", message: "Je pas wordt gecontroleerd.\nEen moment geduld." },
    checkingEntitlement: { label: "Controleren", title: "Je pas wordt gecontroleerd", message: "Je pas wordt gecontroleerd.\nEen moment geduld." },
    hasEntitlement: { label: "Beschikbaar", title: "Pas bevestigd", message: "Je pas is bevestigd.\nJe resultaat wordt voorbereid." },
    noEntitlement: { label: "Betaling nodig", title: "Betaling/pas controleren", message: "Er is geen bruikbare pas gevonden." },
    loadingProducts: { label: "Controleren", title: "Betaling/pas controleren", message: "Je pas wordt gecontroleerd.\nEen moment geduld." },
    readyToPay: { label: "Betaling kiezen", title: "Kies een betaalmethode", message: "Kies een betaalmethode om deze inhoud te openen." },
    paymentProcessing: { label: "Verwerken", title: "Betaling wordt verwerkt", message: "Je betaling en toegang worden bevestigd.\nSluit dit venster niet." },
    paymentSuccess: { label: "Voltooid", title: "Betaling voltooid", message: "Je betaling is voltooid.\nJe resultaat wordt voorbereid." },
    paymentFailed: { label: "Mislukt", title: "Betaalcontrole mislukt", message: "De betaling kon niet worden voltooid." },
    error: { label: "Fout", title: "Controle mislukt", message: "Controleer je netwerk en probeer het opnieuw." },
    paymentPreparing: { label: "Betaling voorbereiden", title: "Je betaling wordt voorbereid", message: "Bestelling en verificatie worden ingesteld.\nSluit dit venster niet." },
    paymentWindowOpen: { label: "Betaling bezig", title: "Je betaling wordt voorbereid", message: "Bestelling en verificatie worden ingesteld.\nSluit dit venster niet." },
    savingUnlock: { label: "Opslaan", title: "Toegang wordt opgeslagen", message: "Je toegang wordt opgeslagen zodat je resultaat kan worden getoond." },
    unlockSaving: { label: "Opslaan", title: "Toegang wordt opgeslagen", message: "Je toegang wordt opgeslagen zodat je resultaat kan worden getoond." },
    cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like." },
  },
  ms: {
    idle: { label: "Menunggu", title: "Semakan bayaran/pas", message: "Menyemak pas anda." },
    opening: { label: "Bersedia", title: "Menyemak pas anda", message: "Pas anda sedang disemak.\nSila tunggu sebentar." },
    checkingEntitlement: { label: "Menyemak", title: "Menyemak pas anda", message: "Pas anda sedang disemak.\nSila tunggu sebentar." },
    hasEntitlement: { label: "Boleh digunakan", title: "Pas disahkan", message: "Pas anda telah disahkan.\nSedang menyediakan hasil anda." },
    noEntitlement: { label: "Bayaran diperlukan", title: "Semakan bayaran/pas", message: "Tiada pas yang boleh digunakan ditemui." },
    loadingProducts: { label: "Menyemak", title: "Semakan bayaran/pas", message: "Pas anda sedang disemak.\nSila tunggu sebentar." },
    readyToPay: { label: "Pilih bayaran", title: "Pilih kaedah bayaran", message: "Pilih kaedah bayaran untuk membuka kandungan ini." },
    paymentProcessing: { label: "Memproses", title: "Memproses bayaran", message: "Bayaran dan akses anda sedang disahkan.\nSila jangan tutup tetingkap ini." },
    paymentSuccess: { label: "Selesai", title: "Bayaran selesai", message: "Bayaran anda telah selesai.\nSedang menyediakan hasil anda." },
    paymentFailed: { label: "Gagal", title: "Pengesahan bayaran gagal", message: "Bayaran tidak dapat diselesaikan." },
    error: { label: "Ralat", title: "Semakan gagal", message: "Sila semak rangkaian anda dan cuba lagi." },
    paymentPreparing: { label: "Persediaan bayaran", title: "Menyediakan bayaran anda", message: "Maklumat pesanan dan pengesahan sedang disediakan.\nSila jangan tutup tetingkap ini." },
    paymentWindowOpen: { label: "Bayaran sedang berjalan", title: "Menyediakan bayaran anda", message: "Maklumat pesanan dan pengesahan sedang disediakan.\nSila jangan tutup tetingkap ini." },
    savingUnlock: { label: "Menyimpan", title: "Menyimpan akses anda", message: "Akses anda sedang disimpan supaya hasil dapat dipaparkan." },
    unlockSaving: { label: "Menyimpan", title: "Menyimpan akses anda", message: "Akses anda sedang disimpan supaya hasil dapat dipaparkan." },
    cancelled: { label: "Cancelled", title: "Payment cancelled", message: "You haven't been charged.\nYou can pay again whenever you like." },
  },
};

const PAID_GATE_UI_COPY: Record<LoadingLocale, PaidGateUiCopy> = {
  ko: { closeLabel: "닫기", costPrefix: "필요 금액", costSuffix: "원", payAction: "결제 상품 보기", genericLabel: "확인 중", progressLabel: "이용권 확인 진행 상태", progressSteps: ["권한 확인", "처리 진행", "결과 작성"] },
  en: { closeLabel: "Close", costPrefix: "Required amount", costSuffix: " KRW", payAction: "View payment options", genericLabel: "Checking", progressLabel: "Access check progress", progressSteps: ["Check access", "Processing", "Prepare result"] },
  ja: { closeLabel: "閉じる", costPrefix: "必要金額", costSuffix: "ウォン", payAction: "決済商品を見る", genericLabel: "確認中", progressLabel: "利用券確認の進行状況", progressSteps: ["権限確認", "処理中", "結果準備"] },
  "zh-CN": { closeLabel: "关闭", costPrefix: "所需金额", costSuffix: "韩元", payAction: "查看支付选项", genericLabel: "确认中", progressLabel: "权限确认进度", progressSteps: ["确认权限", "处理中", "准备结果"] },
  "zh-TW": { closeLabel: "關閉", costPrefix: "所需金額", costSuffix: "韓元", payAction: "查看付款選項", genericLabel: "確認中", progressLabel: "權限確認進度", progressSteps: ["確認權限", "處理中", "準備結果"] },
  vi: { closeLabel: "Đóng", costPrefix: "Số tiền cần", costSuffix: " KRW", payAction: "Xem lựa chọn thanh toán", genericLabel: "Đang kiểm tra", progressLabel: "Tiến trình kiểm tra quyền", progressSteps: ["Kiểm tra quyền", "Đang xử lý", "Chuẩn bị kết quả"] },
  hi: { closeLabel: "बंद करें", costPrefix: "आवश्यक राशि", costSuffix: " KRW", payAction: "भुगतान विकल्प देखें", genericLabel: "जाँच जारी", progressLabel: "पहुँच जाँच प्रगति", progressSteps: ["पहुँच जाँच", "प्रक्रिया", "परिणाम तैयार"] },
  es: { closeLabel: "Cerrar", costPrefix: "Importe requerido", costSuffix: " KRW", payAction: "Ver opciones de pago", genericLabel: "Comprobando", progressLabel: "Progreso de verificación", progressSteps: ["Comprobar acceso", "Procesando", "Preparar resultado"] },
  fr: { closeLabel: "Fermer", costPrefix: "Montant requis", costSuffix: " KRW", payAction: "Voir les options de paiement", genericLabel: "Vérification", progressLabel: "Progression de vérification", progressSteps: ["Vérifier l'accès", "Traitement", "Préparer le résultat"] },
  de: { closeLabel: "Schließen", costPrefix: "Erforderlicher Betrag", costSuffix: " KRW", payAction: "Zahlungsoptionen ansehen", genericLabel: "Prüfung", progressLabel: "Fortschritt der Zugriffsprüfung", progressSteps: ["Zugriff prüfen", "Verarbeitung", "Ergebnis vorbereiten"] },
  nl: { closeLabel: "Sluiten", costPrefix: "Benodigd bedrag", costSuffix: " KRW", payAction: "Betaalopties bekijken", genericLabel: "Controleren", progressLabel: "Voortgang toegangscontrole", progressSteps: ["Toegang checken", "Verwerken", "Resultaat voorbereiden"] },
  ms: { closeLabel: "Tutup", costPrefix: "Jumlah diperlukan", costSuffix: " KRW", payAction: "Lihat pilihan bayaran", genericLabel: "Menyemak", progressLabel: "Kemajuan semakan akses", progressSteps: ["Semak akses", "Memproses", "Sedia hasil"] },
};

const PAID_GATE_NUMBER_LOCALE: Record<LoadingLocale, string> = {
  ko: "ko-KR",
  en: "en-US",
  ja: "ja-JP",
  "zh-CN": "zh-CN",
  "zh-TW": "zh-TW",
  vi: "vi-VN",
  hi: "hi-IN",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  nl: "nl-NL",
  ms: "ms-MY",
};

const LIGHTWEIGHT_LOADING_MESSAGES: Record<LoadingStage, Record<PaymentType, LoadingMessage>> = {
  pg_processing: {
    subscription: { title: "Processing moonstone payment", sub: "Please stay with us for a moment" },
    single: { title: "Processing payment", sub: "Please do not close this window" },
    pass: { title: "Checking pass access", sub: "Please stay with us for a moment" },
  },
  result_loading: {
    subscription: { title: "Moonstone access is opening", sub: "Loading your result" },
    single: { title: "Payment is complete", sub: "Loading your result" },
    pass: { title: "Pass access is confirmed", sub: "Loading your result" },
  },
  access_check: {
    subscription: { title: "Checking moonstone access", sub: "Confirming your access safely" },
    single: { title: "Checking payment access", sub: "Confirming whether payment can continue" },
    pass: { title: "Checking pass access", sub: "Confirming whether your pass can be used" },
  },
};

function resolveFallbackLoadingMessage(stage?: LoadingStage, paymentType?: PaymentType, locale?: LoadingLocale | string | null): LoadingMessage {
  const activeLocale = normalizeLoadingLocale(locale || "ko");
  if (activeLocale === "ko") {
    if (stage === "pg_processing") return { title: PAID_GATE_COPY.paymentProcessing.title, sub: PAID_GATE_COPY.paymentProcessing.message };
    if (stage === "result_loading") return { title: PAID_GATE_COPY.paymentSuccess.title, sub: PAID_GATE_COPY.paymentSuccess.message };
    return { title: PAID_GATE_COPY.checkingEntitlement.title, sub: PAID_GATE_COPY.checkingEntitlement.message || DEFAULT_PROCESSING_MESSAGE };
  }
  return LIGHTWEIGHT_LOADING_MESSAGES[stage || "access_check"]?.[paymentType || "pass"] || LIGHTWEIGHT_LOADING_MESSAGES.access_check.pass;
}

function resolveLoadingMessage(stage?: LoadingStage, paymentType?: PaymentType, locale?: LoadingLocale | string | null): LoadingMessage {
  return resolveFallbackLoadingMessage(stage, paymentType, locale);
}

const PaidFeatureGateContext = createContext<PaidFeatureGateContextValue | undefined>(undefined);

function resolvePaymentLoadingVariant(message?: string, mode?: string): PaymentLoadingVariant {
  const normalizedMode = String(mode || "").trim().toLowerCase();
  if (["payment-complete", "paymentcomplete", "payment-success", "success", "complete"].includes(normalizedMode)) return "payment-complete";
  if (normalizedMode === "pass-applied" || normalizedMode === "passapplied") return "pass-applied";
  if (normalizedMode === "pass" || normalizedMode === "pass-checking" || normalizedMode === "membership") return "pass-checking";
  if (["checkout", "card", "prepare", "opening"].includes(normalizedMode)) return "checkout";
  // 'payment-failed' 는 셸이 결제 실패를 성공(payment-complete)과 갈라 보내는 모드다. React 오버레이에는
  // 전용 스킨이 없으므로 종전 실패 표시와 같은 'confirm' 스킨을 쓴다(문구는 statusMessage 가 나른다).
  if (["confirm", "verification", "payment-confirm", "payment-failed"].includes(normalizedMode)) return "confirm";
  if (["monthly", "monthly-credit", "monthly_credit", "membership-credit", "membership_credit", "moonstone", "moonlight-stone", "moonlight_stone", "moonlight stone"].includes(normalizedMode)) return "monthly";
  if (["subscription", "subscription-confirm", "subscription-prepare"].includes(normalizedMode)) return "subscription";
  if (["unlock-saving", "savingunlock", "saving-unlock"].includes(normalizedMode)) return "unlock-saving";
  if (normalizedMode === "refund") return "refund";

  const normalizedMessage = String(message || "");
  if (/이용권을 적용|이용권 적용|이용권 확인|이용권 혜택|이용권 결제|이용권이 활성화|30일 이용권|보유한 이용권으로|이용권 권한|membership_pass|pass_applied|달빛 결제 시스템/i.test(normalizedMessage)) return "pass-checking";
  if (/결제창|주문|checkout|prepare|연결|열고/i.test(normalizedMessage)) return "checkout";
  if (/결제 결과|결제 승인|카드 승인|서버 검증|검증|승인|confirm|복귀 신호/i.test(normalizedMessage)) return "confirm";
  if (/moonlight[\s_-]*stone|moonstone|monthly_credit|membership_credit/i.test(normalizedMessage)) return "monthly";
  // 🔴 '이용권 결제'·'활성화' 는 이용권 신호다 — 위 pass 분기가 먼저 잡는다. 여기 남겨 두면
  // 이용권 문구가 월정석 문구 축(paymentType 'subscription')으로 흘러간다.
  if (/월정석|subscription|플랜/i.test(normalizedMessage)) return "subscription";
  if (/권한 저장|저장|해금|잠금 해제|결과 화면/i.test(normalizedMessage)) return "unlock-saving";
  if (/환불|refund|복구/i.test(normalizedMessage)) return "refund";
  return "payment";
}

function resolvePaymentLoadingStage(variant: PaymentLoadingVariant, message?: string): LoadingStage {
  const normalizedMessage = String(message || "");
  if (/활성화되고|완료됐어요|확인했어요|결과를 불러오는 중|결과를 준비하고|결과를 작성하고/.test(normalizedMessage)) return "result_loading";
  if (/결제를 처리하고 있어요|결제 승인과 이용 권한|창을 닫지 말아 주세요/.test(normalizedMessage)) return "pg_processing";
  if (/정보를 확인하는 중이에요|이용권을 확인하는 중이에요|이용권 확인 중|결제 가능 상태를 확인하고 있어요/.test(normalizedMessage)) return "access_check";
  if (variant === "subscription" || variant === "checkout" || variant === "confirm") return "pg_processing";
  if (variant === "payment-complete" || variant === "pass-applied" || variant === "unlock-saving") return "result_loading";
  return "access_check";
}

function resolvePaymentLoadingType(variant: PaymentLoadingVariant, message?: string): PaymentType {
  const normalizedMessage = String(message || "");
  if (/이용권을 확인하는 중이에요|이용권 확인|이용권을 확인했어요|이용권 적용|이용권 혜택|이용권이 활성화|30일 이용권으로|보유한 이용권으로/.test(normalizedMessage)) return "pass";
  if (/월정석/.test(normalizedMessage)) return "subscription";
  if (/단건|결제가 완료됐어요|결제는 끝났어요|결제를 처리하고 있어요/.test(normalizedMessage)) return "single";
  // 🔴 variant 'subscription' = 이용권 결제 승인/활성화, 'monthly' = 월정석. 두 재화는 별개다.
  if (variant === "subscription") return "pass";
  if (variant === "monthly") return "subscription";
  if (variant === "pass-checking" || variant === "pass-applied") return "pass";
  // 🔴 variant 'payment' 은 결제 수단이 확정되지 않은 기본 상태다(기본 prop · 초기 state · 리셋값).
  // 여기서 'single' 을 돌려주면 access_check × single = "단건으로 카드 결제를 준비 중이에요" 가 되어
  // 카드 결제를 고르지도 않은 사용자에게 카드 준비 중이라고 말한다(PaymentLoading 의 variant 매핑과 동일 규칙).
  // checkout/confirm/payment-complete/unlock-saving 은 실제 단건 단계이므로 아래 기본값 'single' 을 유지한다.
  if (variant === "payment") return "pass";
  return "single";
}

function isPaymentCompletionVariant(variant: PaymentLoadingVariant) {
  return variant === "payment-complete" || variant === "pass-applied";
}

const PaymentProcessingContext = createContext<PaymentProcessingContextValue | undefined>(
  undefined,
);

type PaymentOverlayWindow = Window & {
  _cdSetCoinGateOverlay?: (show: boolean, overlayMessage?: string, mode?: string) => void;
  __CD_REACT_PAYMENT_OVERLAY_OWNER__?: boolean;
  // 셸이 세우는 "대기 오버레이 금지 구간" 판정의 정본(index.html `_cdPaymentWaitUiBlocked`).
  __cdPaymentWaitUiBlocked?: (mode?: string) => boolean;
};

// 🔴 대기 오버레이를 띄우면 안 되는 구간인가. 정본은 셸의 `__cdPaymentWaitUiBlocked` 이며,
// 이 Provider 가 window._cdSetCoinGateOverlay 를 자기 렌더러로 갈아치우는 탓에 셸 함수 본문 안의
// 억제 검사가 통째로 우회되던 것을 여기서 되살린다.
// 셸이 없는 Next 라우트에서는 정본이 없으므로(fail-open) 최소한 "결제수단 선택창이 떠 있으면
// 겹치지 않는다"만 로컬로 판정한다 — `.cd-direct-payment-modal` 은 3렌더러 공통 클래스이고
// verify:payment-choice-parity 가 동일성을 강제한다. 새 억제 창·타이머는 만들지 않는다.
const REACT_TERMINAL_OVERLAY_MODE_RE = /payment-complete|pass-applied|payment-failed|refund|unlock-saving|confirm/;
// 🔴 전체화면 대기/결과 오버레이 허용목록 — 셸 `CD_WAIT_UI_ALLOWED_MODE_RE` 의 거울.
// 진행 중 표시는 이용권 확인('pass')·월정석('monthly')·단건 결제 준비('card', 2026-08-10 추가)만
// 통과하고 나머지는 결과 표시만 통과한다. 셸이 없는 Next 라우트에는 정본이 없으므로 여기서 같은
// 규칙을 세운다(값이 갈리면 verify 가드가 잡는다). 'card'도 아래 440행의 선택창-노출 검사를 그대로
// 통과해야 하므로 선택창이 떠 있는 동안에는 여전히 막힌다.
const REACT_WAIT_UI_ALLOWED_MODE_RE = /^(pass|monthly|card|pass-applied|payment-complete|payment-failed|unlock-saving|refund|refund-pending|refunded|refund-failed)$/;
function isPaymentWaitUiBlocked(mode: string) {
  if (typeof window === "undefined") return false;
  const shellVerdict = (window as PaymentOverlayWindow).__cdPaymentWaitUiBlocked;
  if (typeof shellVerdict === "function") {
    try {
      return Boolean(shellVerdict(mode));
    } catch {
      return false;
    }
  }
  if (!REACT_WAIT_UI_ALLOWED_MODE_RE.test(String(mode || "").trim() || "payment")) return true;
  if (typeof document === "undefined") return false;
  if (REACT_TERMINAL_OVERLAY_MODE_RE.test(String(mode || ""))) return false;
  return Boolean(document.querySelector(".cd-direct-payment-modal"));
}

function closeStaticPaymentOverlay() {
  if (typeof document === "undefined") return;
  const overlay = document.getElementById("sajuLoaderOverlay");
  if (!overlay) return;
  const staticOverlayOpen = overlay.getAttribute("aria-hidden") !== "true" || overlay.style.display === "flex";
  overlay.setAttribute("aria-hidden", "true");
  overlay.classList.remove("is-animating", "saju-loader-overlay--front");
  overlay.style.display = "none";
  overlay.style.visibility = "hidden";
  overlay.style.opacity = "";
  overlay.style.pointerEvents = "";
  overlay.style.zIndex = "";
  // 정적 오버레이가 건 락만 청소 — ref-count 락(data-cd-scroll-lock)은 건드리지 않음
  if (staticOverlayOpen && document.body && !document.body.hasAttribute("data-cd-scroll-lock")) {
    document.body.style.overflow = "";
  }
}

function emitCoinGateOverlay(open: boolean, message?: string, mode?: string) {
  if (typeof window === "undefined") return;
  const overlayWindow = window as PaymentOverlayWindow;
  overlayWindow._cdSetCoinGateOverlay?.(open, message, mode);
}

function isExternalPaymentWindowStatus(status: PaidFeatureGateStatus) {
  return status === "paymentWindowOpen";
}

function paymentLoadingOwnsPaidFeatureStatus(status: PaidFeatureGateStatus) {
  return [
    "processing",
    "deliveryProcessing",
    "refund_pending",
    "refunded",
    "refund_failed",
  ].includes(status);
}

// 월정석 aliases: monthly_credit, membership_credit, moonlight_stone, MONTHLY, 월정석은 모두 월정석으로 처리한다.
function isMonthlyPaidFeatureDetail(detail: PaidFeatureGateDetail) {
  const haystack = [
    detail.message,
    detail.paymentMode,
    detail.accessType,
    detail.accessMethod,
    detail.paymentMethod,
  ].map((value) => String(value || "").trim().toLowerCase()).filter(Boolean).join(" ");
  return /\b(monthly|monthly_credit|membership_credit|moonlight_stone|monthly_subscription)\b|월정석/.test(haystack);
}

function isPassPaidFeatureDetail(detail: PaidFeatureGateDetail) {
  const haystack = [
    detail.message,
    detail.paymentMode,
    detail.accessType,
    detail.accessMethod,
    detail.paymentMethod,
  ].map((value) => String(value || "").trim().toLowerCase()).filter(Boolean).join(" ");
  return /\b(pass|membership_pass|license_pass|subscription_pass|family_pass|pass_applied)\b|이용권 확인|이용권 적용|이용권으로/.test(haystack);
}

function resolvePaidFeatureStatusOverlay(status: PaidFeatureGateStatus, detail: PaidFeatureGateDetail | string = {}) {
  const resolvedDetail = typeof detail === "string" ? { message: detail } : detail;
  const message = String(resolvedDetail.message || "");
  if (status === "checkingEntitlement") {
    return { message: ACCESS_CHECKING_MESSAGE, mode: "pass" };
  }
  if (status === "hasEntitlement") {
    if (isMonthlyPaidFeatureDetail(resolvedDetail)) {
      return { message: "월정석이 깃들고 있어요", mode: "payment-complete" };
    }
    return { message: message || "이용권 확인이 끝났어요\n결과를 준비하고 있어요", mode: "pass-applied" };
  }
  if (status === "paymentSuccess") {
    if (isMonthlyPaidFeatureDetail(resolvedDetail)) {
      return { message: "월정석이 깃들고 있어요", mode: "payment-complete" };
    }
    if (isPassPaidFeatureDetail(resolvedDetail)) {
      return { message: "이용권 확인이 끝났어요\n결과를 준비하고 있어요", mode: "pass-applied" };
    }
    return { message: message || "이용 권한 저장이 완료되었습니다.", mode: "payment-complete" };
  }
  if (status === "opening" || status === "loadingProducts") {
    if (isPassPaidFeatureDetail(resolvedDetail)) {
      return { message: ACCESS_CHECKING_MESSAGE, mode: "pass" };
    }
    if (isMonthlyPaidFeatureDetail(resolvedDetail)) {
      return { message: message || "월정석 정보를 확인하는 중이에요", mode: "monthly" };
    }
    return { message: ACCESS_CHECKING_MESSAGE, mode: "checkout" };
  }
  if (status === "paymentProcessing") {
    // 🔴 PG창을 통과한 뒤의 승인 검증 구간은 '확인 중'이 아니라 '적용됨' 한 장면으로 보여준다
    // (셸 _cdResolvePaymentWaitCopy 의 같은 분기와 동일 규칙). 단건·월정석에는 진행 화면을 두지 않는다.
    if (isPassPaidFeatureDetail(resolvedDetail)) {
      return { message: ACCESS_CHECKING_MESSAGE, mode: "pass" };
    }
    return { message: message || "콘텐츠를 여는 중이에요", mode: "payment-complete" };
  }
  if (status === "paymentPreparing") {
    return { message: message || "단건 결제 준비 중\n주문 정보와 인증 흐름을 확인하고 있어요", mode: "checkout" };
  }
  if (status === "paymentWindowOpen") {
    return { message: message || "단건 결제 준비 중\n주문 정보와 인증 흐름을 확인하고 있어요", mode: "checkout" };
  }
  if (status === "savingUnlock" || status === "unlockSaving") {
    return { message: message || "이용 권한을 저장하고 있습니다.", mode: "unlock-saving" };
  }
  return { message, mode: resolvePaymentLoadingVariant(message) };
}

function nowForPaidGate() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

function markPaidGate(name: string) {
  try {
    if (typeof performance !== "undefined" && typeof performance.mark === "function") {
      performance.mark(name);
    }
  } catch (_) {}
}

function resolvePaidGateFeature(detail: PaidFeatureGateDetail) {
  return String(detail.featureId || detail.featureKey || "paid-feature").trim() || "paid-feature";
}

function resolvePaidGateLocalizedCopy(status: PaidFeatureGateStatus, locale: LoadingLocale): PaidGateCopy {
  const koFallback = PAID_GATE_COPY[status] || PAID_GATE_COPY.checkingEntitlement;
  if (locale === "ko") return koFallback;

  const localized = PAID_GATE_LOCALIZED_COPY[locale]?.[status] || PAID_GATE_LOCALIZED_COPY.en[status];
  if (localized) return localized;

  const uiCopy = PAID_GATE_UI_COPY[locale] || PAID_GATE_UI_COPY.en;
  const loadingCopy =
    status === "paymentProcessing" || status === "paymentPreparing" || status === "paymentWindowOpen"
      ? resolveLoadingMessage("pg_processing", "single", locale)
      : status === "hasEntitlement" || status === "paymentSuccess" || status === "savingUnlock" || status === "unlockSaving"
        ? resolveLoadingMessage("result_loading", "pass", locale)
        : resolveLoadingMessage("access_check", "pass", locale);

  return {
    label: uiCopy.genericLabel,
    title: loadingCopy.title,
    message: loadingCopy.sub || loadingCopy.title,
  };
}

function resolvePaidGateDisplayText(value: string, fallback: string, locale: LoadingLocale) {
  const normalized = String(value || "").trim();
  if (!normalized) return fallback;
  if (locale !== "ko" && KOREAN_TEXT_PATTERN.test(normalized)) return fallback;
  return normalized;
}

function formatPaidGateCost(cost: number, locale: LoadingLocale) {
  const uiCopy = PAID_GATE_UI_COPY[locale] || PAID_GATE_UI_COPY.ko;
  const numberLocale = PAID_GATE_NUMBER_LOCALE[locale] || PAID_GATE_NUMBER_LOCALE.ko;
  const amount = Math.max(0, Math.floor(Number(cost || 0) * 100));
  return `${new Intl.NumberFormat(numberLocale).format(amount)}${uiCopy.costSuffix}`;
}

function resolvePaidGateCopy(state: PaidFeatureGateState, locale: LoadingLocale) {
  const fallback = PAID_GATE_COPY[state.status] || PAID_GATE_COPY.checkingEntitlement;
  const localized = resolvePaidGateLocalizedCopy(state.status, locale);
  if (state.status === "cancelled") return localized;
  // 단계가 실려 오면 호출부 제목(예: "이용권 확인 실패")을 쓰지 않는다 — 사용자가 겪은 일에 맞는 단계 문구가 정본이다.
  if (state.paymentStage && (state.status === "paymentFailed" || state.status === "error" || state.status === "noEntitlement")) {
    const stageCopy = paymentFailureStageCopy(state.paymentStage, locale);
    return { label: stageCopy.label, title: stageCopy.title, message: stageCopy.message };
  }
  return {
    label: localized.label,
    title: resolvePaidGateDisplayText(state.title, localized.title || fallback.title, locale),
    message: resolvePaidGateDisplayText(state.message, localized.message || fallback.message, locale),
  };
}

function PaidFeatureGateProvider({ children }: PaymentProcessingProviderProps) {
  const seqRef = useRef(0);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdRef = useRef<{ requestId: string; until: number; capMs: number } | null>(null);
  const purchaseTrackedRequestIdRef = useRef("");
  const [locale, setLocale] = useState<LoadingLocale>("ko");
  const [loadingPhase, setLoadingPhase] = useState<LoadingMotionPhase>("fresh");
  const [state, setState] = useState<PaidFeatureGateState>({
    open: false,
    status: "idle",
    featureId: "",
    requestId: "",
    title: PAID_GATE_DEFAULT_TITLE,
    message: PAID_GATE_DEFAULT_MESSAGE,
    cost: null,
    seq: 0,
    startedAt: 0,
  });
  const showSkeleton = ["opening", "checkingEntitlement", "loadingProducts", "paymentPreparing", "paymentProcessing", "savingUnlock", "unlockSaving"].includes(state.status);
  // 🔴 표시 단계는 경과 시간이 아니라 실제 status 로만 움직인다(권한 확인 → 처리 진행 → 결과 준비).
  // 예전에는 2.5초/6초 타이머가 단계를 올려, 서버 답만 기다리는 동안에도 다음 단계가 켜졌다.
  const gateProgressStep = ["savingUnlock", "unlockSaving"].includes(state.status)
    ? 2
    : ["loadingProducts", "paymentPreparing", "paymentProcessing"].includes(state.status)
      ? 1
      : 0;

  const close = useCallback((requestId?: string) => {
    setState((prev) => {
      if (requestId && prev.requestId && requestId !== prev.requestId) return prev;
      return { ...prev, open: false, status: "idle", message: PAID_GATE_DEFAULT_MESSAGE };
    });
    if (!requestId || !holdRef.current || holdRef.current.requestId === requestId) {
      holdRef.current = null;
    }
    emitCoinGateOverlay(false);
  }, []);

  const holdOpen = useCallback((requestId?: string, maxMs?: number) => {
    const id = String(requestId || "").trim();
    if (!id) return;
    const cap = Number.isFinite(Number(maxMs)) && Number(maxMs) > 0 ? Math.min(Number(maxMs), 120000) : 12000;
    holdRef.current = { requestId: id, until: nowForPaidGate() + cap, capMs: cap };
  }, []);

  const release = useCallback((requestId?: string) => {
    if (requestId && holdRef.current && holdRef.current.requestId !== String(requestId)) return;
    holdRef.current = null;
  }, []);

  const open = useCallback((detail: PaidFeatureGateDetail) => {
    const seq = seqRef.current + 1;
    seqRef.current = seq;
    const startedAt = Number.isFinite(Number(detail.startedAt)) ? Number(detail.startedAt) : nowForPaidGate();
    const featureId = resolvePaidGateFeature(detail);
    const status = detail.status || "checkingEntitlement";
    const activeLocale = getCurrentLoadingLocale();
    const copy = resolvePaidGateLocalizedCopy(status, activeLocale);
    setLocale(activeLocale);

    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (isExternalPaymentWindowStatus(status)) {
      setState((prev) => {
        if (!prev.open) return prev;
        return { ...prev, open: false, status: "idle", message: PAID_GATE_DEFAULT_MESSAGE };
      });
      emitCoinGateOverlay(false);
      return seq;
    }

    if (paymentLoadingOwnsPaidFeatureStatus(status)) {
      const overlay = resolvePaidFeatureStatusOverlay(status, { ...detail, message: detail.message || copy.message });
      setState((prev) => {
        if (!prev.open) return prev;
        return { ...prev, open: false, status: "idle", message: PAID_GATE_DEFAULT_MESSAGE };
      });
      emitCoinGateOverlay(true, overlay.message, overlay.mode);
      if (status === "hasEntitlement" || status === "paymentSuccess") {
        window.setTimeout(() => emitCoinGateOverlay(false), status === "hasEntitlement" ? 800 : 700);
      }
      return seq;
    }

    markPaidGate("cd-paid-feature-gate-open-call");
    setState((prev) => {
      if (prev.open && detail.requestId && prev.requestId === detail.requestId) {
        return {
          ...prev,
          status,
          title: detail.title || prev.title || copy.title,
          message: detail.message || copy.message,
          cost: Number.isFinite(Number(detail.cost)) ? Number(detail.cost) : prev.cost,
          paymentStage: detail.paymentStage || null,
        };
      }
      return {
        open: true,
        status,
        featureId,
        requestId: String(detail.requestId || `${featureId}:${seq}`),
        title: detail.title || copy.title,
        message: detail.message || copy.message,
        cost: Number.isFinite(Number(detail.cost)) ? Number(detail.cost) : null,
        seq,
        startedAt,
        paymentStage: detail.paymentStage || null,
      };
    });

    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        markPaidGate("cd-paid-feature-gate-first-frame");
        try {
          const elapsed = Math.round(nowForPaidGate() - startedAt);
          if (elapsed > 100) {
            console.warn("[paid-feature-gate] first frame exceeded 100ms", { featureId, elapsed });
          }
        } catch (_) {}
      });
    }
    emitCoinGateOverlay(false);
    return seq;
  }, []);

  const update = useCallback((detail: PaidFeatureGateDetail) => {
    const requestedStatus = detail.status || "checkingEntitlement";
    const activeLocale = getCurrentLoadingLocale();
    setLocale(activeLocale);
    // 결제 완료 계측. 이 게이트는 React 쪽 모든 유료 기능이 지나는 단일 수렴점이라 여기 한 곳이면
    // 기능별 배선이 필요 없다. 🔴 requestId 로 한 번만 센다 — update 는 같은 상태로 여러 번 불릴
    // 수 있고(아래 분기들이 각각 재호출된다), 그때마다 세면 매출·전환율이 부풀어 오른다.
    // hasEntitlement 는 제외한다. 이미 보유한 것을 여는 것이라 구매가 아니다.
    if (requestedStatus === "paymentSuccess") {
      const purchaseRequestId = String(detail.requestId || "");
      if (purchaseRequestId && purchaseRequestId !== purchaseTrackedRequestIdRef.current) {
        purchaseTrackedRequestIdRef.current = purchaseRequestId;
        trackEvent("purchase_complete", {
          feature_key: String(detail.featureKey || detail.featureId || ""),
          payment_mode: String(detail.paymentMode || detail.paymentMethod || ""),
          coin_price: Math.max(0, Math.floor(Number(detail.cost || 0))),
        });
      }
    }
    if (/^(error|paymentFailed|noEntitlement|readyToPay|cancelled)$/.test(requestedStatus)) {
      const detailRequestId = detail.requestId ? String(detail.requestId) : "";
      if (!detailRequestId || !holdRef.current || holdRef.current.requestId === detailRequestId) {
        holdRef.current = null;
      }
    }
    // hold는 "확인이 끝난 뒤 다음 화면이 뜰 때까지"를 지키는 장치다. 그런데 호출부는 확인을 시작하기 전에
    // hold를 걸기 때문에, 이용권 확인 자체가 hold 상한(대개 8초)보다 오래 걸리면 성공이 도착한 시점엔 이미
    // 만료돼 게이트가 곧바로 닫혔다(= 느린 날에만 재현되던 "확인 UI가 사라진 뒤 한참 뒤 실행").
    // 성공으로 전이하는 순간 같은 상한을 그 시점부터 다시 센다 — 호출부 수정 없이 9개 화면에 함께 적용된다.
    if (/^(hasEntitlement|paymentSuccess)$/.test(requestedStatus) && holdRef.current) {
      const detailRequestId = detail.requestId ? String(detail.requestId) : "";
      if (!detailRequestId || holdRef.current.requestId === detailRequestId) {
        holdRef.current = { ...holdRef.current, until: nowForPaidGate() + holdRef.current.capMs };
      }
    }
    if (isExternalPaymentWindowStatus(requestedStatus)) {
      setState((prev) => {
        if (detail.requestId && prev.requestId && detail.requestId !== prev.requestId) return prev;
        if (!prev.open) return prev;
        return { ...prev, open: false, status: "idle", message: PAID_GATE_DEFAULT_MESSAGE };
      });
      emitCoinGateOverlay(false);
      return;
    }

    if (paymentLoadingOwnsPaidFeatureStatus(requestedStatus)) {
      const overlay = resolvePaidFeatureStatusOverlay(
        requestedStatus,
        {
          ...detail,
          message: detail.message || resolvePaidGateLocalizedCopy(detail.status || "checkingEntitlement", activeLocale).message || PAID_GATE_DEFAULT_MESSAGE,
        },
      );
      setState((prev) => {
        if (detail.requestId && prev.requestId && detail.requestId !== prev.requestId) return prev;
        if (!prev.open) return prev;
        return { ...prev, open: false, status: "idle", message: PAID_GATE_DEFAULT_MESSAGE };
      });
      emitCoinGateOverlay(true, overlay.message, overlay.mode);
      if (requestedStatus === "hasEntitlement" || requestedStatus === "paymentSuccess") {
        window.setTimeout(() => emitCoinGateOverlay(false), requestedStatus === "hasEntitlement" ? 800 : 700);
      }
      return;
    }

    setState((prev) => {
      if (detail.requestId && prev.requestId && detail.requestId !== prev.requestId) return prev;
      const status = detail.status || prev.status;
      const copy = resolvePaidGateLocalizedCopy(status, activeLocale);
      if (!prev.open) {
        return {
          open: true,
          status,
          featureId: detail.featureId || detail.featureKey || prev.featureId || "paid-feature",
          requestId: String(detail.requestId || prev.requestId || `paid-feature:${Date.now().toString(36)}`),
          title: detail.title || copy.title,
          message: detail.message || copy.message,
          cost: Number.isFinite(Number(detail.cost)) ? Number(detail.cost) : null,
          seq: prev.seq + 1,
          startedAt: nowForPaidGate(),
          paymentStage: detail.paymentStage || null,
        };
      }
      return {
        ...prev,
        status,
        featureId: detail.featureId || detail.featureKey || prev.featureId,
        title: detail.title || prev.title || copy.title,
        message: detail.message || copy.message,
        cost: Number.isFinite(Number(detail.cost)) ? Number(detail.cost) : prev.cost,
        paymentStage: detail.paymentStage || null,
      };
    });
    emitCoinGateOverlay(false);
  }, []);

  const preload = useCallback(() => {
    markPaidGate("cd-paid-feature-gate-preload");
  }, []);

  useEffect(() => {
    if (!state.open) return;
    if (!["hasEntitlement", "paymentSuccess"].includes(state.status)) return;
    let cancelled = false;
    const tryClose = () => {
      if (cancelled) return;
      const hold = holdRef.current;
      if (hold && hold.requestId === state.requestId && nowForPaidGate() < hold.until) {
        closeTimerRef.current = setTimeout(tryClose, 400);
        return;
      }
      if (hold && hold.requestId === state.requestId) holdRef.current = null;
      close(state.requestId);
    };
    closeTimerRef.current = setTimeout(tryClose, state.status === "hasEntitlement" ? 800 : 700);
    return () => {
      cancelled = true;
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [close, state.open, state.requestId, state.status]);

  useEffect(() => {
    if (!state.open || !showSkeleton) {
      setLoadingPhase("fresh");
      return;
    }

    setLoadingPhase("fresh");
    // 정적 셸은 2.5초면 "서버 응답이 평소보다 느려요"로 화면이 바뀌는데, React 게이트는 8초/20초라
    // 느린 날에 아무 변화 없는 화면을 오래 봐야 했다. 선검사 예산(6초)과 맞물리게 앞당긴다.
    const warmTimer = window.setTimeout(() => setLoadingPhase("warming"), 2500);
    const slowTimer = window.setTimeout(() => setLoadingPhase("slow"), 6000);

    return () => {
      window.clearTimeout(warmTimer);
      window.clearTimeout(slowTimer);
    };
  }, [showSkeleton, state.open, state.status]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    type PaidGateWindow = Window & {
      __cdPaidFeatureGate?: {
        open: (detail: PaidFeatureGateDetail) => number;
        update: (detail: PaidFeatureGateDetail) => void;
        close: (requestId?: string) => void;
        holdOpen: (requestId?: string, maxMs?: number) => void;
        release: (requestId?: string) => void;
        preload: () => void;
      };
    };
    const runtimeWindow = window as PaidGateWindow;
    runtimeWindow.__cdPaidFeatureGate = { open, update, close, holdOpen, release, preload };

    const onGateEvent = (event: Event) => {
      const detail = (event as CustomEvent<PaidFeatureGateDetail & { action?: string; maxMs?: number }>).detail || {};
      if (detail.action === "close") {
        close(detail.requestId);
        return;
      }
      if (detail.action === "hold") {
        holdOpen(detail.requestId, detail.maxMs);
        return;
      }
      if (detail.action === "release") {
        release(detail.requestId);
        return;
      }
      if (detail.action === "update") {
        update(detail);
        return;
      }
      open(detail);
    };

    window.addEventListener("cd:paid-feature-gate", onGateEvent);
    return () => {
      window.removeEventListener("cd:paid-feature-gate", onGateEvent);
      if (runtimeWindow.__cdPaidFeatureGate?.open === open) {
        delete runtimeWindow.__cdPaidFeatureGate;
      }
    };
  }, [close, holdOpen, open, preload, release, update]);

  const contextValue = useMemo(() => ({ state, open, update, close, preload }), [close, open, preload, state, update]);
  const isYeongnyangi = state.featureId.startsWith("yeongnyangi-");
  const copy = resolvePaidGateCopy(state, locale);
  const gateUiCopy = PAID_GATE_UI_COPY[locale] || PAID_GATE_UI_COPY.ko;
  const gateMotionTone: LoadingMotionTone =
    state.status === "paymentProcessing" || state.status === "paymentPreparing" || state.status === "paymentWindowOpen"
      ? "payment"
      : state.status === "hasEntitlement" || state.status === "paymentSuccess" || state.status === "savingUnlock" || state.status === "unlockSaving"
        ? "result"
        : "pass";
  // 🔴 단계가 있는 실패(취소·거절·결제 전 확인 실패)는 이 자리에서 다시 결제하게 한다 — 오버레이를 닫으면
  //    원래 결제 버튼으로 돌아간다(/points 로 보내지 않는다). 결제됐거나 결과를 모르는 단계(5·6)는
  //    결제 버튼을 내지 않고 보관함만 보여 준다(이중결제 방지).
  const showPayAction = (state.status === "readyToPay" || state.status === "noEntitlement" || state.status === "paymentFailed") && !state.paymentStage;
  const showStageRetry = state.status === "cancelled" || ((state.status === "paymentFailed" || state.status === "error" || state.status === "noEntitlement") && !!state.paymentStage && !paymentStageForbidsRepay(state.paymentStage));
  const showStageLibrary = state.status !== "cancelled" && !!state.paymentStage && paymentStageForbidsRepay(state.paymentStage) && (state.status === "paymentFailed" || state.status === "error" || state.status === "noEntitlement");
  const stageActionLabel = paymentFailureStageCopy(state.status === "cancelled" ? "cancelled" : state.paymentStage || "declined", locale).action;
  const libraryLabel: Record<LoadingLocale, string> = { ko: "보관함에서 확인하기", en: "Check your library", ja: "ライブラリで確認する", "zh-CN": "在记录库中查看", "zh-TW": "在紀錄庫中查看", vi: "Kiểm tra thư viện", hi: "अपनी लाइब्रेरी देखें", es: "Ver tu biblioteca", fr: "Consulter la bibliothèque", de: "Bibliothek öffnen", nl: "Bekijk je bibliotheek", ms: "Semak pustaka anda" };

  return (
    <PaidFeatureGateContext.Provider value={contextValue}>
      {children}
      {state.open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          data-paid-feature-gate-status={state.status}
          data-loading-phase={loadingPhase}
          className="fixed inset-0 z-[2147483002] flex items-end justify-center bg-[linear-gradient(180deg,rgba(3,6,18,.50),rgba(2,6,23,.72))] px-0 backdrop-blur-[14px] sm:items-center sm:px-4"
        >
          <div
            className="w-full overflow-y-auto rounded-t-[8px] border border-white/20 bg-[radial-gradient(circle_at_82%_10%,rgba(254,240,138,.16),transparent_32%),linear-gradient(145deg,rgba(15,23,42,.82),rgba(30,41,59,.68))] p-5 text-white shadow-[0_26px_90px_rgba(2,6,23,.58),inset_0_1px_0_rgba(255,255,255,.18)] backdrop-blur-[22px] sm:max-w-[440px] sm:rounded-[8px] sm:p-6"
            style={{ maxHeight: "min(88svh, 88dvh)", paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))", ...(isYeongnyangi ? { background: "linear-gradient(145deg, #302344, #1c152d)", borderColor: "#b99c6a", borderRadius: "28px 28px 0 0" } : {}) }}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" />
            {state.status === "cancelled" ? null : isYeongnyangi ? <div className="mb-4 flex flex-col items-center text-center" data-yeongnyangi-payment-host>
              <img src="/assets/yeongnyangi/hero.webp" width={128} height={128} alt="" className="h-32 w-32 object-contain" />
              <p className="mt-1 text-sm font-bold text-amber-100">영냥이가 네 상담을 챙기고 있어.</p>
            </div> : <PaymentPigVisual tone={gateMotionTone} />}
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-cyan-200/80">{copy.label}</p>
                <h2 className="m-0 text-[22px] font-black leading-[1.24] tracking-normal text-white">{copy.title}</h2>
              </div>
              <button
                type="button"
                aria-label={gateUiCopy.closeLabel}
                onClick={() => close(state.requestId)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-lg font-bold text-white/80"
              >
                ×
              </button>
            </div>
            <p className="whitespace-pre-line text-sm leading-[1.7] text-slate-200/90">{copy.message}</p>
            {showSkeleton ? (
              <LoadingProgressMotion
                phase={loadingPhase}
                step={gateProgressStep}
                tone={gateMotionTone}
                label={gateUiCopy.progressLabel}
                labels={gateUiCopy.progressSteps}
              />
            ) : null}
            {state.cost !== null && state.status !== "cancelled" && !(state.paymentStage && paymentStageForbidsRepay(state.paymentStage)) ? (
              <p className="mt-3 inline-flex rounded-full border border-amber-200/30 bg-amber-300/10 px-3 py-1 text-xs font-extrabold text-amber-100">
                {gateUiCopy.costPrefix} {formatPaidGateCost(state.cost, locale)}
              </p>
            ) : null}
            {showSkeleton ? (
              <div className="mt-5 grid gap-[9px]">
                <span className="h-3 w-full animate-pulse rounded-full bg-white/10" />
                <span className="h-3 w-[82%] animate-pulse rounded-full bg-white/10" />
                <span className="h-3 w-[64%] animate-pulse rounded-full bg-white/10" />
              </div>
            ) : null}
            {showStageRetry ? (
              <button
                type="button"
                data-paid-gate-stage-retry
                onClick={() => close(state.requestId)}
                className="mt-5 min-h-12 w-full rounded-[8px] bg-amber-100 px-4 text-sm font-black text-slate-950"
              >
                {stageActionLabel}
              </button>
            ) : null}
            {state.status === "cancelled" ? (
              <a href={isYeongnyangi ? "/records/?source=yeongnyangi" : "/records/"} className="mt-2 flex min-h-11 w-full items-center justify-center rounded-[8px] border border-white/20 px-4 text-sm font-bold text-white/85">
                {libraryLabel[locale]}
              </a>
            ) : null}
            {showStageLibrary ? (
              <a href={isYeongnyangi ? "/records/?source=yeongnyangi" : "/records/"} data-paid-gate-stage-library className="mt-5 flex min-h-12 w-full items-center justify-center rounded-[8px] bg-amber-100 px-4 text-sm font-black text-slate-950">
                {libraryLabel[locale]}
              </a>
            ) : null}
            {showPayAction ? (
              <button
                type="button"
                onClick={() => {
                  window.location.href = `/points?feature=${encodeURIComponent(state.featureId)}`;
                }}
                className="mt-5 min-h-12 w-full rounded-[8px] bg-amber-100 px-4 text-sm font-black text-slate-950"
              >
                {gateUiCopy.payAction}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </PaidFeatureGateContext.Provider>
  );
}

export function PaymentProcessingProvider({
  children,
}: PaymentProcessingProviderProps) {
  const pathname = usePathname();
  const profileOnly = pathname?.replace(/\/$/, "") === "/saju/career-style";
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingVariant, setProcessingVariant] = useState<PaymentLoadingVariant>("payment");
  const processingVariantRef = useRef<PaymentLoadingVariant>("payment");
  const overlayStateRef = useRef({ open: false, message: "", mode: "" });
  const completionCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [processingMessage, setProcessingMessageState] = useState(
    DEFAULT_PROCESSING_MESSAGE,
  );
  const [processingAction, setProcessingAction] = useState<PaymentProcessingAction | null>(null);

  // 유료 액션을 누르기 "전"에 구독 스냅샷을 데워 둔다. 스냅샷이 활성이면 이용권 보유자는 서버 왕복 없이
  // 즉시 통과하고(runBillingCoinGate의 낙관 fast-path), 그래서 서버가 느린 날에도 결제창으로 새지 않는다.
  // 지금까지는 useCoinGate 마운트에서만 워밍해 그 훅을 쓰지 않는 화면(AI 상담 등)이 전부 빠져 있었다.
  // 여기(앱 전역 Provider) 한 곳에 두면 화면마다 배선하는 중복이 없다. 이미 신선한 스냅샷이 있으면
  // warmSubscriptionSnapshotOnEntry가 조기 반환하므로 실제 요청은 TTL당 1회다.
  // billing-client/auth-store는 동적 import로만 참조한다 — 루트 레이아웃 번들을 키우지 않기 위해서다.
  useEffect(() => {
    if (typeof window === "undefined" || profileOnly) return;
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    let idleHandle: number | null = null;

    const warmIfAuthenticated = async () => {
      if (cancelled) return;
      try {
        const { getAuthState } = await import("../_lib/auth-store");
        if (cancelled || !getAuthState().isAuthenticated) return;
        const { warmSubscriptionSnapshotOnEntry } = await import("../_lib/billing-client");
        if (!cancelled) void warmSubscriptionSnapshotOnEntry();
      } catch {
        // 워밍 실패는 무시한다 — 첫 유료 액션이 종전대로 서버 판정으로 폴백한다.
      }
    };

    // 최초 진입 시점엔 인증이 아직 하이드레이션 전일 수 있어, 인증 상태 변화에도 한 번 더 시도한다.
    void warmIfAuthenticated();
    void (async () => {
      try {
        const { subscribeAuth } = await import("../_lib/auth-store");
        if (cancelled) return;
        unsubscribe = subscribeAuth(() => { void warmIfAuthenticated(); });
      } catch {
        // 구독 실패 시엔 위 1회 시도만으로 둔다.
      }
    })();

    // 🔴 만료를 메우는 재워밍. 이용권 미보유 스냅샷 TTL은 60초(보유자는 5분)인데 예열이 진입 1회뿐이라,
    // 1분 넘게 읽다가 누르는 사용자는 매번 서버 왕복 + 그게 느리면 "결제 처리 중" 화면까지 갔다.
    // 느린 경로가 미보유자 전용이었던 이유가 이 TTL 비대칭이다. 정적 셸이 #129에서 같은 문제를
    // 유휴+의도(pointerdown) 예열로 해결했고, React 경로에도 같은 방식을 둔다.
    // 새 쿨다운·새 dedup을 만들지 않는다 — warmSubscriptionSnapshotOnEntry가 신선한 스냅샷이 있으면
    // 조기 반환하고 in-flight 중복도 스스로 막으므로, 실제 요청은 '만료됐을 때만' 나간다(자기제한적).
    // TTL 자체는 늘리지 않는다: 이용권 구매 직후 무효화 훅이 없어 늘리면 방금 산 사용자가 '미보유'로 남는다.
    const warmOnIntent = () => { void warmIfAuthenticated(); };
    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    if (typeof idleWindow.requestIdleCallback === "function") {
      idleHandle = idleWindow.requestIdleCallback(warmOnIntent, { timeout: 4000 });
    }

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
      if (idleHandle !== null && typeof idleWindow.cancelIdleCallback === "function") {
        idleWindow.cancelIdleCallback(idleHandle);
      }
    };
  }, [profileOnly]);

  // 모바일 PG 는 결제를 시작한 화면 URL(+portone_redirect=1)로 상위 프레임을 되돌린다. React 기능 화면은
  // 결제 런타임을 클릭 때만 실행하므로, 복귀 문서에서 아무도 런타임을 실행하지 않으면 주문 확정과
  // usePaidResume 핸들러가 돌지 않아 결제 직후 입력 폼만 보인다(2026-11-18 실측: /life-book-ai/ 복귀 시
  // destiny-profile.js 요청 0건). 복귀 쿼리나 살아 있는 단건 티켓이 있을 때만 즉시 실행한다 — 확정·재개·
  // /points 제외 판정은 런타임이 스스로 한다.
  useEffect(() => {
    if (typeof window === "undefined" || profileOnly) return;
    if (!isPaymentReturnDocument()) return;
    let cancelled = false;
    void import("../_lib/billing-client")
      .then(({ loadPaidServiceRuntimeGate }) => (cancelled ? null : loadPaidServiceRuntimeGate()))
      .catch(() => {
        // 로드 실패 시에도 서버 재조정 크론과 다음 방문의 티켓 폴백이 확정을 이어 간다.
      });
    return () => { cancelled = true; };
  }, [profileOnly]);

  // First-paint resources take priority over the optional payment runtime download.
  // Warm on the first interactive pointer/keyboard intent; the existing click loader
  // still owns execution, readiness, retries and every server access check.
  useEffect(() => {
    if (typeof window === "undefined" || profileOnly) return;
    let cancelled = false;
    const prewarmPaidRuntimeGate = async () => {
      try {
        const { prefetchPaidServiceRuntimeGate } = await import("../_lib/billing-client");
        if (!cancelled) prefetchPaidServiceRuntimeGate();
      } catch {
        // The user-initiated payment loader remains responsible for retrying.
      }
    };
    const events = ["pointerover", "pointerdown", "focusin"] as const;
    const removeIntentListeners = () => {
      events.forEach(name => document.removeEventListener(name, warmOnIntent));
    };
    const warmOnIntent = (event: Event) => {
      if (!(event.target instanceof Element) || !event.target.closest("a[href], button, input, select, textarea, [role='button']")) return;
      removeIntentListeners();
      void prewarmPaidRuntimeGate();
    };
    events.forEach(name => document.addEventListener(name, warmOnIntent, { passive: true }));
    return () => { cancelled = true; removeIntentListeners(); };
  }, [profileOnly]);

  const setPaymentLoadingVariant = useCallback((variant: PaymentLoadingVariant) => {
    processingVariantRef.current = variant;
    setProcessingVariant(variant);
  }, []);

  const clearCompletionCloseTimer = useCallback(() => {
    if (completionCloseTimerRef.current) {
      clearTimeout(completionCloseTimerRef.current);
      completionCloseTimerRef.current = null;
    }
  }, []);

  const closeProcessingNow = useCallback(() => {
    clearCompletionCloseTimer();
    overlayStateRef.current = { open: false, message: "", mode: "" };
    setIsProcessing(false);
    setPaymentLoadingVariant("payment");
    setProcessingMessageState(DEFAULT_PROCESSING_MESSAGE);
    setProcessingAction(null);
  }, [clearCompletionCloseTimer, setPaymentLoadingVariant]);

  const startProcessing = useCallback((message?: string, variant?: PaymentLoadingVariant) => {
    clearCompletionCloseTimer();
    if (typeof message === "string" && message.trim()) {
      setProcessingMessageState(message);
    }
    overlayStateRef.current = { open: true, message: message || DEFAULT_PROCESSING_MESSAGE, mode: variant || resolvePaymentLoadingVariant(message) };
    setPaymentLoadingVariant(variant || resolvePaymentLoadingVariant(message));
    setIsProcessing(true);
    if (isPaymentCompletionVariant(variant || resolvePaymentLoadingVariant(message))) {
      // Loading the deferred renderer must not consume the visible welcome time.
      completionCloseTimerRef.current = setTimeout(closeProcessingNow, 10000);
    }
  }, [clearCompletionCloseTimer, setPaymentLoadingVariant, closeProcessingNow]);

  const stopProcessing = useCallback(() => {
    if (isPaymentCompletionVariant(processingVariantRef.current) && typeof window !== "undefined") {
      // A confirmed welcome closes from its presentation timer, not onPaid completion.
      return;
    }
    closeProcessingNow();
  }, [clearCompletionCloseTimer, closeProcessingNow]);

  const onCompletionPresented = useCallback(() => {
    if (!isPaymentCompletionVariant(processingVariantRef.current)) return;
    clearCompletionCloseTimer();
    completionCloseTimerRef.current = setTimeout(closeProcessingNow, 1500);
  }, [clearCompletionCloseTimer, closeProcessingNow]);

  const setProcessingMessage = useCallback((message: string) => {
    if (!message || !message.trim()) {
      clearCompletionCloseTimer();
      setProcessingMessageState(DEFAULT_PROCESSING_MESSAGE);
      setPaymentLoadingVariant("payment");
      return;
    }
    setProcessingMessageState(message);
    const nextVariant = resolvePaymentLoadingVariant(message);
    if (nextVariant !== processingVariantRef.current) clearCompletionCloseTimer();
    setPaymentLoadingVariant(nextVariant);
  }, [setPaymentLoadingVariant, clearCompletionCloseTimer]);

  useEffect(() => {
    return () => clearCompletionCloseTimer();
  }, [clearCompletionCloseTimer]);

  const applyReactPaymentOverlay = useCallback((show: boolean, message?: string, mode?: string) => {
    const nextMessage = String(message || "").trim() || DEFAULT_PROCESSING_MESSAGE;
    const nextMode = String(mode || "").trim();
    const previous = overlayStateRef.current;
    if (show) {
      // 🔴 결제창과 대기 화면이 겹치지 않게 한다. 셸의 _cdSetCoinGateOverlay 첫 줄과 같은 판정이며,
      // 이 Provider 가 그 함수를 갈아치우는 탓에 판정이 우회되던 것을 되살린 것이다.
      if (isPaymentWaitUiBlocked(nextMode)) return;
      if (previous.open && previous.message === nextMessage && previous.mode === nextMode) return;
      overlayStateRef.current = { open: true, message: nextMessage, mode: nextMode };
      closeStaticPaymentOverlay();
      const nextVariant = resolvePaymentLoadingVariant(nextMessage, nextMode);
      if (!(isPaymentCompletionVariant(nextVariant) && processingVariantRef.current === nextVariant && completionCloseTimerRef.current)) clearCompletionCloseTimer();
      setPaymentLoadingVariant(nextVariant);
      setProcessingMessageState(nextMessage);
      setIsProcessing(true);
      if (isPaymentCompletionVariant(nextVariant) && !completionCloseTimerRef.current) {
        completionCloseTimerRef.current = setTimeout(closeProcessingNow, 10000);
      }
      return;
    }
    if (!previous.open) {
      closeProcessingNow();
      return;
    }
    stopProcessing();
  }, [clearCompletionCloseTimer, closeProcessingNow, setPaymentLoadingVariant, stopProcessing]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const overlayWindow = window as PaymentOverlayWindow;
    const previousOverlay = overlayWindow._cdSetCoinGateOverlay;
    const onPaymentLoadingState = (event: Event) => {
      const detail = (event as CustomEvent<{ open?: boolean; message?: string; mode?: string }>).detail || {};
      applyReactPaymentOverlay(Boolean(detail.open), detail.message, detail.mode);
    };
    overlayWindow.__CD_REACT_PAYMENT_OVERLAY_OWNER__ = true;
    closeStaticPaymentOverlay();
    overlayWindow._cdSetCoinGateOverlay = applyReactPaymentOverlay;
    window.addEventListener("cd:payment-loading-state", onPaymentLoadingState);
    return () => {
      window.removeEventListener("cd:payment-loading-state", onPaymentLoadingState);
      if (overlayWindow._cdSetCoinGateOverlay === applyReactPaymentOverlay) {
        overlayWindow._cdSetCoinGateOverlay = previousOverlay;
      }
      if (overlayWindow.__CD_REACT_PAYMENT_OVERLAY_OWNER__) {
        delete overlayWindow.__CD_REACT_PAYMENT_OVERLAY_OWNER__;
      }
    };
  }, [applyReactPaymentOverlay]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const runtimeWindow = window as unknown as Record<string, unknown>;
    runtimeWindow.__CD_PAYMENT_PROCESSING__ = isProcessing;

    if (document?.body) {
      if (isProcessing) {
        document.body.dataset.cdVersionGuardBusy = "1";
      } else {
        delete document.body.dataset.cdVersionGuardBusy;
      }
    }

    window.dispatchEvent(new CustomEvent("cd:critical-operation-state", {
      detail: {
        isPaymentProcessing: isProcessing,
      },
    }));

    return () => {
      runtimeWindow.__CD_PAYMENT_PROCESSING__ = false;
      if (document?.body) {
        delete document.body.dataset.cdVersionGuardBusy;
      }
    };
  }, [isProcessing]);

  useEffect(() => {
    if (!isProcessing || typeof window === "undefined") return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      // PG(PortOne)는 모바일에서 결제를 상위 프레임 리다이렉트로 처리한다 — 그건 의도된 이동이므로
      // 막으면 "사이트를 나가시겠습니까?"가 뜨거나 이동 자체가 취소되어 결제창이 안 열린 것처럼 보인다.
      // 결제 런타임이 requestPayment 직전에 이 플래그를 세운다. isProcessing 이 false 로 flush 되는
      // 타이밍에 의존하지 않으려고 별도 플래그를 쓴다.
      if ((window as unknown as { __cdSuppressPaymentUnloadBlock?: boolean }).__cdSuppressPaymentUnloadBlock === true) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isProcessing]);

  const value = useMemo(
    () => ({
      isProcessing,
      isPaymentLoading: isProcessing,
      processingMessage,
      startProcessing,
      stopProcessing,
      setProcessingMessage,
      setProcessingAction,
      startPayment: startProcessing,
      endPayment: stopProcessing,
      setPaymentMessage: setProcessingMessage,
    }),
    [
      isProcessing,
      processingMessage,
      startProcessing,
      stopProcessing,
      setProcessingMessage,
      setProcessingAction,
    ],
  );

  return (
    <PaymentProcessingContext.Provider value={value}>
      <PaidFeatureGateProvider>
        {children}
        {isProcessing ? (
          <DeferredPaymentProcessingOverlay
            open
            variant={processingVariant}
            stage={resolvePaymentLoadingStage(processingVariant, processingMessage)}
            paymentType={resolvePaymentLoadingType(processingVariant, processingMessage)}
            statusMessage={processingMessage}
            actionLabel={processingAction?.label}
            onAction={processingAction?.onClick}
            onCompletionPresented={onCompletionPresented}
          />
        ) : null}
      </PaidFeatureGateProvider>
    </PaymentProcessingContext.Provider>
  );
}

export function usePaymentProcessing() {
  const context = useContext(PaymentProcessingContext);
  if (!context) {
    throw new Error("usePaymentProcessing must be used within PaymentProcessingProvider");
  }
  return context;
}

export const usePayment = usePaymentProcessing;

export function usePaidFeatureGate() {
  const context = useContext(PaidFeatureGateContext);
  if (!context) {
    throw new Error("usePaidFeatureGate must be used within PaidFeatureGateProvider");
  }
  return context;
}
