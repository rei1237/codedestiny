#!/usr/bin/env node
/**
 * worker/wrangler.toml ↔ worker/wrangler.staging.toml 드리프트 차단.
 *
 * 왜 필요한가 — 스테이징은 프로덕션의 리허설이어야 의미가 있다. 두 설정이 조용히 갈라지면
 * "스테이징에서는 됐는데 프로덕션에서 안 되는" 변경이 통과하고, 그 순간 스테이징은 검증 도구가
 * 아니라 오해의 근원이 된다. wrangler 의 [env.*] 는 vars·r2_buckets·ai 를 상속하지 않아 어차피
 * 두 벌을 유지해야 하므로, 두 벌이 어긋나지 않게 만드는 것이 이 가드의 일이다.
 *
 * fail-closed 설계:
 *  - 검사 대상을 손으로 열거하지 않는다. 두 파일에서 키를 **전수 발견**하고, 아래 분류 중
 *    어디에도 속하지 않는 차이가 하나라도 있으면 실패한다(미분류 = 실패).
 *  - 파일이 없으면 skip 이 아니라 실패한다.
 *  - DIVERGENT 로 선언해 놓고 값이 같으면 실패한다. 낡은 허용목록은 허용목록이 아니다.
 *
 * 🔴 이 검사가 실패했을 때 worker/wrangler.toml 의 **구조**(라우트·크론·바인딩·compatibility_*)를
 *    고쳐서 맞추지 말 것 — CLAUDE.md 규칙 4 가 금지한다. 스테이징 파일을 고치거나, [vars] 라면
 *    양쪽에 같은 키를 넣어라.
 */

import { readFileSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TAG = "[verify-worker-config-parity]";
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const PRODUCTION_CONFIG = "worker/wrangler.toml";
const STAGING_CONFIG = "worker/wrangler.staging.toml";

/**
 * 구조 키 — 반드시 동일해야 하고 허용목록으로 예외를 둘 수 없다.
 * 여기가 갈라지면 두 워커는 더 이상 같은 런타임이 아니다.
 */
const STRUCTURAL_KEYS = new Set([
  "main",
  "compatibility_date",
  "compatibility_flags",
  "minify",
  "workers_dev",
  "ai.binding",
]);

/**
 * 의도적으로 **달라야** 하는 키. 양쪽에 다 있어야 하고 값이 같으면 실패한다.
 * (같다 = 스테이징이 프로덕션 자원을 가리키고 있다는 뜻이다.)
 */
const MUST_DIFFER_KEYS = new Set([
  // Approved production account/recovery activation; staging stays closed.
  "vars.TOSS_RELEASE_READY",
  // 운영은 출시 승인된 상품만 판매하고 스테이징은 전체를 검수한다.
  "vars.CONCEPT_CONSULT_V1",
  'queues.producers.YEONGNYANGI_QUEUE.queue',
  'queues.consumers.consultation.queue',
  'queues.producers.GGUL_DELIVERY_QUEUE.queue',
  'queues.consumers.ggul.queue',
  'queues.consumers.ggul.dead_letter_queue',
  'queues.consumers.ggul-dlq.queue',
  "name",
  "routes",
  "triggers.crons",
  "r2_buckets.FEEDBACK_IMAGES_BUCKET.bucket_name",
  "r2_buckets.INSIGHT_IMAGES_BUCKET.bucket_name",
  "vars.AUTH_FRONTEND_BASE_URL",
  "vars.SITE_BASE_URL",
  "vars.AUTH_API_BASE_URL",
  "vars.AUTH_URL",
  "vars.NEXTAUTH_URL",
  "vars.GOOGLE_OAUTH_CALLBACK",
  "vars.NAVER_OAUTH_CALLBACK",
  "vars.KAKAO_OAUTH_CALLBACK",
  "vars.MONGODB_DB_NAME",
  "vars.MONGO_APP_NAME",
  "vars.MONGO_PAYMENT_APP_NAME",
  // AI 실호출 차단 3종. 이 셋이 프로덕션과 같아지면 스테이징 테스트가 조용히 과금 경로를 탄다.
  // 🔴 "실제 잠금은 GEMINIF_API_KEY 미투입" 이라고 적혀 있었으나 사실이 아니었다 — Gemini 키를
  //    빼면 lib/llm-client.ts 의 폴백이 모든 요청을 env.AI.run 으로 내려보낸다. WORKERS_AI_ENABLED
  //    는 2026-08-23 까지 읽는 코드가 0건이라 그 폴백을 막지 못했고, isWorkersAiEnabled 로
  //    배선하면서 비로소 이 단언이 참이 됐다. 배선을 걷어내면 이 항목도 다시 거짓이 된다.
  "vars.WORKERS_AI_ENABLED",
  "vars.GUARDIAN_FORTUNE_LLM_PROVIDER",
  "vars.ENABLE_FUSION_FORTUNE_MOCK_FLOW",
]);

/** 스테이징에만 있어야 하는 키. 프로덕션에 나타나면 실패한다. */
// 운영 판매를 사용자가 승인한 컨셉 상담(2026-12-28, 신규 4종 2026-12-30). 늘리려면 별도 승인이 필요하다.
const APPROVED_CONCEPT_SALES = ['concept-feng-shui', 'concept-money-bowl', 'concept-nine-charm', 'concept-reunion-reading', 'concept-marriage-secret',
  'concept-success-path', 'concept-crush-reading', 'concept-slump-reading', 'concept-noble-and-foe'];

const STAGING_ONLY_KEYS = new Set([
  "vars.APP_ENV",
  "vars.STAGING_LLM_MOCK_ENABLED",
  "vars.CORS_ORIGIN",
  // 🔴 스테이징 1,000원 결제 테스트 모드의 두 스위치 중 하나. APP_ENV 와 **둘 다** 있어야 켜지고
  //    (worker/lib/portone.js resolveTestChargeAmountKRW), 둘 다 여기 선언돼 프로덕션 유입이 막힌다.
  //    프로덕션 toml 에 이 키가 들어오면 결제 금액이 조용히 바뀌므로 이 단언이 유일한 자동 방어다.
  "vars.PAYMENT_TEST_AMOUNT_KRW",
  // 🔴 여기 있는 이유가 다른 항목들과 다르다: "프로덕션에 오면 위험해서"가 아니라 **프로덕션에
  //    자리가 없어서**다. 워커 텍스트 바인딩 한도가 128개인데 이 키를 프로덕션 [vars] 에 넣으면
  //    129개가 되어 배포 자체가 code 10055 로 막힌다(run 34751376669 실측). 코드는 없는 값을
  //    false 로 읽으므로(worker/lib/result-share-snapshot.js:39) 프로덕션 동작은 "false" 와 같다.
  //    정적 셸 공유 버튼을 배선해 프로덕션에서 켤 때는, 이 줄을 빼기 전에 먼저 바인딩 한 자리를
  //    비워야 한다 — 선례 02560ce64.
  "vars.ENABLE_RESULT_SHARE",
  // 무료 운명 구조도 문장 다듬기 LLM 스위치(2026-10-06). 운영 활성화는 별도 결정이고, 옮길 때는 위와 같이
  // 워커 텍스트 바인딩 128 한도의 남은 자리를 먼저 확인한다. 코드는 없는 값을 꺼짐으로 읽는다.
  "vars.ENABLE_DESTINY_ANATOMY_REAL_LLM",
  // 운명 서사 턴 플레이(2027-01-02). 결제·안전 장치 전이라 운영에서 켜면 로그인 이용자가 LLM 을 무료로 쓴다.
  // 운영 toml 에 이 키가 들어오면 여기서 막힌다.
  "vars.DESTINY_STORY_PLAY_V1",
]);

/**
 * 양쪽에 **있어야 하고 켜져 있어야** 하는 보안 플래그.
 *
 * 위의 키별 비교는 "양쪽이 같은가"만 본다 — 한쪽만 지우면 잡지만, 둘을 함께 지우거나 함께
 * "false" 로 내리면 조용히 통과한다. 그 구멍은 가정이 아니라 실제 사고다:
 * GUARDIAN_FORTUNE_RATE_LIMIT_ENABLED 는 최초 기능 커밋(8b0d6bea5)부터 양쪽 [vars] 에 없어서
 * /api/fortune 의 유일한 요청 상한이 2026-08-30 까지 한 번도 켜진 적이 없었다(fail-open).
 *
 * 🔴 끌 이유가 생기면 값을 "false" 로 바꾸지 말고 이 목록에서 사유와 함께 빼라 — 그래야
 *    "꺼졌다"가 리뷰에 보인다.
 */
const REQUIRED_ON_KEYS = new Map([
  ["vars.GUARDIAN_FORTUNE_RATE_LIMIT_ENABLED", "true"],
]);

/**
 * 양쪽 설정에서 이 값이어야 하는 워커 배치.
 *
 * 2026-10-30 장애: 프로덕션 smart 배치가 워커를 홍콩(cf-placement: remote-HKG)으로 옮겼고, Gemini API 는
 * 홍콩을 지원하지 않아 countTokens 400 으로 유료 생성이 전부 막혔다. smart 는 위치를 스스로 고르므로
 * Gemini 지원 지역이면서 Atlas 서울 근처인 지역에 명시 고정한다. 키별 비교는 양쪽을 함께 smart 로
 * 바꾸면 조용히 통과하므로 값 자체를 고정한다.
 */
const PINNED_PLACEMENT = new Map([
  ["placement.mode", "targeted"],
  ["placement.region", "aws:ap-northeast-2"],
]);

/** 토스 파트너 API는 두 환경 모두 승인된 인증서와 실제 만료일을 가져야 한다. */
const REQUIRED_TOSS_MTLS = new Map([
  ["mtls_certificates.TOSS_MTLS.binding", "TOSS_MTLS"],
  ["mtls_certificates.TOSS_MTLS.certificate_id", "54538b62-1dfb-4189-a7af-9b1356c536bb"],
  ["vars.TOSS_MTLS_EXPIRES_AT", "2027-12-03T00:27:15Z"],
]);

const PRODUCTION_ORIGIN = "https://code-destiny.com";
const STAGING_ORIGIN = "https://staging.code-destiny.com";

// ── 최소 TOML 리더 ───────────────────────────────────────────────────────────
// 의존성을 늘리지 않기 위해 직접 읽는다(package-lock.json 은 수정 금지 대상이다).
// wrangler 설정이 쓰는 부분집합만 다룬다: 주석 · 문자열 · 불리언 · 정수 · 배열(다줄 포함) ·
// 인라인 테이블 · [table] · [[array of tables]].

function stripComment(line) {
  let inString = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i - 1] !== "\\") inString = !inString;
    if (ch === "#" && !inString) return line.slice(0, i);
  }
  return line;
}

function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let inString = false;
  let current = "";
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"' && text[i - 1] !== "\\") inString = !inString;
    if (!inString) {
      if (ch === "[" || ch === "{") depth += 1;
      if (ch === "]" || ch === "}") depth -= 1;
      if (ch === separator && depth === 0) {
        parts.push(current);
        current = "";
        continue;
      }
    }
    current += ch;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter((part) => part.length > 0);
}

function parseValue(raw) {
  const text = raw.trim();
  if (text.startsWith('"')) return JSON.parse(text);
  if (text === "true") return true;
  if (text === "false") return false;
  if (/^-?\d+$/.test(text)) return Number.parseInt(text, 10);
  if (text.startsWith("[")) {
    return splitTopLevel(text.slice(1, -1), ",").map(parseValue);
  }
  if (text.startsWith("{")) {
    const table = {};
    for (const pair of splitTopLevel(text.slice(1, -1), ",")) {
      const eq = pair.indexOf("=");
      table[pair.slice(0, eq).trim()] = parseValue(pair.slice(eq + 1));
    }
    return table;
  }
  throw new Error(`unsupported TOML value: ${text}`);
}

export function parseToml(text) {
  const lines = text.split(/\r?\n/);
  const root = {};
  const arrays = {};
  let context = root;

  for (let i = 0; i < lines.length; i += 1) {
    const line = stripComment(lines[i]).trim();
    if (!line) continue;

    const arrayTable = line.match(/^\[\[([^\]]+)\]\]$/);
    if (arrayTable) {
      const name = arrayTable[1].trim();
      if (!arrays[name]) arrays[name] = [];
      context = {};
      arrays[name].push(context);
      continue;
    }

    const table = line.match(/^\[([^\]]+)\]$/);
    if (table) {
      const name = table[1].trim();
      if (!root[name]) root[name] = {};
      context = root[name];
      continue;
    }

    const eq = line.indexOf("=");
    if (eq === -1) throw new Error(`unparsable TOML line ${i + 1}: ${line}`);
    const key = line.slice(0, eq).trim();
    let raw = line.slice(eq + 1).trim();

    // 다줄 배열: 대괄호 균형이 맞을 때까지 이어 붙인다.
    if (raw.startsWith("[")) {
      let depth = 0;
      const consume = (chunk) => {
        for (const ch of chunk) {
          if (ch === "[") depth += 1;
          if (ch === "]") depth -= 1;
        }
      };
      consume(raw);
      while (depth > 0 && i + 1 < lines.length) {
        i += 1;
        const next = stripComment(lines[i]).trim();
        raw += next;
        consume(next);
      }
    }

    context[key] = parseValue(raw);
  }

  return { root, arrays };
}

/** 설정을 `경로 → 값` 평면 맵으로 접는다. r2_buckets 는 순서가 아니라 binding 으로 키를 만든다. */
function flatten(text) {
  const { root, arrays } = parseToml(text);
  const flat = new Map();

  for (const [key, value] of Object.entries(root)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const [child, childValue] of Object.entries(value)) {
        flat.set(`${key}.${child}`, childValue);
      }
      continue;
    }
    flat.set(key, value);
  }

  for (const [name, entries] of Object.entries(arrays)) {
    for (const entry of entries) {
      const queueBinding = /^yeongnyangi-consultation-(production|staging)$/.test(entry.queue) ? 'consultation'
        : /^ggul-delivery-(production|staging)$/.test(entry.queue) ? 'ggul'
          : /^ggul-delivery-dlq-(production|staging)$/.test(entry.queue) ? 'ggul-dlq' : null;
      const binding = entry.binding || (name === 'queues.consumers' ? queueBinding : null);
      if (!binding) throw new Error(`[[${name}]] entry without a binding`);
      for (const [child, childValue] of Object.entries(entry)) {
        flat.set(`${name}.${binding}.${child}`, childValue);
      }
    }
  }

  return flat;
}

function render(value) {
  return JSON.stringify(value);
}

// ── 판정 ─────────────────────────────────────────────────────────────────────

/**
 * 파일 하나 안에서 지켜야 하는 불변식.
 *
 * 🔴 인증 쿠키는 Domain 속성 없이 SameSite=Lax 로 발급된다(worker/routes/auth.js appendAuthCookies).
 *    그래서 API 가 프론트와 다른 호스트에 있으면 교차 사이트가 되어 로그인 자체가 성립하지 않는다.
 *    "라우트가 프로덕션과 다르기만 하면 통과"로는 이걸 못 지킨다 — 스테이징 로그인이 조용히
 *    깨지는 가장 흔한 경로라 파일마다 따로 단언한다.
 */
function checkOriginInvariants(label, flat) {
  const failures = [];
  const apiBase = flat.get("vars.AUTH_API_BASE_URL");
  const frontendBase = flat.get("vars.AUTH_FRONTEND_BASE_URL");
  const routes = flat.get("routes");

  if (typeof apiBase !== "string" || typeof frontendBase !== "string") {
    failures.push(`${label}: AUTH_API_BASE_URL / AUTH_FRONTEND_BASE_URL 이 문자열이 아니다.`);
    return failures;
  }

  let apiHost = "";
  let frontendHost = "";
  try {
    apiHost = new URL(apiBase).host;
    frontendHost = new URL(frontendBase).host;
  } catch {
    failures.push(`${label}: base URL 을 파싱하지 못했다 (api=${apiBase}, frontend=${frontendBase}).`);
    return failures;
  }

  if (apiHost !== frontendHost) {
    failures.push(`${label}: AUTH_API_BASE_URL(${apiHost}) 과 AUTH_FRONTEND_BASE_URL(${frontendHost}) 의 호스트가 다르다. 쿠키가 교차 사이트가 되어 로그인이 성립하지 않는다.`);
  }

  const patterns = Array.isArray(routes) ? routes.map((route) => String(route?.pattern || "")) : [];
  if (!patterns.includes(`${apiHost}/api/*`)) {
    failures.push(`${label}: 라우트에 ${apiHost}/api/* 가 없다. 존 라우트가 없으면 /api 가 같은 오리진으로 오지 않아 인증 쿠키가 전달되지 않는다 (현재 라우트: ${patterns.join(", ") || "없음"}).`);
  }

  return failures;
}

export function compareConfigs(productionText, stagingText) {
  const failures = [];
  const production = flatten(productionText);
  const staging = flatten(stagingText);
  // Production uses the existing DB driver default, staging keeps its own
  // explicit profiler label. Compare the effective value, including the default.
  if (staging.has('vars.MONGO_APP_NAME') && !production.has('vars.MONGO_APP_NAME')) {
    const source = readFileSync(join(REPO_ROOT,'worker/lib/db.js'),'utf8');
    const fallback = source.match(/appName:\s*String\(getEnv\(env,\s*"MONGO_APP_NAME",\s*"([^"]+)"\)/)?.[1];
    if (fallback !== 'code-destiny-worker') failures.push('Production database profiler default changed');
    else production.set('vars.MONGO_APP_NAME',fallback);
  }
  if (staging.has('vars.MONGO_PAYMENT_APP_NAME') && !production.has('vars.MONGO_PAYMENT_APP_NAME')) {
    const source = readFileSync(join(REPO_ROOT, 'worker/lib/db.js'), 'utf8');
    const fallback = source.match(/appName:\s*String\(getEnv\(env,\s*"MONGO_PAYMENT_APP_NAME",\s*"([^"]+)"\)/)?.[1];
    if (fallback !== 'code-destiny-payments') failures.push('Production payment profiler default changed');
    else production.set('vars.MONGO_PAYMENT_APP_NAME', fallback);
  }
  failures.push(...checkOriginInvariants("프로덕션", production));
  failures.push(...checkOriginInvariants("스테이징", staging));
  const allKeys = new Set([...production.keys(), ...staging.keys(), ...STAGING_ONLY_KEYS]);

  for (const key of [...allKeys].sort()) {
    const inProduction = production.has(key);
    const inStaging = staging.has(key);
    const stagingOnly = STAGING_ONLY_KEYS.has(key);

    if (stagingOnly) {
      if (inProduction) {
        failures.push(`${key}: 스테이징 전용 키인데 프로덕션 설정에도 있다. 둘 중 하나가 잘못됐다.`);
      }
      if (!inStaging) {
        failures.push(`${key}: 스테이징 전용 키인데 스테이징 설정에 없다.`);
      }
      continue;
    }

    if (!inStaging) {
      failures.push(`${key}: 프로덕션에만 있고 스테이징에 없다. 스테이징 설정에 같은 키를 넣어라.`);
      continue;
    }
    if (!inProduction) {
      failures.push(`${key}: 스테이징에만 있다. 프로덕션에도 넣거나 STAGING_ONLY_KEYS 에 선언하라 — "스테이징에서만 켜진 플래그"는 허용하지 않는다.`);
      continue;
    }

    const same = render(production.get(key)) === render(staging.get(key));

    // The staging Worker has no live PG credentials; its sales catalog can stay closed during a production rollout.
    if (key === "vars.BUSINESS_API_SALES" && staging.get(key) === "") continue;

    if (STRUCTURAL_KEYS.has(key)) {
      if (!same) {
        failures.push(`${key}: 구조 키는 반드시 동일해야 한다 (프로덕션 ${render(production.get(key))} / 스테이징 ${render(staging.get(key))}). 허용목록으로 예외를 둘 수 없다.`);
      }
      continue;
    }

    if (MUST_DIFFER_KEYS.has(key)) {
      if (same) {
        failures.push(`${key}: 달라야 하는 키인데 값이 같다 (${render(production.get(key))}). 스테이징이 프로덕션 자원을 가리키고 있거나, 허용목록이 낡았다.`);
      }
      continue;
    }

    if (!same) {
      failures.push(`${key}: 값이 다른데 허용목록에 없다 (프로덕션 ${render(production.get(key))} / 스테이징 ${render(staging.get(key))}). 같게 맞추거나 MUST_DIFFER_KEYS 에 사유와 함께 선언하라.`);
    }
  }

  for (const [label, flat, expected] of [["프로덕션", production, "true"], ["스테이징", staging, "false"]]) {
    if (flat.get("vars.TOSS_RELEASE_READY") !== expected) failures.push(`vars.TOSS_RELEASE_READY: ${label} must be ${expected}`);
  }

  // 개별 단언 — "다르기만 하면 통과"로는 지킬 수 없는 것들.
  const conceptSale = String(production.get('vars.CONCEPT_CONSULT_V1') ?? '');
  if (conceptSale !== '0' && !conceptSale.split(',').every(key => APPROVED_CONCEPT_SALES.includes(key))) {
    failures.push('vars.CONCEPT_CONSULT_V1: 운영은 승인된 컨셉 상담만 판매하거나 중지할 수 있다.');
  }
  if (staging.get('vars.CONCEPT_CONSULT_V1') !== 'true') failures.push('vars.CONCEPT_CONSULT_V1: 스테이징 검수 설정을 확인하라.');
  const crons = staging.get("triggers.crons");
  if (Array.isArray(crons) && crons.length > 0) {
    failures.push(`triggers.crons: 스테이징 크론은 비어 있어야 한다 (현재 ${render(crons)}). 같은 스케줄이 양쪽에서 돌면 일일 태스크와 결제 재조정이 이중 실행된다.`);
  }

  for (const key of MUST_DIFFER_KEYS) {
    const value = staging.get(key);
    if (typeof value !== "string") continue;
    if (value.includes(PRODUCTION_ORIGIN) && !value.includes(STAGING_ORIGIN)) {
      failures.push(`${key}: 스테이징 값이 프로덕션 오리진(${PRODUCTION_ORIGIN})을 가리킨다.`);
    }
  }

  for (const [key, expected] of REQUIRED_ON_KEYS) {
    for (const [label, flat] of [["프로덕션", production], ["스테이징", staging]]) {
      const value = flat.get(key);
      if (value === expected) continue;
      const actual = value === undefined ? "키가 없다" : `${render(value)} 다`;
      failures.push(
        `${key}: ${label} 설정에서 ${render(expected)} 여야 하는데 ${actual}.`
        + " 이 플래그가 꺼지면 그 상한이 통째로 사라진다 — 끌 이유가 있으면 REQUIRED_ON_KEYS 에서 사유와 함께 빼라.",
      );
    }
  }

  for (const [key, expected] of PINNED_PLACEMENT) {
    for (const [label, flat] of [["프로덕션", production], ["스테이징", staging]]) {
      const value = flat.get(key);
      if (value === expected) continue;
      const actual = value === undefined ? "키가 없다" : `${render(value)} 다`;
      failures.push(
        `${key}: ${label} 설정에서 ${render(expected)} 여야 하는데 ${actual}.`
        + " smart 배치는 워커를 Gemini 미지원 지역(홍콩)으로 옮길 수 있다 — 바꿀 이유가 있으면 PINNED_PLACEMENT 를 사유와 함께 고쳐라.",
      );
    }
  }

  for (const [key, expected] of REQUIRED_TOSS_MTLS) {
    for (const [label, flat] of [["프로덕션", production], ["스테이징", staging]]) {
      const value = flat.get(key);
      if (value === expected) continue;
      const actual = value === undefined ? "키가 없다" : `${render(value)} 다`;
      failures.push(`${key}: ${label} 설정에서 ${render(expected)} 여야 하는데 ${actual}. 토스 파트너 호출은 인증서 또는 만료값이 없으면 중단된다.`);
    }
  }

  return failures;
}

// ── self-test ────────────────────────────────────────────────────────────────

const BASE_PRODUCTION = [
  'name = "code-destiny-web"',
  'main = "index.js"',
  'minify = true',
  'routes = [',
  '  { pattern = "api.code-destiny.com", custom_domain = true },',
  '  { pattern = "code-destiny.com/api/*", zone_name = "code-destiny.com" },',
  ']',
  '',
  '[placement]',
  'mode = "targeted"',
  'region = "aws:ap-northeast-2"',
  '',
  '[ai]',
  'binding = "AI"',
  '',
  '[[r2_buckets]]',
  'binding = "FEEDBACK_IMAGES_BUCKET"',
  'bucket_name = "bugs"',
  '',
  '[[mtls_certificates]]',
  'binding = "TOSS_MTLS"',
  'certificate_id = "54538b62-1dfb-4189-a7af-9b1356c536bb"',
  '',
  '[vars]',
  'NODE_ENV = "production"',
  'TOSS_RELEASE_READY = "true"',
  'CONCEPT_CONSULT_V1 = "concept-feng-shui"',
  'TOSS_MTLS_EXPIRES_AT = "2027-12-03T00:27:15Z"',
  'ENABLE_FORTUNE_CHAT_CONSULTATIONS = "true"',
  'SITE_BASE_URL = "https://code-destiny.com"',
  'AUTH_API_BASE_URL = "https://code-destiny.com"',
  'AUTH_FRONTEND_BASE_URL = "https://code-destiny.com"',
  'WORKERS_AI_ENABLED = "true"',
  'GUARDIAN_FORTUNE_RATE_LIMIT_ENABLED = "true"',
  '',
  '[triggers]',
  'crons = ["0 22 * * *"]',
].join("\n");

const BASE_STAGING = [
  'name = "code-destiny-web-staging"',
  'main = "index.js"',
  'minify = true',
  'routes = [',
  '  { pattern = "staging-api.code-destiny.com", custom_domain = true },',
  '  { pattern = "staging.code-destiny.com/api/*", zone_name = "code-destiny.com" },',
  ']',
  '',
  '[placement]',
  'mode = "targeted"',
  'region = "aws:ap-northeast-2"',
  '',
  '[ai]',
  'binding = "AI"',
  '',
  '[[r2_buckets]]',
  'binding = "FEEDBACK_IMAGES_BUCKET"',
  'bucket_name = "bugs-staging"',
  '',
  '[[mtls_certificates]]',
  'binding = "TOSS_MTLS"',
  'certificate_id = "54538b62-1dfb-4189-a7af-9b1356c536bb"',
  '',
  '[vars]',
  'NODE_ENV = "production"',
  'TOSS_RELEASE_READY = "false"',
  'APP_ENV = "staging"',
  'TOSS_MTLS_EXPIRES_AT = "2027-12-03T00:27:15Z"',
  'STAGING_LLM_MOCK_ENABLED = "true"',
  'CORS_ORIGIN = "https://staging.code-destiny.com"',
  'PAYMENT_TEST_AMOUNT_KRW = "1000"',
  'ENABLE_RESULT_SHARE = "false"',
  'ENABLE_DESTINY_ANATOMY_REAL_LLM = "false"',
  'DESTINY_STORY_PLAY_V1 = "true"',
  'CONCEPT_CONSULT_V1 = "true"',
  'ENABLE_FORTUNE_CHAT_CONSULTATIONS = "true"',
  'SITE_BASE_URL = "https://staging.code-destiny.com"',
  'AUTH_API_BASE_URL = "https://staging.code-destiny.com"',
  'AUTH_FRONTEND_BASE_URL = "https://staging.code-destiny.com"',
  'WORKERS_AI_ENABLED = "false"',
  'GUARDIAN_FORTUNE_RATE_LIMIT_ENABLED = "true"',
  '',
  '[triggers]',
  'crons = []',
].join("\n");

/** 스테이징 픽스처에서 해당 변수 또는 인증서 바인딩 필드를 뺀다. */
function withoutStagingOnlyKey(fixture, key) {
  if (key.startsWith("vars.")) {
    return fixture.split("\n").filter((line) => !line.startsWith(`${key.slice(5)} =`)).join("\n");
  }
  if (key.startsWith("mtls_certificates.TOSS_MTLS.")) {
    const field = key.split(".").at(-1);
    return fixture.replace(/\[\[mtls_certificates\]\][^[]*/, (block) => {
      if (field === "binding") return "";
      return block.split("\n").filter((line) => !line.startsWith(field + " =")).join("\n");
    });
  }
  throw new Error(`self-test 가 모르는 스테이징 전용 키 종류: ${key}`);
}

/** 픽스처 [vars] 섹션에 줄을 하나 끼워 넣는다. 파일 끝에 붙이면 [triggers] 아래로 들어간다. */
function withExtraVar(fixture, line) {
  const anchor = 'NODE_ENV = "production"';
  if (!fixture.includes(anchor)) throw new Error("fixture anchor missing");
  return fixture.replace(anchor, `${anchor}\n${line}`);
}

function runSelfTest() {
  const cases = [
    ...['0', APPROVED_CONCEPT_SALES.join(','), '', 'true', 'on', 'concept-feng-shui,concept-egypt-oracle'].map(value => ({
      name: '컨셉 상담 운영 판매 범위 ' + value,
      production: BASE_PRODUCTION.replace('CONCEPT_CONSULT_V1 = "concept-feng-shui"', 'CONCEPT_CONSULT_V1 = "' + value + '"'),
      staging: BASE_STAGING,
      expectFailure: ['0', APPROVED_CONCEPT_SALES.join(',')].includes(value) ? false : /vars.CONCEPT_CONSULT_V1/,
    })),
    ...['true','false','missing'].map(value=>({
      name:'Toss production '+value,
      production:value==='missing'?BASE_PRODUCTION.replace('TOSS_RELEASE_READY = "true"',''):BASE_PRODUCTION.replace('TOSS_RELEASE_READY = "true"','TOSS_RELEASE_READY = "'+value+'"'),
      staging:BASE_STAGING,expectFailure:value==='true'?false:/vars.TOSS_RELEASE_READY/,
    })),
    ...['true','false','missing'].map(value=>({
      name:'Toss staging '+value,
      production:BASE_PRODUCTION,
      staging:value==='missing'?BASE_STAGING.replace('TOSS_RELEASE_READY = "false"',''):BASE_STAGING.replace('TOSS_RELEASE_READY = "false"','TOSS_RELEASE_READY = "'+value+'"'),
      expectFailure:value==='false'?false:/vars.TOSS_RELEASE_READY/,
    })),
    ...[...STAGING_ONLY_KEYS].map((key) => ({
      name: `${key} missing from both configurations fails closed`,
      production: BASE_PRODUCTION,
      staging: withoutStagingOnlyKey(BASE_STAGING, key),
      expectFailure: new RegExp(`${key}: 스테이징 전용 키인데 스테이징 설정에 없다`),
    })),
    {
      name: "baseline passes",
      production: BASE_PRODUCTION,
      staging: BASE_STAGING,
      expectFailure: false,
    },
    {
      name: "기업 API 운영 판매 중에도 스테이징 판매를 닫을 수 있다",
      production: withExtraVar(BASE_PRODUCTION, 'BUSINESS_API_SALES = "saju,ziwei,tarot"'),
      staging: withExtraVar(BASE_STAGING, 'BUSINESS_API_SALES = ""'),
      expectFailure: false,
    },
    {
      name: "프로덕션에만 있는 키를 잡는다",
      production: withExtraVar(BASE_PRODUCTION, 'EXTRA_KNOB = "1"'),
      staging: BASE_STAGING,
      expectFailure: /프로덕션에만 있고/,
    },
    {
      name: "스테이징에만 있는 키를 잡는다",
      production: BASE_PRODUCTION,
      staging: withExtraVar(BASE_STAGING, 'EXTRA_KNOB = "1"'),
      expectFailure: /스테이징에만 있다/,
    },
    {
      name: "허용목록 밖 값 차이를 잡는다",
      // 합성 픽스처이므로 키 이름은 아무거나 되지만, 실재하는 키 이름을 쓰면 grep 하는 사람이
      // "이 키가 아직 쓰인다"고 오해한다(예전에는 이미 죽은 PDF_DEBUG_MODE 를 썼다).
      production: BASE_PRODUCTION.replace('NODE_ENV = "production"', 'NODE_ENV = "production"\nUNLISTED_KNOB = "true"'),
      staging: BASE_STAGING.replace('NODE_ENV = "production"', 'NODE_ENV = "production"\nUNLISTED_KNOB = "false"'),
      expectFailure: /허용목록에 없다/,
    },
    {
      name: "달라야 하는데 같으면 잡는다 (낡은 허용목록)",
      production: BASE_PRODUCTION,
      staging: BASE_STAGING.replace('SITE_BASE_URL = "https://staging.code-destiny.com"', 'SITE_BASE_URL = "https://code-destiny.com"'),
      expectFailure: /값이 같다|프로덕션 오리진/,
    },
    {
      name: "구조 키 차이는 허용목록 불가",
      production: BASE_PRODUCTION,
      staging: BASE_STAGING.replace("minify = true", "minify = false"),
      expectFailure: /구조 키는 반드시 동일/,
    },
    {
      name: "스테이징 크론이 비어 있지 않으면 잡는다",
      production: BASE_PRODUCTION,
      staging: BASE_STAGING.replace("crons = []", 'crons = ["*/10 * * * *"]'),
      expectFailure: /크론은 비어 있어야/,
    },
    {
      name: "존 라우트가 없으면 잡는다 (쿠키 교차 사이트)",
      production: BASE_PRODUCTION,
      staging: BASE_STAGING.replace('  { pattern = "staging.code-destiny.com/api/*", zone_name = "code-destiny.com" },\n', ""),
      expectFailure: /staging\.code-destiny\.com\/api\/\* 가 없다/,
    },
    {
      name: "프론트와 API 호스트가 갈리면 잡는다",
      production: BASE_PRODUCTION,
      staging: BASE_STAGING.replace('AUTH_FRONTEND_BASE_URL = "https://staging.code-destiny.com"', 'AUTH_FRONTEND_BASE_URL = "https://staging-front.code-destiny.com"'),
      expectFailure: /호스트가 다르다/,
    },
    {
      // 양쪽에서 함께 지우면 위의 키별 비교는 아무 말도 하지 않는다 — 이 케이스가 그 구멍이다.
      name: "켜져 있어야 하는 플래그를 양쪽에서 지우면 잡는다",
      production: BASE_PRODUCTION.replace(`\nGUARDIAN_FORTUNE_RATE_LIMIT_ENABLED = "true"`, ""),
      staging: BASE_STAGING.replace(`\nGUARDIAN_FORTUNE_RATE_LIMIT_ENABLED = "true"`, ""),
      expectFailure: /키가 없다/,
    },
    {
      name: "켜져 있어야 하는 플래그를 양쪽에서 끄면 잡는다",
      production: BASE_PRODUCTION.replace(`GUARDIAN_FORTUNE_RATE_LIMIT_ENABLED = "true"`, `GUARDIAN_FORTUNE_RATE_LIMIT_ENABLED = "false"`),
      staging: BASE_STAGING.replace(`GUARDIAN_FORTUNE_RATE_LIMIT_ENABLED = "true"`, `GUARDIAN_FORTUNE_RATE_LIMIT_ENABLED = "false"`),
      expectFailure: /여야 하는데 "false" 다/,
    },
    {
      name: "스테이징 전용 키가 프로덕션에 새면 잡는다",
      production: withExtraVar(BASE_PRODUCTION, 'APP_ENV = "staging"'),
      staging: BASE_STAGING,
      expectFailure: /스테이징 전용 키인데 프로덕션 설정에도 있다/,
    },
    {
      name: "프로덕션 배치를 smart 로 되돌리면 잡는다",
      production: BASE_PRODUCTION.replace('mode = "targeted"\nregion = "aws:ap-northeast-2"', 'mode = "smart"'),
      staging: BASE_STAGING,
      expectFailure: /placement\.mode: 프로덕션 설정에서 "targeted" 여야 하는데/,
    },
    {
      // 양쪽을 함께 바꾸면 키별 비교는 아무 말도 하지 않는다 — 고정값 검사가 그 구멍을 막는다.
      name: "양쪽 배치를 함께 smart 로 바꿔도 잡는다",
      production: BASE_PRODUCTION.replace('mode = "targeted"\nregion = "aws:ap-northeast-2"', 'mode = "smart"'),
      staging: BASE_STAGING.replace('mode = "targeted"\nregion = "aws:ap-northeast-2"', 'mode = "smart"'),
      expectFailure: /placement\.region: 스테이징 설정에서 "aws:ap-northeast-2" 여야 하는데 키가 없다/,
    },
  ];

  let failed = 0;
  for (const testCase of cases) {
    const failures = compareConfigs(testCase.production, testCase.staging);
    const joined = failures.join(" | ");
    if (!testCase.expectFailure) {
      if (failures.length > 0) {
        console.error(`${TAG} self-test FAIL (${testCase.name}): 통과해야 하는데 실패했다 — ${joined}`);
        failed += 1;
      }
      continue;
    }
    if (!testCase.expectFailure.test(joined)) {
      console.error(`${TAG} self-test FAIL (${testCase.name}): 기대한 실패가 안 나왔다 — ${joined || "(실패 없음)"}`);
      failed += 1;
    }
  }

  if (failed > 0) {
    console.error(`${TAG} self-test 실패 ${failed}건.`);
    process.exit(1);
  }
  console.log(`${TAG} self-test passed (${cases.length} cases).`);
}

// ── 진입점 ───────────────────────────────────────────────────────────────────

function main() {
  if (process.argv.includes("--self-test")) {
    runSelfTest();
    return;
  }

  const productionPath = join(REPO_ROOT, PRODUCTION_CONFIG);
  const stagingPath = join(REPO_ROOT, STAGING_CONFIG);

  for (const [label, path] of [["프로덕션", productionPath], ["스테이징", stagingPath]]) {
    if (!existsSync(path)) {
      console.error(`${TAG} FAIL: ${label} 설정이 없다 — ${path}`);
      console.error(`${TAG} 검사 대상이 없을 때 통과하는 가드는 가드가 아니다.`);
      process.exit(1);
    }
  }

  let failures;
  try {
    failures = compareConfigs(readFileSync(productionPath, "utf8"), readFileSync(stagingPath, "utf8"));
  } catch (error) {
    console.error(`${TAG} FAIL: 설정을 읽지 못했다 — ${error.message}`);
    process.exit(1);
  }

  if (failures.length > 0) {
    console.error(`${TAG} FAIL: ${PRODUCTION_CONFIG} ↔ ${STAGING_CONFIG} 가 어긋났다 (${failures.length}건).`);
    for (const failure of failures) console.error(`  - ${failure}`);
    console.error("");
    console.error(`${TAG} 🔴 ${PRODUCTION_CONFIG} 의 구조(라우트·크론·바인딩·compatibility_*)를 고쳐서 맞추지 말 것 — CLAUDE.md 규칙 4.`);
    process.exit(1);
  }

  console.log(`${TAG} OK — ${PRODUCTION_CONFIG} 와 ${STAGING_CONFIG} 의 차이가 전부 선언된 범위 안에 있다.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();

export { STRUCTURAL_KEYS, MUST_DIFFER_KEYS, STAGING_ONLY_KEYS, REQUIRED_ON_KEYS, PINNED_PLACEMENT };
