// 사용자 리뷰 전용 DB 스키마.
//
// worker/lib/models.js(웹·앱 공용)는 건드리지 않는다. mongoose 모델 레지스트리는 전역이라
// 여기서 등록해도 동일하게 동작한다(app-store-models.js 선례).

import { mongoose } from "./db.js";
import { scopedModel } from "./db-scope-connection.js";
import { addOperatorMail } from "./operator-mail-schema.js";

export const REVIEW_STATUSES = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  HIDDEN: "hidden",
});

export const REVIEW_STATUS_LIST = Object.freeze(Object.values(REVIEW_STATUSES));

// 사용자에게 공개되는 상태는 approved 하나뿐이다. 작성 직후는 항상 pending이라
// 관리자 승인 전에는 어떤 공개 조회 경로에서도 노출되지 않는다.
export const PUBLIC_REVIEW_STATUS = REVIEW_STATUSES.APPROVED;

const reviewSchema = new mongoose.Schema({
  // 작성자 — userId는 String(ContentEntitlement/PaidExecutionRecord 계열과 통일).
  // 관리자가 임의 닉네임으로 시딩한 리뷰는 userId가 빈 문자열일 수 있다.
  userId: { type: String, default: "", trim: true, maxlength: 120 },
  // authorName/authorImage는 스냅샷이다. User 문서가 바뀌거나 탈퇴해도 리뷰 카드가
  // 깨지지 않도록 작성 시점 값을 박아둔다(Insight.authorName 선례).
  authorName: { type: String, required: true, trim: true, maxlength: 40 },
  authorImage: { type: String, default: "", trim: true, maxlength: 500 },
  // 새 표시 항목에 동의한 후기만 사용한다. 이메일·생년월일 원문은 복제하지 않는다.
  publicAuthor: {
    maskedEmail: { type: String, default: "", maxlength: 20 },
    dayPillar: { type: String, default: "", maxlength: 2 },
    profileId: { type: String, default: "", maxlength: 80 },
    consentVersion: { type: String, default: "", maxlength: 60 },
    consentedAt: { type: Date, default: null },
  },

  // 상품 — 리뷰는 그룹(productId) 단위로 모으고, 실제 결제된 세부 키는 따로 남긴다.
  productId: { type: String, required: true, trim: true, maxlength: 80 },
  // productName도 스냅샷이다. paid-feature-registry의 reason은 변경 가능하고 일부는
  // 영문("Section daewun unlock")이라 표시명으로 쓸 수 없다.
  productName: { type: String, required: true, trim: true, maxlength: 120 },
  featureKey: { type: String, default: "", trim: true, maxlength: 120 },
  orderId: { type: String, default: "", trim: true, maxlength: 160 },

  // 내용
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, default: "", trim: true, maxlength: 60 },
  // 별점만으로도 접수할 수 있다. 선택형 태그와 한 줄 의견은 모두 선택 사항이다.
  body: { type: String, default: "", trim: true, maxlength: 1000 },
  quickTags: { type: [String], default: [] },
  // 신규 후기는 명시적으로 동의한 경우에만 공개된다. 기존 문서(undefined)는 기존 공개
  // 상태를 보존하고, 확인된 작성자 계정의 이메일만 가려 표시한다.
  publicConsent: { type: Boolean, default: false },
  publicConsentAt: { type: Date, default: null },
  privacyHold: { type: Boolean, default: false },
  locale: { type: String, enum: ["ko", "ja", "zh", "en"], default: "ko" },

  // SNS evidence is visible only to its author and administrators.
  socialProof: {
    platform: { type: String, default: "", maxlength: 30 },
    url: { type: String, default: "", maxlength: 2000 },
    disclosed: { type: Boolean, default: false },
  },

  // 상태
  status: { type: String, enum: REVIEW_STATUS_LIST, default: REVIEW_STATUSES.PENDING },
  // 구매 인증 배지는 "실제 구매 기록이 있다"는 사실 진술이다. 클라이언트 입력을 받지 않고
  // 서버가 review-eligibility로 재검증해 결정한다.
  isVerifiedPurchase: { type: Boolean, default: false },
  // isVerifiedPurchase 는 "돈이 오갔다", usageSource 는 "그 기록의 성격"이다.
  // 🔴 둘을 한 불리언에 뭉개지 말 것 — isVerifiedPurchase:false 는 지금 운영진 시딩
  // (createdByAdmin:true, 이용 기록 없음)을 뜻하는데, 여기에 다른 뜻을 얹으면 화면에서
  // 구분이 사라진다. 배지 분기는 반드시 usageSource 로 하고 !isVerifiedPurchase 로 하지 말 것.
  // "free"(무료 이용 기록으로 얻은 자격)는 아직 쓰이지 않는다 — 그 소스를 만드는 작업이
  // 뒤따르므로 enum 만 미리 열어 둔다. 값을 쓰는 코드가 없어 이 PR 의 동작은 변하지 않는다.
  usageSource: { type: String, enum: ["", "purchase", "free"], default: "" },
  createdByAdmin: { type: Boolean, default: false },

  // 검수 + 향후 AI 검수 확장 슬롯
  approvedAt: { type: Date, default: null },
  reviewedBy: { type: String, default: "", trim: true, maxlength: 120 },
  adminNote: { type: String, default: "", trim: true, maxlength: 500 },
  autoFlagReasons: { type: [String], default: [] },
  aiReviewScore: { type: Number, default: null },
  aiFlagReason: { type: String, default: "", trim: true, maxlength: 300 },

  // ── 후기 작성 보상(월정석). 승인(status:"approved") 전환 시 1회 자동 지급된다.
  // ledgerSourceId 가 MonthlyCreditLedger 의 sourceId 와 같아 같은 리뷰를 반려했다가 다시
  // 승인해도 중복 지급되지 않는다(grantMonthlyCreditLotDetailed 의 lotId 멱등).
  // 🔴 feedback-models.js 의 bugReward 와 같은 모양이다 — 형태를 갈라 두면 두 보상의
  // 회계 조회가 갈라진다. 지급 로직 정본은 worker/lib/review-reward.js 하나다.
  reviewReward: {
    granted: { type: Boolean, default: false },
    amount: { type: Number, default: 0, min: 0 },
    grantedAt: { type: Date, default: null },
    grantedBy: { type: String, default: "", trim: true, maxlength: 120 },
    ledgerSourceId: { type: String, default: "", trim: true, maxlength: 160 },
  },

  // Created atomically with a new grant. Existing receipts have no scheduled mail.
  rewardMail: {
    state: String,
    dueAt: Date,
    attempts: Number,
    firstAttemptAt: Date,
    sentAt: Date,
  },

  // 노출 시각. 관리자가 임의로 지정할 수 있어야 하므로 createdAt과 분리한다.
  displayedAt: { type: Date, default: Date.now },
}, { timestamps: true, collection: "reviews" });

addOperatorMail(reviewSchema);
// 공개 목록(전체 / 상품별 / 평점순)
reviewSchema.index({ status: 1, displayedAt: -1 });
reviewSchema.index({ productId: 1, status: 1, displayedAt: -1 });
reviewSchema.index({ productId: 1, status: 1, rating: -1 });
reviewSchema.index({ "rewardMail.dueAt": 1 }, { sparse: true });
// 관리자 검수 대기열
reviewSchema.index({ status: 1, createdAt: -1 });
// Repeat submissions are allowed. _id remains the atomic submission/reward identity.
// Existing installations must drop user_product_unique_nonadmin using the explicit migration.
reviewSchema.index({ userId: 1, createdAt: -1 });

export const Review = scopedModel(mongoose.models.Review || mongoose.model("Review", reviewSchema));

export const REVIEW_BODY_MIN_LENGTH = 0;
export const REVIEW_BODY_MAX_LENGTH = 1000;
export const REVIEW_TITLE_MAX_LENGTH = 60;
