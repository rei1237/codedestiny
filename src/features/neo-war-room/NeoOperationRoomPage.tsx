"use client";
import MasterInputGuide from '@/app/components/MasterInputGuide';
import { focusStoryStart, isStoryStart } from "@/app/consultations/story-start";
import { birthSummary, PurchaseSummary } from "@/app/components/purchase-flow/PurchaseFacts";
import {hasPlayingSoundtrack,registerSoundtrack} from '@/lib/soundtrack-session';
import MasterRoomScene from '@/app/components/expert-consulting/MasterRoomScene';
import {readGuideQuestion} from "@/lib/fortune/guide-handoff";
import SavedBirthProfilePicker from "@/app/components/SavedBirthProfilePicker";
import { LIFE_CALIBRATION_INPUT_ENABLED } from "@/lib/life-calibration/flags.mjs";
import type { AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import BirthTimeInput from "@/app/components/BirthTimeInput";


import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";
import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import { getCurrentLoadingLocale, type LoadingLocale } from "@/constants/loadingMessages";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import { usePaidDeliveryScope } from "@/app/hooks/usePaidDeliveryScope";
import { getNeoWelcome } from "./data/welcome";
import { getNeoBookCopy } from "./data/strategy-book";
import { neoTossAccessError, receiveNeoBriefing } from "./paid-delivery";
import { authFetch } from "@/app/_lib/auth-client";
import { isRetriableResultPollFailure } from "@/app/_lib/consultationResultPolling";
import { toDisplayText } from "@/lib/llm-text";
import Link from "next/link";
import {
  failPaidFeatureGateCheck,
  runBillingCoinGate,
} from "@/app/_lib/billing-client";
import { useServerPrice } from "@/app/hooks/useServerPrice";
import { FLOW_V2 } from "@/lib/flow-v2/flags.mjs";
import { usePaymentSheetGate } from "@/app/consultations/[slug]/_flow-v2/PaymentSheet";
import { tossConsultationCopy } from "@/app/_lib/toss-consultation-copy";
import { rememberTossTeaPrice, type TossTeaPriceComponent, type TossTeaPriceSelection } from "@/src/features/fortune-tea-house/lib/tossPriceSelection";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import LlmParagraphs from "@/components/fortune/LlmParagraphs";
import { ExpertStickyCta, ExpertValueCards } from "@/app/components/expert-consulting/ExpertConsultationFrame";
import NeoFactPunch from "./components/NeoFactPunch";
import NeoSpriteActor from "./components/NeoSpriteActor";
import NeoTalkingPortrait from "./components/NeoTalkingPortrait";
import NeoWarRoomAssetImage from "./components/NeoWarRoomAssetImage";
import NeoCompatSummaryCard, { type NeoCompatSummary } from "./components/NeoCompatSummaryCard";
import {
  type NeoWarRoomAsset,
  type NeoWarRoomConsultMode,
  neoWarRoomAssets,
  neoWarRoomBgmTracks,
} from "./data/assets";
import {
  getNeoIntensityDialogue,
  getNeoLoadingDialogue,
  getNeoMethodDialogue,
  getNeoTopicDialogue,
  localizeNeoDialogue,
  neoOperationDialogues,
  pickNeoDialogue,
} from "./data/dialogues";
import {
  NEO_WAR_ROOM_MIN_QUESTION_LENGTH,
  NEO_WAR_ROOM_ACCESS_ENDPOINT,
  buildInitialNeoWarRoomBirthState,
  buildDefaultNeoWarRoomBirthState,
  buildDefaultNeoWarRoomPartnerState,
  buildNeoWarRoomAccessPayload,
  assertNeoWarRoomIdempotencyKeyStored,
  clearNeoWarRoomIdempotencyKey,
  createNeoWarRoomInputFingerprint,
  isNeoWarRoomCompatActive,
  isNeoWarRoomCompatSupported,
  NEO_COMPAT_TOPIC,
  resolveNeoWarRoomIdempotencyKey,
  validateNeoWarRoomInput,
  type NeoWarRoomAccessPayload,
  type NeoWarRoomBirthInput,
  type NeoWarRoomGender,
  type NeoWarRoomIntensityId,
  type NeoWarRoomPartnerState,
  type NeoWarRoomValidationError,
  type NeoWarRoomValidationInput,
} from "./data/input-flow";
import { getLocalizedNeoWarRoomMethodRegistry } from "./data/method-registry";
import {
  NEO_COMPAT_RELATIONSHIP_STATUSES,
  getNeoCommandStepQuestionHint,
  getNeoCompatStatusLabel,
  getNeoErrorCopy,
  getNeoFeatureTitle,
  getNeoFormCopy,
  getNeoIntensityText,
  getNeoPaidGateCopy,
  getNeoQuestionHint,
  getNeoReadyPanelSummary,
  getNeoRealityCheckLabel,
  getNeoTopicBadgeName,
  getNeoTopicLabel,
} from "./data/form-copy";
import type { NeoWarRoomEmotionState } from "./data/sprite-states";
import styles from "./neo-operation-room.module.css";
import { ZiweiBirthTimeRequired, ZiweiBirthTimeStatement } from "@/app/components/ziwei/ZiweiBirthTimeNotice";
import MasterProfile from "@/components/fortune/MasterProfile";
import { masterProfiles } from "@/components/fortune/master-profiles";

type IntensityId = NeoWarRoomIntensityId;
type FlowPhase = "idle" | "invalid" | "checking" | "payment" | "generating" | "completed" | "failed";
type NeoSpriteVariant = "transparent" | "with-background" | "fullbody";
type NeoPreviewMode = "" | "loading" | "briefing" | "reality" | "refined";
type PendingAccess = {
  endpoint: typeof NEO_WAR_ROOM_ACCESS_ENDPOINT;
  idempotencyKey: string;
  inputFingerprint: string;
  payload: NeoWarRoomAccessPayload;
};
type AccessType = "pass" | "paid" | "subscription" | "admin";
// 궁합 모드 챕터 4종. 1인 상담에서는 서버가 이 키들을 빈 값으로 실어 보내므로 화면은 값이 있을 때만 그린다.
// 정본: worker/lib/neo-operation-room-prompt.js 의 mergeNeoCompatSections.
type NeoCompatSide = { title?: string; description?: string; signals?: string[] };
type NeoCompatSections = {
  mutualRead?: { towardPartner?: NeoCompatSide; towardMe?: NeoCompatSide; coreKeyword?: string };
  palaceCross?: Array<{ palace?: string; reading?: string }>;
  conflictPattern?: {
    title?: string;
    trigger?: string;
    escalation?: string;
    dialogue?: Array<{ speaker?: string; line?: string }>;
    resolution?: string;
  };
  relationStrategy?: {
    title?: string;
    situationRead?: string;
    steps?: Array<{ stage?: string; doThis?: string; avoidThis?: string }>;
  };
};

type NeoBriefing = NeoCompatSections & {
  selectedMethod?: NeoWarRoomConsultMode;
  operationTitle?: string;
  neoOpening?: string;
  frontlineSummary?: string;
  coreDiagnosis?: string;
  repeatedChoice?: { title?: string; description?: string };
  repeatedPattern?: { title?: string; description?: string };
  innateNature?: { title?: string; description?: string; keyTraits?: string[] };
  innateStrength?: { title?: string; description?: string; strongPoints?: string[]; weakPoints?: string[] };
  topicStyle?: { title?: string; description?: string; keyPoints?: string[] };
  topicAreas?: Array<{ area?: string; reading?: string }>;
  topicTiming?: { title?: string; description?: string; windows?: string[] };
  originalStrategy?: { title?: string; description?: string; keyRules?: string[] };
  misalignedFlow?: { title?: string; description?: string };
  currentProblem?: { title?: string; description?: string };
  methodEvidence?: Array<{ method?: string; label?: string; summary?: string }>;
  bluntTruth?: string;
  forbiddenAction?: { title?: string; reason?: string };
  actionOrders?: string[];
  sevenDayMission?: Array<{ day?: number; mission?: string }>;
  realityCheckQuestions?: Array<{ question?: string; whyItMatters?: string }>;
  badge?: { name?: string; description?: string };
  tsundereClosing?: string;
  nextStepPrompt?: string;
};
type NeoRefinedOrder = {
  selectedMethod?: NeoWarRoomConsultMode;
  operationTitle?: string;
  neoReview?: string;
  verdict?: { status?: string; statement?: string };
  verdictBasis?: string;
  actionAlternatives?: Array<{ timing?: string; action?: string; rationale?: string }>;
  peopleToMeet?: Array<{ role?: string; complementaryEnergy?: string; whereToFind?: string }>;
  thirtyDayStrategy?: string[];
  forbiddenAction?: { title?: string; reason?: string };
  thisWeekFirstStep?: string;
  badge?: { name?: string; description?: string };
  tsundereClosing?: string;
};
type NeoSession = {
  ok: true;
  id?: string;
  sessionId?: string;
  status?: string;
  accessType?: AccessType;
  initialBriefing?: NeoBriefing | null;
  refinedOrder?: NeoRefinedOrder | null;
  relationshipMode?: string;
  relationshipStatus?: string;
  compatScores?: NeoCompatSummary["scores"];
  partnerBirthTimeUnknown?: boolean;
  realityCheck?: { selectedChecks?: string[]; freeform?: string };
  versionHistory?: Array<{ version?: number; documentType?: string; operationTitle?: string; createdAt?: string }>;
  resultUrl?: string;
};
type NeoCommandSpriteConfig = {
  state: NeoWarRoomEmotionState;
  variant: NeoSpriteVariant;
  asset?: NeoWarRoomAsset;
  sheetFrame?: number;
};
type NeoPrologueSpeaker = "customer" | "neo" | "lion" | "narration" | "system";
type NeoPrologueCharacter = "hidden" | "shadow" | "lion" | "lionGlitch" | "strategyMain" | "morph" | "humanNeo";
type NeoPrologueEffect = "none" | "signal" | "seal" | "morph" | "arrival";
type NeoPrologueLine = {
  id: string;
  speaker: NeoPrologueSpeaker;
  speakerLabel: string;
  text: string;
  scene: "intro" | "signal" | "lionReveal" | "patternAudit" | "nameReveal" | "transformation" | "humanNeo" | "strategyRoom" | "final";
  character: NeoPrologueCharacter;
  sheetFrame?: number;
  effect?: NeoPrologueEffect;
  notification?: { title: string; body: string };
  cta?: { label: string; helperText: string };
};

const FEATURE_KEY = "neo-operation-room-consultation";
const FEATURE_TITLE = "네오의 팩폭 작전실";
const API_ENDPOINTS = {
  ensureAccess: NEO_WAR_ROOM_ACCESS_ENDPOINT,
  start: "/api/neo-operation-room/start",
  refine: "/api/neo-operation-room/refine",
  result: "/api/neo-operation-room/result",
} as const;
const BRIEFING_SEAL_DELAY_MS = 1200;
const BRIEFING_REVEAL_STEP_COUNT = 8;
const BRIEFING_REVEAL_INTERVAL_MS = 1500;

const NEO_WAR_ROOM_BGM_STORAGE_KEY = "code-destiny-neo-operation-room-bgm";
const NEO_WAR_ROOM_BGM_TRACK = neoWarRoomBgmTracks.moonlitWarRoom;
const NEO_OPERATION_ROOM_ENTRY_REVISION = "neo-lobby-entry-20260630";
const NEO_STRATEGY_PROLOGUE_SEEN_KEY = "neoStrategyPrologueSeen";
const NEO_PRE_TRANSFORM_SHEET_COLUMNS = 4;
const NEO_PRE_TRANSFORM_SHEET_ROWS = 4;
const NEO_PRE_TRANSFORM_SHEET_CELL_PX = 313.5;
const NEO_PRE_TRANSFORM_FRAME_INSET_PX = 0;
const NEO_MAIN_DIALOGUE_AUTO_ADVANCE_MS = 6200;
const METHOD_INTRO_AUTO_ADVANCE_MS = 7200;
const COMMAND_DIALOGUE_BASE_SPEED_MS = 28;
const COMMAND_DIALOGUE_MAX_DURATION_MS = 2800;
const NEO_PREVIEW_MODES = new Set<NeoPreviewMode>(["loading", "briefing", "reality", "refined"]);

const NEO_INTRO_PORTRAIT = neoWarRoomAssets.hero.portrait;
const NEO_PROLOGUE_SHADOW = neoWarRoomAssets.hero.blackShadow;
const NEO_PROLOGUE_LION = neoWarRoomAssets.hero.lionSeal;
const NEO_PROLOGUE_PRE_TRANSFORM_MAIN = neoWarRoomAssets.hero.strategyNeoMain;
const NEO_TRANSPARENT_TALK_INTERVAL_MS = 3200;
const NEO_TRANSPARENT_TALK_SHEETS = neoWarRoomAssets.sprites.transparent;
const createNeoTransparentCropAsset = (sheetIndex: number, frameIndex: number): NeoWarRoomAsset => {
  const sourceSheet = NEO_TRANSPARENT_TALK_SHEETS[sheetIndex] ?? NEO_INTRO_PORTRAIT;
  const sheetNumber = sheetIndex + 1;
  const frameNumber = frameIndex + 1;
  const paddedFrame = String(frameNumber).padStart(2, "0");
  return {
    ...sourceSheet,
    src: `/neo-operation-room/sprites/transparent/neo-transparent-s${sheetNumber}-f${paddedFrame}.webp`,
    fallbackSrc: NEO_INTRO_PORTRAIT.src,
    objectKey: `public/neo-operation-room/sprites/transparent/neo-transparent-s${sheetNumber}-f${paddedFrame}.webp`,
    alt: `네오 배경 없는 표정 컷 ${sheetNumber}-${frameNumber}`,
    role: `transparent-crop-${sheetNumber}-${paddedFrame}`,
  };
};
const NEO_TRANSPARENT_TALK_FRAME_ASSETS: readonly NeoWarRoomAsset[] = NEO_TRANSPARENT_TALK_SHEETS.flatMap((_, sheetIndex) =>
  Array.from({ length: 8 }, (_unused, frameIndex) => createNeoTransparentCropAsset(sheetIndex, frameIndex)),
);
const getNeoTransparentTalkFrameAsset = (sheetIndex: number, frameIndex: number) =>
  createNeoTransparentCropAsset(sheetIndex % NEO_TRANSPARENT_TALK_SHEETS.length, frameIndex % 8);

const entryBriefingItems = [
  { label: "상담 방식", value: "사주 · 자미두수 · 베다 · 점성술" },
  { label: "입력 흐름", value: "출생 좌표, 현재 전선, 핵심 질문" },
  { label: "결과 구성", value: "진단, 반복 패턴, 7일 행동 기준" },
  { label: "접근 방식", value: "이용권 확인 후 전략 브리핑" },
] as const;

const ENTRY_BRIEFING_ITEMS_BY_LOCALE: Partial<Record<Exclude<LoadingLocale, "ko">, readonly { label: string; value: string }[]>> = {
  en: [
    { label: "Consultation method", value: "Saju · Ziwei · Vedic · Astrology" },
    { label: "Input flow", value: "Birth coordinates, current front, core question" },
    { label: "Result composition", value: "Diagnosis, repeating pattern, 7-day action standard" },
    { label: "Access method", value: "Strategy briefing after pass verification" },
  ],
  ja: [
    { label: "相談方式", value: "四柱推命・紫微斗数・ヴェーダ占星術・西洋占星術" },
    { label: "入力フロー", value: "出生座標、現在の戦線、核心の質問" },
    { label: "結果構成", value: "診断、繰り返しパターン、7日間の行動基準" },
    { label: "アクセス方式", value: "利用券確認後の戦略ブリーフィング" },
  ],
  "zh-CN": [
    { label: "咨询方式", value: "四柱・紫微・吠陀占星・西洋占星" },
    { label: "输入流程", value: "出生坐标、当前战线、核心问题" },
    { label: "结果构成", value: "诊断、反复模式、7日行动标准" },
    { label: "接入方式", value: "确认利用券后进行战略简报" },
  ],
  "zh-TW": [
    { label: "諮詢方式", value: "四柱・紫微・吠陀占星・西洋占星" },
    { label: "輸入流程", value: "出生座標、當前戰線、核心問題" },
    { label: "結果構成", value: "診斷、反覆模式、7日行動標準" },
    { label: "接入方式", value: "確認利用券後進行戰略簡報" },
  ],
};

function getEntryBriefingItems(locale: LoadingLocale): readonly { label: string; value: string }[] {
  if (locale === "ko") return entryBriefingItems;
  // 표에 없는 로케일은 ko 로 새지 않고 en 으로 대신한다.
  return ENTRY_BRIEFING_ITEMS_BY_LOCALE[locale as Exclude<LoadingLocale, "ko">] || ENTRY_BRIEFING_ITEMS_BY_LOCALE.en || entryBriefingItems;
}

const NEO_HERO_HEADER_TEXT: Partial<Record<Exclude<LoadingLocale, "ko">, { titleLines: readonly [string, string, string]; titleAria: string; subtitle: string; entryBriefAria: string }>> = {
  en: {
    titleLines: ["Neo's", "Fact-Punch", "War Room"],
    titleAria: "Neo's Fact-Punch War Room",
    subtitle: "Clear the fog of emotion, and set the standard for your choices again.",
    entryBriefAria: "War room core flow",
  },
  ja: {
    titleLines: ["ネオの", "ファクトパンチ", "作戦室"],
    titleAria: "ネオのファクトパンチ作戦室",
    subtitle: "感情の霧を払い、選択の基準を再び立てる。",
    entryBriefAria: "作戦室コアフロー",
  },
  "zh-CN": {
    titleLines: ["尼奥的", "真相直击", "作战室"],
    titleAria: "尼奥的真相直击作战室",
    subtitle: "拨开情绪的迷雾，重新立下选择的标准。",
    entryBriefAria: "作战室核心流程",
  },
  "zh-TW": {
    titleLines: ["尼歐的", "真相直擊", "作戰室"],
    titleAria: "尼歐的真相直擊作戰室",
    subtitle: "撥開情緒的迷霧，重新立下選擇的標準。",
    entryBriefAria: "作戰室核心流程",
  },
};

const NEO_HERO_HEADER_TEXT_KO = {
  titleLines: ["네오의", "팩폭", "작전실"] as const,
  titleAria: "네오의 팩폭 작전실",
  subtitle: "감정의 안개를 걷고, 선택의 기준을 다시 세운다.",
  entryBriefAria: "작전실 핵심 흐름",
};

function getNeoHeroHeaderText(locale: LoadingLocale) {
  if (locale === "ko") return NEO_HERO_HEADER_TEXT_KO;
  // 표에 없는 로케일은 ko 로 새지 않고 en 으로 대신한다.
  return NEO_HERO_HEADER_TEXT[locale as Exclude<LoadingLocale, "ko">] || NEO_HERO_HEADER_TEXT.en || NEO_HERO_HEADER_TEXT_KO;
}

const methodIntroDialogues = [
  {
    key: "method.intro.front",
    category: "methodSelect",
    text: "어떤 고민부터 볼 거냐.",
    emotionState: "curious",
    spriteFrame: 1,
  },
  {
    key: "method.intro.maps",
    category: "methodSelect",
    text: "사주, 자미두수, 베다점, 점성술.",
    emotionState: "curious",
    spriteFrame: 2,
  },
  {
    key: "method.intro.purpose",
    category: "methodSelect",
    text: "보는 지도는 달라도 목적은 하나다.",
    emotionState: "curious",
    spriteFrame: 7,
  },
  {
    key: "method.intro.sharpKindness",
    category: "methodSelect",
    text: "내 말이 조금 날카롭게 들릴 수 있다. 그래도 방향만 잡히면, 그 날카로움도 꽤 쓸모가 된다.",
    emotionState: "encouragement",
    spriteFrame: 4,
  },
  {
    key: "method.intro.side",
    category: "methodSelect",
    text: "네 편을 무작정 들어주지는 않는다. 대신 네가 다시 일어설 쪽은 끝까지 가리켜 준다.",
    emotionState: "blunt",
    spriteFrame: 5,
  },
  {
    key: "method.intro.gaze",
    category: "methodSelect",
    text: "숨기려는 표정까지 다 보인다. 그러니까 괜히 혼자 버티지 말고, 지금 흔들리는 자리부터 골라.",
    emotionState: "curious",
    spriteFrame: 2,
  },
  {
    key: "method.intro.promise",
    category: "methodSelect",
    text: "괜찮다. 흐트러진 기록도 지도 위에 올리면 다음 길이 된다. 그 선은 내가 같이 짚어 줄게.",
    emotionState: "encouragement",
    spriteFrame: 1,
  },
  {
    key: "method.intro.table",
    category: "methodSelect",
    text: "여기서는 듣기 좋은 말보다 쓸모 있는 기준을 먼저 꺼낸다.",
    emotionState: "blunt",
    spriteFrame: 3,
  },
  {
    key: "method.intro.saju",
    category: "methodSelect",
    text: "사주를 고르면 계절과 기질부터 본다. 네 선택의 뿌리가 어디로 기우는지 확인한다.",
    emotionState: "curious",
    spriteFrame: 4,
  },
  {
    key: "method.intro.ziwei",
    category: "methodSelect",
    text: "자미두수를 고르면 명궁을 중심으로 본다. 반복되는 장면이 어디서 시작되는지 잡는다.",
    emotionState: "idle",
    spriteFrame: 5,
  },
  {
    key: "method.intro.vedic",
    category: "methodSelect",
    text: "베다점을 고르면 지금 시기의 부담을 본다. 익숙한 불안과 진짜 신호를 나눈다.",
    emotionState: "curious",
    spriteFrame: 6,
  },
  {
    key: "method.intro.astrology",
    category: "methodSelect",
    text: "점성술을 고르면 마음의 각도를 본다. 관계와 선택 습관이 어디서 흔들리는지 읽는다.",
    emotionState: "encouragement",
    spriteFrame: 8,
  },
  {
    key: "method.intro.choose",
    category: "methodSelect",
    text: "골라라. 지도는 다르지만 오늘 다시 잡아야 할 기준은 하나로 모인다.",
    emotionState: "blunt",
    spriteFrame: 2,
  },
] as const;

const NEO_SPEAKER_NAME: Partial<Record<LoadingLocale, string>> = {
  ko: "네오",
  en: "Neo",
  ja: "ネオ",
  "zh-CN": "尼奥",
  "zh-TW": "尼歐",
};

// 위 vn 대화 위젯(캐릭터 대사창) 안의 나머지 짧은 문구들 — 대사 표와 같은 위젯 안에 있어 함께 배선한다.
const NEO_WIDGET_TEXT: Record<
  "enterWarRoom" | "readyToEnter" | "next" | "skip" | "replayPrologue" | "viewPrologue",
  Partial<Record<LoadingLocale, string>>
> = {
  enterWarRoom: { ko: "작전실 입장하기", en: "Enter the War Room", ja: "作戦室に入室する", "zh-CN": "进入作战室", "zh-TW": "進入作戰室" },
  readyToEnter: { ko: "입장 준비 완료", en: "Ready to enter", ja: "入室準備完了", "zh-CN": "已准备好进入", "zh-TW": "已準備好進入" },
  next: { ko: "다음", en: "Next", ja: "次へ", "zh-CN": "下一步", "zh-TW": "下一步" },
  skip: { ko: "스킵", en: "Skip", ja: "スキップ", "zh-CN": "跳过", "zh-TW": "跳過" },
  replayPrologue: { ko: "프롤로그 다시보기", en: "Replay prologue", ja: "プロローグを見直す", "zh-CN": "重新观看序章", "zh-TW": "重新觀看序章" },
  viewPrologue: { ko: "프롤로그 보기", en: "View prologue", ja: "プロローグを見る", "zh-CN": "观看序章", "zh-TW": "觀看序章" },
};

function neoWidgetText(key: keyof typeof NEO_WIDGET_TEXT, locale: LoadingLocale): string {
  return NEO_WIDGET_TEXT[key][locale] || NEO_WIDGET_TEXT[key].en || NEO_WIDGET_TEXT[key].ko!;
}

const neoLandingDialogues = getNeoWelcome("ko").scenes;
const neoPrologueDialogues: readonly NeoPrologueLine[] = neoLandingDialogues.map((text, index) => ({
  id: String(index), speaker: "neo", speakerLabel: "NEO", text,
  scene: "intro", character: "humanNeo", effect: "none",
}));
function localizeNeoLandingLine(_text: string, index: number, locale: LoadingLocale): string {
  return getNeoWelcome(locale).scenes[index];
}
function localizeNeoPrologueLine(line: NeoPrologueLine, locale: LoadingLocale): NeoPrologueLine {
  return { ...line, text: getNeoWelcome(locale).scenes[Number(line.id)] };
}

const getNeoPrologueCharacterAsset = (character: NeoPrologueCharacter): NeoWarRoomAsset => {
  if (character === "shadow") return NEO_PROLOGUE_SHADOW;
  if (character === "lion" || character === "lionGlitch" || character === "morph") return NEO_PROLOGUE_LION;
  if (character === "strategyMain") return NEO_PROLOGUE_PRE_TRANSFORM_MAIN;
  if (character === "humanNeo") return NEO_INTRO_PORTRAIT;
  return NEO_INTRO_PORTRAIT;
};

const getNeoSheetCropStyle = (
  frame: number,
  columns: number,
  rows: number,
  cellPx: number,
  insetPx: number,
) => {
  const frameCount = columns * rows;
  const safeFrame = Math.max(1, Math.min(frameCount, frame));
  const frameIndex = safeFrame - 1;
  const column = frameIndex % columns;
  const row = Math.floor(frameIndex / columns);
  const cropScale = cellPx / (cellPx - insetPx * 2);
  const sheetWidth = columns * cropScale * 100;
  const sheetHeight = rows * cropScale * 100;
  const sheetX = -((column + insetPx / cellPx) * cropScale * 100);
  const sheetY = -((row + insetPx / cellPx) * cropScale * 100);
  return {
    "--neo-sheet-columns": `${columns}`,
    "--neo-sheet-rows": `${rows}`,
    "--neo-sheet-width": `${sheetWidth}%`,
    "--neo-sheet-height": `${sheetHeight}%`,
    "--neo-sheet-x": `${sheetX}%`,
    "--neo-sheet-y": `${sheetY}%`,
  };
};

const NEO_PROLOGUE_CHARACTER_LABEL: Partial<Record<Exclude<LoadingLocale, "ko">, Record<NeoPrologueCharacter | "default", string>>> = {
  en: {
    hidden: "Strategy room hologram",
    shadow: "The client's silhouette standing in the strategy room",
    lion: "A lion appears in the strategy room",
    lionGlitch: "A lion caught in hologram light",
    strategyMain: "Neo, composed at the strategy room's command seat",
    morph: "The transformation scene from strategist to Neo",
    humanNeo: "Neo speaking in the strategy room",
    default: "Neo speaking in the strategy room",
  },
  ja: {
    hidden: "戦略室ホログラム",
    shadow: "戦略室に立つ客のシルエット",
    lion: "戦略室に現れた獅子",
    lionGlitch: "ホログラムの光に包まれた獅子",
    strategyMain: "戦略室の指揮席で礼を整えたネオ",
    morph: "戦略家からネオへとつながる変身シーン",
    humanNeo: "戦略室で話すネオ",
    default: "戦略室で話すネオ",
  },
  "zh-CN": {
    hidden: "战略室全息影像",
    shadow: "站在战略室中的客人剪影",
    lion: "出现在战略室中的狮子",
    lionGlitch: "被全息光芒笼罩的狮子",
    strategyMain: "在战略室指挥席上整装以待的尼奥",
    morph: "从谋士化身为尼奥的变身场景",
    humanNeo: "在战略室中说话的尼奥",
    default: "在战略室中说话的尼奥",
  },
  "zh-TW": {
    hidden: "戰略室全息影像",
    shadow: "站在戰略室中的客人剪影",
    lion: "出現在戰略室中的獅子",
    lionGlitch: "被全息光芒籠罩的獅子",
    strategyMain: "在戰略室指揮席上整裝以待的尼歐",
    morph: "從謀士化身為尼歐的變身場景",
    humanNeo: "在戰略室中說話的尼歐",
    default: "在戰略室中說話的尼歐",
  },
};

const getNeoPrologueCharacterLabel = (character: NeoPrologueCharacter, locale: LoadingLocale = "ko") => {
  if (locale !== "ko") {
    // 표에 없는 로케일은 ko 로 새지 않고 en 으로 대신한다.
    const table = NEO_PROLOGUE_CHARACTER_LABEL[locale as Exclude<LoadingLocale, "ko">] || NEO_PROLOGUE_CHARACTER_LABEL.en;
    const translated = table?.[character] ?? table?.default;
    if (translated) return translated;
  }
  if (character === "hidden") return "전략실 홀로그램";
  if (character === "shadow") return "전략실에 서 있는 고객의 그림자";
  if (character === "lion") return "전략실에 나타난 사자";
  if (character === "lionGlitch") return "홀로그램 빛에 휘말린 사자";
  if (character === "strategyMain") return "전략실 지휘석에서 예를 갖춘 네오";
  if (character === "morph") return "전략가에서 네오로 이어지는 변신 장면";
  return "전략실에서 말하는 네오";
};

const methodCardCopy: Record<NeoWarRoomConsultMode, string> = {
  saju: "태어난 계절과 기질, 오행의 균형에서 지금 흔들리는 선택의 중심을 잡는다.",
  ziwei: "명궁과 별자리 배치로 반복되는 운명의 작전선을 읽는다.",
  vedic: "카르마와 행성의 압력, 반복되는 삶의 습관을 분석한다.",
  astrology: "별자리와 행성 각도에서 선택 습관과 관계 패턴을 읽는다.",
};

const METHOD_CARD_COPY_BY_LOCALE: Partial<Record<Exclude<LoadingLocale, "ko">, Record<NeoWarRoomConsultMode, string>>> = {
  en: {
    saju: "From the season and temperament of your birth, and the balance of the five elements, we anchor the choice that's shaking right now.",
    ziwei: "Reads the recurring operational line of your fate through the Life Palace and star placements.",
    vedic: "Analyzes the pressure of karma and planets, and the life habits you keep repeating.",
    astrology: "Reads your habits of choice and relationship patterns from star signs and planetary angles.",
  },
  ja: {
    saju: "生まれた季節と気質、五行のバランスから、今揺れている選択の中心をつかむ。",
    ziwei: "命宮と星座配置から、繰り返される運命の作戦線を読む。",
    vedic: "カルマと惑星の圧力、繰り返される生活習慣を分析する。",
    astrology: "星座と惑星の角度から、選択の癖と関係のパターンを読む。",
  },
  "zh-CN": {
    saju: "从出生的季节与气质、五行的平衡中，抓住此刻动摇的选择核心。",
    ziwei: "透过命宫与星曜配置，解读反复出现的命运作战线。",
    vedic: "分析业力与行星的压力，以及反复出现的生活习惯。",
    astrology: "从星座与行星角度，解读选择习惯与关系模式。",
  },
  "zh-TW": {
    saju: "從出生的季節與氣質、五行的平衡中，抓住此刻動搖的選擇核心。",
    ziwei: "透過命宮與星曜配置，解讀反覆出現的命運作戰線。",
    vedic: "分析業力與行星的壓力，以及反覆出現的生活習慣。",
    astrology: "從星座與行星角度，解讀選擇習慣與關係模式。",
  },
};

function getMethodCardCopy(mode: NeoWarRoomConsultMode, locale: LoadingLocale): string {
  if (locale === "ko") return methodCardCopy[mode];
  const table = METHOD_CARD_COPY_BY_LOCALE[locale as Exclude<LoadingLocale, "ko">] || METHOD_CARD_COPY_BY_LOCALE.en;
  return table?.[mode] || methodCardCopy[mode];
}

type NeoMethodSectionText = {
  title: string;
  imageAltSuffix: string;
  computeLabel: string;
  inputLabel: string;
  evidenceLabel: string;
};

const METHOD_SECTION_TEXT: Partial<Record<Exclude<LoadingLocale, "ko">, NeoMethodSectionText>> = {
  en: { title: "Choose your analysis method", imageAltSuffix: "analysis method", computeLabel: "What it computes", inputLabel: "Required input", evidenceLabel: "Basis in the result" },
  ja: { title: "分析方式を選択", imageAltSuffix: "分析方式", computeLabel: "計算する項目", inputLabel: "必要な入力", evidenceLabel: "結果に付く根拠" },
  "zh-CN": { title: "选择分析方式", imageAltSuffix: "分析方式", computeLabel: "计算项目", inputLabel: "所需输入", evidenceLabel: "结果附带的依据" },
  "zh-TW": { title: "選擇分析方式", imageAltSuffix: "分析方式", computeLabel: "計算項目", inputLabel: "所需輸入", evidenceLabel: "結果附帶的依據" },
};

function getMethodSectionText(locale: LoadingLocale): NeoMethodSectionText {
  if (locale === "ko") {
    return {
      title: "분석 방식 선택",
      imageAltSuffix: "분석 방식",
      computeLabel: "계산 항목",
      inputLabel: "필요 입력",
      evidenceLabel: "결과 근거",
    };
  }
  return METHOD_SECTION_TEXT[locale as Exclude<LoadingLocale, "ko">] || METHOD_SECTION_TEXT.en!;
}

const neoCommandSpriteMap = {
  method_select: {
    state: "curious",
    variant: "transparent",
    asset: getNeoTransparentTalkFrameAsset(0, 0),
  },
  topic_select: {
    state: "curious",
    variant: "transparent",
    asset: getNeoTransparentTalkFrameAsset(1, 1),
  },
  birth_info: {
    state: "idle",
    variant: "transparent",
    asset: getNeoTransparentTalkFrameAsset(2, 2),
  },
  intensity_soft: {
    state: "encouragement",
    variant: "transparent",
    asset: getNeoTransparentTalkFrameAsset(3, 3),
  },
  intensity_normal: {
    state: "blunt",
    variant: "transparent",
    asset: getNeoTransparentTalkFrameAsset(3, 4),
  },
  intensity_roar: {
    state: "blunt",
    variant: "transparent",
    asset: getNeoTransparentTalkFrameAsset(4, 5),
  },
  asking_question: {
    state: "curious",
    variant: "transparent",
    asset: getNeoTransparentTalkFrameAsset(1, 6),
  },
  analyzing: {
    state: "analyzing",
    variant: "with-background",
    asset: neoWarRoomAssets.sprites.withBackground[2],
    sheetFrame: 3,
  },
  reality_check: {
    state: "reality_check",
    variant: "with-background",
    asset: neoWarRoomAssets.sprites.withBackground[4],
    sheetFrame: 5,
  },
  result_complete: {
    state: "completed",
    variant: "with-background",
    asset: neoWarRoomAssets.sprites.withBackground[6],
    sheetFrame: 7,
  },
} satisfies Record<string, NeoCommandSpriteConfig>;

const localPreviewBriefing: NeoBriefing = {
  selectedMethod: "saju",
  operationTitle: "흐려진 전선을 다시 잡는 작전",
  neoOpening: "좋다. 지금 네 운은 멈춘 게 아니라, 같은 선택 앞에서 자꾸 힘을 잃고 있다.",
  frontlineSummary: "겉으로는 선택지가 많은데, 실제로는 마음이 편한 쪽으로만 도망가려는 흐름이 강하다.",
  coreDiagnosis: "겉으로는 선택지가 많은데, 실제로는 마음이 편한 쪽으로만 도망가려는 흐름이 강하다.",
  repeatedChoice: {
    title: "반복되는 선택",
    description: "중요한 순간마다 확신을 기다리다가 타이밍을 놓치고, 뒤늦게 스스로를 몰아붙이는 모습이 드러난다.",
  },
  repeatedPattern: {
    title: "반복되는 선택",
    description: "중요한 순간마다 확신을 기다리다가 타이밍을 놓치고, 뒤늦게 스스로를 몰아붙이는 모습이 드러난다.",
  },
  innateNature: {
    title: "타고난 성향의 핵",
    description: "너는 감정이 가라앉은 뒤에 판단이 서는 사람이다. 즉흥보다 기준으로 움직일 때 힘이 붙고, 기준이 흐려지면 곧바로 흔들린다.",
    keyTraits: ["기준으로 움직이는 사람", "감정 정리 후 판단이 서는 구조", "확신을 기다리다 타이밍을 놓치는 경향"],
  },
  innateStrength: {
    title: "타고난 강점과 약점",
    description: "밀어붙일 자리는 기준을 세워 오래 끌고 가는 지구력이고, 지켜야 할 자리는 확신을 기다리며 결정을 미루는 습관이다.",
    strongPoints: ["기준을 세우면 오래 끌고 가는 지구력", "감정에 휩쓸리지 않는 판단력"],
    weakPoints: ["확신을 기다리다 타이밍을 놓치는 결정 지연", "남의 반응에 기준이 흔들리는 지점"],
  },
  topicStyle: {
    title: "이 주제에서 너의 방식",
    description: "이 영역에서 너는 판을 넓게 벌이기보다, 기준이 맞는 한 자리를 오래 파고들 때 성과가 난다. 조급하게 여러 갈래로 벌이면 힘이 흩어진다.",
    keyPoints: ["한 자리를 오래 파고들 때 성과", "기준이 맞는지부터 확인하는 방식", "여러 갈래로 벌이면 흩어짐"],
  },
  topicAreas: [
    { area: "중심 자리", reading: "이 주제의 축이 되는 자리가 단단해, 방향만 정하면 밀고 나갈 힘은 충분하다." },
    { area: "흐름 자리", reading: "다만 흐름을 다루는 자리가 약해, 타이밍을 재다가 놓치는 손실이 반복된다." },
    { area: "관계 자리", reading: "사람과 얽히는 자리에서 남의 반응에 기준이 흔들리는 결이 보인다." },
  ],
  topicTiming: {
    title: "이 주제의 시기 흐름",
    description: "지금 국면은 재는 때가 아니라 작게라도 벌려 확인하는 때다. 미룰수록 흐름이 닫힌다.",
    windows: ["현재: 작게 벌려 확인하는 확장 국면", "다음 전환 전: 선택지를 좁혀 정리"],
  },
  originalStrategy: {
    title: "본래 너는 이렇게 살아야 한다",
    description: "감정이 가라앉은 뒤 판단하는 사람이다. 빠른 결정보다 기준을 먼저 세울수록 운이 안정된다.",
    keyRules: ["선택 전에 기준을 적는다", "사람의 반응보다 내 리듬을 먼저 본다", "미룬 질문을 하루 안에 하나만 처리한다"],
  },
  misalignedFlow: {
    title: "지금 흐름이 어긋난 자리",
    description: "정답을 몰라서가 아니라, 답을 고르면 잃을 것이 보이기 때문에 계속 판단을 흐리고 있다.",
  },
  currentProblem: {
    title: "지금 흐름이 어긋난 자리",
    description: "정답을 몰라서가 아니라, 답을 고르면 잃을 것이 보이기 때문에 계속 판단을 흐리고 있다.",
  },
  methodEvidence: [
    { method: "saju", label: "사주 작전 브리핑", summary: "일간의 무기는 기준을 세울 때 살아나고, 계절의 기운은 선택을 오래 붙잡기보다 행동으로 닫을 때 안정된다." },
  ],
  bluntTruth: "너는 아직 준비가 안 된 게 아니다. 준비라는 이름으로 결정을 늦추는 데 익숙해진 거다.",
  forbiddenAction: {
    title: "오늘 금지 행동",
    reason: "상대 반응을 핑계로 내 결정을 다시 무르는 것.",
  },
  actionOrders: ["선택 기준 세 가지를 적어라", "오늘 버릴 선택지 하나를 정해라", "미룬 질문 하나를 밤 전까지 처리해라"],
  sevenDayMission: [
    { day: 1, mission: "가장 미룬 질문 하나를 적어라." },
    { day: 2, mission: "선택 기준 세 가지를 정리해라." },
    { day: 3, mission: "기준에 맞지 않는 선택지를 하나 버려라." },
    { day: 4, mission: "마음이 흔들린 순간과 이유를 한 줄로 남겨라." },
    { day: 5, mission: "남의 반응을 확인하기 전에 네 기준을 먼저 읽어라." },
    { day: 6, mission: "버릴 선택지 하나를 조용히 지워라." },
    { day: 7, mission: "일주일 뒤에도 남는 기준만 작전표에 남겨라." },
  ],
  realityCheckQuestions: [
    { question: "지금 네가 미루는 선택은 정말 정보가 부족해서냐?", whyItMatters: "부족한 정보와 피하고 싶은 책임은 전혀 다르다." },
    { question: "네가 잃기 싫은 것은 사람의 평가냐, 네가 상상한 안전함이냐?", whyItMatters: "지키는 대상을 잘못 보면 작전이 계속 어긋난다." },
  ],
  badge: {
    name: "안개 절단 휘장",
    description: "흐린 마음을 핑계로 쓰지 않고, 기준을 다시 세운 사람에게 주는 휘장이다.",
  },
  tsundereClosing: "여기까지 봤으면 이제 현실을 대입해라. 인정해도 되고 반박해도 된다. 대신 흐리지 마라.",
  nextStepPrompt: "현실을 대입해라. 인정해도 되고 반박해도 된다. 대신 흐리지 마라.",
};

const localPreviewRefinedOrder: NeoRefinedOrder = {
  selectedMethod: "saju",
  operationTitle: "선택의 안개를 걷는 수정 작전",
  neoReview: "네 답변까지 보면 핵심은 더 분명하다. 문제는 운이 아니라 네가 판단을 멈추는 방식이다.",
  verdict: {
    status: "방향은 맞지만 부족하다",
    statement: "방향은 맞다. 다만 결정을 확신이 올 때까지 미루는 습관이 그 방향을 자꾸 무르게 만든다.",
  },
  verdictBasis: "일간이 약하지 않은데도 판단을 멈추는 건 능력이 아니라 기준의 문제다. 지금 대운 흐름은 벌릴 때지 재는 때가 아니다.",
  actionAlternatives: [
    {
      timing: "이번 주 ~ 2주 안",
      action: "미뤄둔 결정 하나를 세 문장으로 적고, 사흘 안에 실행 여부만 정해라.",
      rationale: "지금 흐름은 확장기라 작게라도 움직여야 판단이 다시 선명해진다.",
    },
    {
      timing: "이번 달 안",
      action: "남의 반응을 확인하기 전에 내 기준부터 읽는 순서를 고정해라.",
      rationale: "관계 반응에 흔들리는 회로가 반복 선택의 방아쇠라서, 순서를 바꾸면 흔들림이 줄어든다.",
    },
    {
      timing: "다음 세운 전환 전까지",
      action: "버릴 선택지를 매주 하나씩 조용히 지워라.",
      rationale: "선택지를 좁히는 것이 지금 국면에서 운이 새는 틈을 막는 가장 빠른 방법이다.",
    },
  ],
  peopleToMeet: [
    {
      role: "결정을 빠르게 내리고 실행부터 하는 실무형 사람",
      complementaryEnergy: "재는 습관을 끊어줄 추진력(행동의 기운)을 채워준다.",
      whereToFind: "업계 실무 모임, 사이드 프로젝트 커뮤니티, 소개 자리.",
    },
    {
      role: "네 기준을 흔들지 않고 되묻어주는 관찰자형 멘토",
      complementaryEnergy: "감정에 휩쓸릴 때 기준을 다시 세워주는 안정된 기운.",
      whereToFind: "스터디, 멘토링 프로그램, 오래 본 지인 중 판단이 차분한 사람.",
    },
  ],
  forbiddenAction: {
    title: "오늘 금지 행동",
    reason: "상대 반응을 핑계로 내 결정을 다시 무르는 것.",
  },
  thirtyDayStrategy: [
    "1주차: 미룬 결정 목록을 만들고 그중 하나를 기준 세 줄로 정리해 실행 여부만 정한다. 판단을 멈추는 회로를 눈으로 확인하는 주다.",
    "2주차: 남의 반응을 확인하기 전에 내 기준부터 읽는 순서를 고정한다. 흔들림의 방아쇠를 순서로 눌러 둔다.",
    "3주차: 매주 버릴 선택지를 하나씩 지워 선택지를 좁힌다. 운이 새는 틈을 좁히는 주다.",
    "4주차: 3주간 남은 기준만 작전표에 남기고, 반복되던 불안에 이름을 붙여 다음 국면 기준으로 삼는다.",
  ],
  thisWeekFirstStep: "가장 오래 미룬 결정 하나를 오늘 세 문장으로 적어라. 그게 이번 주 첫 걸음이다.",
  badge: {
    name: "안개 절단 휘장",
    description: "흐린 마음을 핑계로 쓰지 않고, 기준을 다시 세운 사람에게 주는 휘장이다.",
  },
  tsundereClosing: "여기까지 봤으면 이제 알겠지. 네가 약한 게 아니라, 계속 같은 방식으로 흔들렸던 거다.",
};

const topicOptions = [
  "연애 / 재회",
  "직업 / 이직",
  "돈 / 재물",
  "인간관계",
  "멘탈 / 자기관리",
  "인생 방향",
  "지금 선택",
  "내가 반복하는 실수",
] as const;

// 사자 휘장 도장 시트(사자 휘장 도장-Photoroom.webp)는 4열 × 2행 = 8칸.
// 고민 종류 8개를 각 칸에 1:1로 매핑하고 고정 이름을 부여한다.
const NEO_BADGE_STAMP_COLUMNS = 4;
const NEO_BADGE_STAMP_ROWS = 2;

const neoTopicBadgeMap: Record<(typeof topicOptions)[number], { cell: number; name: string }> = {
  "연애 / 재회": { cell: 0, name: "재회 봉인 휘장" },
  "직업 / 이직": { cell: 1, name: "진로 개척 휘장" },
  "돈 / 재물": { cell: 2, name: "재물 서광 휘장" },
  "인간관계": { cell: 3, name: "관계 경계 휘장" },
  "멘탈 / 자기관리": { cell: 4, name: "멘탈 훈장" },
  "인생 방향": { cell: 5, name: "왕관 서약 휘장" },
  "지금 선택": { cell: 6, name: "결단 나침반 휘장" },
  "내가 반복하는 실수": { cell: 7, name: "숙명 성좌 휘장" },
};

function getNeoTopicBadge(topic: string) {
  return neoTopicBadgeMap[topic as (typeof topicOptions)[number]] ?? { cell: 0, name: "무명 휘장" };
}

function getNeoBadgeStampStyle(cell: number): CSSProperties {
  const cellCount = NEO_BADGE_STAMP_COLUMNS * NEO_BADGE_STAMP_ROWS;
  const safeCell = Math.max(0, Math.min(cellCount - 1, cell));
  const column = safeCell % NEO_BADGE_STAMP_COLUMNS;
  const row = Math.floor(safeCell / NEO_BADGE_STAMP_COLUMNS);
  return {
    "--neo-badge-stamp-sheet-width": `${NEO_BADGE_STAMP_COLUMNS * 100}%`,
    "--neo-badge-stamp-sheet-height": `${NEO_BADGE_STAMP_ROWS * 100}%`,
    "--neo-badge-stamp-x": `${column * -100}%`,
    "--neo-badge-stamp-y": `${row * -100}%`,
  } as CSSProperties;
}

// 도장 시트를 통째로 노출하지 않고 고민 종류에 해당하는 한 칸만 잘라 보여준다.
function NeoTopicBadge({
  topic,
  asset,
  className = "",
}: {
  topic: string;
  asset: NeoWarRoomAsset;
  className?: string;
}) {
  const { cell } = getNeoTopicBadge(topic);
  return (
    <span className={`${styles.topicBadgeFrame} ${className}`.trim()} style={getNeoBadgeStampStyle(cell)}>
      <NeoWarRoomAssetImage
        asset={asset}
        alt=""
        sizes="86px"
        className={styles.topicBadgeSheet}
        imageClassName={styles.topicBadgeImage}
        style={{ background: "transparent" }}
      />
    </span>
  );
}

const methodImagePositions: Record<NeoWarRoomConsultMode, string> = {
  saju: "center 52%",
  ziwei: "center 50%",
  vedic: "center 50%",
  astrology: "center 46%",
};

const intensityOptions: Array<{
  id: IntensityId;
  label: string;
  body: string;
  tone: "mild" | "standard" | "roar";
}> = [
  { id: "soft", label: "순한맛", body: "정곡은 찌르되 숨 고를 틈은 남긴다.", tone: "mild" },
  { id: "standard", label: "기본맛", body: "회피한 부분까지 정확히 끌어올린다.", tone: "standard" },
  { id: "roar", label: "매운맛", body: "핑계의 방패를 내려놓게 만든다.", tone: "roar" },
];

type NeoCommandChoice =
  | { kind: "method"; value: NeoWarRoomConsultMode }
  | { kind: "topic"; value: (typeof topicOptions)[number] }
  | { kind: "intensity"; value: IntensityId };

const operationMapStages = [
  "네오가 운명의 작전 지도를 펼치는 중...",
  "사자 휘장이 네 운명의 전선을 감지하는 중...",
  "반복되는 선택을 추적하는 중...",
  "듣기 좋은 말과 필요한 말을 분리하는 중...",
  "네가 피하고 있던 핵심을 찾는 중...",
  "작전 브리핑을 작성하는 중...",
] as const;

const realityCheckOptions = [
  "맞다. 요즘 계속 회피하고 있다.",
  "어느 정도 맞지만 전부는 아니다.",
  "나는 오히려 너무 성급하게 움직이는 편이다.",
  "감정적으로 흔들리는 게 가장 크다.",
  "현실 문제보다 관계 문제가 더 크다.",
  "지금은 돈/직업/가족 문제가 더 중요하다.",
  "네오의 말에 반박하고 싶은 부분이 있다.",
] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function toText(value: unknown) {
  return toDisplayText(value);
}

function getBriefingFrontline(briefing?: NeoBriefing | null) {
  return briefing?.frontlineSummary || briefing?.coreDiagnosis || "";
}

function getBriefingRepeatedChoice(briefing?: NeoBriefing | null) {
  return briefing?.repeatedChoice || briefing?.repeatedPattern || {};
}

function getBriefingMisalignedFlow(briefing?: NeoBriefing | null) {
  return briefing?.misalignedFlow || briefing?.currentProblem || {};
}

function verdictChipClass(status: string, styles: Record<string, string>) {
  if (/잘하고/.test(status)) return styles.verdictChipGood;
  if (/조정/.test(status)) return styles.verdictChipAdjust;
  return styles.verdictChipPartial;
}

function normalizeGatePayload(result: unknown) {
  const record = asRecord(result);
  const data = asRecord(record.data);
  return Object.keys(data).length ? data : record;
}

function extractPaymentContext(result: unknown, fallbackRequestId: string) {
  const payload = normalizeGatePayload(result);
  const consume = asRecord(payload.consume);
  const accessGrant = asRecord(payload.accessGrant);
  const payment = asRecord(payload.payment);
  const accessType = toText(payload.accessType || consume.accessType || accessGrant.accessType || payment.accessType);
  const accessMethod = toText(
    payload.accessMethod
      || payload.paymentMode
      || consume.accessMethod
      || consume.paymentMethod
      || accessGrant.accessMethod
      || accessGrant.paymentMethod
      || payment.accessMethod
      || payment.paymentMode,
  );
  const transactionId = toText(payload.transactionId || consume.transactionId || accessGrant.transactionId || payment.transactionId);
  const ledgerId = toText(payload.ledgerId || consume.ledgerId || accessGrant.ledgerId || payment.ledgerId);
  const executionId = toText(payload.executionId || consume.executionId || accessGrant.executionId);
  const paymentId = toText(
    payload.paymentId
      || payload.transactionId
      || payload.purchaseId
      || consume.transactionId
      || consume.purchaseId
      || accessGrant.transactionId
      || accessGrant.purchaseId
      || payment.paymentId
      || payment.impUid
      || payment.merchantUid
      || fallbackRequestId,
  );
  return {
    paymentId,
    payment: { ...payment, paymentId, requestId: fallbackRequestId },
    accessGrant,
    consume,
    accessType,
    accessMethod,
    paymentMode: accessMethod,
    transactionId,
    ledgerId,
    executionId,
    featureKey: toText(payload.featureKey || consume.featureKey || accessGrant.featureKey || payment.featureKey || FEATURE_KEY),
    billingGate: payload,
    requestId: fallbackRequestId,
  };
}

/** ensure-access 응답 중 결제 없이 바로 시작할 수 있는 경우(완료·생성 중·관리자·재사용 가능한 권한). */
type NeoEnsureAccessGrant = { ok: true; accessToken: string; accessType?: string };

async function postJson<T>(path: string, body: Record<string, unknown>, idempotencyKey: string) {
  const response = await authFetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ ...body, idempotencyKey }),
  });
  const data = await response.json().catch(() => ({}));
  return { response, data: data as T };
}

function useNeoTypewriter(text: string, enabled: boolean) {
  const [displayed, setDisplayed] = useState(text);
  const [isTyping, setIsTyping] = useState(false);
  const timerRef = useRef<number | null>(null);
  const targetRef = useRef(text);
  targetRef.current = text;

  useEffect(() => {
    if (!enabled || !text) {
      setDisplayed(text);
      setIsTyping(false);
      return undefined;
    }
    const speed = Math.max(
      8,
      Math.min(COMMAND_DIALOGUE_BASE_SPEED_MS, Math.floor(COMMAND_DIALOGUE_MAX_DURATION_MS / Math.max(text.length, 1))),
    );
    let index = 0;
    setDisplayed("");
    setIsTyping(true);
    const timer = window.setInterval(() => {
      index += 1;
      setDisplayed(text.slice(0, index));
      if (index >= text.length) {
        window.clearInterval(timer);
        if (timerRef.current === timer) timerRef.current = null;
        setIsTyping(false);
      }
    }, speed);
    timerRef.current = timer;
    return () => {
      window.clearInterval(timer);
      if (timerRef.current === timer) timerRef.current = null;
      setIsTyping(false);
    };
  }, [enabled, text]);

  const complete = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setDisplayed(targetRef.current);
    setIsTyping(false);
  }, []);

  return { displayed, isTyping, complete };
}

export default function NeoOperationRoomPage({ paymentSurface = "web", TossPrice, TossProfile, draftOwner = "", initialQuestion = "", onQuestionChange }: { initialQuestion?: string; onQuestionChange?: (question: string) => void; paymentSurface?: "web" | "toss"; TossPrice?: TossTeaPriceComponent; TossProfile?: ComponentType<{onSelect:(seed:AiPrefillSeed)=>void;calendarMode?:"lunar";label?:string}>; draftOwner?: string } = {}) {
  const ProfilePicker = paymentSurface === "toss" ? TossProfile : SavedBirthProfilePicker;
  const [tossPrice, setTossPrice] = useState<TossTeaPriceSelection | null>(null);
  const [priceEpoch, setPriceEpoch] = useState(0);
  useEffect(() => () => { if (paymentSurface === "toss") rememberTossTeaPrice(null); }, [paymentSurface]);
  const historySelection = useRef<{ profileId: string; birth: NeoWarRoomBirthInput } | null>(null);
  const [birthState, setBirthState] = useState(buildDefaultNeoWarRoomBirthState);
  const [partnerState, setPartnerState] = useState(buildDefaultNeoWarRoomPartnerState);
  const [method, setMethod] = useState<NeoWarRoomConsultMode | "">("");
  const [topic, setTopic] = useState<(typeof topicOptions)[number] | "">("");
  // 기본맛을 미리 골라 둔다 — 강도는 바꾸고 싶을 때만 누르는 선택이고, 단계를 하나 더 만들지 않는다.
  const [intensity, setIntensity] = useState<IntensityId | "">("standard");
  const [lastCommandChoice, setLastCommandChoice] = useState<NeoCommandChoice | null>(null);
  const guideSeed = useRef("");
  const [question, setQuestion] = useState(initialQuestion);
  const [operationReady, setOperationReady] = useState(false);
  const [flowPhase, setFlowPhase] = useState<FlowPhase>("idle");
  const [validationErrors, setValidationErrors] = useState<NeoWarRoomValidationError[]>([]);
  const [pendingAccess, setPendingAccess] = useState<PendingAccess | null>(null);
  const [briefing, setBriefing] = useState<NeoBriefing | null>(null);
  const [compatSummary, setCompatSummary] = useState<NeoCompatSummary | null>(null);
  const [sessionId, setSessionId] = useState("");
  useEffect(() => { onQuestionChange?.(question); }, [question, onQuestionChange]);
  const [selectedRealityChecks, setSelectedRealityChecks] = useState<string[]>([]);
  const [realityFreeform, setRealityFreeform] = useState("");
  const [refinedOrder, setRefinedOrder] = useState<NeoRefinedOrder | null>(null);
  const [refinePhase, setRefinePhase] = useState<"idle" | "generating" | "completed" | "failed">("idle");
  const [recoveryEpoch, setRecoveryEpoch] = useState(0);
  const accessEpoch = useRef(0);
  const captureAccount = usePaidDeliveryScope(() => {
    accessEpoch.current += 1;
    setBriefing(null); setSessionId(""); setRefinedOrder(null); setFlowPhase("idle");
    setRecoveryEpoch(value => value + 1);
  }, { survivesAuthRestore: true });
  const captureOwner = useCallback(() => { const account = captureAccount(), epoch = accessEpoch.current; return () => account() && epoch === accessEpoch.current; }, [captureAccount]);
  useEffect(() => {
    const isCurrent = captureOwner();
    const recover = async () => {
      if (document.visibilityState === "hidden" || !navigator.onLine) return;
      const response = await authFetch("/api/neo-operation-room/result").catch(() => null);
      const data = await response?.json().catch(() => null);
      if (isCurrent() && response?.status === 202 && data?.sessionId) window.location.replace(`/neo-operation-room/result?attemptId=${encodeURIComponent(data.sessionId)}`);
    };
    void recover();
    window.addEventListener("online", recover);
    window.addEventListener("pageshow", recover);
    window.addEventListener("focus", recover);
    document.addEventListener("visibilitychange", recover);
    return () => {
      window.removeEventListener("online", recover);
      window.removeEventListener("pageshow", recover);
      window.removeEventListener("focus", recover);
      document.removeEventListener("visibilitychange", recover);
    };
  }, [captureOwner, recoveryEpoch]);

  const [refineError, setRefineError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [operationStageIndex, setOperationStageIndex] = useState(0);
  const [dialogueSeed, setDialogueSeed] = useState(0);
  const [briefingRevealStep, setBriefingRevealStep] = useState(BRIEFING_REVEAL_STEP_COUNT);
  const [introStep, setIntroStep] = useState(0);
  const [prologueStep, setPrologueStep] = useState(0);
  const [methodIntroStep, setMethodIntroStep] = useState(0);
  const [hasEnteredWarRoom, setHasEnteredWarRoom] = useState(false);
  const [hasCompletedPrologue, setHasCompletedPrologue] = useState(false);
  const [hasSeenPrologue, setHasSeenPrologue] = useState(false);
  const [entryRevision, setEntryRevision] = useState("");
  const [displayedCommandDialogue, setDisplayedCommandDialogue] = useState("");
  const [isCommandTyping, setIsCommandTyping] = useState(false);
  const [localPreviewMode, setLocalPreviewMode] = useState<NeoPreviewMode>("");
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState(false);
  const [bgmStatus, setBgmStatus] = useState<"idle" | "playing" | "blocked" | "off">("idle");
  const [isBgmPreferenceReady, setIsBgmPreferenceReady] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [isSpriteMobile, setIsSpriteMobile] = useState(false);
  const [dialogueLocale, setDialogueLocale] = useState<LoadingLocale>(() => getCurrentLoadingLocale());
  const heroHeaderText = getNeoHeroHeaderText(dialogueLocale);
  const welcome = getNeoWelcome(dialogueLocale);
  const bookCopy = getNeoBookCopy(dialogueLocale);
  const methodSectionText = getMethodSectionText(dialogueLocale);
  const formCopy = getNeoFormCopy(dialogueLocale);
  const paidGateCopy = getNeoPaidGateCopy(dialogueLocale);
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef("");
  // 저장된 요청키를 되돌려 지울 때 쓰는 지문. 상태(pendingAccess)는 비동기 핸들러 클로저에서
  // 낡은 값을 보므로 ref 로 둔다.
  const idempotencyFingerprintRef = useRef("");
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const localPreviewEnabled = process.env.NODE_ENV !== "production";

  const localizedMethodRegistry = useMemo(() => getLocalizedNeoWarRoomMethodRegistry(dialogueLocale), [dialogueLocale]);
  const selectedMethod = useMemo(
    () => localizedMethodRegistry.find((item) => item.mode === method) ?? null,
    [localizedMethodRegistry, method],
  );
  const localizedIntensityOptions = useMemo(
    () => intensityOptions.map((item) => ({ ...item, ...getNeoIntensityText(item.id, dialogueLocale) })),
    [dialogueLocale],
  );
  const selectedIntensity = localizedIntensityOptions.find((item) => item.id === intensity) ?? null;
  const trimmedQuestion = question.trim();
  const questionReady = trimmedQuestion.length >= NEO_WAR_ROOM_MIN_QUESTION_LENGTH;
  const questionShortfall = Math.max(0, NEO_WAR_ROOM_MIN_QUESTION_LENGTH - trimmedQuestion.length);
  const validationInput: NeoWarRoomValidationInput = {
    profileMode: birthState.profileMode,
    birth: birthState.birth,
    method,
    topic,
    intensity,
    question,
    partner: partnerState,
  };
  const refining = refinePhase === "generating";
  const busy = flowPhase === "checking" || flowPhase === "payment" || flowPhase === "generating" || refining;
  const previewBriefing = localPreviewMode === "briefing" || localPreviewMode === "reality" || localPreviewMode === "refined"
    ? localPreviewBriefing
    : null;
  const previewRefinedOrder = localPreviewMode === "refined" ? localPreviewRefinedOrder : null;
  const displayBriefing = briefing || previewBriefing;
  const displayRefinedOrder = refinedOrder || previewRefinedOrder;
  const displayBriefingFrontline = getBriefingFrontline(displayBriefing);
  const displayBriefingRepeatedChoice = getBriefingRepeatedChoice(displayBriefing);
  const displayBriefingMisalignedFlow = getBriefingMisalignedFlow(displayBriefing);
  const displayBriefingMutualRead = displayBriefing?.mutualRead || null;
  const displayBriefingPalaceCross = displayBriefing?.palaceCross || [];
  const displayBriefingConflict = displayBriefing?.conflictPattern || null;
  const displayBriefingRelationStrategy = displayBriefing?.relationStrategy || null;
  const showBriefingPanel = Boolean(displayBriefing);
  const briefingFullyRevealed = briefingRevealStep >= BRIEFING_REVEAL_STEP_COUNT;
  const showRealityPanel = Boolean(briefing || localPreviewMode === "reality" || localPreviewMode === "refined") && briefingFullyRevealed;
  const showRefinedPanel = Boolean(displayRefinedOrder);
  const previewOperationMap = localPreviewMode === "loading";
  const showOperationMap = busy || flowPhase === "completed" || previewOperationMap;
  const showOperationMapActor = busy || previewOperationMap;
  const operationStageText = refining ? formCopy["operationMap.refiningStage"]
    : flowPhase === "checking" ? formCopy["operationMap.checkingStage"]
    : flowPhase === "payment" ? formCopy["operationMap.paymentStage"]
    : flowPhase === "completed" ? formCopy["operationMap.completeLabel"]
    : formCopy["operationMap.fallbackStatus"];
  const hasRecoveryOrder = paymentSurface === "toss" && typeof window !== "undefined" && Boolean(new URLSearchParams(window.location.search).get("orderId"));
  const priceReady = Boolean(draftOwner && tossPrice && tossPrice.owner === draftOwner && tossPrice.featureKey === FEATURE_KEY && tossPrice.sku && tossPrice.displayAmount);
  const canStart = !busy && (paymentSurface !== "toss" || hasRecoveryOrder || priceReady);
  const birthFieldsDisabled = birthState.profileMode === "saved";
  const compatActive = isNeoWarRoomCompatActive({ method, topic, partner: partnerState });
  // 상대 칸은 궁합을 지원하는 술수 + 연애·재회 주제일 때만 연다. 조건이 깨지면 칸이 사라지고,
  // isNeoWarRoomCompatActive 가 페이로드·요청지문에서도 함께 빼므로 상태를 되돌릴 필요가 없다.
  const compatAvailable = isNeoWarRoomCompatSupported(method) && topic === NEO_COMPAT_TOPIC;
  const compatStatusLabel = getNeoCompatStatusLabel(partnerState.relationshipStatus, dialogueLocale);
  const actorState: NeoWarRoomEmotionState = busy || previewOperationMap
    ? "analyzing"
    : operationReady
    ? "completed"
    : flowPhase === "invalid" || flowPhase === "failed"
      ? "reality_check"
    : intensity === "roar"
      ? "blunt"
      : trimmedQuestion
        ? "curious"
        : "welcome";
  const hasBirthCoordinates =
    Boolean(birthState.birth.birthDate)
    && Boolean(birthState.birth.gender)
    && (birthState.birth.birthTimeUnknown || Boolean(birthState.birth.birthTime))
    // 2026-12-17 자미 방식은 자미 단독 상담이라 생시가 있어야 시작한다.
    && !(method === "ziwei" && birthState.birth.birthTimeUnknown);
  const showLaunchConfirm = Boolean(method && topic && hasBirthCoordinates && intensity && questionReady);
  // 발사 확인 배지의 가격 표시. 예전에는 /api/billing/unlock-status 를 쳐서 priceKRW 하나만 뽑아 썼는데,
  // 같은 금액을 빌드타임 레지스트리(worker/lib/paid-feature-registry.js)에서 네트워크 0으로 얻을 수 있다.
  // 표시 가격은 정본 레지스트리에서, 결제 금액과 권한은 공용 결제 게이트에서 확인한다.
  const registryConsultPrice = useServerPrice({ featureKey: FEATURE_KEY });
  // FLOW_V2(STEP 5b): 웹 결제가 필요할 때 기존 게이트 자리에서 한 장 결제 시트를 연다(토스는 그대로).
  const { openPaymentSheet, paymentSheet } = usePaymentSheetGate();
  const displayConsultPriceLabel = paymentSurface === "toss" ? "" : registryConsultPrice.label;
  const tossCopy = tossConsultationCopy(dialogueLocale);
  const lastChoiceDialogue = useMemo(() => {
    if (lastCommandChoice?.kind === "method" && method === lastCommandChoice.value) return getNeoMethodDialogue(method, dialogueSeed, dialogueLocale);
    if (lastCommandChoice?.kind === "topic" && topic === lastCommandChoice.value) return getNeoTopicDialogue(topic, dialogueSeed, dialogueLocale);
    if (lastCommandChoice?.kind === "intensity" && intensity === lastCommandChoice.value) return getNeoIntensityDialogue(intensity, dialogueSeed, dialogueLocale);
    return null;
  }, [dialogueLocale, dialogueSeed, intensity, lastCommandChoice, method, topic]);
  const selectedMethodDialogue = useMemo(
    () => (method ? getNeoMethodDialogue(method, dialogueSeed, dialogueLocale) : null),
    [dialogueLocale, dialogueSeed, method],
  );
  const activeCommandDialogue = useMemo(() => {
    if (validationErrors.length) return localizeNeoDialogue(neoOperationDialogues.error.missingInput[0], dialogueLocale);
    if (errorMessage) return localizeNeoDialogue(neoOperationDialogues.error.generatingFailed[0], dialogueLocale);
    if (busy || previewOperationMap) return getNeoLoadingDialogue(method, operationStageIndex, dialogueLocale);
    if (displayRefinedOrder) return localizeNeoDialogue(neoOperationDialogues.refinedResult[0], dialogueLocale);
    if (displayBriefing) return localizeNeoDialogue(neoOperationDialogues.initialResult[0], dialogueLocale);
    if (selectedMethodDialogue && (!topic || !hasBirthCoordinates || !intensity)) return selectedMethodDialogue;
    if (lastChoiceDialogue) return lastChoiceDialogue;
    if (!method) return localizeNeoDialogue(methodIntroDialogues[methodIntroStep % methodIntroDialogues.length], dialogueLocale);
    if (!topic) return getNeoTopicDialogue("", 0, dialogueLocale);
    if (!hasBirthCoordinates) return pickNeoDialogue(neoOperationDialogues.birthCheck, dialogueSeed, dialogueLocale);
    if (!intensity) return getNeoIntensityDialogue("", 0, dialogueLocale);
    if (!trimmedQuestion) return pickNeoDialogue(neoOperationDialogues.questionInput, dialogueSeed, dialogueLocale);
    return pickNeoDialogue(neoOperationDialogues.badge, dialogueSeed, dialogueLocale);
  }, [
    dialogueLocale,
    dialogueSeed,
    validationErrors.length,
    errorMessage,
    busy,
    previewOperationMap,
    method,
    methodIntroStep,
    operationStageIndex,
    displayRefinedOrder,
    displayBriefing,
    selectedMethodDialogue,
    lastChoiceDialogue,
    topic,
    hasBirthCoordinates,
    intensity,
    trimmedQuestion,
  ]);
  const hasActiveWarRoomEntry = hasEnteredWarRoom && entryRevision === NEO_OPERATION_ROOM_ENTRY_REVISION;
  // PG 복귀 문서에는 인트로 진입 상태가 없지만, 전달받은 결과는 바로 열어야 한다.
  const showCommandDeck = (hasActiveWarRoomEntry && hasCompletedPrologue) || showBriefingPanel || showRefinedPanel;
  const isPrologueActive = hasActiveWarRoomEntry && !hasCompletedPrologue;
  const isLastPrologueStep = prologueStep >= neoPrologueDialogues.length - 1;
  const activePrologueLine = isPrologueActive
    ? localizeNeoPrologueLine(neoPrologueDialogues[prologueStep] || neoPrologueDialogues[0], dialogueLocale)
    : null;
  const activeHeroDialogue = activePrologueLine?.text || localizeNeoLandingLine(neoLandingDialogues[introStep % neoLandingDialogues.length], introStep % neoLandingDialogues.length, dialogueLocale);
  const heroTypewriter = useNeoTypewriter(activeHeroDialogue, isPrologueActive && !prefersReducedMotion && isPageVisible);
  const activeHeroSpeakerLabel = activePrologueLine?.speakerLabel || NEO_SPEAKER_NAME[dialogueLocale] || NEO_SPEAKER_NAME.en!;
  const activeHeroSpeakerCode =
    activePrologueLine?.speaker === "customer"
      ? "CLIENT"
      : activePrologueLine?.speaker === "narration"
        ? "STORY"
        : activePrologueLine?.speaker === "system"
          ? "SYSTEM"
          : activePrologueLine?.speaker === "lion"
            ? "LION"
            : "NEO";
  const activeHeroCharacter = activePrologueLine?.character || "humanNeo";
  const activeHeroIsMorphing = activeHeroCharacter === "morph";
  const activeHeroCharacterAsset = activePrologueLine ? getNeoPrologueCharacterAsset(activeHeroCharacter) : NEO_INTRO_PORTRAIT;
  const activeHeroUsesSheetCrop = false;
  const activeHeroImageSizes =
    activeHeroCharacter === "lion" || activeHeroCharacter === "lionGlitch"
      ? "(max-width: 768px) 54vw, 24vw"
      : activeHeroCharacter === "strategyMain"
        ? "(max-width: 768px) 72vw, 36vw"
      : "(max-width: 768px) 76vw, 38vw";
  const activeHeroImagePriority = !activeHeroIsMorphing;
  const activeHeroCharacterStyle = {
    "--neo-vn-object-position": activeHeroCharacter === "lion" || activeHeroCharacter === "lionGlitch" || activeHeroCharacter === "strategyMain" || activeHeroUsesSheetCrop ? "center center" : "center bottom",
    ...(activeHeroUsesSheetCrop
      ? getNeoSheetCropStyle(
          activePrologueLine?.sheetFrame || 2,
          NEO_PRE_TRANSFORM_SHEET_COLUMNS,
          NEO_PRE_TRANSFORM_SHEET_ROWS,
          NEO_PRE_TRANSFORM_SHEET_CELL_PX,
          NEO_PRE_TRANSFORM_FRAME_INSET_PX,
        )
      : {}),
  } as unknown as CSSProperties;
  const activeHeroFallbackSrc = activeHeroCharacter === "shadow"
    ? undefined
    : activeHeroCharacter === "lion" || activeHeroCharacter === "lionGlitch" || activeHeroCharacter === "strategyMain" || activeHeroIsMorphing
      ? NEO_INTRO_PORTRAIT.src
      : activeHeroUsesSheetCrop
        ? NEO_PROLOGUE_PRE_TRANSFORM_MAIN.src
      : neoWarRoomAssets.hero.fullbody.src;
  const activeHeroEffect = activePrologueLine?.effect || "none";
  const heroScenePhase = isPrologueActive ? "prologue" : "landing";
  const warRoomScene = showCommandDeck ? "command" : heroScenePhase;
  const heroActionLabel = welcome.start;
  const heroDialogueHint = isPrologueActive && isLastPrologueStep
      ? neoWidgetText("readyToEnter", dialogueLocale)
      : neoWidgetText("next", dialogueLocale);
  const showHeroActionButton = true;
  const showTopicSelect = true;
  const showBirthInfo = Boolean(method && topic);
  const showIntensitySelect = Boolean(method && topic && hasBirthCoordinates);
  const showQuestionInput = true;
  const activeActorState: NeoWarRoomEmotionState = busy || previewOperationMap || displayBriefing || displayRefinedOrder || validationErrors.length || errorMessage
    ? activeCommandDialogue.emotionState || actorState
    : !method
      ? "curious"
    : !topic
        ? activeCommandDialogue.emotionState
        : !hasBirthCoordinates
          ? "curious"
          : !intensity
            ? "blunt"
            : !trimmedQuestion
              ? "curious"
              : "encouragement";
  const commandDialogueForDisplay = displayedCommandDialogue || (isCommandTyping ? "" : activeCommandDialogue.text);
  const methodIntroActive = showCommandDeck && !method && !busy && !previewOperationMap && !displayBriefing && !displayRefinedOrder && !validationErrors.length && !errorMessage;
  const commandSpriteConfig: NeoCommandSpriteConfig = useMemo(() => {
    if (busy || previewOperationMap) {
      if (isSpriteMobile) return neoCommandSpriteMap.asking_question;
      const loadingAsset = neoWarRoomAssets.sprites.withBackground[operationStageIndex % neoWarRoomAssets.sprites.withBackground.length] || neoCommandSpriteMap.analyzing.asset;
      return {
        ...neoCommandSpriteMap.analyzing,
        asset: loadingAsset,
        sheetFrame: (operationStageIndex % 7) + 1,
      };
    }
    if (displayRefinedOrder) return isSpriteMobile ? neoCommandSpriteMap.asking_question : neoCommandSpriteMap.result_complete;
    if (displayBriefing) return isSpriteMobile ? neoCommandSpriteMap.intensity_normal : neoCommandSpriteMap.reality_check;
    if (!method) return neoCommandSpriteMap.method_select;
    if (!topic) return neoCommandSpriteMap.topic_select;
    if (!hasBirthCoordinates) return neoCommandSpriteMap.birth_info;
    if (!intensity) return neoCommandSpriteMap.intensity_normal;
    if (!trimmedQuestion) {
      if (intensity === "soft") return neoCommandSpriteMap.intensity_soft;
      if (intensity === "roar") return neoCommandSpriteMap.intensity_roar;
      return neoCommandSpriteMap.intensity_normal;
    }
    return neoCommandSpriteMap.asking_question;
  }, [
    displayBriefing,
    busy,
    isSpriteMobile,
    operationStageIndex,
    displayRefinedOrder,
    previewOperationMap,
    method,
    topic,
    hasBirthCoordinates,
    intensity,
    trimmedQuestion,
  ]);
  const commandActorAsset = commandSpriteConfig.asset;
  const commandActorVariant = commandSpriteConfig.variant;
  const commandActorSheetFrame = commandSpriteConfig.variant === "with-background"
    ? commandSpriteConfig.sheetFrame ?? activeCommandDialogue.spriteFrame ?? 1
    : undefined;
  const commandActorTalkFrames =
    !showOperationMapActor && !displayBriefing && !displayRefinedOrder
      ? NEO_TRANSPARENT_TALK_FRAME_ASSETS
      : undefined;
  const commandActorIsTalking = Boolean(commandActorTalkFrames?.length);
  const neoBadgeStampAsset = isSpriteMobile ? neoWarRoomAssets.badges.resultStampMobile : neoWarRoomAssets.badges.resultStamp;
  const commandFlowSteps = [
    { id: "concern", label: formCopy["commandFlow.stepQuestion"], targetId: "neo-question-title", done: questionReady && Boolean(topic), active: !questionReady || !topic },
    { id: "method", label: formCopy["commandFlow.stepMethod"], targetId: "neo-method-title", done: Boolean(method), active: questionReady && Boolean(topic) && !method },
    { id: "birth", label: formCopy["commandFlow.stepBirth"], targetId: "neo-profile-title", done: hasBirthCoordinates, active: Boolean(method && topic) && !hasBirthCoordinates },
    { id: "intensity", label: formCopy["commandFlow.stepIntensity"], targetId: "neo-intensity-title", done: Boolean(method && topic && hasBirthCoordinates && intensity), active: Boolean(method && topic && hasBirthCoordinates) && !intensity },
    { id: "launch", label: formCopy["commandFlow.stepLaunch"], targetId: "neo-operation-launch", done: operationReady, active: operationReady },
  ];
  const commandStepHint = !questionReady ? getNeoCommandStepQuestionHint(questionShortfall, dialogueLocale)
    : !topic ? formCopy["commandFlow.hintChooseTopic"] : !method ? formCopy["commandFlow.hintChooseMethod"]
    : !hasBirthCoordinates ? formCopy["commandFlow.hintBirth"] : !intensity ? formCopy["commandFlow.hintIntensity"] : formCopy["commandFlow.hintLaunchReady"];
  const bgmStatusLabel =
    bgmStatus === "playing"
      ? "ON"
      : bgmStatus === "blocked"
        ? "CLICK"
        : bgmStatus === "off"
          ? "OFF"
          : "READY";

  const backgroundStyle = {
    // 배경은 CSS 변수로 나가 NeoWarRoomAssetImage 를 우회하므로 리사이즈를 여기서 직접 건다.
    "--neo-bg-desktop": 'url("/neo-operation-room/strategy-room-v1.webp")',
    "--neo-bg-mobile": 'url("/neo-operation-room/strategy-room-v1-960.webp")',
    "--neo-prologue-bg": 'url("/neo-operation-room/strategy-room-v1.webp")',
  } as CSSProperties;
  const playNeoBgm = useCallback(async (forceEnabled = false) => {
    const audio = bgmAudioRef.current;
    if (!audio || (!forceEnabled && !bgmEnabled) || !isBgmPreferenceReady) return;
    try {
      audio.volume = NEO_WAR_ROOM_BGM_TRACK.volume;
      if (audio.src !== NEO_WAR_ROOM_BGM_TRACK.url) {
        audio.src = NEO_WAR_ROOM_BGM_TRACK.url;
        audio.load();
      }
      await audio.play();
      setBgmStatus("playing");
    } catch {
      setBgmStatus("blocked");
    }
  }, [bgmEnabled, isBgmPreferenceReady]);

  useEffect(() => {
    const audio = bgmAudioRef.current;
    const releaseSound = audio && registerSoundtrack(audio, () => setBgmEnabled(false));
    const shouldOpenPrologue = new URLSearchParams(window.location.search).get("neoPrologue") === "replay";
    try {
      const savedPrologueSeen = window.localStorage.getItem(NEO_STRATEGY_PROLOGUE_SEEN_KEY) === "true";
      setHasSeenPrologue(savedPrologueSeen);
    } catch {
      setHasSeenPrologue(false);
    }
    setDialogueSeed(Math.floor(Math.random() * 9973));
    setEntryRevision(shouldOpenPrologue ? NEO_OPERATION_ROOM_ENTRY_REVISION : "");
    const seed = paymentSurface === "toss" || shouldOpenPrologue ? "" : guideSeed.current || readGuideQuestion();
    guideSeed.current = seed;
    const direct = isStoryStart("neo");
    if (seed) setQuestion(seed);
    if (seed || direct) setEntryRevision(NEO_OPERATION_ROOM_ENTRY_REVISION);
    setHasEnteredWarRoom(Boolean(seed) || direct || shouldOpenPrologue);
    setHasCompletedPrologue(Boolean(seed) || direct);
    setPrologueStep(0);
    if (!direct) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    if (audio) audio.volume = NEO_WAR_ROOM_BGM_TRACK.volume;
    try {
      const savedPreference = window.localStorage.getItem(NEO_WAR_ROOM_BGM_STORAGE_KEY);
      if (savedPreference === "on" && !hasPlayingSoundtrack()) setBgmEnabled(true);
    } catch {
      void 0;
    }
    setIsBgmPreferenceReady(true);
    return () => {
      releaseSound?.();
      if (audio) audio.pause();
    };
  }, [paymentSurface]);

  useEffect(() => {
    const sync = () => setDialogueLocale(getCurrentLoadingLocale());
    sync();
    window.addEventListener("cd:locale-ready", sync);
    return () => {
      window.removeEventListener("cd:locale-ready", sync);
    };
  }, []);

  useEffect(() => {
    if (!localPreviewEnabled) {
      setLocalPreviewMode("");
      return;
    }
    const rawMode = new URLSearchParams(window.location.search).get("neoPreview") || "";
    const nextMode = NEO_PREVIEW_MODES.has(rawMode as NeoPreviewMode) ? rawMode as NeoPreviewMode : "";
    setLocalPreviewMode(nextMode);
    if (nextMode) {
      setEntryRevision(NEO_OPERATION_ROOM_ENTRY_REVISION);
      setHasEnteredWarRoom(true);
      setHasCompletedPrologue(true);
      if (!method) setMethod("saju");
      if (!topic) setTopic("지금 선택");
      if (!intensity) setIntensity("standard");
    }
  }, [intensity, localPreviewEnabled, method, topic]);

  useEffect(() => {
    const audio = bgmAudioRef.current;
    if (!audio || !isBgmPreferenceReady) return;
    if (!bgmEnabled) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      setBgmStatus("off");
      return;
    }
    void playNeoBgm();
  }, [bgmEnabled, isBgmPreferenceReady, playNeoBgm]);

  useEffect(() => {
    if (!bgmEnabled || bgmStatus !== "blocked" || !isBgmPreferenceReady) return undefined;
    const resumeBgm = () => {
      void playNeoBgm(true);
    };
    window.addEventListener("pointerdown", resumeBgm, { once: true });
    window.addEventListener("keydown", resumeBgm, { once: true });
    return () => {
      window.removeEventListener("pointerdown", resumeBgm);
      window.removeEventListener("keydown", resumeBgm);
    };
  }, [bgmEnabled, bgmStatus, isBgmPreferenceReady, playNeoBgm]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setIsPageVisible(!document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  // 저장된 프로필 시드는 스토리지 접근이라 렌더가 아닌 마운트 후(클라이언트 전용)에 주입한다.
  useEffect(() => {
    if (paymentSurface === "toss") return;
    const seeded = buildInitialNeoWarRoomBirthState();
    if (seeded.hasSavedProfile) setBirthState(seeded);
  }, [paymentSurface]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mobileQuery = window.matchMedia("(max-width: 768px)");
    const updateSpriteViewport = () => setIsSpriteMobile(mobileQuery.matches);
    updateSpriteViewport();
    mobileQuery.addEventListener("change", updateSpriteViewport);
    return () => mobileQuery.removeEventListener("change", updateSpriteViewport);
  }, []);

  useEffect(() => {
    const text = activeCommandDialogue.text;
    if (!showCommandDeck) {
      setDisplayedCommandDialogue("");
      setIsCommandTyping(false);
      return undefined;
    }
    if (!text || prefersReducedMotion || !isPageVisible) {
      setDisplayedCommandDialogue(text);
      setIsCommandTyping(false);
      return undefined;
    }

    const speed = Math.max(
      8,
      Math.min(COMMAND_DIALOGUE_BASE_SPEED_MS, Math.floor(COMMAND_DIALOGUE_MAX_DURATION_MS / Math.max(text.length, 1))),
    );
    let index = 0;
    setDisplayedCommandDialogue("");
    setIsCommandTyping(true);

    const timer = window.setInterval(() => {
      index += 1;
      setDisplayedCommandDialogue(text.slice(0, index));
      if (index >= text.length) {
        window.clearInterval(timer);
        setIsCommandTyping(false);
      }
    }, speed);

    return () => {
      window.clearInterval(timer);
      setIsCommandTyping(false);
    };
  }, [activeCommandDialogue.text, isPageVisible, prefersReducedMotion, showCommandDeck]);

  useEffect(() => {
    if (briefingRevealStep >= BRIEFING_REVEAL_STEP_COUNT) return undefined;
    if (prefersReducedMotion || !isPageVisible) {
      setBriefingRevealStep(BRIEFING_REVEAL_STEP_COUNT);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setBriefingRevealStep((current) => Math.min(current + 1, BRIEFING_REVEAL_STEP_COUNT));
    }, BRIEFING_REVEAL_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [briefingRevealStep, isPageVisible, prefersReducedMotion]);

  useEffect(() => {
    if (!methodIntroActive || prefersReducedMotion || !isPageVisible) return undefined;
    const timer = window.setInterval(() => {
      setMethodIntroStep((current) => (current + 1) % methodIntroDialogues.length);
    }, METHOD_INTRO_AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [isPageVisible, methodIntroActive, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion || hasActiveWarRoomEntry || !isPageVisible) return undefined;
    const timer = window.setInterval(() => {
      setIntroStep((current) => (current + 1) % neoLandingDialogues.length);
    }, NEO_MAIN_DIALOGUE_AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [hasActiveWarRoomEntry, isPageVisible, prefersReducedMotion]);

  useEffect(() => {
    if (!busy) return;
    window.requestAnimationFrame(() => {
      document
        .getElementById("neo-operation-map")
        ?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
    });
  }, [busy, prefersReducedMotion]);

  useEffect(() => {
    if (!isPageVisible) return undefined;
    if (previewOperationMap) {
      const timer = window.setInterval(() => {
        setOperationStageIndex((current) => (current + 1) % operationMapStages.length);
      }, 2200);
      return () => window.clearInterval(timer);
    }
    if (flowPhase === "completed") {
      setOperationStageIndex(operationMapStages.length - 1);
      return undefined;
    }
    if (flowPhase !== "generating") {
      setOperationStageIndex(0);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setOperationStageIndex((current) => current + 1);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [flowPhase, isPageVisible, previewOperationMap]);

  function toggleNeoBgm() {
    if (!bgmEnabled || bgmStatus !== "playing") {
      setBgmEnabled(true);
      try {
        window.localStorage.setItem(NEO_WAR_ROOM_BGM_STORAGE_KEY, "on");
      } catch {
        void 0;
      }
      void playNeoBgm(true);
      return;
    }

    setBgmEnabled(false);
    try {
      window.localStorage.setItem(NEO_WAR_ROOM_BGM_STORAGE_KEY, "off");
    } catch {
      void 0;
    }
    const audio = bgmAudioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setBgmStatus("off");
  }

  function enterWarRoom() {
    setEntryRevision(NEO_OPERATION_ROOM_ENTRY_REVISION);
    setHasEnteredWarRoom(true);
    setHasCompletedPrologue(true);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.getElementById("neo-operation-command-deck")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function markPrologueSeen() {
    setHasSeenPrologue(true);
    try {
      window.localStorage.setItem(NEO_STRATEGY_PROLOGUE_SEEN_KEY, "true");
    } catch {
      void 0;
    }
  }

  function revealCommandDeck() {
    markPrologueSeen();
    enterWarRoom();
  }

  function advanceHeroDialogue() {
    if (isPrologueActive) {
      if (heroTypewriter.isTyping) {
        heroTypewriter.complete();
        return;
      }
      if (isLastPrologueStep) {
        return;
      }
      setPrologueStep((current) => Math.min(current + 1, neoPrologueDialogues.length - 1));
      return;
    }
    setIntroStep((current) => (current + 1) % neoLandingDialogues.length);
  }

  function replayPrologue() {
    setEntryRevision(NEO_OPERATION_ROOM_ENTRY_REVISION);
    setHasEnteredWarRoom(true);
    setHasCompletedPrologue(false);
    setPrologueStep(0);
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }

  function scrollCommandSection(targetId: string) {
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleIntroKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    advanceHeroDialogue();
  }

  function completeWithSession(session: NeoSession) {
    if (paymentSurface === "toss" && (session as NeoSession & { status?: string }).status && (session as NeoSession & { status?: string }).status !== "completed") return;
    // 결과를 받았으면 저장된 요청키를 비운다 — 남겨 두면 같은 입력의 다음 상담이 옛 키로 나가
    // 서버가 replay 로 흡수해 "새 상담인데 옛 결과"가 된다. (실패는 비우지 않는다 — 재시도가 같은
    // 키로 나가야 이미 끝난 차감이 이중 결제가 되지 않는다.)
    if (idempotencyFingerprintRef.current) {
      clearNeoWarRoomIdempotencyKey(idempotencyFingerprintRef.current, paymentSurface === "toss" ? draftOwner : "");
      idempotencyFingerprintRef.current = "";
    }
    if ((session as NeoSession & { status?: string }).status && (session as NeoSession & { status?: string }).status !== "completed") return;
    setSessionId(session.sessionId || session.id || "");
    setBriefing(session.initialBriefing || null);
    setCompatSummary(
      session.compatScores
        ? {
            scores: session.compatScores,
            relationshipStatus: session.relationshipStatus || "",
            partnerBirthTimeUnknown: session.partnerBirthTimeUnknown === true,
          }
        : null,
    );
    setRefinedOrder(session.refinedOrder || null);
    setSelectedRealityChecks(session.realityCheck?.selectedChecks || []);
    setRealityFreeform(session.realityCheck?.freeform || "");
    setRefinePhase(session.refinedOrder ? "completed" : "idle");
    setRefineError("");
    setResultUrl(session.resultUrl || "");
    setFlowPhase("completed");
    setOperationReady(true);
    setStatusMessage(paidGateCopy.briefingArrivedMessage);
    setErrorMessage("");
  }

  function finishBriefing(session: NeoSession) {
    const isCurrent = captureOwner();
    setOperationStageIndex(operationMapStages.length - 1);
    const isFreshBriefing = !session.refinedOrder;
    const reveal = () => {
      if (!isCurrent()) return;
      if (isFreshBriefing && !prefersReducedMotion) setBriefingRevealStep(0);
      completeWithSession(session);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          document.getElementById("neo-briefing-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    };
    if (prefersReducedMotion || !isFreshBriefing) {
      reveal();
      return;
    }
    setStatusMessage(paidGateCopy.sealingBriefingMessage);
    window.setTimeout(reveal, BRIEFING_SEAL_DELAY_MS);
  }

  function clearTossAccess() {
    if (paymentSurface !== "toss") return;
    accessEpoch.current += 1; setBriefing(null); setCompatSummary(null); setSessionId(""); setRefinedOrder(null); setResultUrl(""); setSelectedRealityChecks([]); setRealityFreeform("");
  }

  async function pollPendingBriefing(resultId: string, accessToken = "") {
    const isCurrent = captureOwner();
    const data = await receiveNeoBriefing<NeoSession>(resultId, partial => {
      if (!isCurrent()) return;
      setSessionId(partial.sessionId || partial.id || "");
      setBriefing(partial.initialBriefing || null);
      setResultUrl(partial.resultUrl || "");
    }, isCurrent, accessToken, "briefing", paymentSurface === "toss" ? "toss" : "web");
    if (!isCurrent()) throw new Error("ACCOUNT_CHANGED");
    finishBriefing(data);
  }

  // /refine 도 8챕터를 요청 안에서 동기로 생성한다. 엣지(100s)나 네트워크가 먼저 끊기면 서버는 계속
  // 쓰고 있는데 클라이언트만 실패로 끝나, 사용자는 "재시도를 계속해야 나온다"를 겪는다. 1차 브리핑은
  // pollPendingBriefing 이 이 구멍을 막아 왔고 2차만 단발 fetch 였다 — 같은 예산·같은 종료 조건으로 맞춘다.
  async function pollPendingRefinedOrder(resultId: string) {
    const isCurrent = captureOwner();
    const data = await receiveNeoBriefing<NeoSession>(resultId, () => {}, isCurrent, "", "refinement", paymentSurface === "toss" ? "toss" : "web");
    if (!isCurrent()) throw new Error("ACCOUNT_CHANGED");
    completeWithSession(data); setStatusMessage(paidGateCopy.refinedArrivedMessage);
  }

  /**
   * 결제 후 자동 재개 — 모바일 PortOne 은 상위 프레임을 리다이렉트하므로 handleSubmit 의 await 가
   * 문서와 함께 죽는다. 그러면 /start 가 영영 안 불려 결제한 사용자가 빈 입력 폼으로 돌아온다.
   * grant.payload 는 서버 확정 응답 그대로라 인페이지 gate 와 같은 자리에 consume·accessGrant 가 있다.
   * 🔴 멱등키를 서술자에 실어야 한다 — 복귀 문서에서 새로 뽑으면 서버가 다른 상담으로 보고 두 번 값을 친다.
   * 🔴 생성이 실패하면 false 를 돌려 영수증을 남긴다 — 복귀 문서에는 폼 입력이 없어 사용자가 스스로
   *    재시도할 수단이 '지금 열기' 카드밖에 없다(같은 멱등키로 다시 나가므로 이중 차감이 아니다).
   */
  const buildResume = usePaidResume(paymentSurface === "toss" ? "" : FEATURE_KEY, async (args, grant) => {
    const idempotencyKey = toText(args.idempotencyKey);
    const payload = unpackPaidResumeArg<NeoWarRoomAccessPayload>(args.payload);
    if (!idempotencyKey || !payload) return false;
    const inputFingerprint = toText(args.inputFingerprint);
    idempotencyKeyRef.current = idempotencyKey;
    idempotencyFingerprintRef.current = inputFingerprint;
    setPendingAccess({ endpoint: NEO_WAR_ROOM_ACCESS_ENDPOINT, idempotencyKey, inputFingerprint, payload });
    setErrorMessage("");
    try {
      await startBriefing(idempotencyKey, payload, extractPaymentContext({ data: grant?.payload }, idempotencyKey));
      return true;
    } catch (caught) {
      const code = caught instanceof Error ? caught.message : "SERVER_ERROR";
      if (code === "ACCOUNT_CHANGED") return false;
      setFlowPhase("failed");
      setOperationReady(false);
      setStatusMessage("");
      const denied = paymentSurface === "toss" && neoTossAccessError(caught);
      if (denied) clearTossAccess();
      setErrorMessage(denied ? denied === "LOGIN_REQUIRED" ? tossCopy.login : tossCopy.denied : getNeoErrorCopy(code, dialogueLocale) || getNeoErrorCopy("SERVER_ERROR", dialogueLocale));
      return false;
    }
  });

  async function startBriefing(idempotencyKey: string, payload: NeoWarRoomAccessPayload, access: Record<string, unknown>) {
    const isCurrent = captureOwner();
    setFlowPhase("generating");
    setStatusMessage(paidGateCopy.startingMapMessage);
    // ensure-access가 발급한 네오 액세스 토큰(이용권/월정석 경로에만 존재)을 폴링에도 실어 서버 신원 폴백을 돕는다.
    const pollAccessToken = toText(access.accessToken);
    // /start는 브리핑 생성을 '동기'로 마친 뒤 완료 결과(200)를 바로 돌려준다(아래 initialBriefing 처리).
    // 드물게 연결이 끊겨 postJson이 거부되거나 서버가 202를 주면, 폴백으로 폴링해 완료를 수렴시킨다.
    const started = await postJson<NeoSession | { ok?: false; reason?: string; message?: string }>(
      API_ENDPOINTS.start,
      { ...payload, ...access },
      idempotencyKey,
    ).catch(error => { if (paymentSurface === "toss" && neoTossAccessError(error)) throw error; return null; });
    if (!isCurrent()) throw new Error("ACCOUNT_CHANGED");
    if (!started) {
      setStatusMessage(paidGateCopy.alreadyGeneratingMessage);
      await pollPendingBriefing(idempotencyKey, pollAccessToken);
      return;
    }
    if (!isCurrent()) throw new Error("ACCOUNT_CHANGED");
    const { response, data } = started;
    if (paymentSurface === "toss") { const denied = neoTossAccessError(response) || neoTossAccessError(data); if (denied) throw new Error(denied); }
    if (data.ok && data.initialBriefing && (data as NeoSession & { status?: string }).status === "completed") {
      finishBriefing(data);
      return;
    }
    if (response.status === 202 || (data as { retryable?: boolean }).retryable) {
      const pendingId = toText((data as { sessionId?: string }).sessionId) || idempotencyKey;
      setStatusMessage(paidGateCopy.alreadyGeneratingMessage);
      await pollPendingBriefing(pendingId, pollAccessToken);
      return;
    }
    throw new Error(toText((data as { reason?: string }).reason) || "SERVER_ERROR");
  }

  async function handleRefineSubmit() {
    const isCurrent = captureOwner();
    if (!sessionId || !briefing) {
      setRefinePhase("failed");
      setRefineError(paidGateCopy.refineMissingBriefingError);
      return;
    }
    if (!selectedRealityChecks.length && realityFreeform.trim().length < 4) {
      setRefinePhase("failed");
      setRefineError(paidGateCopy.refineMissingAnswerError);
      return;
    }
    setRefinePhase("generating");
    setRefineError("");
    setStatusMessage(paidGateCopy.refiningMessage);
    try {
      type RefineReply = (NeoSession | { ok?: false; message?: string }) & { reason?: string; retryable?: boolean };
      let response: Response | null = null;
      let data: RefineReply = {} as RefineReply;
      try {
        const sent = await postJson<RefineReply>(
          API_ENDPOINTS.refine,
          {
            sessionId,
            selectedChecks: selectedRealityChecks,
            freeform: realityFreeform.trim(),
          },
          idempotencyKeyRef.current || sessionId,
        );
        response = sent.response;
        data = sent.data;
        if (paymentSurface === "toss") { const denied = neoTossAccessError(response) || neoTossAccessError(data); if (denied) throw new Error(denied); }
      } catch (caught) {
        if (paymentSurface === "toss" && neoTossAccessError(caught)) throw caught;
        // 응답 자체를 못 받았다(네트워크·엣지 컷). 서버는 계속 쓰고 있을 수 있으니 폴링으로 수렴한다.
        response = null;
      }
      if (!isCurrent()) return;
      if (response && (data as NeoSession).ok && (data as NeoSession).refinedOrder) {
        completeWithSession(data as NeoSession);
        setStatusMessage(paidGateCopy.refinedArrivedMessage);
        return;
      }
      if (response?.status === 401) throw new Error("LOGIN_REQUIRED");
      // 202(이미 같은 답변으로 생성 중)와 503(일시 장애)은 결과가 나올 수 있다 → 폴링.
      // 404·422 처럼 확정된 실패만 즉시 끝낸다(폴링해도 달라지지 않는다).
      if (response && response.status !== 202 && !isRetriableResultPollFailure(response.status, data)) {
        throw new Error(toText((data as { reason?: string }).reason) || "SERVER_ERROR");
      }
      await pollPendingRefinedOrder(sessionId);
    } catch (caught) {
      if (!isCurrent()) return;
      const code = caught instanceof Error ? caught.message : "SERVER_ERROR";
      const denied = paymentSurface === "toss" && neoTossAccessError(caught);
      if (denied) clearTossAccess();
      setRefinePhase("failed");
      setStatusMessage("");
      setRefineError(denied ? denied === "LOGIN_REQUIRED" ? tossCopy.login : tossCopy.denied : getNeoErrorCopy(code, dialogueLocale) || paidGateCopy.refineGenericError);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || submitLockRef.current || !canStart) return;
    const errors = validateNeoWarRoomInput(validationInput, dialogueLocale);
    setValidationErrors(errors);
    if (errors.length) {
      setFlowPhase("invalid");
      setOperationReady(false);
      setPendingAccess(null);
      setBriefing(null);
      setCompatSummary(null);
      setSessionId("");
      setRefinedOrder(null);
      setRefinePhase("idle");
      setRefineError("");
      setStatusMessage("");
      setErrorMessage("");
      return;
    }

    const inputFingerprint = createNeoWarRoomInputFingerprint(validationInput);
    // 🔴 마지막 폴백을 useRef 에서 sessionStorage 로 바꿨다. ref 는 새로고침에 사라지므로
    //    "결제 실패 → 새로고침 → 재시도"가 새 멱등키로 나가 **두 번째 월정석 차감**이 됐다.
    let idempotencyKey: string;
    try {
      idempotencyKey = pendingAccess?.inputFingerprint === inputFingerprint
        ? pendingAccess.idempotencyKey
        : idempotencyKeyRef.current || resolveNeoWarRoomIdempotencyKey(inputFingerprint, paymentSurface === "toss" ? draftOwner : "");
      if (paymentSurface === "toss") assertNeoWarRoomIdempotencyKeyStored(inputFingerprint, draftOwner, idempotencyKey);
    } catch {
      setFlowPhase("failed"); setOperationReady(false); setStatusMessage(""); setErrorMessage(tossCopy.uncertain);
      return;
    }
    idempotencyKeyRef.current = idempotencyKey;
    idempotencyFingerprintRef.current = inputFingerprint;
    const selected = historySelection.current;
    const payload = { ...buildNeoWarRoomAccessPayload(validationInput, idempotencyKey),
      ...(paymentSurface === "web" && LIFE_CALIBRATION_INPUT_ENABLED && selected?.birth === birthState.birth && selected ? { historyProfileId: selected.profileId } : {}) };
    setPendingAccess({
      endpoint: NEO_WAR_ROOM_ACCESS_ENDPOINT,
      idempotencyKey,
      inputFingerprint,
      payload,
    });
    setBriefing(null);
    setCompatSummary(null);
    setSessionId("");
    setRefinedOrder(null);
    setSelectedRealityChecks([]);
    setRealityFreeform("");
    setRefinePhase("idle");
    setRefineError("");
    setResultUrl("");
    setErrorMessage("");
    submitLockRef.current = true;
    const isCurrent = captureOwner();
    setFlowPhase("payment");
    setOperationReady(false);
    setStatusMessage(paymentSurface === "toss" ? tossCopy.saleChecking : paidGateCopy.confirmingPassMessage);
    try {
      // 공용 게이트가 로컬 이용권 스냅샷과 결제창을 소유한다.
      // 서버 선확인으로 로그인/결제창 진입을 막지 않는다. /start가 최종 증빙을 검증한다.
      if (paymentSurface === "toss" && !hasRecoveryOrder) rememberTossTeaPrice(tossPrice);
      // 🔴 웹은 결제 전에 ensure-access 로 상담 입력을 서버에 맡긴다(registerPreparedGgulDelivery). 운영 워커는
      //    GGUL_DELIVERY_QUEUE 가 묶여 있어 이 기록이 없으면 카드·이용권·월정석 차감 모두 assertGgulDeliveryPrepared 가
      //    막는다(worker/payments/ggul-delivery.js). 응답이 실패·비로그인·일시 장애여도 결제창 진입은 막지 않는다 —
      //    서버가 차감 전에 다시 확인한다. 이미 권한이 있으면(완료·생성 중·관리자) 결제 없이 그 토큰으로 시작한다.
      if (paymentSurface === "web") {
        let granted: NeoEnsureAccessGrant | null = null;
        try {
          const { data } = await postJson<NeoEnsureAccessGrant | { ok: false }>(API_ENDPOINTS.ensureAccess, { ...payload }, idempotencyKey);
          if (data?.ok === true && toText(data.accessToken)) granted = data;
        } catch { /* 결제 게이트와 서버 차감 전 검사가 최종 판정을 한다. */ }
        if (!isCurrent()) return;
        if (granted) {
          await startBriefing(idempotencyKey, payload, { accessToken: granted.accessToken, accessType: toText(granted.accessType) });
          return;
        }
      }
      const billingInput = {
        featureKey: FEATURE_KEY,
        categoryKey: "premium-consultation",
        subFeatureKey: FEATURE_KEY,
        reason: FEATURE_TITLE,
        requestId: idempotencyKey,
        idempotencyKey,
        productId: "neo-operation-room",
        productType: "neo-operation-room",
        serviceType: FEATURE_KEY,
        resume: buildResume({
          idempotencyKey,
          inputFingerprint,
          payload: packPaidResumeArg(payload),
        }),
      };
      const gate = FLOW_V2 && paymentSurface !== "toss"
        ? await openPaymentSheet(billingInput, { productName: FEATURE_TITLE })
        : await runBillingCoinGate(billingInput);
      if (!isCurrent()) return;
      if (!gate.ok || !gate.data) {
        const code = toText(gate.error?.code || (gate.status === 401 ? "LOGIN_REQUIRED" : "PAYMENT_VERIFY_FAILED")).toUpperCase();
        if (paymentSurface === "toss") { if (!hasRecoveryOrder) { setTossPrice(null); setPriceEpoch(value => value + 1); } throw Object.assign(new Error(code), { tossMessage: gate.error?.message }); }
        throw new Error(code === "PAYMENT_CANCELLED" ? "PAYMENT_CANCELLED" : code === "AUTH_REQUIRED" ? "LOGIN_REQUIRED" : "PAYMENT_VERIFY_FAILED");
      }
      await startBriefing(idempotencyKey, payload, extractPaymentContext(gate, idempotencyKey));
    } catch (caught) {
      if (!isCurrent()) return;
      const code = caught instanceof Error ? caught.message : "SERVER_ERROR";
      const paymentCancelled = code === "PAYMENT_CANCELLED";
      // 생성 단계(LLM/계산/지연) 실패는 결제·이용권 문제가 아니므로 게이트 문구를 분리한다(오표시 방지).
      const isGenerationCode = code === "LLM_ERROR" || code === "CALCULATION_ERROR" || code === "GENERATION_PENDING";
      // 일시적 접속 장애도 이용권 결함이 아니므로 "이용권 확인 실패"로 표기하지 않는다.
      const isTransientCode = code === "TEMPORARY_UNAVAILABLE";
      // 🔴 PAYMENT_VERIFY_FAILED 는 이용권이 아니라 **결제 증빙 확인**이 안 된 것이다. 예전에는 이것까지
      //    "이용권 확인 실패"로 찍혀서, 월정석으로 결제한 사용자가 자기 이용권을 의심하게 만들었다.
      const isPaymentVerifyCode = code === "PAYMENT_VERIFY_FAILED" || code === "PAYMENT_REQUIRED";
      failPaidFeatureGateCheck({
        featureKey: FEATURE_KEY,
        requestId: idempotencyKey,
        title: isGenerationCode
          ? paidGateCopy.failTitleGeneration
          : isTransientCode
            ? paidGateCopy.failTitleTransient
            : isPaymentVerifyCode ? paidGateCopy.failTitlePaymentVerify : paidGateCopy.failTitleEntitlement,
        reason: FEATURE_TITLE,
        paymentMode: "MEMBERSHIP_PASS",
        message: getNeoErrorCopy(code, dialogueLocale) || getNeoErrorCopy("SERVER_ERROR", dialogueLocale),
        cancelled: paymentCancelled,
      });
      setFlowPhase("failed");
      setOperationReady(false);
      setStatusMessage("");
      const denied = paymentSurface === "toss" && neoTossAccessError(caught);
      if (denied) clearTossAccess();
      const tossMessage = paymentSurface === "toss" && caught && typeof caught === "object" && "tossMessage" in caught && typeof caught.tossMessage === "string" ? caught.tossMessage : "";
      setErrorMessage(denied ? denied === "LOGIN_REQUIRED" ? tossCopy.login : tossCopy.denied : tossMessage || getNeoErrorCopy(code, dialogueLocale) || getNeoErrorCopy("SERVER_ERROR", dialogueLocale));
    } finally {
      submitLockRef.current = false;
    }
  }

  function resetPendingFlow() {
    setOperationReady(false);
    setFlowPhase("idle");
    setValidationErrors([]);
    setPendingAccess(null);
    setBriefing(null);
    setCompatSummary(null);
    setSessionId("");
    setRefinedOrder(null);
    setSelectedRealityChecks([]);
    setRealityFreeform("");
    setRefinePhase("idle");
    setRefineError("");
    setStatusMessage("");
    setErrorMessage("");
    setResultUrl("");
    idempotencyKeyRef.current = "";
  }

  function updateBirthInput(field: keyof NeoWarRoomBirthInput, value: string | boolean) {
    resetPendingFlow();
    setLastCommandChoice(null);
    setBirthState((prev) => ({
      ...prev,
      profileMode: "manual",
      birth: {
        ...prev.birth,
        [field]: value,
        ...(field === "birthTimeUnknown" && value === true ? { birthTime: "" } : {}),
      },
    }));
  }

  function updatePartnerBirthInput(field: keyof NeoWarRoomBirthInput, value: string | boolean) {
    resetPendingFlow();
    setLastCommandChoice(null);
    setPartnerState((prev) => ({
      ...prev,
      birth: {
        ...prev.birth,
        [field]: value,
        ...(field === "birthTimeUnknown" && value === true ? { birthTime: "" } : {}),
      },
    }));
  }

  // 🔴 끄더라도 입력한 상대 정보는 지우지 않는다 — 다시 켜면 그대로 돌아온다.
  //    페이로드와 지문은 enabled 를 보므로 꺼진 값이 새어 나가지는 않는다.
  function setPartnerEnabled(enabled: boolean) {
    resetPendingFlow();
    setLastCommandChoice(null);
    setPartnerState((prev) => ({ ...prev, enabled }));
  }

  function selectRelationshipStatus(status: NeoWarRoomPartnerState["relationshipStatus"]) {
    resetPendingFlow();
    setLastCommandChoice(null);
    setPartnerState((prev) => ({ ...prev, relationshipStatus: status }));
  }

  function selectSavedProfile() {
    if (!birthState.hasSavedProfile) return;
    resetPendingFlow();
    setLastCommandChoice(null);
    setBirthState((prev) => ({
      ...prev,
      profileMode: "saved",
      birth: prev.savedBirth,
    }));
  }

  function selectManualProfile() {
    resetPendingFlow();
    setLastCommandChoice(null);
    setBirthState((prev) => ({
      ...prev,
      profileMode: "manual",
      birth: {
        ...prev.birth,
        birthTime: prev.birth.birthTimeUnknown ? "" : prev.birth.birthTime,
      },
    }));
  }

  return (
    <main
      className={styles.shell}
      data-entered={hasActiveWarRoomEntry ? "true" : "false"}
      data-scene={warRoomScene}
      style={backgroundStyle}
    >
      <audio ref={bgmAudioRef} className={styles.bgmAudio} preload="none" loop data-track={NEO_WAR_ROOM_BGM_TRACK.key} />
      <button type="button" className={styles.bgmToggle} data-active={bgmEnabled && bgmStatus !== "off" ? "true" : "false"} onClick={toggleNeoBgm}>
        <span aria-hidden="true" />
        <strong>BGM</strong>
        <em>{bgmStatusLabel}</em>
      </button>

      {!showCommandDeck && !showOperationMap && !displayBriefing && !displayRefinedOrder ? (
      <section
        className={styles.heroSection}
        data-entered={hasActiveWarRoomEntry ? "true" : "false"}
        data-phase={heroScenePhase}
        data-effect={activeHeroEffect}
        aria-labelledby="neo-operation-room-title"
      >
        <div className={styles.vnStage} data-phase={heroScenePhase} data-effect={activeHeroEffect}>
          <div className={styles.vnCopy}>
            <h1 id="neo-operation-room-title" aria-label={heroHeaderText.titleAria}>
              <span>{heroHeaderText.titleLines[0]}</span>
              <span>{heroHeaderText.titleLines[1]}</span>
              <span>{heroHeaderText.titleLines[2]}</span>
            </h1>
            <p className={styles.subtitle}>{welcome.lead}</p>
            <div className={styles.entryBrief} aria-label={heroHeaderText.entryBriefAria}>
              {getEntryBriefingItems(dialogueLocale).filter((_, index) => paymentSurface !== "toss" || index !== 3).map((item) => (
                <span key={item.label}>
                  <strong>{item.label}</strong>
                  <em>{item.value}</em>
                </span>
              ))}
            </div>
          </div>

          {!isPrologueActive ? <div className={styles.vnRoomFilm}><MasterRoomScene master="neo" shot="intro" /></div> : <div className={styles.vnCharacter} data-scene={activeHeroCharacter}>
            <div
              className={styles.vnCharacterCrop}
              role="img"
              aria-label={getNeoPrologueCharacterLabel(activeHeroCharacter, dialogueLocale)}
              data-neo-asset-role={activeHeroCharacterAsset.role}
              data-sheet-crop={activeHeroUsesSheetCrop ? "true" : "false"}
              style={activeHeroCharacterStyle}
            >
              {activeHeroIsMorphing ? (
                <div className={styles.vnMorphStage} aria-hidden="true">
                  <span className={styles.vnMorphRing} />
                  <span className={styles.vnMorphSilhouette} />
                  <NeoWarRoomAssetImage
                    className={`${styles.vnCharacterAsset} ${styles.vnMorphLion}`}
                    imageClassName={styles.vnCharacterImage}
                    asset={NEO_PROLOGUE_LION}
                    alt=""
                    fallbackSrc={NEO_INTRO_PORTRAIT.src}
                    priority={false}
                    sizes="(max-width: 768px) 58vw, 28vw"
                    style={{ background: "transparent" }}
                  />
                  <NeoWarRoomAssetImage
                    className={`${styles.vnCharacterAsset} ${styles.vnMorphNeo}`}
                    imageClassName={styles.vnCharacterImage}
                    asset={NEO_INTRO_PORTRAIT}
                    alt=""
                    fallbackSrc={neoWarRoomAssets.hero.fullbody.src}
                    priority
                    sizes="(max-width: 768px) 76vw, 38vw"
                    style={{ background: "transparent" }}
                  />
                  <span className={styles.vnMorphParticles} />
                  <span className={styles.vnMorphFlash} />
                </div>
              ) : activeHeroCharacter === "humanNeo" ? (
                <NeoTalkingPortrait talking={isPrologueActive && heroTypewriter.isTyping && activePrologueLine?.speaker === "neo"} />
              ) : (
                <div className={styles.vnCharacterImageLayer}>
                  <NeoWarRoomAssetImage
                    className={styles.vnCharacterAsset}
                    imageClassName={styles.vnCharacterImage}
                    asset={activeHeroCharacterAsset}
                    alt=""
                    resizeWidth={640}
                    fallbackSrc={activeHeroFallbackSrc}
                    priority={activeHeroImagePriority}
                    sizes={activeHeroImageSizes}
                    style={{ background: "transparent" }}
                  />
                </div>
              )}
            </div>
          </div>}

          <div
            className={styles.vnDialogueBox}
            data-speaker={activePrologueLine?.speaker || "neo"}
            data-character={activeHeroCharacter}
            data-complete={isPrologueActive && isLastPrologueStep ? "true" : "false"}
          >
            <div
              className={styles.vnDialogueContent}
              role="button"
              tabIndex={0}
              onClick={advanceHeroDialogue}
              onKeyDown={handleIntroKeyDown}
            >
              <div className={styles.vnSpeaker}>
                <span aria-hidden="true">{activeHeroSpeakerCode}</span>
                <strong>{activeHeroSpeakerLabel}</strong>
              </div>
              {activePrologueLine?.notification ? (
                <div className={styles.vnNotificationCard}>
                  <strong>{activePrologueLine.notification.title}</strong>
                  <span>{activePrologueLine.notification.body}</span>
                </div>
              ) : null}
              <p data-typing={isPrologueActive && heroTypewriter.isTyping ? "true" : "false"}>
                {isPrologueActive ? heroTypewriter.displayed : activeHeroDialogue}
              </p>
              {activePrologueLine?.cta ? (
                <small className={styles.vnCtaHelper}>{activePrologueLine.cta.helperText}</small>
              ) : null}
              <span className={styles.vnNextIndicator} aria-hidden="true">
                {heroDialogueHint}
              </span>
            </div>

            <div className={styles.vnControlRow} data-phase={heroScenePhase}>
              {isPrologueActive ? (
                <button type="button" className={styles.vnGhostButton} onClick={revealCommandDeck}>
                  {neoWidgetText("skip", dialogueLocale)}
                </button>
              ) : (
                <button type="button" className={styles.vnGhostButton} onClick={replayPrologue}>
                  {neoWidgetText(hasSeenPrologue ? "replayPrologue" : "viewPrologue", dialogueLocale)}
                </button>
              )}

              {showHeroActionButton ? (
                <button
                  type="button"
                  className={styles.vnStartButton}
                  data-phase={heroScenePhase}
                  onClick={isPrologueActive ? revealCommandDeck : enterWarRoom}
                >
                  <span className={styles.ctaButtonCopy}>
                    <strong>{heroActionLabel}</strong>

                  </span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>
      ) : null}

      {!hasActiveWarRoomEntry && !showCommandDeck && !showOperationMap && !displayBriefing && !displayRefinedOrder && dialogueLocale === "ko" && <MasterProfile profile={masterProfiles.neo} />}

      {!showOperationMap && !displayBriefing && !displayRefinedOrder && <section className={styles.consultationValue} aria-label={welcome.results}>
        <div className={styles.consultationValueIntro}>
          <div><h2>{welcome.results}</h2><p>{welcome.lead}</p><Link href="/neo-operation-room/strategy-books/">{bookCopy.title} →</Link><p className={styles.strategyBookHint}>{bookCopy.rule}</p></div>
        </div>
        <ExpertValueCards theme="neo" points={welcome.points} />
        {dialogueLocale === "ko" && <CraftedProductDisclosure featureKey={FEATURE_KEY} />}
      </section>}

      {showOperationMap ? (
        <section
          id="neo-operation-map"
          className={styles.operationMapPanel}
          data-phase={flowPhase}
          aria-labelledby="neo-operation-map-title"
          aria-live="polite"
        >
          <div className={styles.operationMapHeader}>
            <span>{formCopy["operationMap.title"]}</span>
            <h2 id="neo-operation-map-title">{operationStageText}</h2>
            {statusMessage && statusMessage !== operationStageText && <p>{statusMessage}</p>}
          </div>

          <MasterRoomScene master="neo" still={!previewOperationMap && flowPhase !== "generating"}/>
        </section>
      ) : null}

      {showCommandDeck ? (
      <>

      <form data-moonlit-form="" ref={focusStoryStart} id="neo-operation-command-deck" className={styles.commandDeck} data-entered="true" onSubmit={handleSubmit}>
        <MasterInputGuide service="neo-direct-strategy" topicId="neo-operation-room"/>
        <NeoWarRoomAssetImage
          asset={neoWarRoomAssets.decor.asset1}
          alt=""
          sizes="72px"
          resizeWidth={160}
          className={`${styles.lionSealFrame} ${styles.commandDeckLionDecor}`.trim()}
          imageClassName={styles.lionSealImage}
        />
        <section className={styles.commandConversation} aria-label={formCopy["commandConversation.ariaLabel"]}>
          <div className={styles.commandProgressRail}>
            {commandFlowSteps.map((step, index) => (
              <button
                key={step.id}
                type="button"
                data-active={step.active ? "true" : "false"}
                data-done={step.done ? "true" : "false"}
                onClick={() => scrollCommandSection(step.targetId)}
              >
                <em>{String(index + 1).padStart(2, "0")}</em>
                {step.label}
              </button>
            ))}
          </div>
          <p className={styles.commandStepHint}>{commandStepHint}</p>
        </section>
        <div className={styles.commandLayout}>
          <div className={styles.commandFields}>
            {showQuestionInput ? (
            <section className={styles.deckSection} aria-labelledby="neo-question-title">
              <div className={styles.sectionHead}>
                <span>01</span>
                <h2 id="neo-question-title">{formCopy["questionInput.title"]}</h2>
              </div>
              <label className={styles.questionLabel} htmlFor="neo-operation-question">
                {formCopy["questionInput.label"]}
              </label>
              <textarea
                id="neo-operation-question"
                className={styles.questionInput}
                // 공통 달빛 입력폼 규칙(min-height 48px)이 특이도로 이겨 .questionInput 높이가 빠지므로 줄 수로 높이를 정한다.
                rows={4}
                value={question}
                maxLength={600}
                placeholder={formCopy["questionInput.placeholder"]}
                onChange={(event) => {
                  resetPendingFlow();
                  setLastCommandChoice(null);
                  setQuestion(event.target.value);
                }}
              />
              <div className={styles.inputMeta}>
                <span>{question.length}/600</span>
                <span>
                  {selectedMethod?.label || formCopy["questionInput.methodUnselected"]} · {(topic && getNeoTopicLabel(topic, dialogueLocale)) || formCopy["questionInput.topicUnselected"]} · {selectedIntensity?.label || formCopy["questionInput.intensityUnselected"]}
                </span>
              </div>
              {!questionReady ? (
                <p className={styles.questionHint}>{getNeoQuestionHint(questionShortfall, dialogueLocale)}</p>
              ) : null}
            </section>
            ) : null}

            {showTopicSelect ? (
            <section className={styles.deckSection} aria-labelledby="neo-topic-title">
              <div className={styles.sectionHead}>
                <span>01</span>
                <h2 id="neo-topic-title">{formCopy["topicSelect.title"]}</h2>
              </div>
              <div className={styles.topicGrid}>
                {topicOptions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={styles.choiceButton}
                    data-active={topic === item ? "true" : "false"}
                    aria-pressed={topic === item}
                    onClick={() => {
                      resetPendingFlow();
                      setTopic(item);
                      setLastCommandChoice({ kind: "topic", value: item });
                    }}
                  >
                    {getNeoTopicLabel(item, dialogueLocale)}
                  </button>
                ))}
              </div>
            </section>
            ) : null}

            <section className={styles.deckSection} aria-labelledby="neo-method-title">
              <div className={styles.sectionHead}>
                <span>02</span>
                <h2 id="neo-method-title">{methodSectionText.title}</h2>
              </div>
              <div className={styles.methodGrid}>
                {localizedMethodRegistry.map((item) => (
                  <button
                    key={item.mode}
                    type="button"
                    className={styles.methodCard}
                    data-active={method === item.mode ? "true" : "false"}
                    data-status={item.status}
                    aria-pressed={method === item.mode}
                    disabled={!item.enabled}
                    onClick={() => {
                      if (!item.enabled) return;
                      resetPendingFlow();
                      setMethod(item.mode);
                      setLastCommandChoice({ kind: "method", value: item.mode });
                    }}
                  >
                    <NeoWarRoomAssetImage
                      asset={item.coverAsset}
                      alt={`${item.label} ${methodSectionText.imageAltSuffix}`}
                      sizes={method === item.mode ? "(max-width: 720px) 200px, 280px" : "(max-width: 720px) 38vw, 180px"}
                      responsiveSrcSet={`/neo-operation-room/methods/${item.mode}-textless-v2-320.webp 320w, /neo-operation-room/methods/${item.mode}-textless-v2-640.webp 640w`}
                      loading="lazy"
                      className={styles.methodImageFrame}
                      imageClassName={styles.methodImage}
                      style={{ "--neo-method-position": methodImagePositions[item.mode] } as CSSProperties}
                    />
                    <span className={styles.methodText}>
                      <span className={styles.methodMeta}>
                        <span>{item.label}</span>
                        <span className={styles.methodBadge}>{item.statusLabel}</span>
                      </span>
                      <strong>{item.cardEyebrow}</strong>
                      <em>{getMethodCardCopy(item.mode, dialogueLocale)}</em>
                      <small>{item.inputSummary}</small>
                      {method === item.mode ? (
                        <span className={styles.methodDetail}>
                          <span className={styles.methodDetailBody}>{item.detailBody}</span>
                          <span className={styles.methodDetailGroup}>
                            <span className={styles.methodDetailLabel}>{methodSectionText.computeLabel}</span>
                            <span className={styles.methodDetailChips}>
                              {item.calculableData.map((entry) => (
                                <span key={entry} className={styles.methodDetailChip}>{entry}</span>
                              ))}
                            </span>
                          </span>
                          <span className={styles.methodDetailMeta}>
                            <span>
                              <b>{methodSectionText.inputLabel}</b>
                              {item.inputSummary}
                            </span>
                            <span>
                              <b>{methodSectionText.evidenceLabel}</b>
                              {item.resultEvidenceLabel}
                            </span>
                          </span>
                        </span>
                      ) : null}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {showBirthInfo ? (
            <section className={styles.deckSection} aria-labelledby="neo-profile-title">
              <div className={styles.sectionHead}>
                <span>03</span>
                <h2 id="neo-profile-title">{formCopy["birthInfo.title"]}</h2>
              </div>
              <p className={styles.sectionCopy}>{formCopy["birthInfo.sectionCopy"]}</p>
              {method === "ziwei" && !birthState.birth.birthTimeUnknown && <ZiweiBirthTimeStatement className={styles.sectionCopy} />}
              {ProfilePicker && <ProfilePicker calendarMode="lunar" onSelect={seed=>{resetPendingFlow();setLastCommandChoice(null);const birth:NeoWarRoomBirthInput=({name:seed.name || "",gender:seed.gender === "male" || seed.gender === "female" ? seed.gender : "",birthDate:seed.birthDate || "",birthTime:seed.birthTime || "",birthTimeUnknown:Boolean(seed.birthTimeUnknown),calendarType:seed.calendarType || "solar",city:seed.city || "",country:seed.country || "",timezone:seed.timezone || "",latitude:seed.latitude || "",longitude:seed.longitude || ""});historySelection.current = seed.profileId ? {profileId:seed.profileId,birth} : null;setBirthState(previous=>({...previous,profileMode:"manual",hasSavedProfile:true,savedBirth:birth,birth}));}} />}
              <div className={styles.profileModeGrid} role="group" aria-label={formCopy["birthInfo.modeGroupAria"]}>
                <button
                  type="button"
                  className={styles.choiceButton}
                  data-active={birthState.profileMode === "saved" ? "true" : "false"}
                  disabled={!birthState.hasSavedProfile}
                  onClick={selectSavedProfile}
                >
                  {formCopy["birthInfo.useSaved"]}
                </button>
                <button
                  type="button"
                  className={styles.choiceButton}
                  data-active={birthState.profileMode === "manual" ? "true" : "false"}
                  onClick={selectManualProfile}
                >
                  {formCopy["birthInfo.manual"]}
                </button>
              </div>
              <p className={styles.profileModeHint}>
                {birthState.profileMode === "saved"
                  ? formCopy["birthInfo.hintSaved"]
                  : formCopy["birthInfo.hintManual"]}
              </p>
              <div className={styles.birthGrid}>
                <label className={styles.fieldLabel}>
                  {formCopy["birthInfo.name"]}
                  <input
                    type="text"
                    value={birthState.birth.name}
                    disabled={birthFieldsDisabled}
                    placeholder={formCopy["birthInfo.namePlaceholder"]}
                    onChange={(event) => updateBirthInput("name", event.target.value)}
                  />
                </label>
                <label className={styles.fieldLabel}>
                  {formCopy["birthInfo.gender"]}
                  <select
                    value={birthState.birth.gender}
                    disabled={birthFieldsDisabled}
                    onChange={(event) => updateBirthInput("gender", event.target.value as NeoWarRoomGender)}
                  >
                    <option value="">{formCopy["birthInfo.genderSelect"]}</option>
                    <option value="female">{formCopy["birthInfo.genderFemale"]}</option>
                    <option value="male">{formCopy["birthInfo.genderMale"]}</option>
                    <option value="unknown">{formCopy["birthInfo.genderUnknown"]}</option>
                  </select>
                </label>
                <label className={styles.fieldLabel}>
                  {formCopy["birthInfo.birthDate"]}
                  <input {...birthDateTextInputProps(birthState.birth.birthDate, (nextBirthDate) => updateBirthInput("birthDate", nextBirthDate))} disabled={birthFieldsDisabled} />
                </label>
                <label className={styles.fieldLabel}>
                  {formCopy["birthInfo.birthTime"]}
                  <BirthTimeInput

                    value={birthState.birth.birthTime}
                    disabled={birthFieldsDisabled || birthState.birth.birthTimeUnknown}
                    onChange={(event) => updateBirthInput("birthTime", event.target.value)}
                  />
                </label>
                <label className={styles.fieldLabel}>
                  {formCopy["birthInfo.calendar"]}
                  <select
                    value={birthState.birth.calendarType}
                    disabled={birthFieldsDisabled}
                    onChange={(event) => updateBirthInput("calendarType", event.target.value)}
                  >
                    <option value="solar">{formCopy["birthInfo.calendarSolar"]}</option>
                    <option value="lunar">{formCopy["birthInfo.calendarLunar"]}</option>
                  </select>
                </label>
                <label className={styles.fieldLabel}>
                  {formCopy["birthInfo.city"]}
                  <input
                    type="text"
                    value={birthState.birth.city}
                    disabled={birthFieldsDisabled}
                    data-default-value={birthState.profileMode === "manual" && birthState.birth.city === "Seoul" ? "true" : "false"}
                    placeholder="Seoul"
                    onChange={(event) => updateBirthInput("city", event.target.value)}
                  />
                </label>
                <label className={styles.fieldLabel}>
                  {formCopy["birthInfo.timezone"]}
                  <input
                    type="text"
                    value={birthState.birth.timezone}
                    disabled={birthFieldsDisabled}
                    data-default-value={birthState.profileMode === "manual" && birthState.birth.timezone === "Asia/Seoul" ? "true" : "false"}
                    placeholder="Asia/Seoul"
                    onChange={(event) => updateBirthInput("timezone", event.target.value)}
                  />
                </label>
                {method !== "ziwei" && <label className={styles.checkField}>
                  <input
                    type="checkbox"
                    checked={birthState.birth.birthTimeUnknown}
                    disabled={birthFieldsDisabled}
                    onChange={(event) => updateBirthInput("birthTimeUnknown", event.target.checked)}
                  />
                  {formCopy["birthInfo.birthTimeUnknown"]}
                </label>}
              </div>
              {method === "ziwei" && birthState.birth.birthTimeUnknown ? <ZiweiBirthTimeRequired className={styles.sectionCopy} onUnknownCleared={busy ? undefined : () => updateBirthInput("birthTimeUnknown", false)} /> : null}
              {compatAvailable ? (
                <div className={styles.partnerBlock}>
                  <strong>{formCopy["partner.title"]}</strong>
                  <p className={styles.sectionCopy}>{formCopy["partner.sectionCopy"]}</p>
                  <div className={styles.profileModeGrid} role="group" aria-label={formCopy["partner.modeGroupAria"]}>
                    <button
                      type="button"
                      className={styles.choiceButton}
                      data-active={partnerState.enabled ? "false" : "true"}
                      aria-pressed={!partnerState.enabled}
                      onClick={() => setPartnerEnabled(false)}
                    >
                      {formCopy["partner.modeSolo"]}
                    </button>
                    <button
                      type="button"
                      className={styles.choiceButton}
                      data-active={partnerState.enabled ? "true" : "false"}
                      aria-pressed={partnerState.enabled}
                      onClick={() => setPartnerEnabled(true)}
                    >
                      {formCopy["partner.modeCompat"]}
                    </button>
                  </div>
                  <p className={styles.profileModeHint}>
                    {partnerState.enabled ? formCopy["partner.hintCompat"] : formCopy["partner.hintSolo"]}
                  </p>
                  {partnerState.enabled ? (
                    <>
                      <p className={styles.profileModeHint}>
                        {formCopy["partner.statusLabel"]} · {formCopy["partner.statusHint"]}
                      </p>
                      <div className={styles.topicGrid} role="group" aria-label={formCopy["partner.statusGroupAria"]}>
                        {NEO_COMPAT_RELATIONSHIP_STATUSES.map((status) => (
                          <button
                            key={status}
                            type="button"
                            className={styles.choiceButton}
                            data-active={partnerState.relationshipStatus === status ? "true" : "false"}
                            aria-pressed={partnerState.relationshipStatus === status}
                            onClick={() => selectRelationshipStatus(status)}
                          >
                            {getNeoCompatStatusLabel(status, dialogueLocale)}
                          </button>
                        ))}
                      </div>
                      {ProfilePicker && <ProfilePicker calendarMode="lunar" label="상대의 저장된 프로필" onSelect={seed=>{resetPendingFlow();setLastCommandChoice(null);const birth:NeoWarRoomBirthInput=({name:seed.name || "",gender:seed.gender === "male" || seed.gender === "female" ? seed.gender : "",birthDate:seed.birthDate || "",birthTime:seed.birthTime || "",birthTimeUnknown:Boolean(seed.birthTimeUnknown),calendarType:seed.calendarType || "solar",city:seed.city || "",country:seed.country || "",timezone:seed.timezone || "",latitude:seed.latitude || "",longitude:seed.longitude || ""});setPartnerState(previous=>({...previous,birth}));}} />}
                      <div className={styles.birthGrid}>
                        <label className={styles.fieldLabel}>
                          {formCopy["partner.name"]}
                          <input
                            type="text"
                            value={partnerState.birth.name}
                            placeholder={formCopy["partner.namePlaceholder"]}
                            onChange={(event) => updatePartnerBirthInput("name", event.target.value)}
                          />
                        </label>
                        <label className={styles.fieldLabel}>
                          {formCopy["birthInfo.gender"]}
                          {/* 🔴 자기 명반과 달리 "모름"을 두지 않는다 — 명반 계산이 gender !== "male" 을
                              여성으로 취급해 대운 방향이 조용히 뒤집힌다. 상대의 성별은 늘 아는 값이다. */}
                          <select
                            value={partnerState.birth.gender}
                            onChange={(event) => updatePartnerBirthInput("gender", event.target.value as NeoWarRoomGender)}
                          >
                            <option value="">{formCopy["birthInfo.genderSelect"]}</option>
                            <option value="female">{formCopy["birthInfo.genderFemale"]}</option>
                            <option value="male">{formCopy["birthInfo.genderMale"]}</option>
                          </select>
                        </label>
                        <label className={styles.fieldLabel}>
                          {formCopy["birthInfo.birthDate"]}
                          <input {...birthDateTextInputProps(partnerState.birth.birthDate, (nextBirthDate) => updatePartnerBirthInput("birthDate", nextBirthDate))} />
                        </label>
                        <label className={styles.fieldLabel}>
                          {formCopy["birthInfo.birthTime"]}
                          <BirthTimeInput

                            value={partnerState.birth.birthTime}
                            disabled={partnerState.birth.birthTimeUnknown}
                            onChange={(event) => updatePartnerBirthInput("birthTime", event.target.value)}
                          />
                        </label>
                        <label className={styles.fieldLabel}>
                          {formCopy["birthInfo.calendar"]}
                          <select
                            value={partnerState.birth.calendarType}
                            onChange={(event) => updatePartnerBirthInput("calendarType", event.target.value)}
                          >
                            <option value="solar">{formCopy["birthInfo.calendarSolar"]}</option>
                            <option value="lunar">{formCopy["birthInfo.calendarLunar"]}</option>
                          </select>
                        </label>
                        <label className={styles.checkField}>
                          <input
                            type="checkbox"
                            checked={partnerState.birth.birthTimeUnknown}
                            onChange={(event) => updatePartnerBirthInput("birthTimeUnknown", event.target.checked)}
                          />
                          {formCopy["birthInfo.birthTimeUnknown"]}
                        </label>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}
            </section>
            ) : null}

            {showIntensitySelect ? (
            <section className={styles.deckSection} aria-labelledby="neo-intensity-title">
              <div className={styles.sectionHead}>
                <span>04</span>
                <h2 id="neo-intensity-title">{formCopy["intensitySelect.title"]}</h2>
              </div>
              {/* 모바일에서도 세 칸 한 줄. 설명은 고른 강도 하나만 아래에 보여 첫 화면 높이를 아낀다. */}
              <div className={styles.intensityGrid} role="group" aria-labelledby="neo-intensity-title">
                {localizedIntensityOptions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.intensityCard}
                    data-active={intensity === item.id ? "true" : "false"}
                    data-tone={item.tone}
                    aria-pressed={intensity === item.id}
                    onClick={() => {
                      resetPendingFlow();
                      setIntensity(item.id);
                      setLastCommandChoice({ kind: "intensity", value: item.id });
                    }}
                  >
                    <NeoWarRoomAssetImage
                      asset={neoWarRoomAssets.intensity[item.id]}
                      alt=""
                      sizes="96px"
                      className={styles.intensityFace}
                      imageClassName={styles.intensityFaceImage}
                    />
                    <span className={styles.intensityLabel}>{item.label}</span>
                  </button>
                ))}
              </div>
              {selectedIntensity ? (
                <div className={styles.intensityNote} data-tone={selectedIntensity.tone} aria-live="polite">
                  <p>{selectedIntensity.body}</p>
                  {selectedIntensity.id === "roar" ? (
                    <p className={styles.intensityCaution}>
                      <strong>{formCopy["intensitySelect.roarWarningTitle"]}</strong> {formCopy["intensitySelect.roarWarningBody"]}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </section>
            ) : null}

            {validationErrors.length ? (
              <aside className={styles.errorPanel} aria-live="assertive">
                <strong>{formCopy["validationPanel.title"]}</strong>
                <ul>
                  {validationErrors.map((error) => (
                    <li key={`${error.field}-${error.message}`}>{error.message}</li>
                  ))}
                </ul>
              </aside>
            ) : null}

            {errorMessage ? (
              <aside className={styles.errorPanel} aria-live="assertive">
                <strong>{formCopy["errorPanel.title"]}</strong>
                <p>{errorMessage}</p>
              </aside>
            ) : null}

            {statusMessage ? (
              <aside className={styles.statusPanel} aria-live="polite">
                <strong>{flowPhase === "completed" ? formCopy["statusPanel.completed"] : formCopy["statusPanel.inProgress"]}</strong>
                <p>{statusMessage}</p>
              </aside>
            ) : null}

            {showLaunchConfirm ? (
            <>
            {paymentSurface === "web" && dialogueLocale === "ko" && !busy &&
              <PurchaseSummary compact featureKey={FEATURE_KEY} priceLabel={displayConsultPriceLabel || "가격 확인 중"}
                service="네오의 팩폭 전략실" readers={["네오"]} receives={["지금의 판세와 실행할 작전, 다시 점검할 기준"]}
                before={[{ label: "나", value: birthSummary(birthState.birth) },
                  ...(compatActive ? [{ label: "상대", value: birthSummary(partnerState.birth) }] : [])]} />}
            <div id="neo-operation-launch" className={styles.startRow}>
              <NeoWarRoomAssetImage
                asset={neoWarRoomAssets.decor.asset1}
                alt=""
                sizes="72px"
                resizeWidth={160}
                className={styles.lionSealFrame}
                imageClassName={styles.lionSealImage}
              />
              <div className={styles.launchSummary}>
                <strong>{formCopy["launchConfirm.title"]}</strong>
                <span>{selectedMethod?.label} · {topic && getNeoTopicLabel(topic, dialogueLocale)} · {selectedIntensity?.label}</span>
                {compatActive ? (
                  <span>{formCopy["partner.launchBadge"]}{compatStatusLabel ? ` · ${compatStatusLabel}` : ""}</span>
                ) : null}
                <span>{getNeoFeatureTitle(dialogueLocale)}{paymentSurface === "toss" ? !hasRecoveryOrder && TossPrice ? <> · {tossCopy.priceLabel} · <TossPrice key={priceEpoch} featureKey={FEATURE_KEY} onPrice={setTossPrice} /></> : null : displayConsultPriceLabel ? ` · ${displayConsultPriceLabel}` : null}</span>
              </div>
              <button type="submit" className={styles.startButton} disabled={!canStart} aria-busy={busy}>
                <span className={styles.ctaButtonCopy}>
                  <strong>
                    {flowPhase === "payment"
                      ? formCopy["launchConfirm.ctaPayment"]
                      : flowPhase === "generating"
                        ? formCopy["launchConfirm.ctaGenerating"]
                        : busy
                          ? formCopy["launchConfirm.ctaAnalyzing"]
                          : formCopy["launchConfirm.ctaStart"]}
                  </strong>
                  <em>{busy ? "Preparing Consultation" : "Consultation"}</em>
                </span>
              </button>
              {paymentSurface === "web" && <p className={styles.startHint}>
                {formCopy["launchConfirm.hint"]}
              </p>}
            </div>
            </>
            ) : null}

            {operationReady ? (
              <aside className={styles.readyPanel} aria-live="polite">
                <strong>{formCopy["readyPanel.title"]}</strong>
                <p>
                  {getNeoReadyPanelSummary(
                    topic ? getNeoTopicLabel(topic, dialogueLocale) : "",
                    selectedMethod?.label || "",
                    selectedIntensity?.label || "",
                    dialogueLocale,
                  )}
                </p>
                {pendingAccess ? <span className={styles.preflightMeta}>{formCopy["readyPanel.preflightMeta"]}</span> : null}
              </aside>
            ) : null}

            {showBriefingPanel && displayBriefing ? (
              <section id="neo-briefing-panel" className={styles.briefingPanel} aria-labelledby="neo-briefing-title">
                <NeoWarRoomAssetImage
                  asset={neoWarRoomAssets.decor.asset1}
                  alt=""
                  sizes="72px"
                  resizeWidth={160}
                  className={`${styles.lionSealFrame} ${styles.panelLionDecor}`.trim()}
                  imageClassName={styles.lionSealImage}
                />
                <div className={styles.briefingHeader}>
                  <span>{formCopy["briefing.eyebrow"]}</span>
                  <h2 id="neo-briefing-title">{displayBriefing.operationTitle || formCopy["briefing.fallbackTitle"]}</h2>
                  {resultUrl ? <em>{formCopy["briefing.savedNotice"]}</em> : null}
                  {!briefingFullyRevealed ? (
                    <button
                      type="button"
                      className={styles.briefingRevealSkip}
                      aria-label={formCopy["briefing.revealAria"]}
                      onClick={() => setBriefingRevealStep(BRIEFING_REVEAL_STEP_COUNT)}
                    >
                      {formCopy["briefing.revealButton"]}
                    </button>
                  ) : null}
                </div>
                {displayBriefing.neoOpening ? <p className={`${styles.neoOpening} ${styles.revealBlock}`}>{displayBriefing.neoOpening}</p> : null}
                {compatSummary ? (
                  <div className={styles.revealBlock}>
                    <NeoCompatSummaryCard
                      scores={compatSummary.scores}
                      relationshipStatus={compatSummary.relationshipStatus}
                      partnerBirthTimeUnknown={compatSummary.partnerBirthTimeUnknown}
                      locale={dialogueLocale}
                    />
                  </div>
                ) : null}
                {briefingRevealStep >= 1 ? (
                <div className={`${styles.briefingGrid} ${styles.revealBlock}`}>
                  <article>
                    <strong>{formCopy["briefing.frontlineLabel"]}</strong>
                    <LlmParagraphs text={displayBriefingFrontline} />
                  </article>
                  {displayBriefingRepeatedChoice.description ? (
                    <article>
                      <strong>{displayBriefingRepeatedChoice.title || formCopy["briefing.repeatedChoiceFallback"]}</strong>
                      <LlmParagraphs text={displayBriefingRepeatedChoice.description} />
                    </article>
                  ) : null}
                  {displayBriefingConflict && (displayBriefingConflict.trigger || displayBriefingConflict.resolution) ? (
                    <article>
                      <strong>{displayBriefingConflict.title || formCopy["briefing.compatConflictFallback"]}</strong>
                      <LlmParagraphs text={displayBriefingConflict.trigger} />
                      <LlmParagraphs text={displayBriefingConflict.escalation} />
                      {displayBriefingConflict.dialogue?.length ? (
                        <ul>
                          {displayBriefingConflict.dialogue.map((item, index) => (
                            <li key={`${index}-${item.line}`}>{item.speaker} — {item.line}</li>
                          ))}
                        </ul>
                      ) : null}
                      <LlmParagraphs text={displayBriefingConflict.resolution} />
                    </article>
                  ) : null}
                  {displayBriefing.innateNature?.description ? (
                    <article>
                      <strong>{displayBriefing.innateNature.title || formCopy["briefing.innateNatureFallback"]}</strong>
                      <LlmParagraphs text={displayBriefing.innateNature.description} />
                      {displayBriefing.innateNature.keyTraits?.length ? (
                        <ul>
                          {displayBriefing.innateNature.keyTraits.map((trait) => <li key={trait}>{trait}</li>)}
                        </ul>
                      ) : null}
                    </article>
                  ) : null}
                  {displayBriefing.innateStrength?.description ? (
                    <article>
                      <strong>{displayBriefing.innateStrength.title || formCopy["briefing.innateStrengthFallback"]}</strong>
                      <LlmParagraphs text={displayBriefing.innateStrength.description} />
                      {displayBriefing.innateStrength.strongPoints?.length ? (
                        <ul>
                          {displayBriefing.innateStrength.strongPoints.map((point) => <li key={`strong-${point}`}>💪 {point}</li>)}
                        </ul>
                      ) : null}
                      {displayBriefing.innateStrength.weakPoints?.length ? (
                        <ul>
                          {displayBriefing.innateStrength.weakPoints.map((point) => <li key={`weak-${point}`}>⚠ {point}</li>)}
                        </ul>
                      ) : null}
                    </article>
                  ) : null}
                  {displayBriefing.topicStyle?.description ? (
                    <article>
                      <strong>{displayBriefing.topicStyle.title || formCopy["briefing.topicStyleFallback"]}</strong>
                      <LlmParagraphs text={displayBriefing.topicStyle.description} />
                      {displayBriefing.topicStyle.keyPoints?.length ? (
                        <ul>
                          {displayBriefing.topicStyle.keyPoints.map((point) => <li key={point}>{point}</li>)}
                        </ul>
                      ) : null}
                    </article>
                  ) : null}
                  {displayBriefing.topicAreas?.length ? (
                    <article>
                      <strong>{formCopy["briefing.topicAreasLabel"]}</strong>
                      <ul>
                        {displayBriefing.topicAreas.map((item) => (
                          <li key={item.area}><strong>{item.area}</strong> — {item.reading}</li>
                        ))}
                      </ul>
                    </article>
                  ) : null}
                  {displayBriefingMutualRead?.towardPartner?.description ? (
                    <article>
                      <strong>{displayBriefingMutualRead.towardPartner.title || formCopy["briefing.compatTowardPartnerFallback"]}</strong>
                      <LlmParagraphs text={displayBriefingMutualRead.towardPartner.description} />
                      {displayBriefingMutualRead.towardPartner.signals?.length ? (
                        <ul>
                          {displayBriefingMutualRead.towardPartner.signals.map((signal) => <li key={signal}>{signal}</li>)}
                        </ul>
                      ) : null}
                    </article>
                  ) : null}
                  {displayBriefingMutualRead?.towardMe?.description ? (
                    <article>
                      <strong>{displayBriefingMutualRead.towardMe.title || formCopy["briefing.compatTowardMeFallback"]}</strong>
                      <LlmParagraphs text={displayBriefingMutualRead.towardMe.description} />
                      {displayBriefingMutualRead.towardMe.signals?.length ? (
                        <ul>
                          {displayBriefingMutualRead.towardMe.signals.map((signal) => <li key={signal}>{signal}</li>)}
                        </ul>
                      ) : null}
                    </article>
                  ) : null}
                  {displayBriefingMutualRead?.coreKeyword ? (
                    <article>
                      <strong>{formCopy["briefing.compatCoreKeywordLabel"]}</strong>
                      <LlmParagraphs text={displayBriefingMutualRead.coreKeyword} />
                    </article>
                  ) : null}
                  {displayBriefingPalaceCross.length ? (
                    <article>
                      <strong>{formCopy["briefing.compatPalaceCrossLabel"]}</strong>
                      <ul>
                        {displayBriefingPalaceCross.map((item) => (
                          <li key={item.palace}><strong>{item.palace}</strong> — {item.reading}</li>
                        ))}
                      </ul>
                    </article>
                  ) : null}
                  {displayBriefing.topicTiming?.description ? (
                    <article>
                      <strong>{displayBriefing.topicTiming.title || formCopy["briefing.topicTimingFallback"]}</strong>
                      <LlmParagraphs text={displayBriefing.topicTiming.description} />
                      {displayBriefing.topicTiming.windows?.length ? (
                        <ul>
                          {displayBriefing.topicTiming.windows.map((w) => <li key={w}>{w}</li>)}
                        </ul>
                      ) : null}
                    </article>
                  ) : null}
                  <article>
                    <strong>{displayBriefing.originalStrategy?.title || formCopy["briefing.originalStrategyFallback"]}</strong>
                    <LlmParagraphs text={displayBriefing.originalStrategy?.description} />
                    {displayBriefing.originalStrategy?.keyRules?.length ? (
                      <ul>
                        {displayBriefing.originalStrategy.keyRules.map((rule) => <li key={rule}>{rule}</li>)}
                      </ul>
                    ) : null}
                  </article>
                  {displayBriefingMisalignedFlow.description ? (
                    <article>
                      <strong>{displayBriefingMisalignedFlow.title || formCopy["briefing.misalignedFlowFallback"]}</strong>
                      <LlmParagraphs text={displayBriefingMisalignedFlow.description} />
                    </article>
                  ) : null}
                  {displayBriefingRelationStrategy && (displayBriefingRelationStrategy.situationRead || displayBriefingRelationStrategy.steps?.length) ? (
                    <article>
                      <strong>{displayBriefingRelationStrategy.title || formCopy["briefing.compatStrategyFallback"]}</strong>
                      <LlmParagraphs text={displayBriefingRelationStrategy.situationRead} />
                      {displayBriefingRelationStrategy.steps?.length ? (
                        <ul>
                          {displayBriefingRelationStrategy.steps.map((step, index) => (
                            <li key={`${index}-${step.stage}`}>
                              <strong>{step.stage}</strong> — {formCopy["briefing.compatStrategyDoLabel"]}: {step.doThis}
                              {step.avoidThis ? ` / ${formCopy["briefing.compatStrategyAvoidLabel"]}: ${step.avoidThis}` : ""}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </article>
                  ) : null}
                </div>
                ) : null}
                {/* 브리핑 카드 8장이 연달아 나오는 구간 뒤에 삽화 1컷 — 시선이 쉬는 지점.
                    기존 .missionBust 크롭과 로컬 투명 스프라이트(약 65KB)를 재사용한다. 7일 작전 중간에
                    들어가는 반신상과 다른 포즈를 써서 같은 그림이 두 번 나오지 않게 한다. */}
                {briefingRevealStep >= 2 && displayBriefing.methodEvidence?.length ? (
                  <NeoWarRoomAssetImage
                    src="/neo-operation-room/sprites/transparent/neo-transparent-s3-f01.webp"
                    alt=""
                    className={`${styles.missionBust} ${styles.revealBlock}`}
                    imageClassName={styles.missionBustImg}
                    sizes="(max-width: 720px) 92vw, 640px"
                    style={{ background: "linear-gradient(180deg, rgba(19, 16, 42, 0.72), rgba(10, 8, 24, 0.86))" }}
                  />
                ) : null}
                {briefingRevealStep >= 2 && displayBriefing.methodEvidence?.length ? (
                  <div className={`${styles.evidenceList} ${styles.revealBlock}`}>
                    {displayBriefing.methodEvidence.map((item) => (
                      <article key={`${item.method}-${item.label}`}>
                        <strong>{item.label}</strong>
                        <LlmParagraphs text={item.summary} />
                      </article>
                    ))}
                  </div>
                ) : null}
                {briefingRevealStep >= 3 && displayBriefing.bluntTruth ? (
                  <NeoFactPunch
                    text={displayBriefing.bluntTruth}
                    className={styles.bluntTruthImpact}
                    intensity={displayBriefing && intensity ? intensity : "standard"}
                  />
                ) : null}
                {briefingRevealStep >= 4 && (displayBriefing.forbiddenAction?.title || displayBriefing.forbiddenAction?.reason) ? (
                  <div className={`${styles.refinedListBlock} ${styles.revealBlock}`}>
                    <strong>{displayBriefing.forbiddenAction?.title || formCopy["briefing.forbiddenActionFallback"]}</strong>
                    <LlmParagraphs text={displayBriefing.forbiddenAction?.reason} />
                  </div>
                ) : null}
                {briefingRevealStep >= 4 && displayBriefing.actionOrders?.length ? (
                  <div className={`${styles.refinedListBlock} ${styles.revealBlock}`}>
                    <strong>{formCopy["briefing.actionOrdersLabel"]}</strong>
                    <ul>{displayBriefing.actionOrders.map((item) => <li key={item}>{item}</li>)}</ul>
                  </div>
                ) : null}
                {briefingRevealStep >= 5 && displayBriefing.sevenDayMission?.length ? (
                  <NeoWarRoomAssetImage
                    asset={NEO_PROLOGUE_LION}
                    alt=""
                    className={`${styles.missionSeal} ${styles.revealBlock}`}
                    imageClassName={styles.missionSealImg}
                    sizes="148px"
                    style={{ background: "radial-gradient(circle at 50% 46%, rgba(232, 213, 163, 0.22), rgba(167, 139, 250, 0.1) 46%, transparent 68%)" }}
                  />
                ) : null}
                {briefingRevealStep >= 5 && displayBriefing.sevenDayMission?.length ? (
                  <div className={`${styles.missionGrid} ${styles.revealBlock}`}>
                    <strong>{formCopy["briefing.sevenDayLabel"]}</strong>
                    {displayBriefing.sevenDayMission.map((item, idx, arr) => (
                      <Fragment key={`${item.day}-${item.mission}`}>
                        <article>
                          <span>DAY {item.day}</span>
                          <p>{item.mission}</p>
                        </article>
                        {idx === Math.floor(arr.length / 2) - 1 ? (
                          <NeoWarRoomAssetImage
                            asset={NEO_INTRO_PORTRAIT}
                            alt=""
                            className={styles.missionBust}
                            imageClassName={styles.missionBustImg}
                            sizes="(max-width: 720px) 92vw, 640px"
                            style={{ background: "linear-gradient(180deg, rgba(19, 16, 42, 0.72), rgba(10, 8, 24, 0.86))" }}
                          />
                        ) : null}
                      </Fragment>
                    ))}
                  </div>
                ) : null}
                {briefingRevealStep >= 6 && displayBriefing.realityCheckQuestions?.length ? (
                  <div className={`${styles.realityQuestions} ${styles.revealBlock}`}>
                    <strong>{formCopy["briefing.realityQuestionsLabel"]}</strong>
                    {displayBriefing.realityCheckQuestions.map((item) => (
                      <article key={item.question}>
                        <p>{item.question}</p>
                        <span>{item.whyItMatters}</span>
                      </article>
                    ))}
                  </div>
                ) : null}
                {briefingRevealStep >= 6 && displayBriefing.realityCheckQuestions?.length ? (
                  <NeoWarRoomAssetImage
                    asset={NEO_PROLOGUE_LION}
                    alt=""
                    className={`${styles.missionSeal} ${styles.revealBlock}`}
                    imageClassName={styles.missionSealImg}
                    sizes="148px"
                    style={{ background: "radial-gradient(circle at 50% 46%, rgba(232, 213, 163, 0.22), rgba(167, 139, 250, 0.1) 46%, transparent 68%)" }}
                  />
                ) : null}
                {briefingRevealStep >= 7 && displayBriefing.badge?.description ? (
                  <div className={`${styles.badgeAward} ${styles.revealBlock}`}>
                    <NeoTopicBadge topic={topic} asset={neoBadgeStampAsset} className={styles.badgeAwardImage} />
                    <p>{`${getNeoTopicBadgeName(topic, dialogueLocale)} · ${displayBriefing.badge.description}`}</p>
                  </div>
                ) : null}
                {briefingRevealStep >= 7 && (displayBriefing.tsundereClosing || displayBriefing.nextStepPrompt) ? (
                  <p className={`${styles.nextStepPrompt} ${styles.revealBlock}`}>{displayBriefing.tsundereClosing || displayBriefing.nextStepPrompt}</p>
                ) : null}
              </section>
            ) : null}

            {showRealityPanel && displayBriefing ? (
              <section className={styles.realityCheckPanel} aria-labelledby="neo-reality-check-title">
                <NeoWarRoomAssetImage
                  asset={neoWarRoomAssets.decor.asset1}
                  alt=""
                  sizes="72px"
                  resizeWidth={160}
                  className={`${styles.lionSealFrame} ${styles.panelLionDecor}`.trim()}
                  imageClassName={styles.lionSealImage}
                />
                <div className={styles.realityCheckHeader}>
                  <span>{formCopy["realityPanel.eyebrow"]}</span>
                  <h2 id="neo-reality-check-title">{formCopy["realityPanel.title"]}</h2>
                  <p>{formCopy["realityPanel.subtitle"]}</p>
                </div>

                <div className={styles.realityBriefGrid}>
                  <article>
                    <strong>{formCopy["realityPanel.operationNameLabel"]}</strong>
                    <p>{displayBriefing.operationTitle || formCopy["briefing.fallbackTitle"]}</p>
                  </article>
                  <article>
                    <strong>{displayBriefing.originalStrategy?.title || formCopy["briefing.originalStrategyFallback"]}</strong>
                    <LlmParagraphs text={displayBriefing.originalStrategy?.description} />
                  </article>
                  {displayBriefingMisalignedFlow.description ? (
                    <article>
                      <strong>{displayBriefingMisalignedFlow.title || formCopy["briefing.misalignedFlowFallback"]}</strong>
                      <LlmParagraphs text={displayBriefingMisalignedFlow.description} />
                    </article>
                  ) : displayBriefingRelationStrategy && displayBriefingRelationStrategy.situationRead ? (
                    <article>
                      <strong>{displayBriefingRelationStrategy.title || formCopy["briefing.compatStrategyFallback"]}</strong>
                      <LlmParagraphs text={displayBriefingRelationStrategy.situationRead} />
                    </article>
                  ) : null}
                </div>

                {displayBriefing.realityCheckQuestions?.length ? (
                  <div className={styles.realityQuestionDeck}>
                    <strong>{formCopy["realityPanel.questionsLabel"]}</strong>
                    {displayBriefing.realityCheckQuestions.map((item) => (
                      <article key={item.question}>
                        <p>{item.question}</p>
                        <span>{item.whyItMatters}</span>
                      </article>
                    ))}
                  </div>
                ) : null}

                <div className={styles.realityAnswerGrid}>
                  {realityCheckOptions.map((item) => {
                    const active = selectedRealityChecks.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        className={styles.realityCheckChoice}
                        data-active={active ? "true" : "false"}
                        aria-pressed={active}
                        onClick={() => {
                          setRefineError("");
                          setSelectedRealityChecks((current) =>
                            current.includes(item)
                              ? current.filter((entry) => entry !== item)
                              : [...current, item],
                          );
                        }}
                      >
                        {getNeoRealityCheckLabel(item, dialogueLocale)}
                      </button>
                    );
                  })}
                </div>

                <label className={styles.realityFreeformLabel} htmlFor="neo-reality-freeform">
                  {formCopy["realityPanel.freeformLabel"]}
                  <textarea
                    id="neo-reality-freeform"
                    value={realityFreeform}
                    maxLength={1000}
                    placeholder={formCopy["realityPanel.freeformPlaceholder"]}
                    onChange={(event) => {
                      setRefineError("");
                      setRealityFreeform(event.target.value);
                    }}
                  />
                </label>

                {refineError ? (
                  <aside className={styles.errorPanel} aria-live="assertive">
                    <strong>{formCopy["realityPanel.errorTitle"]}</strong>
                    <p>{refineError}</p>
                  </aside>
                ) : null}

                <button
                  type="button"
                  className={styles.refineButton}
                  disabled={refining}
                  aria-busy={refining}
                  onClick={handleRefineSubmit}
                >
                  <NeoWarRoomAssetImage
                    asset={neoWarRoomAssets.decor.asset1}
                    alt=""
                    sizes="56px"
                    resizeWidth={128}
                    className={styles.refineBadge}
                    imageClassName={styles.lionSealImage}
                  />
                  <span>{refining ? formCopy["realityPanel.submitBusy"] : formCopy["realityPanel.submitIdle"]}</span>
                </button>
              </section>
            ) : null}

            {showRefinedPanel && displayRefinedOrder ? (
              <section className={styles.refinedOrderPanel} aria-labelledby="neo-refined-order-title">
                <NeoWarRoomAssetImage
                  asset={neoWarRoomAssets.decor.asset1}
                  alt=""
                  sizes="72px"
                  resizeWidth={160}
                  className={`${styles.lionSealFrame} ${styles.panelLionDecor}`.trim()}
                  imageClassName={styles.lionSealImage}
                />
                <div className={styles.refinedOrderHeader}>
                  <span>{formCopy["refinedOrder.eyebrow"]}</span>
                  <h2 id="neo-refined-order-title">{displayRefinedOrder.operationTitle || formCopy["refinedOrder.fallbackTitle"]}</h2>
                  {displayRefinedOrder.badge?.name ? <em>{formCopy["refinedOrder.badgePrefix"]} · {displayRefinedOrder.badge.name}</em> : null}
                </div>
                {displayRefinedOrder.neoReview ? <p className={styles.neoOpening}>{displayRefinedOrder.neoReview}</p> : null}
                {displayRefinedOrder.verdict?.statement ? (
                  <div className={styles.verdictBlock}>
                    {displayRefinedOrder.verdict.status ? (
                      <span className={`${styles.verdictChip} ${verdictChipClass(displayRefinedOrder.verdict.status, styles)}`.trim()}>
                        {displayRefinedOrder.verdict.status}
                      </span>
                    ) : null}
                    <p className={styles.verdictStatement}>{displayRefinedOrder.verdict.statement}</p>
                    {displayRefinedOrder.verdictBasis ? (
                      <p className={styles.verdictBasis}>{displayRefinedOrder.verdictBasis}</p>
                    ) : null}
                  </div>
                ) : null}
                {displayRefinedOrder.actionAlternatives?.length ? (
                  <div className={styles.alternativeGrid}>
                    <strong>{formCopy["refinedOrder.alternativesLabel"]}</strong>
                    {displayRefinedOrder.actionAlternatives.map((item, index) => (
                      <article key={`${item.timing}-${item.action}-${index}`}>
                        {item.timing ? <span className={styles.alternativeTiming}>{item.timing}</span> : null}
                        <p className={styles.alternativeAction}>{item.action}</p>
                        {item.rationale ? <p className={styles.alternativeRationale}>{item.rationale}</p> : null}
                      </article>
                    ))}
                  </div>
                ) : null}
                {displayRefinedOrder.peopleToMeet?.length ? (
                  <div className={styles.peopleGrid}>
                    <strong>{formCopy["refinedOrder.peopleLabel"]}</strong>
                    {displayRefinedOrder.peopleToMeet.map((item, index) => (
                      <article key={`${item.role}-${index}`}>
                        <p className={styles.personRole}>{item.role}</p>
                        {item.complementaryEnergy ? <p className={styles.personEnergy}>{item.complementaryEnergy}</p> : null}
                        {item.whereToFind ? <p className={styles.personWhere}>{formCopy["refinedOrder.whereToFindPrefix"]} · {item.whereToFind}</p> : null}
                      </article>
                    ))}
                  </div>
                ) : null}
                {displayRefinedOrder.thirtyDayStrategy?.length ? (
                  <div className={styles.refinedListBlock}>
                    <strong>{formCopy["refinedOrder.thirtyDayLabel"]}</strong>
                    <ul>{displayRefinedOrder.thirtyDayStrategy.map((item) => <li key={item}>{item}</li>)}</ul>
                  </div>
                ) : null}
                <div className={styles.briefingGrid}>
                  <article>
                    <strong>{displayRefinedOrder.forbiddenAction?.title || formCopy["briefing.forbiddenActionFallback"]}</strong>
                    <LlmParagraphs text={displayRefinedOrder.forbiddenAction?.reason} />
                  </article>
                  {displayRefinedOrder.thisWeekFirstStep ? (
                    <article>
                      <strong>{formCopy["refinedOrder.thisWeekLabel"]}</strong>
                      <p>{displayRefinedOrder.thisWeekFirstStep}</p>
                    </article>
                  ) : null}
                </div>
                {displayRefinedOrder.badge?.description ? (
                  <div className={styles.badgeAward}>
                    <NeoTopicBadge topic={topic} asset={neoBadgeStampAsset} className={styles.badgeAwardImage} />
                    <p>{`${getNeoTopicBadgeName(topic, dialogueLocale)} · ${displayRefinedOrder.badge.description}`}</p>
                  </div>
                ) : null}
                {displayRefinedOrder.tsundereClosing ? <NeoFactPunch text={displayRefinedOrder.tsundereClosing} label={formCopy["refinedOrder.closingLabel"]} /> : null}
              </section>
            ) : null}
          </div>

          {!showOperationMapActor ? (
            <NeoSpriteActor
              state={commandSpriteConfig.state || activeActorState}
              variant={commandActorVariant}
              size="medium"
              dialogueOverride={commandDialogueForDisplay}
              sheetFrame={commandActorSheetFrame}
              assetOverride={commandActorAsset}
              talkFrames={commandActorTalkFrames}
              useTalkingPortrait={!displayBriefing && !displayRefinedOrder}
              talking={!displayBriefing && !displayRefinedOrder ? isCommandTyping : commandActorIsTalking}
              talkFrameIntervalMs={NEO_TRANSPARENT_TALK_INTERVAL_MS}
              className={styles.commandActor}
            />
          ) : null}
        </div>
      </form>
      <ExpertStickyCta theme="neo" targetId="neo-operation-command-deck" label={formCopy["launchConfirm.ctaStart"]} price={<span>{paymentSurface === "toss" ? tossCopy.priceLabel : displayConsultPriceLabel || "상담 이용 가격 확인"}</span>} />
      </>
      ) : null}
      {paymentSheet}
    </main>
  );
}
