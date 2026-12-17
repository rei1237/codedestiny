// 꿀꿀운세 질문 AI 4종(자미·점성·베다·숙요)의 성향 묶음(2026-12-17 2-4b, docs/context/trait-first.md).
// 이 상담은 화면이 보낸 요약 결과로 쓴다. 요약에는 성향 근거가 다 들어 있지 않아, 같은 출생 정보로 서버가 한 번 다시 계산한다.
// 🔴 손님이 화면에서 본 판과 같은 판일 때만 쓴다. 핵심 자리가 하나라도 다르면 null — 예전 방식으로 나간다.
// 🔴 던지지 않는다. 묶음은 구매할 때 한 번 저장하고 그 상담은 끝까지 저장본만 읽는다.
import { getAmbientAiLocale } from './ai-locale-context.js';
import { traitPackLines, traitPackOf, traitPackOn } from './consultation-trait-pack.js';
import { systemTraitProfile, vedicTraitSource } from './consultation-trait-source.js';
import { traitAdditions, traitStartMeta, withOpeningTrait } from './consultation-trait-start.js';

/** 첫 부분이 사람을 깊게 알아보고, 뒤 부분은 그 주제의 다른 성향 하나로 연다. 나머지 부분은 성향 소개 없이 시작한다. */
export const QUESTION_TRAIT_CHAPTERS = Object.freeze([
  { id: 'part-1' }, { id: 'part-2', topic: 'mind' }, { id: 'part-5', topic: 'people' }, { id: 'part-6', topic: 'work' }, { id: 'part-7', topic: 'decision' },
]);

const pad = (value) => String(value).padStart(2, '0');
const isoDate = (year, month, day) => `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
const SIGNS = ['양', '황소', '쌍둥이', '게', '사자', '처녀', '천칭', '전갈', '사수', '염소', '물병', '물고기'];
// 화면 글자에 적힌 별자리가 계산한 자리와 다르면 다른 판이다. 글자에 별자리가 없으면 견주지 않는다.
const sameSign = (text, longitude) => {
  const shown = SIGNS.findIndex((name) => String(text || '').includes(`${name}자리`));
  return shown < 0 || shown === Math.floor((((longitude % 360) + 360) % 360) / 30);
};

async function ziweiProfile({ chartResult: shown }) {
  const user = shown?.user || {};
  const { calculateZiweiAiChart } = await import('./ziwei-ai-chart.js');
  const unknown = user.unknownHour === true;
  const chart = calculateZiweiAiChart({ birthInfo: { birthDate: isoDate(user.birthYear, user.birthMonth, user.birthDay), gender: user.gender === 'M' ? 'male' : 'female',
    birthTime: unknown ? '' : `${pad(user.birthHour || 0)}:${pad(user.birthMinute || 0)}`, birthTimeUnknown: unknown, calendarType: user.calendarType, birthPlace: user.birthPlace } });
  if (!unknown) {
    const life = chart.palaces.find((row) => row.name === '명궁'), seen = shown.palaces?.find((row) => row?.name === '명궁');
    const stars = (seen?.mainStars || []).map((star) => star?.name || star);
    if (!seen || life.branch !== seen.branch || !life.mainStars.every((star) => stars.includes(star))) return null;
  }
  return systemTraitProfile('ziwei', chart);
}

async function westernProfile({ astrologyResult: shown }, env, requestUrl) {
  const { normalizeAstrologyBirthForSwiss } = await import('../routes/fortune.js');
  const { getSwissWesternChart } = await import('./swiss-ephemeris.js');
  const birth = normalizeAstrologyBirthForSwiss(shown);
  if (!birth) return null;
  const at = (hour, minute) => getSwissWesternChart(env, { ...birth, hour, minute }, { requestUrl });
  const timeUnknown = shown.birth.timeKnown === false;
  const [chart, earlier, later] = timeUnknown ? await Promise.all([at(12, 0), at(0, 0), at(23, 59)]) : [await at(birth.hour, birth.minute)];
  const signs = shown.coreSigns || {};
  if (!timeUnknown && !(sameSign(signs.sun, chart.planets.Sun.longitude) && sameSign(signs.moon, chart.planets.Moon.longitude) && sameSign(signs.asc, chart.ascendant.longitude))) return null;
  return systemTraitProfile('western', timeUnknown ? { chart, earlier, later, timeUnknown } : chart);
}

async function vedicProfile({ vedicResult: shown }, env, requestUrl) {
  const birth = shown?.profile?.birth || {};
  const [year, month, day, lat, lon, timezone] = [birth.year, birth.month, birth.day, birth.lat, birth.lon, birth.timezone].map((value) => (value === '' || value == null ? NaN : Number(value)));
  if (![year, month, day, lat, lon, timezone].every(Number.isFinite)) return null;
  const { getSwissVedicPlanets } = await import('./swiss-ephemeris.js');
  const timeUnknown = birth.timeUnknown === true || !Number.isFinite(Number(birth.hour ?? NaN));
  const at = (hour, minute) => getSwissVedicPlanets(env, { year, month, day, hour, minute, timezone, lat, lon }, { requestUrl });
  const [chart, first, last] = timeUnknown ? await Promise.all([at(12, 0), at(0, 0), at(23, 59)]) : [await at(Number(birth.hour), Number(birth.minute) || 0)];
  if (!timeUnknown && !sameSign(shown.lagna?.signKo, chart.ascendantSidereal)) return null;
  return systemTraitProfile('vedic', vedicTraitSource(chart, { timeUnknown, moonRange: timeUnknown ? [first.planets.Moon, last.planets.Moon] : null }));
}

// 본명숙은 다시 세지 않는다. 화면이 월숙표로 정한 값을 함께 보낸 새 요청만 쓴다(옛 산출법의 숙은 성향 근거로 쓰지 않는다).
const sukuyoProfile = ({ basicResult: shown }) => (shown?.natal?.index === shown?.mansionIdx ? systemTraitProfile('sukuyo', shown.natal) : null);

const PROFILES = { ziwei_ai_prompt_generator: ziweiProfile, astrology_ai_prompt_generator: westernProfile, vedic_ai_prompt_generator: vedicProfile, sukuyo_ai_prompt_generator: sukuyoProfile };

// 숙요 화면의 옛 성격 글은 새 원고와 같은 숙을 다르게 말한다. 묶음을 쓰는 상담에는 근거로 싣지 않는다.
const OLD_MANSION_WORDS = /^- (?:핵심 성향|내면\/그림자 패턴|그림자 패턴|연애 리듬|일\/커리어 리듬|일의 리듬|재물 리듬|카르마 키워드|수호 문장): .*\n?/gmu;

/** 새로 산 질문 상담의 저장 값에 성향 묶음을 더한다. 쓸 수 없으면 받은 값 그대로다. @param {object} seeded seedFeatureQuestionNarrative 결과 */
export async function pinQuestionTraits(env, featureKey, body, seeded, requestUrl = 'https://internal.invalid/api/fortune/question') {
  try {
    const locale = getAmbientAiLocale() || 'ko';
    if (!PROFILES[featureKey] || !traitPackOn(env, featureKey, locale)) return seeded;
    const profile = await PROFILES[featureKey](body || {}, env, requestUrl);
    const meta = traitStartMeta(env, featureKey, locale, { profile: () => profile, chapters: QUESTION_TRAIT_CHAPTERS });
    if (!meta.traitPack) return seeded;
    const sukuyo = featureKey === 'sukuyo_ai_prompt_generator';
    return { ...seeded, ...meta, ...(sukuyo ? { prompt: seeded.prompt.replace(OLD_MANSION_WORDS, ''), facts: seeded.facts.filter(({ path }) => !path.startsWith('chart.basicResult.traits.')) } : {}) };
  } catch (error) {
    console.warn('[feature-question] innate traits skipped', String(error?.message || error).slice(0, 160));
    return seeded;
  }
}

/** 부분 하나에 실을 성향 줄. 묶음이 없으면 ''. */
export const questionTraitText = (state, task, level = 0) => {
  const lines = traitPackLines(state.traitPack, task.id, { level });
  return lines.length ? `\n\n${lines.join('\n')}` : '';
};

/** 보여 줄 본문. 열 부분이 모두 있고 성향이 빠졌을 때만 저장한 문장을 그 부분 첫머리에 더한다. 저장된 부분(state.parts)은 바꾸지 않는다. */
export function questionPartsToShow(state) {
  if (!traitPackOf(state.traitPack) || !state.tasks.every((task) => state.parts[task.id])) return state.parts;
  try {
    const extras = traitAdditions(state.traitPack, state.tasks.map(({ id }) => ({ id, text: state.parts[id] })));
    return Object.fromEntries(Object.entries(state.parts).map(([id, text]) => [id, withOpeningTrait(text, extras[id])]));
  } catch {
    return state.parts;
  }
}
