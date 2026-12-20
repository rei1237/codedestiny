"use client";
import MasterInputGuide from '@/app/components/MasterInputGuide';
import { focusStoryStart } from "@/app/consultations/story-start";
import MasterRoomScene from "@/app/components/expert-consulting/MasterRoomScene";
import SavedBirthProfilePicker from "@/app/components/SavedBirthProfilePicker";
import BirthTimeInput from "@/app/components/BirthTimeInput";
import { clearLoginWallDraft, goToLoginKeepingDraft, keepLoginWallDraft, mergeDraftShape, revealLoginWallResume, takeLoginWallDraft } from "@/app/_lib/login-wall-draft";

import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";

import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Loader2,
  Moon,
  Sparkles,
  UserRound,
  WalletCards,
} from "lucide-react";
import intro from "@/app/components/expert-consulting/PremiumConsultationIntro.module.css";
import { rememberTossTeaPrice, type TossTeaPriceComponent, type TossTeaPriceSelection } from "@/src/features/fortune-tea-house/lib/tossPriceSelection";
import { PriceBadge } from "@/app/components/PriceBadge";
import ProductJourneyLinks, { useProductView } from "@/app/components/ProductJourneyLinks";
import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";
import ReviewProof from "@/app/components/ReviewProof";
import { PAID_DELIVERY_PROMISE } from "@/lib/records/delivery-promise";
import ProductMasterStrip from "@/app/components/ProductMasterStrip";
import { birthSummary, PurchasePriceLine, PurchaseSummary } from "@/app/components/purchase-flow/PurchaseFacts";
import { storyBenefits } from "@/lib/brand/consultation-stories.mjs";
import MasterProfile from "@/components/fortune/MasterProfile";
import GenerationProgress, { GENERATION_ARCHIVE_STATUS_LABEL, GENERATION_TIME_LONG, GENERATION_TIME_VARIES, LEAVE_SAFE_NOTICE } from "@/components/fortune/GenerationProgress";
import { masterProfiles, productMasters } from "@/components/fortune/master-profiles";
import { ExpertStickyCta, ExpertValueCards } from "@/app/components/expert-consulting/ExpertConsultationFrame";
import { toDisplayText } from "@/lib/llm-text";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  beginPaidFeatureGateCheck,
  completePaidFeatureGateCheck,
  failPaidFeatureGateCheck,
  holdPaidFeatureGateOpen,
  releasePaidFeatureGate,
  runBillingCoinGate,
} from "@/app/_lib/billing-client";
import { FLOW_V2 } from "@/lib/flow-v2/flags.mjs";
import { usePaymentSheetGate } from "@/app/consultations/[slug]/_flow-v2/PaymentSheet";
import { packPaidResumeArg, reportPaidResumeOutcome, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { readAiProfileSeed, type AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import { useAiProfileSeed } from "@/app/hooks/useAiProfileSeed";
import { useRouter } from "next/navigation";
import { friendlyErrorMessage } from "@/app/_lib/friendly-error";
import { prepareLifeBook, readLifeBookRetryOffer, requestLifeBookRefund, requestLifeBookRetry, runGenerateWave, type LifeBookRetryOffer } from "./lifeBookApi";
import {
  FAILURE_COPY,
  MODE_FALLBACK_PRICE,
  MODE_FEATURE_KEY,
  PHASE_COPY,
  REASON_COPY,
  reasonCopy,
} from "./lifeBookCopy";
import { detectLocale } from "@/lib/i18n/dictionary";
import { getCurrentLoadingLocale, type LoadingLocale } from "@/constants/loadingMessages";

type AccessType = "pass" | "paid" | "subscription" | "admin";
type CalendarType = "solar" | "lunar";
type GenderType = "male" | "female" | "unknown" | "";
type FocusAreaType = "overall" | "love" | "money" | "career" | "relationship" | "family" | "lifePurpose" | "turningPoint";
type FlowStatus = "idle" | "opening" | "payment" | "generating" | "navigating" | "completed" | "error";

type LifeBookMode = "lifeBook" | "lifeFortune";

type LifeBookCopy = {
  focusLabel: Record<FocusAreaType, string>;
  focusHint: Record<FocusAreaType, string>;
  previewChapters: string[];
  heroBadges: string[];
  birthTimeRequiredMessage: string;
  modeOptions: Record<LifeBookMode, { label: string; desc: string }>;
  genderFemale: string;
  genderMale: string;
  genderUnknown: string;
  genderUnselected: string;
  heroTitle: string;
  heroDescription: string;
  passCheckTitle: string;
  passCheckCompleteTitle: string;
  passCheckCompleteMessage: string;
  passCheckFailedTitle: string;
  readyCheckHeading: string;
  nameLabel: string;
  birthDateLabel: string;
  focusAreaLabel: string;
  notYetFilled: string;
  formHeading: string;
  formDescription: string;
  profileLoadAria: string;
  profileLoadCta: string;
  reportTypeAria: string;
  nameOrNicknameLabel: string;
  namePlaceholder: string;
  genderFieldLabel: string;
  birthDateFieldLabel: string;
  calendarFieldLabel: string;
  solarLabel: string;
  lunarLabel: string;
  birthTimeFieldLabel: string;
  birthTimeUnknownLabel: string;
  focusAreaFieldLabel: string;
  priceLabelPrefix: string;
  openingCta: string;
  openCta: (mode: LifeBookMode) => string;
  retryStoryLabel: string;
  retryGenerationAria: string;
  nextChapterWaitingHeading: string;
  nameMissing: string;
  notEntered: string;
  unknownLabel: string;
  generateCta: string;
  writingHeading: string;
  writingDescription: string;
  writingProgressAria: string;
  writingStatus: string;
  writingCountUnit: string;
  writingElapsedLabel: string;
  leaveSafeNotice: string;
  completedHeading: string;
  completedDescription: string;
  openResultCta: string;
  openNewTabCta: string;
};

const LIFE_BOOK_CLIENT_EN: LifeBookCopy = {
  focusLabel: {
    overall: "Overall Life Flow",
    love: "Love & Relationships",
    money: "Wealth & Reality",
    career: "Work & Talent",
    relationship: "Relationships",
    family: "Family & Roots",
    lifePurpose: "Life Purpose",
    turningPoint: "Turning Point",
  },
  focusHint: {
    overall: "A broad reading of the big scenes across your whole life.",
    love: "A deep look at how your heart opens and connects.",
    money: "Examines the flow of money and stability building up.",
    career: "Looks at your innate role and direction toward achievement.",
    relationship: "Sorts out the patterns that repeat between you and others.",
    family: "Reads your close bonds and long-held feelings.",
    lifePurpose: "Illuminates the attitude worth holding onto for the long run.",
    turningPoint: "Examines the timing of moving into the next chapter.",
  },
  previewChapters: [
    "Chapter 1 The Archetype of Your Innate Chart",
    "Chapter 2 Personality and Temperament",
    "Chapter 3 Talent and Direction of Work",
    "Chapter 4 Love and Relationships",
    "Chapter 5 Wealth and the Foundation of Reality",
    "Chapter 6 Relationships and Family",
    "Chapter 7 Health and the Balance of Elements",
    "Chapter 8 The Big Scenes of Life Seen Through Major Luck",
    "Chapter 9 Advice for the Near Future",
    "Chapter 10 The Final Sentence of the Book of Life",
  ],
  heroBadges: ["Innate Chart", "Major & Annual Luck", "Love & Relationships", "Wealth & Career", "Life Purpose", "Turning Point"],
  birthTimeRequiredMessage: "Please enter your birth time or select 'birth time unknown'.",
  modeOptions: {
    lifeBook: { label: "Book of Life", desc: "An emotional narrative report that reads your life like a book" },
    lifeFortune: { label: "Life Fortune", desc: "A precise diagnostic report centered on Day Master/Yongshin/Major Luck evidence" },
  },
  genderFemale: "Female",
  genderMale: "Male",
  genderUnknown: "Private",
  genderUnselected: "Not selected",
  heroTitle: "Book of Life Expert Reading",
  heroDescription: "We weave the sentences of your innate chart with the texture of time you've lived through, and read the scenes ahead of you like a book.",
  passCheckTitle: "Checking Pass",
  passCheckCompleteTitle: "Pass Check Complete",
  passCheckCompleteMessage: "Pass check complete. Preparing your Book of Life.",
  passCheckFailedTitle: "Pass Check Failed",
  readyCheckHeading: "What to Check Before Opening the Book",
  nameLabel: "Name:",
  birthDateLabel: "Birth Date:",
  focusAreaLabel: "Focus Area:",
  notYetFilled: "Not yet filled in",
  formHeading: "Information to Open Your Book of Life",
  formDescription: "This information is used to calculate the base chart for building your life interpretation book.",
  profileLoadAria: "Load birth info from your profile card",
  profileLoadCta: "Load from profile card",
  reportTypeAria: "Select report type",
  nameOrNicknameLabel: "Name or Nickname",
  namePlaceholder: "Name",
  genderFieldLabel: "Gender",
  birthDateFieldLabel: "Birth Date",
  calendarFieldLabel: "Calendar",
  solarLabel: "Solar",
  lunarLabel: "Lunar",
  birthTimeFieldLabel: "Birth Time",
  birthTimeUnknownLabel: "Birth time unknown",
  focusAreaFieldLabel: "Report Focus Area",
  priceLabelPrefix: "Reading price ",
  openingCta: "Opening the book...",
  openCta: (mode) => (mode === "lifeFortune" ? "Open Life Fortune" : "Open Book of Life"),
  retryStoryLabel: "Continue the Story Again",
  retryGenerationAria: "Retry generating the Book of Life",
  nextChapterWaitingHeading: "An Unwritten Next Chapter Awaits",
  nameMissing: "Name not entered",
  notEntered: "Not entered",
  unknownLabel: "Unknown",
  generateCta: "Generate Book of Life",
  writingHeading: "Your Book of Life Is Being Written",
  writingDescription: "We're weaving the frame of your chart with the flow of time to complete each chapter in turn.",
  writingProgressAria: "Book of Life writing progress",
  writingStatus: "Writing each part of your book",
  writingCountUnit: "parts done",
  writingElapsedLabel: "Elapsed",
  leaveSafeNotice: "Closing this screen won't lose the reading you paid for. Reopen it to keep writing, and if you stay away for a while, the server finishes it and saves it to your records.",
  completedHeading: "Your Completed Book of Life Has Opened",
  completedDescription: "If the screen didn't move automatically, use the button below to open the result page.",
  openResultCta: "Open the Completed Book of Life",
  openNewTabCta: "Open in a New Tab",
};

const LIFE_BOOK_CLIENT_COPY: Partial<Record<LoadingLocale, LifeBookCopy>> = {
  ko: {
    focusLabel: {
      overall: "전체 인생 흐름",
      love: "사랑과 인연",
      money: "재물과 현실",
      career: "일과 재능",
      relationship: "인간관계",
      family: "가족과 뿌리",
      lifePurpose: "삶의 목적",
      turningPoint: "인생 전환점",
    },
    focusHint: {
      overall: "삶 전체의 큰 장면을 넓게 읽습니다.",
      love: "마음이 열리고 이어지는 방식을 깊게 봅니다.",
      money: "돈과 안정이 쌓이는 흐름을 살핍니다.",
      career: "타고난 역할과 성취의 방향을 봅니다.",
      relationship: "사람 사이에서 반복되는 결을 정리합니다.",
      family: "가까운 인연과 오래된 마음을 읽습니다.",
      lifePurpose: "오래 붙잡아야 할 태도를 비춥니다.",
      turningPoint: "다음 장으로 넘어가는 시기를 살핍니다.",
    },
    previewChapters: [
      "제1장 타고난 사주의 원형",
      "제2장 성격과 기질",
      "제3장 재능과 일의 방향",
      "제4장 사랑과 인연",
      "제5장 재물과 현실 기반",
      "제6장 인간관계와 가족의 장",
      "제7장 건강과 조후의 균형",
      "제8장 대운으로 보는 인생의 큰 장면",
      "제9장 가까운 시기의 세운 조언",
      "제10장 인생의 책 마지막 문장",
    ],
    heroBadges: ["타고난 사주", "대운과 세운", "사랑과 인연", "재물과 직업", "삶의 목적", "인생 전환점"],
    birthTimeRequiredMessage: "출생시간을 입력하거나 출생시간 모름을 선택해 주세요.",
    modeOptions: {
      lifeBook: { label: "인생의 책", desc: "삶을 한 권의 책으로 읽어 주는 감성 서사 리포트" },
      lifeFortune: { label: "인생 총운", desc: "일간·용신·대운 근거 중심의 정밀 진단 리포트" },
    },
    genderFemale: "여성",
    genderMale: "남성",
    genderUnknown: "비공개",
    genderUnselected: "미선택",
    heroTitle: "인생의 책",
    heroDescription: "당신이 타고난 사주의 문장과 지나온 시간의 결을 엮어, 앞으로 펼쳐질 인생의 장면을 한 권의 책처럼 읽어드립니다.",
    passCheckTitle: "이용권 확인",
    passCheckCompleteTitle: "이용권 확인 완료",
    passCheckCompleteMessage: "이용권 확인이 끝났습니다. 인생의 책을 준비하고 있습니다.",
    passCheckFailedTitle: "이용권 확인 실패",
    readyCheckHeading: "책을 열기 전 확인할 것",
    nameLabel: "이름:",
    birthDateLabel: "생년월일:",
    focusAreaLabel: "강조 영역:",
    notYetFilled: "아직 비어 있습니다",
    formHeading: "인생의 책을 열기 위한 정보",
    formDescription: "이 정보는 한 권의 인생 해석서를 구성하기 위한 기본 명식 계산에 사용됩니다.",
    profileLoadAria: "프로필 카드에서 출생 정보 불러오기",
    profileLoadCta: "프로필 카드에서 불러오기",
    reportTypeAria: "리포트 형태 선택",
    nameOrNicknameLabel: "이름 또는 닉네임",
    namePlaceholder: "이름",
    genderFieldLabel: "성별",
    birthDateFieldLabel: "생년월일",
    calendarFieldLabel: "달력 기준",
    solarLabel: "양력",
    lunarLabel: "음력",
    birthTimeFieldLabel: "출생시간",
    birthTimeUnknownLabel: "출생시간 모름",
    focusAreaFieldLabel: "리포트 강조 영역",
    priceLabelPrefix: "상담 이용 가격 ",
    openingCta: "책을 여는 중...",
    openCta: (mode) => (mode === "lifeFortune" ? "인생 총운 펼치기" : "인생의 책 펼치기"),
    retryStoryLabel: "다시 이야기 이어가기",
    retryGenerationAria: "인생의 책 생성 다시 시도",
    nextChapterWaitingHeading: "아직 쓰이지 않은 다음 장이 기다리고 있습니다",
    nameMissing: "이름 미입력",
    notEntered: "미입력",
    unknownLabel: "모름",
    generateCta: "인생의 책 생성하기",
    writingHeading: "윤달이 당신의 인생의 책을 쓰고 있어요",
    writingDescription: "사주의 뼈대와 시간의 흐름을 엮어 책의 각 부분을 쓰고, 다 쓴 부분부터 저장해요.",
    writingProgressAria: "인생의 책 집필 진행률",
    writingStatus: "책의 각 부분을 쓰고 있어요",
    writingCountUnit: "부분 완성",
    writingElapsedLabel: "경과",
    leaveSafeNotice: LEAVE_SAFE_NOTICE,
    completedHeading: "완성된 인생의 책이 열렸습니다",
    completedDescription: "화면이 자동으로 넘어가지 않았다면 아래 버튼으로 결과 페이지를 열어 주세요.",
    openResultCta: "완성된 인생의 책 열기",
    openNewTabCta: "새 탭에서 열기",
  },
  en: LIFE_BOOK_CLIENT_EN,
  ja: {
    focusLabel: {
      overall: "人生全体の流れ",
      love: "恋愛と縁",
      money: "財運と現実",
      career: "仕事と才能",
      relationship: "人間関係",
      family: "家族とルーツ",
      lifePurpose: "人生の目的",
      turningPoint: "人生の転機",
    },
    focusHint: {
      overall: "人生全体の大きな場面を広く読み解きます。",
      love: "心が開き、つながる仕方を深く見つめます。",
      money: "お金と安定が積み上がる流れを見ます。",
      career: "生まれ持った役割と成功の方向を見ます。",
      relationship: "人との間で繰り返されるパターンを整理します。",
      family: "近しい縁と長年の想いを読み解きます。",
      lifePurpose: "長く持ち続けるべき姿勢を照らします。",
      turningPoint: "次の章に進む時期を見ます。",
    },
    previewChapters: [
      "第1章 生まれ持った命式の原型",
      "第2章 性格と気質",
      "第3章 才能と仕事の方向",
      "第4章 恋愛と縁",
      "第5章 財運と現実の基盤",
      "第6章 人間関係と家族の章",
      "第7章 健康と調和のバランス",
      "第8章 大運で見る人生の大きな場面",
      "第9章 近い将来へのアドバイス",
      "第10章 人生の本 最後の一文",
    ],
    heroBadges: ["生まれ持った命式", "大運と歳運", "恋愛と縁", "財運と仕事", "人生の目的", "人生の転機"],
    birthTimeRequiredMessage: "出生時刻を入力するか、出生時刻不明を選択してください。",
    modeOptions: {
      lifeBook: { label: "人生の本", desc: "人生を一冊の本として読み解く感性的なストーリーレポート" },
      lifeFortune: { label: "人生総運", desc: "日干・用神・大運の根拠を中心にした精密診断レポート" },
    },
    genderFemale: "女性",
    genderMale: "男性",
    genderUnknown: "非公開",
    genderUnselected: "未選択",
    heroTitle: "人生の本 専門家相談",
    heroDescription: "生まれ持った命式の文章と歩んできた時間の織りを編み込み、これから広がる人生の場面を一冊の本のように読み解きます。",
    passCheckTitle: "利用権確認",
    passCheckCompleteTitle: "利用権確認完了",
    passCheckCompleteMessage: "利用権の確認が終わりました。人生の本を準備しています。",
    passCheckFailedTitle: "利用権確認失敗",
    readyCheckHeading: "本を開く前に確認すること",
    nameLabel: "名前：",
    birthDateLabel: "生年月日：",
    focusAreaLabel: "強調領域：",
    notYetFilled: "まだ入力されていません",
    formHeading: "人生の本を開くための情報",
    formDescription: "この情報は、あなたの人生解釈書を構成するための基本命式計算に使用されます。",
    profileLoadAria: "プロフィールカードから出生情報を読み込む",
    profileLoadCta: "プロフィールカードから読み込む",
    reportTypeAria: "レポート形式を選択",
    nameOrNicknameLabel: "名前またはニックネーム",
    namePlaceholder: "名前",
    genderFieldLabel: "性別",
    birthDateFieldLabel: "生年月日",
    calendarFieldLabel: "暦の基準",
    solarLabel: "陽暦",
    lunarLabel: "陰暦",
    birthTimeFieldLabel: "出生時刻",
    birthTimeUnknownLabel: "出生時刻不明",
    focusAreaFieldLabel: "レポート強調領域",
    priceLabelPrefix: "相談利用価格 ",
    openingCta: "本を開いています...",
    openCta: (mode) => (mode === "lifeFortune" ? "人生総運を開く" : "人生の本を開く"),
    retryStoryLabel: "もう一度物語を続ける",
    retryGenerationAria: "人生の本の生成を再試行",
    nextChapterWaitingHeading: "まだ書かれていない次の章が待っています",
    nameMissing: "名前未入力",
    notEntered: "未入力",
    unknownLabel: "不明",
    generateCta: "人生の本を生成する",
    writingHeading: "あなたの人生の本を執筆しています",
    writingDescription: "命式の骨組みと時の流れを編み込み、各章を順に完成させています。",
    writingProgressAria: "人生の本 執筆進捗",
    writingStatus: "本の各パートを執筆しています",
    writingCountUnit: "パート完成",
    writingElapsedLabel: "経過",
    leaveSafeNotice: "画面を閉じても、お支払い済みの相談は消えません。もう一度開くと続きから書き、しばらく離れていてもサーバーが仕上げて記録に保存します。",
    completedHeading: "完成した人生の本が開きました",
    completedDescription: "画面が自動的に切り替わらなかった場合は、下のボタンで結果ページを開いてください。",
    openResultCta: "完成した人生の本を開く",
    openNewTabCta: "新しいタブで開く",
  },
  "zh-CN": {
    focusLabel: {
      overall: "整体人生走势",
      love: "爱情与缘分",
      money: "财富与现实",
      career: "事业与才能",
      relationship: "人际关系",
      family: "家庭与根源",
      lifePurpose: "人生目标",
      turningPoint: "人生转折点",
    },
    focusHint: {
      overall: "广泛解读人生整体的重大场景。",
      love: "深入探讨心扉打开与情感连接的方式。",
      money: "关注金钱与稳定累积的走势。",
      career: "审视天赋角色与成就方向。",
      relationship: "梳理人与人之间反复出现的模式。",
      family: "解读亲近的缘分与长久的情感。",
      lifePurpose: "照亮值得长久坚持的态度。",
      turningPoint: "审视迈向下一章的时机。",
    },
    previewChapters: [
      "第1章 与生俱来的命盘原型",
      "第2章 性格与气质",
      "第3章 才能与事业方向",
      "第4章 爱情与缘分",
      "第5章 财富与现实基础",
      "第6章 人际关系与家庭",
      "第7章 健康与五行平衡",
      "第8章 大运所见人生重大场景",
      "第9章 近期流年建议",
      "第10章 人生之书的最后一句",
    ],
    heroBadges: ["与生俱来的命盘", "大运与流年", "爱情与缘分", "财富与事业", "人生目标", "人生转折点"],
    birthTimeRequiredMessage: "请输入出生时间，或选择“出生时间不详”。",
    modeOptions: {
      lifeBook: { label: "人生之书", desc: "将人生解读为一本书的感性叙事报告" },
      lifeFortune: { label: "人生总运", desc: "以日干·用神·大运依据为核心的精密诊断报告" },
    },
    genderFemale: "女性",
    genderMale: "男性",
    genderUnknown: "不公开",
    genderUnselected: "未选择",
    heroTitle: "人生之书 专家咨询",
    heroDescription: "将您与生俱来的命盘文字与走过的岁月纹理编织在一起，像一本书一样解读展开在您面前的人生场景。",
    passCheckTitle: "确认使用权",
    passCheckCompleteTitle: "使用权确认完成",
    passCheckCompleteMessage: "使用权确认已完成，正在为您准备人生之书。",
    passCheckFailedTitle: "使用权确认失败",
    readyCheckHeading: "打开这本书前请确认",
    nameLabel: "姓名：",
    birthDateLabel: "出生日期：",
    focusAreaLabel: "重点领域：",
    notYetFilled: "尚未填写",
    formHeading: "打开人生之书所需的信息",
    formDescription: "此信息将用于计算构成您人生解读书的基本命盘。",
    profileLoadAria: "从个人资料卡加载出生信息",
    profileLoadCta: "从个人资料卡加载",
    reportTypeAria: "选择报告类型",
    nameOrNicknameLabel: "姓名或昵称",
    namePlaceholder: "姓名",
    genderFieldLabel: "性别",
    birthDateFieldLabel: "出生日期",
    calendarFieldLabel: "历法基准",
    solarLabel: "阳历",
    lunarLabel: "阴历",
    birthTimeFieldLabel: "出生时间",
    birthTimeUnknownLabel: "出生时间不详",
    focusAreaFieldLabel: "报告重点领域",
    priceLabelPrefix: "咨询使用价格 ",
    openingCta: "正在打开书本...",
    openCta: (mode) => (mode === "lifeFortune" ? "展开人生总运" : "展开人生之书"),
    retryStoryLabel: "重新续写故事",
    retryGenerationAria: "重新生成人生之书",
    nextChapterWaitingHeading: "尚未书写的下一章正在等待",
    nameMissing: "姓名未填写",
    notEntered: "未填写",
    unknownLabel: "不详",
    generateCta: "生成人生之书",
    writingHeading: "正在为您撰写人生之书",
    writingDescription: "正在编织命盘的骨架与时间的流动，依次完成各章。",
    writingProgressAria: "人生之书撰写进度",
    writingStatus: "正在撰写书的各个部分",
    writingCountUnit: "部分已完成",
    writingElapsedLabel: "已用时间",
    leaveSafeNotice: "关闭页面也不会丢失已付款的咨询。重新打开会接着写；如果长时间离开，服务器会把它写完并保存到记录中。",
    completedHeading: "您完成的人生之书已开启",
    completedDescription: "如果画面没有自动跳转，请使用下方按钮打开结果页面。",
    openResultCta: "打开已完成的人生之书",
    openNewTabCta: "在新标签页中打开",
  },
  "zh-TW": {
    focusLabel: {
      overall: "整體人生走勢",
      love: "愛情與緣分",
      money: "財富與現實",
      career: "事業與才能",
      relationship: "人際關係",
      family: "家庭與根源",
      lifePurpose: "人生目標",
      turningPoint: "人生轉捩點",
    },
    focusHint: {
      overall: "廣泛解讀人生整體的重大場景。",
      love: "深入探討心扉打開與情感連結的方式。",
      money: "關注金錢與穩定累積的走勢。",
      career: "審視天賦角色與成就方向。",
      relationship: "梳理人與人之間反覆出現的模式。",
      family: "解讀親近的緣分與長久的情感。",
      lifePurpose: "照亮值得長久堅持的態度。",
      turningPoint: "審視邁向下一章的時機。",
    },
    previewChapters: [
      "第1章 與生俱來的命盤原型",
      "第2章 性格與氣質",
      "第3章 才能與事業方向",
      "第4章 愛情與緣分",
      "第5章 財富與現實基礎",
      "第6章 人際關係與家庭",
      "第7章 健康與五行平衡",
      "第8章 大運所見人生重大場景",
      "第9章 近期流年建議",
      "第10章 人生之書的最後一句",
    ],
    heroBadges: ["與生俱來的命盤", "大運與流年", "愛情與緣分", "財富與事業", "人生目標", "人生轉捩點"],
    birthTimeRequiredMessage: "請輸入出生時間，或選擇「出生時間不詳」。",
    modeOptions: {
      lifeBook: { label: "人生之書", desc: "將人生解讀為一本書的感性敘事報告" },
      lifeFortune: { label: "人生總運", desc: "以日干·用神·大運依據為核心的精密診斷報告" },
    },
    genderFemale: "女性",
    genderMale: "男性",
    genderUnknown: "不公開",
    genderUnselected: "未選擇",
    heroTitle: "人生之書 專家諮詢",
    heroDescription: "將您與生俱來的命盤文字與走過的歲月紋理編織在一起，像一本書一樣解讀展開在您面前的人生場景。",
    passCheckTitle: "確認使用權",
    passCheckCompleteTitle: "使用權確認完成",
    passCheckCompleteMessage: "使用權確認已完成，正在為您準備人生之書。",
    passCheckFailedTitle: "使用權確認失敗",
    readyCheckHeading: "打開這本書前請確認",
    nameLabel: "姓名：",
    birthDateLabel: "出生日期：",
    focusAreaLabel: "重點領域：",
    notYetFilled: "尚未填寫",
    formHeading: "打開人生之書所需的資訊",
    formDescription: "此資訊將用於計算構成您人生解讀書的基本命盤。",
    profileLoadAria: "從個人資料卡載入出生資訊",
    profileLoadCta: "從個人資料卡載入",
    reportTypeAria: "選擇報告類型",
    nameOrNicknameLabel: "姓名或暱稱",
    namePlaceholder: "姓名",
    genderFieldLabel: "性別",
    birthDateFieldLabel: "出生日期",
    calendarFieldLabel: "曆法基準",
    solarLabel: "陽曆",
    lunarLabel: "陰曆",
    birthTimeFieldLabel: "出生時間",
    birthTimeUnknownLabel: "出生時間不詳",
    focusAreaFieldLabel: "報告重點領域",
    priceLabelPrefix: "諮詢使用價格 ",
    openingCta: "正在打開書本...",
    openCta: (mode) => (mode === "lifeFortune" ? "展開人生總運" : "展開人生之書"),
    retryStoryLabel: "重新續寫故事",
    retryGenerationAria: "重新生成人生之書",
    nextChapterWaitingHeading: "尚未書寫的下一章正在等待",
    nameMissing: "姓名未填寫",
    notEntered: "未填寫",
    unknownLabel: "不詳",
    generateCta: "生成人生之書",
    writingHeading: "正在為您撰寫人生之書",
    writingDescription: "正在編織命盤的骨架與時間的流動，依序完成各章。",
    writingProgressAria: "人生之書撰寫進度",
    writingStatus: "正在撰寫書的各個部分",
    writingCountUnit: "部分已完成",
    writingElapsedLabel: "已用時間",
    leaveSafeNotice: "關閉頁面也不會遺失已付款的諮詢。重新開啟會接著寫；如果長時間離開，伺服器會把它寫完並儲存到紀錄中。",
    completedHeading: "您完成的人生之書已開啟",
    completedDescription: "如果畫面沒有自動跳轉，請使用下方按鈕打開結果頁面。",
    openResultCta: "打開已完成的人生之書",
    openNewTabCta: "在新分頁中打開",
  },
  vi: {
    focusLabel: {
      overall: "Dòng chảy cuộc đời tổng thể",
      love: "Tình yêu và nhân duyên",
      money: "Tài lộc và hiện thực",
      career: "Công việc và tài năng",
      relationship: "Các mối quan hệ",
      family: "Gia đình và cội nguồn",
      lifePurpose: "Mục đích cuộc đời",
      turningPoint: "Bước ngoặt cuộc đời",
    },
    focusHint: {
      overall: "Đọc rộng những cảnh lớn xuyên suốt cuộc đời bạn.",
      love: "Nhìn sâu vào cách trái tim mở ra và kết nối.",
      money: "Xem xét dòng chảy tiền bạc và sự ổn định đang tích lũy.",
      career: "Xem xét vai trò bẩm sinh và hướng đi đến thành tựu.",
      relationship: "Sắp xếp những khuôn mẫu lặp lại giữa bạn và người khác.",
      family: "Đọc những mối duyên gần gũi và tình cảm lâu bền.",
      lifePurpose: "Soi sáng thái độ đáng gìn giữ lâu dài.",
      turningPoint: "Xem xét thời điểm bước sang chương tiếp theo.",
    },
    previewChapters: [
      "Chương 1 Nguyên mẫu lá số bẩm sinh của bạn",
      "Chương 2 Tính cách và khí chất",
      "Chương 3 Tài năng và hướng công việc",
      "Chương 4 Tình yêu và nhân duyên",
      "Chương 5 Tài lộc và nền tảng hiện thực",
      "Chương 6 Các mối quan hệ và gia đình",
      "Chương 7 Sức khỏe và sự cân bằng ngũ hành",
      "Chương 8 Những cảnh lớn của cuộc đời qua đại vận",
      "Chương 9 Lời khuyên cho thời gian sắp tới",
      "Chương 10 Câu cuối cùng của Cuốn Sách Cuộc Đời",
    ],
    heroBadges: ["Lá số bẩm sinh", "Đại vận và lưu niên", "Tình yêu và nhân duyên", "Tài lộc và sự nghiệp", "Mục đích cuộc đời", "Bước ngoặt cuộc đời"],
    birthTimeRequiredMessage: "Vui lòng nhập giờ sinh hoặc chọn 'không rõ giờ sinh'.",
    modeOptions: {
      lifeBook: { label: "Cuốn Sách Cuộc Đời", desc: "Báo cáo tường thuật cảm xúc đọc cuộc đời bạn như một cuốn sách" },
      lifeFortune: { label: "Vận Mệnh Cuộc Đời", desc: "Báo cáo chẩn đoán chính xác tập trung vào căn cứ Nhật Chủ/Dụng Thần/Đại Vận" },
    },
    genderFemale: "Nữ",
    genderMale: "Nam",
    genderUnknown: "Không công khai",
    genderUnselected: "Chưa chọn",
    heroTitle: "Tư vấn chuyên gia Cuốn Sách Cuộc Đời",
    heroDescription: "Chúng tôi đan kết những câu chữ từ lá số bẩm sinh của bạn với kết cấu thời gian bạn đã trải qua, đọc những cảnh phía trước như một cuốn sách.",
    passCheckTitle: "Đang kiểm tra thẻ sử dụng",
    passCheckCompleteTitle: "Kiểm tra thẻ sử dụng hoàn tất",
    passCheckCompleteMessage: "Đã hoàn tất kiểm tra thẻ sử dụng. Đang chuẩn bị Cuốn Sách Cuộc Đời của bạn.",
    passCheckFailedTitle: "Kiểm tra thẻ sử dụng thất bại",
    readyCheckHeading: "Những điều cần kiểm tra trước khi mở sách",
    nameLabel: "Tên:",
    birthDateLabel: "Ngày sinh:",
    focusAreaLabel: "Lĩnh vực trọng tâm:",
    notYetFilled: "Chưa điền",
    formHeading: "Thông tin để mở Cuốn Sách Cuộc Đời của bạn",
    formDescription: "Thông tin này được dùng để tính toán lá số cơ bản nhằm xây dựng cuốn sách diễn giải cuộc đời của bạn.",
    profileLoadAria: "Tải thông tin sinh từ thẻ hồ sơ",
    profileLoadCta: "Tải từ thẻ hồ sơ",
    reportTypeAria: "Chọn loại báo cáo",
    nameOrNicknameLabel: "Tên hoặc biệt danh",
    namePlaceholder: "Tên",
    genderFieldLabel: "Giới tính",
    birthDateFieldLabel: "Ngày sinh",
    calendarFieldLabel: "Loại lịch",
    solarLabel: "Dương lịch",
    lunarLabel: "Âm lịch",
    birthTimeFieldLabel: "Giờ sinh",
    birthTimeUnknownLabel: "Không rõ giờ sinh",
    focusAreaFieldLabel: "Lĩnh vực trọng tâm báo cáo",
    priceLabelPrefix: "Giá sử dụng tư vấn ",
    openingCta: "Đang mở sách...",
    openCta: (mode) => (mode === "lifeFortune" ? "Mở Vận Mệnh Cuộc Đời" : "Mở Cuốn Sách Cuộc Đời"),
    retryStoryLabel: "Tiếp tục câu chuyện lần nữa",
    retryGenerationAria: "Thử tạo lại Cuốn Sách Cuộc Đời",
    nextChapterWaitingHeading: "Chương tiếp theo chưa được viết đang chờ đợi",
    nameMissing: "Chưa nhập tên",
    notEntered: "Chưa nhập",
    unknownLabel: "Không rõ",
    generateCta: "Tạo Cuốn Sách Cuộc Đời",
    writingHeading: "Cuốn Sách Cuộc Đời của bạn đang được viết",
    writingDescription: "Chúng tôi đang đan kết khung lá số với dòng chảy thời gian để hoàn thành từng chương lần lượt.",
    writingProgressAria: "Tiến độ viết Cuốn Sách Cuộc Đời",
    writingStatus: "Đang viết từng phần của cuốn sách",
    writingCountUnit: "phần đã xong",
    writingElapsedLabel: "Đã trôi qua",
    leaveSafeNotice: "Đóng màn hình cũng không làm mất buổi tư vấn bạn đã thanh toán. Mở lại để viết tiếp, và nếu bạn rời đi lâu, máy chủ sẽ hoàn thành rồi lưu vào mục lưu trữ của bạn.",
    completedHeading: "Cuốn Sách Cuộc Đời hoàn thành của bạn đã mở",
    completedDescription: "Nếu màn hình không tự động chuyển, hãy dùng nút bên dưới để mở trang kết quả.",
    openResultCta: "Mở Cuốn Sách Cuộc Đời đã hoàn thành",
    openNewTabCta: "Mở trong tab mới",
  },
  hi: {
    focusLabel: {
      overall: "समग्र जीवन प्रवाह",
      love: "प्रेम और संबंध",
      money: "धन और वास्तविकता",
      career: "कार्य और प्रतिभा",
      relationship: "पारस्परिक संबंध",
      family: "परिवार और जड़ें",
      lifePurpose: "जीवन का उद्देश्य",
      turningPoint: "जीवन का मोड़",
    },
    focusHint: {
      overall: "आपके पूरे जीवन के बड़े दृश्यों को व्यापक रूप से पढ़ता है।",
      love: "हृदय के खुलने और जुड़ने के तरीके को गहराई से देखता है।",
      money: "धन और स्थिरता के जमा होने के प्रवाह की जांच करता है।",
      career: "आपकी जन्मजात भूमिका और उपलब्धि की दिशा को देखता है।",
      relationship: "लोगों के बीच दोहराए जाने वाले पैटर्न को व्यवस्थित करता है।",
      family: "आपके करीबी रिश्तों और पुरानी भावनाओं को पढ़ता है।",
      lifePurpose: "लंबे समय तक थामे रखने योग्य दृष्टिकोण को रोशन करता है।",
      turningPoint: "अगले अध्याय में जाने के समय की जांच करता है।",
    },
    previewChapters: [
      "अध्याय 1 आपकी जन्मजात कुंडली का मूल रूप",
      "अध्याय 2 व्यक्तित्व और स्वभाव",
      "अध्याय 3 प्रतिभा और कार्य की दिशा",
      "अध्याय 4 प्रेम और संबंध",
      "अध्याय 5 धन और वास्तविकता की नींव",
      "अध्याय 6 पारस्परिक संबंध और परिवार",
      "अध्याय 7 स्वास्थ्य और संतुलन",
      "अध्याय 8 महादशा से देखे गए जीवन के बड़े दृश्य",
      "अध्याय 9 निकट भविष्य के लिए सलाह",
      "अध्याय 10 जीवन की पुस्तक का अंतिम वाक्य",
    ],
    heroBadges: ["जन्मजात कुंडली", "महादशा और वार्षिक भाग्य", "प्रेम और संबंध", "धन और करियर", "जीवन का उद्देश्य", "जीवन का मोड़"],
    birthTimeRequiredMessage: "कृपया अपना जन्म समय दर्ज करें या 'जन्म समय अज्ञात' चुनें।",
    modeOptions: {
      lifeBook: { label: "जीवन की पुस्तक", desc: "आपके जीवन को एक पुस्तक की तरह पढ़ने वाली भावनात्मक कथा रिपोर्ट" },
      lifeFortune: { label: "जीवन भाग्य", desc: "दिन स्वामी/योंगशिन/महादशा प्रमाण पर केंद्रित सटीक निदान रिपोर्ट" },
    },
    genderFemale: "महिला",
    genderMale: "पुरुष",
    genderUnknown: "निजी",
    genderUnselected: "चयनित नहीं",
    heroTitle: "जीवन की पुस्तक विशेषज्ञ परामर्श",
    heroDescription: "हम आपकी जन्मजात कुंडली के वाक्यों को आपके बिताए समय की बनावट के साथ बुनते हैं, और आपके आगे के दृश्यों को एक पुस्तक की तरह पढ़ते हैं।",
    passCheckTitle: "पास की जांच हो रही है",
    passCheckCompleteTitle: "पास जांच पूर्ण",
    passCheckCompleteMessage: "पास की जांच पूरी हो गई है। आपकी जीवन की पुस्तक तैयार की जा रही है।",
    passCheckFailedTitle: "पास जांच विफल",
    readyCheckHeading: "पुस्तक खोलने से पहले जांचने योग्य बातें",
    nameLabel: "नाम:",
    birthDateLabel: "जन्म तिथि:",
    focusAreaLabel: "मुख्य क्षेत्र:",
    notYetFilled: "अभी तक भरा नहीं गया",
    formHeading: "आपकी जीवन की पुस्तक खोलने के लिए जानकारी",
    formDescription: "यह जानकारी आपकी जीवन व्याख्या पुस्तक बनाने के लिए मूल कुंडली गणना में उपयोग की जाती है।",
    profileLoadAria: "प्रोफ़ाइल कार्ड से जन्म जानकारी लोड करें",
    profileLoadCta: "प्रोफ़ाइल कार्ड से लोड करें",
    reportTypeAria: "रिपोर्ट प्रकार चुनें",
    nameOrNicknameLabel: "नाम या उपनाम",
    namePlaceholder: "नाम",
    genderFieldLabel: "लिंग",
    birthDateFieldLabel: "जन्म तिथि",
    calendarFieldLabel: "कैलेंडर आधार",
    solarLabel: "सौर",
    lunarLabel: "चंद्र",
    birthTimeFieldLabel: "जन्म समय",
    birthTimeUnknownLabel: "जन्म समय अज्ञात",
    focusAreaFieldLabel: "रिपोर्ट का मुख्य क्षेत्र",
    priceLabelPrefix: "परामर्श उपयोग मूल्य ",
    openingCta: "पुस्तक खोली जा रही है...",
    openCta: (mode) => (mode === "lifeFortune" ? "जीवन भाग्य खोलें" : "जीवन की पुस्तक खोलें"),
    retryStoryLabel: "कहानी फिर से जारी रखें",
    retryGenerationAria: "जीवन की पुस्तक फिर से बनाने का प्रयास करें",
    nextChapterWaitingHeading: "अलिखित अगला अध्याय प्रतीक्षा में है",
    nameMissing: "नाम दर्ज नहीं किया गया",
    notEntered: "दर्ज नहीं किया गया",
    unknownLabel: "अज्ञात",
    generateCta: "जीवन की पुस्तक बनाएं",
    writingHeading: "आपकी जीवन की पुस्तक लिखी जा रही है",
    writingDescription: "हम कुंडली की संरचना को समय के प्रवाह के साथ बुनकर प्रत्येक अध्याय को क्रमशः पूरा कर रहे हैं।",
    writingProgressAria: "जीवन की पुस्तक लेखन प्रगति",
    writingStatus: "पुस्तक का हर हिस्सा लिखा जा रहा है",
    writingCountUnit: "हिस्से पूरे",
    writingElapsedLabel: "बीता समय",
    leaveSafeNotice: "स्क्रीन बंद करने पर भी आपका भुगतान किया हुआ परामर्श नहीं खोएगा। दोबारा खोलने पर लिखना वहीं से जारी रहेगा, और देर तक दूर रहने पर सर्वर इसे पूरा करके आपके रिकॉर्ड में सहेज देगा।",
    completedHeading: "आपकी पूर्ण जीवन की पुस्तक खुल गई है",
    completedDescription: "यदि स्क्रीन स्वचालित रूप से नहीं बदली, तो नीचे दिए गए बटन से परिणाम पृष्ठ खोलें।",
    openResultCta: "पूर्ण जीवन की पुस्तक खोलें",
    openNewTabCta: "नए टैब में खोलें",
  },
  es: {
    focusLabel: {
      overall: "Flujo general de la vida",
      love: "Amor y relaciones",
      money: "Riqueza y realidad",
      career: "Trabajo y talento",
      relationship: "Relaciones",
      family: "Familia y raíces",
      lifePurpose: "Propósito de vida",
      turningPoint: "Punto de inflexión",
    },
    focusHint: {
      overall: "Una lectura amplia de las grandes escenas de toda tu vida.",
      love: "Una mirada profunda a cómo se abre y conecta tu corazón.",
      money: "Examina el flujo de dinero y la estabilidad que se acumula.",
      career: "Analiza tu rol innato y la dirección hacia el logro.",
      relationship: "Ordena los patrones que se repiten entre las personas.",
      family: "Lee tus vínculos cercanos y sentimientos duraderos.",
      lifePurpose: "Ilumina la actitud que vale la pena mantener a largo plazo.",
      turningPoint: "Examina el momento de avanzar al siguiente capítulo.",
    },
    previewChapters: [
      "Capítulo 1 El arquetipo de tu carta innata",
      "Capítulo 2 Personalidad y temperamento",
      "Capítulo 3 Talento y dirección profesional",
      "Capítulo 4 Amor y relaciones",
      "Capítulo 5 Riqueza y base de la realidad",
      "Capítulo 6 Relaciones y familia",
      "Capítulo 7 Salud y equilibrio de los elementos",
      "Capítulo 8 Las grandes escenas de la vida vistas a través de la Gran Fortuna",
      "Capítulo 9 Consejos para el futuro cercano",
      "Capítulo 10 La frase final del Libro de la Vida",
    ],
    heroBadges: ["Carta innata", "Gran fortuna y fortuna anual", "Amor y relaciones", "Riqueza y carrera", "Propósito de vida", "Punto de inflexión"],
    birthTimeRequiredMessage: "Introduce tu hora de nacimiento o selecciona 'hora de nacimiento desconocida'.",
    modeOptions: {
      lifeBook: { label: "Libro de la Vida", desc: "Un informe narrativo emocional que lee tu vida como un libro" },
      lifeFortune: { label: "Fortuna de Vida", desc: "Un informe de diagnóstico preciso centrado en evidencia del Maestro del Día/Yongshin/Gran Fortuna" },
    },
    genderFemale: "Femenino",
    genderMale: "Masculino",
    genderUnknown: "Privado",
    genderUnselected: "No seleccionado",
    heroTitle: "Consulta experta del Libro de la Vida",
    heroDescription: "Entrelazamos las frases de tu carta innata con la textura del tiempo que has vivido, y leemos las escenas por venir como un libro.",
    passCheckTitle: "Verificando el pase",
    passCheckCompleteTitle: "Verificación del pase completada",
    passCheckCompleteMessage: "Verificación del pase completada. Preparando tu Libro de la Vida.",
    passCheckFailedTitle: "Verificación del pase fallida",
    readyCheckHeading: "Qué verificar antes de abrir el libro",
    nameLabel: "Nombre:",
    birthDateLabel: "Fecha de nacimiento:",
    focusAreaLabel: "Área de enfoque:",
    notYetFilled: "Aún no completado",
    formHeading: "Información para abrir tu Libro de la Vida",
    formDescription: "Esta información se usa para calcular la carta base con la que se construye tu libro de interpretación de vida.",
    profileLoadAria: "Cargar información de nacimiento desde tu tarjeta de perfil",
    profileLoadCta: "Cargar desde la tarjeta de perfil",
    reportTypeAria: "Seleccionar tipo de informe",
    nameOrNicknameLabel: "Nombre o apodo",
    namePlaceholder: "Nombre",
    genderFieldLabel: "Género",
    birthDateFieldLabel: "Fecha de nacimiento",
    calendarFieldLabel: "Tipo de calendario",
    solarLabel: "Solar",
    lunarLabel: "Lunar",
    birthTimeFieldLabel: "Hora de nacimiento",
    birthTimeUnknownLabel: "Hora de nacimiento desconocida",
    focusAreaFieldLabel: "Área de enfoque del informe",
    priceLabelPrefix: "Precio de la consulta ",
    openingCta: "Abriendo el libro...",
    openCta: (mode) => (mode === "lifeFortune" ? "Abrir Fortuna de Vida" : "Abrir Libro de la Vida"),
    retryStoryLabel: "Continuar la historia de nuevo",
    retryGenerationAria: "Reintentar generar el Libro de la Vida",
    nextChapterWaitingHeading: "Un capítulo sin escribir te espera",
    nameMissing: "Nombre no ingresado",
    notEntered: "No ingresado",
    unknownLabel: "Desconocido",
    generateCta: "Generar Libro de la Vida",
    writingHeading: "Tu Libro de la Vida se está escribiendo",
    writingDescription: "Estamos entrelazando la estructura de tu carta con el flujo del tiempo para completar cada capítulo en orden.",
    writingProgressAria: "Progreso de escritura del Libro de la Vida",
    writingStatus: "Escribiendo cada parte de tu libro",
    writingCountUnit: "partes listas",
    writingElapsedLabel: "Tiempo transcurrido",
    leaveSafeNotice: "Si cierras la pantalla, la consulta que pagaste no se pierde. Al volver a abrirla seguimos escribiendo, y si te ausentas un buen rato, el servidor la termina y la guarda en tu historial.",
    completedHeading: "Tu Libro de la Vida completado se ha abierto",
    completedDescription: "Si la pantalla no cambió automáticamente, usa el botón de abajo para abrir la página de resultados.",
    openResultCta: "Abrir el Libro de la Vida completado",
    openNewTabCta: "Abrir en una nueva pestaña",
  },
  fr: {
    focusLabel: {
      overall: "Flux général de la vie",
      love: "Amour et relations",
      money: "Richesse et réalité",
      career: "Travail et talent",
      relationship: "Relations",
      family: "Famille et racines",
      lifePurpose: "But de la vie",
      turningPoint: "Tournant de la vie",
    },
    focusHint: {
      overall: "Une lecture large des grandes scènes de toute votre vie.",
      love: "Un regard profond sur la façon dont votre cœur s'ouvre et se connecte.",
      money: "Examine le flux d'argent et la stabilité qui s'accumule.",
      career: "Examine votre rôle inné et la direction vers la réussite.",
      relationship: "Classe les schémas qui se répètent entre les personnes.",
      family: "Lit vos liens proches et vos sentiments de longue date.",
      lifePurpose: "Éclaire l'attitude à conserver sur le long terme.",
      turningPoint: "Examine le moment de passer au chapitre suivant.",
    },
    previewChapters: [
      "Chapitre 1 L'archétype de votre thème inné",
      "Chapitre 2 Personnalité et tempérament",
      "Chapitre 3 Talent et orientation professionnelle",
      "Chapitre 4 Amour et relations",
      "Chapitre 5 Richesse et fondation de la réalité",
      "Chapitre 6 Relations et famille",
      "Chapitre 7 Santé et équilibre des éléments",
      "Chapitre 8 Les grandes scènes de la vie vues à travers la Grande Fortune",
      "Chapitre 9 Conseils pour l'avenir proche",
      "Chapitre 10 La phrase finale du Livre de la Vie",
    ],
    heroBadges: ["Thème inné", "Grande fortune et fortune annuelle", "Amour et relations", "Richesse et carrière", "But de la vie", "Tournant de la vie"],
    birthTimeRequiredMessage: "Veuillez saisir votre heure de naissance ou sélectionner « heure de naissance inconnue ».",
    modeOptions: {
      lifeBook: { label: "Livre de la Vie", desc: "Un rapport narratif émotionnel qui lit votre vie comme un livre" },
      lifeFortune: { label: "Fortune de Vie", desc: "Un rapport de diagnostic précis centré sur les preuves du Maître du Jour/Yongshin/Grande Fortune" },
    },
    genderFemale: "Femme",
    genderMale: "Homme",
    genderUnknown: "Privé",
    genderUnselected: "Non sélectionné",
    heroTitle: "Consultation experte du Livre de la Vie",
    heroDescription: "Nous tissons les phrases de votre thème inné avec la texture du temps que vous avez vécu, et lisons les scènes à venir comme un livre.",
    passCheckTitle: "Vérification du pass",
    passCheckCompleteTitle: "Vérification du pass terminée",
    passCheckCompleteMessage: "Vérification du pass terminée. Préparation de votre Livre de Vie.",
    passCheckFailedTitle: "Échec de la vérification du pass",
    readyCheckHeading: "À vérifier avant d'ouvrir le livre",
    nameLabel: "Nom :",
    birthDateLabel: "Date de naissance :",
    focusAreaLabel: "Domaine d'intérêt :",
    notYetFilled: "Pas encore rempli",
    formHeading: "Informations pour ouvrir votre Livre de la Vie",
    formDescription: "Ces informations sont utilisées pour calculer le thème de base afin de construire votre livre d'interprétation de vie.",
    profileLoadAria: "Charger les informations de naissance depuis votre carte de profil",
    profileLoadCta: "Charger depuis la carte de profil",
    reportTypeAria: "Sélectionner le type de rapport",
    nameOrNicknameLabel: "Nom ou surnom",
    namePlaceholder: "Nom",
    genderFieldLabel: "Genre",
    birthDateFieldLabel: "Date de naissance",
    calendarFieldLabel: "Type de calendrier",
    solarLabel: "Solaire",
    lunarLabel: "Lunaire",
    birthTimeFieldLabel: "Heure de naissance",
    birthTimeUnknownLabel: "Heure de naissance inconnue",
    focusAreaFieldLabel: "Domaine d'intérêt du rapport",
    priceLabelPrefix: "Prix de la consultation ",
    openingCta: "Ouverture du livre...",
    openCta: (mode) => (mode === "lifeFortune" ? "Ouvrir la Fortune de Vie" : "Ouvrir le Livre de la Vie"),
    retryStoryLabel: "Continuer l'histoire à nouveau",
    retryGenerationAria: "Réessayer de générer le Livre de la Vie",
    nextChapterWaitingHeading: "Un chapitre non écrit vous attend",
    nameMissing: "Nom non renseigné",
    notEntered: "Non renseigné",
    unknownLabel: "Inconnu",
    generateCta: "Générer le Livre de la Vie",
    writingHeading: "Votre Livre de la Vie est en cours d'écriture",
    writingDescription: "Nous tissons la structure de votre thème avec le flux du temps pour compléter chaque chapitre à tour de rôle.",
    writingProgressAria: "Progression de l'écriture du Livre de la Vie",
    writingStatus: "Rédaction de chaque partie de votre livre",
    writingCountUnit: "parties terminées",
    writingElapsedLabel: "Temps écoulé",
    leaveSafeNotice: "Fermer l'écran ne fait pas disparaître la consultation que vous avez payée. En la rouvrant, la rédaction reprend, et si vous restez absent un moment, le serveur la termine et l'enregistre dans votre historique.",
    completedHeading: "Votre Livre de la Vie terminé s'est ouvert",
    completedDescription: "Si l'écran n'a pas changé automatiquement, utilisez le bouton ci-dessous pour ouvrir la page de résultats.",
    openResultCta: "Ouvrir le Livre de la Vie terminé",
    openNewTabCta: "Ouvrir dans un nouvel onglet",
  },
  de: {
    focusLabel: {
      overall: "Allgemeiner Lebensfluss",
      love: "Liebe und Beziehungen",
      money: "Wohlstand und Realität",
      career: "Arbeit und Talent",
      relationship: "Beziehungen",
      family: "Familie und Wurzeln",
      lifePurpose: "Lebenszweck",
      turningPoint: "Wendepunkt des Lebens",
    },
    focusHint: {
      overall: "Ein umfassender Blick auf die großen Szenen Ihres ganzen Lebens.",
      love: "Ein tiefer Blick darauf, wie sich Ihr Herz öffnet und verbindet.",
      money: "Untersucht den Fluss von Geld und wachsender Stabilität.",
      career: "Betrachtet Ihre angeborene Rolle und Richtung zum Erfolg.",
      relationship: "Ordnet die Muster, die sich zwischen Menschen wiederholen.",
      family: "Liest Ihre engen Bindungen und langjährigen Gefühle.",
      lifePurpose: "Beleuchtet die Haltung, die es langfristig zu bewahren gilt.",
      turningPoint: "Untersucht den Zeitpunkt für den Übergang zum nächsten Kapitel.",
    },
    previewChapters: [
      "Kapitel 1 Der Archetyp Ihres angeborenen Charts",
      "Kapitel 2 Persönlichkeit und Temperament",
      "Kapitel 3 Talent und berufliche Richtung",
      "Kapitel 4 Liebe und Beziehungen",
      "Kapitel 5 Wohlstand und Grundlage der Realität",
      "Kapitel 6 Beziehungen und Familie",
      "Kapitel 7 Gesundheit und Elementebalance",
      "Kapitel 8 Die großen Szenen des Lebens durch das große Glück",
      "Kapitel 9 Rat für die nahe Zukunft",
      "Kapitel 10 Der letzte Satz des Lebensbuchs",
    ],
    heroBadges: ["Angeborenes Chart", "Großes und jährliches Glück", "Liebe und Beziehungen", "Wohlstand und Karriere", "Lebenszweck", "Wendepunkt des Lebens"],
    birthTimeRequiredMessage: "Bitte geben Sie Ihre Geburtszeit ein oder wählen Sie 'Geburtszeit unbekannt'.",
    modeOptions: {
      lifeBook: { label: "Lebensbuch", desc: "Ein emotionaler Erzählbericht, der Ihr Leben wie ein Buch liest" },
      lifeFortune: { label: "Lebensglück", desc: "Ein präziser Diagnosebericht, der sich auf Tagesherrscher/Yongshin/Glückszyklus-Belege konzentriert" },
    },
    genderFemale: "Weiblich",
    genderMale: "Männlich",
    genderUnknown: "Privat",
    genderUnselected: "Nicht ausgewählt",
    heroTitle: "Lebensbuch-Expertenberatung",
    heroDescription: "Wir verweben die Sätze Ihres angeborenen Charts mit der Textur der von Ihnen erlebten Zeit und lesen die vor Ihnen liegenden Szenen wie ein Buch.",
    passCheckTitle: "Pass wird überprüft",
    passCheckCompleteTitle: "Passüberprüfung abgeschlossen",
    passCheckCompleteMessage: "Passüberprüfung abgeschlossen. Ihr Lebensbuch wird vorbereitet.",
    passCheckFailedTitle: "Passüberprüfung fehlgeschlagen",
    readyCheckHeading: "Was vor dem Öffnen des Buches zu prüfen ist",
    nameLabel: "Name:",
    birthDateLabel: "Geburtsdatum:",
    focusAreaLabel: "Schwerpunktbereich:",
    notYetFilled: "Noch nicht ausgefüllt",
    formHeading: "Informationen zum Öffnen Ihres Lebensbuchs",
    formDescription: "Diese Informationen werden verwendet, um das Basis-Chart für Ihr Lebensinterpretationsbuch zu berechnen.",
    profileLoadAria: "Geburtsinformationen aus Ihrer Profilkarte laden",
    profileLoadCta: "Aus Profilkarte laden",
    reportTypeAria: "Berichtstyp auswählen",
    nameOrNicknameLabel: "Name oder Spitzname",
    namePlaceholder: "Name",
    genderFieldLabel: "Geschlecht",
    birthDateFieldLabel: "Geburtsdatum",
    calendarFieldLabel: "Kalenderbasis",
    solarLabel: "Solar",
    lunarLabel: "Lunar",
    birthTimeFieldLabel: "Geburtszeit",
    birthTimeUnknownLabel: "Geburtszeit unbekannt",
    focusAreaFieldLabel: "Schwerpunktbereich des Berichts",
    priceLabelPrefix: "Beratungspreis ",
    openingCta: "Buch wird geöffnet...",
    openCta: (mode) => (mode === "lifeFortune" ? "Lebensglück öffnen" : "Lebensbuch öffnen"),
    retryStoryLabel: "Geschichte erneut fortsetzen",
    retryGenerationAria: "Erstellung des Lebensbuchs erneut versuchen",
    nextChapterWaitingHeading: "Ein ungeschriebenes nächstes Kapitel wartet",
    nameMissing: "Name nicht eingegeben",
    notEntered: "Nicht eingegeben",
    unknownLabel: "Unbekannt",
    generateCta: "Lebensbuch erstellen",
    writingHeading: "Ihr Lebensbuch wird geschrieben",
    writingDescription: "Wir verweben das Gerüst Ihres Charts mit dem Zeitfluss, um jedes Kapitel der Reihe nach zu vollenden.",
    writingProgressAria: "Fortschritt beim Schreiben des Lebensbuchs",
    writingStatus: "Jeder Teil Ihres Buches wird geschrieben",
    writingCountUnit: "Teile fertig",
    writingElapsedLabel: "Vergangene Zeit",
    leaveSafeNotice: "Auch wenn Sie den Bildschirm schließen, geht die bezahlte Beratung nicht verloren. Beim erneuten Öffnen wird weitergeschrieben, und bleiben Sie länger weg, stellt der Server sie fertig und speichert sie in Ihrem Verlauf.",
    completedHeading: "Ihr fertiges Lebensbuch wurde geöffnet",
    completedDescription: "Wenn sich der Bildschirm nicht automatisch geändert hat, öffnen Sie die Ergebnisseite über die Schaltfläche unten.",
    openResultCta: "Fertiges Lebensbuch öffnen",
    openNewTabCta: "In neuem Tab öffnen",
  },
  nl: {
    focusLabel: {
      overall: "Algemene levensstroom",
      love: "Liefde en relaties",
      money: "Rijkdom en realiteit",
      career: "Werk en talent",
      relationship: "Relaties",
      family: "Familie en wortels",
      lifePurpose: "Levensdoel",
      turningPoint: "Keerpunt in het leven",
    },
    focusHint: {
      overall: "Een brede lezing van de grote scènes in je hele leven.",
      love: "Een diepe blik op hoe je hart zich opent en verbindt.",
      money: "Onderzoekt de stroom van geld en opbouwende stabiliteit.",
      career: "Bekijkt je aangeboren rol en richting naar succes.",
      relationship: "Ordent de patronen die zich herhalen tussen mensen.",
      family: "Leest je nauwe banden en langgekoesterde gevoelens.",
      lifePurpose: "Belicht de houding die het waard is om lang vast te houden.",
      turningPoint: "Onderzoekt het moment om naar het volgende hoofdstuk te gaan.",
    },
    previewChapters: [
      "Hoofdstuk 1 Het archetype van je aangeboren horoscoop",
      "Hoofdstuk 2 Persoonlijkheid en temperament",
      "Hoofdstuk 3 Talent en werkrichting",
      "Hoofdstuk 4 Liefde en relaties",
      "Hoofdstuk 5 Rijkdom en fundament van de realiteit",
      "Hoofdstuk 6 Relaties en familie",
      "Hoofdstuk 7 Gezondheid en balans van elementen",
      "Hoofdstuk 8 De grote scènes van het leven gezien door Groot Geluk",
      "Hoofdstuk 9 Advies voor de nabije toekomst",
      "Hoofdstuk 10 De laatste zin van het Levensboek",
    ],
    heroBadges: ["Aangeboren horoscoop", "Groot en jaarlijks geluk", "Liefde en relaties", "Rijkdom en carrière", "Levensdoel", "Keerpunt in het leven"],
    birthTimeRequiredMessage: "Voer je geboortetijd in of selecteer 'geboortetijd onbekend'.",
    modeOptions: {
      lifeBook: { label: "Levensboek", desc: "Een emotioneel verhalend rapport dat je leven als een boek leest" },
      lifeFortune: { label: "Levensgeluk", desc: "Een nauwkeurig diagnostisch rapport gericht op Dagmeester/Yongshin/Groot-Geluk-bewijs" },
    },
    genderFemale: "Vrouw",
    genderMale: "Man",
    genderUnknown: "Privé",
    genderUnselected: "Niet geselecteerd",
    heroTitle: "Levensboek-expertconsult",
    heroDescription: "We weven de zinnen van je aangeboren horoscoop samen met de textuur van de tijd die je hebt beleefd, en lezen de scènes voor je als een boek.",
    passCheckTitle: "Pas wordt gecontroleerd",
    passCheckCompleteTitle: "Pascontrole voltooid",
    passCheckCompleteMessage: "Pascontrole voltooid. Je Levensboek wordt voorbereid.",
    passCheckFailedTitle: "Pascontrole mislukt",
    readyCheckHeading: "Wat te controleren voordat je het boek opent",
    nameLabel: "Naam:",
    birthDateLabel: "Geboortedatum:",
    focusAreaLabel: "Focusgebied:",
    notYetFilled: "Nog niet ingevuld",
    formHeading: "Informatie om je Levensboek te openen",
    formDescription: "Deze informatie wordt gebruikt om de basishoroscoop te berekenen voor het samenstellen van je levensinterpretatieboek.",
    profileLoadAria: "Geboortegegevens laden vanuit je profielkaart",
    profileLoadCta: "Laden vanuit profielkaart",
    reportTypeAria: "Rapporttype selecteren",
    nameOrNicknameLabel: "Naam of bijnaam",
    namePlaceholder: "Naam",
    genderFieldLabel: "Geslacht",
    birthDateFieldLabel: "Geboortedatum",
    calendarFieldLabel: "Kalenderbasis",
    solarLabel: "Zonnekalender",
    lunarLabel: "Maankalender",
    birthTimeFieldLabel: "Geboortetijd",
    birthTimeUnknownLabel: "Geboortetijd onbekend",
    focusAreaFieldLabel: "Focusgebied van het rapport",
    priceLabelPrefix: "Consultprijs ",
    openingCta: "Boek wordt geopend...",
    openCta: (mode) => (mode === "lifeFortune" ? "Levensgeluk openen" : "Levensboek openen"),
    retryStoryLabel: "Verhaal opnieuw voortzetten",
    retryGenerationAria: "Opnieuw proberen het Levensboek te genereren",
    nextChapterWaitingHeading: "Een ongeschreven volgend hoofdstuk wacht",
    nameMissing: "Naam niet ingevuld",
    notEntered: "Niet ingevuld",
    unknownLabel: "Onbekend",
    generateCta: "Levensboek genereren",
    writingHeading: "Je Levensboek wordt geschreven",
    writingDescription: "We weven het raamwerk van je horoscoop samen met de tijdsstroom om elk hoofdstuk op zijn beurt te voltooien.",
    writingProgressAria: "Voortgang schrijven Levensboek",
    writingStatus: "Elk deel van je boek wordt geschreven",
    writingCountUnit: "delen klaar",
    writingElapsedLabel: "Verstreken tijd",
    leaveSafeNotice: "Ook als je het scherm sluit, gaat het betaalde consult niet verloren. Open het opnieuw om verder te schrijven; blijf je langer weg, dan maakt de server het af en bewaart het in je overzicht.",
    completedHeading: "Je voltooide Levensboek is geopend",
    completedDescription: "Als het scherm niet automatisch is veranderd, gebruik dan de knop hieronder om de resultatenpagina te openen.",
    openResultCta: "Voltooid Levensboek openen",
    openNewTabCta: "Openen in nieuw tabblad",
  },
  ms: {
    focusLabel: {
      overall: "Aliran hidup keseluruhan",
      love: "Cinta dan hubungan",
      money: "Kekayaan dan realiti",
      career: "Kerja dan bakat",
      relationship: "Perhubungan",
      family: "Keluarga dan akar",
      lifePurpose: "Tujuan hidup",
      turningPoint: "Titik perubahan hidup",
    },
    focusHint: {
      overall: "Bacaan meluas tentang adegan besar sepanjang hidup anda.",
      love: "Melihat secara mendalam bagaimana hati anda terbuka dan berhubung.",
      money: "Meneliti aliran wang dan kestabilan yang terkumpul.",
      career: "Melihat peranan semula jadi dan hala tuju ke arah pencapaian.",
      relationship: "Menyusun corak yang berulang antara anda dan orang lain.",
      family: "Membaca ikatan rapat dan perasaan yang telah lama dipegang.",
      lifePurpose: "Menerangi sikap yang berbaloi dipegang dalam jangka panjang.",
      turningPoint: "Meneliti waktu untuk beralih ke bab seterusnya.",
    },
    previewChapters: [
      "Bab 1 Arketaip carta semula jadi anda",
      "Bab 2 Personaliti dan perwatakan",
      "Bab 3 Bakat dan hala tuju kerjaya",
      "Bab 4 Cinta dan hubungan",
      "Bab 5 Kekayaan dan asas realiti",
      "Bab 6 Perhubungan dan keluarga",
      "Bab 7 Kesihatan dan keseimbangan elemen",
      "Bab 8 Adegan besar kehidupan dilihat melalui Nasib Besar",
      "Bab 9 Nasihat untuk masa terdekat",
      "Bab 10 Ayat terakhir Buku Kehidupan",
    ],
    heroBadges: ["Carta semula jadi", "Nasib besar dan tahunan", "Cinta dan hubungan", "Kekayaan dan kerjaya", "Tujuan hidup", "Titik perubahan hidup"],
    birthTimeRequiredMessage: "Sila masukkan masa lahir anda atau pilih 'masa lahir tidak diketahui'.",
    modeOptions: {
      lifeBook: { label: "Buku Kehidupan", desc: "Laporan naratif emosi yang membaca kehidupan anda seperti sebuah buku" },
      lifeFortune: { label: "Nasib Kehidupan", desc: "Laporan diagnostik tepat berpusat pada bukti Tuan Hari/Yongshin/Nasib Besar" },
    },
    genderFemale: "Perempuan",
    genderMale: "Lelaki",
    genderUnknown: "Peribadi",
    genderUnselected: "Tidak dipilih",
    heroTitle: "Perundingan pakar Buku Kehidupan",
    heroDescription: "Kami menganyam ayat-ayat carta semula jadi anda dengan tekstur masa yang telah anda lalui, dan membaca adegan di hadapan anda seperti sebuah buku.",
    passCheckTitle: "Menyemak pas",
    passCheckCompleteTitle: "Semakan pas selesai",
    passCheckCompleteMessage: "Semakan pas selesai. Sedang menyediakan Buku Kehidupan anda.",
    passCheckFailedTitle: "Semakan pas gagal",
    readyCheckHeading: "Perkara yang perlu disemak sebelum membuka buku",
    nameLabel: "Nama:",
    birthDateLabel: "Tarikh lahir:",
    focusAreaLabel: "Bidang tumpuan:",
    notYetFilled: "Belum diisi",
    formHeading: "Maklumat untuk membuka Buku Kehidupan anda",
    formDescription: "Maklumat ini digunakan untuk mengira carta asas bagi membina buku tafsiran kehidupan anda.",
    profileLoadAria: "Muatkan maklumat kelahiran daripada kad profil",
    profileLoadCta: "Muatkan daripada kad profil",
    reportTypeAria: "Pilih jenis laporan",
    nameOrNicknameLabel: "Nama atau nama panggilan",
    namePlaceholder: "Nama",
    genderFieldLabel: "Jantina",
    birthDateFieldLabel: "Tarikh lahir",
    calendarFieldLabel: "Asas kalendar",
    solarLabel: "Suria",
    lunarLabel: "Lunar",
    birthTimeFieldLabel: "Masa lahir",
    birthTimeUnknownLabel: "Masa lahir tidak diketahui",
    focusAreaFieldLabel: "Bidang tumpuan laporan",
    priceLabelPrefix: "Harga penggunaan perundingan ",
    openingCta: "Membuka buku...",
    openCta: (mode) => (mode === "lifeFortune" ? "Buka Nasib Kehidupan" : "Buka Buku Kehidupan"),
    retryStoryLabel: "Sambung semula cerita",
    retryGenerationAria: "Cuba jana semula Buku Kehidupan",
    nextChapterWaitingHeading: "Bab seterusnya yang belum ditulis sedang menunggu",
    nameMissing: "Nama tidak dimasukkan",
    notEntered: "Tidak dimasukkan",
    unknownLabel: "Tidak diketahui",
    generateCta: "Jana Buku Kehidupan",
    writingHeading: "Buku Kehidupan anda sedang ditulis",
    writingDescription: "Kami menganyam rangka carta anda dengan aliran masa untuk melengkapkan setiap bab secara bergilir.",
    writingProgressAria: "Kemajuan penulisan Buku Kehidupan",
    writingStatus: "Menulis setiap bahagian buku anda",
    writingCountUnit: "bahagian siap",
    writingElapsedLabel: "Masa berlalu",
    leaveSafeNotice: "Menutup skrin tidak akan menghilangkan sesi rundingan yang telah anda bayar. Buka semula untuk menyambung, dan jika anda lama tidak kembali, pelayan akan menyiapkannya dan menyimpannya dalam rekod anda.",
    completedHeading: "Buku Kehidupan anda yang lengkap telah dibuka",
    completedDescription: "Jika skrin tidak bertukar secara automatik, gunakan butang di bawah untuk membuka halaman hasil.",
    openResultCta: "Buka Buku Kehidupan yang lengkap",
    openNewTabCta: "Buka dalam tab baharu",
  },
};

function getLifeBookClientCopy(locale: LoadingLocale): LifeBookCopy {
  return LIFE_BOOK_CLIENT_COPY[locale] || LIFE_BOOK_CLIENT_EN;
}

function useLifeBookClientCopy(): LifeBookCopy {
  // Match the server's Korean snapshot; resolve the browser locale after hydration.
  const [locale, setLocale] = useState<LoadingLocale>("ko");
  useEffect(() => {
    const sync = () => setLocale(getCurrentLoadingLocale());
    window.addEventListener("languagechange", sync);
    window.addEventListener("cd:locale-ready", sync);
    sync();
    return () => {
      window.removeEventListener("languagechange", sync);
      window.removeEventListener("cd:locale-ready", sync);
    };
  }, []);
  return getLifeBookClientCopy(locale);
}

type ConsultationForm = {
  name: string;
  gender: GenderType;
  birthDate: string;
  birthTime: string;
  birthTimeUnknown: boolean;
  calendarType: CalendarType;
  focusArea: FocusAreaType;
  mode: LifeBookMode;
};

type PrepareResult =
  | { ok: true; accessToken: string; accessType: AccessType }
  | { ok: false; reason: "PAYMENT_REQUIRED"; paymentPayload?: Record<string, unknown> }
  | { ok: false; reason: "LOGIN_REQUIRED"; message?: string }
  | { ok: false; reason: "INVALID_INPUT"; message: string }
  | { ok: false; reason?: string; message?: string };

const FEATURE_KEY = "life-book-ai-consultation";
const ROUTE = "/life-book-ai";
/* 🔴 재개 kind 는 결제 featureKey 와 같을 필요가 없다(레지스트리 키일 뿐이다). 이 화면의 featureKey 는
   모드(인생책/총운)에서 갈리는데 결제 복귀 직후에는 기본 모드로 마운트되므로, 모드별 키로 등록하면
   결제 때와 다른 kind 가 되어 재개가 실패한다. 고정값을 쓴다. */
const RESUME_KIND = "life-book-ai";
const LIFE_BOOK_GENERATION_ID = "life-book-generation";
const LIFE_BOOK_STATUS_ID = "life-book-status";

/** 결제 복귀 뒤 기존 상태 블록을 첫 화면에 둔다. 표시만 — 실패해도 재개 흐름에 영향을 주지 않는다. */
function revealLifeBookStatus(id: string) {
  if (typeof window === "undefined") return;
  // 블록은 상태가 바뀐 뒤 그려진다 — 잠깐(최대 약 2초) 기다렸다가 한 번만 옮긴다.
  let tries = 0;
  const attempt = () => {
    const target = document.getElementById(id);
    if (!target) { if (++tries < 10) window.setTimeout(attempt, 200); return; }
    try { target.scrollIntoView({ behavior: "smooth", block: "start" }); } catch { /* 표시 보조 */ }
  };
  window.setTimeout(attempt, 160);
}
// 클라가 /generate 를 반복 호출해 웨이브를 진행시킨다(master-love-codex runBatches 패턴).
// 한 요청 = 한 섹션. 총운 판 3은 25섹션 + 보강·재시도 여유, 나머지는 결과 화면 이어 받기·복구 크론이 맡는다.
const MAX_GENERATE_WAVES = 36;
const WAVE_LOCK_RETRY_DELAY_MS = 4000;

const FOCUS_AREA_VALUES: FocusAreaType[] = [
  "overall", "love", "money", "career", "relationship", "family", "lifePurpose", "turningPoint",
];

// 결제 payload 의 topic 필드는 화면에 보이지 않는 메타데이터/AI 프롬프트 컨텍스트일 뿐이라
// 로케일과 무관하게 고정한다(표시용 라벨은 useLifeBookClientCopy().focusLabel 을 쓴다).
const FOCUS_TOPIC_KO: Record<FocusAreaType, string> = {
  overall: "전체 인생 흐름",
  love: "사랑과 인연",
  money: "재물과 현실 기반",
  career: "일과 재능",
  relationship: "인간관계",
  family: "가족과 뿌리",
  lifePurpose: "삶의 목적",
  turningPoint: "인생 전환점",
};

// 대기 화면은 공용 GenerationProgress 로 그린다. 막대는 웨이브 응답의 progress(저장된 섹션 수 / plan 길이)로만
// 칠하고, 첫 웨이브 응답 전과 생성 단계 밖에서는 끝을 모르는 막대다. plan 은 장·해설 섹션 단위(15·25개)라
// 장 수와 다르므로 "부분"으로 센다. 섹션은 병렬로 쓰여 어느 장이 끝났는지 알 수 없어 단계 목록은 두지 않는다.
// "보통 N~M분" 은 실측 근거가 없어 넣지 않는다.
// 떠남 안내(웹): 화면을 숨기면 다음 웨이브 전에 결과 화면으로 옮기고, 결과 화면(기록함 링크도 같은 곳)이 다시
// 보이면 저장된 섹션 다음부터 이어 쓴다. 오래 비우면 consultation-recovery-task 크론(life-book-ai)이 마저 쓴다.
// 토스는 기록함·크론 경로를 확인하지 못해, 확인한 사실(저장·결과 화면에서 이어 쓰기)만 말한다.
const LIFE_BOOK_TOSS_LEAVE_NOTICE = "다 쓴 부분은 그때그때 저장돼요. 잠시 다른 앱에 다녀와도 결과 화면에서 저장된 부분 다음부터 이어서 써요.";

const LOGIN_REQUIRED_MESSAGE = REASON_COPY.LOGIN_REQUIRED;
const PAYMENT_REQUIRED_MESSAGE = REASON_COPY.PAYMENT_REQUIRED;
const PAYMENT_VERIFY_FAILED_MESSAGE = REASON_COPY.PAYMENT_VERIFY_FAILED;
const PAYMENT_CANCELLED_MESSAGE = REASON_COPY.PAYMENT_CANCELLED;
const PRICE_NOT_FOUND_MESSAGE = REASON_COPY.PRICE_NOT_FOUND;
const INVALID_INPUT_MESSAGE = REASON_COPY.INVALID_INPUT;
const SERVER_ERROR_MESSAGE = REASON_COPY.SERVER_ERROR;
const LLM_ERROR_MESSAGE = REASON_COPY.LLM_ERROR;
const NETWORK_ERROR_MESSAGE = REASON_COPY.NETWORK;
const TOSS_PERMISSION_MESSAGE = "구매 내역에 접근할 권한을 확인할 수 없어요. 구매한 계정과 주문 내역을 확인해 주세요.";
const TOSS_UNCERTAIN_DELIVERY_MESSAGE = "상담 상태를 확인하지 못했어요. 결제가 완료되었다면 다시 결제하지 말고 구매 복구 또는 고객지원에서 확인해 주세요.";

const defaultForm = (): ConsultationForm => ({
  name: "",
  gender: "",
  birthDate: "",
  birthTime: "",
  birthTimeUnknown: false,
  calendarType: "solar",
  focusArea: "overall",
  mode: "lifeBook",
});

const MODE_VALUES: LifeBookMode[] = ["lifeBook", "lifeFortune"];

function applyProfileSeedToForm(form: ConsultationForm, profile: AiPrefillSeed): ConsultationForm {
  if (!profile.name && !profile.gender && !profile.birthDate && !profile.birthTime && !profile.calendarType && profile.birthTimeUnknown === undefined) {
    return form;
  }
  return {
    ...form,
    name: profile.name ?? form.name,
    gender: (profile.gender as ConsultationForm["gender"]) ?? form.gender,
    birthDate: profile.birthDate ?? form.birthDate,
    birthTimeUnknown: profile.birthTimeUnknown ?? form.birthTimeUnknown,
    birthTime: profile.birthTimeUnknown === true ? "" : (profile.birthTime ?? form.birthTime),
    calendarType: profile.calendarType || form.calendarType,
  };
}

function buildInitialForm(): ConsultationForm {
  return applyProfileSeedToForm(defaultForm(), readAiProfileSeed());
}

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `lbai-${crypto.randomUUID()}`;
  return `lbai-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function toText(value: unknown) {
  return toDisplayText(value);
}

function toNumber(value: unknown, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback;
}

function maskBirthDate(value: string) {
  const year = value.match(/^(\d{4})-/)?.[1];
  return year ? `${year}-**-**` : "";
}

function formatGender(value: GenderType, copy: LifeBookCopy) {
  if (value === "female") return copy.genderFemale;
  if (value === "male") return copy.genderMale;
  if (value === "unknown") return copy.genderUnknown;
  return copy.genderUnselected;
}

function buildResultUrl(attemptId: string, pending = false) {
  const params = new URLSearchParams({ attemptId });
  if (pending) params.set("pending", "1");
  return `/life-book-ai/result?${params.toString()}`;
}

function buildConsultationPayload(form: ConsultationForm, requestId: string) {
  const topic = FOCUS_TOPIC_KO[form.focusArea];
  const mode = form.mode || "lifeBook";
  return {
    serviceType: MODE_FEATURE_KEY[mode],
    consultationType: mode,
    userName: form.name.trim(),
    gender: form.gender || "unknown",
    birthDate: form.birthDate,
    birthTime: form.birthTimeUnknown ? "" : form.birthTime,
    birthTimeUnknown: form.birthTimeUnknown,
    calendarType: form.calendarType,
    focusArea: form.focusArea,
    locale: detectLocale(),
    requestId,
    idempotencyKey: requestId,
    birthInfo: {
      name: form.name.trim(),
      gender: form.gender || "unknown",
      birthDate: form.birthDate,
      birthTime: form.birthTimeUnknown ? "" : form.birthTime,
      birthTimeUnknown: form.birthTimeUnknown,
      calendarType: form.calendarType,
    },
    topic,
  };
}

function validateForm(form: ConsultationForm, copy: LifeBookCopy) {
  if (!form.gender || !form.birthDate || !form.calendarType || !form.focusArea) return INVALID_INPUT_MESSAGE;
  if (!form.birthTimeUnknown && !form.birthTime) return copy.birthTimeRequiredMessage;
  if (!form.birthTimeUnknown && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.birthTime)) return copy.birthTimeRequiredMessage;
  return "";
}

function buildBillingGateInput(paymentPayload: Record<string, unknown>, idempotencyKey: string, mode: LifeBookMode, copy: LifeBookCopy) {
  const modeFeatureKey = MODE_FEATURE_KEY[mode];
  const runtimeGate = asRecord(paymentPayload.runtimeGate);
  const cost = toNumber(runtimeGate.cost ?? runtimeGate.coinPrice ?? paymentPayload.cost ?? paymentPayload.coinPrice, 0);
  const amountKRW = toNumber(runtimeGate.amountKRW ?? runtimeGate.amountKrw ?? paymentPayload.amountKRW ?? paymentPayload.amountKrw ?? paymentPayload.paymentAmount, 0);
  const membershipCreditCost = toNumber(runtimeGate.membershipCreditCost ?? paymentPayload.membershipCreditCost, 0);
  if (cost <= 0 || amountKRW <= 0 || membershipCreditCost <= 0) {
    throw new Error(PRICE_NOT_FOUND_MESSAGE);
  }
  return {
    categoryKey: toText(runtimeGate.categoryKey ?? paymentPayload.categoryKey) || "premium-consultation",
    subFeatureKey: toText(runtimeGate.subFeatureKey ?? paymentPayload.subFeatureKey) || modeFeatureKey,
    featureKey: toText(runtimeGate.featureKey ?? paymentPayload.featureKey) || modeFeatureKey,
    reason: toText(runtimeGate.reason ?? paymentPayload.reason) || copy.modeOptions[mode].label,
    productId: toText(runtimeGate.productId ?? paymentPayload.productId) || "life-book-ai",
    productType: toText(runtimeGate.productType ?? paymentPayload.productType) || "life-book-ai",
    serviceType: toText(runtimeGate.serviceType ?? paymentPayload.serviceType) || modeFeatureKey,
    deferUsage: true,
    usagePolicy: "apply_after_success",
    executionKey: `life-book-ai:${idempotencyKey}`,
    requestId: idempotencyKey,
    idempotencyKey,
    cost,
    coinPrice: cost,
    amountKRW,
    amountKrw: amountKRW,
    paymentAmount: amountKRW,
    membershipCreditCost,
  };
}

export default function LifeBookAiClient({ paymentNotice, paymentSurface = "web", Price, initialMode = "lifeBook", recoveringOrder = false }: { paymentNotice?: string; paymentSurface?: "web" | "toss"; Price?: TossTeaPriceComponent; initialMode?: LifeBookMode; recoveringOrder?: boolean } = {}) {
  const copy = useLifeBookClientCopy();
  const [form, setForm] = useState<ConsultationForm>(() => ({ ...buildInitialForm(), mode: initialMode }));
  const [tossPrice, setTossPrice] = useState<TossTeaPriceSelection | null>(null);
  const canStart = paymentSurface !== "toss" || recoveringOrder || tossPrice?.featureKey === MODE_FEATURE_KEY[form.mode];
  useProductView(MODE_FEATURE_KEY[form.mode], 'consultation');
  const [status, setStatus] = useState<FlowStatus>("idle");
  // FLOW_V2(STEP 5b): 결제가 필요할 때 기존 게이트 대신 한 장 결제 시트를 연다(웹만, 토스는 그대로).
  const { openPaymentSheet, paymentSheet } = usePaymentSheetGate();
  const lifeBookWaitKo = status === "generating" && paymentSurface !== "toss" && copy === LIFE_BOOK_CLIENT_COPY.ko;
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [waveProgress, setWaveProgress] = useState<{ completed: number; total: number } | null>(null);
  const [refunded, setRefunded] = useState(false);
  // 서버가 연 무료 다시 시도(같은 결제 건). 있으면 새 결제 대신 빠진 장 이어쓰기·환불 요청만 보여 준다.
  const [retryOffer, setRetryOffer] = useState<LifeBookRetryOffer | null>(null);
  const [refundPending, setRefundPending] = useState(false);
  const startLockRef = useRef(false);
  const retryRef = useRef<{ payload: ReturnType<typeof buildConsultationPayload>; requestId: string; access: Record<string, unknown> | null; mode: LifeBookMode } | null>(null);
  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const captureDeliveryScope = usePaidDeliveryScope(() => {
    retryRef.current = null; startLockRef.current = false;
    idempotencyKeyRef.current = createIdempotencyKey();
    setStatus("idle"); setResultUrl(""); setNotice(""); setError(""); setWaveProgress(null);
  });
  const router = useRouter();
  const { seed: profileSeed, seedVersion, reload: reloadProfileSeed } = useAiProfileSeed();
  const formTouchedRef = useRef(false);

  // 서버에서 프로필 카드가 뒤늦게 도착해도, 사용자가 입력을 시작하기 전이라면 폼에 반영
  useEffect(() => {
    if (!profileSeed) return;
    setForm((prev) => (formTouchedRef.current ? prev : applyProfileSeedToForm(prev, profileSeed)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedVersion]);

  // 로그인 벽에서 맡겨 둔 입력을 되살린다(로그인하고 같은 주소로 돌아온 경우). 저장 프로필보다 앞선다.
  useEffect(() => {
    if (paymentSurface === "toss") return;
    const kept = takeLoginWallDraft<ConsultationForm>(FEATURE_KEY);
    if (!kept) return;
    formTouchedRef.current = true;
    setForm((prev) => mergeDraftShape(prev, kept));
    revealLoginWallResume('#life-book-form button[type="submit"]');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function loadFormFromProfileCard(selectedSeed?: AiPrefillSeed) {
    if (selectedSeed) formTouchedRef.current = true;
    void (selectedSeed ? Promise.resolve(selectedSeed) : reloadProfileSeed()).then((seed) => {
      if (seed) setForm((prev) => applyProfileSeedToForm(prev, seed));
    });
  }

  useEffect(() => {
    console.info("[LifeBook AI Page Enter]", { route: ROUTE });
    console.info("[LifeBook AI Initial Render Success]", { route: ROUTE, serviceType: FEATURE_KEY });
  }, []);

  const isBusy = status === "opening" || status === "payment" || status === "generating" || status === "navigating";
  const validationMessage = useMemo(() => validateForm(form, copy), [form, copy]);
  const isReadyToGenerate = !validationMessage;

  const resetAttempt = useCallback(() => {
    if (isBusy) return;
    idempotencyKeyRef.current = createIdempotencyKey();
    retryRef.current = null;
    setResultUrl("");
    setWaveProgress(null);
    setRefunded(false);
    setRetryOffer(null);
    setRefundPending(false);
    setError("");
    setNotice("");
    setStatus("idle");
  }, [isBusy]);

  const updateField = useCallback(<K extends keyof ConsultationForm>(field: K, value: ConsultationForm[K]) => {
    formTouchedRef.current = true;
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "birthTimeUnknown" && value === true ? { birthTime: "" } : {}),
    }));
    resetAttempt();
  }, [resetAttempt]);

  // 🔴 결과는 같은 탭에서 연다. 팝업(window.open)은 별도 document 라 게이트 오버레이·세션 캐시가
  //    인계되지 않았고, 차단돼도 결제/생성이 그대로 진행돼 사용자가 빈 화면에 남았다.
  const goToResult = useCallback((attemptId: string, pending = false) => {
    const finalUrl = buildResultUrl(attemptId, pending);
    setResultUrl(finalUrl);
    setStatus("navigating");
    router.push(finalUrl);
  }, [router]);

  /**
   * 워커의 웨이브를 완료까지 반복 호출한다.
   * 🔴 매 호출이 같은 idempotencyKey 를 쓴다 — 새 키를 만들면 이중 결제가 된다.
   */
  const runGeneration = useCallback(async (
    payload: ReturnType<typeof buildConsultationPayload>,
    idempotencyKey: string,
    access: Record<string, unknown>,
  ) => {
    const isCurrent = captureDeliveryScope();
    let resumeSessionId = "";
    setStatus("generating");
    // 다음 화면(집필 중 상태)이 마운트되는 시점 — 게이트 오버레이 hold를 해제한다.
    releasePaidFeatureGate(idempotencyKey);

    for (let wave = 0; wave < MAX_GENERATE_WAVES; wave += 1) {
      if (!isCurrent()) return false;
      if (document.hidden) { reportPaidResumeOutcome(RESUME_KIND, "retrying", idempotencyKey); goToResult(idempotencyKey); return false; }
      const outcome = await runGenerateWave(resumeSessionId ? { resumeSessionId } : payload, idempotencyKey, resumeSessionId ? {} : access, () => {
        if (isCurrent()) setNotice(FAILURE_COPY.retrying);
      });
      if (!isCurrent()) return false;
      resumeSessionId = String(outcome.data?.sessionId || resumeSessionId);


      if (outcome.status === "completed") {
        setNotice("");
        setError("");
        setStatus("completed");
        setWaveProgress({ completed: 1, total: 1 });
        retryRef.current = null;
        goToResult(idempotencyKey);
        return true;
      }
      if (outcome.status === "failed") {
        const error = new Error(paymentNotice && outcome.httpStatus === 403 ? TOSS_PERMISSION_MESSAGE : paymentNotice && ['SERVER_ERROR','LLM_ERROR','RESULT_EMPTY','SAJU_CALCULATION_FAILED','GENERATION_ALREADY_FAILED','GENERATION_STALLED'].includes(String(outcome.reason || '').toUpperCase()) ? TOSS_UNCERTAIN_DELIVERY_MESSAGE : reasonCopy(outcome.reason, outcome.message || LLM_ERROR_MESSAGE));
        (error as Error & { refunded?: boolean }).refunded = outcome.data?.refunded === true || outcome.reason === "PAYMENT_REFUNDED";
        (error as Error & { refundPending?: boolean }).refundPending = outcome.reason === "REFUND_PENDING";
        const offer = readLifeBookRetryOffer(outcome.data);
        if (offer) {
          error.message = FAILURE_COPY.retryAvailable;
          (error as Error & { retryOffer?: LifeBookRetryOffer }).retryOffer = offer;
        }
        throw error;
      }
      if (outcome.progress) setWaveProgress(outcome.progress);
      setNotice("");
      // FLOW_V2 STEP 6: 첫 응답으로 상담이 만들어지면 완성을 기다리지 않고 결과 화면으로 간다(웹만).
      // 결과 화면이 이어쓰기(partial·delivery_pending → resumeSessionId 로 generate 재호출)와 폴링을 맡고,
      // 창을 닫아도 서버 복구 크론(consultation-recovery-task 의 life-book-ai)이 마저 쓴다.
      if (FLOW_V2 && paymentSurface !== "toss" && resumeSessionId) {
        reportPaidResumeOutcome(RESUME_KIND, "retrying", idempotencyKey);
        goToResult(idempotencyKey, true);
        return false;
      }
      // 다른 웨이브가 락을 쥐고 있으면 잠깐 기다렸다 이어받는다.
      if (outcome.httpStatus === 409) {
        await new Promise((resolve) => setTimeout(resolve, WAVE_LOCK_RETRY_DELAY_MS));
      }
    }
    // 요청 예산을 다 쓰면 결과 화면에서 저장된 섹션 다음부터 이어받는다.
    reportPaidResumeOutcome(RESUME_KIND, "retrying", idempotencyKey);
    goToResult(idempotencyKey);
    return false;
  }, [goToResult, captureDeliveryScope, paymentNotice, paymentSurface]);

  // 모바일 PortOne 리다이렉트로 submit 의 await 가 죽은 뒤, 복귀한 새 문서에서 생성을 이어받는다.
  // 🔴 게이트를 다시 타지 않고 게이트 없는 코어(runGeneration)를 원래 requestId 로 부른다.
  const buildResume = usePaidResume(RESUME_KIND, async (args, grant) => {
    const isCurrent = captureDeliveryScope();
    const requestId = typeof args.requestId === "string" ? args.requestId : "";
    const payload = unpackPaidResumeArg<ReturnType<typeof buildConsultationPayload>>(args.payload);
    if (!requestId || !payload) return false;
    const mode: LifeBookMode = payload.consultationType === "lifeFortune" ? "lifeFortune" : "lifeBook";
    const access = { billingGate: asRecord(grant?.payload) };
    startLockRef.current = true;
    idempotencyKeyRef.current = requestId;
    formTouchedRef.current = true;
    setForm((prev) => ({ ...prev, mode }));
    retryRef.current = { payload, requestId, access, mode };
    setError("");
    setNotice("");
    setRefunded(false);
    setWaveProgress(null);
    // PG 복귀 뒤 히어로에 머물지 않게 기존 집필 카드·실패 안내로 스크롤만 한다. 반환값·생성 호출은 그대로.
    revealLifeBookStatus(LIFE_BOOK_GENERATION_ID);
    try {
      const opened = await runGeneration(payload, requestId, access);
      if (!opened) revealLifeBookStatus(LIFE_BOOK_STATUS_ID);
      return opened;
    } catch (err) {
      if (!isCurrent()) return false;
      revealLifeBookStatus(LIFE_BOOK_STATUS_ID);
      const message = friendlyErrorMessage(err, paymentNotice ? TOSS_UNCERTAIN_DELIVERY_MESSAGE : SERVER_ERROR_MESSAGE);
      setRefunded((err as { refunded?: boolean })?.refunded === true);
      setRefundPending((err as { refundPending?: boolean })?.refundPending === true);
      setRetryOffer((err as { retryOffer?: LifeBookRetryOffer })?.retryOffer || null);
      setError(message);
      setStatus("error");
      reportPaidResumeOutcome(RESUME_KIND, (err as { refunded?: boolean; refundPending?: boolean })?.refunded === true ? "refunded" : (err as { refundPending?: boolean })?.refundPending === true ? "refunding" : "failed", requestId);
      return false;
    } finally {
      if (isCurrent()) startLockRef.current = false;
    }
  });

  const submit = useCallback(async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!canStart || startLockRef.current || isBusy) return;
    const isCurrent = captureDeliveryScope();

    const requestId = idempotencyKeyRef.current;
    const currentValidation = validateForm(form, copy);
    const mode: LifeBookMode = form.mode || "lifeBook";
    const modeFeatureKey = MODE_FEATURE_KEY[mode];
    console.info("[LifeBook AI Submit Start]", {
      route: ROUTE,
      requestId,
      serviceType: modeFeatureKey,
      focusArea: form.focusArea,
      validation: currentValidation ? "failed" : "passed",
      birthDate: maskBirthDate(form.birthDate),
    });

    if (currentValidation) {
      setError(currentValidation);
      setStatus("error");
      return;
    }

    startLockRef.current = true;
    if (paymentSurface !== "toss") keepLoginWallDraft(FEATURE_KEY, form);
    const payload = buildConsultationPayload(form, requestId);
    setError("");
    setNotice("");
    setWaveProgress(null);
    setStatus("opening");
    beginPaidFeatureGateCheck({
      featureKey: modeFeatureKey,
      requestId,
      title: copy.passCheckTitle,
      reason: copy.modeOptions[mode].label,
    });
    // 확인 완료 후 다음 화면(집필 중 상태)이 실제로 뜰 때까지 게이트 오버레이를 유지해 "확인 중 → 공백"을 막는다.
    // release는 runGeneration의 setStatus("generating")에서 호출한다(안전장치 상한 8초).
    holdPaidFeatureGateOpen({ requestId, maxMs: 8000 });

    try {
      // 🔴 일시 장애 재시도는 공용 헬퍼가 전담한다(4회/15초 예산). 그 위에 또 감싸지 않는다.
      const prepared = await prepareLifeBook<PrepareResult>(payload, requestId);
      const access = prepared.data;
      retryRef.current = { payload, requestId, access: null, mode };
      if (paymentNotice && prepared.httpStatus === 403) {
        setError(TOSS_PERMISSION_MESSAGE);
        setStatus("error");
        return;
      }

      if (access.ok) {
        clearLoginWallDraft(FEATURE_KEY);
        completePaidFeatureGateCheck({
          featureKey: modeFeatureKey,
          requestId,
          title: copy.passCheckCompleteTitle,
          reason: copy.modeOptions[mode].label,
          message: copy.passCheckCompleteMessage,
        });
        retryRef.current = { payload, requestId, access: { accessToken: access.accessToken }, mode };
        if (!isCurrent()) return;
        await runGeneration(payload, requestId, { accessToken: access.accessToken });
        return;
      }

      const denied = access as Exclude<PrepareResult, { ok: true }>;
      if (denied.reason === "LOGIN_REQUIRED") {
        setError(denied.message || LOGIN_REQUIRED_MESSAGE);
        setStatus("error");
        // 로그인 벽: 입력을 이 탭에 맡기고 로그인 화면으로 보낸다. 돌아오면 입력이 되살아난다.
        if (paymentSurface !== "toss") goToLoginKeepingDraft(FEATURE_KEY, form);
        return;
      }
      if (denied.reason === "INVALID_INPUT") {
        setError(denied.message || INVALID_INPUT_MESSAGE);
        setStatus("error");
        return;
      }
      // 이용권 확인 앞단의 일시 장애(degraded)면 dead-end 대신 결제창(단건+월정석)을 연다(요구사항: 확인 실패 시 무조건 결제창).
      const passGateDegraded = (denied as Record<string, unknown>).retryable === true
        || String(denied.reason) === "DB_DEGRADED"
        || prepared.httpStatus >= 500;
      if (denied.reason === "PAYMENT_REQUIRED" || passGateDegraded) {
        setNotice(PAYMENT_REQUIRED_MESSAGE);
        setStatus("payment");
        // degrade면 서버 paymentPayload가 없어 buildBillingGateInput의 가격검증(cost>0)에서 throw되므로,
        // 서버 레지스트리와 동일한 폴백 가격을 주입한다(🔴 모드별로 갈라야 총운에 오과금이 안 난다).
        // 실제 금액은 runBillingCoinGate→billing.js coin-gate가 featureKey로 재확정한다.
        const fallback = MODE_FALLBACK_PRICE[mode];
        const degradedFallbackPayload = {
          runtimeGate: {
            cost: fallback.coinPrice,
            coinPrice: fallback.coinPrice,
            amountKRW: fallback.amountKRW,
            membershipCreditCost: fallback.membershipCreditCost,
          },
        };
        const gatePayloadSource = "paymentPayload" in denied ? denied.paymentPayload : (passGateDegraded ? degradedFallbackPayload : undefined);
        const billingInput = {
          ...buildBillingGateInput(asRecord(gatePayloadSource), requestId, mode, copy),
          resume: buildResume({ requestId, payload: packPaidResumeArg(payload) }),
        };
        if (paymentSurface === "toss") rememberTossTeaPrice(tossPrice);
        // FLOW_V2: 시트 가격도 위 billingInput 값(장애 시 대체 가격 포함)을 그대로 쓴다.
        const gate = FLOW_V2 && paymentSurface !== "toss" && !paymentNotice
          ? await openPaymentSheet(billingInput)
          : await runBillingCoinGate(billingInput);
        if (!gate.ok || !gate.data) {
          const code = String(gate.error?.code || "").toUpperCase();
          if (paymentNotice && (gate.status === 403 || ['RECOVERY_IN_PROGRESS','RECOVERY_REQUIRED','IAP_NOT_SUPPORTED','UNSUPPORTED_APP_VERSION','TOSS_RELEASE_PENDING'].includes(code)) && gate.error?.message) throw new Error(gate.error.message);
          if (code === "AUTH_REQUIRED" || code === "LOGIN_REQUIRED") throw new Error(LOGIN_REQUIRED_MESSAGE);
          if (code === "PAYMENT_CANCELLED" || (paymentNotice && code === "USER_CANCELED")) throw new Error(PAYMENT_CANCELLED_MESSAGE);
          throw new Error(PAYMENT_VERIFY_FAILED_MESSAGE);
        }
        console.info("[LifeBook AI Payment Success]", {
          route: ROUTE,
          requestId,
          serviceType: modeFeatureKey,
          focusArea: form.focusArea,
        });
        retryRef.current = { payload, requestId, access: { billingGate: gate.data as Record<string, unknown> }, mode };
        if (!isCurrent()) return;
        clearLoginWallDraft(FEATURE_KEY);
        await runGeneration(payload, requestId, { billingGate: gate.data as Record<string, unknown> });
        return;
      }
      throw new Error(("message" in denied && denied.message) ? denied.message : (paymentNotice ? TOSS_UNCERTAIN_DELIVERY_MESSAGE : SERVER_ERROR_MESSAGE));
    } catch (err) {
      if (!isCurrent()) return false;
      // 🔴 개발자 문구가 화면에 뜨지 않게 마지막 안전망을 통과시킨다(한글 없는 메시지는 콘솔로만 간다).
      // Error 객체를 그대로 넘긴다. 문자열을 넘기면 늘 폴백이 돼 결제 취소·네트워크 안내까지 "서버 오류"로 바뀌었다.
      const message = err instanceof TypeError
        ? NETWORK_ERROR_MESSAGE
        : friendlyErrorMessage(err, paymentNotice ? TOSS_UNCERTAIN_DELIVERY_MESSAGE : SERVER_ERROR_MESSAGE);
      const paymentCancelled = message === PAYMENT_CANCELLED_MESSAGE;
      setRefunded((err as { refunded?: boolean })?.refunded === true);
      setRetryOffer((err as { retryOffer?: LifeBookRetryOffer })?.retryOffer || null);
      setRefundPending((err as { refundPending?: boolean })?.refundPending === true);
      setError(message);
      setStatus("error");
      failPaidFeatureGateCheck({
        featureKey: modeFeatureKey,
        requestId,
        title: copy.passCheckFailedTitle,
        reason: copy.modeOptions[mode].label,
        message,
        cancelled: paymentCancelled,
      });
      if (paymentSurface !== "toss" && message === LOGIN_REQUIRED_MESSAGE) goToLoginKeepingDraft(FEATURE_KEY, form);
    } finally {
      if (isCurrent()) startLockRef.current = false;
    }
  }, [form, runGeneration, isBusy, copy, buildResume, captureDeliveryScope, paymentNotice, paymentSurface, canStart, tossPrice]);

  // 확정 실패 후 사용자가 직접 누르는 재시도. 이미 환불이 끝난 세션은 새 키(=새 결제)로 다시 연다.
  const handleRetry = useCallback(async () => {
    if (startLockRef.current || isBusy) return;
    const isCurrent = captureDeliveryScope();
    const stashed = retryRef.current;
    const offer = retryOffer;
    setRefunded(false);
    setError("");
    setNotice(FAILURE_COPY.retrying);
    if (offer) {
      // 무료 다시 시도: 같은 결제 건으로 빠진 장만 이어 쓴다. 결제창·새 키로 가지 않는다.
      startLockRef.current = true;
      setRetryOffer(null);
      setStatus("generating");
      try {
        const retried = await requestLifeBookRetry(offer.sessionId);
        if (!isCurrent()) return false;
        const reason = String(retried.data?.reason || "");
        if (retried.httpStatus === 202 || retried.httpStatus === 200 || (retried.httpStatus === 409 && reason === "GENERATION_IN_PROGRESS")) {
          // 이어쓰기는 결과 화면이 저장된 장 다음부터 받아 이어 간다.
          goToResult(stashed?.requestId || idempotencyKeyRef.current);
          return;
        }
        setRetryOffer(readLifeBookRetryOffer(retried.data));
        setRefunded(retried.data?.refunded === true);
        setNotice("");
        setError(readLifeBookRetryOffer(retried.data) ? FAILURE_COPY.retryAvailable : reasonCopy(reason, LLM_ERROR_MESSAGE));
        setStatus("error");
      } catch (err) {
        if (!isCurrent()) return false;
        setRetryOffer(offer);
        setNotice("");
        setError(err instanceof TypeError ? NETWORK_ERROR_MESSAGE : FAILURE_COPY.retryAvailable);
        setStatus("error");
      } finally {
        if (isCurrent()) startLockRef.current = false;
      }
      return;
    }
    if (!stashed?.access) {
      // 결제 증거가 없으면 처음부터 다시 — 새 키가 발급된다.
      idempotencyKeyRef.current = createIdempotencyKey();
      retryRef.current = null;
      await submit();
      return;
    }
    startLockRef.current = true;
    try {
      await runGeneration(stashed.payload, stashed.requestId, stashed.access);
    } catch (err) {
      if (!isCurrent()) return false;
      const message = friendlyErrorMessage(err, paymentNotice ? TOSS_UNCERTAIN_DELIVERY_MESSAGE : SERVER_ERROR_MESSAGE);
      setRetryOffer((err as { retryOffer?: LifeBookRetryOffer })?.retryOffer || null);
      setError(message);
      setStatus("error");
    } finally {
      if (isCurrent()) startLockRef.current = false;
    }
  }, [isBusy, runGeneration, submit, captureDeliveryScope, retryOffer, goToResult]);

  // 다시 시도 대신 환불 요청. 서버가 공용 환불로 넘기고 바로 정산을 시도한다.
  const handleRefundRequest = useCallback(async () => {
    const offer = retryOffer;
    if (!offer || startLockRef.current || isBusy) return;
    const isCurrent = captureDeliveryScope();
    startLockRef.current = true;
    try {
      const response = await requestLifeBookRefund(offer.sessionId);
      if (!isCurrent()) return;
      if (response.data?.ok === true || response.data?.refunded === true) {
        setRetryOffer(null);
        const done = response.data?.refunded === true;
        setRefunded(false);
        setRefundPending(!done);
        setError(done ? FAILURE_COPY.refunded : FAILURE_COPY.refundPending);
        return;
      }
      setNotice(FAILURE_COPY.refundRequestFailed);
    } catch {
      if (isCurrent()) setNotice(FAILURE_COPY.refundRequestFailed);
    } finally {
      if (isCurrent()) startLockRef.current = false;
    }
  }, [retryOffer, isBusy, captureDeliveryScope]);
  const statusLabel = useMemo(() => {
    if (status === "generating") return copy.writingStatus;
    return PHASE_COPY[status] || PHASE_COPY.idle;
  }, [status, copy]);

  return (
    <main className={intro.bookPage}>
      <section className={intro.shell}>
        <header className={intro.hero}>
          <MasterRoomScene master="yun" shot="intro" />
          <div className={intro.heroCopy}>
            <h2>{copy.heroTitle}</h2>
            {copy === LIFE_BOOK_CLIENT_COPY.ko && <ProductMasterStrip label="인생의 책 마스터" masters={productMasters.lifeBook} profileHref={!isBusy && !resultUrl ? "#life-book-master" : undefined} />}
            <p className={intro.description}>{copy.heroDescription}</p>
            <ul className={intro.topics}>
              {copy.heroBadges.map((badge) => <li key={badge}>{badge}</li>)}
            </ul>
            <div className={intro.actions}>
              <a href="#life-book-form" id="life-book-hero-start" className={intro.start}>
                <BookOpen className="h-5 w-5" aria-hidden="true" />
                {copy.openCta(form.mode)}
              </a>
              {paymentNotice ? <span className={intro.price}>토스 단건 결제</span> : <PriceBadge featureKey={MODE_FEATURE_KEY[form.mode]} prefix={copy.priceLabelPrefix} className={intro.price} />}
            </div>
            {copy === LIFE_BOOK_CLIENT_COPY.ko && !isBusy && <ProductJourneyLinks sampleId="life-book" />}
          </div>
        </header>
        <div className={intro.formLayout}>
          <aside className={intro.preparation}>
            <div className="flex items-start justify-between gap-3">
              <h2>{copy.readyCheckHeading}</h2>
              {isReadyToGenerate && <CheckCircle2 className="h-6 w-6 shrink-0 text-[color:var(--cd-yun-moon-periwinkle)]" aria-hidden="true" />}
            </div>
            <dl>
              <div><dt>{copy.nameLabel}</dt><dd>{form.name.trim() || copy.notYetFilled}</dd></div>
              <div><dt>{copy.birthDateLabel}</dt><dd>{form.birthDate || copy.notYetFilled}</dd></div>
              <div><dt>{copy.focusAreaLabel}</dt><dd>{copy.focusLabel[form.focusArea]}</dd></div>
            </dl>
          </aside>

          <section className="grid content-start gap-4">
            <div className={intro.valueSlot}>
              <ExpertValueCards theme="lifeBook" points={[{ title: "타고난 기질", description: "생년월일과 질문을 바탕으로 반복되는 선택의 결을 정리합니다." }, { title: "삶의 장면", description: "일·관계·회복의 흐름을 한 권의 목차처럼 연결해 봅니다." }, { title: "다음 장면", description: "지금 할 수 있는 작고 현실적인 다음 선택을 남깁니다." }]} />
            </div>
            <form data-moonlit-form="" ref={focusStoryStart} id="life-book-form" onSubmit={submit} className={intro.bookForm}>
              <MasterInputGuide service="life-golden-map" topicId="life-book-ai"/>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 basis-full">
                  <h2 className="mt-1 text-2xl font-normal text-[color:var(--cd-yun-moon-ink)]">{copy.formHeading}</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-[color:var(--cd-yun-moon-muted)]">
                    {copy.formDescription}
                  </p>
                </div>
                <SavedBirthProfilePicker calendarMode="lunar" onSelect={loadFormFromProfileCard} />
                <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--cd-yun-moon-line)] bg-black/20 px-3 py-1 text-sm font-bold text-[color:var(--cd-yun-moon-ink)]">
                  {isBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <BookOpen className="h-4 w-4" aria-hidden="true" />}
                  {statusLabel}
                </div>
              </div>

              {/* D5(카피 덱 #19): 첫 입력(리포트 종류) 위에서 가격과 이용권 차감을 먼저 보인다. 고른 종류의 가격을 따른다. 한국어 웹 화면만. */}
              {paymentSurface !== "toss" && !Price && !paymentNotice && copy === LIFE_BOOK_CLIENT_COPY.ko && <PurchasePriceLine featureKey={MODE_FEATURE_KEY[form.mode || "lifeBook"]} className="mb-4" />}
              <div className="mb-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label={copy.reportTypeAria}>
                {MODE_VALUES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={form.mode === value}
                    onClick={() => updateField("mode", value)}
                    className={`rounded-2xl border px-3 py-3 text-left transition sm:px-4 ${form.mode === value ? "border-[color:var(--cd-yun-moon-periwinkle)] bg-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_15%,transparent)]" : "border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-deep)] hover:border-[color:var(--cd-yun-moon-silver)]"}`}
                  >
                    <span className={`block text-sm font-semibold ${form.mode === value ? "text-[color:var(--cd-yun-moon-ink)]" : "text-[color:var(--cd-yun-moon-ink)]"}`}>{copy.modeOptions[value].label}</span>
                    <span className="mt-1 block text-xs leading-5 text-[color:var(--cd-yun-moon-muted)] sm:text-sm sm:leading-6">{copy.modeOptions[value].desc}</span>
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-bold">
                  <span className="flex items-center gap-2 text-[color:var(--cd-yun-moon-ink)]"><UserRound className="h-4 w-4" aria-hidden="true" /> {copy.nameOrNicknameLabel}</span>
                  <input value={form.name} onChange={(event) => updateField("name", event.target.value)} className="min-h-11 rounded-2xl border border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-deep)] px-3 text-[color:var(--cd-yun-moon-ink)] outline-none transition focus:border-[color:var(--cd-yun-moon-periwinkle)] focus:ring-2 focus:ring-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_20%,transparent)]" placeholder={copy.namePlaceholder} />
                </label>

                <div className="grid gap-2 text-sm font-bold">
                  <span className="text-[color:var(--cd-yun-moon-ink)]">{copy.genderFieldLabel}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      ["female", copy.genderFemale],
                      ["male", copy.genderMale],
                      ["unknown", copy.genderUnknown],
                    ] as const).map(([value, label]) => (
                      <button key={value} type="button" onClick={() => updateField("gender", value)} className={`min-h-11 rounded-full border px-3 text-sm font-semibold transition ${form.gender === value ? "border-[color:var(--cd-yun-moon-periwinkle)] bg-[color:var(--cd-yun-moon-periwinkle)] text-[color:var(--cd-yun-moon-paper)]" : "border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-deep)] text-[color:var(--cd-yun-moon-ink)] hover:border-[color:var(--cd-yun-moon-silver)]"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-bold">
                  <span className="flex items-center gap-2 text-[color:var(--cd-yun-moon-ink)]"><CalendarDays className="h-4 w-4" aria-hidden="true" /> {copy.birthDateFieldLabel}</span>
                  <input {...birthDateTextInputProps(form.birthDate, (nextBirthDate) => updateField("birthDate", nextBirthDate))} className="min-h-11 rounded-2xl border border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-deep)] px-3 text-[color:var(--cd-yun-moon-ink)] outline-none transition focus:border-[color:var(--cd-yun-moon-periwinkle)] focus:ring-2 focus:ring-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_20%,transparent)]" />
                </label>

                <div className="grid gap-2 text-sm font-bold">
                  <span className="flex items-center gap-2 text-[color:var(--cd-yun-moon-ink)]"><Moon className="h-4 w-4" aria-hidden="true" /> {copy.calendarFieldLabel}</span>
                  <div className="grid grid-cols-2 rounded-full border border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-deep)] p-1">
                    {([
                      ["solar", copy.solarLabel],
                      ["lunar", copy.lunarLabel],
                    ] as const).map(([value, label]) => (
                      <button key={value} type="button" onClick={() => updateField("calendarType", value)} className={`min-h-11 rounded-full text-sm font-semibold transition ${form.calendarType === value ? "bg-[color:var(--cd-yun-moon-periwinkle)] text-[color:var(--cd-yun-moon-paper)]" : "text-[color:var(--cd-yun-moon-ink)] hover:bg-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_10%,transparent)]"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <label className="grid gap-2 text-sm font-bold">
                  <span className="flex items-center gap-2 text-[color:var(--cd-yun-moon-ink)]"><Clock3 className="h-4 w-4" aria-hidden="true" /> {copy.birthTimeFieldLabel}</span>
                  <BirthTimeInput  value={form.birthTime} onChange={(event) => updateField("birthTime", event.target.value)} disabled={form.birthTimeUnknown} className="min-h-11 rounded-2xl border border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-deep)] px-3 text-[color:var(--cd-yun-moon-ink)] outline-none transition focus:border-[color:var(--cd-yun-moon-periwinkle)] focus:ring-2 focus:ring-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_20%,transparent)] disabled:opacity-50" />
                </label>
                <label className="flex min-h-11 items-center gap-3 rounded-full border border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-deep)] px-4 text-sm font-bold text-[color:var(--cd-yun-moon-ink)]">
                  <input type="checkbox" checked={form.birthTimeUnknown} onChange={(event) => updateField("birthTimeUnknown", event.target.checked)} className="h-4 w-4 accent-[color:var(--cd-yun-moon-periwinkle)]" />
                  {copy.birthTimeUnknownLabel}
                </label>
              </div>

              <div className="mt-4 grid gap-2">
                <span className="text-sm font-bold text-[color:var(--cd-yun-moon-ink)]">{copy.focusAreaFieldLabel}</span>
                {/* 휴대폰에서는 여덟 칸을 이름만 2열로 두고, 고른 분야의 설명 한 줄만 아래에 보인다(1열 648px → 약 230px). */}
                <div className="grid grid-cols-2 gap-2">
                  {FOCUS_AREA_VALUES.map((value) => (
                    <button key={value} type="button" aria-pressed={form.focusArea === value} onClick={() => updateField("focusArea", value)} className={`min-h-11 rounded-2xl border px-3 py-2.5 text-left transition hover:-translate-y-0.5 sm:p-3 ${form.focusArea === value ? "border-[color:var(--cd-yun-moon-line)] bg-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_15%,transparent)] shadow-lg shadow-black/20" : "border-[color:var(--cd-yun-moon-line)] bg-[#0b1020aa]"}`}>
                      <span className="block text-sm font-semibold text-[color:var(--cd-yun-moon-ink)]">{copy.focusLabel[value]}</span>
                      <span className="mt-1 hidden text-sm leading-6 text-[color:var(--cd-yun-moon-muted)] sm:block">{copy.focusHint[value]}</span>
                    </button>
                  ))}
                </div>
                <p className="text-sm leading-6 text-[color:var(--cd-yun-moon-muted)] sm:hidden">{copy.focusHint[form.focusArea]}</p>
              </div>

              {/* D5(카피 덱 #20): 한국어 웹은 결제 전에 무엇을 사는지 한 장으로 확인한다. 가격도 이 안에 있다. */}
              {paymentSurface !== "toss" && !Price && !paymentNotice && copy === LIFE_BOOK_CLIENT_COPY.ko ? <PurchaseSummary className="mt-4"
                featureKey={MODE_FEATURE_KEY[form.mode || "lifeBook"]} service={copy.modeOptions[form.mode || "lifeBook"].label}
                readers={productMasters.lifeBook.map((master) => master.name)}
                before={[{ label: "상담 대상", value: birthSummary(form) }]}
                receives={form.mode === "lifeFortune" ? [copy.modeOptions.lifeFortune.desc] : storyBenefits["life-book"]} />
              : <div className="mt-4 flex items-center justify-end">
                {Price && !recoveringOrder && <Price featureKey={MODE_FEATURE_KEY[form.mode]} onPrice={setTossPrice} />}
                {paymentNotice ? <p>{paymentNotice}</p> : <PriceBadge featureKey={MODE_FEATURE_KEY[form.mode || "lifeBook"]} prefix={copy.priceLabelPrefix} />}
              </div>}
              {paymentSurface !== "toss" && copy === LIFE_BOOK_CLIENT_COPY.ko && <p className="mt-3 text-sm leading-6 text-[color:var(--cd-yun-moon-muted)]">{PAID_DELIVERY_PROMISE}</p>}
              <button type="submit" disabled={isBusy || !canStart} className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[color:var(--cd-yun-moon-periwinkle)] px-5 font-semibold text-[color:var(--cd-yun-moon-paper)] shadow-lg shadow-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_13%,transparent)] transition hover:-translate-y-0.5 hover:bg-[color:var(--cd-yun-moon-ink)] hover:shadow-[color:var(--cd-yun-moon-line)] disabled:cursor-not-allowed disabled:opacity-60">
                {isBusy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <WalletCards className="h-5 w-5" aria-hidden="true" />}
                {isBusy ? copy.openingCta : copy.openCta(form.mode || "lifeBook")}
              </button>

              {(error || (notice && !isBusy)) && (
                <div
                  id={LIFE_BOOK_STATUS_ID}
                  role={error ? "alert" : "status"}
                  aria-live="polite"
                  className={`mt-4 rounded-2xl border px-4 py-3 text-sm font-semibold ${error ? "border-[#fb718540] bg-[#3b111bcc] text-[#fecdd3]" : "border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-sheet)] text-[color:var(--cd-yun-moon-ink)]"}`}
                >
                  {error ? (
                    <>
                      <p className="font-semibold text-[#ffd8de]">{FAILURE_COPY.headline}</p>
                      <p className="mt-1 leading-6">{error}</p>
                      {refunded && <p className="mt-1 leading-6 text-[#fecdd3]/85">{FAILURE_COPY.refunded}</p>}
                      {status === "error" && paymentSurface !== "toss" && copy === LIFE_BOOK_CLIENT_COPY.ko && <a href="/records/" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-[#ffe4e8] underline underline-offset-4">{GENERATION_ARCHIVE_STATUS_LABEL}</a>}
                      {retryOffer ? (
                        <div className="mt-3 flex flex-col items-start gap-2">
                          <button
                            type="button"
                            onClick={() => void handleRetry()}
                            disabled={isBusy}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#fecdd3]/40 bg-[#fecdd3]/10 px-5 font-semibold text-[#ffe4e8] transition hover:bg-[#fecdd3]/20 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <Sparkles className="h-4 w-4" aria-hidden="true" />
                            {FAILURE_COPY.retryFreeLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRefundRequest()}
                            disabled={isBusy}
                            className="min-h-11 px-1 text-sm font-semibold text-[#fecdd3]/85 underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {FAILURE_COPY.refundRequestLabel}
                          </button>
                        </div>
                      ) : !refundPending && !refunded && (
                      <button
                        type="button"
                        onClick={() => void handleRetry()}
                        disabled={isBusy}
                        aria-label={copy.retryGenerationAria}
                        className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#fecdd3]/40 bg-[#fecdd3]/10 px-5 font-semibold text-[#ffe4e8] transition hover:bg-[#fecdd3]/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        {copy.retryStoryLabel}
                      </button>
                      )}
                    </>
                  ) : notice}
                </div>
              )}
            </form>
            <ExpertStickyCta theme="lifeBook" targetId="life-book-form" watchId="life-book-hero-start" label={copy.openCta(form.mode || "lifeBook")} price={paymentNotice ? <span>토스 단건 결제</span> : <PriceBadge featureKey={MODE_FEATURE_KEY[form.mode || "lifeBook"]} prefix="상담 이용 가격 " />} />

            {!isBusy && status !== "completed" && (
              <section className="rounded-lg border border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-sheet)] p-4 shadow-2xl shadow-black/20  sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="mt-1 text-2xl font-normal text-[color:var(--cd-yun-moon-ink)]">{copy.nextChapterWaitingHeading}</h2>
                  </div>
                  {isReadyToGenerate && <CheckCircle2 className="h-6 w-6 text-[color:var(--cd-yun-moon-periwinkle)]" aria-hidden="true" />}
                </div>

                <div className="mt-4 grid gap-2 rounded-2xl border border-[color:var(--cd-yun-moon-line)] bg-black/20 p-4 text-sm text-[color:var(--cd-yun-moon-muted)] sm:grid-cols-2">
                  <span>{copy.nameLabel} {form.name.trim() || copy.nameMissing}</span>
                  <span>{copy.genderFieldLabel}: {formatGender(form.gender, copy)}</span>
                  <span>{copy.birthDateLabel} {form.birthDate || copy.notEntered}</span>
                  <span>{copy.calendarFieldLabel}: {form.calendarType === "lunar" ? copy.lunarLabel : copy.solarLabel}</span>
                  <span>{copy.birthTimeFieldLabel}: {form.birthTimeUnknown ? copy.unknownLabel : form.birthTime || copy.notEntered}</span>
                  <span>{copy.focusAreaLabel} {copy.focusLabel[form.focusArea]}</span>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {copy.previewChapters.map((chapter, index) => (
                    <div key={chapter} className="rounded-2xl border border-[color:var(--cd-yun-moon-line)] bg-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_6%,transparent)] px-4 py-3 text-sm font-bold text-[color:var(--cd-yun-moon-ink)]">
                      <span className="mr-2 text-[color:var(--cd-yun-moon-periwinkle)]">{String(index + 1).padStart(2, "0")}</span>
                      {chapter}
                    </div>
                  ))}
                </div>

                <button type="button" onClick={() => void submit()} disabled={!isReadyToGenerate || isBusy} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[color:var(--cd-yun-moon-line)] bg-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_10%,transparent)] px-5 font-semibold text-[color:var(--cd-yun-moon-ink)] transition hover:-translate-y-0.5 hover:bg-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_20%,transparent)] disabled:cursor-not-allowed disabled:opacity-50">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  {copy.generateCta}
                </button>
              </section>
            )}

            {isBusy && (
              <div id={LIFE_BOOK_GENERATION_ID} className="grid gap-3">
              {notice && !error && (
                <p role="status" aria-live="polite" className="rounded-2xl border border-[color:var(--cd-yun-moon-line)] bg-[color:var(--cd-yun-moon-sheet)] px-4 py-3 text-sm font-semibold text-[color:var(--cd-yun-moon-ink)]">{notice}</p>
              )}
              <GenerationProgress
                persona="neo"
                roomMaster={status === "generating" ? "yun" : undefined}
                counselor={{ src: masterProfiles.yunLifeBook.portrait, srcSet: masterProfiles.yunLifeBook.portraitSrcSet }}
                title={copy.writingHeading}
                description={copy.writingDescription}
                status={statusLabel}
                completed={status === "generating" ? waveProgress?.completed : null}
                total={status === "generating" ? waveProgress?.total : null}
                countUnit={copy.writingCountUnit}
                timing={status === "generating"}
                elapsedLabel={copy.writingElapsedLabel}
                progressLabel={copy.writingProgressAria}
                leaveNotice={status !== "generating" ? null : paymentSurface === "toss" ? LIFE_BOOK_TOSS_LEAVE_NOTICE : copy.leaveSafeNotice}
                typicalRange={lifeBookWaitKo ? GENERATION_TIME_VARIES : undefined}
                slowTypicalRange={lifeBookWaitKo ? GENERATION_TIME_LONG : undefined}
                archiveHref={lifeBookWaitKo ? "/records/" : undefined}
              />
              </div>
            )}

            {status === "completed" && resultUrl && (
              <section className="rounded-lg border border-[color:var(--cd-yun-moon-line)] bg-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_10%,transparent)] p-5 shadow-2xl shadow-black/20 ">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[color:var(--cd-yun-moon-periwinkle)]">Completed</p>
                <h2 className="mt-1 text-2xl font-normal text-[color:var(--cd-yun-moon-ink)]">{copy.completedHeading}</h2>
                <p className="mt-2 text-sm leading-6 text-[color:var(--cd-yun-moon-muted)]">
                  {copy.completedDescription}
                </p>
                <a href={resultUrl} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[color:var(--cd-yun-moon-periwinkle)] px-5 font-semibold text-[color:var(--cd-yun-moon-paper)] transition hover:-translate-y-0.5">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {copy.openResultCta}
                </a>
                {paymentSurface !== "toss" && <a href={resultUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-[color:var(--cd-yun-moon-line)] px-5 text-sm font-semibold text-[color:var(--cd-yun-moon-ink)] transition hover:bg-[color:color-mix(in_srgb,var(--cd-yun-moon-periwinkle)_10%,transparent)]">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  {copy.openNewTabCta}
                </a>}
              </section>
            )}

          </section>
        </div>
        {paymentSurface !== "toss" && copy === LIFE_BOOK_CLIENT_COPY.ko && !isBusy && !resultUrl && <ReviewProof brand="ggulggul" productId="life-book" sampleHref="#service-samples-life-book" />}
        {copy === LIFE_BOOK_CLIENT_COPY.ko && <CraftedProductDisclosure featureKey={MODE_FEATURE_KEY[form.mode]} />}
      </section>
      {/* 소개용 마스터 프로필 — 상담 진행·결과 안내 중에는 내리고, 사전이 없는 다른 로케일에는 띄우지 않는다. */}
      {copy === LIFE_BOOK_CLIENT_COPY.ko && !isBusy && !resultUrl && <MasterProfile id="life-book-master" palette="page" profile={masterProfiles.yunLifeBook} />}
      {paymentSheet}
    </main>
  );
}
