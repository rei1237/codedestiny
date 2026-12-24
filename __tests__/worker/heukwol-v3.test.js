/** @jest-environment node */
// B2/B3 흑월 3판: 27장 프롬프트·결정적 검증기·플래그. 과금 LLM 호출 없음(structured-consultation 을 mock 으로 대체).
import { jest } from '@jest/globals';

// 고객 결함 원천과 같은 명식(辛巳 일주·명궁 무곡천부).
const CUSTOMER = { year: 1985, month: 6, day: 11, hour: 11, minute: 30, timeKnown: true, calType: 'solar', calendarType: 'solar', isLeapMonth: false,
  calendarDate: '1985-06-11', gender: 'F', date: '1985-06-11', time: '11:30' };
const QUESTION = '내년에 지인과 디자인 일을 시작해도 될까요?';
const NOW = new Date('2026-11-06T00:00:00Z');

const rows = new Map();
let prompts = [], llm = null, refunds = 0;
const clone = v => v ? structuredClone(v) : v;
function set(row, values) { for (const [path, value] of Object.entries(values || {})) { const parts = path.split('.'); let at = row; while (parts.length > 1) { const k = parts.shift(); at[k] ||= {}; at = at[k]; } at[parts[0]] = value; } }
function match(q) { const row = rows.get(`${q.userId}:${q.executionKey}`); if (!row || row.featureKey !== q.featureKey && q.featureKey) return null; if (q.status && row.status !== q.status) return null; if (q['lock.token'] && row.lock?.token !== q['lock.token']) return null; return row; }
const Model = { findOne: q => ({ lean: async () => clone(match(q)) }), findOneAndUpdate: (q, u) => ({ lean: async () => { const row = match(q); if (!row || q.$or && row.lock?.until > new Date()) return null; set(row, u.$set); return clone(row); } }),
  updateOne: async (q, u) => { const row = match(q); if (!row) return { modifiedCount: 0, matchedCount: 0 }; set(row, u.$set); return { modifiedCount: 1, matchedCount: 1 }; } };
jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ requireAuth: async () => ({ userId: 'owner' }) }));
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: async () => {}, withMongoRetry: async (_env, run) => run() }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({ ServiceExecutionTransaction: Model, ProfileCard: { findOne: () => ({ lean: async () => ({ profileId: 'profile' }) }) }, PointHistory: { findOne: () => ({ lean: async () => null }) } }));
jest.unstable_mockModule('../../worker/lib/paid-content-read-access.js', () => ({ profileCardSolarBirth: () => ({ ...CUSTOMER }) }));
let paymentChecks = 0;
jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js', () => ({ verifyPerUsePayment: async () => { paymentChecks++; return { proven: true, source: 'payment', transactionId: 'proof' }; } }));
jest.unstable_mockModule('../../worker/lib/billing-evidence-claim.js', () => ({ claimRequestBillingEvidence: async () => ({ ok: true }) }));
jest.unstable_mockModule('../../worker/lib/paid-result-revocation.js', () => ({ isStoredPaidResultRevoked: async () => false }));
jest.unstable_mockModule('../../worker/lib/service-execution-task.js', () => ({
  startServiceExecution: async (_env, userId, p) => { const key = `${userId}:${p.executionKey}`; if (!rows.has(key)) rows.set(key, { ...p, userId, status: 'pending', lock: {} }); return { ok: true }; },
  completeServiceExecution: async (_env, userId, p) => { const row = rows.get(`${userId}:${p.executionKey}`); row.status = 'success'; row.metadata = p.metadata; return { ok: true }; },
  failServiceExecution: async (_env, userId, p) => { refunds++; rows.get(`${userId}:${p.executionKey}`).status = 'failed'; return { ok: true }; },
}));
jest.unstable_mockModule('../../worker/lib/structured-consultation.js', () => ({
  callGeminiJsonWithRetry: async (_env, prompt) => { prompts.push(prompt); const value = await llm(prompt); return value == null ? { ok: false } : { ok: true, text: JSON.stringify(value) }; },
}));

let R, V, A, F, fusionGeminiSchemaIssues, buildHeukwolAnalysis, handleHeukwolRoutes, advanceHeukwol;
beforeAll(async () => {
  R = await import('../../worker/lib/heukwol-report.js');
  V = await import('../../worker/lib/heukwol-v3-validate.js');
  A = await import('../../worker/lib/heukwol-v3-analysis.js');
  F = await import('../../worker/lib/heukwol-fallback-chapter.js');
  ({ fusionGeminiSchemaIssues } = await import('../../worker/lib/fusion-fortune-prompt.js'));
  ({ buildHeukwolAnalysis } = await import('../../worker/lib/heukwol-analysis.js'));
  ({ handleHeukwolRoutes, advanceHeukwol } = await import('../../worker/routes/heukwol.js'));
});
beforeEach(() => { rows.clear(); prompts = []; refunds = 0; llm = prompt => goodFor(currentAnalysis(), chapterOf(prompt)); });

// ---- mock 응답: 장마다 다른 낱말로 근거 두 개를 인용하는 정상 초안 ----
const S1 = '갈날달랄말발살알잘찰칼탈팔할'.split(''), S2 = '곰놈돔롬몸봄솜옴좀촘콤톰폼홈'.split('');
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function words(seed) { const r = rng(seed); return () => S1[Math.floor(r() * S1.length)] + S2[Math.floor(r() * S2.length)] + S1[Math.floor(r() * S1.length)]; }
const TEMPLATES = [(a, b, c) => `${a}과 ${b}을 ${c} 옆에서 맞춰 봐요.`, (a, b, c) => `${a} 장부에 ${b} 날짜와 ${c} 금액을 적어 둬요.`, (a, b, c) => `${a} 쪽 말과 ${b} 쪽 기록이 ${c}에서 엇갈려요.`];
function goodFor(analysis, ch, salt = 0) {
  const w = words(ch.no * 7919 + salt * 104729 + 17);
  // 4판 장(새 세션)은 목표 분량이 길어 하한을 넘기도록 문장을 더 채우고, 실천표 장에는 practice 를 단다.
  const v4 = R.HEUKWOL_V4_CHAPTERS.includes(ch);
  const { items } = R.heukwolV3ChapterEvidence(analysis, ch);
  const anchor = ch.month ? R.heukwolV3MonthAnchor(analysis, ch.month) : null;
  const cite = items.slice(0, 2).map(i => i.label.replace(/\([^)]*\)/g, '').trim());
  const pad = Array.from({ length: v4 ? Math.ceil(R.heukwolV4ChapterMinChars(ch) / 24) : 34 }, (_, i) => TEMPLATES[i % 3](w(), w(), w())).join(' ');
  let interpretation = `${cite[0]}과 ${cite[1]}이 함께 걸려 있어요. ${pad}`;
  if (anchor) interpretation += ` ${anchor.domainTitle ? `이달의 주경보는 ${anchor.domainTitle}이고` : '이달은 큰 경보가 없고'} ${anchor.boundaryDays[0]}을 기준으로 흐름이 갈려요. ${anchor.lunarSplit.map(s => s.label).join('과 ')}은 따로 봐야 해요.`;
  return { warning: `${w()} ${w()}을 서두르면 문이 닫혀. ${w()} 없이 ${w()}에 서명할 때 대가를 치러.`, interpretation,
    // 장면 주어는 '당신', 장소·날짜는 장마다 다르게(2차 결함 4·5 검사가 정상 초안을 막지 않게).
    scene: `${w()} 날 오후 ${SCENE_SPOTS[ch.no % SCENE_SPOTS.length]}에서 당신이 ${w()} 서류를 내밀며 오늘 안에 정하자고 말하는 장면이에요. 그 자리에서 ${w()} 칸이 비어 있는 걸 보게 돼요.`,
    strategy: { doNow: `${w()} ${ACTIONS[ch.no % ACTIONS.length]}`, avoid: `${w()} 약속만 믿고 ${w()}을 먼저 보내지 마.`, stopSignal: `${w()} 쪽이 기한을 하루씩 미루면 멈춰.`, goSignal: `${w()} 조건을 모두 글로 받았으면 그때 진행해.` },
    checkpoints: [`${w()} 칸이 채워졌는지`, `${w()} 기한이 날짜로 적혔는지`, `${w()} 책임자가 누구인지`], evidenceIds: items.slice(0, 2).map(i => i.id),
    ...(v4 && ch.practice === 'improvements' ? { practice: { improvements: [1, 2, 3].map(() => ({ label: `${w()} 버릇`, help: `${w()} 일을 적고 ${w()} 하나를 넘기기`, why: `${w()} 기운이 앞서요` })) } } : {}),
    ...(v4 && ch.practice === 'actionPlan' ? { practice: { actionPlan: Array.from({ length: 12 }, (_, i) => ({ period: `${i + 1}월`, action: `${w()} ${w()} 마무리하기`, why: `${w()} 근거` })) } } : {}) };
}
const ACTIONS=['영수증을 날짜순으로 모아 봉투에 넣어 둬.','통화 기록을 다시 듣고 약속한 숫자만 받아 적어.','달력에 마감일 세 개를 빨간색으로 표시해.','메모장 첫 장에 이번 주에 미룰 일 두 가지를 써.','계약서 사본을 한 부 더 만들어 서랍에 넣어.','통장 내역에서 정기 결제 세 건을 골라 해지 여부를 정해.','일정표에서 겹치는 약속 하나를 다른 주로 옮겨.','부탁받은 일 목록을 만들고 거절할 것 하나를 골라.','점심시간에 십 분 걸으며 내일 할 말을 정리해.','받은 견적서 두 장을 나란히 놓고 빠진 항목을 찾아.','가족에게 보낼 안부 문자를 오늘 저녁에 먼저 보내.','책상 위 서류를 세 더미로 나누고 버릴 것부터 치워.','다음 회의 안건을 한 줄로 줄여 미리 보내 둬.','카드 한 장을 지갑에서 빼서 집에 두고 나가.','잠들기 전 휴대폰을 거실에 두고 열 시 반에 불을 꺼.','미뤄 둔 병원 예약을 이번 주 안에 잡아.','공동 비용 정산표를 만들어 상대와 같이 열어 봐.','하루 지출 상한을 정해 휴대폰 메모 첫 줄에 적어.','약속 장소에 십오 분 먼저 가서 할 말을 정리해.','이번 달 받을 돈과 줄 돈을 두 칸으로 나눠 적어.','부모님과 통화할 날을 정해 달력에 적어 둬.','작업 파일을 날짜별 폴더로 옮기고 백업을 하나 더 떠.','운전 전에 타이어와 브레이크 등을 직접 확인해.','같이 일하는 사람에게 맡은 일 범위를 문자로 다시 보내.','하루 한 번 저녁 여덟 시에만 업무 메시지를 확인해.','다음 달 큰 지출 하나를 골라 그 전에 쓸 돈을 따로 떼어 둬.','주말 하루는 일정 없이 비워 두고 아무 약속도 받지 마.','한 해를 돌아보는 표를 만들어 잘된 일 세 가지를 적어.'];
const SCENE_SPOTS = ['현관 앞', '주차장', '택배 보관함 앞', '동네 산책길', '부엌 창가', '역 대합실', '버스 정류장', '세탁실', '베란다', '학원 앞', '꽃집 앞', '빵집 앞', '주유소', '체육관 탈의실', '전시장', '서점 계산대', '세무서 민원실', '구청 민원실', '우체국 창구', '자동차 정비소', '이삿짐 사이', '가구점', '안경점', '동사무소', '야외 벤치', '시장 골목', '기차 안', '공항 출국장'];
const chapterOf = prompt => (prompt.startsWith(R.HEUKWOL_V4_PROMPT_PREFIX) ? R.HEUKWOL_V4_CHAPTERS : R.HEUKWOL_V3_CHAPTERS)[Number(prompt.match(/지정된 장: (\d+)장/)[1]) - 1];
const currentAnalysis = () => [...rows.values()][0].metadata.analysis;
const byKey = key => R.HEUKWOL_V3_CHAPTERS.find(c => c.key === key);
const analysis = () => A.buildHeukwolV3Analysis(CUSTOMER, 2027, NOW);
const gen = async (a, ch, value, opts = {}, previous = []) => R.generateHeukwolChapterV3({}, a, ch, QUESTION, previous, async () => ({ ok: true, text: JSON.stringify(value) }), opts);
const issueOf = async p => { try { await p; return 'ok'; } catch (e) { return e.heukwolIssue || e.message; } };

// ---- 라우트 ----
const ON = { HEUKWOL_REPORT_V3_ENABLED: 'true' };
const body = { profileId: 'profile', year: 2027, question: QUESTION, requestId: 'heukwol-v3-test-1' };
const start = (env, b = body) => handleHeukwolRoutes(new Request('https://test.invalid/api/heukwol/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), env);
const drive = async (env, id, limit = 120) => { let data; for (let i = 0; i < limit; i++) { data = await (await advanceHeukwol(env, 'owner', id)).json(); if (data.status !== 'generating') break; } return data; };
const meta = id => rows.get(`owner:${id}`).metadata;
const promptNo = p => Number(p.match(/지정된 장: (\d+)장/)?.[1] || 0);

describe('B0 고객 결함 회귀 (검증기·프롬프트)', () => {
  test('#1 질문 쏠림: 1·26·27장 밖 프롬프트에는 질문 원문이 없고, 본문 쏠림은 엄격 시도에서 막고 완화 시도에서 줄인다', async () => {
    const a = analysis();
    expect(R.HEUKWOL_V3_QUESTION_CHAPTER_KEYS).toEqual(['verdict', 'question-answer', 'action-plan']);
    for (const ch of R.HEUKWOL_V3_CHAPTERS) {
      const p = R.heukwolV3Prompt(a, ch, QUESTION, [], '', { questionDomain: 'work' });
      expect(p.includes(QUESTION)).toBe(ch.question === true);
      if (ch.question) expect(p).toContain('관심 영역: 일');
      else { expect(p).toContain('질문 답 장이 아닙니다'); expect(p).not.toContain('관심 영역'); }
    }
    const love = byKey('love'), g = goodFor(a, love);
    const dominated = { ...g, interpretation: `${g.interpretation} 지인과 디자인 일을 시작하는 문제가 걸려요. 지인과 디자인 일이 커지는 때예요.` };
    expect(await issueOf(gen(a, love, dominated))).toBe('HEUKWOL_V3_QUESTION_DOMINANT');
    const fixed = await gen(a, love, dominated, { relaxed: true });
    expect(fixed.corrections).toContain('question-trim');
    expect(fixed.content).not.toContain('지인과 디자인'); // 결함 e: 질문 답 장 밖에서는 한 문장도 남기지 않는다
  });

  test('#2 #3 대운·대한·10년 위험 연도 장이 있고 근거가 여러 해에 걸친다', () => {
    const a = analysis();
    for (const key of ['daeun', 'ziwei-decade', 'risk-map']) {
      const ch = byKey(key), { items, missing } = R.heukwolV3ChapterEvidence(a, ch);
      expect(missing).toEqual([]);
      expect(items.length).toBeGreaterThanOrEqual(2);
      const p = R.heukwolV3Prompt(a, ch, QUESTION, [], '', {});
      expect(p).toContain(items[0].label);
    }
    const years = new Set(R.heukwolV3ChapterEvidence(a, byKey('risk-map')).items.flatMap(i => i.label.match(/20\d\d/g) || []));
    expect(years.size).toBeGreaterThanOrEqual(2);
  });

  test('#4 월마다 고정 사실이 다르고, 주경보·경계 날짜가 빠지면 막거나 채우며, 앞 달과 닮은 월 장은 받지 않는다', async () => {
    const a = analysis();
    const anchors = Array.from({ length: 12 }, (_, i) => R.heukwolV3MonthAnchor(a, i + 1));
    expect(new Set(anchors.map(x => x.boundaryDays.join('|'))).size).toBe(12);
    // 경보가 있고 음력 구간이 둘인 달(2차 수정 뒤 평이 달은 경보가 없다).
    const k = anchors.findIndex(x => x.domain && x.lunarSplit.length > 1) + 1;
    expect(k).toBeGreaterThan(0);
    const m3 = byKey('month-3'), g = goodFor(a, m3), mk = byKey(`month-${k}`), gk = goodFor(a, mk);
    const bare = { ...gk, interpretation: gk.interpretation.split(' 이달의')[0] };
    expect(await issueOf(gen(a, mk, bare))).toBe('HEUKWOL_V3_MONTH_ANCHOR');
    const fixed = await gen(a, mk, bare, { relaxed: true });
    expect(fixed.corrections).toEqual(expect.arrayContaining(['month-anchor', 'lunar-split']));
    expect(fixed.content).toContain(anchors[k - 1].boundaryDays[0]);
    const m4 = byKey('month-4'), g4 = goodFor(a, m4), prior = await gen(a, m3, g);
    const copy = { ...g4, interpretation: `${prior.interpretation} ${g4.interpretation}` };
    expect(V.heukwolJaccard(copy.interpretation, prior.content)).toBeGreaterThan(V.HEUKWOL_V3_MONTH_SIMILARITY_CAP);
    expect(['HEUKWOL_CHAPTER_REPEATED', 'HEUKWOL_V3_MONTH_SIMILAR']).toContain(await issueOf(gen(a, m4, copy, {}, [prior])));
    const stock = { ...g4, interpretation: `${g4.interpretation} 흐름을 타면 좋아요. 균형을 잡아요. 차근차근 가요. 한 걸음씩 가요.` };
    expect(await issueOf(gen(a, m4, stock))).toBe('HEUKWOL_V3_STOCK_PHRASES');
  });

  test('#5 근거 오류: 재백궁/명궁 혼동, 근거에 없는 방합, 두 유월 합치기', async () => {
    const a = analysis();
    const nat = byKey('natal-ziwei'), gn = goodFor(a, nat);
    const swapped = { ...gn, interpretation: `${gn.interpretation} 재백궁 무곡·천부가 돈을 쥐고 있어요.` };
    expect(await issueOf(gen(a, nat, swapped))).toBe('HEUKWOL_V3_EVIDENCE_MISMATCH');
    const fixed = await gen(a, nat, swapped, { relaxed: true });
    expect(fixed.content).not.toMatch(/재백궁 무곡·천부/);
    const saju = byKey('natal-saju'), gs = goodFor(a, saju);
    expect(await issueOf(gen(a, saju, { ...gs, interpretation: `${gs.interpretation} 사·오·미 방합이 열을 올려요.` }))).toBe('HEUKWOL_V3_EVIDENCE_MISMATCH');
    const m3 = byKey('month-3'), g3 = goodFor(a, m3), split = R.heukwolV3MonthAnchor(a, 3).lunarSplit;
    expect(split).toHaveLength(2);
    const merged = { ...g3, interpretation: g3.interpretation.replace(/ 음력[^.]*따로 봐야 해요\./, '') };
    expect(await issueOf(gen(a, m3, merged))).toBe('HEUKWOL_V3_LUNAR_SPLIT');
  });

  test('#6 화자 말투: 연이는 해요체, 네오는 반말로 고친다', async () => {
    const a = analysis(), love = byKey('love'), g = goodFor(a, love);
    const r = await gen(a, love, { ...g, interpretation: g.interpretation.replace('걸려 있어요', '걸려 있습니다'), strategy: { ...g.strategy, doNow: '계약서를 글로 받아 두세요.' } });
    expect(r.interpretation).not.toMatch(/습니다/);
    expect(r.strategyPlan.doNow).toMatch(/둬\.$/);
  });

  test('#7 문장 결함: 나열 건너뛰기·지시어만 남은 문장·오타·멈춤/진행 뒤바뀜', async () => {
    const a = analysis(), love = byKey('love'), g = goodFor(a, love);
    const r = await gen(a, love, { ...g, interpretation: `${g.interpretation} 첫째, 문서를 봐요. 셋째, 돈을 봐요. 그거요. 이 기준로 보면 초목해야 할 점이 있어요.`,
      strategy: { ...g.strategy, stopSignal: '조건을 모두 받았으면 진행해.', goSignal: '상대가 미루면 멈춰.' } });
    expect(r.content).toMatch(/둘째, 돈/);
    expect(r.content).not.toMatch(/셋째|그거요|기준로|초목/);
    expect(r.strategyPlan.stopSignal).toMatch(/멈춰/);
    expect(r.strategyPlan.goSignal).toMatch(/진행해/);
  });

  test('#8 용어: 자미해·내부 이름을 지우고, 3판 분석에는 내부 방식 이름이 없다', async () => {
    const a = analysis(), love = byKey('love'), g = goodFor(a, love);
    const r = await gen(a, love, { ...g, interpretation: `${g.interpretation} 시빌라 annual-v1 의 점검 우선순위와 자미해 기준이에요.` });
    expect(r.content).not.toMatch(/시빌라|annual-v1|점검 우선순위|자미해/);
    expect(JSON.stringify([a.method, a.limitation])).not.toMatch(/시빌라|annual-v1|점검 우선순위/);
    expect(R.HEUKWOL_V3_PROMPT_PREFIX).toContain('자미두수(紫微斗數)는 체계 이름, 자미(紫微)는 별 이름');
  });

  test('#9 흑월 화자: 검은 달 경고자 지시가 있고, 조건 없는 한 문장 경고는 받지 않는다', async () => {
    const a = analysis(), love = byKey('love'), g = goodFor(a, love);
    expect(R.HEUKWOL_V3_PROMPT_PREFIX).toMatch(/흑월\(warning\): 검은 달/);
    expect(await issueOf(gen(a, love, { ...g, warning: '조심해.' }))).toBe('HEUKWOL_V3_WARNING_SHAPE');
    const long = await gen(a, love, { ...g, warning: `${g.warning} 서두르면 잃어. 미루면 늦어. 말하면 새어. 쥐면 깨져.` }, { relaxed: true });
    expect(V.splitHeukwolSentences(long.warning).length).toBeLessThanOrEqual(4);
  });

  test('#10 추상 위험 대신 장면: 장면이 없으면 받지 않고, 공포·단정 표현은 막는다', async () => {
    const a = analysis(), love = byKey('love'), g = goodFor(a, love);
    expect(await issueOf(gen(a, love, { ...g, scene: '' }))).toBe('HEUKWOL_CHAPTER_INVALID');
    const split = await gen(a, love, { ...g, scene: '' }, { relaxed: true, finalAttempt: true });
    expect(split.scene.length).toBeGreaterThan(0);
    expect(await issueOf(gen(a, love, { ...g, warning: `${g.warning} 반드시 망하게 될 거야.` }))).toBe('HEUKWOL_UNSUPPORTED_CLAIM');
  });

  test('프롬프트는 27장 모두 입력 한도 95% 안에 들고, 생성 설정은 16000 토큰·온도 0.65다', async () => {
    const a = analysis();
    expect(R.HEUKWOL_V3_CHAPTERS).toHaveLength(27);
    for (const ch of R.HEUKWOL_V3_CHAPTERS) expect(R.heukwolV3Prompt(a, ch, QUESTION).length).toBeLessThan(R.HEUKWOL_V3_PROMPT_BUDGET * 2);
    let seen;
    await R.generateHeukwolChapterV3({}, a, byKey('love'), QUESTION, [], async (_e, _p, o) => { seen = o; return { ok: true, text: JSON.stringify(goodFor(a, byKey('love'))) }; });
    expect(seen).toMatchObject({ baseTokens: 16000, capTokens: 16000, temperature: 0.65 });
    expect(R.HEUKWOL_V3_CHAPTER_MIN_CHARS).toBe(1280);
  });

  test('사주 Neo 근거는 2판과 같다(합충 이름 표기만 3판 근거 표기로 통일)', () => {
    const v2 = buildHeukwolAnalysis(CUSTOMER, 2027, NOW), v3 = analysis();
    // 3판은 원국 합충 이름을 장 근거와 같은 표기(을·신 충(乙辛沖))로 바꾼다. 표기를 걷어 내면 2판과 같은 값이어야 한다.
    const plain = v => JSON.parse(JSON.stringify(v), (_k, x) => typeof x === 'string' ? x.replace(/\([^)]*\)/g, '').replace(/[·\s]/g, '') : x);
    expect(plain(v3.neoBasis.saju)).toEqual(plain(v2.neoBasis.saju));
  });
});

// 2026-12-04 실호출 1회 본문(report.json)에서 나온 결함 문장을 그대로 고정한다.
const LIVE = {
  riskTop: "특히 '2027~2036년 가장 조심할 해' 분석에서 2031년과 함께 2027년은 '2027년 영역별 위험 등급'상 금전, 직장, 건강 등 여러 영역에서 경계와 주의가 겹치는 해로 꼽혀요.",
  table: '또한 2027년 영역별 위험 등급에서 2027년 직장·일 영역은 경계 등급으로 분류되며, 2027년 유년 전택궁에는 거문이 화기를 받아 집안 문서가 흔들려요.',
  scene: '2027년 오후, 공유 오피스 회의실에서 지인과 나란히 앉아 노트북 화면을 보며 디자인 작업 범위를 논의하고 있어요.',
};
const ISO = /\d{4}-\d{2}-\d{2}/;
const LIVE_RISK = { fromYear: 2027, toYear: 2036, top3: [{ year: 2031 }, { year: 2034 }, { year: 2035 }] };

describe('3판 실호출 결함 (a)~(g)', () => {
  test('(a) 가장 조심할 해는 top3 뿐: 2027년을 끼우면 엄격 시도는 막고 완화 시도는 그 문장을 뺀다, 프롬프트에 세 해를 고정한다', async () => {
    expect(V.heukwolRiskTopMismatch(LIVE.riskTop, LIVE_RISK)).toBe(true);
    expect(V.heukwolRiskTopMismatch('2031년과 2034년이 가장 조심할 해예요.', LIVE_RISK)).toBe(false);
    const a = { ...analysis(), riskScan10: { ...analysis().riskScan10, ...LIVE_RISK } }, love = byKey('love'), g = goodFor(a, love);
    const bad = { ...g, interpretation: `${g.interpretation} ${LIVE.riskTop}` };
    expect(await issueOf(gen(a, love, bad))).toBe('HEUKWOL_V3_RISK_TOP_MISMATCH');
    const fixed = await gen(a, love, bad, { relaxed: true });
    expect(fixed.corrections).toContain('risk-top-drop');
    expect(fixed.content).not.toMatch(/2031년과 함께 2027년/);
    const top = analysis().riskScan10.top3.map(t => `${t.year}년`).join(', ');
    expect(R.heukwolV3Prompt(analysis(), byKey('risk-map'), QUESTION)).toContain(`가장 조심할 해(고정 사실): ${top}`);
  });

  test('(b) 근거 이름은 사람이 읽는 말: 유년·주경보·절입·ISO 날짜가 없고, 구간은 끝을 빼고 적는다', () => {
    const a = analysis();
    const labels = R.HEUKWOL_V3_CHAPTERS.flatMap(ch => R.heukwolV3ChapterEvidence(a, ch).items.map(i => i.label));
    expect(labels.length).toBeGreaterThan(50);
    for (const l of labels) expect(l).not.toMatch(/유년|유월|주경보|절입|\d{4}-\d{2}-\d{2}/);
    expect(labels.some(l => /^2027년 운의 중심 자리 \S+궁$/u.test(l))).toBe(true);
    expect(A.heukwolV3HumanRange('2027-07-01 00:00', '2027-07-04 00:00', 2027)).toBe('7월 1일~3일');
    expect(A.heukwolV3HumanRange('2026-12-30 00:00', '2027-01-03 00:00', 2027)).toBe('2026년 12월 30일~1월 2일');
  });

  test('(c) 근거 이름을 따옴표째 옮기면 따옴표만 벗기고, 장면 대사 따옴표는 둔다', () => {
    const out = V.fixHeukwolV3Prose(LIVE.riskTop, { year: 2027 });
    expect(out).not.toMatch(/['‘’"“”]/);
    expect(V.fixHeukwolV3Prose('그가 "오늘 안에 정하자"라고 말해요.', { year: 2027 })).toContain('"오늘 안에 정하자"');
  });

  test('(d) 오타 사전과 날짜 없는 장면 시각', async () => {
    expect(V.fixHeukwolV3Prose('상대가 계약을 채촉하고 지인의 말씀으로만 정하면 안 돼요.', { year: 2027 })).toBe('상대가 계약을 재촉하고 지인의 말로만 정하면 안 돼요.');
    expect(V.heukwolUndatedTime(LIVE.scene)).toBe(true);
    expect(V.heukwolUndatedTime('2027년 3월 5일 오후, 회의실이에요.')).toBe(false);
    const a = analysis(), ch = byKey('question-answer'), g = goodFor(a, ch);
    expect(await issueOf(gen(a, ch, { ...g, scene: `${LIVE.scene} ${g.scene}` }))).toBe('HEUKWOL_V3_SCENE_UNDATED');
    const fixed = await gen(a, ch, { ...g, scene: `${LIVE.scene} ${g.scene}` }, { relaxed: true });
    expect(fixed.corrections).toContain('scene-date');
    expect(fixed.scene).toMatch(/2027년 어느 날 오후/);
  });

  test('(e) 질문 언급은 1·26·27장만: 다른 장은 "질문하신" 한 문장도 받지 않고, 질문 장 발췌를 넘기지 않는다', async () => {
    const a = analysis(), love = byKey('love'), g = goodFor(a, love);
    const mention = { ...g, interpretation: `${g.interpretation} 이 흐름은 질문하신 새 출발과도 이어져요.` };
    expect(await issueOf(gen(a, love, mention))).toBe('HEUKWOL_V3_QUESTION_DOMINANT');
    const fixed = await gen(a, love, mention, { relaxed: true });
    expect(fixed.content).not.toMatch(/질문/);
    expect(fixed.questionLink || '').toBe('');
    const prev = [{ key: 'verdict', title: '판정', warning: '지인과의 디자인 동업 경고문' }, { key: 'year-flow', title: '한 해', warning: '한 해 경고문' }];
    expect(R.heukwolV3Prompt(a, love, QUESTION, prev)).not.toContain('디자인 동업 경고문');
    expect(R.heukwolV3Prompt(a, byKey('action-plan'), QUESTION, prev)).toContain('디자인 동업 경고문');
  });

  test('(f) ISO 날짜: 프롬프트에는 사람 날짜만 넣고, 본문에 남은 ISO 는 "7월 1일~3일"로 고친다', async () => {
    const a = analysis();
    // 머리말의 금지 예시('2027-07-01 같은')를 뺀 장별 사실 부분에는 ISO 날짜가 없다.
    for (const ch of R.HEUKWOL_V3_CHAPTERS) expect(R.heukwolV3Prompt(a, ch, QUESTION).split('지정된 장:')[1]).not.toMatch(ISO);
    expect(V.fixHeukwolV3Prose('2027-07-01 00:00 ~ 2027-07-04 00:00 사이에 서명을 미뤄요.', { year: 2027 })).toBe('7월 1일~3일 사이에 서명을 미뤄요.');
    const love = byKey('love'), g = goodFor(a, love);
    const r = await gen(a, love, { ...g, interpretation: `${g.interpretation} 2027-03-05 에 문서가 와요.` });
    expect(r.content).not.toMatch(ISO);
    expect(r.content).toContain('3월 5일');
  });

  test('(g) 내부 용어·표 낭독: 주경보·절입 구간·유년 X궁·영역별 위험 등급·분류되며를 고친다', () => {
    const out = V.fixHeukwolV3Prose(`${LIVE.table} 이달의 주경보는 일이고 12월 절입 구간을 따로 봐요.`, { year: 2027 });
    expect(out).not.toMatch(/주경보|절입|유년|영역별 위험 등급|분류/);
    expect(out).toContain('핵심 경보');
    expect(out).toContain('절기 구간');
    expect(out).toContain('2027년 한 해의 전택궁');
  });
});

// 2026-12-05 2차 실호출(report.json, live2) 고객 검수 결함 문장을 그대로 고정한다.
const LIVE2 = {
  grade21: '올해 금전은 위험 등급이에요.',
  grade26: '사주 원국 네 기둥의 일주가 辛巳이고 월주가 壬午로 이어지는 구조 속에서, 올해는 직장과 일 영역에서 사주 관점의 주의 등급이 들어와 있어 새로운 판을 벌일 때 신중해야 해요.',
  cross12: '이어지는 2034년과 2035년은 2034년 연간 등급과 2035년 연간 등급에서 볼 수 있듯 사주와 자미두수의 기운이 동시에 충돌하면서 금전과 연애, 직장, 건강까지 모든 축이 무너지기 쉬운 위험 등급에 도달해요.',
  peak10: '이 거대한 계절의 전환점 속에서 무게중심이 크게 흔들리는 시기는 바로 이천이십칠년 세운 丁未가 찾아오는 해예요. 이때는 십년의 흐름 속에서도 특히 압박과 긴장이 최고조에 달하며, 어떤 선택을 하느냐에 따라 앞으로의 방향이 완전히 달라질 수 있는 중대한 변곡점을 맞이하게 된답니다.',
  alert5: '특히 5월 핵심 경보 연애(평이) 구간인 오월 초순부터 월말 사이에는 평소에는 그냥 넘겼던 일들도 유독 예민하게 다가오기 쉬워요.',
  list12: '특히 2027~2036년 가장 조심할 해 2031년·2034년·2035년 목록에서 꼽히는 세 해는 삶의 여러 영역에서 가장 깊은 균열이 생기는 시기예요.',
  seen12: '2031년에는 2031년 연간 등급에 나타나듯 인간관계와 금전, 직장 등 전반적인 영역에서 위험과 경계의 신호가 교차하며 압박이 거세져요.',
  table16: '3월의 문을 여는 시기는 3월 1일~6일 동안 3월 숨 돌릴 구간과 3월 사주 월운 壬寅(3월 1일~6일)의 영향 아래 비교적 평온하게 시작돼요.',
  dup4: '특히 2027년 한 해 동안 2027년 한 해 화기가 전택궁에 머무르고, 음력 4월에는 음력 4월 화기가 다시 부모궁에 겹쳐요.',
  palace1: '2027년 한 해를 맡은 질액궁에는 2027년 한 해 화기 거문이 전택궁에 자리 잡고 있고, 대한 화기 문곡이 자녀궁에 있어 이 두 화기가 마주 보고 있어요.',
  doNow21: '8월 2일 경계선에 도래하기 전, 최근 한 달 동안 사용한 모든 계좌 이체 내역과 카드 결제 건을 은행 앱에서 열어 고정 지출과 변동 지출을 노트에 직접 적어내려가며 새어나가는 구멍이 있는지 확인해.',
  doNow22: '9월 8일 경계선에 도래하기 전, 최근 한 달 동안 사용한 모든 계좌 이체 내역과 카드 결제 건을 은행 앱에서 열어 고정 지출과 변동 지출을 노트에 직접 적어내려가며 새어나가는 구멍이 있는지 확인해.',
  scene9: '오후 네 시, 지방 출장을 마치고 돌아오는 지하철역 환승 통로에서 네오가 피로에 찌든 얼굴로 걸음을 멈춰 서요. 네오는 이미 다리가 후들거리고 머리가 지끈거림에도 불구하고 무거운 발걸음을 억지로 옮기려 해요.',
  scene12: '2034년 3월 중순, 서울의 한 오래된 세무 사무실 안에서 김 팀장이 책상 위에 쌓인 서류 더미를 거칠게 밀어내며 협력업체 대표를 향해 목소리를 높인다. 상대가 당황하며 변명하려 들자, 김 팀장은 계약서를 바닥에 내던지며 자리를 박차고 나가요.',
  scene16: '3월 12일 오후 세 시, 회사 회의실에서 팀원들이 모여 신규 프로젝트의 중간 보고서를 검토하고 있어요. 너는 서둘러 일정을 맞추려다 팀장에게 지적을 받는다.',
  typos: '마주 앉은 동료가 항의하자, 당신은 소리를 높이에요. 피로가 역연한 얼굴로 계약서 작장을 미뤄요. 노복궁에 문창 화기가 들어오 여전히 경계해야 해요. 구체적인 기간은 7월 4일부턴 31일까지 이어져요. 중요한 시기에요.',
  numerals: '이십이 년부터 삼십삼 년까지 이어지는 현재 대운 丙戌(2024~2033년) 속에서 긴장이 피어나요. 이천이십칠년 칠월 중순, 서재에 앉아 있어요. 매년 예산과 지출 사이에 십 퍼센트 이상의 오차가 생기는지 확인하기',
  fear9: '피로가 쌓여 몸이 굳어갈 때 무리한 이동을 강행하면, 그 작은 균열이 너를 주저앉혀. 질액궁과 천이궁의 흐름이 위태로운 이때를 가볍게 넘긴다면, 감당할 수 없는 통증과 사고가 너를 덮칠 것이다.',
  qscene: '1월 12일 저녁, 동네 서점 계산대 앞에서 당신이 지인과 디자인 외주 계약서를 펼쳐 놓고 수익 배분을 따져요. 상대가 오늘 안에 서명하자고 재촉해요.',
};

describe('2차 실호출 결함 1~10 (live2)', () => {
  test('1 등급 사실: 연간·월·교차를 섞은 주장은 엄격 시도에서 막고, 완화 시도에서 분석값으로 고치거나 뺀다', async () => {
    const a = analysis();
    expect(V.heukwolGradeClaimMismatch(LIVE2.grade21, a)).toEqual({ claimed: '위험', expected: '경계' });
    expect(V.heukwolGradeClaimMismatch(LIVE2.grade26, a)).toEqual({ claimed: '주의', expected: '경계' });
    expect(V.heukwolGradeClaimMismatch('올해 금전은 경계 등급이에요.', a)).toBeNull();
    expect(V.heukwolGradeClaimMismatch('8월 금전은 위험 등급이에요.', a)).toBeNull();
    expect(V.heukwolCrossClaimMismatch(LIVE2.cross12, a)).toBe(true);
    expect(V.heukwolCrossClaimMismatch('2031년에는 사주와 자미두수가 인간관계에서 함께 경계 이상으로 겹쳐요.', a)).toBe(false);
    const money = byKey('money'), g = goodFor(a, money);
    const bad = { ...g, interpretation: `${g.interpretation} ${LIVE2.grade21}` };
    expect(await issueOf(gen(a, money, bad))).toBe('HEUKWOL_V3_GRADE_MISMATCH');
    const fixed = await gen(a, money, bad, { relaxed: true });
    expect(fixed.content).toContain('올해 금전은 경계 등급이에요.');
    const rm = byKey('risk-map'), gr = goodFor(a, rm), crossBad = { ...gr, interpretation: `${gr.interpretation} ${LIVE2.cross12}` };
    expect(await issueOf(gen(a, rm, crossBad))).toBe('HEUKWOL_V3_CROSS_MISMATCH');
    expect((await gen(a, rm, crossBad, { relaxed: true })).content).not.toContain('동시에 충돌');
    // 10장 '2027 압박 최고조': 한글 연도도 아라비아로 바꾼 뒤 가장 조심할 해 밖 단정으로 뺀다(이어 받는 '이때는 … 최고조' 문장까지).
    const dn = byKey('daeun'), gd = goodFor(a, dn), peak = { ...gd, interpretation: `${gd.interpretation} ${LIVE2.peak10}` };
    expect(await issueOf(gen(a, dn, peak))).toBe('HEUKWOL_V3_RISK_TOP_MISMATCH');
    expect((await gen(a, dn, peak, { relaxed: true })).content).not.toMatch(/최고조|크게 흔들리는 시기는/);
    const p = R.heukwolV3Prompt(a, money, QUESTION);
    expect(p).toContain('등급 사실(혼동 금지): 올해(2027년) 연간 등급: ');
    expect(p).toMatch(/교차 경보\(두 체계가 같은 영역에서 함께 경계 이상\): 2031년 인간관계/);
    expect(R.heukwolV3Prompt(a, byKey('natal-saju'), QUESTION)).not.toContain('등급 사실(혼동 금지)');
  });

  test('2 근거 이름은 짧은 별칭이고, 본문에 남은 낭독(괄호 등급·목록에서·나타나듯·표 이름·같은 연도 반복)은 고친다', () => {
    const a = analysis();
    const labels = R.HEUKWOL_V3_CHAPTERS.flatMap(ch => R.heukwolV3ChapterEvidence(a, ch).items.map(i => i.label));
    for (const l of labels) expect(l).not.toMatch(/핵심 경보|\((?:평이|주의|경계|위험)\)|사주 월운|한 해를 맡은|연간 등급/);
    expect(labels).toContain('가장 조심할 해(2031·2034·2035년)');
    const fix = s => V.fixHeukwolV3Prose(s, { year: 2027 });
    expect(fix(LIVE2.alert5)).toBe('특히 5월 연애 흐름 구간인 5월 초순부터 월말 사이에는 평소에는 그냥 넘겼던 일들도 유독 예민하게 다가오기 쉬워요.');
    expect(fix(LIVE2.list12)).toBe('특히 가장 조심할 세 해인 2031년·2034년·2035년은 삶의 여러 영역에서 가장 깊은 균열이 생기는 시기예요.');
    expect(fix(LIVE2.seen12)).toMatch(/^2031년 흐름을 보면 인간관계와/);
    expect(fix(LIVE2.table16)).toBe('3월의 문을 여는 시기는 3월 1일~6일 동안 숨 돌릴 구간과 壬寅월의 영향 아래 비교적 평온하게 시작돼요.');
    expect(fix(LIVE2.dup4)).toMatch(/^특히 2027년 한 해 화기가 전택궁에/);
    expect(fix(LIVE2.cross12)).toContain('2034년과 2035년은 흐름을 보면');
  });

  test('3 평이 달은 경보가 없고, 숨 돌릴 구간이 없는 달은 없다고 쓰며, 월 장 제목은 달마다 다르다', async () => {
    const a = analysis();
    const titles = R.HEUKWOL_V3_CHAPTERS.filter(c => c.month).map(c => R.heukwolV3ChapterTitle(a, c));
    expect(titles[2]).toBe('3월 · 큰 경보 없이 다지는 달');
    expect(titles[6]).toBe('7월 · 금전 위험, 숨 돌릴 틈 없음');
    expect(titles[5]).toBe('6월 · 직장·일 위험 · 금전 경계');
    expect(titles.filter(t => /경보와 숨 돌릴 틈/.test(t))).toEqual([]);
    expect(R.heukwolV3Prompt(a, byKey('month-3'), QUESTION)).toContain('이 달은 큰 경보가 없는 달입니다(평이)');
    expect(R.heukwolV3Prompt(a, byKey('month-7'), QUESTION)).toContain('이 달에는 숨 돌릴 구간이 없습니다');
    const m7 = byKey('month-7'), g = goodFor(a, m7);
    const fake = { ...g, interpretation: `${g.interpretation} 7월 1일~3일은 숨 돌릴 구간이라 한숨 돌릴 수 있어요.` };
    expect(await issueOf(gen(a, m7, fake))).toBe('HEUKWOL_V3_MONTH_CALM');
    const fixed = await gen(a, m7, fake, { relaxed: true });
    expect(fixed.content).not.toMatch(/숨 돌릴 구간이라/);
    expect(fixed.title).toBe('7월 · 금전 위험, 숨 돌릴 틈 없음');
  });

  test('4·9 앞 장과 같은 행동·같은 장소 장면은 다시 쓰게 하고, 마지막 시도는 통과시킨다(결과 미생성 금지)', async () => {
    const a = analysis(), m9 = byKey('month-9'), g = goodFor(a, m9);
    const prev = [{ key: 'month-8', title: '8월', content: '', strategyPlan: { doNow: LIVE2.doNow21 }, scene: '8월 10일 오후, 회의실에서 서류를 봐요.' },
      { key: 'month-6', title: '6월', content: '', strategyPlan: { doNow: '다른 행동이야.' }, scene: '6월 3일 오전, 회의실에서 회의를 해요.' }];
    expect(V.heukwolJaccard(LIVE2.doNow22, LIVE2.doNow21, 3)).toBeGreaterThan(V.HEUKWOL_V3_ACTION_SIMILARITY_CAP);
    const same = { ...g, strategy: { ...g.strategy, doNow: LIVE2.doNow22 } };
    expect(await issueOf(gen(a, m9, same, {}, prev))).toBe('HEUKWOL_V3_ACTION_REPEAT');
    expect(await issueOf(gen(a, m9, same, { relaxed: true }, prev))).toBe('HEUKWOL_V3_ACTION_REPEAT');
    expect(await issueOf(gen(a, m9, same, { relaxed: true, finalAttempt: true }, prev))).toBe('ok');
    const room = { ...g, scene: '9월 20일 저녁, 회의실에서 당신이 서류를 넘기며 동료에게 일정을 물어요. 동료가 대답을 미뤄요.' };
    expect(await issueOf(gen(a, m9, room, { relaxed: true }, prev))).toBe('HEUKWOL_V3_SCENE_REPEAT');
    expect(await issueOf(gen(a, m9, room, { relaxed: true, finalAttempt: true }, prev))).toBe('ok');
    const p = R.heukwolV3Prompt(a, m9, QUESTION, prev);
    expect(p).toContain("앞 장에서 이미 쓴 '지금 할 일'");
    expect(p).toContain('회의실(2회)');
  });

  test('5 장면 주인공은 당신: 화자 이름·성+직함은 엄격 시도에서 막고 완화 시도에서 고친다', async () => {
    expect(V.heukwolScenePeople(LIVE2.scene9)).toEqual(['네오가', '네오는']);
    expect(V.fixHeukwolSceneSubject(LIVE2.scene9)).toMatch(/환승 통로에서 당신이 피로에 찌든 얼굴로.*당신은 이미 다리가/);
    const fixed12 = V.fixHeukwolSceneSubject(LIVE2.scene12);
    expect(fixed12).not.toMatch(/김 팀장/);
    expect(fixed12).toContain('당신이 책상 위에');
    const a = analysis(), rm = byKey('risk-map'), g = goodFor(a, rm), named = { ...g, scene: LIVE2.scene12 };
    expect(await issueOf(gen(a, rm, named))).toBe('HEUKWOL_V3_SCENE_SUBJECT');
    const r = await gen(a, rm, named, { relaxed: true });
    expect(r.scene).not.toMatch(/김 팀장|높인다\./);
    expect(r.scene).toContain('목소리를 높여요.');
  });

  test('6 오탈자 사전 확장·한글 숫자 정규화(틀린 짧은 연도는 괄호 연도가 있으면 지운다)', () => {
    const fix = s => V.fixHeukwolV3Prose(s, { year: 2027 });
    expect(fix(LIVE2.typos)).toBe('마주 앉은 동료가 항의하자, 당신은 소리를 높여요. 피로가 역력한 얼굴로 계약서 작성을 미뤄요. 노복궁에 문창 화기가 들어와 여전히 경계해야 해요. 구체적인 기간은 7월 4일부터 31일까지 이어져요. 중요한 시기예요.');
    expect(fix(LIVE2.numerals)).toBe('현재 대운 丙戌(2024~2033년) 속에서 긴장이 피어나요. 2027년 7월 중순, 서재에 앉아 있어요. 매년 예산과 지출 사이에 10% 이상의 오차가 생기는지 확인하기');
    expect(fix('아니에요. 사람이에요.')).toBe('아니에요. 사람이에요.');
  });

  test('7 말투 정규화: 연이 ~다·습니다·반말 대명사 → 해요체, 네오 존댓말 → 반말, 점검 기준은 ~하기 한 형식', () => {
    const yeoni = s => V.normalizeHeukwolRegister(s, 'yeoni'), neo = s => V.normalizeHeukwolRegister(s, 'neo');
    expect(yeoni('당신은 판을 뒤엎을 제안을 꺼내든다.')).toBe('당신은 판을 뒤엎을 제안을 꺼내들어요.');
    expect(yeoni('통장 잔고는 이미 줄어든 상태다.')).toBe('통장 잔고는 이미 줄어든 상태예요.');
    expect(yeoni('중대한 변곡점을 맞이하게 된답니다.')).toBe('중대한 변곡점을 맞이하게 돼요.');
    expect(yeoni('마음을 다잡는 힘을 느낍니다.')).toBe('마음을 다잡는 힘을 느껴요.');
    expect(yeoni(LIVE2.scene16)).toBe('3월 12일 오후 세 시, 회사 회의실에서 팀원들이 모여 신규 프로젝트의 중간 보고서를 검토하고 있어요. 당신은 서둘러 일정을 맞추려다 팀장에게 지적을 받아요.');
    expect(yeoni('그가 "너는 왜 그래"라고 말해요.')).toContain('"너는 왜 그래"');
    expect(neo('계약서를 먼저 확인하세요.')).toBe('계약서를 먼저 확인해.');
    expect(neo('조건을 글로 받아 두세요.')).toBe('조건을 글로 받아 둬.');
    const cp = ['감을 드러내지 않는가?', '반복되는지 관찰하세요.', '체감되는지 점검할 것.', '계좌 내역을 직접 확인했는가?', '변동이 생겼는지 여부', '감정의 동요를 관찰한다.', 'X 칸이 채워졌는지'];
    expect(cp.map(V.normalizeHeukwolCheckpointForm)).toEqual(['감을 드러내지 않는지 확인하기', '반복되는지 관찰하기', '체감되는지 점검하기', '계좌 내역을 직접 확인하기', '변동이 생겼는지 확인하기', '감정의 동요를 관찰하기', 'X 칸이 채워졌는지 확인하기']);
  });

  test('8 등급보다 센 공포 표현: 위험 장이 아니면 엄격 시도에서 막고 완화 시도에서 누그러뜨린다', async () => {
    const a = analysis(), health = byKey('health'), g = goodFor(a, health);
    expect(V.heukwolChapterPeakLevel(a, health)).toBeLessThan(3);
    const scary = { ...g, warning: LIVE2.fear9 };
    expect(await issueOf(gen(a, health, scary))).toBe('HEUKWOL_V3_FEAR_EXCESS');
    const r = await gen(a, health, scary, { relaxed: true });
    expect(r.warning).not.toMatch(/감당할 수 없는|덮칠/);
    expect(r.corrections).toContain('fear-soften');
    expect(V.heukwolChapterPeakLevel(a, byKey('risk-map'))).toBe(3);
    expect(V.heukwolChapterPeakLevel(a, byKey('month-7'))).toBe(3);
  });

  test('9 질문 장이 아닌 장의 장면에 질문 상황(지인·디자인 계약)을 쓰면 엄격 시도에서 막고 완화 시도에서 뺀다', async () => {
    const a = analysis(), money = byKey('money'), g = goodFor(a, money);
    const q = { ...g, scene: `${LIVE2.qscene} ${g.scene}` };
    expect(await issueOf(gen(a, money, q))).toBe('HEUKWOL_V3_QUESTION_DOMINANT');
    expect((await gen(a, money, q, { relaxed: true })).scene).not.toMatch(/지인|디자인/);
  });

  test('10 질문 답 장은 가벼운 달·무거운 달로 "언제"를 말하고, 1장 질액궁·전택궁 꼬임을 푼다', async () => {
    const a = analysis(), qa = byKey('question-answer'), g = goodFor(a, qa);
    const w = V.heukwolV3MonthWeights(a);
    expect(w.heavyText).toBe('6~9월'); // risk-3: 11월 월운이 좋은 흐름이라 인간관계 사주 경계→주의
    expect(w.lightText).toBe('2~5월·12월');
    expect(await issueOf(gen(a, qa, g))).toBe('HEUKWOL_V3_ANSWER_WHEN');
    const r = await gen(a, qa, g, { relaxed: true });
    expect(r.strategyPlan.doNow).toContain('확정할 일은 2~5월·12월에 마쳐. 6~9월에는 새로 벌이지 마.');
    expect(R.heukwolV3Prompt(a, qa, QUESTION)).toContain('달의 무게(고정 사실): 무거운 달 6~9월');
    expect(V.fixHeukwolV3Prose(LIVE2.palace1, { year: 2027 })).toMatch(/^2027년 운의 중심 자리는 질액궁이고, 2027년 한 해 화기 거문이 전택궁에/);
  });
});

// 2026-12-05 3차(마지막) 실호출(live3) 저장 원문의 결함 문장을 그대로 고정한다.
describe('3차 실호출 결함 (live3)', () => {
  test('해요체 교정이 르·ㅂ 불규칙·ㄹ 어간과 복수 명사+이다를 깨지 않는다', () => {
    const cases = [
      ['마음의 여유를 잃는 순간, 긴장감이 현실의 갈등으로 표출되기 쉽습니다.', '표출되기 쉬워요.'],
      ['아무 말도 하지 못하고 내 카드를 먼저 내민다.', '내 카드를 먼저 내밀어요.'],
      ['제자리에서 잠시 멈춰 서서 가쁜 숨을 고른다.', '가쁜 숨을 골라요.'],
      ['더 이상 책임을 떠안기 버겁다는 생각이 차오른다.', '생각이 차올라요.'],
      ['차분하게 손을 움직이는 시간이다.', '손을 움직이는 시간이에요.'],
      ['서랍을 꾸민다.', '서랍을 꾸며요.'],
    ];
    for (const [raw, want] of cases) expect(V.normalizeHeukwolRegister(raw, 'yeoni')).toContain(want);
    expect(V.fixHeukwolV3Prose('내실을 다지기에 알맞은 시간들이에요.', { year: 2027 })).toBe('내실을 다지기에 알맞은 시간들이에요.');
    expect(V.fixHeukwolV3Prose('소리를 높이에요.', { year: 2027 })).toBe('소리를 높여요.');
  });
  test('모델 오탈자와 근거 이름 낭독을 사람 말로 고친다', () => {
    const fix = t => V.fixHeukwolV3Prose(t, { year: 2027 });
    expect(fix('상대가 가벼운투로 다가와 주말 약속을 제안해요.')).toContain('가벼운 투로');
    expect(fix('일정 조율을 즉흥적으로 약속하지 마기')).toBe('일정 조율을 즉흥적으로 약속하지 말기');
    expect(fix('여기에 질액궁 주성 없음 자리에 좌보와 우필이 따르고 있어요.')).toContain('주성이 비어 있는 질액궁에 좌보와');
    expect(fix('1월 인간관계 주의 신호가 가리키는 바와 같이 이번 달은 주의가 필요한 시기예요.')).toMatch(/^1월 인간관계 주의 신호를 보면 이번 달은/);
    expect(fix('이 기간은 3월 숨 돌릴 때에 해당해요.')).toBe('이 기간은 숨 돌릴 때에 해당해요.');
    expect(fix('9월 30일 하루만이 9월 30일 숨 돌릴 때에 해당해요.')).toBe('9월 30일 하루만이 숨 돌릴 때에 해당해요.');
  });
  test('연간 등급 주장 뒤에 달 경보가 이어져도 달 칸으로 잘못 고치지 않는다', () => {
    const a = analysis();
    const s = '2027년 영역별 흐름에서 인간관계는 사주 주의 등급으로 나타나며, 특히 11월 인간관계 경계 신호가 겹치는 시기에는 부탁을 거절하지 못할 수 있어요.';
    expect(V.heukwolGradeClaimMismatch(s, a)).toBeNull();
    expect(V.heukwolGradeClaimMismatch(s.replace('사주 주의', '사주 위험'), a)).toEqual({ claimed: '위험', expected: '주의' });
    // risk-3: 11월 인간관계 사주는 주의로 내려가 달 경계 칸 예시를 6월 금전으로 옮겼다.
    expect(V.heukwolGradeClaimMismatch('6월 금전은 사주 경계 등급이에요.', a)).toBeNull();
    expect(V.heukwolGradeClaimMismatch('6월 금전은 사주 주의 등급이에요.', a)).toEqual({ claimed: '주의', expected: '경계' });
  });
  test('26장 "운의 중심 자리 질액궁에 거문 화기가 들고": 사화 별의 궁을 분석값(2027년 한 해 화기 거문=전택궁)으로 고치고, 맞는 서술은 두다', async () => {
    const a = analysis();
    const s = '특히 2027년 운의 중심 자리 질액궁에 거문 화기가 들고 현재 대한 전택궁에서 문곡 화기가 자녀궁으로 향하는 시기에는 자금과 계약 조건에서 예상치 못한 마찰이 생기기 쉬워요.';
    expect(V.heukwolStarPalaceMismatches(s, a)).toEqual([expect.objectContaining({ palace: '질액궁', stars: ['거문'], to: '전택궁' })]);
    const ok = '특히 2027년 운의 중심 자리는 질액궁이고, 전택궁에 거문 화기가 들고 현재 대한 전택궁에서 문곡 화기가 자녀궁으로 향하는 시기에는 마찰이 생기기 쉬워요.';
    expect(V.heukwolStarPalaceMismatches(ok, a)).toEqual([]);
    const nat = byKey('natal-ziwei'), gn = goodFor(a, nat), bad = { ...gn, interpretation: `${gn.interpretation} ${s}` };
    expect(await issueOf(gen(a, nat, bad))).toBe('HEUKWOL_V3_EVIDENCE_MISMATCH');
    const fixed = await gen(a, nat, bad, { relaxed: true });
    expect(fixed.interpretation).toContain('운의 중심 자리 전택궁에 거문 화기가 들고');
    expect(fixed.interpretation).not.toMatch(/질액궁에 거문/);
  });
});

// risk-3(2026-12-07): 사주 운 판정이 '좋은 흐름'(good)인 해는 사주 점수를 1 깎는다. 고객 2031년은 good 인데 5영역이 모두 경계였다.
test('risk-3: 고객 2031년(사주 good)은 사주 5영역이 모두 경계로 포화되지 않는다', () => {
  const y = analysis().riskScan10.years.find(x => x.year === 2031);
  expect(y.sajuVerdict).toBe('good');
  expect(y.domains).toHaveLength(5);
  expect(y.domains.every(d => d.saju.grade === '경계')).toBe(false);
  expect(y.domains.filter(d => d.saju.level < A.HEUKWOL_V3_ALERT_LEVEL).map(d => d.id)).toEqual(['money', 'love', 'health']);
});

describe('3판 라우트·플래그', () => {
  test('플래그가 꺼져 있으면 새 세션은 2판 그대로다(\'true\' 만 켬, 2판 스위치가 꺼지면 1판)', async () => {
    llm = () => null;
    for (const [env, version] of [[{}, 2], [{ HEUKWOL_REPORT_V3_ENABLED: '1' }, 2], [{ HEUKWOL_REPORT_V3_ENABLED: 'TRUE' }, 2], [{ ...ON, HEUKWOL_DELIVERY_V2_ENABLED: 'false' }, undefined]]) {
      rows.clear(); prompts = [];
      await start(env);
      expect(rows.size).toBe(1);
      const m = [...rows.values()][0].metadata;
      expect(m.deliveryPlanVersion).toBe(version);
      expect(m).not.toHaveProperty('questionDomain');
      expect(m.analysis.version).not.toBe(A.HEUKWOL_V3_VERSION);
      expect(m.analysis).toEqual(buildHeukwolAnalysis(CUSTOMER, 2027, undefined, { env }));
      expect(prompts.some(p => p.startsWith(R.HEUKWOL_V3_PROMPT_PREFIX))).toBe(false);
    }
  });

  test('새 세션은 4판으로 핀하고 27장 대기열을 끝까지 채우며 보관본에 분석·장·실천표를 남긴다', async () => {
    const data = await (await start(ON)).json();
    expect(meta(data.id)).toMatchObject({ deliveryPlanVersion: 4, questionDomain: 'work' });
    expect(meta(data.id).analysis.version).toBe(A.HEUKWOL_V3_VERSION);
    expect(meta(data.id).analysis.temperament.saju).toMatchObject({ dayMaster: '辛金', gyeokguk: '편관격', strength: '신약' });
    const done = await drive(ON, data.id);
    expect(done.status).toBe('completed');
    expect(done.totalChapters).toBe(27);
    expect(done.report.chapters.map(c => c.key)).toEqual(R.HEUKWOL_V4_CHAPTERS.map(c => c.key));
    expect(done.report).toMatchObject({ deliveryPlanVersion: 4, questionDomain: 'work' });
    expect(prompts.every(p => p.startsWith(R.HEUKWOL_V4_PROMPT_PREFIX))).toBe(true);
    expect(done.report.chapters.find(c => c.key === 'weakness').practice.actionPlan).toHaveLength(3);
    expect(done.report.chapters.find(c => c.key === 'action-plan').practice.actionPlan.map(r => r.period.split(' ')[0])).toEqual(Array.from({ length: 12 }, (_, i) => `${i + 1}월`));
    expect(done.report.analysis.version).toBe(A.HEUKWOL_V3_VERSION);
    for (const c of done.report.chapters) {
      expect(c.scene).toBeTruthy();
      expect(Object.keys(c.strategyPlan).sort()).toEqual(['avoid', 'doNow', 'goSignal', 'stopSignal']);
      expect(c.checkpoints).toHaveLength(3);
      expect(c.evidenceIds.length).toBeGreaterThanOrEqual(2);
    }
    expect(done.report.totalChars).toBeGreaterThanOrEqual(27 * R.HEUKWOL_V3_CHAPTER_MIN_CHARS);
    const asked = prompts.filter(p => p.includes(QUESTION)).map(promptNo);
    expect([...new Set(asked)].sort((x, y) => x - y)).toEqual([1, 26, 27]);
    expect(refunds).toBe(0);
  });

  test('운영 켜기: 켜기 전에 시작한 2판 세션은 2판으로 남고, 끝난 3판 결과 재열람은 LLM·결제 확인 없이 저장본을 돌려준다', async () => {
    llm = () => null;
    const v2 = await (await start({}, { ...body, requestId: 'heukwol-v2-before-flag' })).json();
    expect(meta(v2.id).deliveryPlanVersion).toBe(2);
    const v2Analysis = structuredClone(meta(v2.id).analysis);
    await advanceHeukwol(ON, 'owner', v2.id);
    expect(meta(v2.id).deliveryPlanVersion).toBe(2);
    expect(meta(v2.id).analysis).toEqual(v2Analysis);
    expect(prompts.some(p => p.startsWith(R.HEUKWOL_V3_PROMPT_PREFIX))).toBe(false);

    rows.clear(); prompts = []; llm = prompt => goodFor(currentAnalysis(), chapterOf(prompt));
    const data = await (await start(ON)).json();
    const done = await drive(ON, data.id);
    expect(done.status).toBe('completed');
    expect(done.report.deliveryPlanVersion).toBe(4);
    const calls = prompts.length, checks = paymentChecks;
    expect(checks).toBeGreaterThan(0); // 시작 때는 결제 확인을 거친다
    llm = () => { throw new Error('reopen must not call the LLM'); };
    const reopen = async env => (await handleHeukwolRoutes(new Request(`https://test.invalid/api/heukwol/result?id=${encodeURIComponent(data.id)}`), env)).json();
    // 플래그를 다시 꺼도(롤백) 이미 끝난 3판 결과는 그대로 열린다.
    for (const env of [ON, {}]) {
      const again = await reopen(env);
      expect(again.status).toBe('completed');
      expect(again.report).toEqual(done.report);
    }
    expect(prompts.length).toBe(calls);
    expect(paymentChecks).toBe(checks);
    expect(refunds).toBe(0);
  });

  test('배포 전에 3판으로 핀된 진행 중 세션은 3판 장·머리말·검증으로 끝나고 3판으로 저장된다', async () => {
    const data = await (await start(ON, { ...body, requestId: 'heukwol-v3-in-flight' })).json();
    const row = rows.get(`owner:${data.id}`);
    row.metadata.deliveryPlanVersion = 3;
    row.metadata.analysis = A.buildHeukwolV3Analysis(CUSTOMER, 2027, undefined, {});
    row.metadata.chapters = []; prompts = [];
    const done = await drive(ON, data.id);
    expect(done.status).toBe('completed');
    expect(done.report.deliveryPlanVersion).toBe(3);
    expect(done.report.chapters.map(c => c.key)).toEqual(R.HEUKWOL_V3_CHAPTERS.map(c => c.key));
    expect(prompts.every(p => p.startsWith(R.HEUKWOL_V3_PROMPT_PREFIX))).toBe(true);
    expect(done.report.chapters.some(c => c.practice)).toBe(false);
  });

  test('생성 중 응답은 저장된 장을 차례대로 돌려주고, 2판 응답에는 부분 장이 없다', async () => {
    rows.clear();
    let data = await (await start(ON, { ...body, requestId: 'heukwol-v3-partial' })).json();
    for (let i = 0; i < 3 && data.status === 'generating'; i++) data = await (await advanceHeukwol(ON, 'owner', data.id)).json();
    expect(data.status).toBe('generating');
    const keys = data.partialChapters.map(c => c.key);
    expect(keys.length).toBe(data.completedChapters);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys).toEqual(R.HEUKWOL_V4_CHAPTERS.map(c => c.key).filter(k => keys.includes(k)));
    expect(data).not.toHaveProperty('report');
    rows.clear(); llm = () => null;
    const v2 = await (await start({}, { ...body, requestId: 'heukwol-v2-partial' })).json();
    expect(meta(v2.id).deliveryPlanVersion).toBe(2);
    expect(v2).not.toHaveProperty('partialChapters');
  });

  test('계산 블록이 빠져도 27장을 채우고 빠진 근거를 본문에서 밝힌다', async () => {
    const data = await (await start(ON)).json();
    const boom = () => { throw new Error('INJECTED'); };
    rows.get(`owner:${data.id}`).metadata.analysis = A.buildHeukwolV3Analysis(CUSTOMER, 2027, undefined, { calculators: { luckInteractions: boom, sihuaLandings: boom }, temperament: true });
    expect(currentAnalysis().unavailable.map(u => u.block).sort()).toEqual(['monthsV3', 'riskScan10', 'sajuDaeun', 'ziweiDecade']);
    const done = await drive(ON, data.id);
    expect(done.status).toBe('completed');
    expect(done.report.chapters).toHaveLength(27);
    for (const key of ['daeun', 'ziwei-decade', 'risk-map']) expect(done.report.chapters.find(c => c.key === key).interpretation).toMatch(/빠져|빠졌/);
  });

  test('결정적 기본 장을 켜면 실패한 장은 3판 모양(장면·작전·점검 3개)으로 채운다', async () => {
    const env = { ...ON, HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED: 'true' };
    llm = prompt => { const ch = chapterOf(prompt); return ch.key === 'love' ? { warning: '짧아.' } : goodFor(currentAnalysis(), ch); };
    const data = await (await start(env)).json();
    const done = await drive(env, data.id, 200);
    expect(done.status).toBe('completed');
    const fb = done.report.chapters.find(c => c.key === 'love');
    expect(fb).toMatchObject({ fallback: true, key: 'love' });
    expect(fb.scene).toBeTruthy();
    expect(Object.keys(fb.strategyPlan).sort()).toEqual(['avoid', 'doNow', 'goSignal', 'stopSignal']);
    expect(fb.checkpoints).toHaveLength(3);
    expect(fb.evidenceIds.length).toBeGreaterThanOrEqual(2);
    expect(fb.content).not.toContain(QUESTION);
    expect(done.report.chapters.filter(c => c.fallback)).toHaveLength(1);
    expect(refunds).toBe(0);
  });

  test('기본 장은 블록이 빠진 분석에서도 27장 모두 빠진 근거를 밝힌다', () => {
    const boom = () => { throw new Error('INJECTED'); };
    const a = A.buildHeukwolV3Analysis(CUSTOMER, 2027, NOW, { calculators: { luckInteractions: boom } });
    for (const ch of R.HEUKWOL_V3_CHAPTERS) {
      const evidence = R.heukwolV3ChapterEvidence(a, ch);
      const c = F.buildHeukwolV3FallbackChapter(a, ch, { evidence, anchor: ch.month ? R.heukwolV3MonthAnchor(a, ch.month) : null, flattenStrategy: V.flattenHeukwolStrategy });
      expect(c.scene && c.strategyPlan.doNow && c.checkpoints.length === 3).toBeTruthy();
      if (evidence.missing.length) expect(c.interpretation).toMatch(/빠/);
    }
  });
});

// 2026-12-15 consultation-voice 2.3: 4판(deliveryPlanVersion 4) — 판결 → 타고난 성향 → 약점과 처방 → 영역·대운·월, 면책 교정, 실천표.
describe('4판 (흑월 직접 상담)', () => {
  const v4a = () => A.buildHeukwolV3Analysis(CUSTOMER, 2027, NOW, { temperament: true });
  const v4Key = key => R.HEUKWOL_V4_CHAPTERS.find(c => c.key === key);
  const gen4 = (a, ch, value, opts = {}, previous = []) => gen(a, ch, value, { deliveryPlanVersion: 4, ...opts }, previous);

  test('27장을 유지하고 3판 2~4장만 성향 둘·약점과 처방으로 바꾼다. 3판 장 목록은 그대로다', () => {
    expect(R.HEUKWOL_V4_CHAPTERS).toHaveLength(27);
    expect(R.HEUKWOL_V4_CHAPTERS.slice(0, 4).map(c => [c.key, c.part])).toEqual([['verdict', 'verdict'], ['temperament-saju', 'temperament'], ['temperament-ziwei', 'temperament'], ['weakness', 'weakness']]);
    expect(R.HEUKWOL_V4_CHAPTERS.slice(4).map(c => c.key)).toEqual(R.HEUKWOL_V3_CHAPTERS.slice(4).map(c => c.key));
    expect(R.HEUKWOL_V3_CHAPTERS.slice(1, 4).map(c => c.key)).toEqual(['natal-saju', 'natal-ziwei', 'cross-weakness']);
    expect(R.HEUKWOL_NEW_SESSION_PLAN_VERSION).toBe(4);
  });

  test('성향 블록은 엔진 사실만 담고, 3판 분석·근거에는 붙지 않는다', () => {
    const a = v4a(), b = analysis();
    expect(a.temperament.saju).toMatchObject({ dayMaster: '辛金', dayMasterKo: '신금', monthBranch: '午', gyeokguk: '편관격', strength: '신약', leading: ['관성'], useful: ['토', '금'] });
    expect(a.temperament.saju.traits[0]).toMatchObject({ god: '편관', family: '관성' });
    expect(a.temperament.ziwei).toMatchObject({ bodyPalace: '부부궁', lifePalace: { mainStars: ['무곡(왕)', '천부(묘)'] } });
    expect(b).not.toHaveProperty('temperament');
    expect(A.buildHeukwolV3EvidenceItems(a).filter(i => !/temperament/.test(i.kind))).toEqual(A.buildHeukwolV3EvidenceItems(b));
    expect(R.heukwolV3ChapterEvidence(a, v4Key('temperament-saju')).items.map(i => i.label)).toEqual(expect.arrayContaining(['일간 신금(辛金)', '편관격 신약', '십성 관성']));
  });

  test('4판 프롬프트는 유보를 유도하던 줄 없이 장별 분량을 주고, 3판 프롬프트는 3판 머리말 그대로다', () => {
    const a = v4a();
    const p = R.heukwolV3Prompt(a, v4Key('temperament-saju'), QUESTION, [], '', { version: 4 });
    expect(p.startsWith(R.HEUKWOL_V4_PROMPT_PREFIX)).toBe(true);
    expect(p).toContain('이 장의 분량: 본문 2,600~3,200자. interpretation은 문단 8개, 한 문단에 네다섯 문장(240~300자).');
    expect(p).toContain('1) 일간과 태어난 계절이 만든 바탕 기질 / 2) ');
    expect(p).toContain('"interpretation":["첫 문단","둘째 문단","…"]');
    for (const line of ['반드시 조건으로 말한다', '가능성을 구분한다', '확률이 아니다', '진단이 아니다']) expect(p).not.toContain(line);
    expect(p).not.toContain('등급 사실(혼동 금지)');
    expect(R.heukwolV3Prompt(a, v4Key('weakness'), QUESTION, [], '', { version: 4 })).toContain('"practice":{"improvements"');
    const p3 = R.heukwolV3Prompt(analysis(), byKey('natal-saju'), QUESTION);
    expect(p3.startsWith(R.HEUKWOL_V3_PROMPT_PREFIX)).toBe(true);
    expect(p3).not.toContain('이 장의 분량');
  });

  // 분량은 글자 목표가 아니라 문단 수로 건다(3판 3차 실호출 31,880자, 진로 지도는 minItems를 정확히 그 수만큼 썼다).
  test('4판 본문은 장마다 정한 문단 수를 공급자 스키마로 걸고, 3판과 마지막 시도에는 스키마를 싣지 않는다', async () => {
    const a = v4a();
    const anchorOf = ch => (ch.month ? R.heukwolV3MonthAnchor(a, ch.month) : null);
    const planned = R.HEUKWOL_V4_CHAPTERS.map(ch => R.heukwolV4Paragraphs(ch, anchorOf(ch)).length);
    // 문단을 평균 200자로만 써도 상세에서 약속한 약 5만 자에 닿는다(경고·장면·작전·점검 칸은 장당 약 820자로 추정).
    expect(planned.reduce((n, x) => n + x, 0) * 200 + 27 * 820).toBeGreaterThanOrEqual(48000);
    for (const ch of R.HEUKWOL_V4_CHAPTERS) {
      const calls = [];
      await R.generateHeukwolChapterV3({}, a, ch, QUESTION, [], async (_e, prompt, options) => { calls.push({ prompt, options }); return { ok: false }; }, { deliveryPlanVersion: 4 }).catch(() => {});
      expect(calls).toHaveLength(1);
      const { prompt, options: { responseSchema: s } } = calls[0];
      const plan = R.heukwolV4Paragraphs(ch, anchorOf(ch));
      expect(fusionGeminiSchemaIssues(s)).toEqual([]);
      expect(s.propertyOrdering.slice(0, 6)).toEqual(['warning', 'interpretation', 'scene', 'strategy', 'checkpoints', 'evidenceIds']);
      expect(s.properties.interpretation.minItems).toBe(plan.length);
      expect(prompt).toContain(`문단 ${plan.length}개`);
      expect(prompt).toContain(plan.at(-1));
      const ids = R.heukwolV3ChapterEvidence(a, ch).items.map(i => i.id);
      expect(s.properties.evidenceIds).toMatchObject({ minItems: 2, items: { enum: ids } });
      expect(Object.keys(s.properties.practice?.properties || {})).toEqual(ch.practice ? [ch.practice] : []);
      const text = JSON.stringify(s);
      expect(text).not.toContain('maxItems');
      expect([...text.matchAll(/"minItems":(\d+)/g)].reduce((n, m) => n + Number(m[1]), 0)).toBeLessThanOrEqual(31);
    }
    expect(R.heukwolV4Paragraphs(v4Key('month-6'), anchorOf(v4Key('month-6')))).toHaveLength(5);
    expect(R.heukwolV4Paragraphs(v4Key('month-3'), anchorOf(v4Key('month-3')))).toHaveLength(4);
    const seen = [];
    const capture = async (_e, _p, options) => { seen.push(options); return { ok: false }; };
    await R.generateHeukwolChapterV3({}, a, v4Key('love'), QUESTION, [], capture, { deliveryPlanVersion: 4, finalAttempt: true }).catch(() => {});
    await R.generateHeukwolChapterV3({}, analysis(), byKey('love'), QUESTION, [], capture, {}).catch(() => {});
    expect(seen).toHaveLength(2);
    for (const options of seen) expect(options).not.toHaveProperty('responseSchema');
  });

  test('공급자가 스키마를 400으로 거절하면 같은 시도에서 개수 제약을 뺀 스키마로 한 번만 다시 부르고, 다른 실패는 다시 부르지 않는다', async () => {
    const a = v4a(), ch = v4Key('weakness'), g = goodFor(a, ch);
    const run = async reply => { const calls = []; const out = await R.generateHeukwolChapterV3({}, a, ch, QUESTION, [], async (_e, prompt, options) => { calls.push({ prompt, schema: options.responseSchema }); return reply(calls.length); }, { deliveryPlanVersion: 4 }).catch(e => e); return { calls, out }; };
    const ok = await run(n => (n === 1 ? { ok: false, status: 400, providerCode: 'GEMINI_INVALID_REQUEST' } : { ok: true, text: JSON.stringify(g) }));
    expect(ok.calls).toHaveLength(2);
    expect(ok.calls[1].prompt).toBe(ok.calls[0].prompt);
    expect(JSON.stringify(ok.calls[0].schema)).toMatch(/minItems.*enum/);
    expect(JSON.stringify(ok.calls[1].schema)).not.toMatch(/minItems|enum/);
    expect(ok.calls[1].schema.required).toEqual(ok.calls[0].schema.required);
    expect(ok.calls[1].schema.properties.practice.properties.improvements.items.required).toEqual(['label', 'help', 'why']);
    expect(ok.out.key).toBe('weakness');
    const twice = await run(() => ({ ok: false, status: 400 }));
    expect(twice.calls).toHaveLength(2);
    expect(twice.out.heukwolTransient).toBe(true);
    for (const status of [429, 503, null]) expect((await run(() => ({ ok: false, status }))).calls).toHaveLength(1);
  });

  // 3판 3차 실호출은 27장 중 25장이 첫 초안에서 거절됐다. 본문이 길어진 4판은 고칠 수 있는 어긋남을 다시 부르기 전에 고친다(원칙 17).
  test('첫 초안의 고칠 수 있는 어긋남은 고쳐서 받고, 고칠 수 없는 이슈가 남으면 그 이슈로 다시 쓰게 한다. 3판은 종전대로 거절한다', async () => {
    const a = v4a(), STOCK = '흐름을 타면 좋아요. 균형을 잡아요. 차근차근 가요. 한 걸음씩 가요.';
    const g = goodFor(a, v4Key('month-4')), g3 = goodFor(analysis(), byKey('month-4'));
    expect(await issueOf(gen(analysis(), byKey('month-4'), { ...g3, interpretation: `${g3.interpretation} ${STOCK}` }))).toBe('HEUKWOL_V3_STOCK_PHRASES');
    const r = await gen4(a, v4Key('month-4'), { ...g, interpretation: `${g.interpretation} ${STOCK}` });
    expect(r.corrections).toEqual(expect.arrayContaining(['stock-trim', 'strict-local-fix']));
    expect(r.content).not.toContain('한 걸음씩 가요');
    // 26장 '언제': 달의 무게를 범위로 말해도 그 달들을 말한 것으로 본다. 빠졌으면 할 일 칸에 붙여 받는다.
    const qa = v4Key('question-answer'), q = goodFor(a, qa), noWhen = { ...q, strategy: { ...q.strategy, doNow: '역할과 정산 날짜를 한 장에 적어.' } };
    const ranged = await gen4(a, qa, { ...noWhen, interpretation: `${q.interpretation} 확정할 일은 2~5월에 마치고, 6월부터 9월까지는 넓히지 않으면 도움이 돼요.` });
    expect(ranged.corrections || []).not.toContain('answer-when');
    expect((await gen4(a, qa, noWhen)).strategyPlan.doNow).toContain('6~9월에는 새로 벌이지 마');
    const l = goodFor(a, v4Key('love')), short = V.splitHeukwolSentences(l.interpretation).slice(0, 5).join(' ');
    expect(await issueOf(gen4(a, v4Key('love'), { ...l, interpretation: `${short} ${STOCK}` }))).toBe('HEUKWOL_CHAPTER_SHORT');
  });

  // 명반 장이 길어져 별 두 개를 잇는 문장이 잦다. 교정이 '재백궁의 염정'을 '명궁의 염정'으로 바꾸면 사실이 뒤집힌다.
  test('다른 궁의 별과 이어 말한 문장은 별·궁 어긋남으로 보지 않고, 자리를 틀리게 말한 문장은 그대로 잡는다', () => {
    const a = v4a(), bad = s => V.heukwolStarPalaceMismatches(s, a).map(b => [b.palace, b.to]);
    for (const s of ['명궁의 무곡이 재백궁의 염정과 만나면 돈 앞에서 더 단단해져요.', '천량이 관록궁의 자미를 돕는 모양이에요.']) expect(bad(s)).toEqual([]);
    expect(bad('무곡이 전택궁에서 돈을 쥐고 있어요.')).toEqual([['전택궁', '명궁']]);
    expect(bad('무곡이 재백궁의 탐랑과 만나요.')).toContainEqual(['재백궁', '명궁']);
  });

  test('4판은 같은 장소 장면을 한 번만 다시 쓰게 하고 둘째 시도부터 받는다. 스마트폰은 마트가 아니다', async () => {
    const a = v4a(), ch = v4Key('love'), g = goodFor(a, ch);
    const previous = [1, 2].map(i => ({ key: `seen-${i}`, title: `앞 장 ${i}`, content: '', scene: `스마트폰을 보던 당신이 은행 창구 ${i}번 앞에 서 있어요.`, strategyPlan: {} }));
    const draft = { ...g, scene: g.scene.replace(/오후 [^.]*?에서 당신이/, '오후 은행에서 당신이') };
    expect(await issueOf(gen4(a, ch, draft, {}, previous))).toBe('HEUKWOL_V3_SCENE_REPEAT');
    expect((await gen4(a, ch, draft, { relaxed: true }, previous)).scene).toContain('은행');
    expect(await issueOf(gen(analysis(), byKey('love'), { ...goodFor(analysis(), byKey('love')), scene: draft.scene }, { relaxed: true }, previous))).toBe('HEUKWOL_V3_SCENE_REPEAT');
    expect(V.heukwolScenePlaces('스마트폰 화면을 넘기다가 마트 계산대에 서요.')).toEqual(['마트']);
    expect(await gen4(a, ch, { ...g, scene: `${g.scene} 스마트폰이 울려요.` }, {}, previous)).toMatchObject({ key: 'love' });
  });

  // 2026-12-24 실호출: 완화 시도가 반복 검사를 건너뛰어 21↔22·23↔24·18↔25·26↔27장의 '지금 할 일'이 글자째 같았다.
  test('4판 완화·마지막 시도는 앞 장을 옮겨 쓴 지금 할 일을 이 장 점검 기준으로 바꾸고, 3판은 그대로 둔다', async () => {
    const a = v4a(), m9 = v4Key('month-9'), g = goodFor(a, m9);
    const prev = [{ key: 'month-8', title: '8월', content: '', strategyPlan: { doNow: LIVE2.doNow21 }, scene: '8월 10일 오후, 회의실에서 서류를 봐요.' }];
    const same = { ...g, strategy: { ...g.strategy, doNow: LIVE2.doNow22 } };
    for (const opts of [{ relaxed: true }, { relaxed: true, finalAttempt: true }]) {
      const r = await gen4(a, m9, same, opts, prev);
      expect(r.strategyPlan.doNow).toMatch(/^9월 첫 주에 .+(?:확인해|둬|봐|내|해)\.$/u);
      expect(V.heukwolJaccard(r.strategyPlan.doNow, LIVE2.doNow21, 3)).toBeLessThanOrEqual(V.HEUKWOL_V4_ACTION_COPY_CAP);
      expect(r.content).toContain(r.strategyPlan.doNow);
    }
    expect((await gen(analysis(), byKey('month-9'), { ...goodFor(analysis(), byKey('month-9')), strategy: same.strategy }, { relaxed: true, finalAttempt: true }, prev)).strategyPlan.doNow).toBe(LIVE2.doNow22);
    expect(['지출 내역을 적어 두기', '잔고가 맞는지 확인하기', '명세서를 펼쳐 보기', '구멍을 찾아내기', '마음 편히 쉬기'].map(V.heukwolCheckpointAction))
      .toEqual(['지출 내역을 적어 둬', '잔고가 맞는지 확인해', '명세서를 펼쳐 봐', '구멍을 찾아내', '']);
  });

  test('4판 프롬프트는 장마다 앞 장이 안 쓴 장소·날짜와 지금 할 일 시점을 정해 주고, 되풀이된 첫머리를 금지한다', () => {
    const a = v4a(), money = v4Key('money');
    const prev = ['love', 'relationships', 'work'].map((key, i) => ({ key, title: key, content: '',
      scene: `${i + 3}월 14일 밤, ${['은행', '마트', '거실'][i]}에서 당신이 서류를 봐요.`, strategyPlan: { doNow: `오늘 밤 책상 위에 연필로 ${['영수증', '명세서', '계약서'][i]}를 적어 둬.` } }));
    const p = R.heukwolV3Prompt(a, money, QUESTION, prev, '', { version: 4 });
    const place = p.match(/장소는 '([^']+)'/u)[1];
    expect(['시장', '편의점', '식탁']).toContain(place);
    expect(p).not.toMatch(/날짜를 밝힌다면 '14일'/u);
    expect(p).toContain('되풀이된 첫머리(쓰지 말 것): ["오늘 밤"]');
    expect(p).toMatch(/자주 나온 말[^\n]*"연필로"/u);
    expect(R.heukwolV3Prompt(a, v4Key('month-9'), QUESTION, prev, '', { version: 4 })).toMatch(/시점 말: '9월 [^']+'/u);
    expect(R.heukwolV3Prompt(analysis(), byKey('money'), QUESTION, prev)).not.toContain('장면 배정');
  });

  // 2026-12-24 실호출 2회차: 장면은 흩어졌지만 '지금 할 일'은 책상·탁자·서랍 14회, 거실 4회에 몰렸다.
  test('4판 프롬프트는 지금 할 일 장소를 장면과 다른 안 쓴 곳으로 정하고, 앞 장에서 두 번 넘게 나온 자리·물건을 금지한다', () => {
    const a = v4a(), money = v4Key('money');
    const prev = ['은행', '마트', '시장'].map((place, i) => ({ key: `month-${i + 3}`, title: '', content: '', scene: `${i + 3}월 ${i + 2}일 아침, 공원에서 걸어요.`,
      strategyPlan: { doNow: `${i + 3}월 초, ${place} 옆 책상에 앉아 수첩에 ${['영수증', '명세서', '계약서'][i]}를 적어 둔다.` } }));
    const p = R.heukwolV3Prompt(a, money, QUESTION, prev, '', { version: 4 });
    const scene = p.match(/장소는 '([^']+)'/u)[1], act = p.match(/지금 할 일'의 장소 배정\(고정\): '([^']+)'/u)[1];
    expect(['편의점', '식탁']).toContain(act);
    expect(act).not.toBe(scene);
    expect(p).not.toContain('들른 길에'); // 3회차 실호출: 지시문 문구를 12장이 그대로 옮겼다
    expect(p).toMatch(/여러 번 나온 장소·물건\(이 장에서는 쓰지 말 것\): \[[^\]]*"책상"[^\]]*"수첩"/u);
    expect(R.heukwolV3Prompt(analysis(), byKey('money'), QUESTION, prev)).not.toContain('장소 배정');
  });

  // 3회차 실호출: doNow 7장이 '잠시 멈춰 서서 …를 떠올리고', 장면 5장이 '멈춰 서요'.
  test('4판 프롬프트는 앞 장 지금 할 일에 쓴 상투 동작을 금지하고, 장면은 두 번 나온 동작부터 금지한다', () => {
    const a = v4a(), money = v4Key('money');
    const prev = [{ key: 'month-3', scene: '3월 2일 아침, 은행 앞에서 멈춰 서요.', strategyPlan: { doNow: '3월 초, 복도에 잠시 멈춰 서서 부탁 하나를 떠올리고 적어 두기.' } },
      { key: 'month-4', scene: '4월 3일 저녁, 마트 계산대 앞에서 손이 멈춰 서요.', strategyPlan: { doNow: '4월 초, 약국에서 영양제를 하나 고른다.' } }];
    const p = R.heukwolV3Prompt(a, money, QUESTION, prev, '', { version: 4 });
    expect(p).toContain(`앞 장 '지금 할 일'에 이미 쓴 동작(이 장에서는 쓰지 말 것): ["멈춰 서기","떠올리기"]`);
    expect(p).toContain(`앞 장 장면에 여러 번 나온 동작(이 장 장면에서는 쓰지 말 것): ["멈춰 서기"]`);
    expect(R.heukwolV3Prompt(a, money, QUESTION, [], '', { version: 4 })).not.toMatch(/이미 쓴 동작|여러 번 나온 동작/u);
    expect(R.heukwolV3Prompt(analysis(), byKey('money'), QUESTION, prev)).not.toContain('동작(');
  });

  // 3판 앵커의 구간 끝은 다음 구간의 첫날이라 "음력 4월(6월 1일~6월 5일)"이 근거 이름·화면 달력(~4일)과 하루 어긋났고, '유월(流月)'은 6월로 읽혔다.
  test('4판 월 장은 음력 구간과 숨 돌릴 때를 그날까지로 적어 근거 이름과 맞추고, 유월이라는 말을 쓰지 않는다', async () => {
    const a = v4a(), month3 = v4Key('month-3'), g = goodFor(a, month3);
    const ask = key => R.heukwolV3Prompt(a, v4Key(key), QUESTION, [], '', { version: 4 });
    expect(ask('month-6')).toContain('"lunarSplit":[{"label":"음력 4월","period":"6월 1일~4일"},{"label":"음력 5월","period":"6월 5일~30일"}],"breather":{"period":"6월 1일~4일"}');
    for (const ch of R.HEUKWOL_V4_CHAPTERS.filter(c => c.month)) expect(ask(ch.key)).not.toContain('유월');
    const fixed = await gen4(a, month3, { ...g, interpretation: g.interpretation.replace(/ 음력[^.]*따로 봐야 해요\./, '') });
    expect(fixed.content).toContain('음력 1월(3월 1일~7일)과 음력 2월(3월 8일~31일)은 별과 궁이 서로 달라서 따로 봐야 해요.');
    expect(R.heukwolV3Prompt(analysis(), byKey('month-6'), QUESTION)).toContain('{"label":"음력 4월","from":"6월 1일","to":"6월 5일"}');
  });

  test('문단 배열은 한 글로 묶되 문단 경계를 남기고, 문자열로 와도 받는다', async () => {
    const a = v4a(), ch = v4Key('love'), g = goodFor(a, ch);
    const s = V.splitHeukwolSentences(g.interpretation), size = Math.ceil(s.length / 5);
    const paragraphs = Array.from({ length: 5 }, (_, i) => s.slice(i * size, (i + 1) * size).join(' '));
    const asArray = await gen4(a, ch, { ...g, interpretation: paragraphs }), asText = await gen4(a, ch, g);
    expect(asArray.interpretation.split('\n\n')).toHaveLength(5);
    expect(asArray.interpretation.replace(/\n\n/g, ' ')).toBe(asText.interpretation);
    expect(asArray.content).toContain(asArray.interpretation);
    // 첫 두 문장이 모두 지워진 문단은 앞 문단에 붙고, 남은 문장은 빠지지 않는다.
    expect(R.restoreHeukwolV4Paragraphs('가나다라마바 하나예요. 남은 문장이에요. 끝 문단이에요.', ['가나다라마바 하나예요.', '지워진 첫 문장이에요. 지워진 둘째 문장이에요. 남은 문장이에요.', '끝 문단이에요.']))
      .toBe('가나다라마바 하나예요. 남은 문장이에요.\n\n끝 문단이에요.');
    expect(await issueOf(gen4(a, ch, { ...g, interpretation: [] }))).toBe('HEUKWOL_CHAPTER_INVALID');
  });

  // 공용 question-fit 블록(18개 서비스 공유)은 질문 장에 '한계 한 문장'을 쓰라고 붙는다. 4판 질문 장(1·26·27)에서는 그 절만 빠져야 한다.
  test('4판 질문 장 프롬프트는 공용 질문 블록의 한계 문장 지시를 빼고, 유형 체크리스트·데이터 블록과 3판 프롬프트는 그대로 둔다', () => {
    const a = v4a();
    const questionKeys = R.HEUKWOL_V4_CHAPTERS.filter(c => c.question).map(c => c.key);
    expect(questionKeys).toEqual(['verdict', 'question-answer', 'action-plan']);
    for (const q of [QUESTION, '올해 만나는 사람과 결혼까지 생각해도 될까요?', '모아 둔 돈으로 작은 가게를 계약해도 될까요?', '요즘 왜 이렇게 되는 일이 없을까요?', '강아지 이름을 무엇으로 지을까요?', '건강이 걱정되는데 무엇부터 할까요?']) {
      for (const key of questionKeys) {
        const p = R.heukwolV3Prompt(a, v4Key(key), q, [], '', { version: 4 });
        expect(p).not.toMatch(/한계/u);
        expect(p).toContain('[질문 유형 체크리스트]');
        expect(p).toContain('<QUESTION_FIT_DATA>');
        expect(p).toContain('판단을 바꿀 신호 순서로 연결한다');
      }
      // 공용 블록도 2.4-0(2026-12-16)에서 같은 문구로 정리했다. 3판은 공용 블록을 글자 그대로 쓴다.
      expect(R.heukwolV3Prompt(analysis(), byKey('verdict'), q)).toContain('판단을 바꿀 신호 순서로 연결한다');
    }
  });

  test('흑월 경고에 조건 표지를 요구하지 않고, 면책·유보 문장은 다시 쓰게 하지 않고 지운다(의료 안전 문장은 결과 전체에서 한 번)', async () => {
    const a = v4a(), ch = v4Key('health'), g = goodFor(a, ch);
    const flat = { ...g, warning: '너는 쉬는 법을 잊은 사람이야. 올해 질액궁이 그걸 짚어. 잠부터 지켜.' };
    expect(await issueOf(gen(a, byKey('health'), { ...goodFor(analysis(), byKey('health')), warning: flat.warning }))).toBe('HEUKWOL_V3_WARNING_SHAPE');
    const hedged = { ...flat, interpretation: `${g.interpretation} 사주는 참고용일 뿐이에요. 등급은 살펴볼 순서이지 사고가 날 확률이 아니에요. 이 해석은 의학적 진단을 대신하지 않아요.` };
    const r = await gen4(a, ch, hedged);
    expect(r.warning).toBe(flat.warning);
    expect(r.interpretation).not.toMatch(/참고용|확률이 아니|살펴볼 순서/);
    expect(r.interpretation).toContain('의학적 진단을 대신하지 않아요');
    expect(r.corrections).toContain('hedge-scrub');
    expect(r.content).toContain(r.interpretation);
    const again = await gen4(a, v4Key('work'), { ...goodFor(a, v4Key('work')), interpretation: `${goodFor(a, v4Key('work')).interpretation} 이 해석은 의학적 진단을 대신하지 않아요.` }, {}, [r]);
    expect(again.interpretation).not.toContain('의학적 진단');
  });

  test('약점과 처방 장은 약점→도움 행동 표를 싣고, 빠지면 엄격 시도에서 다시 쓰게 하며 마지막엔 엔진 조절법으로 채운다', async () => {
    const a = v4a(), ch = v4Key('weakness'), g = goodFor(a, ch);
    const r = await gen4(a, ch, { ...g, practice: { improvements: [{ label: '책임을 혼자 짐', help: '이렇게 하면 도움이 돼요: 맡은 일 셋 중 하나 넘기기', why: '관성이 발달해요' }, { label: '서두르는 결정', help: '큰 결정은 하루 묵히기', why: '화 기운이 강해요' }] } });
    expect(r.practice.actionPlan).toEqual([{ period: '책임을 혼자 짐', action: '맡은 일 셋 중 하나 넘기기', why: '관성이 발달해요' }, { period: '서두르는 결정', action: '큰 결정은 하루 묵히기', why: '화 기운이 강해요' }]);
    expect(r.content).toContain('책임을 혼자 짐 — 맡은 일 셋 중 하나 넘기기');
    const bare = { ...g }; delete bare.practice;
    expect(await issueOf(gen4(a, ch, bare))).toBe('HEUKWOL_V4_PRACTICE');
    const filled = await gen4(a, ch, bare, { finalAttempt: true });
    expect(filled.practice.actionPlan.map(row => row.period)).toEqual(['편관이 지나칠 때', '식신이 지나칠 때', '편재가 지나칠 때'].slice(0, filled.practice.actionPlan.length));
  });

  test('1년 작전표는 1~12월 한 줄씩이고, 시기 칸은 엔진 등급으로 고정하며 빠진 달은 그 달 장의 할 일로 채운다', async () => {
    const a = v4a(), ch = v4Key('action-plan'), g = goodFor(a, ch);
    const months = R.HEUKWOL_V4_CHAPTERS.filter(c => c.month).map(c => ({ key: c.key, strategyPlan: { doNow: `${c.month}월 장부를 닫아. 둘째 문장.` }, content: '' }));
    const rows = g.practice.actionPlan.filter(row => row.period !== '7월').map(row => (row.period === '6월' ? { ...row, period: '6월 · 연애 위험' } : row));
    const r = await gen4(a, ch, { ...g, practice: { actionPlan: rows } }, { relaxed: true }, months);
    expect(r.practice.actionPlan).toHaveLength(12);
    const june = (a.monthsV3.find(m => m.month === 6).mainAlerts[0]);
    expect(r.practice.actionPlan[5].period).toBe(`6월 · ${june.domainTitle} ${june.grade}`);
    expect(r.practice.actionPlan[6].action).toBe('7월 장부를 닫아.');
    expect(await issueOf(gen4(a, ch, { ...g, practice: { actionPlan: rows.slice(0, 5) } }, {}, months))).toBe('HEUKWOL_V4_PRACTICE');
  });
});

// 2026-12-24: 월 장은 핵심 경보의 계산된 까닭을 짚는다. 빠지면 다시 쓰게 하지 않고 그 사실 한 문장을 붙이며, 예전 분석은 그대로 둔다.
describe('월 경보의 까닭', () => {
  const alertMonth = a => Array.from({ length: 12 }, (_, i) => i + 1).find(n => R.heukwolV3MonthAnchor(a, n).causes?.length);
  test('앵커는 까닭을 싣고 4판 월 장은 언제→왜→조심→행동 다섯 문단을 받는다. 단서는 프롬프트에 가지 않는다', () => {
    const a = analysis(), n = alertMonth(a), ch = byKey(`month-${n}`), anchor = R.heukwolV3MonthAnchor(a, n);
    expect(anchor.causes[0]).toEqual({ text: expect.any(String), cueGroups: expect.any(Array) });
    const plan = R.heukwolV4Paragraphs(ch, anchor);
    expect(plan).toHaveLength(5);
    expect(plan[1]).toContain('핵심 경보의 까닭');
    expect(R.heukwolV4Paragraphs(ch, { ...anchor, causes: undefined })[1]).toBe('월운 간지가 당신의 기질을 건드리는 지점');
    const p = R.heukwolV3Prompt(a, ch, QUESTION, [], '', {});
    expect(p).toContain(anchor.causes[0].text);
    expect(p).toContain('까닭에 없는 관계는 지어내지 마세요');
    expect(p).not.toContain('cueGroups');
  });
  test('까닭을 빠뜨린 초안에는 첫 까닭 한 문장을 붙이고, 그달 근거 id 가 없으면 더한다. 예전 분석은 건드리지 않는다', async () => {
    const a = analysis(), n = alertMonth(a), ch = byKey(`month-${n}`), anchor = R.heukwolV3MonthAnchor(a, n);
    const g = goodFor(a, ch);
    const { items } = R.heukwolV3ChapterEvidence(a, ch);
    const yearIds = items.filter(i => !i.id.startsWith(`month-${n}-`)).slice(0, 2).map(i => i.id);
    const out = await gen(a, ch, { ...g, evidenceIds: yearIds }, { relaxed: true });
    expect(out.corrections).toEqual(expect.arrayContaining(['month-why', 'month-evidence']));
    expect(out.content).toContain(`${n}월 ${anchor.domainTitle} 경보는 ${anchor.causes[0].text}에서 비롯돼요.`);
    expect(out.evidenceIds.some(id => id.startsWith(`month-${n}-`))).toBe(true);
    const said = await gen(a, ch, { ...g, interpretation: `${g.interpretation} 이번 흐름은 ${anchor.causes[0].text}이 흔들어요.` });
    expect(said.corrections).not.toContain('month-why');
    const old = structuredClone(a);
    for (const m of old.monthsV3) { delete m.why; for (const x of m.mainAlerts || []) delete x.causes; }
    const kept = await gen(old, ch, goodFor(old, ch));
    expect(kept.corrections).not.toEqual(expect.arrayContaining(['month-why']));
    expect(kept.corrections).not.toContain('month-evidence');
  });
});
