import { createHttpError, handleRouteError, json, methodNotAllowed } from "../lib/http.js";
import { isAuthDbInfraError, requireAuth } from "../lib/auth.js";
import { savePalmAnalysis, readPaidPalmAnalysis } from '../lib/palm-result-delivery.js';
import palmMapEngine from "../../lib/palm/palm-map-engine.js";
import bothHandsComparisonLib from "../../lib/palm/both-hands-comparison.js";
import {
  analyzeHandWithGeminiVision,
  buildPalmDeepConsult,
  clientHandSide,
  compareHandSides,
  majorLineDetectedCount,
  resolveAnalysisMode,
  visionToSideAnalysis,
} from "../lib/palm-vision.js";
import { palmCopy } from "../lib/palm-locale-copy.js";
import { readBoundedText } from "../lib/request-body.js";

const { analyzePalmHandInput, applySafetyExpressionFilter } = palmMapEngine;
const { buildBothHandsComparison } = bothHandsComparisonLib;

// 이미지 2장이 base64 로 오므로 본문이 크다. 상한이 없으면 무제한 메모리 유입 경로가 된다.
// 클라이언트 상한(파일당 25MB) × 2 를 base64 팽창(4/3)까지 감안한 값.
const MAX_REQUEST_BODY_BYTES = 72 * 1024 * 1024;

function normalizeDominantHand(value) {
  const lowered = String(value || "").trim().toLowerCase();
  if (lowered === "left" || lowered === "right" || lowered === "both") return lowered;
  return null;
}

function normalizeAnalysisPurpose(value) {
  const lowered = String(value || "").trim().toLowerCase();
  if (lowered === "overall") return "general";
  if (["general", "love", "wealth", "career", "personality", "relationship"].includes(lowered)) return lowered;
  return null;
}

function toObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}

function toCandidateArray(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item && typeof item === "object");
}

function hasMeaningfulInput(sideData) {
  return Boolean(sideData.image || sideData.landmarks || sideData.candidates.length > 0);
}

function hasImage(sideData) {
  return typeof sideData?.image === "string" && sideData.image.length > 32;
}

/**
 * 본문 크기 상한을 건 JSON 리더.
 * 이미지 2장의 기존 72 MiB 상한을 공용 JSON 상한과 별도로 유지한다.
 */
export const readPalmJson = request => readJsonWithLimit(request, MAX_REQUEST_BODY_BYTES);
async function readJsonWithLimit(request, maxBytes) {
  const copy = palmCopy();
  let text;
  try {
    text = await readBoundedText(request, maxBytes);
  } catch (error) {
    if (error?.code !== "REQUEST_BODY_TOO_LARGE") throw error;
    throw createHttpError(413, copy.imageTooLarge, { code: "IMAGE_TOO_LARGE" });
  }
  if (!text.trim()) return {};

  try {
    return JSON.parse(text);
  } catch (e) {
    throw createHttpError(400, copy.invalidJson, { code: "INVALID_JSON" });
  }
}

/**
 * 인증 게이트.
 * 🔴 DB 일시 장애를 확정 401 로 세탁하지 않는다 — 로그인 유저가 게스트로 강등되면
 *    결제/이용권 경로가 통째로 어긋난다. 인프라 오류는 503 으로 표면화한다.
 */
async function requirePalmAuth(request, env) {
  try {
    return await requireAuth(request, env);
  } catch (error) {
    if (isAuthDbInfraError(error)) {
      throw createHttpError(503, palmCopy().authUnavailable, {
        code: "AUTH_TEMPORARILY_UNAVAILABLE",
      });
    }
    throw createHttpError(401, palmCopy().loginRequired, { code: "LOGIN_REQUIRED" });
  }
}

function toSide(payload, side) {
  return {
    image: side === "left" ? payload.leftPalmImage : payload.rightPalmImage,
    landmarks: side === "left" ? payload.leftHandLandmarks : payload.rightHandLandmarks,
    candidates: side === "left" ? payload.leftLineCandidates : payload.rightLineCandidates,
    quality: side === "left" ? payload.leftImageQuality : payload.rightImageQuality,
    handedness: side === "left" ? payload.leftHandedness : payload.rightHandedness,
  };
}

// 판독은 올린 칸 기준으로 그대로 두고, 다른 손처럼 보였다는 사실만 알린다.
function handSideMismatchWarning(check) {
  const copy = palmCopy();
  return copy.handSideMismatch(copy.hand[check.declared], copy.hand[check.vision]);
}

function isEnoughQuality(recognition) {
  const q = recognition?.imageQuality || {};
  return Boolean(
    recognition?.palmDetected &&
      q.brightness !== "dark" &&
      q.sharpness !== "blurry" &&
      q.contrast !== "low" &&
      Number(q.palmCoverage || 0) >= 0.42,
  );
}

function pickRepresentativeImageQuality(analyses) {
  const hasPalm = analyses.some((a) => a?.recognitionData?.palmDetected);
  const preferred =
    analyses.find((a) => isEnoughQuality(a.recognitionData)) ||
    analyses.find((a) => a?.recognitionData?.palmDetected) ||
    analyses[0];
  const q = preferred?.recognitionData?.imageQuality || {};
  const warnings = [];
  for (let i = 0; i < analyses.length; i += 1) {
    const list = analyses[i]?.recognitionData?.extraction?.warnings;
    if (Array.isArray(list)) warnings.push(...list.map((w) => String(w)));
    const check = analyses[i]?.recognitionData?.handSideCheck;
    if (check?.status === "mismatch") warnings.push(handSideMismatchWarning(check));
  }

  return {
    isPalmDetected: hasPalm,
    handSide: analyses.length === 2 ? "unknown" : analyses[0]?.side || "unknown",
    brightness: q.brightness || "normal",
    sharpness: q.sharpness || "normal",
    palmCoverage: Number(q.palmCoverage || 0),
    rotation: Number(q.rotation || 0),
    warnings,
  };
}

function buildCanonical(params) {
  const canonical = {
    reportType: "palm-reading",
    profile: {
      dominantHand: params.dominantHand,
      analysisPurpose: params.analysisPurpose,
    },
    handContext: {
      uploadedHands: params.uploadedHands,
      leftHandRole: params.leftHandRole,
      rightHandRole: params.rightHandRole,
      interpretationBasis: {
        innateMeaning: "타고난 기질, 잠재력, 본래 성향, 무의식적 패턴",
        acquiredMeaning: "현재의 성향, 후천적 변화, 사회적 자아, 현재 삶의 흐름",
        mixedMeaning: "선천성과 후천성이 함께 반영된 손",
      },
    },
    imageQuality: params.imageQuality,
    leftHandReading: params.leftHandReading,
    rightHandReading: params.rightHandReading,
    bothHandsComparison: params.bothHandsComparison,
    specialPatterns: params.specialPatterns,
    validation: {
      hasPalm: false,
      hasEnoughQuality: false,
      hasMajorLines: false,
      missingFields: [],
    },
  };

  const missingFields = [];
  const hasPalm = canonical.handContext.uploadedHands.length > 0 && canonical.imageQuality.isPalmDetected === true;
  if (!hasPalm) missingFields.push("handContext.uploadedHands");

  const hasLeftMajor =
    canonical.leftHandReading?.majorLines?.lifeLine?.detected ||
    canonical.leftHandReading?.majorLines?.headLine?.detected ||
    canonical.leftHandReading?.majorLines?.heartLine?.detected ||
    canonical.leftHandReading?.majorLines?.fateLine?.detected ||
    false;

  const hasRightMajor =
    canonical.rightHandReading?.majorLines?.lifeLine?.detected ||
    canonical.rightHandReading?.majorLines?.headLine?.detected ||
    canonical.rightHandReading?.majorLines?.heartLine?.detected ||
    canonical.rightHandReading?.majorLines?.fateLine?.detected ||
    false;

  const hasMajorLines = hasLeftMajor || hasRightMajor;
  if (!hasMajorLines) missingFields.push("majorLines");

  const qualityByImage =
    canonical.imageQuality.isPalmDetected &&
    canonical.imageQuality.sharpness !== "blurry" &&
    canonical.imageQuality.brightness !== "dark" &&
    canonical.imageQuality.palmCoverage >= 0.42;

  // 손바닥 판정 없이 선만 있는 경우는 품질 충족이 아니다.
  const hasEnoughQuality = hasPalm && (qualityByImage || hasMajorLines);

  if (!canonical.imageQuality.isPalmDetected) missingFields.push("imageQuality.isPalmDetected");
  if (!hasMajorLines && canonical.imageQuality.palmCoverage < 0.42) {
    missingFields.push("imageQuality.palmCoverage");
  }

  canonical.validation = {
    hasPalm,
    hasEnoughQuality,
    hasMajorLines,
    missingFields,
  };

  return canonical;
}

export async function handlePalmRoutes(request, env, native) {
  if (request.method === 'GET' && new URL(request.url).pathname.endsWith('/result')) {
    try {
      const auth = await requirePalmAuth(request, env);
      const params = new URL(request.url).searchParams;
      return json(await readPaidPalmAnalysis(env, auth.userId, params.get('requestId') || '', params.get('accessMethod') || ''));
    } catch (error) { return handleRouteError(error, { request, env }); }
  }
  if (request.method.toUpperCase() !== "POST") {
    return methodNotAllowed();
  }

  const trace = {
    route: "palm",
    method: request.method,
  };

  try {
    // 🔴 인증 필수. 이 라우트는 Gemini Vision(사진 최대 2장)을 태우는 유료 경로라,
    //    무인증이면 무제한 무과금 비용 경로가 된다.
    const auth = native?.auth || await requirePalmAuth(request, env);

    const body = native?.body || await readPalmJson(request);
    const copy = palmCopy();

    const payload = {
      leftPalmImage: body.leftPalmImage ?? null,
      rightPalmImage: body.rightPalmImage ?? null,
      leftHandLandmarks: toObject(body.leftHandLandmarks),
      rightHandLandmarks: toObject(body.rightHandLandmarks),
      leftLineCandidates: toCandidateArray(body.leftLineCandidates),
      rightLineCandidates: toCandidateArray(body.rightLineCandidates),
      leftImageQuality: toObject(body.leftImageQuality),
      rightImageQuality: toObject(body.rightImageQuality),
      leftHandedness: toObject(body.leftHandedness),
      rightHandedness: toObject(body.rightHandedness),
      dominantHand: normalizeDominantHand(body.dominantHand),
      analysisPurpose: normalizeAnalysisPurpose(body.analysisPurpose),
    };

    if (!payload.dominantHand) {
      throw createHttpError(400, copy.missingDominantHand, { code: "MISSING_DOMINANT_HAND" });
    }
    if (!payload.analysisPurpose) {
      throw createHttpError(400, copy.missingAnalysisPurpose, { code: "MISSING_ANALYSIS_PURPOSE" });
    }
    // 본문은 저장본(GET /result)으로만 전달되므로 저장 키가 없으면 비전 호출 전에 거절한다.
    if (typeof body.requestId !== "string" || body.requestId.length < 8 || body.requestId.length > 120) {
      throw createHttpError(422, copy.requestIdRequired, { code: "REQUEST_ID_REQUIRED" });
    }

    const leftInput = toSide(payload, "left");
    const rightInput = toSide(payload, "right");

    if (!hasMeaningfulInput(leftInput) && !hasMeaningfulInput(rightInput)) {
      throw createHttpError(400, copy.missingImage, {
        code: "MISSING_IMAGE",
      });
    }

    // 결정론 엔진(선 후보 기반). Gemini 가 실패했을 때의 degrade 대상이자
    // 오버레이 좌표(overlayPaths)의 공급원이다 — Gemini 는 좌표를 주지 않는다.
    const runLocalEngine = (side, input) =>
      analyzePalmHandInput({
        uploadedHandSide: side,
        dominantHand: payload.dominantHand,
        analysisPurpose: payload.analysisPurpose,
        rawImage: input.image,
        imageQuality: input.quality,
        handLandmarks: input.landmarks,
        lineCandidates: input.candidates,
      });

    // 이미지가 있는 손은 Gemini Vision 으로 판독한다. 양손이면 병렬.
    // 실패는 null 로 떨어진다(모듈 내부에서 로깅). 이미지가 있는 손은 비전 없이 전달하지 않는다 —
    // 결정론 엔진은 좌표·보조 데이터만 맡고, 비전 장애는 아래에서 재시도 가능한 503 으로 알린다.
    const [leftVision, rightVision] = await Promise.all([
      hasImage(leftInput)
        ? analyzeHandWithGeminiVision(env, leftInput.image, "left", payload.analysisPurpose, trace)
        : Promise.resolve(null),
      hasImage(rightInput)
        ? analyzeHandWithGeminiVision(env, rightInput.image, "right", payload.analysisPurpose, trace)
        : Promise.resolve(null),
    ]);

    const buildSideAnalysis = (side, input, vision) => {
      if (!hasMeaningfulInput(input)) return null;

      const local = runLocalEngine(side, input);
      const visionSide = visionToSideAnalysis(vision, side);
      const handSideCheck = compareHandSides(side, vision?.imageQuality?.observedHandSide || "unknown", clientHandSide(input.handedness));

      // Gemini 가 "손이 아니다"라고 명시적으로 판정하면 그 판정을 존중한다.
      // 결정론 엔진은 조작 랜드마크만으로도 palmDetected 를 내주기 때문에,
      // 이걸 안 막으면 손이 아닌 사진에도 판독이 나온다.
      const visionRejected = Boolean(vision) && vision.palmDetected === false;
      // 사진은 왔는데 비전이 답을 못 줬다(장애·JSON 파싱 실패). "손이 아니다"와 다르다.
      const visionFailed = hasImage(input) && !vision;

      // Gemini 판독 성공 → Gemini 를 본문으로, 로컬 엔진은 좌표/보조 데이터로 사용.
      if (visionSide?.palmDetected) {
        return {
          side,
          source: "gemini",
          handReading: visionSide.handReading,
          recognitionData: {
            ...visionSide.recognitionData,
            handSideCheck,
            extraction: local?.recognitionData?.extraction || null,
            sections: local?.recognitionData?.sections || [],
          },
          overlayPaths: local?.overlayPaths || null,
          hasMajorDetected: majorLineDetectedCount(visionSide.handReading) > 0,
          handRole: local?.handRole || "unknown",
          purposeAnalysis: visionSide.purposeAnalysis,
          specialMarks: visionSide.specialMarks,
          qualityScore: visionSide.qualityScore,
          notPalmReason: "",
          visionFailed: false,
        };
      }

      return {
        side,
        source: visionRejected ? "vision-rejected" : "local",
        handReading: local.handReading,
        recognitionData: visionRejected
          ? { ...local.recognitionData, palmDetected: false, handSideCheck }
          : { ...local.recognitionData, handSideCheck },
        overlayPaths: local.overlayPaths,
        hasMajorDetected: visionRejected ? false : local.hasMajorDetected,
        handRole: local.handRole,
        purposeAnalysis: null,
        specialMarks: [],
        qualityScore: 0,
        notPalmReason: visionRejected ? String(vision.notPalmReason || "") : "",
        visionFailed,
      };
    };

    const analyses = [
      buildSideAnalysis("left", leftInput, leftVision),
      buildSideAnalysis("right", rightInput, rightVision),
    ].filter(Boolean);

    const palmDetectedAny = analyses.some((a) => a?.recognitionData?.palmDetected);
    if (!palmDetectedAny && analyses.some((a) => a.visionFailed)) {
      // 모델 장애를 "손바닥 인식 실패"로 보여 주면 멀쩡한 사진을 다시 찍게 만든다.
      return json(
        {
          ok: false,
          code: "PALM_VISION_UNAVAILABLE",
          retryable: true,
          error: copy.visionUnavailable,
        },
        { status: 503 },
      );
    }
    // 한쪽 사진만 손바닥이 아니어도 막는다. 안 막으면 그 칸이 결정론 엔진 판독으로 채워져
    // 손이 아닌 사진이 결과에 들어간다. 판독 저장·결제 전이라 다시 올리면 된다.
    const rejectedSide = palmDetectedAny ? analyses.find((a) => a.source === "vision-rejected") : null;
    if (!palmDetectedAny || rejectedSide) {
      // Gemini 가 이유를 말해줬으면 그대로 전달한다("손이 아닌 사진입니다" 등).
      // 종전에는 어떤 경우든 "손바닥 인식에 실패했습니다" 하나뿐이라 사용자가
      // 무엇을 고쳐야 하는지 알 수 없었다.
      const modelReason = (rejectedSide ? [rejectedSide] : analyses).map((a) => a.notPalmReason).find((reason) => reason) || "";
      const visionReason = rejectedSide
        ? `${copy.rejectedSlot(copy.hand[rejectedSide.side])} ${modelReason || copy.rejectedSlotFallback}`
        : modelReason;
      return json(
        {
          ok: false,
          code: "PALM_NOT_DETECTED",
          reasonCode: "NO_PALM",
          error: visionReason || copy.palmNotDetected,
          reason: visionReason,
          checks: analyses.map((item) => ({
            side: item.side,
            source: item.source,
            isPalmDetected: item?.recognitionData?.palmDetected,
            warnings: item?.recognitionData?.extraction?.warnings || [],
          })),
        },
        { status: 422 },
      );
    }

    // 선 근거는 coverage 를 모를 때만 품질을 대신한다. 판독이 손바닥이 절반 넘게
    // 가려졌다고(0.42 미만) 답했으면 선 몇 개가 잡혔다고 넘기지 않는다.
    const hasLineEvidence = (a) => {
      const coverage = a?.recognitionData?.imageQuality?.palmCoverage;
      return a.hasMajorDetected && !(a.source === "gemini" && typeof coverage === "number" && coverage < 0.42);
    };
    if (!analyses.some((a) => isEnoughQuality(a.recognitionData) || hasLineEvidence(a))) {
      return json(
        {
          ok: false,
          code: "IMAGE_QUALITY_LOW",
          reasonCode: "LOW_CONFIDENCE",
          error: copy.imageQualityLow,
          checks: analyses.map((item) => ({
            side: item.side,
            brightness: item?.recognitionData?.imageQuality?.brightness,
            sharpness: item?.recognitionData?.imageQuality?.sharpness,
            palmCoverage: item?.recognitionData?.imageQuality?.palmCoverage,
            warnings: item?.recognitionData?.extraction?.warnings || [],
          })),
        },
        { status: 423 },
      );
    }

    const uploadedHands = analyses.map((a) => a.side);
    const leftAnalysis = analyses.find((a) => a.side === "left") || null;
    const rightAnalysis = analyses.find((a) => a.side === "right") || null;

    const leftHandReading = leftAnalysis?.handReading || null;
    const rightHandReading = rightAnalysis?.handReading || null;

    const imageQuality = pickRepresentativeImageQuality(analyses);
    const bothHandsComparison = buildBothHandsComparison({
      uploadedHands,
      dominantHand: payload.dominantHand,
      leftHandRole: leftAnalysis?.handRole || "unknown",
      rightHandRole: rightAnalysis?.handRole || "unknown",
      leftHandReading,
      rightHandReading,
    });

    const primarySide = uploadedHands[0] || "right";
    const primaryRecognition = analyses.find((a) => a.side === primarySide)?.recognitionData || analyses[0]?.recognitionData || null;

    const patternByCode = new Map();
    const mergePattern = (item, labelKey) => {
      if (!item || typeof item !== "object") return;
      const code = String(item.code || "").trim();
      if (!code) return;
      const confidence = Number(item.confidence || 0);
      const prev = patternByCode.get(code);
      if (prev && Number(prev.confidence || 0) >= confidence) return;
      patternByCode.set(code, {
        code,
        label: String(item[labelKey] || item.label || item.labelKo || code),
        detected: true,
        confidence: Number.isFinite(confidence) ? confidence : 0,
        summary: String(item.summary || ""),
        location: String(item.location || ""),
      });
    };

    for (const analysis of analyses) {
      for (const item of analysis?.recognitionData?.specialPatterns?.detected || []) {
        mergePattern(item, "label");
      }
      // Gemini 가 본 문양(십자문·삼각문·별문·섬문·사각문·격자문).
      // palm-vision 에서 detected!==true 또는 confidence<=0 인 항목은 이미 걸러져 온다.
      for (const item of analysis?.specialMarks || []) {
        mergePattern(item, "labelKo");
      }
    }

    const specialPatterns = {
      detected: Array.from(patternByCode.values()),
      summary:
        patternByCode.size > 0
          ? Array.from(patternByCode.values())
              .map((item) => String(item.label || item.code))
              .join(", ")
          : "특수 손금은 이번 분석에서 명확히 감지되지 않았습니다.",
    };

    const canonical = buildCanonical({
      dominantHand: payload.dominantHand,
      analysisPurpose: payload.analysisPurpose,
      uploadedHands,
      leftHandRole: leftAnalysis?.handRole || "unknown",
      rightHandRole: rightAnalysis?.handRole || "unknown",
      imageQuality,
      leftHandReading,
      rightHandReading,
      bothHandsComparison,
      specialPatterns,
    });

    const overlayPathsBySide = {
      left: leftAnalysis?.overlayPaths || null,
      right: rightAnalysis?.overlayPaths || null,
    };

    const overlayPaths = overlayPathsBySide[primarySide] || leftAnalysis?.overlayPaths || rightAnalysis?.overlayPaths || null;

    const recognitionData = {
      primarySide,
      primary: primaryRecognition,
      bySide: {
        left: leftAnalysis?.recognitionData || null,
        right: rightAnalysis?.recognitionData || null,
      },
    };

    const resultSections = Array.isArray(primaryRecognition?.sections) ? primaryRecognition.sections : [];

    const usedVision = analyses.some((a) => a.source === "gemini");
    const primaryAnalysis = analyses.find((a) => a.side === primarySide) || analyses[0] || null;
    const qualityScore = Math.max(0, ...analyses.map((a) => Number(a.qualityScore) || 0));
    const mode = resolveAnalysisMode({
      palmDetected: true,
      qualityScore: qualityScore || (canonical.validation.hasEnoughQuality ? 0.62 : 0.45),
      majorLineCount: Math.max(
        majorLineDetectedCount(leftHandReading),
        majorLineDetectedCount(rightHandReading),
      ),
    });

    // 심층 해석. 구 palm-reading-ai-consult(별도 5,000원 과금)가 하던 일을 기본 분석에 통합했다.
    // 해석 실패는 결제 전 503으로 알린다. 빈 해설로 결제 단계에 진입시키지 않는다.
    //    해석이 비면 클라이언트가 기존 로컬 템플릿으로 폴백하므로 화면이 비지 않는다.
    const deepConsult = await buildPalmDeepConsult(
      env,
      {
        analysisPurpose: payload.analysisPurpose,
        dominantHand: payload.dominantHand,
        uploadedHands,
        leftHandRole: leftAnalysis?.handRole || "unknown",
        rightHandRole: rightAnalysis?.handRole || "unknown",
        mode,
        qualityScore,
        leftHandReading,
        rightHandReading,
        bothHandsComparison,
        specialMarks: specialPatterns.detected,
        missingData: canonical.validation.missingFields,
      },
      trace,
    ).catch((error) => {
      console.warn("[palm] deep consult threw", { message: error?.message });
      return null;
    });

    // 안전 표현 필터를 LLM 산출물에도 적용한다(수명/질병 단정 등).
    // 결정론 엔진 텍스트에만 걸려 있던 가드를 Gemini 문장에도 동일하게 건다.
    const consultText = deepConsult?.text ? applySafetyExpressionFilter(deepConsult.text) : "";

    const purposeAnalysis = primaryAnalysis?.purposeAnalysis
      || analyses.find((a) => a.purposeAnalysis)?.purposeAnalysis
      || null;

    if ((hasImage(leftInput) || hasImage(rightInput)) && (!usedVision || !consultText)) {
      return json({ ok: false, code: 'PALM_INTERPRETATION_INCOMPLETE', retryable: true, error: copy.interpretationIncomplete }, { status: 503 });
    }
    const result = {
      ...canonical,
      interpretation: consultText
        ? {
            oneLiner: "",
            focusSummary: "",
            sections: [],
            cards: [],
            consultText,
            policy: {
              imageDirectVisionUsed: usedVision,
              provider: deepConsult?.provider || "",
              // 2026-12-17 2-5b: 알아봐 주기 먼저(answer-voice-v6)로 쓴 해석에만 남는다.
              ...(deepConsult?.answerVoice ? { answerVoice: deepConsult.answerVoice } : {}),
            },
          }
        : null,
      purposeAnalysis,
      overlayPaths,
      overlayPathsBySide,
      recognitionData,
      specialPatterns,
      resultSections,
      missingData: canonical.validation.missingFields,
      warnings: imageQuality.warnings || [],
      mode,
      visionUsed: usedVision,
      qualityScore,
    };
    // 🔴 결제 전 응답에는 판독·해석 본문을 싣지 않는다. 본문은 결제 확인 뒤 GET /result 로만 나간다.
    const saved = await savePalmAnalysis(env, auth.userId, body.requestId, result, deepConsult?.rawText || "", native?.intentId);
    return json({
      requestId: saved.requestId,
      analysisSaved: saved.analysisSaved === true,
      mode: saved.mode,
      validation: { hasPalm: saved.validation?.hasPalm === true },
    });
  } catch (error) {
    return handleRouteError(error, { request, env, trace });
  }
}
