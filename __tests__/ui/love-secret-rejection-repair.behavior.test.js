// 연애 비책 체크포인트 생성기 — 반려 사유 기록, 표적 수리, 분량 수리(1-2 보정, 2026-11-08).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(ctx, file, names) {
  Object.assign(ctx, require('../../worker/lib/ggul-native-delivery.js'));
  const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  for (const name of names) {
    const fn = ast.statements.find(row => ts.isFunctionDeclaration(row) && row.name?.text === name);
    assert.ok(fn, name); vm.runInContext(fn.getText(ast).replace(/^export /, ''), ctx);
  }
}

async function harness({ savedGroups, attempts = {}, generate, perspective = '', validate = null, map = null }) {
  const prompt = await import('../../worker/lib/love-secret-ai-prompt.js');
  const groups = ['a', 'b', 'c', 'd', 'e', 'f'].map(key => ({ key, ...(perspective && { perspective }) }));
  const calls = []; const checkpoints = []; const reserved = []; const logs = [];
  const ctx = vm.createContext({ ...require('../../worker/lib/love-secret-counsel.js'), ...require('../../worker/lib/signature-counsel.js'), Date, Promise, Map, Set, Number, Object, Array, String,
    LOVE_SECRET_AI_GROUPS: groups, LOVE_SECRET_AI_GROUP_TIMEOUT_MS: 54000, LOVE_SECRET_AI_REPAIR_TIMEOUT_MS: 24000,
    LOVE_SECRET_AI_LLM_DEADLINE_MS: 86000, LOVE_SECRET_AI_REPAIR_MIN_REMAINING_MS: 22000,
    LOVE_SECRET_AI_MIN_USABLE_GROUPS: 6, LOVE_SECRET_AI_MIN_TOTAL_BODY_CHARS: 16000,
    LOVE_SECRET_AI_GROUP_ATTEMPTS: 4, LOVE_SECRET_AI_GROUP_HARD_CAP: 12, LOVE_SECRET_AI_QUALITY_REPAIR_ATTEMPTS: 2,
    isLoveSecretComplete: rows => rows.every(row => row.ok),
    LOVE_SECRET_AI_GROUP_MIN_CHARS: 4000, LOVE_SECRET_AI_GROUP_MAX_CHARS: 5500, loveSecretGroupCharRange: prompt.loveSecretGroupCharRange,
    buildLoveSecretRejectionRepairLines: prompt.buildLoveSecretRejectionRepairLines,
    createLlmCacheStore: () => null, cmsPromptText: async () => '', LOVE_SECRET_AI_SYSTEM_PROMPT: '',
    buildLoveSecretGroundingTerms: () => [], logLoveSecretAi(marker, details) { logs.push({ marker, details }); },
    clean: (value, max = 0) => { const text = String(value ?? '').trim(); return max > 0 ? text.slice(0, max) : text; },
    dedupeLoveSecretSections: value => value,
    assembleLoveSecretConsultation: rows => ({ answer: '본문', rows }),
    validateLoveSecretConsultation: value => ({ issues: [...value.rows.filter(row => !row.ok).map(row => `SECTION_EMPTY:${row.key}`), ...(validate ? validate(value.rows) : [])] }),
    mapLoveSecretIssuesToGroups: (quality, rows) => map ? map(quality, rows) : new Map(rows.filter(row => !row.ok).map(row => [row.key, ['빈 그룹을 채우세요.']])),
    countLoveSecretConsultationBodyChars: value => value.rows.filter(row => row.ok).reduce((sum, row) => sum + Number(row.chars || 0), 0),
    generateLoveSecretGroup: async (_env, options) => { calls.push(options); return generate(options); },
  });
  load(ctx, 'worker/routes/love-secret-ai.js', ['generateFirstConsultation']);
  const result = await ctx.generateFirstConsultation({}, {}, {}, {}, {
    savedGroups, attempts,
    onReserve: async key => { reserved.push(key); },
    onCheckpoint: async row => { checkpoints.push(JSON.parse(JSON.stringify(row))); },
  });
  return { result, calls, checkpoints, reserved, logs, attempts };
}

const okRow = (key, chars) => ({ key, ok: true, chars, sections: [{ title: key, body: '본문' }] });
const flagged = [{ issue: 'UNSAFE_RELATIONSHIP_ADVICE', phrase: '감시하', excerpt: '…그 사람을 감시하면서 기다리세요…' }];

test('반려된 그룹은 사유·이슈·걸린 문맥을 체크포인트에 남긴다', async () => {
  const savedGroups = ['a', 'c', 'd', 'e', 'f'].map(key => okRow(key, 5200));
  const h = await harness({ savedGroups, generate: options => ({ key: options.group.key, ok: false, sections: [], chars: 0, reason: 'UNSAFE_RELATIONSHIP_ADVICE', issues: ['UNSAFE_RELATIONSHIP_ADVICE'], flagged }) });
  assert.deepEqual(h.reserved, ['b']);
  const row = h.checkpoints.find(item => item.key === 'b');
  assert.equal(row.ok, false);
  assert.equal(row.reason, 'UNSAFE_RELATIONSHIP_ADVICE');
  assert.deepEqual(row.rejection.issues, ['UNSAFE_RELATIONSHIP_ADVICE']);
  assert.equal(row.rejection.flagged[0].phrase, '감시하');
  assert.match(row.rejection.flagged[0].excerpt, /감시하면서/);
  assert.equal(h.result.complete, false);
});

test('다음 시도는 직전 반려 표현을 짚는 수리 지시와 마지막 시도 문장 덜어 내기를 싣는다', async () => {
  const savedGroups = [...['a', 'c', 'd', 'e', 'f'].map(key => okRow(key, 5200)),
    { key: 'b', ok: false, sections: [], chars: 0, reason: 'UNSAFE_RELATIONSHIP_ADVICE', rejection: { reason: 'UNSAFE_RELATIONSHIP_ADVICE', issues: ['UNSAFE_RELATIONSHIP_ADVICE'], flagged, attempt: 1 } }];
  const h = await harness({ savedGroups, attempts: { b: 1 }, generate: options => okRow(options.group.key, 5100) });
  assert.equal(h.calls.length, 1);
  const call = h.calls[0];
  assert.equal(call.group.key, 'b');
  assert.ok(call.repairLines.some(line => line.includes("'감시하'")), call.repairLines.join('\n'));
  assert.equal(call.scrubUnsafe, true);
  // S16: 2회차부터 하한 0.6배로 덜어 내고 받는다. Workers AI 대체는 바퀴의 마지막 시도에서만.
  assert.equal(call.salvageFloorRatio, 0.6);
  assert.equal(call.finalAttempt, false);
  assert.equal(h.result.complete, true);
});

test('모든 그룹이 통과했는데 합계가 MIN 아래면 가장 짧은 그룹 하나만 분량 수리한다', async () => {
  const savedGroups = ['a', 'b', 'c', 'd', 'e', 'f'].map((key, index) => okRow(key, index === 2 ? 1800 : 2500));
  const h = await harness({ savedGroups, generate: options => okRow(options.group.key, 5600) });
  assert.deepEqual(h.reserved, ['c']);
  assert.equal(h.attempts['length:c'], 1);
  const call = h.calls[0];
  assert.ok(call.repairLines.some(line => line.includes('너무 짧습니다')));
  assert.equal(call.previousResult.key, 'c');
  // 1,800 → 5,600: 12,500 + 5,600 = 18,100 ≥ 16,000 → 완료.
  assert.equal(h.result.complete, true);
});

// 2026-11-27 하향: V2 그룹의 분량 수리는 V2 목표(4,800~6,300자)로, V1 그룹은 V1 목표(4,000~5,500자)로 다시 쓰게 한다.
test('분량 수리 지시는 V2 그룹이면 4,800~6,300자, V1 그룹이면 4,000~5,500자를 요구한다', async () => {
  const savedGroups = ['a', 'b', 'c', 'd', 'e', 'f'].map((key, index) => okRow(key, index === 2 ? 1800 : 2500));
  const v2 = await harness({ savedGroups, perspective: '관점', generate: options => okRow(options.group.key, 5600) });
  assert.ok(v2.calls[0].repairLines.some(line => line.includes('4,800~6,300자로 다시 쓰세요')));
  const v1 = await harness({ savedGroups, generate: options => okRow(options.group.key, 5600) });
  assert.ok(v1.calls[0].repairLines.some(line => line.includes('4,000~5,500자로 다시 쓰세요')));
});

test('분량 수리 한도(2회)를 쓰고도 MIN 아래면 분량은 전달을 막지 않는다', async () => {
  const savedGroups = ['a', 'b', 'c', 'd', 'e', 'f'].map(key => okRow(key, 2500));
  const h = await harness({ savedGroups, attempts: { 'length:a': 1, a: 1, 'length:b': 1, b: 1 }, generate: () => { throw new Error('UNEXPECTED_CALL'); } });
  assert.equal(h.calls.length, 0);
  assert.equal(h.result.complete, true);
});

test('분량 수리 후보가 남아 있으면 이번 요청은 미완료로 두어 다음 요청이 이어 쓴다', async () => {
  const savedGroups = ['a', 'b', 'c', 'd', 'e', 'f'].map(key => okRow(key, 2500));
  const h = await harness({ savedGroups, generate: options => okRow(options.group.key, 3000) });
  assert.equal(h.calls.length, 1);
  assert.equal(h.result.complete, false);
});

// S16(2026-11-19): 그룹을 뺀 축소 전달은 없다. 빈 그룹은 바퀴(4회)를 다 써도 다시 대기로 돌아가고,
// 하드 한도(3바퀴 = 12회)를 다 쓰면 LLM_GENERATION_FAILED(호출부가 generation_failed + 전 결제수단 환불)로 끝낸다.
const emptyRow = key => ({ key, ok: false, sections: [], chars: 0, reason: 'LLM_FAILED' });
const fiveOk = () => ['a', 'c', 'd', 'e', 'f'].map(key => okRow(key, 5200));

test('2회를 쓴 빈 그룹은 축소 전달하지 않고 3회차(하한 0.6배, 대체 없음)로 다시 쓴다', async () => {
  const h = await harness({ savedGroups: [...fiveOk(), emptyRow('b')], attempts: { b: 2 }, generate: options => emptyRow(options.group.key) });
  assert.deepEqual(h.reserved, ['b']);
  assert.equal(h.calls[0].scrubUnsafe, true);
  assert.equal(h.calls[0].salvageFloorRatio, 0.6);
  assert.equal(h.calls[0].finalAttempt, false);
  assert.equal(h.result.complete, false);
  assert.equal(h.result.degraded, false);
  assert.ok(!h.logs.some(log => /Degraded/.test(log.marker)), JSON.stringify(h.logs.map(log => log.marker)));
});

test('바퀴의 마지막(4회차) 시도는 하한 0.3배로 받고 Workers AI 대체를 허용하며, 또 비면 다음 바퀴로 돌아간다', async () => {
  const h = await harness({ savedGroups: [...fiveOk(), emptyRow('b')], attempts: { b: 3 }, generate: options => emptyRow(options.group.key) });
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].salvageFloorRatio, 0.3);
  assert.equal(h.calls[0].finalAttempt, true);
  assert.equal(h.result.complete, false);
  // 다음 바퀴 첫 시도는 다시 엄격(덜어 내기 없음)·대체 없음.
  const next = await harness({ savedGroups: [...fiveOk(), emptyRow('b')], attempts: { b: 4 }, generate: options => okRow(options.group.key, 5100) });
  assert.equal(next.calls[0].scrubUnsafe, false);
  assert.equal(next.calls[0].finalAttempt, false);
  assert.equal(next.result.complete, true);
});

test('다섯 갈래가 완성이어도 빈 그룹이 하드 한도(12회)를 다 쓰면 전달하지 않고 LLM_GENERATION_FAILED 로 끝낸다', async () => {
  await assert.rejects(harness({ savedGroups: [...fiveOk(), emptyRow('b')], attempts: { b: 12 }, generate: () => { throw new Error('UNEXPECTED_CALL'); } }),
    error => error.code === 'LLM_GENERATION_FAILED');
});

test('완성 판정(isLoveSecretComplete)을 못 넘으면 이슈가 없어도 complete 가 아니다', async () => {
  const savedGroups = ['a', 'b', 'c', 'd', 'e', 'f'].map(key => okRow(key, 5200));
  const h = await harness({ savedGroups, generate: () => { throw new Error('UNEXPECTED_CALL'); } });
  assert.equal(h.result.complete, true);
  const prompt = await import('../../worker/lib/love-secret-ai-prompt.js');
  // 실제 판정: 계획의 모든 섹션 제목이 비어 있지 않은 본문으로 있어야 한다.
  const group = prompt.LOVE_SECRET_AI_GROUPS[0];
  const full = { key: group.key, ok: true, sections: group.sections.map(section => ({ title: section.title, body: '본문.' })) };
  assert.equal(prompt.isLoveSecretComplete([full], [group]), true);
  assert.equal(prompt.isLoveSecretComplete([{ ...full, sections: full.sections.slice(1) }], [group]), false);
  assert.equal(prompt.isLoveSecretComplete([{ ...full, sections: full.sections.map((section, i) => (i ? section : { ...section, body: '  ' })) }], [group]), false);
  assert.equal(prompt.isLoveSecretComplete([{ ...full, ok: false }], [group]), false);
  assert.equal(prompt.isLoveSecretComplete([], [group]), false);
});

test('모든 그룹이 통과했는데 수리 한도를 다 쓴 품질 이슈만 남으면 그대로 전달한다', async () => {
  const savedGroups = ['a', 'b', 'c', 'd', 'e', 'f'].map(key => okRow(key, 5200));
  const h = await harness({ savedGroups, attempts: { c: 2 }, validate: () => ['MISSING_LUCKY_DATES:1/3'], map: () => new Map([['c', ['날짜를 넣으세요.']]]), generate: () => { throw new Error('UNEXPECTED_CALL'); } });
  assert.equal(h.calls.length, 0);
  assert.equal(h.result.complete, true);
});

test('수리 한도를 다 썼는데 금지·위험 표현이 남아 있으면 전달하지 않고 LLM_GENERATION_FAILED 로 끝낸다', async () => {
  const savedGroups = ['a', 'b', 'c', 'd', 'e', 'f'].map(key => okRow(key, 5200));
  await assert.rejects(harness({ savedGroups, attempts: { c: 2 }, validate: () => ['UNSAFE_RELATIONSHIP_ADVICE'], map: () => new Map([['c', ['표현을 지우세요.']]]), generate: () => { throw new Error('UNEXPECTED_CALL'); } }), error => error.code === 'LLM_GENERATION_FAILED');
});

test('마지막 시도는 토큰 상한에서 끊긴 응답도 버리지 않고 살릴 수 있는 만큼 파싱한다', async () => {
  const parses = [];
  const ctx = vm.createContext({ ...require('../../worker/lib/love-secret-counsel.js'), ...require('../../worker/lib/signature-counsel.js'), Date, Promise, Math, Number, String, Array, setTimeout,
    LOVE_SECRET_AI_V2_GROUP_MAX_OUTPUT_TOKENS: 12000, LOVE_SECRET_AI_GROUP_MAX_OUTPUT_TOKENS: 10000, LOVE_SECRET_AI_GROUP_MIN_CHARS: 4000,
    LOVE_SPEAKER_BY_GROUP: {}, resolveExpertPersona: async () => null, applyMasterPersona: (_env, _key, value) => value, appendAnswerVoice: value => value,
    buildLoveSecretGroupPrompt: () => 'prompt', buildLoveSecretGroupSystemPrompt: () => 'system', buildLoveSecretGroupResponseSchema: () => ({}),
    clampSyncLlmTimeoutMs: value => value, isStagingLlmMockEnabled: () => false, logLoveSecretAi() {},
    hanbiLoveRegisterDrift: () => [], yeoniLoveRegisterDrift: () => [],
    clean: (value, max = 0) => { const text = String(value ?? '').trim(); return max > 0 ? text.slice(0, max) : text; },
    callGeminiJsonWithRetry: async () => ({ ok: true, text: '{"sections":[{"title":"a","body":"끊긴 본문.', truncated: true, finishReason: 'MAX_TOKENS', provider: 'gemini', model: 'g' }),
    parseLoveSecretGroupResponse: (_text, group, options) => { parses.push(options); return { key: group.key, ok: true, sections: [{ title: 'a', body: '끊긴 본문.' }], chars: 1800, issues: [] }; },
  });
  load(ctx, 'worker/routes/love-secret-ai.js', ['generateLoveSecretGroup']);
  const group = { key: 'b' };
  const earlier = await ctx.generateLoveSecretGroup({}, { group, timeoutMs: 1000 });
  assert.equal(earlier.ok, false);
  assert.equal(earlier.truncated, true);
  assert.equal(parses.length, 0);
  const last = await ctx.generateLoveSecretGroup({}, { group, timeoutMs: 1000, scrubUnsafe: true });
  assert.equal(last.ok, true);
  assert.equal(last.truncated, true);
  assert.equal(parses[0].salvage, true);
});

// 2026-11-27: 하드 한도(12회)의 마지막 시도만 lastChance 로 생성기에 넘긴다(비지 않은 본문이면 분량·되풀이로 거부하지 않는다).
test('하드 한도 마지막(12회차) 시도만 lastChance 를 넘기고, 바퀴의 마지막(4회차)은 넘기지 않는다', async () => {
  const last = await harness({ savedGroups: [...fiveOk(), emptyRow('b')], attempts: { b: 11 }, generate: options => okRow(options.group.key, 1200) });
  assert.equal(last.calls[0].lastChance, true);
  assert.equal(last.calls[0].finalAttempt, true);
  const roundEnd = await harness({ savedGroups: [...fiveOk(), emptyRow('b')], attempts: { b: 3 }, generate: options => emptyRow(options.group.key) });
  assert.equal(roundEnd.calls[0].lastChance, false);
});
