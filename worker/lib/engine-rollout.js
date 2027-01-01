// 승인 엔진 전환 스위치(docs/engine-audit/29-production-rollout.md).
// 🔴 [vars] 에 올리지 않는 이유: 워커 텍스트 바인딩 예산(128, 여유 2 유지)이 이미 꽉 차 있다 —
//    scripts/lib/worker-binding-budget.mjs. 이 표는 바인딩을 쓰지 않는다.
// 새 요청에만 적용되고 저장된 결과는 각자의 핀을 따른다. 되돌리기는 이 표의 줄을 지우는 revert 다.
// 천문 계산을 독립 검증하지 못한 ASTROLOGY·VEDIC·SUKUYO 의 소비자 사실 플래그는 일부러 뺐다.
export const ENGINE_ROLLOUT_FLAGS = Object.freeze({
  SAJU_GYEOKGUK_AUTHORITY_V2: 'true',
  ZIWEI_CALENDAR_AUTHORITY_V2: 'true',
  YEONGNYANGI_NATAL_PROFILE_V1: 'true',
  SAJU_CONSUMER_FACTS_V1: 'true',
  ZIWEI_CONSUMER_FACTS_V1: 'true',
  TAROT_CONSUMER_FACTS_V1: 'true',
  // SUKUYO_IMD_NEW_ORDERS_V1 은 다시 껐다(2026-11-07). 켜면 검증 구간 밖 출생의 영냥이 숙요 무료 운세·개인 질문이
  // PRECISION_UNAVAILABLE 503 으로 막힌다. 범위 밖을 기존 계산으로 넘기도록 provider 를 고친 뒤에만 다시 켠다.
  // 질문 직답·마스터 조언 렌즈(worker/lib/consultation-answer-contract.js). 생성 시작 때 고정되어 재개 중에는 바뀌지 않는다.
  CONSULTATION_ANSWER_VOICE_V1: 'true',
  // Trait-First 1차 6종 성향 장 근거 주입(worker/lib/trait-profile/). 새 세션만 시작 때 고정, 진행 중·옛 세션은 OFF 로 끝난다.
  // 골든셋: docs/handoff/trait-first-phase5-verification.md (2026-11-22 게이트 C 승인).
  TRAIT_FIRST_SAJU: 'true',
  // 정본 신살 사실 블록(lib/saju/natal-core/shinsal/) 주입. 값은 소비처 id CSV, 'true' 는 전부 켠다. 빈 값이면 전부 끈다.
  // 소비처는 shinsalFactsOn(env, id) 로만 읽는다. 블록은 프롬프트 때 계산되고 해시·다이제스트에 넣지 않는다.
  SAJU_SHINSAL_FACTS_V1: 'prompt-hub,free-saju,natal-static,saju-ai,new-year,life-book,heukwol,neo,tea-house,love-codex,karma,guardian,fusion,saju-compat',
  // 정본 액땜 케이스(lib/saju/remedy/) 주입·카드. 값은 소비처 id CSV(today-saju, natal-static, samjae, new-year, heukwol,
  // tea-house, ziwei-ai), 'true' 는 전부 켠다. 빈 값이면 전부 끈다. 소비처는 remedyFactsOn(env, id) 로만 읽는다.
  SAJU_REMEDY_FACTS_V1: 'today-saju,natal-static,samjae,new-year,heukwol,tea-house,ziwei-ai',
  // 인생 보정(좋았던 해·힘들었던 해, docs/context/life-calibration.md). 2027-01-01 처리방침 개정 시행과 함께 켰다(네오 지시).
  // 값은 소비처 id CSV. api 는 입력·철회·삭제 API 이므로 소비처를 꺼도 남긴다. 'true' 는 쓰지 않는다 — 운의 길흉을 직접 묻는
  // 상품에만 싣는다(영냥이, 연이·네오 한 질문 상담 fortune-chat, 신년운세 new-year 총운 장, 연이 찻집 사주, 사주 AI 상담). neo·love-codex·fusion 은 배선은 있지만 일부러 넣지 않았다.
  // 새 기록에만 고정되고, id 를 지우면 저장된 핀이 있어도 그 소비처는 꺼진다(lifeCalibrationPinned).
  LIFE_CALIBRATION_V1: 'api,yeongnyangi,fortune-chat,new-year,tea-house,saju-ai',
  // 승인 판정 주문에 타고난 성향 근거를 판정 규칙과 함께 싣는다(worker/lib/natal-trait-evidence.js, 2026-12-17). 값은 소비처 id CSV, 'true' 는 전부.
  // 새 기록을 시작할 때만 읽고, 만든 줄을 기록에 그대로 저장한다. 비우면 새 기록부터 빠지고 저장된 줄은 그 기록이 끝날 때까지 쓴다.
  NATAL_TRAIT_FACTS_V1: 'fusion,guardian,love-codex',
  // 성향 프로필 2판(worker/lib/trait-profile/frame.js, 2026-12-17). 값은 상품 id CSV, 'true' 는 전부. 빈 값이면 모두 1판 그대로다.
  // 새 기록을 시작할 때만 읽고 판(v2)을 기록에 고정한다. 비우면 새 기록부터 1판으로 돌아가고 시작한 기록은 2판으로 끝난다.
  // yeongnyangi-*: 영냥이 28종과 무료 운세(worker/yeongnyangi/fortune/trait-reading.ts). 한 상품을 끄려면 그 id 만 지운다.
  TRAIT_PROFILE_V2: [
    'yeongnyangi-saju-mackerel', 'yeongnyangi-saju-salmon', 'yeongnyangi-saju-flounder', 'yeongnyangi-saju-tuna',
    'yeongnyangi-ziwei-mackerel', 'yeongnyangi-ziwei-salmon', 'yeongnyangi-ziwei-flounder', 'yeongnyangi-ziwei-tuna',
    'yeongnyangi-sukuyo-mackerel', 'yeongnyangi-sukuyo-salmon', 'yeongnyangi-sukuyo-flounder', 'yeongnyangi-sukuyo-tuna',
    'yeongnyangi-vedic-mackerel', 'yeongnyangi-vedic-salmon', 'yeongnyangi-vedic-flounder', 'yeongnyangi-vedic-tuna',
    'yeongnyangi-astrology-mackerel', 'yeongnyangi-astrology-salmon', 'yeongnyangi-astrology-flounder', 'yeongnyangi-astrology-tuna',
    'yeongnyangi-tarot-mackerel', 'yeongnyangi-tarot-salmon', 'yeongnyangi-tarot-flounder', 'yeongnyangi-tarot-tuna',
    'yeongnyangi-fusion-saju-ziwei', 'yeongnyangi-fusion-sukuyo-vedic', 'yeongnyangi-fusion-astrology-tarot', 'yeongnyangi-fusion-all',
    'yeongnyangi-free',
    // 2026-12-17 2-3a: 초융합, 연이·네오 운명 상담, 인연의 서, 네오 작전실, 카르마, 찻집 사주. 새 한국어 상담부터 성향 묶음(worker/lib/consultation-trait-pack.js)을 저장한다.
    'fusion', 'guardian', 'love-codex', 'neo', 'karma', 'tea-house',
    // 2026-12-17 2-3b: 같은 묶음을 쓰는 사주 궁합.
    'saju-compat-premium', 'saju-compat', 'relationship-boundary-test', 'naming-prompt', 'sibyl-annual', 'destiny-compass',
    // 숙요 상담(worker/lib/sukuyo-reading-traits.js). 아래 월숙표 스위치도 켜져 있어야 성향이 실린다.
    'sukuyo-compatibility-ai', 'tea-house-sukuyo', 'guardian-sukuyo',
    // 2026-12-17 2-5a: 타로 상담(worker/lib/tarot-trait-reading.js). 타고난 성격이 아니라 카드가 비추는 지금의 태도다.
    'love-tarot', 'mindscan', 'tarot-oracle', 'celestial-harmony', 'tea-house-tarot',
    // 2026-12-17 2-4b: 별 체계 상담(worker/lib/consultation-trait-start.js). 자미두수 상담·심화, 점성 상담, 베다 상담, 나크샤트라.
    'ziwei-ai', 'ziwei-deep', 'astrology-ai', 'vedic-ai', 'nakshatra-ai',
    // 질문 AI 4종(worker/lib/feature-question-traits.js).
    'ziwei_ai_prompt_generator', 'sukuyo_ai_prompt_generator', 'astrology_ai_prompt_generator', 'vedic_ai_prompt_generator',
    // 휴먼 디자인 프리미엄 리포트. 계산된 타입·내적 권위·프로파일의 뜻만 쓴다.
    'human-design-report',
    // 2026-12-17 2-5b: 출생 판 없이 계산된 입력으로 읽는 상담(worker/lib/recognition-first.js). 애니멀 토템(출생 정보를 주면 사주 2판), 손금, 반려동물 사주, 정신분석 해몽, 요가 코스.
    'animal-totem', 'palm', 'pet-saju-ai', 'dream', 'yoga-guru',
  ].join(','),
  // 본명숙을 음력 월숙표로 세는 상품 id CSV(worker/lib/natal-mansion.js, 2026-12-17 사용자 승인). 'true' 는 전부. 빈 값이면 모두 달 황경 방식이다.
  // 🔴 상품끼리 다른 숙이 나오지 않게 숙요를 쓰는 모든 상품을 한꺼번에 켜고 끈다. 새 기록에만 고정되고 이미 산 결과는 바뀌지 않는다.
  //    브라우저 계산(js/core/sukuyo-astronomy.js LUNAR_TABLE_ON)도 함께 바꾼다. __tests__/ui/sukuyo-lunar-table.test.mjs 가 두 값을 대조한다.
  NATAL_MANSION_LUNAR_TABLE_V1: 'true',
  // 영냥이 장 입력을 실측 청구 계수(한글 0.4945·ASCII 0.3801·기타 1.3398)로 세어 45,000 아래로 깎고, Gemini 가 50,000 초과로
  // 거절하면 같은 장을 더 작게 다시 만든다(worker/yeongnyangi/providers/input-budget.ts, 2026-12-18 2-6b).
  // 새 주문을 준비할 때만 읽고 판(snapshot.inputBudget)을 고정한다. 끄면 새 주문부터 0.38 예산이고 시작한 주문은 그대로 끝난다.
  YEONGNYANGI_BILLED_INPUT_BUDGET_V1: 'true',
  // 영냥이 질문 상담·토스 연이 편지의 이어 묻기 추천 질문 3개(lib/fortune/follow-up-suggestions.mjs, 2026-12-18 2-7). 질문 답 장이
  // 선택 필드로 0~3개를 내고 모자라면 준비 문장으로 채워 저장한다. 새 한국어 주문을 준비할 때 판(snapshot.followUpSuggest)을 고정하고,
  // 'false' 로 끄면 새 주문은 고정하지 않고 생성 중인 주문도 추천을 요청하지 않는다. 이미 저장된 추천은 그대로 남는다.
  YEONGNYANGI_FOLLOWUP_SUGGESTIONS_V1: 'true',
  // 영냥이 단일 체계 질문 상담의 질문 갈래 구성(worker/yeongnyangi/fortune/life-consultation-contract.ts, 2026-12-18 사용자 선택
  // "질문 중심 7장", "고등어 먼저"). 값은 등급 id CSV, 'true' 는 전부(코드는 지금 고등어만 받는다). 한국어 새 주문을 준비할 때만 읽고
  // 장 구성은 주문에 저장된다. 비우면 새 주문부터 일·돈·사랑 장 구성으로 돌아가고 시작한 주문은 저장된 구성으로 끝난다.
  YEONGNYANGI_QUESTION_BRANCHES_V1: 'mackerel',
});

const rolledOut = new WeakMap();

// 격리 안에서 env 동일성을 유지한다. [vars] 에 같은 키가 있으면 그 값이 이긴다.
export function engineRolloutEnv(env) {
  if (!env || typeof env !== 'object') return env;
  let next = rolledOut.get(env);
  if (!next) {
    next = { ...ENGINE_ROLLOUT_FLAGS, ...env };
    rolledOut.set(env, next);
  }
  return next;
}

// fetch·queue·scheduled 는 모두 (입력, env, ctx) 형태다.
export function withEngineRollout(handlers) {
  return Object.fromEntries(Object.entries(handlers).map(([name, handler]) => [
    name,
    (input, env, ...rest) => handler.call(handlers, input, engineRolloutEnv(env), ...rest),
  ]));
}

// 인생 보정(docs/context/life-calibration.md) 스위치. 값은 위 표의 LIFE_CALIBRATION_V1(소비처 id CSV)이다.
// 표에서 id 를 지우면 그 소비처가 꺼지고, 줄을 통째로 비우면 전부 꺼진다. 국외이전 고지는 2027-01-01 처리방침에 있다.
export function lifeCalibrationOn(env, id) {
  const raw = String(env?.LIFE_CALIBRATION_V1 ?? '').trim();
  if (!raw) return false;
  if (raw === 'true') return true;
  const want = String(id || '').trim();
  if (!want) return false;
  return raw.split(',').map((part) => part.trim()).filter(Boolean).includes(want);
}

// 인생 보정 LLM 블록 핀(P4). 신살 핀과 같은 규칙: 새 기록에만 meta.lifeCalibration 을 넣고, 생성·재시도·재개는
// lifeCalibrationPinned 로 읽는다. 키 없는 기존 기록은 플래그를 켜도 off, 플래그를 비우면 핀이 있어도 off(킬 스위치).
export const LIFE_CALIBRATION_META = 'life-calibration-v1';

export function selectLifeCalibration(env, id) {
  return lifeCalibrationOn(env, id) ? LIFE_CALIBRATION_META : null;
}

export function lifeCalibrationPinned(meta, env, id) {
  return meta?.lifeCalibration === LIFE_CALIBRATION_META && lifeCalibrationOn(env, id);
}

// 신살 사실 블록 소비처 스위치. env.SAJU_SHINSAL_FACTS_V1 이 'true' 면 전부, CSV 면 목록에 든 id 만 켠다.
export function shinsalFactsOn(env, id) {
  const raw = String(env?.SAJU_SHINSAL_FACTS_V1 ?? '').trim();
  if (!raw) return false;
  if (raw === 'true') return true;
  const want = String(id || '').trim();
  if (!want) return false;
  return raw.split(',').map((part) => part.trim()).filter(Boolean).includes(want);
}

// 타고난 성향 근거 소비처 스위치. env.NATAL_TRAIT_FACTS_V1 이 'true' 면 전부, CSV 면 목록에 든 id 만 켠다.
export function natalTraitFactsOn(env, id) {
  const raw = String(env?.NATAL_TRAIT_FACTS_V1 ?? '').trim();
  return raw === 'true' || (Boolean(id) && raw.split(',').map((part) => part.trim()).includes(id));
}

// 성향 프로필 2판 소비처 스위치. env.TRAIT_PROFILE_V2 가 'true' 면 전부, CSV 면 목록에 든 상품 id 만 켠다.
export function traitProfileV2On(env, id) {
  const raw = String(env?.TRAIT_PROFILE_V2 ?? '').trim();
  return raw === 'true' || (Boolean(id) && raw.split(',').map((part) => part.trim()).includes(id));
}

// 본명숙 월숙표 소비처 스위치. env.NATAL_MANSION_LUNAR_TABLE_V1 이 'true' 면 전부, CSV 면 목록에 든 상품 id 만 켠다.
export function natalMansionLunarTableOn(env, id) {
  const raw = String(env?.NATAL_MANSION_LUNAR_TABLE_V1 ?? '').trim();
  return raw === 'true' || (Boolean(id) && raw.split(',').map((part) => part.trim()).includes(id));
}

// 신살 블록 핀. 새 기록·세션을 만들 때 selectShinsalFacts 값을 meta.shinsalFacts 에 넣고,
// 생성·재시도·재개는 shinsalFactsPinned 로 읽는다. 키 없는 기존 기록은 플래그를 켜도 영구 off,
// 핀이 있어도 플래그를 끄면 off(킬 스위치). 블록 자체는 프롬프트 때 계산하고 meta 에 저장하지 않는다.
export const SHINSAL_FACTS_META = 'shinsal-facts-v1';

export function selectShinsalFacts(env, id) {
  return shinsalFactsOn(env, id) ? SHINSAL_FACTS_META : null;
}

export function shinsalFactsPinned(meta, env, id) {
  return meta?.shinsalFacts === SHINSAL_FACTS_META && shinsalFactsOn(env, id);
}

// 액땜 소비처 스위치. env.SAJU_REMEDY_FACTS_V1 이 'true' 면 전부, CSV 면 목록에 든 id 만 켠다.
export function remedyFactsOn(env, id) {
  const raw = String(env?.SAJU_REMEDY_FACTS_V1 ?? '').trim();
  if (!raw) return false;
  if (raw === 'true') return true;
  const want = String(id || '').trim();
  if (!want) return false;
  return raw.split(',').map((part) => part.trim()).filter(Boolean).includes(want);
}

// 액땜 핀. 새 기록·세션을 만들 때 selectRemedyFacts 값을 meta.remedyFacts 에 넣고, 생성·재시도·재개는
// remedyFactsPinned 로 읽는다. 키 없는 기존 기록은 플래그를 켜도 영구 off, 핀이 있어도 플래그를 끄면 off(킬 스위치).
export const REMEDY_FACTS_META = 'remedy-facts-v1';

export function selectRemedyFacts(env, id) {
  return remedyFactsOn(env, id) ? REMEDY_FACTS_META : null;
}

export function remedyFactsPinned(meta, env, id) {
  return meta?.remedyFacts === REMEDY_FACTS_META && remedyFactsOn(env, id);
}
