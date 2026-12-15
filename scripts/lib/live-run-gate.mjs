// 과금 실호출 1회 게이트(2026-12-15 consultation-voice 2.1f). scripts/neo-education-golden.mjs 의 골든 패턴
// (--plan 이 승인 토큰을 내고 → --live 가 같은 토큰·절대 --env-file·절대 --out-dir 를 모두 받아야 돈다)을
// 묶음 실호출 도구(yeongnyangi-life-live.mjs · guardian-fortune-live.mjs)가 같이 쓴다.
// - 토큰은 범위·저장 경로·도구와 파이프라인 파일 해시로 만든다. 코드나 범위가 바뀌면 토큰도 바뀐다.
// - 최악 비용이 LIVE_USD_CEILING 을 넘으면 실호출을 거부한다.
// - 결과 폴더에 run-state.json 이 이미 있으면 다시 부르지 않는다(재실행 금지, fail-closed).
// - 키는 --env-file 에서 이름(GEMINIF_API_KEY)으로만 읽고 출력·저장하지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parse } from 'dotenv';

export const LIVE_USD_CEILING = 2;
export const RUN_STATE = 'run-state.json';
// lib/llm-client 가 생성 전에 Gemini countTokens 로 막는 입력 상한. 이보다 큰 요청은 과금되지 않는다.
export const GEMINI_INPUT_HARD_LIMIT = 50000;

export const fileHash = (root, rel) => createHash('sha256').update(fs.readFileSync(path.join(root, rel))).digest('hex');

export function approvalToken({ scope, outDir, root, codeFiles }) {
  return createHash('sha256').update(JSON.stringify({ scope, out: path.resolve(outDir), code: codeFiles.map(f => fileHash(root, f)) })).digest('hex').slice(0, 16);
}

export function loadTariff(root, model) {
  const tariff = JSON.parse(fs.readFileSync(path.join(root, 'config/llm-tariffs-20260921.json'), 'utf8'))[`gemini/${model}`];
  if (!tariff) throw new Error(`No tariff for gemini/${model}`);
  return tariff;
}

/** Gemini usage → USD. thinking 은 출력 요금으로 더한다(보수적). */
export function usdFor(tariff, { input = 0, cached = 0, output = 0, thinking = 0 } = {}) {
  return (Math.max(0, input - cached) * tariff.inputUsdPerMillion + cached * tariff.cachedInputUsdPerMillion
    + (output + thinking) * tariff.outputUsdPerMillion) / 1e6;
}

/** 최악 비용: 과금될 수 있는 호출마다 입력 상한과 출력 상한(thinking 포함)을 전부 쓴다고 본다. */
export function worstCaseUsd(calls) {
  return calls.reduce((sum, c) => sum + usdFor(c.tariff, { input: Math.min(GEMINI_INPUT_HARD_LIMIT, c.inputTokens), output: c.outputCap }), 0);
}

/** Gemini generateContent 응답 usageMetadata → 토큰 묶음. */
export const usageTokens = usage => ({ input: usage?.promptTokenCount || 0, cached: usage?.cachedContentTokenCount || 0,
  output: usage?.candidatesTokenCount || 0, thinking: usage?.thoughtsTokenCount || 0 });

/**
 * 실호출 전에 모두 확인한다. 하나라도 어긋나면 예외(네트워크 0회). 통과하면 키를 돌려준다(출력 금지).
 * @returns {string} GEMINIF_API_KEY
 */
export function assertLiveAllowed({ approve, token, envFile, outDir, worstUsd }) {
  if (!outDir || !path.isAbsolute(outDir)) throw new Error('LIVE_REFUSED: --out-dir must be an absolute directory');
  if (!approve || approve !== token) throw new Error('LIVE_REFUSED: approval token mismatch — run --plan for this exact scope first');
  if (!(worstUsd <= LIVE_USD_CEILING)) throw new Error(`LIVE_REFUSED: worst-case ${worstUsd} USD exceeds the ${LIVE_USD_CEILING} USD ceiling`);
  if (fs.existsSync(path.join(outDir, RUN_STATE))) throw new Error('LIVE_REFUSED: a run already exists in --out-dir; re-running is forbidden');
  if (!envFile || !path.isAbsolute(envFile) || !fs.existsSync(envFile)) throw new Error('LIVE_REFUSED: explicit absolute --env-file required');
  const key = parse(fs.readFileSync(envFile)).GEMINIF_API_KEY;
  if (!key) throw new Error('LIVE_REFUSED: GEMINIF_API_KEY unavailable in --env-file');
  return key;
}

/** run-state.json 을 배타적으로 만든다(동시·반복 실행 방지). 이후 persist 로 덮어쓴다. */
export function claimRunState(outDir, state) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, RUN_STATE), JSON.stringify(state, null, 2), { flag: 'wx' });
  return state => {
    const file = path.join(outDir, RUN_STATE);
    fs.writeFileSync(file + '.tmp', JSON.stringify(state, null, 2));
    fs.renameSync(file + '.tmp', file);
  };
}

/** 요청 본문·URL 에서 키를 지운다(기록용). */
export const redactKey = text => String(text).replace(/([?&]key=)[^&\s"']+/gi, '$1***');

/** Gemini 요청 본문(generateContent·countTokens) → 기록용 system / user 텍스트. */
export function geminiRequestText(body) {
  let parsed; try { parsed = JSON.parse(String(body || '{}')); } catch { return { system: '', user: String(body || ''), config: null }; }
  const req = parsed.generateContentRequest || parsed;
  const join = parts => (Array.isArray(parts) ? parts.map(p => p?.text || '').join('') : '');
  return { system: join(req.systemInstruction?.parts), user: (req.contents || []).map(c => join(c.parts)).join('\n'),
    config: req.generationConfig ? { maxOutputTokens: req.generationConfig.maxOutputTokens, thinkingBudget: req.generationConfig.thinkingConfig?.thinkingBudget,
      temperature: req.generationConfig.temperature } : null };
}

/** Gemini 응답 JSON → 모델이 쓴 원문(thought 제외). */
export function geminiResponseText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  return Array.isArray(parts) ? parts.filter(p => p?.thought !== true).map(p => p?.text || '').join('') : '';
}
