// 연이 한 질문 상담 개발용 대역: 주문·카드 뽑기·표시·이어 묻기는 실제 서버 코드를 묶어 쓰고, DB·큐·생성 모델만 메모리로 바꾼다.
// 결제와 LLM은 부르지 않는다. 결제 증빙은 `POST /api/mock/yeoni-question/pay`로만 생긴다.
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { ENGINE_ROLLOUT_FLAGS } from '../../worker/lib/engine-rollout.js';
import { CHAT_ONE_QUESTION_PATH, chatOneQuestionResultPath } from '../../lib/fortune/chat-products.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const BASE = '/api/fortune-chat/consultations';
const ENV = { ...ENGINE_ROLLOUT_FLAGS, GEMINIF_API_KEY: 'mock-never-sent', LLM_DRY_RUN: 'false' };

const REPLACEMENTS = {
  'worker/lib/models.js': `
    export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};
    export const ProfileCard={findOne:query=>({lean:async()=>globalThis.__mockYeoniQuestion.profile(query)})};`,
  'worker/lib/db.js': `export const connectDb=async()=>{};export const withMongoRetry=async(env,run)=>run();`,
  'worker/yeongnyangi/repository.js': `
    const rows=()=>globalThis.__mockYeoniQuestion.rows;
    export const commitTarotDraw=async(e,u,id,{context,draw,traitReading})=>{const row=rows().get(id);if(row.snapshot.tarotDraw)return row;
      row.state='CREATED';row.snapshot.analysis.contexts.tarot=context;row.snapshot.tarotDraw=draw;if(traitReading)row.snapshot.analysis.traitReading=traitReading;return row;};
    export const reserveQuestionSkyFollowup=async()=>{throw new Error('MOCK_UNSUPPORTED')};
    export const allowedChapterAttempts=()=>3;export const holdAutoResumes=()=>false;export const userCanRetry=row=>Boolean(row.mockRetry);export const ownerId=value=>value;
    export const createRequest=async(e,u,id,value,options={})=>{if(!rows().has(id))rows().set(id,{...value,_id:id,userId:u,state:options.initialState||'CREATED',chapters:[],chapterAttempts:{},createdAt:new Date().toISOString()});return rows().get(id);};
    export const readRequest=async(e,u,id)=>{const row=rows().get(id);if(!row||row.userId!==u)throw Object.assign(new Error('FORTUNE_NOT_FOUND'),{code:'FORTUNE_NOT_FOUND',status:404});return row;};
    export const attachPayment=async()=>{throw new Error('MOCK_UNSUPPORTED')};
    export const claimChapter=0,saveChapterDraft=0,saveAskAnalysis=0,finishChapter=0,failChapter=0;`,
  'worker/yeongnyangi/queue.js': `export const enqueueConsultation=async()=>{};`,
  'worker/yeongnyangi/providers/code-destiny': `export class CodeDestinyProvider{async generate(){throw new Error('MOCK_PROVIDER_DISABLED')}}`,
};

let server;
function loadServer() {
  return server ??= (async () => {
    const Module = createRequire(import.meta.url)('node:module');
    const bundle = await build({
      stdin: { resolveDir: ROOT, loader: 'ts', contents: `
        export {prepareFortune,drawTarotSpread,presentFortune} from './worker/yeongnyangi/service';
        export {ONE_QUESTION_PLANS} from './worker/yeongnyangi/fortune/ask/one-question';
        export {reserveConversation,finishConversation,continueConversation} from './worker/yeongnyangi/fortune/ask/conversation';
        export {yeoniQuestionProducts} from './worker/yeongnyangi/payments/catalog';
        export {chatPaymentRequestId} from './worker/yeongnyangi/access-methods.js';` },
      bundle: true, platform: 'node', format: 'cjs', write: false, loader: { '.wasm': 'binary' },
      plugins: [{ name: 'mock-boundaries', setup(b) {
        b.onLoad({ filter: /worker[\\/](?:lib|yeongnyangi)[\\/]/ }, args => {
          const file = args.path.replaceAll('\\', '/');
          const key = Object.keys(REPLACEMENTS).find(name => file.endsWith(name) || file.endsWith(`${name}.ts`) || file.endsWith(name.replace(/\.js$/, '.ts')));
          return key ? { contents: REPLACEMENTS[key], loader: 'ts' } : undefined;
        });
      } }],
    });
    const file = path.join(ROOT, 'mock-yeoni-question.cjs'), loaded = new Module(file);
    loaded.paths = Module._nodeModulePaths(ROOT);
    loaded._compile(bundle.outputFiles[0].text, file);
    return loaded.exports;
  })();
}

const SAMPLE = '개발용 예시 글입니다. 실제 풀이가 아니라 화면을 확인하기 위한 문장이에요.';
const PARAGRAPHS = [
  '당신은 결정을 내리기 전에 상대의 표정과 지난 대화를 여러 번 되짚는 분이에요. 그래서 마음이 이미 기울었는데도 확인할 근거를 하나 더 찾느라 시간이 길어지곤 해요. 이 신중함은 단점이 아니라, 관계를 가볍게 다루지 않는 태도에서 나온 힘이에요.',
  '지금은 새로 벌이는 일보다 이미 이어진 관계를 다듬을 때 힘이 실려요. 먼저 안부를 건네는 정도의 가벼운 움직임은 부담이 되지 않고, 답을 재촉하지 않을수록 대화가 편안하게 이어져요.',
  '다만 상대의 답이 늦어지면 그 침묵을 거절로 읽기 쉬워요. 하루가 지나기 전에 두 번째 메시지를 보내고 싶어질 수 있는데, 그때 한 박자 쉬는 것이 이번 흐름에서 가장 큰 차이를 만들어요.',
  '두 사람의 속도가 다르다는 사실을 인정하면 마음이 한결 가벼워져요. 당신이 먼저 문을 열어 두고, 들어오는 시간은 상대에게 맡겨 두세요.',
];
function sampleChapter(spec, index) {
  const answer = spec.layoutRole === 'answer';
  return {
    title: spec.title, summary: '먼저 가볍게 안부를 건네도 좋은 때예요.',
    analysis: [...PARAGRAPHS.slice(index % 2), ...(answer ? PARAGRAPHS.slice(0, 1) : [])],
    example: '퇴근길에 “요즘 어떻게 지내?”처럼 한 줄로 끝나는 안부를 떠올려 보세요.', advice: SAMPLE,
    persona: '연이가 곁에서 함께 살펴볼게요.', highlights: ['가벼운 안부가 먼저예요', '답을 재촉하지 않기'], sources: [],
    ...(index === 0 ? { questionAnswers: [{ questionId: 'Q1',
      answer: '네, 먼저 연락해도 괜찮아요. 다만 마음을 확인하려는 말보다 짧은 안부로 시작하세요.',
      reason: '당신은 먼저 다가갈 때 관계가 풀리는 힘을 타고났고, 지금은 이미 이어진 인연을 다듬는 흐름이에요.',
      timing: '이번 달 안이 부담이 적어요. 답이 늦더라도 이틀은 기다려 주세요.',
      action: '오늘 저녁, 안부 한 줄만 적어 보내고 대화 창을 닫아 두세요.' }] } : {}),
  };
}

const fail = (code, status) => { throw Object.assign(new Error(code), { code, status }); };

export function createYeoniQuestionMock(profiles) {
  const rows = new Map(), paid = new Set();
  globalThis.__mockYeoniQuestion = { rows, profile(query) {
    const saved = profiles.get(query.profileId);
    if (!saved) return null;
    return { updatedAt: null, birth: { calType: 'solar', ...saved.birth }, gender: saved.gender,
      location: { label: '서울', lat: 37.5665, lng: 126.978, tz: 'Asia/Seoul', ...saved.location } };
  } };

  // 보관함 목록·상세의 모양만 흉내 낸다. 링크 규칙은 서버(record-library.js)와 같은 함수를 쓴다.
  const RECORD_STATUS = { COMPLETED: 'completed', GENERATING: 'generating', FORTUNE_FAILED: 'failed', REFUNDED: 'revoked' };
  const recordOf = row => {
    const href = chatOneQuestionResultPath(row._id), question = row.snapshot.analysis?.consultation?.question || '';
    return { id: row._id, source: 'chat-consultation', key: `chat-consultation:${row._id}`, serviceId: row.featureKey, serviceName: '연이 한 질문 상담',
      reviewProductId: 'fortune-chat', title: '연이 한 질문 상담', question, createdAt: row.createdAt, status: RECORD_STATUS[row.state] || 'generating',
      group: 'consultation', character: row.persona, href, startHref: CHAT_ONE_QUESTION_PATH, recoveryHref: href, nativeHref: '' };
  };
  const archive = (pathname, owner, query, send) => {
    const kept = [...rows.values()].filter(row => owner && row.userId === owner && row.perUseSource).reverse();
    if (pathname === '/api/records') {
      if (!kept.length) return false;
      const listed = ['', 'chat-consultation'].includes(query?.get('source') || '') ? kept.map(recordOf) : [];
      send(200, { ok: true, items: listed, failures: [], nextCursor: null });
      return true;
    }
    const row = kept.find(item => item._id === query?.get('id'));
    if (!row) return false;
    send(200, { ok: true, record: { ...recordOf(row), nativeHref: chatOneQuestionResultPath(row._id) }, content: {} });
    return true;
  };

  return async function yeoniQuestionMock(route, body, owner, send, query) {
    const [method, pathname] = route.split(' ');
    if (route === 'GET /api/records' || route === 'GET /api/records/detail') return archive(pathname, owner, query, send);
    if (!pathname.startsWith(BASE) && !pathname.startsWith('/api/mock/yeoni-question/')) return false;
    try {
      const m = await loadServer();
      const present = row => ({ ...m.presentFortune(row), persona: row.persona, paidFeatureKey: row.featureKey,
        paymentRequestId: m.chatPaymentRequestId(String(row._id)), perUseSource: row.perUseSource || '' });
      const reply = (row, status = 200) => { send(status, { ok: true, consultation: present(row) }); return true; };
      // 읽을 때마다 한 장씩 채워 실제 진행을 흉내 낸다.
      const advance = row => {
        if (row.state !== 'GENERATING' || row.errorCode) return row;
        const spec = row.snapshot.manifest[row.chapters.length];
        if (spec) row.chapters.push(sampleChapter(spec, row.chapters.length));
        if (row.chapters.length >= row.snapshot.manifest.length) Object.assign(row, { state: 'COMPLETED', completedAt: new Date().toISOString() });
        return row;
      };
      const mine = id => { const row = rows.get(id); return row && row.userId === owner ? row : fail('FORTUNE_NOT_FOUND', 404); };

      if (route === `GET ${BASE}/status`) { send(200, { ok: true, enabled: true }); return true; }
      if (route === `GET ${BASE}/catalog`) {
        send(200, { ok: true, enabled: true, version: 'mock', products: [], oneQuestion: m.yeoniQuestionProducts().map(product => {
          const plan = m.ONE_QUESTION_PLANS[product.questionPlan];
          return { id: product.id, domain: product.domain, plan: product.questionPlan, name: plan.name, featureKey: product.cdFeatureKey,
            priceKRW: product.priceKRW, chapters: product.chapterCount, followups: plan.followups };
        }) });
        return true;
      }
      if (!owner) fail('LOGIN_REQUIRED', 401);
      if (route === 'POST /api/mock/yeoni-question/pay') { mine(body.id); paid.add(body.id); send(200, { ok: true }); return true; }
      if (route === 'POST /api/mock/yeoni-question/state') {
        const row = mine(body.id);
        Object.assign(row, { mockRetry: false, errorCode: undefined, generationCheckpoint: { ...row.generationCheckpoint, deliveryRefund: undefined } }, {
          late: { state: 'FORTUNE_FAILED', errorCode: 'PROVIDER_UNAVAILABLE' },
          paused: { state: 'FORTUNE_FAILED', errorCode: 'AUTOMATIC_RECOVERY_STOPPED', mockRetry: true },
          held: { state: 'FORTUNE_FAILED', errorCode: 'GENERATION_REVIEW_REQUIRED' },
          refunding: { state: 'FORTUNE_FAILED', errorCode: 'AUTOMATIC_RECOVERY_STOPPED', generationCheckpoint: { deliveryRefund: { status: 'pending' } } },
          refunded: { state: 'REFUNDED' },
          stopped: { state: 'FORTUNE_FAILED', errorCode: 'PAYMENT_NOT_ACTIVE' },
        }[body.kind] || fail('MOCK_STATE_UNKNOWN', 400));
        return reply(row);
      }
      if (route === `GET ${BASE}`) {
        send(200, { ok: true, enabled: true, consultations: [...rows.values()].filter(row => row.userId === owner).reverse().map(row => {
          const view = present(row);
          return { id: view.id, persona: row.persona, state: view.state, paid: view.paid, perUseSource: view.perUseSource, domain: view.product.domain,
            completedChapters: view.chapters.length, totalChapters: view.manifest.length, question: view.consultation.question, createdAt: row.createdAt, completedAt: row.completedAt };
        }) });
        return true;
      }
      if (route === `POST ${BASE}`) return reply(await m.prepareFortune(ENV, owner, body, { persona: body.persona }), 201);

      const [id, ...rest] = pathname.slice(BASE.length + 1).split('/');
      const row = mine(id), action = rest.join('/');
      if (method === 'GET' && !action) return reply(advance(row));
      if (method !== 'POST') fail('METHOD_NOT_ALLOWED', 405);
      if (action === 'activate') {
        if (row.perUseSource) return reply(row);
        if (!paid.has(id)) fail('PAYMENT_REQUIRED', 402);
        return reply(Object.assign(row, { accessMethod: 'PER_USE', perUseSource: 'payment', perUseEvidenceId: `mock-${id.slice(0, 8)}`, state: 'GENERATING' }));
      }
      if (action === 'generate') return reply(Object.assign(row, { state: 'GENERATING', errorCode: undefined, mockRetry: false }));
      if (action === 'draw') return reply(await m.drawTarotSpread(ENV, owner, id, body));
      if (action === 'conversation' || action === 'conversation/continue') {
        const saved = row.generationCheckpoint?.conversation, token = randomUUID();
        const keep = conversation => { row.generationCheckpoint = { ...row.generationCheckpoint, conversation }; return reply(row); };
        if (action !== 'conversation') return keep(m.continueConversation(saved, body.id, randomUUID(), Date.now()));
        const limit = row.snapshot.questionContract.followups;
        const waiting = m.reserveConversation(saved, limit, body.id, body.question, Date.now(), token);
        return keep(waiting.pending?.token !== token ? waiting : m.finishConversation(waiting, token,
          { kind: 'answer', text: `이틀이 지나도 답이 없다면 한 번만 더 가볍게 물어보세요. 두 번째 말은 첫 말보다 짧을수록 좋아요.\n\n${SAMPLE}`, sources: [] }, limit));
      }
      return fail('MOCK_ROUTE_NOT_IMPLEMENTED', 501);
    } catch (error) {
      if (!error.code) console.error('[mock:yeoni-question]', error);
      send(error.status || 500, { ok: false, code: error.code || 'MOCK_FAILURE', message: '개발용 상담 대역에서 요청을 확인하지 못했어요.' });
      return true;
    }
  };
}
