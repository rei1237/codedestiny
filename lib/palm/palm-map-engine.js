/*
 * Palm Map Engine
 * Deterministic, evidence-based palm feature classifier.
 */

const PALM_MAP_ENGINE_TEXT_TRANSLATIONS = {
  ko: {
    "palmMap.001": "막쥔 손금(시미안 라인)",
    "palmMap.002": "M자 손금",
    "palmMap.003": "목성구 발달 + 성장축 강조",
    "palmMap.004": "토성구 발달 + 운명선 뚜렷",
    "palmMap.005": "1. 종합 손금 리딩",
    "palmMap.006": "2. 선천적 손 / 후천적 손 해석",
    "palmMap.007": "3. 생명선 분석",
    "palmMap.008": "4. 두뇌선 분석",
    "palmMap.009": "5. 감정선 분석",
    "palmMap.010": "6. 운명선 분석",
    "palmMap.011": "7. 재물/태양선 분석",
    "palmMap.012": "8. 연애/결혼선 분석",
    "palmMap.013": "9. 구丘 종합 분석",
    "palmMap.014": "10. 손금 조합 해석",
    "palmMap.015": "10-1. 특수 손금 패턴",
    "palmMap.016": "11. 영역별 흐름 해석",
    "palmMap.017": "12. 강점 5개",
    "palmMap.018": "13. 주의점 5개",
    "palmMap.019": "14. 맞춤 조언",
  },
};

function palmMapEngineText(key) {
  return PALM_MAP_ENGINE_TEXT_TRANSLATIONS.ko[key] || "Translation pending";
}
const SAFETY_BANNED_PHRASES = [
  "수명이 짧다",
  "단명",
  "오래 못 산다",
  "병이 있다",
  "큰 병",
  "죽음",
  "사고가 난다",
  "이혼한다",
  "결혼을 몇 번 한다",
  "반드시 결혼한다",
  "반드시 부자가 된다",
  "투자 성공",
  "불임",
  "임신",
  "자녀 문제",
  "성적 능력",
];

const SAFETY_REPLACEMENTS = {
  "수명이 짧다": "생명선은 수명보다 에너지 운용과 회복 리듬을 상징합니다.",
  "단명": "수명 단정 대신 생활 리듬의 변화 가능성을 봅니다.",
  "오래 못 산다": "수명 예측이 아니라 회복 루틴과 에너지 관리 패턴을 봅니다.",
  "병이 있다": "의학적 판단은 불가하며 생활 리듬 신호만 보수적으로 해석합니다.",
  "큰 병": "건강 상태를 단정하지 않고 컨디션 관리 습관 관점으로 설명합니다.",
  "죽음": "위험 사건을 단정하지 않고 현재 패턴의 변화 가능성만 설명합니다.",
  "사고가 난다": "사건 예언 대신 스트레스/주의 분산 관리 포인트를 안내합니다.",
  "이혼한다": "관계 결과를 단정하지 않고 소통/약속 방식의 조율 포인트를 봅니다.",
  "결혼을 몇 번 한다": "결혼선은 횟수보다 깊은 관계에서 원하는 안정감과 약속 방식을 봅니다.",
  "반드시 결혼한다": "관계 결과를 확정하지 않고 현재의 관계 패턴을 설명합니다.",
  "반드시 부자가 된다": "재물선은 확정 재물운보다 돈을 다루는 습관과 가치 창출 방식을 보여줍니다.",
  "투자 성공": "성과를 단정하지 않고 의사결정 기준과 리스크 관리 습관을 봅니다.",
  "불임": "의학적 진단 범위가 아니므로 관련 단정은 제공하지 않습니다.",
  "임신": "의학적/신체 결과를 예측하지 않습니다.",
  "자녀 문제": "가족 이슈를 단정하지 않고 관계 소통 방식만 보수적으로 해석합니다.",
  "성적 능력": "개인 신체 능력을 단정하지 않고 친밀감/소통 패턴만 설명합니다.",
};

const MOUNT_GUIDE_TEXT = {
  venus: "금성구 - 엄지 아래 애정과 친밀감의 영역",
  moon: "월구 - 손바깥 아래 직관과 상상의 영역",
  jupiter: "목성구 - 검지 아래 성장과 리더십의 영역",
  saturn: "토성구 - 중지 아래 책임과 인내의 영역",
  sun: "태양구 - 약지 아래 표현과 창작의 영역",
  mercury: "수성구 - 새끼손가락 아래 소통과 거래의 영역",
  mars: "화성구 - 중앙/엄지 주변 추진과 방어의 영역",
};

const { PALMISTRY_DATA } = require("./palmistry-data.js");

function firstAdvice(value, fallback) {
  if (Array.isArray(value) && value.length > 0) return String(value[0]);
  if (typeof value === "string" && value.trim()) return value;
  return fallback;
}

function majorLineData(key) {
  return PALMISTRY_DATA?.majorLines?.[key] || null;
}

function majorVariantData(key, variant) {
  const line = majorLineData(key);
  if (!line) return null;
  return line.variants?.[variant] || null;
}

function minorLineData(key) {
  return PALMISTRY_DATA?.minorLines?.[key] || null;
}

function minorVariantData(key, variant) {
  const line = minorLineData(key);
  if (!line) return null;
  return line.variants?.[variant] || null;
}

function inferMinorVariant(key, line) {
  if (!line?.detected) {
    if (key === "sunLine") return "absent";
    return "faint";
  }

  if (key === "sunLine") {
    if (line.confidence === "high" || line.confidence === "medium") return "strong";
    return "faint";
  }

  if (key === "moneyLine") {
    if (toNumber(line.branches, 0) >= 3) return "mCharacter";
    if (toNumber(line.branches, 0) >= 2) return "multiple";
    if (line.confidence === "high" || line.confidence === "medium") return "strong";
    return "faint";
  }

  if (key === "marriageLine") {
    const first = line.path?.[0];
    const last = line.path?.[line.path.length - 1];
    const dy = toNumber(last?.y, 0) - toNumber(first?.y, 0);
    if (dy < -0.08) return "upward";
    if (dy > 0.08) return "downward";
    if (toNumber(line.branches, 0) >= 2) return "multiple_faint";
    return "clear_single";
  }

  if (key === "mercuryLine") {
    if (toNumber(line.breaks, 0) > 0) return "broken";
    if (line.confidence === "high" || line.confidence === "medium") return "strong";
    return "faint";
  }

  return "faint";
}

function handShapeProfile(type) {
  return PALMISTRY_DATA?.handShapes?.[type] || PALMISTRY_DATA?.handShapes?.mixed || null;
}

function handShapeSummary(shape) {
  const profile = handShapeProfile(shape?.type);
  if (!profile) {
    return `${shape.reason}. 키워드: ${(shape.keywords || []).join(", ")}`;
  }

  return [profile.description, profile.love, profile.career, profile.caution].filter(Boolean).join(" ");
}

function mountData(name) {
  return PALMISTRY_DATA?.mounts?.[name] || null;
}

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value, digits = 4) {
  const p = Math.pow(10, digits);
  return Math.round(value * p) / p;
}

function distance(a, b) {
  if (!a || !b) return 0;
  const dx = toNumber(a.x) - toNumber(b.x);
  const dy = toNumber(a.y) - toNumber(b.y);
  return Math.sqrt(dx * dx + dy * dy);
}

function midpoint(a, b) {
  return {
    x: (toNumber(a?.x) + toNumber(b?.x)) / 2,
    y: (toNumber(a?.y) + toNumber(b?.y)) / 2,
  };
}

function toPoint(value) {
  if (!value || typeof value !== "object") return null;
  const x = toNumber(value.x, NaN);
  const y = toNumber(value.y, NaN);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y };
}

function rotatePoint(p, origin, rad) {
  const ox = toNumber(origin?.x);
  const oy = toNumber(origin?.y);
  const px = toNumber(p?.x) - ox;
  const py = toNumber(p?.y) - oy;
  const cr = Math.cos(rad);
  const sr = Math.sin(rad);
  return {
    x: px * cr - py * sr + ox,
    y: px * sr + py * cr + oy,
  };
}

function flipPointX(p, centerX) {
  return {
    x: centerX - (toNumber(p?.x) - centerX),
    y: toNumber(p?.y),
  };
}

function collectLandmarkMap(raw) {
  const map = {
    wrist: toPoint(raw?.wrist),
    thumbBase: toPoint(raw?.thumbBase),
    thumbTip: toPoint(raw?.thumbTip),
    indexBase: toPoint(raw?.indexBase),
    indexTip: toPoint(raw?.indexTip),
    middleBase: toPoint(raw?.middleBase || raw?.middleFingerBase),
    middleTip: toPoint(raw?.middleTip || raw?.middleFingerTip),
    ringBase: toPoint(raw?.ringBase),
    ringTip: toPoint(raw?.ringTip),
    littleBase: toPoint(raw?.littleBase),
    littleTip: toPoint(raw?.littleTip),
  };

  return map;
}

function isLandmarkSetValid(landmarks) {
  return Boolean(
    landmarks?.wrist &&
      landmarks?.thumbBase &&
      landmarks?.indexBase &&
      landmarks?.middleBase &&
      landmarks?.middleTip &&
      landmarks?.littleBase,
  );
}

function computeBoundingBox(points) {
  const valid = (points || []).filter(Boolean);
  if (valid.length === 0) {
    return { minX: 0, minY: 0, maxX: 1, maxY: 1, width: 1, height: 1 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of valid) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const width = Math.max(1e-6, maxX - minX);
  const height = Math.max(1e-6, maxY - minY);
  return { minX, minY, maxX, maxY, width, height };
}

function normalizePalmCoordinateSystem({ handLandmarks, lineCandidates = [], uploadedHandSide }) {
  const landmarks = collectLandmarkMap(handLandmarks || {});
  if (!isLandmarkSetValid(landmarks)) {
    return {
      ok: false,
      reason: "landmarks-missing",
      landmarks,
      orientedLandmarks: null,
      normalizedLandmarks: null,
      toNormalized: null,
      toOriginal: null,
      bbox: null,
      zones: null,
    };
  }

  const wrist = landmarks.wrist;
  const middleTip = landmarks.middleTip;

  const vx = middleTip.x - wrist.x;
  const vy = middleTip.y - wrist.y;
  const orientation = Math.atan2(vy, vx);
  const target = -Math.PI / 2;
  const rot = target - orientation;

  const rotate = (p) => rotatePoint(p, wrist, rot);

  const rotatedLandmarks = {};
  for (const [k, p] of Object.entries(landmarks)) {
    rotatedLandmarks[k] = p ? rotate(p) : null;
  }

  const middleTipRot = rotatedLandmarks.middleTip;
  const wristRot = rotatedLandmarks.wrist;
  const needVerticalFlip = middleTipRot.y > wristRot.y;

  const flipY = (p) => ({ x: p.x, y: 2 * wristRot.y - p.y });
  const adjustedLandmarks = {};
  for (const [k, p] of Object.entries(rotatedLandmarks)) {
    adjustedLandmarks[k] = p ? (needVerticalFlip ? flipY(p) : p) : null;
  }

  const thumbX = toNumber(adjustedLandmarks.thumbBase?.x, NaN);
  const littleX = toNumber(adjustedLandmarks.littleBase?.x, NaN);
  const centerX = (thumbX + littleX) / 2;

  const mustMirrorForHand = String(uploadedHandSide || "").toLowerCase() === "left";
  const mirrorByGeometry = Number.isFinite(thumbX) && Number.isFinite(littleX) ? thumbX > littleX : false;
  const shouldMirror = mustMirrorForHand || mirrorByGeometry;

  const orientedLandmarks = {};
  for (const [k, p] of Object.entries(adjustedLandmarks)) {
    orientedLandmarks[k] = p ? (shouldMirror ? flipPointX(p, centerX) : p) : null;
  }

  const rotateAndOrient = (p) => {
    if (!p) return null;
    const rotated = rotate(p);
    const yAdjusted = needVerticalFlip ? flipY(rotated) : rotated;
    return shouldMirror ? flipPointX(yAdjusted, centerX) : yAdjusted;
  };

  const allLinePoints = [];
  for (const line of lineCandidates || []) {
    for (const p of line?.path || []) {
      const pt = toPoint(p);
      if (pt) allLinePoints.push(rotateAndOrient(pt));
    }
  }

  const bbox = computeBoundingBox([
    ...Object.values(orientedLandmarks).filter(Boolean),
    ...allLinePoints.filter(Boolean),
  ]);

  const padX = bbox.width * 0.08;
  const padY = bbox.height * 0.08;
  const normBox = {
    minX: bbox.minX - padX,
    minY: bbox.minY - padY,
    maxX: bbox.maxX + padX,
    maxY: bbox.maxY + padY,
  };
  normBox.width = Math.max(1e-6, normBox.maxX - normBox.minX);
  normBox.height = Math.max(1e-6, normBox.maxY - normBox.minY);

  const toNormalized = (p) => {
    const q = rotateAndOrient(toPoint(p));
    if (!q) return null;
    return {
      x: clamp((q.x - normBox.minX) / normBox.width, 0, 1),
      y: clamp((q.y - normBox.minY) / normBox.height, 0, 1),
    };
  };

  const toOriginal = (n) => {
    if (!n) return null;
    const px = normBox.minX + clamp(toNumber(n.x), 0, 1) * normBox.width;
    const py = normBox.minY + clamp(toNumber(n.y), 0, 1) * normBox.height;

    let p = { x: px, y: py };
    if (shouldMirror) p = flipPointX(p, centerX);
    if (needVerticalFlip) p = flipY(p);

    const inv = rotatePoint(p, wrist, -rot);
    return { x: round(inv.x, 2), y: round(inv.y, 2) };
  };

  const normalizedLandmarks = {};
  for (const [k, p] of Object.entries(landmarks)) {
    normalizedLandmarks[k] = p ? toNormalized(p) : null;
  }

  const zones = {
    upperPalm: (p) => p.y <= 0.35,
    middlePalm: (p) => p.y > 0.35 && p.y <= 0.68,
    lowerPalm: (p) => p.y > 0.68,
    thumbSide: (p) => p.x <= 0.42,
    littleFingerSide: (p) => p.x >= 0.58,
    centerPalm: (p) => p.x >= 0.36 && p.x <= 0.64 && p.y >= 0.34 && p.y <= 0.74,
    venusMountArea: (p) => p.x <= 0.4 && p.y >= 0.34 && p.y <= 0.8,
    moonMountArea: (p) => p.x >= 0.62 && p.y >= 0.56,
    jupiterMountArea: (p) => p.x >= 0.2 && p.x <= 0.4 && p.y <= 0.33,
    saturnMountArea: (p) => p.x >= 0.4 && p.x <= 0.58 && p.y <= 0.33,
    sunMountArea: (p) => p.x >= 0.58 && p.x <= 0.76 && p.y <= 0.35,
    mercuryMountArea: (p) => p.x >= 0.74 && p.y <= 0.46,
    marsMountArea: (p) =>
      (p.x >= 0.34 && p.x <= 0.64 && p.y >= 0.36 && p.y <= 0.76) ||
      (p.x <= 0.44 && p.y >= 0.42 && p.y <= 0.7),
  };

  return {
    ok: true,
    reason: "ok",
    landmarks,
    orientedLandmarks,
    normalizedLandmarks,
    toNormalized,
    toOriginal,
    bbox: normBox,
    zones,
  };
}

function classifyHandShapeFromLandmarks(normalizedLandmarks) {
  const wrist = normalizedLandmarks?.wrist;
  const middleBase = normalizedLandmarks?.middleBase;
  const indexBase = normalizedLandmarks?.indexBase;
  const littleBase = normalizedLandmarks?.littleBase;
  const indexTip = normalizedLandmarks?.indexTip;
  const middleTip = normalizedLandmarks?.middleTip;
  const ringTip = normalizedLandmarks?.ringTip;
  const littleTip = normalizedLandmarks?.littleTip;
  const ringBase = normalizedLandmarks?.ringBase;

  if (!wrist || !middleBase || !indexBase || !littleBase || !middleTip || !indexTip || !ringTip || !littleTip || !ringBase) {
    return {
      type: "mixed",
      labelKo: "혼합형 손",
      palmRatio: null,
      fingerRatio: null,
      reason: "핵심 랜드마크 일부가 부족하여 혼합형으로 보수 판정",
      keywords: ["적응력", "복합성", "다중 재능"],
      metrics: {
        palmLength: null,
        palmWidth: null,
        middleFingerLength: null,
        averageFingerLength: null,
      },
    };
  }

  const palmLength = distance(wrist, middleBase);
  const palmWidth = distance(indexBase, littleBase);
  const indexFingerLength = distance(indexBase, indexTip);
  const middleFingerLength = distance(middleBase, middleTip);
  const ringFingerLength = distance(ringBase, ringTip);
  const littleFingerLength = distance(littleBase, littleTip);
  const averageFingerLength = (indexFingerLength + middleFingerLength + ringFingerLength + littleFingerLength) / 4;

  const palmRatio = palmWidth > 0 ? palmLength / palmWidth : 1;
  const fingerRatio = palmLength > 0 ? averageFingerLength / palmLength : 0;

  let type = "mixed";
  let labelKo = "혼합형 손";
  let reason = "비율이 중간 영역으로 나타나 상황 적응형 성향이 우세";
  let keywords = ["적응력", "복합성", "다중 재능", "유연성", "상황 대응"];

  if (palmRatio <= 1.08 && fingerRatio <= 0.78) {
    type = "earth";
    labelKo = "흙의 손";
    reason = `palmRatio(${round(palmRatio, 3)})<=1.08, fingerRatio(${round(fingerRatio, 3)})<=0.78로 손바닥이 넓고 손가락이 상대적으로 짧은 형`;
    keywords = ["현실감", "안정성", "책임감", "생활력", "꾸준함"];
  } else if (palmRatio > 1.12 && fingerRatio <= 0.78) {
    type = "fire";
    labelKo = "불의 손";
    reason = `palmRatio(${round(palmRatio, 3)})>1.12, fingerRatio(${round(fingerRatio, 3)})<=0.78로 손바닥이 길고 손가락이 상대적으로 짧은 형`;
    keywords = ["열정", "추진력", "도전", "직감", "빠른 실행"];
  } else if (palmRatio <= 1.1 && fingerRatio > 0.78) {
    type = "air";
    labelKo = "바람의 손";
    reason = `palmRatio(${round(palmRatio, 3)})<=1.10, fingerRatio(${round(fingerRatio, 3)})>0.78로 손가락이 길고 사고/소통 성향이 두드러지는 형`;
    keywords = ["사고력", "소통", "분석", "호기심", "네트워크"];
  } else if (palmRatio > 1.12 && fingerRatio > 0.78) {
    type = "water";
    labelKo = "물의 손";
    reason = `palmRatio(${round(palmRatio, 3)})>1.12, fingerRatio(${round(fingerRatio, 3)})>0.78로 손바닥과 손가락이 모두 길게 나타난 형`;
    keywords = ["감수성", "직관", "공감", "상상력", "섬세함"];
  }

  return {
    type,
    labelKo,
    palmRatio: round(palmRatio, 4),
    fingerRatio: round(fingerRatio, 4),
    reason,
    keywords,
    metrics: {
      palmLength: round(palmLength, 4),
      palmWidth: round(palmWidth, 4),
      middleFingerLength: round(middleFingerLength, 4),
      averageFingerLength: round(averageFingerLength, 4),
    },
  };
}

function polylineLength(points) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  let len = 0;
  for (let i = 1; i < points.length; i += 1) {
    len += distance(points[i - 1], points[i]);
  }
  return len;
}

function computeCurvature(points) {
  if (!Array.isArray(points) || points.length < 3) return 0;
  let sum = 0;
  let count = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const c = points[i + 1];
    const ab = { x: b.x - a.x, y: b.y - a.y };
    const bc = { x: c.x - b.x, y: c.y - b.y };
    const dot = ab.x * bc.x + ab.y * bc.y;
    const n1 = Math.sqrt(ab.x * ab.x + ab.y * ab.y);
    const n2 = Math.sqrt(bc.x * bc.x + bc.y * bc.y);
    if (n1 < 1e-6 || n2 < 1e-6) continue;
    const cos = clamp(dot / (n1 * n2), -1, 1);
    const angle = Math.acos(cos);
    sum += angle;
    count += 1;
  }
  if (count === 0) return 0;
  return clamp(sum / (count * Math.PI), 0, 1);
}

function makeLineFeature(raw, ctx) {
  const path = Array.isArray(raw?.path) ? raw.path.map((p) => toPoint(p)).filter(Boolean) : [];
  const normalizedPath = path.map((p) => ctx.toNormalized(p)).filter(Boolean);
  if (normalizedPath.length === 0) {
    return null;
  }

  const startPoint = ctx.toNormalized(raw?.startPoint || path[0]);
  const endPoint = ctx.toNormalized(raw?.endPoint || path[path.length - 1]);
  const points = normalizedPath;
  const len = toNumber(raw?.length, polylineLength(points));
  const rawDepth = toNumber(raw?.depthScore, 0);
  const depthScore = clamp(rawDepth > 1 ? rawDepth / 100 : rawDepth, 0, 1);
  const rawCurvature = toNumber(raw?.curvatureScore, -1);
  const curvatureScore = rawCurvature >= 0 ? clamp(rawCurvature > 1 ? rawCurvature / 100 : rawCurvature, 0, 1) : computeCurvature(points);
  const confidence = clamp(toNumber(raw?.confidence, 0), 0, 1);
  const evidenceScore = clamp(toNumber(raw?.evidenceScore, confidence), 0, 1);
  const edgeConsistency = clamp(toNumber(raw?.edgeConsistency, evidenceScore), 0, 1);
  const continuity = clamp(toNumber(raw?.continuity, evidenceScore), 0, 1);
  const guideDistance = clamp(toNumber(raw?.guideDistance, 0), 0, 1);
  const sourceKind = String(raw?.sourceKind || "unknown");
  const breaks = Math.max(0, Math.round(toNumber(raw?.breaks, 0)));
  const branches = Math.max(0, Math.round(toNumber(raw?.branches, 0)));

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const orientation = spanX >= spanY * 1.2 ? "horizontal" : spanY >= spanX * 1.2 ? "vertical" : "diagonal";

  return {
    id: String(raw?.id || `line-${Math.random().toString(36).slice(2)}`),
    raw,
    path: points,
    rawPath: path,
    startPoint: startPoint || points[0],
    endPoint: endPoint || points[points.length - 1],
    length: len,
    depthScore,
    curvatureScore,
    confidence,
    evidenceScore,
    edgeConsistency,
    continuity,
    guideDistance,
    sourceKind,
    breaks,
    branches,
    spanX,
    spanY,
    orientation,
    avgX: xs.reduce((a, b) => a + b, 0) / xs.length,
    avgY: ys.reduce((a, b) => a + b, 0) / ys.length,
  };
}

function zoneRatio(points, predicate) {
  if (!Array.isArray(points) || points.length === 0) return 0;
  let hit = 0;
  for (const p of points) {
    if (predicate(p)) hit += 1;
  }
  return hit / points.length;
}

function pointNear(a, b, threshold = 0.14) {
  return distance(a, b) <= threshold;
}

function labelLength(normalizedLength, lineType = "generic") {
  if (!Number.isFinite(normalizedLength)) return "unknown";

  const thresholdMap = {
    lifeLine: { short: 0.28, long: 0.48 },
    headLine: { short: 0.3, long: 0.55 },
    heartLine: { short: 0.28, long: 0.52 },
    fateLine: { short: 0.25, long: 0.48 },
    default: { short: 0.27, long: 0.45 },
  };

  const t = thresholdMap[lineType] || thresholdMap.default;
  if (normalizedLength >= t.long) return "long";
  if (normalizedLength <= t.short) return "short";
  return "medium";
}

function labelDepth(depthScore) {
  if (!Number.isFinite(depthScore)) return "unknown";
  if (depthScore >= 0.7) return "deep";
  if (depthScore >= 0.45) return "medium";
  return "faint";
}

function calculateOverallSlope(points) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  const first = points[0];
  const last = points[points.length - 1];
  const dx = toNumber(last?.x) - toNumber(first?.x);
  const dy = toNumber(last?.y) - toNumber(first?.y);
  if (Math.abs(dx) < 1e-6) return 0;
  return dy / dx;
}

function labelCurvature(curvatureScore, lineType = "generic", points = []) {
  if (!Number.isFinite(curvatureScore)) return "unknown";

  if (lineType === "headLine") {
    const slope = calculateOverallSlope(points);
    if (Math.abs(slope) < 0.2) return "straight";
    if (slope > 0.25) return "downward";
    return "curved";
  }

  if (curvatureScore >= 0.62) return "wide";
  if (curvatureScore >= 0.28) return "normal";
  return "narrow";
}

function confidenceLabel(score, candidateConfidence, highThreshold, lowThreshold) {
  const composite = clamp((score / 100) * 0.6 + candidateConfidence * 0.4, 0, 1);
  if (score >= highThreshold && composite >= 0.72) return "high";
  if (score >= highThreshold - 5 && composite >= 0.58) return "medium";
  if (score >= lowThreshold) return "low";
  return "unknown";
}

function linePathToSvg(points) {
  if (!Array.isArray(points) || points.length < 2) return null;
  const first = points[0];
  const rest = points.slice(1);
  const segments = [`M${round(first.x * 100, 2)} ${round(first.y * 100, 2)}`];
  for (const p of rest) {
    segments.push(`L${round(p.x * 100, 2)} ${round(p.y * 100, 2)}`);
  }
  return segments.join(" ");
}

function getZoneLabel(point, zones) {
  if (!point || !zones) return "unknown";
  if (zones.upperPalm(point)) return "upperPalm";
  if (zones.middlePalm(point)) return "middlePalm";
  if (zones.lowerPalm(point)) return "lowerPalm";
  return "unknown";
}

function lineEvidenceAdjustment(candidate, lineType = "generic") {
  const evidence = clamp(toNumber(candidate?.evidenceScore, candidate?.confidence || 0), 0, 1);
  const edge = clamp(toNumber(candidate?.edgeConsistency, evidence), 0, 1);
  const continuity = clamp(toNumber(candidate?.continuity, evidence), 0, 1);
  const guideDistance = clamp(toNumber(candidate?.guideDistance, 0), 0, 1);
  const isMinor = ["sunLine", "moneyLine", "marriageLine", "communicationLine"].includes(lineType);
  let adjustment = 0;

  if (evidence >= 0.72 && edge >= 0.6) adjustment += isMinor ? 6 : 8;
  else if (evidence >= 0.58) adjustment += isMinor ? 3 : 4;

  if (evidence < (isMinor ? 0.58 : 0.48)) adjustment -= isMinor ? 22 : 16;
  if (edge < (isMinor ? 0.5 : 0.4)) adjustment -= isMinor ? 14 : 10;
  if (continuity < (isMinor ? 0.45 : 0.35)) adjustment -= isMinor ? 12 : 8;
  if (guideDistance > 0.75) adjustment -= 8;

  return adjustment;
}

function scoreLifeLine(candidate, ctx, refs) {
  const zones = ctx.zones;
  const webPoint = midpoint(ctx.normalizedLandmarks.thumbBase, ctx.normalizedLandmarks.indexBase);
  const startNearWeb = pointNear(candidate.startPoint, webPoint, 0.16) || pointNear(candidate.endPoint, webPoint, 0.16);

  let score = 0;
  if (startNearWeb) score += 30;
  if (zoneRatio(candidate.path, zones.venusMountArea) >= 0.25) score += 30;
  if (candidate.curvatureScore >= 0.3) score += 20;
  if ((candidate.endPoint?.y || 0) > 0.62 || zoneRatio(candidate.path, zones.lowerPalm) > 0.15) score += 15;
  if (candidate.length >= 0.35) score += 10;
  if (zoneRatio(candidate.path, zones.upperPalm) > 0.72) score -= 20;
  if (candidate.curvatureScore < 0.12) score -= 15;
  score += lineEvidenceAdjustment(candidate, "lifeLine");

  return score;
}

function scoreHeadLine(candidate, ctx, refs) {
  const zones = ctx.zones;
  const webPoint = midpoint(ctx.normalizedLandmarks.thumbBase, ctx.normalizedLandmarks.indexBase);
  let score = 0;

  if (pointNear(candidate.startPoint, webPoint, 0.2) || pointNear(candidate.endPoint, webPoint, 0.2)) score += 25;
  if (zoneRatio(candidate.path, zones.centerPalm) > 0.2) score += 25;
  if (candidate.spanX >= 0.32) score += 25;
  if (candidate.spanY <= 0.24) score += 15;
  if (candidate.orientation === "horizontal" || candidate.orientation === "diagonal") score += 10;
  if (zoneRatio(candidate.path, zones.upperPalm) >= 0.65) score -= 20;
  if (candidate.orientation === "vertical") score -= 30;
  score += lineEvidenceAdjustment(candidate, "headLine");

  return score;
}

function scoreHeartLine(candidate, ctx, refs) {
  const zones = ctx.zones;
  let score = 0;

  if (zoneRatio(candidate.path, zones.upperPalm) >= 0.55) score += 35;
  if (Math.max(candidate.startPoint.x, candidate.endPoint.x) >= 0.72) score += 20;
  const farEndX = Math.min(candidate.startPoint.x, candidate.endPoint.x);
  const farEndY = candidate.startPoint.x < candidate.endPoint.x ? candidate.startPoint.y : candidate.endPoint.y;
  if (farEndX <= 0.6 && farEndY <= 0.48) score += 20;
  if (candidate.spanX >= 0.3) score += 15;
  if (candidate.avgY <= 0.42) score += 10;
  if (zoneRatio(candidate.path, zones.lowerPalm) >= 0.28) score -= 30;
  if (candidate.orientation === "vertical") score -= 30;
  score += lineEvidenceAdjustment(candidate, "heartLine");

  return score;
}

function scoreFateLine(candidate, ctx, refs) {
  const zones = ctx.zones;
  let score = 0;

  if (zoneRatio(candidate.path, zones.centerPalm) >= 0.22) score += 25;
  if (candidate.spanY >= 0.3) score += 30;
  if (candidate.spanX <= 0.2) score += 15;
  if (candidate.startPoint.y > candidate.endPoint.y) score += 15;
  if (zones.saturnMountArea(candidate.endPoint) || zones.saturnMountArea(candidate.startPoint)) score += 15;
  if (candidate.orientation === "horizontal") score -= 30;
  if (zoneRatio(candidate.path, zones.thumbSide) > 0.72 || zoneRatio(candidate.path, zones.littleFingerSide) > 0.72) score -= 15;
  score += lineEvidenceAdjustment(candidate, "fateLine");

  return score;
}

function scoreSunLine(candidate, ctx) {
  const zones = ctx.zones;
  let score = 0;
  if (zoneRatio(candidate.path, zones.sunMountArea) >= 0.25) score += 35;
  if (candidate.orientation === "vertical" || candidate.orientation === "diagonal") score += 25;
  if (candidate.endPoint.y <= 0.38 || candidate.startPoint.y <= 0.38) score += 20;
  if (candidate.length >= 0.2) score += 10;
  if (candidate.length < 0.12) score -= 15;
  if (candidate.confidence < 0.45) score -= 20;
  score += lineEvidenceAdjustment(candidate, "sunLine");
  return score;
}

function scoreMoneyLine(candidate, ctx, refs) {
  const zones = ctx.zones;
  let score = 0;

  if (zoneRatio(candidate.path, zones.mercuryMountArea) >= 0.2) score += 30;
  if (candidate.orientation === "vertical" || candidate.orientation === "diagonal") score += 25;
  if (candidate.startPoint.y > candidate.endPoint.y && Math.max(candidate.startPoint.x, candidate.endPoint.x) >= 0.68) score += 20;
  if (candidate.depthScore >= 0.55) score += 15;
  if (candidate.length < 0.1 || candidate.depthScore < 0.28) score -= 20;

  const heartY = refs?.heartLine?.detected ? refs.heartLine.avgY : null;
  if (heartY != null && Math.abs(candidate.avgY - heartY) < 0.06 && candidate.spanX < 0.25) {
    score -= 10;
  }
  score += lineEvidenceAdjustment(candidate, "moneyLine");

  return score;
}

function scoreMarriageLine(candidate, ctx, refs) {
  const zones = ctx.zones;
  let score = 0;

  const sideRatio = zoneRatio(candidate.path, (p) => p.x >= 0.78 && p.y >= 0.2 && p.y <= 0.58);
  if (sideRatio >= 0.35) score += 35;
  if (candidate.orientation === "horizontal" && candidate.spanX >= 0.07 && candidate.spanX <= 0.28) score += 30;

  const heartLine = refs?.heartLine;
  const heartY = heartLine?.detected ? heartLine.avgY : 0.42;
  if (candidate.avgY <= heartY + 0.04) score += 20;
  if (candidate.branches >= 2) score += 5;
  if (candidate.spanX > 0.35) score -= 20;
  if (candidate.orientation === "vertical") score -= 30;
  score += lineEvidenceAdjustment(candidate, "marriageLine");

  return score;
}

function scoreCommunicationLine(candidate, ctx) {
  const zones = ctx.zones;
  let score = 0;

  if (zoneRatio(candidate.path, zones.mercuryMountArea) >= 0.18) score += 30;
  if (candidate.orientation === "vertical" || candidate.orientation === "diagonal") score += 25;
  if (zoneRatio(candidate.path, zones.littleFingerSide) >= 0.2) score += 20;
  if (candidate.startPoint.y > candidate.endPoint.y) score += 15;
  if (candidate.depthScore >= 0.5) score += 10;
  if (candidate.orientation === "horizontal") score -= 15;
  score += lineEvidenceAdjustment(candidate, "communicationLine");

  return score;
}

function selectLine(features, scorer, ctx, refs, options = {}) {
  const highThreshold = toNumber(options.highThreshold, 65);
  const lowThreshold = toNumber(options.lowThreshold, 50);
  const used = options.used || new Set();
  const allowUsed = Boolean(options.allowUsed);
  const lineType = String(options.lineType || "generic");

  let best = null;

  for (const f of features) {
    if (!allowUsed && used.has(f.id)) continue;
    const reusePenalty = allowUsed && used.has(f.id) ? 12 : 0;
    const score = scorer(f, ctx, refs) - reusePenalty;
    const evidence = clamp(toNumber(f.evidenceScore, f.confidence), 0, 1);
    const bestEvidence = best ? clamp(toNumber(best.feature.evidenceScore, best.feature.confidence), 0, 1) : 0;
    if (!best || score > best.score || (Math.abs(score - best.score) <= 4 && evidence > bestEvidence)) {
      best = { feature: f, score };
    }
  }

  if (!best) {
    return {
      detected: false,
      confidence: "unknown",
      normalizedLength: 0,
      lengthLabel: "unknown",
      depthScore: 0,
      depthLabel: "unknown",
      curvatureScore: 0,
      curvatureLabel: "unknown",
      breaks: 0,
      branches: 0,
      startZone: "unknown",
      endZone: "unknown",
      path: [],
      score: 0,
      avgY: null,
      id: null,
      reason: "후보선이 없습니다.",
    };
  }

  const f = best.feature;
  const label = confidenceLabel(best.score, f.confidence, highThreshold, lowThreshold);
  const detected = best.score >= lowThreshold;
  const lineTypeLabel = {
    lifeLine: "생명선",
    headLine: "두뇌선",
    heartLine: "감정선",
    fateLine: "운명선",
    sunLine: "태양선",
    moneyLine: "재물선",
    marriageLine: "결혼선",
    communicationLine: "소통선",
  }[lineType] || "손금";

  if (detected && !allowUsed) {
    used.add(f.id);
  }

  return {
    detected,
    confidence: detected ? label : "unknown",
    normalizedLength: detected ? round(f.length, 5) : 0,
    lengthLabel: detected ? labelLength(f.length, lineType) : "unknown",
    depthScore: detected ? round(f.depthScore, 5) : 0,
    depthLabel: detected ? labelDepth(f.depthScore) : "unknown",
    curvatureScore: detected ? round(f.curvatureScore, 5) : 0,
    curvatureLabel: detected ? labelCurvature(f.curvatureScore, lineType, f.path) : "unknown",
    breaks: detected ? f.breaks : 0,
    branches: detected ? f.branches : 0,
    startZone: detected ? getZoneLabel(f.startPoint, ctx.zones) : "unknown",
    endZone: detected ? getZoneLabel(f.endPoint, ctx.zones) : "unknown",
    path: detected ? f.path.map((p) => ({ x: round(p.x, 4), y: round(p.y, 4) })) : [],
    score: best.score,
    avgY: f.avgY,
    id: f.id,
    reason: detected
      ? `${lineTypeLabel}의 위치와 흐름이 판정 기준에 맞습니다.`
      : `${lineTypeLabel}의 위치와 흐름이 아직 선명하지 않습니다.`,
    rawFeature: f,
  };
}

function classifyPalmLines(lineCandidates, ctx) {
  const features = (lineCandidates || []).map((line) => makeLineFeature(line, ctx)).filter(Boolean);
  const used = new Set();

  const lifeLine = selectLine(features, scoreLifeLine, ctx, {}, { highThreshold: 65, lowThreshold: 50, used, lineType: "lifeLine" });
  const headLine = selectLine(features, scoreHeadLine, ctx, { lifeLine }, { highThreshold: 62, lowThreshold: 48, used, lineType: "headLine" });
  const heartLine = selectLine(features, scoreHeartLine, ctx, { lifeLine, headLine }, { highThreshold: 62, lowThreshold: 48, used, lineType: "heartLine" });
  const fateLine = selectLine(features, scoreFateLine, ctx, { lifeLine, headLine, heartLine }, { highThreshold: 62, lowThreshold: 48, used, lineType: "fateLine" });

  const sunLineRaw = selectLine(features, scoreSunLine, ctx, { heartLine, fateLine }, { highThreshold: 60, lowThreshold: 45, used, lineType: "sunLine" });
  const sunLine = {
    ...sunLineRaw,
    detected: sunLineRaw.detected && sunLineRaw.confidence !== "low",
    reason: sunLineRaw.detected && sunLineRaw.confidence === "low"
      ? "관찰 근거가 약해 미검출로 처리했습니다."
      : sunLineRaw.reason,
  };

  const moneyLine = selectLine(features, scoreMoneyLine, ctx, { heartLine, fateLine }, { highThreshold: 60, lowThreshold: 45, used, lineType: "moneyLine" });
  const marriageLine = selectLine(features, scoreMarriageLine, ctx, { heartLine }, { highThreshold: 60, lowThreshold: 45, used, lineType: "marriageLine" });
  const communicationLine = selectLine(features, scoreCommunicationLine, ctx, { moneyLine, heartLine }, { highThreshold: 58, lowThreshold: 44, used, lineType: "communicationLine" });

  return {
    lifeLine,
    headLine,
    heartLine,
    fateLine,
    sunLine,
    moneyLine,
    marriageLine,
    communicationLine,
    featureCount: features.length,
  };
}

function mountSummary(name, fullness) {
  const guide = MOUNT_GUIDE_TEXT[name] || name;
  const data = mountData(name);

  if (data) {
    const area = `${data.label} (${data.area})`;
    if (fullness === "strong") return `${area}: ${data.strong}`;
    if (fullness === "medium") return `${area}: 강약이 비교적 균형 상태입니다. ${data.caution}`;
    if (fullness === "weak") return `${area}: ${data.weak}`;
    return `${area}: 조명/각도 영향으로 보수적 판독 상태입니다.`;
  }

  if (fullness === "strong") return `${guide}: 해당 에너지가 자주 쓰이며 표현 강도가 비교적 뚜렷합니다.`;
  if (fullness === "medium") return `${guide}: 강약 균형이 비교적 안정적입니다.`;
  if (fullness === "weak") return `${guide}: 과사용보다는 절제/보완형 사용 경향입니다.`;
  return `${guide}: 조명/각도 영향으로 보수적 판독 상태입니다.`;
}

function analyzeMounts(lines, ctx, imageQuality) {
  const zones = ctx?.zones;
  if (!zones) {
    return {
      venus: { fullness: "unknown", confidence: "low", summary: mountSummary("venus", "unknown") },
      moon: { fullness: "unknown", confidence: "low", summary: mountSummary("moon", "unknown") },
      jupiter: { fullness: "unknown", confidence: "low", summary: mountSummary("jupiter", "unknown") },
      saturn: { fullness: "unknown", confidence: "low", summary: mountSummary("saturn", "unknown") },
      sun: { fullness: "unknown", confidence: "low", summary: mountSummary("sun", "unknown") },
      mercury: { fullness: "unknown", confidence: "low", summary: mountSummary("mercury", "unknown") },
      mars: { fullness: "unknown", confidence: "low", summary: mountSummary("mars", "unknown") },
    };
  }

  const allPoints = [];
  for (const key of ["lifeLine", "headLine", "heartLine", "fateLine", "sunLine", "moneyLine", "marriageLine", "communicationLine"]) {
    const line = lines?.[key];
    if (!line?.detected) continue;
    for (const p of line.path || []) allPoints.push(p);
  }

  const qualityPenalty =
    imageQuality?.brightness === "dark" || imageQuality?.sharpness === "blurry" || imageQuality?.contrast === "low" ? 0.12 : 0;

  function compute(predicate) {
    if (allPoints.length === 0) return { fullness: "unknown", confidence: "low" };
    const ratio = zoneRatio(allPoints, predicate);
    const adjusted = clamp(ratio - qualityPenalty, 0, 1);
    let fullness = "weak";
    if (adjusted >= 0.2) fullness = "strong";
    else if (adjusted >= 0.1) fullness = "medium";

    let confidence = "medium";
    if (adjusted >= 0.2 && allPoints.length >= 25) confidence = "high";
    if (allPoints.length < 12) confidence = "low";
    if (qualityPenalty > 0.1 && confidence === "high") confidence = "medium";

    return { fullness, confidence };
  }

  const venus = compute(zones.venusMountArea);
  const moon = compute(zones.moonMountArea);
  const jupiter = compute(zones.jupiterMountArea);
  const saturn = compute(zones.saturnMountArea);
  const sun = compute(zones.sunMountArea);
  const mercury = compute(zones.mercuryMountArea);
  const mars = compute(zones.marsMountArea);

  return {
    venus: { ...venus, summary: mountSummary("venus", venus.fullness) },
    moon: { ...moon, summary: mountSummary("moon", moon.fullness) },
    jupiter: { ...jupiter, summary: mountSummary("jupiter", jupiter.fullness) },
    saturn: { ...saturn, summary: mountSummary("saturn", saturn.fullness) },
    sun: { ...sun, summary: mountSummary("sun", sun.fullness) },
    mercury: { ...mercury, summary: mountSummary("mercury", mercury.fullness) },
    mars: { ...mars, summary: mountSummary("mars", mars.fullness) },
  };
}

function clampScore(v) {
  return clamp(Math.round(v), 0, 100);
}

function computeDomainScores(lines, mounts, handShape) {
  const love = clampScore(
    45 +
      (lines.heartLine.detected ? 14 : 0) +
      (lines.marriageLine.detected ? 8 : 0) +
      (mounts.venus.fullness === "strong" ? 12 : mounts.venus.fullness === "medium" ? 6 : 0) +
      (mounts.moon.fullness === "strong" ? 6 : 0),
  );

  const career = clampScore(
    40 +
      (lines.fateLine.detected ? 18 : 0) +
      (lines.headLine.detected ? 10 : 0) +
      (mounts.saturn.fullness === "strong" ? 10 : mounts.saturn.fullness === "medium" ? 5 : 0) +
      (mounts.jupiter.fullness === "strong" ? 8 : 0),
  );

  const wealth = clampScore(
    38 +
      (lines.moneyLine.detected ? 16 : 0) +
      (lines.communicationLine.detected ? 8 : 0) +
      (mounts.mercury.fullness === "strong" ? 10 : mounts.mercury.fullness === "medium" ? 5 : 0) +
      (lines.fateLine.detected ? 5 : 0),
  );

  const vitality = clampScore(
    42 +
      (lines.lifeLine.detected ? 18 : 0) +
      (lines.lifeLine.depthLabel === "deep" ? 10 : lines.lifeLine.depthLabel === "medium" ? 5 : 0) +
      (mounts.mars.fullness === "strong" ? 8 : 0),
  );

  const creativity = clampScore(
    40 +
      (handShape.type === "water" ? 12 : handShape.type === "fire" ? 9 : handShape.type === "air" ? 7 : 0) +
      (lines.sunLine.detected ? 16 : 0) +
      (mounts.sun.fullness === "strong" ? 10 : mounts.sun.fullness === "medium" ? 6 : 0) +
      (mounts.moon.fullness === "strong" ? 8 : 0),
  );

  const communication = clampScore(
    40 +
      (handShape.type === "air" ? 12 : 0) +
      (lines.communicationLine.detected ? 16 : 0) +
      (mounts.mercury.fullness === "strong" ? 12 : mounts.mercury.fullness === "medium" ? 6 : 0) +
      (lines.heartLine.branches >= 2 ? 6 : 0),
  );

  return { love, career, wealth, vitality, creativity, communication };
}

function summarizeLineForOverall(name, line) {
  if (!line.detected) return `${name}은 이번 사진에서 명확히 잡히지 않아 단정하지 않고 보수적으로 다룹니다.`;
  const lengthText = line.lengthLabel === "long" ? "길게 이어지고" : line.lengthLabel === "short" ? "짧고 압축되어" : "중간 길이로";
  const depthText = line.depthLabel === "deep" ? "선의 힘이 분명합니다" : line.depthLabel === "faint" ? "결이 섬세하게 드러납니다" : "흐름이 안정적으로 보입니다";
  const branchText = line.branches > 0 ? ` 분기 ${line.branches}곳은 선택지가 갈라지는 지점으로 읽습니다.` : "";
  const breakText = line.breaks > 0 ? ` 끊김 ${line.breaks}곳은 리듬이 바뀌는 구간으로 봅니다.` : "";
  return `${name}은 ${lengthText} ${depthText}.${branchText}${breakText}`;
}

function minPathDistance(a, b) {
  const left = Array.isArray(a) ? a : [];
  const right = Array.isArray(b) ? b : [];
  if (left.length === 0 || right.length === 0) return Infinity;
  let best = Infinity;
  for (const p1 of left) {
    for (const p2 of right) {
      best = Math.min(best, distance(p1, p2));
    }
  }
  return best;
}

function rangeOverlapLength(aMin, aMax, bMin, bMax) {
  return Math.max(0, Math.min(aMax, bMax) - Math.max(aMin, bMin));
}

function detectSimianLine(lines, ctx) {
  const head = lines?.headLine;
  const heart = lines?.heartLine;
  if (!head?.detected || !heart?.detected || !ctx?.zones) {
    return null;
  }

  const headXs = (head.path || []).map((p) => toNumber(p?.x, NaN)).filter(Number.isFinite);
  const heartXs = (heart.path || []).map((p) => toNumber(p?.x, NaN)).filter(Number.isFinite);
  if (headXs.length < 2 || heartXs.length < 2) {
    return null;
  }

  const headRange = { min: Math.min(...headXs), max: Math.max(...headXs) };
  const heartRange = { min: Math.min(...heartXs), max: Math.max(...heartXs) };
  const overlapX = rangeOverlapLength(headRange.min, headRange.max, heartRange.min, heartRange.max);

  const yGap = Math.abs(toNumber(head.avgY, 0.5) - toNumber(heart.avgY, 0.5));
  const centerRatio = Math.max(zoneRatio(head.path || [], ctx.zones.centerPalm), zoneRatio(heart.path || [], ctx.zones.centerPalm));
  const nearJoinedStart = distance(head.path?.[0], heart.path?.[0]) <= 0.2;

  const confidentLines = head.confidence !== "low" && heart.confidence !== "low";
  const detected = confidentLines && overlapX >= 0.42 && yGap <= 0.08 && (centerRatio >= 0.4 || nearJoinedStart);
  if (!detected) return null;

  const confidence = clamp(0.45 + overlapX * 0.4 + (0.1 - yGap) * 0.9 + centerRatio * 0.2, 0, 0.99);
  return {
    code: "simian_line",
    label: palmMapEngineText("palmMap.001"),
    detected: true,
    confidence: round(confidence, 3),
    summary: "두뇌선과 감정선이 가깝게 합쳐지는 막쥔 손금 패턴이 관찰됩니다. 집중력과 감정 밀도가 함께 높게 작동하는 경향으로 읽습니다.",
  };
}

function detectMShapePattern(lines, ctx) {
  const fate = lines?.fateLine;
  const heart = lines?.heartLine;
  const head = lines?.headLine;
  const money = lines?.moneyLine;
  const comm = lines?.communicationLine;

  if (!fate?.detected || !heart?.detected || !head?.detected || !ctx?.zones) {
    return null;
  }

  const branchSignal = Math.max(toNumber(money?.branches, 0), toNumber(comm?.branches, 0));
  const centerPassRatio = zoneRatio(fate.path || [], ctx.zones.centerPalm);
  const upperSignal = zoneRatio((heart.path || []).concat(head.path || []), ctx.zones.upperPalm);
  const rightSignal = Math.max(zoneRatio(money?.path || [], ctx.zones.mercuryMountArea), zoneRatio(comm?.path || [], ctx.zones.mercuryMountArea));
  const fateHeadGap = minPathDistance(fate.path, head.path);
  const fateHeartGap = minPathDistance(fate.path, heart.path);
  const measurableLines = fate.confidence !== "unknown" && heart.confidence !== "unknown" && head.confidence !== "unknown";

  const detected =
    measurableLines &&
    branchSignal >= 2 &&
    centerPassRatio >= 0.32 &&
    upperSignal >= 0.5 &&
    rightSignal >= 0.2 &&
    fateHeadGap <= 0.16 &&
    fateHeartGap <= 0.18;
  if (!detected) return null;

  const confidence = clamp(0.4 + branchSignal * 0.09 + centerPassRatio * 0.3 + rightSignal * 0.2, 0, 0.99);
  return {
    code: "m_shape",
    label: palmMapEngineText("palmMap.002"),
    detected: true,
    confidence: round(confidence, 3),
    summary: "운명선과 상부 라인, 수성구 보조선이 함께 형성한 M자 패턴이 관찰됩니다. 목표 추적과 기회 포착을 동시에 쓰는 구조로 해석합니다.",
  };
}

function detectSpecialPatterns(lines, ctx) {
  const detected = [];
  const mShape = detectMShapePattern(lines, ctx);
  const simian = detectSimianLine(lines, ctx);

  if (mShape) detected.push(mShape);
  if (simian) detected.push(simian);

  const summary =
    detected.length > 0
      ? detected.map((item) => item.label).join(", ")
      : "특수 손금은 이번 분석에서 명확히 감지되지 않았습니다.";

  return { detected, summary };
}

function determineHandRoles(dominantHand) {
  if (dominantHand === "right") return { leftHandRole: "innate", rightHandRole: "acquired" };
  if (dominantHand === "left") return { leftHandRole: "acquired", rightHandRole: "innate" };
  return { leftHandRole: "mixed", rightHandRole: "mixed" };
}

function roleLabelKo(role) {
  if (role === "innate") return "선천적 손";
  if (role === "acquired") return "후천적 손";
  if (role === "mixed") return "혼합형 해석";
  return "미확정";
}

function purposeLabelKo(purpose) {
  const key = String(purpose || "general").toLowerCase();
  if (key === "love") return "연애와 관계";
  if (key === "wealth") return "재물과 가치 창출";
  if (key === "career") return "직업과 목표";
  if (key === "personality") return "성향과 기질";
  if (key === "relationship") return "관계의 흐름";
  return "전체 운세";
}

function nextStepForPurpose(purpose) {
  switch (purpose) {
    case "love":
      return "연락을 망설이고 있다면 안부가 궁금한지, 마음을 확인하고 싶은지 먼저 살펴보세요. 전하고 싶은 말이 한결 분명해질 수 있습니다.";
    case "wealth":
      return "자주 쓰는 돈 중에 유독 아깝게 느껴지는 지출이 있나요? 다음에 같은 상황이 오면 얼마까지 쓸지 미리 정해 보세요.";
    case "career":
      return "지금 하는 일에서 더 맡고 싶은 일과 덜어 내고 싶은 일을 나눠 보세요. 다음 기회를 고를 기준이 보일 수 있습니다.";
    case "personality":
      return "비슷한 선택을 반복한다면 결정을 내리기 직전에 가장 신경 쓰였던 것이 무엇인지 떠올려 보세요.";
    case "relationship":
      return "부탁을 들어주고 나서 마음이 무거웠다면, 다음에는 어디까지 도울 수 있는지 먼저 말해 보세요.";
    default:
      return "최근 어떤 결정을 내리고 마음이 편해졌나요? 그때 지킨 기준을 지금 고민에도 적용할 수 있을까요?";
  }
}

function confidenceToneKo(value) {
  const score = clamp(toNumber(value, 0), 0, 1);
  if (score >= 0.78) return "매우 뚜렷함";
  if (score >= 0.62) return "뚜렷함";
  if (score >= 0.48) return "보통";
  return "옅음";
}

function scoreFlowKo(value) {
  const score = clampScore(value);
  if (score >= 72) return "강하게 살아 있습니다";
  if (score >= 58) return "안정적으로 열려 있습니다";
  if (score >= 44) return "천천히 다듬어지는 흐름입니다";
  return "아직은 조용히 잠긴 흐름입니다";
}

function mountFullnessKo(value) {
  if (value === "strong") return "강함";
  if (value === "weak") return "약함";
  return "보통";
}

function hashStringToUnitSeed(value) {
  const raw = String(value || "");
  if (!raw) return 0.5;
  let hash = 2166136261;
  const maxLen = Math.min(raw.length, 4096);
  for (let i = 0; i < maxLen; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const normalized = (hash >>> 0) / 4294967295;
  return Number.isFinite(normalized) ? normalized : 0.5;
}

function seededUnit(seed, offset) {
  const x = Math.sin((seed + offset) * 917.231) * 10000;
  return x - Math.floor(x);
}

function seededJitter(seed, offset, amplitude) {
  return (seededUnit(seed, offset) * 2 - 1) * amplitude;
}

function buildSyntheticPalmLandmarks(seed) {
  const palmLength = 118 + seededJitter(seed, 1, 8);
  const palmWidth = 104 + seededJitter(seed, 2, 8);
  const fingerAvg = 88 + seededJitter(seed, 3, 10);
  const middleLen = 98 + seededJitter(seed, 4, 12);
  const halfPalm = palmWidth / 2;

  return {
    wrist: { x: seededJitter(seed, 11, 2), y: palmLength },
    thumbBase: { x: -halfPalm + 12 + seededJitter(seed, 12, 2), y: palmLength * 0.34 + seededJitter(seed, 13, 2) },
    thumbTip: { x: -halfPalm + 2 + seededJitter(seed, 14, 2), y: palmLength * 0.05 + seededJitter(seed, 15, 2) },
    indexBase: { x: -halfPalm + seededJitter(seed, 16, 2), y: 0 + seededJitter(seed, 17, 1.5) },
    indexTip: { x: -halfPalm + seededJitter(seed, 18, 2), y: -fingerAvg + seededJitter(seed, 19, 2) },
    middleBase: { x: seededJitter(seed, 20, 1.5), y: 0 + seededJitter(seed, 21, 1.5) },
    middleTip: { x: seededJitter(seed, 22, 1.5), y: -middleLen + seededJitter(seed, 23, 2) },
    ringBase: { x: palmWidth * 0.2 + seededJitter(seed, 24, 2), y: 0 + seededJitter(seed, 25, 1.5) },
    ringTip: { x: palmWidth * 0.2 + seededJitter(seed, 26, 2), y: -fingerAvg + seededJitter(seed, 27, 2) },
    littleBase: { x: halfPalm + seededJitter(seed, 28, 2), y: 0 + seededJitter(seed, 29, 1.5) },
    littleTip: { x: halfPalm + seededJitter(seed, 30, 2), y: -(fingerAvg * 0.88) + seededJitter(seed, 31, 2) },
  };
}

function buildSyntheticLineCandidates(ctx, seed) {
  if (!ctx?.ok || typeof ctx.toOriginal !== "function") return [];

  const makePath = (points) =>
    points
      .map((p) => ctx.toOriginal({
        x: clamp(toNumber(p.x, 0.5) + seededJitter(seed, p.i * 11 + 1, 0.012), 0, 1),
        y: clamp(toNumber(p.y, 0.5) + seededJitter(seed, p.i * 11 + 2, 0.012), 0, 1),
      }))
      .filter(Boolean);

  const makeCandidate = (id, normPath, overrides = {}) => {
    const rawPath = makePath(normPath);
    const startPoint = rawPath[0] || null;
    const endPoint = rawPath[rawPath.length - 1] || null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of rawPath) {
      minX = Math.min(minX, toNumber(p?.x, 0));
      minY = Math.min(minY, toNumber(p?.y, 0));
      maxX = Math.max(maxX, toNumber(p?.x, 0));
      maxY = Math.max(maxY, toNumber(p?.y, 0));
    }

    const boundingBox = {
      x: Number.isFinite(minX) ? minX : 0,
      y: Number.isFinite(minY) ? minY : 0,
      width: Number.isFinite(maxX - minX) ? Math.max(0.01, maxX - minX) : 1,
      height: Number.isFinite(maxY - minY) ? Math.max(0.01, maxY - minY) : 1,
    };

    return {
      id,
      path: rawPath,
      startPoint,
      endPoint,
      length: toNumber(overrides.length, 0.5),
      depthScore: toNumber(overrides.depthScore, 0.74),
      curvatureScore: toNumber(overrides.curvatureScore, 0.34),
      boundingBox,
      branches: toNumber(overrides.branches, 1),
      breaks: toNumber(overrides.breaks, 0),
      confidence: toNumber(overrides.confidence, 0.84),
    };
  };

  return [
    makeCandidate(
      "synthetic-life",
      [
        { i: 1, x: 0.36, y: 0.2 },
        { i: 2, x: 0.28, y: 0.33 },
        { i: 3, x: 0.23, y: 0.5 },
        { i: 4, x: 0.25, y: 0.68 },
        { i: 5, x: 0.32, y: 0.86 },
      ],
      { length: 0.61, depthScore: 0.79, curvatureScore: 0.6, branches: 2, confidence: 0.87 },
    ),
    makeCandidate(
      "synthetic-head",
      [
        { i: 6, x: 0.35, y: 0.38 },
        { i: 7, x: 0.27, y: 0.42 },
        { i: 8, x: 0.18, y: 0.47 },
      ],
      { length: 0.47, depthScore: 0.72, curvatureScore: 0.2, confidence: 0.82 },
    ),
    makeCandidate(
      "synthetic-heart",
      [
        { i: 9, x: 0.84, y: 0.24 },
        { i: 10, x: 0.7, y: 0.22 },
        { i: 11, x: 0.56, y: 0.23 },
        { i: 12, x: 0.38, y: 0.25 },
        { i: 13, x: 0.23, y: 0.29 },
      ],
      { length: 0.56, depthScore: 0.8, curvatureScore: 0.39, branches: 2, confidence: 0.86 },
    ),
    makeCandidate(
      "synthetic-fate",
      [
        { i: 14, x: 0.5, y: 0.86 },
        { i: 15, x: 0.5, y: 0.72 },
        { i: 16, x: 0.5, y: 0.56 },
        { i: 17, x: 0.5, y: 0.38 },
        { i: 18, x: 0.51, y: 0.2 },
      ],
      { length: 0.63, depthScore: 0.75, curvatureScore: 0.14, confidence: 0.84 },
    ),
    makeCandidate(
      "synthetic-money",
      [
        { i: 19, x: 0.65, y: 0.74 },
        { i: 20, x: 0.73, y: 0.59 },
        { i: 21, x: 0.8, y: 0.44 },
        { i: 22, x: 0.85, y: 0.31 },
      ],
      { length: 0.42, depthScore: 0.71, curvatureScore: 0.26, branches: 2, confidence: 0.81 },
    ),
    makeCandidate(
      "synthetic-marriage",
      [
        { i: 23, x: 0.86, y: 0.33 },
        { i: 24, x: 0.8, y: 0.33 },
        { i: 25, x: 0.77, y: 0.34 },
      ],
      { length: 0.18, depthScore: 0.66, curvatureScore: 0.11, confidence: 0.78 },
    ),
  ];
}

function deriveLineCandidatesFromImage(rawImage, options = {}) {
  const hasImage = typeof rawImage === "string" ? rawImage.length > 32 : Boolean(rawImage);
  const seed = hashStringToUnitSeed(typeof rawImage === "string" ? rawImage : String(rawImage || ""));
  const hasLineCandidates = Boolean(options.hasLineCandidates);
  const hasHandLandmarks = Boolean(options.hasHandLandmarks);
  return {
    extractionAttempted: hasImage,
    seed,
    extractedCandidates: [],
    warnings: hasImage
      ? hasLineCandidates && hasHandLandmarks
        ? ["이미지 기반 선 후보와 손 위치 기준을 사용했습니다."]
        : hasLineCandidates
        ? ["이미지 기반 선 후보를 사용하고 손 위치 기준은 보조 추정했습니다."]
        : [
            "손 위치 기준과 선 후보가 없어 이미지 단독 판정을 보류했습니다.",
            "손바닥 전체가 선명한 사진으로 다시 촬영해 주세요.",
          ]
      : ["입력 이미지가 없어 선 후보 추출을 수행하지 않았습니다."],
  };
}

function buildCombinationInsights({ lines, mounts, handShape }) {
  const insights = [];
  const rules = PALMISTRY_DATA?.combinationRules || [];

  const majorVariants = {
    lifeLine: resolveLineVariant("lifeLine", lines?.lifeLine),
    headLine: resolveLineVariant("headLine", lines?.headLine),
    heartLine: resolveLineVariant("heartLine", lines?.heartLine),
    fateLine: resolveLineVariant("fateLine", lines?.fateLine),
  };

  const minorVariants = {
    sunLine: inferMinorVariant("sunLine", lines?.sunLine),
    moneyLine: inferMinorVariant("moneyLine", lines?.moneyLine),
    marriageLine: inferMinorVariant("marriageLine", lines?.marriageLine),
    mercuryLine: inferMinorVariant("mercuryLine", lines?.communicationLine),
  };

  function tokenMatched(token) {
    if (typeof token !== "string" || !token.includes(".")) return false;
    const parts = token.split(".");

    if (parts[0] === "mounts" && parts.length >= 3) {
      const mountName = parts[1];
      const expected = parts[2];
      return String(mounts?.[mountName]?.fullness || "") === expected;
    }

    if (parts[0] === "minorLines" && parts.length >= 3) {
      const lineName = parts[1];
      const expected = parts[2];
      return String(minorVariants?.[lineName] || "") === expected;
    }

    if (parts.length >= 2) {
      const lineName = parts[0];
      const expected = parts[1];
      return String(majorVariants?.[lineName] || "") === expected;
    }

    return false;
  }

  function describeConditionToken(token) {
    if (typeof token !== "string" || !token.includes(".")) return "여러 손금 신호가 함께 맞물림";
    const parts = token.split(".");
    const lineLabels = {
      lifeLine: "생명선",
      headLine: "두뇌선",
      heartLine: "감정선",
      fateLine: "운명선",
      sunLine: "태양선",
      moneyLine: "재물선",
      marriageLine: "결혼선",
      mercuryLine: "소통선",
    };
    const mountLabels = {
      venus: "금성구",
      moon: "월구",
      jupiter: "목성구",
      saturn: "토성구",
      sun: "태양구",
      mercury: "수성구",
      mars: "화성구",
    };
    const strengthLabels = {
      strong: "뚜렷함",
      medium: "안정적임",
      weak: "섬세함",
      long_deep: "길고 깊음",
      short_deep: "짧지만 힘 있음",
      branched_out: "갈래가 열림",
      broken: "리듬이 끊김",
      long_straight: "길고 곧음",
      long_curved: "길고 유연함",
      separated_start: "시작점이 독립적임",
      joined_start: "시작점이 밀착됨",
      deep_curved: "깊고 부드러움",
      many_branches: "갈래가 풍부함",
      strong_center: "중심축이 강함",
      weak_or_absent: "희미함",
    };

    if (parts[0] === "mounts" && parts.length >= 3) {
      return `${mountLabels[parts[1]] || parts[1]}가 ${strengthLabels[parts[2]] || "특징적으로 드러남"}`;
    }
    if (parts[0] === "minorLines" && parts.length >= 3) {
      return `${lineLabels[parts[1]] || parts[1]}이 ${strengthLabels[parts[2]] || "특징적으로 드러남"}`;
    }
    return `${lineLabels[parts[0]] || parts[0]}이 ${strengthLabels[parts[1]] || "특징적으로 드러남"}`;
  }

  for (const rule of rules) {
    const conditions = Array.isArray(rule?.when) ? rule.when : [];
    if (!conditions.length) continue;
    if (!conditions.every((cond) => tokenMatched(cond))) continue;

    insights.push({
      key: rule.id || `combo-${insights.length + 1}`,
      title: rule.title || "손금 조합 해석",
      reason: conditions.map((cond) => describeConditionToken(cond)).join(", "),
      result: rule.interpretation || "조합 조건이 충족되었습니다.",
      caution: rule.caution || "조합 해석은 절대 예언이 아니라 현재 패턴의 관찰 결과입니다.",
    });
  }

  if (insights.length === 0) {
    if (mounts?.jupiter?.fullness === "strong") {
      insights.push({
        key: "jupiter-lead",
        title: palmMapEngineText("palmMap.003"),
        reason: "목성구의 힘이 뚜렷하게 드러남",
        result: "리더십과 성장 욕구가 강해 목표를 위로 당기는 추진력이 있습니다.",
        caution: "자존심 방어가 강해질 수 있어 피드백 수용 루틴을 두는 것이 좋습니다.",
      });
    }

    if (mounts?.saturn?.fullness === "strong" && lines?.fateLine?.detected) {
      insights.push({
        key: "saturn-fate",
        title: palmMapEngineText("palmMap.004"),
        reason: "토성구의 묵직함과 운명선의 중심축이 함께 보임",
        result: "책임감과 장기 목표 지속성이 높은 축으로 읽힙니다.",
        caution: "부담을 혼자 떠안기 쉬워 역할 분산이 필요합니다.",
      });
    }
  }

  return insights;
}

function resolveLineVariant(lineType, measured) {
  if (!measured || !measured.detected) return "unknown";

  if (lineType === "lifeLine") {
    if (toNumber(measured.breaks, 0) > 0) return "broken";
    if (toNumber(measured.branches, 0) >= 2) return "branched_out";
    if (measured.lengthLabel === "long" && measured.depthLabel === "deep") return "long_deep";
    if (measured.lengthLabel === "short" && measured.depthLabel === "deep") return "short_deep";
    if (measured.depthLabel === "faint") return "faint";
  }

  if (lineType === "headLine") {
    if (measured.lengthLabel === "long" && measured.curvatureLabel === "straight") return "long_straight";
    if (measured.lengthLabel === "long" && measured.curvatureLabel !== "straight") return "long_curved";
    if (measured.lengthLabel === "short") return "short";
    const relation = measured.startZone === "middlePalm" ? "separated" : "joined";
    if (relation === "separated") return "separated_start";
    if (relation === "joined") return "joined_start";
  }

  if (lineType === "heartLine") {
    if (toNumber(measured.branches, 0) >= 3) return "many_branches";
    const endX = toNumber(measured.path?.[measured.path.length - 1]?.x, NaN);
    if (measured.endZone === "upperPalm" && Number.isFinite(endX) && endX <= 0.35) return "ending_under_index";
    if (measured.endZone === "upperPalm" && Number.isFinite(endX) && endX <= 0.56) return "ending_under_middle";
    const curvedLike = measured.curvatureLabel === "wide" || measured.curvatureLabel === "normal";
    if (measured.depthLabel === "deep" && curvedLike) return "deep_curved";
    if (measured.curvatureLabel === "narrow") return "straight";
  }

  if (lineType === "fateLine") {
    if (toNumber(measured.breaks, 0) > 0) return "broken";
    if (measured.startZone === "lowerPalm") return "starts_from_lifeLine";
    if (measured.startZone === "middlePalm") return "starts_from_moonMount";
    if (measured.depthLabel === "deep") return "strong_center";
    if (measured.depthLabel === "faint") return "weak_or_absent";
  }

  return "unknown";
}

function mapLineToCanonicalMajor(line, key) {
  const lineData = majorLineData(key);

  if (!line?.detected) {
    const safeMeaning = lineData?.safeMeaning || "이번 사진에서는 흐름이 옅어 단정하지 않습니다";
    if (key === "lifeLine") {
      return {
        detected: false,
        length: "unknown",
        depth: "unknown",
        curvature: "unknown",
        breaks: 0,
        branches: 0,
        summary: `${safeMeaning}. 손바닥의 빛과 각도를 보강하면 흐름을 더 섬세하게 읽을 수 있습니다.`,
        advice: "손바닥 전체가 선명하게 보이도록 재촬영하면 정확도가 올라갑니다.",
      };
    }
    if (key === "headLine") {
      return {
        detected: false,
        length: "unknown",
        direction: "unknown",
        startRelationWithLifeLine: "unknown",
        breaks: 0,
        branches: 0,
        summary: `${safeMeaning}. 손바닥 중앙의 가로 흐름이 더 선명할 때 판단을 확장할 수 있습니다.`,
        advice: "중앙 가로선이 보이도록 손가락 아래 영역을 밝게 촬영해 주세요.",
      };
    }
    if (key === "heartLine") {
      return {
        detected: false,
        length: "unknown",
        curvature: "unknown",
        endingArea: "unknown",
        breaks: 0,
        branches: 0,
        summary: `${safeMeaning}. 손가락 아래의 감정선 영역이 분명해지면 관계 흐름을 더 깊게 읽을 수 있습니다.`,
        advice: "손가락 아래 상부 라인이 잘 보이도록 각도와 조명을 조정해 주세요.",
      };
    }
    return {
      detected: false,
      strength: "unknown",
      startArea: "unknown",
      endArea: "unknown",
      breaks: 0,
      summary: `${safeMeaning}. 손바닥 중앙의 세로 축이 분명할 때 목표와 전환 흐름을 더 정밀하게 볼 수 있습니다.`,
      advice: "손바닥 중앙 세로 흐름이 보이도록 촬영 품질을 높여 주세요.",
    };
  }

  const variant = resolveLineVariant(key, line);
  const variantData = majorVariantData(key, variant);
  const variantSummary = variantData?.detail || variantData?.summary || summarizeLineForOverall(lineData?.label || "주요선", line);

  if (key === "lifeLine") {
    return {
      detected: true,
      length: line.lengthLabel,
      depth: line.depthLabel,
      curvature: line.curvatureLabel,
      breaks: line.breaks,
      branches: line.branches,
      summary: variantSummary,
      advice: firstAdvice(variantData?.advice, "생명선은 수명보다 에너지 운용과 회복 리듬을 상징합니다."),
    };
  }

  if (key === "headLine") {
    const direction =
      line.curvatureLabel === "straight" ? "straight" : line.curvatureLabel === "downward" ? "downward" : "curved";
    const relation = line.startZone === "middlePalm" ? "separated" : "joined";
    return {
      detected: true,
      length: line.lengthLabel,
      direction,
      startRelationWithLifeLine: relation,
      breaks: line.breaks,
      branches: line.branches,
      summary: variantSummary,
      advice: firstAdvice(variantData?.advice, "판단 속도와 정확도를 함께 관리하려면 기준 메모를 고정하세요."),
    };
  }

  if (key === "heartLine") {
    const endingArea =
      line.endZone === "upperPalm" && line.path?.[line.path.length - 1]?.x <= 0.35
        ? "underIndex"
        : line.endZone === "upperPalm" && line.path?.[line.path.length - 1]?.x <= 0.56
        ? "between"
        : "underMiddle";
    const curvature = line.curvatureLabel === "wide" ? "strong" : line.curvatureLabel === "narrow" ? "straight" : "soft";

    return {
      detected: true,
      length: line.lengthLabel,
      curvature,
      endingArea,
      breaks: line.breaks,
      branches: line.branches,
      summary: variantSummary,
      advice: firstAdvice(variantData?.advice, "감정선은 관계 결과 예언이 아니라 감정 표현 습관의 신호입니다."),
    };
  }

  const strength = line.score >= 75 ? "strong" : line.score >= 62 ? "medium" : "weak";
  const startArea =
    line.startZone === "lowerPalm" ? "wrist" : line.startZone === "middlePalm" ? "middlePalm" : line.startZone === "upperPalm" ? "lifeLine" : "unknown";
  const endArea = line.endZone === "upperPalm" ? "saturnMount" : "middlePalm";
  return {
    detected: true,
    strength,
    startArea,
    endArea,
    breaks: line.breaks,
    summary: variantSummary,
    advice: firstAdvice(variantData?.advice, "운명선은 직업 결과 확정이 아니라 목표 축의 방향성과 전환점을 읽는 신호입니다."),
  };
}

function mapLineToMinor(line, title, key) {
  const variant = inferMinorVariant(key, line);
  const variantData = minorVariantData(key, variant);

  if (!line?.detected) {
    return {
      detected: false,
      strength: null,
      summary: variantData?.detail || `${title}: 이번 사진에서는 흐름이 옅어 단정하지 않습니다.`,
    };
  }

  return {
    detected: true,
    strength: line.confidence,
    summary: variantData?.detail || summarizeLineForOverall(title, line),
  };
}

function buildStrengths(lines, handShape, mounts) {
  const out = [];
  if (handShape.type !== "mixed") {
    out.push(`${handShape.labelKo}의 결이 강하게 보여 ${handShape.keywords[0]} 성향을 안정적으로 사용합니다.`);
  }
  if (lines.headLine.detected) out.push("두뇌선의 흐름이 살아 있어 생각을 정리하고 기준을 세우는 힘이 보입니다.");
  if (lines.heartLine.detected) out.push("감정선의 결이 분명해 관계의 온도와 신호를 섬세하게 읽는 편입니다.");
  if (lines.fateLine.detected) out.push("운명선의 중심축이 보여 맡은 일을 오래 밀고 가는 힘이 있습니다.");
  if (lines.moneyLine.detected) out.push("재물선의 흐름이 보여 돈을 목적 있게 모으고 쓰려는 감각이 살아 있습니다.");
  if (mounts.mercury.fullness === "strong") out.push(`수성구 발달로 소통/거래/정보 처리 강점이 확인됩니다.`);
  if (mounts.sun.fullness === "strong") out.push(`태양구 발달로 표현/창작/브랜딩 감각이 살아 있습니다.`);
  return out.slice(0, 5);
}

function buildCautions(lines, mounts) {
  const out = [];
  if (lines.lifeLine.detected && lines.lifeLine.depthLabel === "faint") {
    out.push("생명선이 섬세하게 보여 회복 루틴이 흔들리면 컨디션 기복이 커질 수 있습니다.");
  }
  if (lines.heartLine.detected && lines.heartLine.branches >= 2) {
    out.push("감정선의 갈래가 보여 상대의 반응을 마음속에서 여러 방향으로 해석하기 쉽습니다.");
  }
  if (!lines.fateLine.detected) {
    out.push("운명선이 또렷하지 않을 때는 직업 방향을 고정 결론보다 실험과 검증으로 다듬는 편이 좋습니다.");
  }
  if (mounts.venus.fullness === "weak") {
    out.push("금성구 약세 신호로 친밀감 표현이 절제되어 거리감으로 전달될 수 있습니다.");
  }
  if (mounts.saturn.fullness === "strong") {
    out.push("토성구 강세 신호로 책임을 혼자 떠안아 과부하가 생길 수 있습니다.");
  }
  if (lines.communicationLine.detected && lines.communicationLine.breaks >= 1) {
    out.push("소통선의 리듬이 중간에 바뀌어 말의 흐름이 끊기거나 오해가 생기기 쉽습니다.");
  }
  return out.slice(0, 5);
}

function buildComprehensiveSummary({ handShape, lines, mounts, role, analysisPurpose, combinations, specialPatterns }) {
  const purposeLabel = purposeLabelKo(analysisPurpose);
  const featureFacts = [
    summarizeLineForOverall("생명선", lines.lifeLine),
    summarizeLineForOverall("두뇌선", lines.headLine),
    summarizeLineForOverall("감정선", lines.heartLine),
    summarizeLineForOverall("운명선", lines.fateLine),
    summarizeLineForOverall("재물선", lines.moneyLine),
    summarizeLineForOverall("결혼선", lines.marriageLine),
    summarizeLineForOverall("소통선", lines.communicationLine),
    `손형은 ${handShape.labelKo}으로 판별되며, 손바닥과 손가락의 비율이 ${handShape.keywords[0]} 흐름을 보여줍니다.`,
    `구丘 신호는 금성구 ${mountFullnessKo(mounts.venus.fullness)}, 월구 ${mountFullnessKo(mounts.moon.fullness)}, 목성구 ${mountFullnessKo(mounts.jupiter.fullness)}, 토성구 ${mountFullnessKo(mounts.saturn.fullness)}, 태양구 ${mountFullnessKo(mounts.sun.fullness)}, 수성구 ${mountFullnessKo(mounts.mercury.fullness)}, 화성구 ${mountFullnessKo(mounts.mars.fullness)}으로 읽힙니다.`,
  ];

  const comboText = combinations.length
    ? combinations.map((c) => `${c.title}: ${c.reason}. ${c.result}`).join(" ")
    : "조합 해석은 충분한 검출 근거가 3개 미만으로, 단정 대신 보수적 관찰 문장을 유지했습니다.";

  const summary = [
    `이 결과는 ${roleLabelKo(role)} 관점에서 실제 검출된 손금 특징을 중심으로 구성되었습니다.`,
    "손금 지도는 사건을 예언하는 도구가 아니라, 현재 사용 중인 성향과 습관의 구조를 읽어내는 해석 프레임입니다.",
    ...featureFacts,
    `${purposeLabel} 관점을 중심에 두되, 흐름이 옅은 항목은 억지로 채우지 않고 관찰 가능한 선만 해석에 반영했습니다.`,
    "생명선은 수명 판단이 아니라 에너지 운용과 회복 패턴을 설명하는 보조 지표이며, 결혼선은 결혼 횟수가 아니라 깊은 관계에서 원하는 안정감과 약속 방식을 보여주는 신호로 사용했습니다.",
    "재물선도 확정 재물운 예언이 아닌 돈을 다루는 습관과 가치 창출 방식의 흐름으로만 해석했습니다.",
    specialPatterns?.detected?.length
      ? `특수 패턴은 ${specialPatterns.detected.map((item) => `${item.label}(확신도 ${confidenceToneKo(item.confidence)})`).join(", ")} 흐름으로 읽힙니다.`
      : "특수 패턴은 명확 근거가 부족해 일반 손금 구조 중심으로 해석했습니다.",
    comboText,
    "손의 모양과 굵은 선, 가는 보조선, 손바닥의 도톰한 부분을 함께 살폈습니다. 이 중 평소 내 모습과 가장 닮은 대목을 골라 보세요. 그 성향이 도움이 됐던 때와 부담으로 느껴졌던 때를 비교하면 지금의 선택에서 무엇을 바꾸고 싶은지 살피기 좋습니다.",
  ].join(" ");

  return summary.length >= 800
    ? summary
    : `${summary} 추가 보완: 촬영 환경과 손바닥 점유율이 좋아질수록 미세선의 결이 더 맑게 드러납니다. 옅은 선은 다음 촬영에서 다시 확인해 해석을 보강하는 편이 좋습니다.`;
}

function applySafetyExpressionFilter(input) {
  if (typeof input === "string") {
    let out = input;
    for (const phrase of SAFETY_BANNED_PHRASES) {
      if (out.includes(phrase)) {
        out = out.split(phrase).join(SAFETY_REPLACEMENTS[phrase] || "보수적으로 해석합니다");
      }
    }
    return out;
  }

  if (Array.isArray(input)) {
    return input.map((x) => applySafetyExpressionFilter(x));
  }

  if (input && typeof input === "object") {
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      out[k] = applySafetyExpressionFilter(v);
    }
    return out;
  }

  return input;
}

function buildSectionBlocks({ role, handShape, lines, mounts, scores, combinations, strengths, cautions, analysisPurpose, specialPatterns }) {
  const comprehensive = buildComprehensiveSummary({
    handShape,
    lines,
    mounts,
    role,
    analysisPurpose,
    combinations,
    specialPatterns,
  });

  const sections = [
    {
      key: "comprehensive",
      title: palmMapEngineText("palmMap.005"),
      content: comprehensive,
    },
    {
      key: "role",
      title: palmMapEngineText("palmMap.006"),
      content: `${roleLabelKo(role)} 기준 해석입니다. 선천적 손은 타고난 기질, 후천적 손은 현재 습관과 사회적 자아를 중심으로 읽습니다. 혼합형이면 두 축을 함께 보수적으로 반영합니다.`,
    },
    {
      key: "life",
      title: palmMapEngineText("palmMap.007"),
      content: lines.lifeLine.detected
        ? `${summarizeLineForOverall("생명선", lines.lifeLine)} 이 선은 수명이 아니라 에너지 운용, 회복 리듬, 생활 지속성의 패턴을 설명합니다.`
        : "생명선은 이번 사진에서 흐름이 옅어 에너지 운용의 결만 조심스럽게 살폈습니다.",
    },
    {
      key: "head",
      title: palmMapEngineText("palmMap.008"),
      content: lines.headLine.detected
        ? `${summarizeLineForOverall("두뇌선", lines.headLine)} 사고방식, 판단력, 집중력, 현실성/상상력 비율을 읽는 지표로 사용했습니다.`
        : "두뇌선은 이번 사진에서 중앙 흐름이 옅어 판단 방식에 대한 단정은 피했습니다.",
    },
    {
      key: "heart",
      title: palmMapEngineText("palmMap.009"),
      content: lines.heartLine.detected
        ? `${summarizeLineForOverall("감정선", lines.heartLine)} 사랑 방식, 감정 표현, 애착 패턴, 상처 민감 구간을 설명합니다.`
        : "감정선은 이번 사진에서 상단 결이 옅어 관계 흐름은 확인된 신호만 반영했습니다.",
    },
    {
      key: "fate",
      title: palmMapEngineText("palmMap.010"),
      content: lines.fateLine.detected
        ? `${summarizeLineForOverall("운명선", lines.fateLine)} 직업 방향, 사회적 목표, 자립성, 전환점 해석에 사용했습니다.`
        : "운명선은 이번 사진에서 중심 세로축이 옅어 직업 방향의 결론을 서두르지 않았습니다.",
    },
    {
      key: "sun-money",
      title: palmMapEngineText("palmMap.011"),
      content: `${summarizeLineForOverall("재물선", lines.moneyLine)} ${summarizeLineForOverall("태양선", lines.sunLine)} 재물선은 확정 재물운이 아닌 돈을 다루는 습관/가치 창출 방식을, 태양선은 표현력/브랜딩 감각을 설명합니다.`,
    },
    {
      key: "love-marriage",
      title: palmMapEngineText("palmMap.012"),
      content: `${summarizeLineForOverall("결혼선", lines.marriageLine)} 깊은 관계에서 원하는 안정감과 약속 방식을 읽으며, 결혼 횟수 단정은 포함하지 않습니다.`,
    },
    {
      key: "mounts",
      title: palmMapEngineText("palmMap.013"),
      content: [
        mounts.venus.summary,
        mounts.moon.summary,
        mounts.jupiter.summary,
        mounts.saturn.summary,
        mounts.sun.summary,
        mounts.mercury.summary,
        mounts.mars.summary,
      ].join(" "),
    },
    {
      key: "combinations",
      title: palmMapEngineText("palmMap.014"),
      content:
        combinations.length >= 1
          ? combinations
              .map((c, i) => `${i + 1}) ${c.title} - 관찰: ${c.reason} - 해석: ${c.result} - 주의: ${c.caution}`)
              .join(" ")
          : "검출 근거 부족으로 조합 해석은 보수적으로 유보했습니다.",
    },
    {
      key: "special-patterns",
      title: palmMapEngineText("palmMap.015"),
      content:
        specialPatterns?.detected?.length
          ? specialPatterns.detected
              .map(
                (item, index) =>
                  `${index + 1}) ${item.label} - 확신도 ${confidenceToneKo(item.confidence)} - 해석: ${item.summary}`,
              )
              .join(" ")
          : "M자/막쥔 등 특수 패턴은 이번 촬영에서 명확 근거가 부족해 일반 손금 해석을 우선했습니다.",
    },
    {
      key: "scores",
      title: palmMapEngineText("palmMap.016"),
      content: `연애는 ${scoreFlowKo(scores.love)}. 직업은 ${scoreFlowKo(scores.career)}. 재물은 ${scoreFlowKo(scores.wealth)}. 에너지는 ${scoreFlowKo(scores.vitality)}. 창작은 ${scoreFlowKo(scores.creativity)}. 소통은 ${scoreFlowKo(scores.communication)}. 이 흐름은 절대 예언이 아니라 현재 손금 구조에서 읽힌 상대적 기운입니다.`,
    },
    {
      key: "strengths",
      title: palmMapEngineText("palmMap.017"),
      content: strengths.length ? strengths.join(" ") : "강점 근거가 충분하지 않아 보수적으로 유지했습니다.",
    },
    {
      key: "cautions",
      title: palmMapEngineText("palmMap.018"),
      content: cautions.length ? cautions.join(" ") : "주의점 근거가 충분하지 않아 보수적으로 유지했습니다.",
    },
    {
      key: "advice",
      title: palmMapEngineText("palmMap.019"),
      content: nextStepForPurpose(analysisPurpose),
    },
  ];

  return sections;
}

function lineToOverlayPath(line) {
  if (!line?.detected) return null;
  return linePathToSvg(line.path || []);
}

function analyzePalmHandInput(input = {}) {
  const uploadedHandSide = String(input.uploadedHandSide || "right").toLowerCase() === "left" ? "left" : "right";
  const dominantHand = String(input.dominantHand || "right").toLowerCase();
  const analysisPurpose = String(input.analysisPurpose || "general").toLowerCase();

  const imageQuality = {
    brightness: ["good", "normal", "dark"].includes(String(input?.imageQuality?.brightness))
      ? String(input.imageQuality.brightness)
      : "normal",
    sharpness: ["good", "normal", "blurry"].includes(String(input?.imageQuality?.sharpness))
      ? String(input.imageQuality.sharpness)
      : "normal",
    contrast: ["good", "normal", "low"].includes(String(input?.imageQuality?.contrast))
      ? String(input.imageQuality.contrast)
      : "normal",
    palmCoverage: clamp(toNumber(input?.imageQuality?.palmCoverage, 0), 0, 1),
  };

  const inputLandmarks = input.handLandmarks && typeof input.handLandmarks === "object" ? input.handLandmarks : {};
  const hasInputLandmarks = isLandmarkSetValid(collectLandmarkMap(inputLandmarks));
  let lineCandidates = Array.isArray(input.lineCandidates) ? input.lineCandidates : [];
  const hasInputLineCandidates = lineCandidates.length > 0;
  const allowSyntheticFallback = input.allowSyntheticFallback === true;
  const extraction = deriveLineCandidatesFromImage(input.rawImage || null, {
    hasLineCandidates: lineCandidates.length > 0,
    hasHandLandmarks: hasInputLandmarks,
  });

  const fallbackLandmarks = allowSyntheticFallback && extraction.extractionAttempted && !hasInputLandmarks
    ? buildSyntheticPalmLandmarks(extraction.seed)
    : null;

  const effectiveLandmarks = fallbackLandmarks || inputLandmarks;

  let coord = normalizePalmCoordinateSystem({
    handLandmarks: effectiveLandmarks,
    lineCandidates,
    uploadedHandSide,
  });

  if (allowSyntheticFallback && lineCandidates.length === 0 && coord.ok && extraction.extractionAttempted) {
    const synthetic = buildSyntheticLineCandidates(coord, extraction.seed);
    if (synthetic.length > 0) {
      lineCandidates = synthetic;
      extraction.extractedCandidates = synthetic;
      extraction.warnings = [
        ...extraction.warnings,
        "handLandmarks/lineCandidates가 없어 이미지 기반 fallback 좌표를 생성했습니다.",
      ];
      coord = normalizePalmCoordinateSystem({
        handLandmarks: effectiveLandmarks,
        lineCandidates,
        uploadedHandSide,
      });
    }
  }

  const hasLandmarks = coord.ok && hasInputLandmarks;
  const hasTrustedLines = coord.ok && hasInputLineCandidates;
  const isPalmDetected = hasLandmarks || hasTrustedLines;

  const roles = determineHandRoles(dominantHand);
  const sideRole = uploadedHandSide === "left" ? roles.leftHandRole : roles.rightHandRole;

  const handShape = coord.ok
    ? classifyHandShapeFromLandmarks(coord.orientedLandmarks || coord.normalizedLandmarks)
    : {
        type: "mixed",
        labelKo: "혼합형 손",
        palmRatio: null,
        fingerRatio: null,
        reason: "랜드마크 부족으로 손형 판정 보류",
        keywords: ["보수적 해석"],
        metrics: {
          palmLength: null,
          palmWidth: null,
          middleFingerLength: null,
          averageFingerLength: null,
        },
      };

  const lines = coord.ok
    ? classifyPalmLines(lineCandidates, coord)
    : {
        lifeLine: { detected: false, confidence: "unknown", lengthLabel: "unknown", depthLabel: "unknown", curvatureLabel: "unknown", breaks: 0, branches: 0, startZone: "unknown", endZone: "unknown", path: [], score: 0, avgY: null, id: null, reason: "좌표계 미구성" },
        headLine: { detected: false, confidence: "unknown", lengthLabel: "unknown", depthLabel: "unknown", curvatureLabel: "unknown", breaks: 0, branches: 0, startZone: "unknown", endZone: "unknown", path: [], score: 0, avgY: null, id: null, reason: "좌표계 미구성" },
        heartLine: { detected: false, confidence: "unknown", lengthLabel: "unknown", depthLabel: "unknown", curvatureLabel: "unknown", breaks: 0, branches: 0, startZone: "unknown", endZone: "unknown", path: [], score: 0, avgY: null, id: null, reason: "좌표계 미구성" },
        fateLine: { detected: false, confidence: "unknown", lengthLabel: "unknown", depthLabel: "unknown", curvatureLabel: "unknown", breaks: 0, branches: 0, startZone: "unknown", endZone: "unknown", path: [], score: 0, avgY: null, id: null, reason: "좌표계 미구성" },
        sunLine: { detected: false, confidence: "unknown", lengthLabel: "unknown", depthLabel: "unknown", curvatureLabel: "unknown", breaks: 0, branches: 0, startZone: "unknown", endZone: "unknown", path: [], score: 0, avgY: null, id: null, reason: "좌표계 미구성" },
        moneyLine: { detected: false, confidence: "unknown", lengthLabel: "unknown", depthLabel: "unknown", curvatureLabel: "unknown", breaks: 0, branches: 0, startZone: "unknown", endZone: "unknown", path: [], score: 0, avgY: null, id: null, reason: "좌표계 미구성" },
        marriageLine: { detected: false, confidence: "unknown", lengthLabel: "unknown", depthLabel: "unknown", curvatureLabel: "unknown", breaks: 0, branches: 0, startZone: "unknown", endZone: "unknown", path: [], score: 0, avgY: null, id: null, reason: "좌표계 미구성" },
        communicationLine: { detected: false, confidence: "unknown", lengthLabel: "unknown", depthLabel: "unknown", curvatureLabel: "unknown", breaks: 0, branches: 0, startZone: "unknown", endZone: "unknown", path: [], score: 0, avgY: null, id: null, reason: "좌표계 미구성" },
        featureCount: 0,
      };

  for (const key of ["lifeLine", "headLine", "heartLine", "fateLine", "sunLine", "moneyLine", "marriageLine", "communicationLine"]) {
    const line = lines[key];
    if (!line || typeof line !== "object") continue;
    if (!Number.isFinite(toNumber(line.normalizedLength, NaN))) line.normalizedLength = 0;
    if (!Number.isFinite(toNumber(line.depthScore, NaN))) line.depthScore = 0;
    if (!Number.isFinite(toNumber(line.curvatureScore, NaN))) line.curvatureScore = 0;
  }

  const mounts = analyzeMounts(lines, coord, imageQuality);
  const specialPatterns = detectSpecialPatterns(lines, coord);
  const combinations = buildCombinationInsights({ lines, mounts, handShape });
  const scores = computeDomainScores(lines, mounts, handShape);
  const strengths = buildStrengths(lines, handShape, mounts);
  const cautions = buildCautions(lines, mounts);

  const handReading = {
    handShape: {
      type: handShape.type,
      labelKo: handShape.labelKo,
      palmRatio: handShape.palmRatio == null ? "unknown" : String(handShape.palmRatio),
      fingerRatio: handShape.fingerRatio == null ? "unknown" : String(handShape.fingerRatio),
      summary: handShapeSummary(handShape),
    },
    majorLines: {
      lifeLine: mapLineToCanonicalMajor(lines.lifeLine, "lifeLine"),
      headLine: mapLineToCanonicalMajor(lines.headLine, "headLine"),
      heartLine: mapLineToCanonicalMajor(lines.heartLine, "heartLine"),
      fateLine: mapLineToCanonicalMajor(lines.fateLine, "fateLine"),
    },
    minorLines: {
      sunLine: mapLineToMinor(lines.sunLine, "태양선", "sunLine"),
      moneyLine: mapLineToMinor(lines.moneyLine, "재물선", "moneyLine"),
      marriageLine: mapLineToMinor(lines.marriageLine, "결혼선", "marriageLine"),
      mercuryLine: mapLineToMinor(lines.communicationLine, "소통선", "mercuryLine"),
    },
    mounts: {
      venus: { fullness: mounts.venus.fullness, summary: mounts.venus.summary },
      moon: { fullness: mounts.moon.fullness, summary: mounts.moon.summary },
      jupiter: { fullness: mounts.jupiter.fullness, summary: mounts.jupiter.summary },
      saturn: { fullness: mounts.saturn.fullness, summary: mounts.saturn.summary },
      sun: { fullness: mounts.sun.fullness, summary: mounts.sun.summary },
      mercury: { fullness: mounts.mercury.fullness, summary: mounts.mercury.summary },
      mars: { fullness: mounts.mars.fullness, summary: mounts.mars.summary },
    },
    scores,
    overall: {
      title: `손금 지도 종합 (${uploadedHandSide === "left" ? "왼손" : "오른손"})`,
      summary: buildComprehensiveSummary({
        handShape,
        lines,
        mounts,
        role: sideRole,
        analysisPurpose,
        combinations,
        specialPatterns,
      }),
      strengths,
      cautions,
      recommendedActions: [
        nextStepForPurpose(analysisPurpose),
        "결정을 서두르게 된다면 지금 정할 일과 조금 더 알아볼 일을 나눠 보세요.",
        "상대에게 바라는 점이 있다면 서로 어떤 기대를 하고 있는지 물어보세요.",
        "자주 쓰는 돈부터 어디에, 왜 썼는지 살펴보세요.",
        "일이 쌓였다면 지금 끝낼 수 있는 가장 작은 일부터 골라 보세요.",
      ],
    },
  };

  const sectionBlocks = buildSectionBlocks({
    role: sideRole,
    handShape,
    lines,
    mounts,
    scores,
    combinations,
    specialPatterns,
    strengths,
    cautions,
    analysisPurpose,
  });

  const lineVariants = {
    lifeLine: resolveLineVariant("lifeLine", lines.lifeLine),
    headLine: resolveLineVariant("headLine", lines.headLine),
    heartLine: resolveLineVariant("heartLine", lines.heartLine),
    fateLine: resolveLineVariant("fateLine", lines.fateLine),
  };

  const recognitionData = {
    handSide: uploadedHandSide,
    handRole: sideRole,
    handRoleLabel: roleLabelKo(sideRole),
    palmDetected: isPalmDetected,
    imageQuality,
    handShape: {
      type: handShape.type,
      labelKo: handShape.labelKo,
      palmRatio: handShape.palmRatio,
      fingerRatio: handShape.fingerRatio,
      reason: handShape.reason,
      metrics: handShape.metrics,
    },
    lines: {
      lifeLine: { ...lines.lifeLine, variant: lineVariants.lifeLine },
      headLine: { ...lines.headLine, variant: lineVariants.headLine },
      heartLine: { ...lines.heartLine, variant: lineVariants.heartLine },
      fateLine: { ...lines.fateLine, variant: lineVariants.fateLine },
      sunLine: lines.sunLine,
      moneyLine: lines.moneyLine,
      marriageLine: lines.marriageLine,
      communicationLine: lines.communicationLine,
    },
    mounts,
    specialPatterns,
    combinations,
    sections: sectionBlocks,
    extraction,
  };

  const overlayPaths = {
    lifeLine: lineToOverlayPath(lines.lifeLine),
    headLine: lineToOverlayPath(lines.headLine),
    heartLine: lineToOverlayPath(lines.heartLine),
    fateLine: lineToOverlayPath(lines.fateLine),
  };

  return applySafetyExpressionFilter({
    uploadedHandSide,
    handRole: sideRole,
    handReading,
    recognitionData,
    specialPatterns,
    overlayPaths,
    hasMajorDetected:
      isPalmDetected && (lines.lifeLine.detected || lines.headLine.detected || lines.heartLine.detected || lines.fateLine.detected),
  });
}

module.exports = {
  SAFETY_BANNED_PHRASES,
  MOUNT_GUIDE_TEXT,
  normalizePalmCoordinateSystem,
  classifyHandShapeFromLandmarks,
  classifyPalmLines,
  determineHandRoles,
  deriveLineCandidatesFromImage,
  buildCombinationInsights,
  resolveLineVariant,
  applySafetyExpressionFilter,
  analyzePalmHandInput,
};
