// 연애 비책 4판(사주 + 자미두수)의 명반 근거.
//
// 계산은 기존 엔진을 그대로 쓴다 — 명반은 calculateZiweiConsumerChart, 두 명반의 겹침과 사주·자미 교차는
// buildMasterLoveCodexCompatibility(인연의 서와 같은 판정). 여기서는 상담에 쓰는 궁(명궁·부부궁·복덕궁)과
// 두 사람 사이의 자리만 골라 작게 담는다. 담은 값은 sajuResult.ziwei 로 근거 고정(pin)에 함께 들어간다.
//
// 🔴 태어난 시간을 모르면 명반을 세우지 않는다. 엔진은 정오 기준으로 명반을 만들어 주지만 시간이 바뀌면
//    명궁 자체가 달라지므로, 그 명반으로 별을 부르면 지어낸 말이 된다. 그 사람 몫은 사주로만 간다.
// 🔴 계산이 실패해도 상담 생성은 멈추지 않는다. 이유를 로그로 남기고 사주만 쓰는 모드로 내려간다.
import { calculateZiweiConsumerChart } from './ziwei-consumer-chart.js';
import { buildMasterLoveCodexCompatibility } from './master-love-codex-compat.js';

export const LOVE_SECRET_ZIWEI_VERSION = 'love-secret-ziwei-v1';

const clean = (value, max = 40) => String(value ?? '').trim().slice(0, max);
const list = (value, max = 6) => (Array.isArray(value) ? value.map((item) => clean(item)).filter(Boolean).slice(0, max) : []);
const BAND_WORD = Object.freeze({ high: '강함', mid: '보통', low: '약함' });

function palaceOf(chart, name) {
  const palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  const palace = palaces.find((item) => item?.name === name);
  if (!palace) return null;
  const mainStars = list(palace.mainStars);
  const out = {
    name,
    branch: clean(palace.earthlyBranch, 4),
    mainStars: mainStars.map((star) => (palace.brightness?.[star] ? `${star}(${clean(palace.brightness[star], 4)})` : star)),
    assistantStars: list(palace.assistantStars),
    maleficStars: list(palace.maleficStars),
    transformations: list(palace.transformations),
  };
  // 주성이 없는 궁은 맞은편 궁의 주성을 빌려 읽는다(차성안궁).
  if (!mainStars.length && Number.isInteger(palace.branchIndex)) {
    const opposite = palaces.find((item) => item?.branchIndex === (palace.branchIndex + 6) % 12);
    const borrowed = list(opposite?.mainStars);
    if (borrowed.length) out.borrowed = { from: clean(opposite.name, 8), mainStars: borrowed };
  }
  return out;
}

function personFacts(chart) {
  const ming = palaceOf(chart, '명궁');
  const spouse = palaceOf(chart, '부부궁');
  if (!ming || !spouse) throw new Error('ZIWEI_PALACE_MISSING');
  return {
    bureau: clean(chart?.bureau?.name, 12),
    bodyPalace: clean(chart?.bodyPalace, 8),
    ming,
    spouse,
    fortune: palaceOf(chart, '복덕궁'),
    fourTransformations: {
      화록: clean(chart?.fourTransformations?.huaLu, 8), 화권: clean(chart?.fourTransformations?.huaQuan, 8),
      화과: clean(chart?.fourTransformations?.huaKe, 8), 화기: clean(chart?.fourTransformations?.huaJi, 8),
    },
  };
}

const landing = (row) => (row?.landsOn ? { landsOn: clean(row.landsOn, 8), mainStars: list(row.landingMainStars), maleficStars: list(row.landingMaleficStars), transformations: list(row.landingTransformations) } : null);
const transfers = (rows) => (Array.isArray(rows) ? rows : []).filter((row) => row?.landsOn).slice(0, 4)
  .map((row) => ({ transform: clean(row.transform, 4), star: clean(row.star, 8), landsOn: clean(row.landsOn, 8) }));
const hits = (rows) => (Array.isArray(rows) ? rows : []).filter((row) => row?.landsOn).slice(0, 4)
  .map((row) => ({ stars: list(row.stars, 4), landsOn: clean(row.landsOn, 8) }));

function pairFacts(compat) {
  const { palaceOverlay = {}, spouseCross = {}, maleficImpact = {}, sihuaExchange = {} } = compat?.ziwei || {};
  const cross = compat?.cross || {};
  const themes = [
    ...(cross.convergence || []).map((entry) => ({ ...entry, agree: true })),
    ...(cross.divergence || []).map((entry) => ({ ...entry, agree: false })),
    ...(cross.pending || []).map((entry) => ({ ...entry, agree: false })),
  ].filter((entry) => BAND_WORD[entry.sajuBand] && BAND_WORD[entry.ziweiBand])
    .map((entry) => ({ theme: clean(entry.theme, 20), saju: BAND_WORD[entry.sajuBand], ziwei: BAND_WORD[entry.ziweiBand], agree: entry.agree }));
  return {
    partnerMingOntoMe: landing(palaceOverlay.partnerMingOntoMe),
    myMingOntoPartner: landing(palaceOverlay.myMingOntoPartner),
    partnerSpouseOntoMe: landing(palaceOverlay.partnerSpouseOntoMe),
    mySpouseOntoPartner: landing(palaceOverlay.mySpouseOntoPartner),
    myIdealMatchesPartner: list(spouseCross.myIdealMatchesPartner),
    partnerIdealMatchesMe: list(spouseCross.partnerIdealMatchesMe),
    sharedSpouseStars: list(spouseCross.sharedSpouseStars),
    giftsToPartner: transfers(sihuaExchange.giftsToPartner),
    giftsToMe: transfers(sihuaExchange.giftsToMe),
    myHuaJiOntoPartner: transfers([sihuaExchange.myHuaJiOntoPartner].flat().filter(Boolean)),
    partnerHuaJiOntoMe: transfers([sihuaExchange.partnerHuaJiOntoMe].flat().filter(Boolean)),
    myHitsOnSensitive: hits(maleficImpact.myHitsOnSensitive),
    partnerHitsOnSensitive: hits(maleficImpact.partnerHitsOnSensitive),
    themes,
  };
}

const sajuOnly = (reason) => ({ version: LOVE_SECRET_ZIWEI_VERSION, mode: 'saju_only', reason, mine: null, partner: null, partnerReason: '', pair: null });

/**
 * 손님과 상대의 명반 근거.
 * @param {{ my: object, partner?: object|null, mySaju?: object, partnerSaju?: object|null, env?: object, nowMs?: number }} input
 *   my·partner 는 calculateLifeBookAiSaju 에 넣는 것과 같은 출생 정보다.
 * @returns {{ version: string, mode: 'dual'|'saju_only', reason: string, mine: object|null, partner: object|null, partnerReason: string, pair: object|null }}
 */
export function buildLoveSecretZiwei({ my, partner = null, mySaju = null, partnerSaju = null, env = {}, nowMs } = {}) {
  if (!my?.birthDate) return sajuOnly('my_birth_missing');
  if (my.birthTimeUnknown === true || !clean(my.birthTime)) return sajuOnly('my_birth_time_unknown');
  const year = new Date((Number.isFinite(nowMs) ? nowMs : Date.now()) + 9 * 3600000).getUTCFullYear();
  let myChart;
  let mine;
  try {
    myChart = calculateZiweiConsumerChart({ birthInfo: my }, { env, year });
    if (myChart?.uncertainty?.birthTimeUnknown) return sajuOnly('my_birth_time_unknown');
    mine = personFacts(myChart);
  } catch (error) {
    console.warn('[love-secret-ai] ziwei chart skipped; saju only', { who: 'me', error: clean(error?.message || error, 200) });
    return sajuOnly('my_chart_failed');
  }

  const out = { version: LOVE_SECRET_ZIWEI_VERSION, mode: 'dual', reason: '', mine, partner: null, partnerReason: '', pair: null };
  if (!partner?.birthDate) return out;
  if (partner.birthTimeUnknown === true || !clean(partner.birthTime)) return { ...out, partnerReason: 'partner_birth_time_unknown' };
  try {
    const partnerChart = calculateZiweiConsumerChart({ birthInfo: partner }, { env, year });
    if (partnerChart?.uncertainty?.birthTimeUnknown) return { ...out, partnerReason: 'partner_birth_time_unknown' };
    out.partner = personFacts(partnerChart);
    out.pair = pairFacts(buildMasterLoveCodexCompatibility({ selfSaju: mySaju, selfZiwei: myChart, partnerSaju, partnerZiwei: partnerChart }));
  } catch (error) {
    console.warn('[love-secret-ai] ziwei chart skipped; saju only', { who: 'partner', error: clean(error?.message || error, 200) });
    return { ...out, partner: null, pair: null, partnerReason: 'partner_chart_failed' };
  }
  return out;
}

// ─── 지시문에 싣는 줄 ─────────────────────────────────────────────────────────

const join = (items) => items.join('·');
function palaceLine(palace) {
  if (!palace) return '';
  const parts = [palace.mainStars.length ? `주성 ${join(palace.mainStars)}`
    : palace.borrowed ? `주성이 비어 맞은편 ${palace.borrowed.from}의 ${join(palace.borrowed.mainStars)}을(를) 빌려 읽음` : '주성이 비어 있음'];
  if (palace.assistantStars.length) parts.push(`돕는 별 ${join(palace.assistantStars)}`);
  if (palace.maleficStars.length) parts.push(`거친 별 ${join(palace.maleficStars)}`);
  if (palace.transformations.length) parts.push(`사화 ${join(palace.transformations)}`);
  return `- ${palace.name}(${palace.branch}): ${parts.join(' / ')}`;
}
const landingLine = (who, row) => (row ? `- ${who} ${row.landsOn}에 앉음${row.mainStars.length ? ` — 그 자리의 별 ${join(row.mainStars)}` : ''}${row.maleficStars.length ? `, 거친 별 ${join(row.maleficStars)}` : ''}${row.transformations.length ? `, 사화 ${join(row.transformations)}` : ''}` : '');
const transferLine = (who, rows) => rows.map((row) => `- ${who} ${row.transform}(${row.star})이 ${row.landsOn}에 들어감`);
const hitLine = (who, rows) => rows.map((row) => `- ${who} 거친 별 ${join(row.stars)}이(가) ${row.landsOn}에 닿음`);

function personBlock(title, person, names) {
  const rows = names.map((name) => palaceLine(person?.[name])).filter(Boolean);
  if (!rows.length) return [];
  return [`[${title}]`, ...rows];
}

/** 두 명반을 겹쳐 본 자리와, 명식·명반이 함께 가리키는 것. */
function pairOverlayLines(pair) {
  const lines = [];
  const overlay = [
    landingLine('상대의 명궁은 손님 명반의', pair.partnerMingOntoMe),
    landingLine('손님의 명궁은 상대 명반의', pair.myMingOntoPartner),
    landingLine('상대의 부부궁은 손님 명반의', pair.partnerSpouseOntoMe),
    landingLine('손님의 부부궁은 상대 명반의', pair.mySpouseOntoPartner),
    pair.myIdealMatchesPartner.length ? `- 손님 부부궁의 별 ${join(pair.myIdealMatchesPartner)}이(가) 상대의 명궁에도 있음` : '',
    pair.partnerIdealMatchesMe.length ? `- 상대 부부궁의 별 ${join(pair.partnerIdealMatchesMe)}이(가) 손님의 명궁에도 있음` : '',
    pair.sharedSpouseStars.length ? `- 두 사람의 부부궁에 같은 별 ${join(pair.sharedSpouseStars)}이(가) 있음` : '',
    ...transferLine('손님의', pair.giftsToPartner).map((line) => `${line}(상대 명반)`),
    ...transferLine('상대의', pair.giftsToMe).map((line) => `${line}(손님 명반)`),
  ].filter(Boolean);
  if (overlay.length) lines.push('[두 명반을 겹쳐 본 자리]', ...overlay);
  if (pair.themes.length) lines.push('[명식과 명반이 함께 가리키는 것]',
    ...pair.themes.map((row) => `- ${row.theme}: 명식 ${row.saju} · 명반 ${row.ziwei}${row.agree ? ' — 두 쪽이 같은 말을 함' : ' — 두 쪽이 다르게 말함'}`));
  return lines;
}

/**
 * 부마다 필요한 명반 근거만 고른다. 이 부에 쓸 근거가 없으면 빈 배열.
 * split(5판): 두 명반을 겹쳐 본 자리는 궁합 부(compat)가 맡고, 상대 부(partner)는 상대 한 사람의 명반만 읽는다.
 * split 이 없으면 4판 출력 그대로다.
 */
export function loveSecretZiweiLines(ziwei, groupKey, { split = false } = {}) {
  if (!ziwei || ziwei.mode !== 'dual' || !ziwei.mine) return [];
  const { mine, partner, pair } = ziwei;
  const lines = [];
  if (groupKey === 'nature') lines.push(...personBlock(`손님의 자미두수 명반 — ${mine.bureau}`, mine, ['ming', 'fortune', 'spouse']));
  if (groupKey === 'self') lines.push(...personBlock('손님의 자미두수 명반', mine, ['spouse', 'fortune']));
  if (groupKey === 'partner') {
    lines.push(...personBlock('손님의 자미두수 명반 — 인연의 자리', mine, ['spouse']));
    if (partner) lines.push(...personBlock(`상대의 자미두수 명반 — ${partner.bureau}`, partner, ['ming', 'spouse', 'fortune']));
    if (pair && !split) lines.push(...pairOverlayLines(pair));
  }
  if (groupKey === 'compat' && split) {
    lines.push(...personBlock('손님의 자미두수 명반', mine, ['ming', 'spouse']));
    if (partner) lines.push(...personBlock(`상대의 자미두수 명반 — ${partner.bureau}`, partner, ['ming', 'spouse']));
    if (pair) lines.push(...pairOverlayLines(pair));
  }
  if (groupKey === 'risk') {
    const spouse = personBlock('손님의 자미두수 명반 — 인연의 자리', mine, ['spouse']);
    const tension = pair ? [
      ...hitLine('손님 명반의', pair.myHitsOnSensitive).map((line) => `${line}(상대 명반)`),
      ...hitLine('상대 명반의', pair.partnerHitsOnSensitive).map((line) => `${line}(손님 명반)`),
      ...transferLine('손님의', pair.myHuaJiOntoPartner).map((line) => `${line}(상대 명반)`),
      ...transferLine('상대의', pair.partnerHuaJiOntoMe).map((line) => `${line}(손님 명반)`),
    ] : [];
    lines.push(...spouse);
    if (tension.length) lines.push('[두 명반이 서로 건드리는 자리]', ...tension);
  }
  if (!lines.length) return [];
  return [...lines,
    '위 명반 근거는 명식과 나란히 읽습니다. 명식의 글자와 명반의 별이 같은 이야기를 하는 지점을 먼저 말하고, 다르게 말하는 지점은 명식의 말과 명반의 말을 나란히 놓습니다.',
    '궁과 별은 위에 적힌 것만 부르고, 별을 처음 부를 때 어떤 별인지 한마디로 풀어 줍니다.',
    ...((groupKey === 'partner' || groupKey === 'compat') && !partner ? ['상대의 명반은 없습니다. 상대의 궁과 별은 꺼내지 않고, 상대 이야기는 상대 명식의 글자로만 합니다.'] : []),
  ];
}

/** 후속 질문에 싣는 짧은 명반 근거. */
export function loveSecretZiweiFollowUpLines(ziwei) {
  if (!ziwei || ziwei.mode !== 'dual' || !ziwei.mine) return [];
  return [
    ...personBlock('손님의 자미두수 명반', ziwei.mine, ['ming', 'spouse', 'fortune']),
    ...(ziwei.partner ? personBlock('상대의 자미두수 명반', ziwei.partner, ['ming', 'spouse']) : []),
  ];
}
