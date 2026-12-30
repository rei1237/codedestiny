// FLOW_V2 STEP 3: 새 상품 화면(/consultations/<catalogId>/) → 기존 상품 페이지 인계.
// 순수 함수만 둔다. 결제창을 열거나 결제·차감 API 를 부르지 않는다. 결제는 기존 페이지가 지금처럼 한다.
// 🔴 개인정보(이름·생년월일·질문)는 href 에 싣지 않는다. 기존 페이지가 이미 읽는 sessionStorage 채널에만 쓴다.
//
// 채널(정본 리더):
//   SEO_LANDING_ENTRY_KEY      app/_lib/profile-card-storage.ts consumeSeoLandingProfile — path 일치·10분·accountId 일치
//                              (useAiProfileSeed·CodexBirthGate·HeukwolClient 가 마운트 때 소비). 작성 형식은 SeoLandingBirthForm.tsx 와 같다.
//   COMPAT_PREMIUM_PREFILL_KEY app/saju/compatibility/premium/_lib/premium-delivery.ts readPremiumPrefill — v:1·savedAt 30분
//   TEA_QUESTION_DRAFT_KEY     src/features/fortune-tea-house/FortuneTeaHousePage.tsx — owner·at 24시간·cupId·input.question 필수
//   YEONGNYANGI_DRAFT_KEY      lib/fortune/question-entry.ts saveQuestionEntry 와 같은 형식, Consultation.tsx 가 path(pathname+search) 일치·1시간에 복원
// 채널이 없는 입력은 gaps 에 적고 이동만 한다(사용자가 그 페이지에서 다시 입력).

export const SEO_LANDING_ENTRY_KEY = 'cd:seo-landing-entry:v1';
export const COMPAT_PREMIUM_PREFILL_KEY = 'cd:sajuCompatPremium:prefill:v1';
export const TEA_QUESTION_DRAFT_KEY = 'cd_tea_question_draft';
export const YEONGNYANGI_DRAFT_KEY = 'yeongnyangi:consultation-login-draft';
// 찻집은 질문 복원에 찻잔(주제)이 필요하다(2026-12-19 사용자 결정: 새 상품 화면에서 주제를 고른다).
// 정본은 src/features/fortune-tea-house/data/teaCups.ts teaHouseCups 다. 화면은 그 모듈에서 이름·주제를 읽고,
// 이 순수 모듈은 노드 테스트에서도 돌아야 하므로 id→topic 만 미러한다(테스트가 정본과 1:1 일치를 단언한다).
export const TEA_CUP_TOPICS = Object.freeze({
  'lotus-moon': '연애 · 재회',
  'honey-peach': '썸 · 인연',
  'star-black-tea': '진로 · 사업',
  'gold-cinnamon': '금전운',
  'white-lotus-healing': '마음 회복',
  'black-moon-brown-rice': '이별 · 위기',
});

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const QUESTION_LIMIT = 1000;

/** 기존 상품 키 → 진입 경로와 이 경로가 받아 주는 채널. */
const ROUTES = Object.freeze({
  'new-year-ai-consultation': { path: '/new-year-ai-consultation/', self: 'landing' },
  'love-secret-ai-consultation': { path: '/love-secret-ai/', self: 'landing' },
  'master-love-codex': { path: '/master-love-codex/', self: 'landing' },
  'life-book-ai-consultation': { path: '/life-book-ai/', self: 'landing' },
  'heukwol-warning-consultation': { path: '/heukwol/', self: 'landing' },
  'fusion-fortune-consultation': { path: '/fusion-fortune/', self: 'landing' },
  'neo-operation-room-consultation': { path: '/neo-operation-room/', self: null },
  'premium-naming-prompt': { path: '/naming-ai/', self: 'landing' },
  'saju-compat-light': { path: '/saju/compatibility/', self: null },
  'saju-compat-premium': { path: '/saju/compatibility/premium/', self: 'compat', partner: 'compat' },
  'fortune-tea-house-tarot-consultation': { path: '/fortune-tea-house/', self: 'tea', question: 'tea', spread: 'three' },
  'fortune-tea-house-tarot-five-consultation': { path: '/fortune-tea-house/', self: 'tea', question: 'tea', spread: 'five' },
});

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** 찻집 찻잔 id 를 확인한다. 모르는 값은 빈 문자열(찻집이 복원하지 못하므로 쓰지 않는다). */
export function teaCupId(value) {
  return typeof value === 'string' && Object.hasOwn(TEA_CUP_TOPICS, value) ? value : '';
}

/** 이 상품·깊이가 찻집으로 이어져 찻잔(주제) 고르기가 필요한지. */
export function needsTeaCup(item, depth = 'base') {
  if (!item?.legacy) return false;
  const legacy = depth === 'deep' && item.deep ? (item.deep.legacy || item.legacy) : item.legacy;
  return ROUTES[legacy.productId]?.self === 'tea';
}

/** 입력 초안의 한 사람을 정리한다. 날짜가 없으면 null. */
export function normalizePerson(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const birthDate = typeof raw.birthDate === 'string' && DATE.test(raw.birthDate) ? raw.birthDate : '';
  if (!birthDate) return null;
  const birthTime = !raw.timeUnknown && typeof raw.birthTime === 'string' && TIME.test(raw.birthTime) ? raw.birthTime : '';
  const calendarType = ['solar', 'lunar', 'lunar_leap'].includes(raw.calendarType) ? raw.calendarType : 'solar';
  return {
    name: text(raw.name, 20),
    birthDate,
    birthTime,
    timeUnknown: !birthTime,
    calendarType,
    gender: raw.gender === 'male' || raw.gender === 'female' ? raw.gender : '',
    profileId: text(raw.profileId, 120),
  };
}

/** SeoLandingBirthForm 이 applyDestinyProfileBirthEdit 로 만드는 카드와 같은 모양. */
export function buildProfileCard(person) {
  const p = normalizePerson(person);
  if (!p) return null;
  const [, y, m, d] = DATE.exec(p.birthDate);
  const year = Number(y), month = Number(m), day = Number(d);
  const [hour, minute] = p.birthTime ? p.birthTime.split(':').map(Number) : [null, null];
  const card = {
    birth: { year, month, day, calType: p.calendarType, timeUnknown: p.timeUnknown, hour, minute },
    birthDate: p.birthDate, birthIso: p.birthDate, birthDateDigits: p.birthDate.replace(/\D/g, ''),
    birthYear: year, birthMonth: month, birthDay: day,
    calType: p.calendarType, calendarType: p.calendarType, isLeapMonth: p.calendarType === 'lunar_leap',
    birthTime: p.birthTime, timeUnknown: p.timeUnknown, birthTimeUnknown: p.timeUnknown, noBirthTime: p.timeUnknown,
    birthHour: hour, birthMinute: minute,
  };
  if (p.name) card.name = p.name;
  if (p.gender) card.gender = p.gender;
  if (p.profileId) { card.id = p.profileId; card.profileId = p.profileId; }
  return card;
}

function compatPerson(person) {
  const p = normalizePerson(person);
  if (!p) return null;
  const lunar = p.calendarType !== 'solar';
  return {
    name: p.name, gender: p.gender, birthDate: p.birthDate, birthTime: p.birthTime,
    birthTimeUnknown: p.timeUnknown, calendarType: lunar ? 'lunar' : 'solar', isLeapMonth: p.calendarType === 'lunar_leap',
  };
}

function yeongnyangiRoute(legacy) {
  const match = /^yeongnyangi-([a-z]+)-([a-z]+)$/.exec(legacy.productId || '');
  if (!match) return null;
  const flow = legacy.mode === 'question' ? 'question' : 'legacy';
  const search = new URLSearchParams({ flow, domain: match[1], fish: legacy.tier || match[2] });
  return { path: '/yeongnyangi/fortune/', href: `/yeongnyangi/fortune/?${search}`, question: legacy.mode === 'question' };
}

/**
 * @param {object} item 카탈로그 항목
 * @param {'base'|'deep'} depth
 * @param {{ me?: object, partner?: object, question?: string, cupId?: string }} draft
 * @param {{ accountId?: string, now?: number }} context
 * @returns {{ productId: string, href: string, writes: Array<{storage:'session', key:string, value:object}>,
 *   gaps: Array<{ channel: 'self'|'partner'|'question', reason: string }> }}
 */
export function buildCheckoutPlan(item, depth = 'base', draft = {}, { accountId = '', now = Date.now() } = {}) {
  if (!item) throw new Error('FLOW_V2 checkout needs a catalog item');
  const legacy = depth === 'deep' && item.deep ? (item.deep.legacy || item.legacy) : item.legacy;
  const productId = legacy.productId;
  const needsPartner = item.inputs === 'me+partner';
  const needsQuestion = item.inputs === 'me+question';
  const me = normalizePerson(draft?.me);
  const question = text(draft?.question, QUESTION_LIMIT);
  const writes = [];
  const gaps = [];
  const gap = (channel, reason) => gaps.push({ channel, reason });

  const yn = yeongnyangiRoute(legacy);
  if (yn) {
    // 영냥이는 저장된 프로필(profileId)로만 본인을 고른다. 직접 입력한 생년월일을 넘길 채널은 없다.
    const value = { accountId, path: yn.href, savedAt: now };
    if (me?.profileId) value.profileId = me.profileId;
    else gap('self', 'yeongnyangi selects saved profiles only (profileId); typed birth is re-entered');
    if (yn.question) {
      if (question) { value.question = question; value.chatStep = 'question'; }
    }
    if (value.profileId || value.question) writes.push({ storage: 'session', key: YEONGNYANGI_DRAFT_KEY, value });
    if (needsPartner) gap('partner', 'no partner channel');
    return { productId, href: yn.href, writes, gaps };
  }

  const route = ROUTES[productId];
  if (!route) throw new Error(`FLOW_V2 checkout has no route for ${productId}`);
  // A season-specific listing keeps its advertised year when KST crosses January 1.
  // The profile handoff below continues to match the pathname only.
  const href = item.id === 'new-year-2027' && productId === 'new-year-ai-consultation'
    ? route.path + '?year=2027'
    : item.id === 'compatibility' && productId === 'saju-compat-light'
      ? route.path + '#pair-birth' : route.path;

  if (route.self === 'landing') {
    const profile = buildProfileCard(draft?.me);
    if (profile) {
      writes.push({ storage: 'session', key: SEO_LANDING_ENTRY_KEY,
        value: { action: null, path: route.path, accountId, profile, createdAt: now } });
    }
  } else if (route.self === 'compat') {
    const self = compatPerson(draft?.me);
    const partner = compatPerson(draft?.partner);
    if (self || partner) {
      writes.push({ storage: 'session', key: COMPAT_PREMIUM_PREFILL_KEY,
        value: { v: 1, savedAt: now, self: self || {}, partner: partner || {} } });
    }
  } else if (route.self === 'tea') {
    // 찻집 복원은 찻잔과 질문이 있어야만 일어난다(getTeaHouseCupById(cupId)·input.question 필수).
    // 이름·생년월일은 같은 입력에 함께 싣는다.
    const cupId = teaCupId(draft?.cupId);
    if (question && cupId) {
      const input = { consultationMode: 'tarot', concernTopic: TEA_CUP_TOPICS[cupId], question, tarotSpread: route.spread };
      if (me) {
        if (me.name) input.nickname = me.name;
        input.birthDate = me.birthDate;
        input.birthTime = me.birthTime;
        input.birthTimeUnknown = me.timeUnknown;
        input.calendarType = me.calendarType === 'solar' ? 'solar' : 'lunar';
        input.isLeapMonth = me.calendarType === 'lunar_leap';
        if (me.gender) input.gender = me.gender;
      }
      writes.push({ storage: 'session', key: TEA_QUESTION_DRAFT_KEY,
        value: { owner: 'guest', at: now, cupId, input } });
    } else {
      gap('self', 'tea house restores a draft only with a cup and a question');
    }
  } else {
    gap('self', 'target page reads no handoff channel');
  }

  if (needsPartner && route.partner !== 'compat') gap('partner', 'no partner channel');
  if (needsQuestion && route.question !== 'tea') gap('question', 'no question channel');
  return { productId, href, writes, gaps };
}
