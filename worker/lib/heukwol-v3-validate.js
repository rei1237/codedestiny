// 흑월 3판 장 검증기(결정적). LLM 을 부르지 않는다.
// 엄격 시도(strict)는 고칠 점을 이슈 코드로 돌려 보완 요청을 붙이게 하고, 완화·마지막 시도(relaxed/final)는
// 거절 대신 결정적으로 고친다(원칙 17). 오탈자·내부 용어·말투·지시어 문장·나열 번호·멈춤/진행 뒤바뀜은 어느 시도든 바로 고친다.
// B0 결함 목록: docs/handoff/heukwol-v3-reliability-2026-12-03.md
import { banmalRegisterDrift, hapnidaDrift } from './expert-character-persona-text.js';
import { HEUKWOL_V3_FORBIDDEN_USER_TERMS, heukwolV3HumanDay, heukwolV3HumanRange } from './heukwol-v3-analysis.js';

const soft = code => Object.assign(new Error(code), { heukwolIssue: code });
const SPLIT = /(?<=[.!?。？！]["'”’)\]」』]*)\s+|\n+/u;
export const splitHeukwolSentences = text => String(text || '').split(SPLIT).map(s => s.trim()).filter(Boolean);
const joinSentences = list => list.join(' ').replace(/\s{2,}/g, ' ').trim();
const body = s => s.replace(/[\s.!?。？！~…]+$/u, '');
const quoted = s => /["“”'‘’「」『』]/u.test(s.slice(-2)) || /^["“'‘「『]/u.test(s);
const hasBatchim = ch => { const c = (ch || '').charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 && c % 28 !== 0; };

/* ---------- 오탈자·내부 용어 (B0 #7, #8) ---------- */
export const HEUKWOL_V3_TYPO_FIXES = Object.freeze([
  [/(기준|방식|조건|원칙|목적|방향|중심|기본|형식|계획|예산|금액|일정|원국|명반|대운)로(?=[\s,.!?]|$)/gu, '$1으로'],
  [/초목(?=하|해|할|한|받|을\s*받|이\s*필요)/gu, '주목'],
  [/되요/gu, '돼요'], [/됬/gu, '됐'], [/몇일/gu, '며칠'], [/어떻해/gu, '어떡해'], [/할께/gu, '할게'], [/역활/gu, '역할'], [/않하/gu, '안 하'],
  // 결함 d(실호출 2026-12-04): 채촉, 상대 말에 붙인 '말씀'(높임 오용)
  [/채촉/gu, '재촉'], [/말씀으로만/gu, '말로만'], [/말씀만으로/gu, '말만으로'], [/금새/gu, '금세'], [/희안/gu, '희한'], [/건내/gu, '건네'], [/왠만/gu, '웬만'],
]);
const INTERNAL_TERM_FIXES = [
  [/시빌라\s*annual-v1/gu, '연간 흐름 계산'], [/annual-v1/gu, ''], [/시빌라/gu, '연간 흐름'], [/점검\s*우선순위/gu, '살펴볼 순서'],
  [/자미해(?!석)/gu, '자미두수'],
  // 결함 g·b·h(실호출 2026-12-04): 엔진 라벨이 본문에 그대로 나온 말을 사람이 읽는 말로
  [/주경보/gu, '핵심 경보'], [/절입\s*구간/gu, '절기 구간'], [/절입일/gu, '절기가 바뀌는 날'], [/절입/gu, '절기 경계'],
  [/(\d{4})년\s*유년\s*화기/gu, '$1년 한 해 화기'], [/(\d{4})년\s*유년\s*([가-힣]{1,3}궁)/gu, '$1년 한 해를 맡은 $2'], [/(음력\s*\d{1,2}월(?:\(윤달\))?)\s*유월\s*화기/gu, '$1 화기'],
  [/영역별\s*위험\s*등급(?:\s*표)?/gu, '연간 등급'],
  [/(?:으로|로)\s*분류되며/gu, '이며'], [/(?:으로|로)\s*분류되어/gu, '이어서'], [/(?:으로|로)\s*분류돼(?=요|서|\s|$)/gu, '이어'], [/(?:으로|로)\s*분류되고/gu, '이고'], [/(?:으로|로)\s*분류된/gu, '인'], [/(?:으로|로)\s*분류됩니다/gu, '입니다'], [/(?:으로|로)\s*분류됐/gu, '였'],
  [/\b(?:evidenceIds|mainAlerts|riskScan10|monthsV3|sajuDaeun|ziweiDecade|questionLink|stopSignal|goSignal|doNow|strategyPlan)\b/gu, ''],
];
const EVIDENCE_TOKEN = /\b(?:saju|ziwei|risk|month|natal)-[A-Za-z0-9가-힣一-鿿-]+/gu;
const shortLabel = label => String(label || '').replace(/\([^)]*\)/g, '').trim();
// 결함 f: ISO 시각(2027-07-01 00:00~2027-07-04 00:00) → "7월 1일~3일". 끝은 배타적이라 자정이면 전날까지.
const ISO_TS = String.raw`\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?`;
const ISO_RANGE = new RegExp(`(${ISO_TS})\\s*[~～–—]\\s*(${ISO_TS})`, 'gu');
const ISO_ONE = new RegExp(ISO_TS, 'gu');
export const HEUKWOL_V3_ISO_DATE = new RegExp(ISO_TS, 'u');
export function humanizeHeukwolDates(text, year) {
  return String(text || '').replace(ISO_RANGE, (_, a, b) => heukwolV3HumanRange(a, b, year)).replace(ISO_ONE, ts => heukwolV3HumanDay(ts, year));
}
// 결함 c: 근거 이름을 따옴표째 옮긴 곳은 따옴표만 벗긴다. 근거 목록의 이름이거나, 근거 낱말이 든 짧은 명사구(말끝 없음)만.
// 장면 속 대사("오늘 안에 정하자")는 말끝이 있어 그대로 둔다.
const QUOTE_SPAN = /(["“'‘「『])([^"“”'‘’「」『』\n]{1,48})(["”'’」』])/gu;
const EVIDENCE_WORD = /궁|대운|대한|세운|월운|화기|등급|경보|구간|조심할\s*해|원국|사화|음력|절기|[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/u;
const SPOKEN_END = /(?:[다요죠까자지야어해게라나네걸데]|[?!.…~])\s*$/u;
const LABEL_NOUN_END = /(?:조심할|위험한)\s*해\s*$/u; // '가장 조심할 해'는 '해'로 끝나도 명사구다
const spoken = inner => SPOKEN_END.test(inner) && !LABEL_NOUN_END.test(inner);
export function unquoteHeukwolLabels(text, labelNames = new Set()) {
  return String(text || '').replace(QUOTE_SPAN, (m, _o, inner) => (labelNames.has(inner.trim()) || (EVIDENCE_WORD.test(inner) && !spoken(inner)) ? inner : m));
}
function fixTerms(text, labels, note, year, labelNames = new Set()) {
  let out = String(text || '');
  for (const [re, to] of HEUKWOL_V3_TYPO_FIXES) if (re.test(out)) { re.lastIndex = 0; out = out.replace(re, to); note('typo'); }
  for (const [re, to] of INTERNAL_TERM_FIXES) if (re.test(out)) { re.lastIndex = 0; out = out.replace(re, to); note('internal-term'); }
  if (EVIDENCE_TOKEN.test(out)) { EVIDENCE_TOKEN.lastIndex = 0; out = out.replace(EVIDENCE_TOKEN, id => shortLabel(labels.get(id)) || ''); note('evidence-id'); }
  if (HEUKWOL_V3_ISO_DATE.test(out)) { out = humanizeHeukwolDates(out, year); note('iso-date'); }
  const unquoted = unquoteHeukwolLabels(out, labelNames);
  if (unquoted !== out) { out = unquoted; note('label-unquote'); }
  return out.replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
}
// 사람이 읽는 말 교정만 따로 쓴다(저장본·골든 재적용, 결함 c·d·f·g 잔존 집계).
export function fixHeukwolV3Prose(text, { year, labels = [] } = {}) {
  const names = new Set(labels.flatMap(l => [l, shortLabel(l)]));
  return fixTerms(text, new Map(), () => {}, year, names);
}

/* ---------- 말투 정규화 (B0 #6): 연이=해요체, 네오·흑월=반말 ---------- */
const HAEYO_RULES = [
  [/(같|좋|많|않|맞|작|낮|높|놓|받)습니다$/u, '$1아요'], [/(었|았|였|했|됐|겠|있|없)습니다$/u, '$1어요'],
  [/합니다$/u, '해요'], [/됩니다$/u, '돼요'], [/집니다$/u, '져요'], [/갑니다$/u, '가요'], [/옵니다$/u, '와요'], [/봅니다$/u, '봐요'], [/줍니다$/u, '줘요'], [/납니다$/u, '나요'],
  [/합니까$/u, '하나요'], [/입니까$/u, '인가요'], [/습니까$/u, '나요'], [/하십시오$/u, '하세요'], [/십시오$/u, '세요'],
  [/한다$/u, '해요'], [/된다$/u, '돼요'], [/진다$/u, '져요'], [/간다$/u, '가요'], [/온다$/u, '와요'], [/준다$/u, '줘요'], [/본다$/u, '봐요'], [/난다$/u, '나요'],
  [/(었|았|였|했|됐|겠|있|없)다$/u, '$1어요'], [/(같|좋|많|않|맞|작|낮|높)다$/u, '$1아요'],
  [/잖아$/u, '잖아요'], [/거든$/u, '거든요'], [/구나$/u, '군요'], [/하자$/u, '해요'], [/해라$/u, '하세요'],
  [/(어|아|여|해|돼|와|봐|줘|져|워|지|네|게|걸|래|까|군)$/u, '$1요'],
];
function toHaeyo(sentence) {
  if (quoted(sentence)) return sentence;
  const m = sentence.match(/^(.*?)([\s.!?。？！~…]*)$/su);
  let core = m[1]; const tail = m[2];
  if (/(?:요|죠)$/u.test(core) || core.length < 2) return sentence;
  if (/입니다$/u.test(core)) core = core.replace(/입니다$/u, hasBatchim(core.slice(-4, -3)) ? '이에요' : '예요');
  else if (/이다$/u.test(core)) core = core.replace(/이다$/u, hasBatchim(core.slice(-3, -2)) ? '이에요' : '예요');
  else if (/이야$/u.test(core) && hasBatchim(core.slice(-3, -2))) core = core.replace(/이야$/u, '이에요');
  else if (/야$/u.test(core) && !hasBatchim(core.slice(-2, -1))) core = core.replace(/야$/u, '예요');
  else for (const [re, to] of HAEYO_RULES) if (re.test(core)) { core = core.replace(re, to); break; }
  return core + tail;
}
const BANMAL_RULES = [
  [/이에요$/u, '이야'], [/예요$/u, '야'], [/하세요$/u, '해'], [/주세요$/u, '줘'], [/보세요$/u, '봐'], [/마세요$/u, '마'], [/두세요$/u, '둬'], [/쓰세요$/u, '써'], [/오세요$/u, '와'], [/가세요$/u, '가'],
  [/하십시오$/u, '해'], [/합니다$/u, '해'], [/됩니다$/u, '돼'], [/(같|좋|많|않|맞)습니다$/u, '$1아'], [/(었|았|였|했|됐|겠|있|없)습니다$/u, '$1어'],
  [/군요$/u, '구나'], [/죠$/u, '지'], [/(나|까|어|아|여|해|돼|와|봐|줘|져|워|지|네|게|걸|래|거든|잖아)요$/u, '$1'],
];
function toBanmal(sentence) {
  if (quoted(sentence)) return sentence;
  const m = sentence.match(/^(.*?)([\s.!?。？！~…]*)$/su);
  let core = m[1]; const tail = m[2];
  if (/입니다$/u.test(core)) core = core.replace(/입니다$/u, hasBatchim(core.slice(-4, -3)) ? '이야' : '야');
  else for (const [re, to] of BANMAL_RULES) if (re.test(core)) { core = core.replace(re, to); break; }
  return core + tail;
}
export function normalizeHeukwolRegister(text, voice) {
  const fix = voice === 'yeoni' ? toHaeyo : toBanmal;
  return joinSentences(splitHeukwolSentences(text).map(fix));
}
const POLITE_END = /(?:요|니다|니까)$/u;
const politeDrift = text => { const s = splitHeukwolSentences(text).filter(x => !quoted(x)); const n = s.filter(x => POLITE_END.test(body(x))).length; return n >= 2 && n / Math.max(1, s.length) > 0.3; };

/* ---------- 지시어만 남은 문장·나열 번호 (B0 #7) ---------- */
// 지시어 + 서술 어미뿐인 문장("그거요.", "바로 이거예요.", "그래요.")만 잡는다. "이건 중요해요."처럼 서술어가 있으면 둔다.
const DEMONSTRATIVE_ONLY = /^(?:바로|결국|딱)?(?:(?:이|그|저)(?:것|거|게|건|걸|곳|때|점|쪽)(?:이다|이야|이에요|예요|입니다|요|야|다|죠|임)?|(?:이|그|저)(?:렇다|렇죠|렇습니다|래요|래|런거야|런거예요))$/u;
export const isDemonstrativeOnly = s => { const b = body(s).replace(/[\s"“”'‘’,]/g, ''); return b.length <= 8 && DEMONSTRATIVE_ONLY.test(b); };
const ENUM_FAMILIES = [
  { re: /(첫째|둘째|셋째|넷째|다섯째)(?=[,，:\s])(?!\s*(?:주|날|달|아이|아들|딸|형|언니|누나|오빠|동생))/gu, labels: ['첫째', '둘째', '셋째', '넷째', '다섯째'] },
  { re: /(첫|두|세|네|다섯)\s?번째/gu, labels: ['첫 번째', '두 번째', '세 번째', '네 번째', '다섯 번째'] },
  { re: /[①②③④⑤]/gu, labels: ['①', '②', '③', '④', '⑤'] },
  { re: /(?<=^|\n)\s*[1-5](?=[.)]\s)/gu, labels: ['1', '2', '3', '4', '5'] },
];
export function renumberHeukwolEnumeration(text) {
  let out = String(text || ''), changed = false;
  for (const fam of ENUM_FAMILIES) {
    const hits = [...out.matchAll(fam.re)];
    if (hits.length < 2) continue;
    const ok = hits.every((h, i) => h[0].trim().replace(/\s/g, '') === fam.labels[i].replace(/\s/g, ''));
    if (ok) continue;
    let k = 0;
    out = out.replace(fam.re, m => { const lead = m.match(/^\s*/)[0]; return lead + (fam.labels[k++] || m.trim()); });
    changed = true;
  }
  return { text: out, changed };
}

/* ---------- 별·궁 짝, 합충형파해 (B0 #5) ---------- */
const STARS = ['자미(?!두수)', '천기', '태양', '무곡', '천동', '염정', '천부', '태음', '탐랑', '거문', '천상', '천량', '칠살', '파군', '문창', '문곡', '좌보', '우필', '천괴', '천월', '녹존', '경양', '타라', '지공', '지겁'];
const STAR_GROUP = `(?:${STARS.join('|')})(?:\\s*[·,、]\\s*(?:${STARS.join('|')}))*`;
const starNames = group => [...group.matchAll(new RegExp(STARS.join('|'), 'gu'))].map(m => m[0]);
function palaceIndex(analysis) {
  const map = new Map();
  for (const p of analysis?.chart?.palaces || []) map.set(p.name, new Set([...(p.mainStars || []), ...(p.assistantStars || []), ...(p.maleficStars || [])]));
  return map;
}
// 한 문장 안 '궁 + 별' 또는 '별 + 궁'의 짝을 근거 명반과 맞춘다. 틀린 짝은 {from, to(유일하게 맞는 궁 또는 null)}.
export function heukwolStarPalaceMismatches(sentence, analysis) {
  const index = palaceIndex(analysis);
  if (!index.size) return [];
  const palaces = [...index.keys()].join('|');
  const out = [];
  const check = (palace, group, raw) => {
    const stars = starNames(group);
    if (!stars.length || stars.every(s => index.get(palace)?.has(s))) return;
    const owners = [...index].filter(([, set]) => stars.every(s => set.has(s))).map(([name]) => name);
    out.push({ raw, palace, stars, to: owners.length === 1 ? owners[0] : null });
  };
  for (const m of sentence.matchAll(new RegExp(`(${palaces})(?:의|에\\s*있는|에\\s*앉은|에\\s*자리한|에\\s*놓인|에\\s*든|에는)?\\s*(${STAR_GROUP})`, 'gu'))) check(m[1], m[2], m[0]);
  for (const m of sentence.matchAll(new RegExp(`(${STAR_GROUP})(?:이|가|은|는)?\\s*[·]?\\s*(${palaces})(?=에|에서|으로|의|[\\s,.)]|$)`, 'gu'))) check(m[2], m[1], m[0]);
  return out;
}
const REL_CHAR = '[자축인묘진사오미신유술해갑을병정무기경임계]';
const REL_RE = new RegExp(`(${REL_CHAR})\\s*[·・,]\\s*(${REL_CHAR})(?:\\s*[·・,]\\s*(${REL_CHAR}))?\\s*(방합|삼합|반합|육합|합|충|삼형|자형|형|파|해)(?!요|서|야|도|제|악)`, 'gu');
const REL_KIND = { 방합: '방합', 삼합: '삼합', 반합: '삼합', 육합: '합', 합: '합', 충: '충', 삼형: '형', 자형: '형', 형: '형', 파: '파', 해: '해' };
const relKey = m => `${REL_KIND[m[4]]}:${[m[1], m[2], m[3]].filter(Boolean).sort().join('')}`;
export const heukwolRelationMentions = text => [...String(text || '').matchAll(REL_RE)].map(m => ({ raw: m[0], key: relKey(m) }));
const relationCache = new WeakMap();
function collectRelationKeys(value, keys) {
  if (typeof value === 'string') { for (const m of value.matchAll(REL_RE)) keys.add(relKey(m)); return keys; }
  if (Array.isArray(value)) { for (const v of value) collectRelationKeys(v, keys); return keys; }
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) if (k !== 'chart') collectRelationKeys(v, keys);
  return keys;
}
// 원국 장은 원국 관계만, 나머지 장은 분석 전체(대운·세운·월운 포함)에 적힌 관계만 허용한다.
export function heukwolAllowedRelations(analysis, natalOnly) {
  if (!analysis || typeof analysis !== 'object') return new Set();
  let entry = relationCache.get(analysis);
  if (!entry) {
    const natal = analysis.sajuDaeun ? collectRelationKeys(analysis.sajuDaeun.natalRelations || [], new Set()) : collectRelationKeys(analysis.natal || {}, new Set());
    entry = { natal, all: collectRelationKeys(analysis, new Set(natal)) };
    relationCache.set(analysis, entry);
  }
  return natalOnly ? entry.natal : entry.all;
}

/* ---------- 질문 쏠림 (B0 #1) ---------- */
const Q_STOP = new Set(['내년', '올해', '어떻게', '무엇', '어떤', '정말', '그냥', '제가', '저는', '지금', '혹시', '언제', '괜찮', '좋을', '될까', '있을', '같이', '함께', '해도', '하면']);
export function heukwolQuestionTokens(question) {
  return [...new Set(String(question || '').split(/[\s,.!?~·]+/u)
    .map(t => t.replace(/(?:해도|하면|할까요|할까|해야|하는|하기|할지|했는데|해요|합니다|하려고|될까요|되나요|일까요)$/u, '').replace(/(?:에서|으로|이랑|하고|을|를|이|가|은|는|과|와|에|로|도|만|의|랑)$/u, ''))
    .filter(t => t.length >= 2 && !Q_STOP.has(t)))];
}
// 질문 낱말 둘 이상, 또는 '질문하신/질문 영역' 같은 직접 언급(결함 e: 4장 "질문하신 일·협업").
const QUESTION_MENTION = /질문(?:하신|하셨|해\s*주신|에\s*(?:대한|답)|과\s*(?:연결|이어)|\s*영역|의\s*(?:핵심|선택|관심))/u;
const echoes = (sentence, tokens) => QUESTION_MENTION.test(sentence) || (tokens.length >= 2 && tokens.filter(t => sentence.includes(t)).length >= 2);

/* ---------- 가장 조심할 해 (결함 a) ---------- */
const RISK_TOP_CTX = /가장\s*(?:조심|위험|주의|경계)|조심할\s*(?:세\s*)?해|위험한\s*해|위험\s*연도/u;
const RISK_NEGATION = /않|아니|아닌|밖|제외|빠지|빠져|빠진/u;
// 문장이 '가장 조심할 해'로 묶는 연도들. 연도 범위(2027~2036년)는 빼고 본다.
export function heukwolRiskTopClaims(sentence) {
  if (!RISK_TOP_CTX.test(sentence) || RISK_NEGATION.test(sentence)) return [];
  const s = sentence.replace(/20\d\d\s*[~～–-]\s*20\d\d년?/gu, '');
  const out = [];
  // 뒤 연도가 다른 근거 이름의 머리('2027년 연간 등급', '2027년 한 해 화기')이면 같은 급으로 묶은 것이 아니다.
  for (const m of s.matchAll(/(20\d\d)년\s*(?:과|와|및|,|·)\s*(?:함께\s*)?(20\d\d)년(?!\s*(?:연간|한\s*해|음력|사주|자미|\d))/gu)) out.push(+m[1], +m[2]);
  for (const m of s.matchAll(/(?:가장\s*(?:조심할|위험한|주의할)\s*해|조심할\s*세\s*해)\s*(?:는|로|가|이|에)?\s*(?:바로\s*)?(20\d\d)년/gu)) out.push(+m[1]);
  for (const m of s.matchAll(/(20\d\d)년\s*(?:은|이|도|만큼은)?\s*(?:10년\s*(?:중|가운데)(?:에서)?\s*)?가장\s*(?:조심|위험)/gu)) out.push(+m[1]);
  return [...new Set(out)];
}
export function heukwolRiskTopMismatch(sentence, riskScan) {
  const top = new Set((riskScan?.top3 || []).map(t => t.year));
  if (!top.size) return false;
  return heukwolRiskTopClaims(sentence).some(y => y >= riskScan.fromYear && y <= riskScan.toYear && !top.has(y));
}
// 결함 d: 날짜 없이 연도 뒤에 바로 붙은 때("2027년 오후").
const UNDATED_TIME = /(\d{4})년\s*(?:의\s*)?(?:어느\s*)?(?:평일\s*|주말\s*)?(?:이른\s*|늦은\s*)?(오전|오후|아침|저녁|밤|새벽|점심|낮)(?=[\s,.에]|$)/gu;
export const heukwolUndatedTime = text => { UNDATED_TIME.lastIndex = 0; return UNDATED_TIME.test(String(text || '')); };

/* ---------- 반복·월 유사도·상투어 (B0 #4) ---------- */
const shingles = (text, n) => { const s = String(text || '').replace(/[\s.,!?·"“”'‘’()]/g, ''); const set = new Set(); for (let i = 0; i + n <= s.length; i++) set.add(s.slice(i, i + n)); return set; };
const overlap = (sentence, prior, n = 8) => { const sh = shingles(sentence, n); if (sh.size < 8) return 0; let hit = 0; for (const x of sh) if (prior.has(x)) hit++; return hit / sh.size; };
export function heukwolJaccard(a, b, n = 4) { const A = shingles(a, n), B = shingles(b, n); if (!A.size || !B.size) return 0; let i = 0; for (const x of A) if (B.has(x)) i++; return i / (A.size + B.size - i); }
export const HEUKWOL_V3_MONTH_SIMILARITY_CAP = 0.3;
export const HEUKWOL_V3_STOCK_PHRASES = Object.freeze(['흐름을 타', '균형을 잡', '균형을 찾', '자신을 돌아보', '마음의 여유', '긍정적인 마음', '조급해하지', '차근차근', '한 걸음씩', '무리하지 마', '스스로를 믿', '좋은 기회', '신중하게', '소통하', '흐름에 맡기', '여유를 가지']);
export const HEUKWOL_V3_STOCK_CAP = 3;

/* ---------- 멈춤·진행 신호 (B0 #7) ---------- */
const STOP_WORDS = /멈|중단|보류|미루|미뤄|그만|접어|접고|물러|늦춰|취소|끊어|기다려|손 떼/u;
const GO_WORDS = /진행|시작해|밀어붙|계속해|가도 돼|해도 돼|추진|들어가|움직여|서명해|확정해|착수/u;
export function heukwolSignalsSwapped(stopSignal, goSignal) {
  const stopInverted = GO_WORDS.test(stopSignal) && !STOP_WORDS.test(stopSignal);
  const goInverted = STOP_WORDS.test(goSignal) && !GO_WORDS.test(goSignal);
  return { stopInverted, goInverted };
}

/* ---------- 월 장 고정 사실 (B0 #4, #5) ---------- */
const DOMAIN_WORDS = { work: /일|직장|업무|커리어|프로젝트|마감/u, money: /돈|금전|재물|지출|수입|계약/u, love: /연애|애정|배우자|연인|관계/u,
  relationships: /관계|사람|동료|가족|친구|지인|동업/u, health: /건강|몸|컨디션|안전|체력|휴식/u };
const dayMentioned = (text, day) => new RegExp(day.replace(/\s+/g, '\\s*')).test(text);

/* ---------- 본체 ---------- */
const WARNING_CONDITION = /면|때|라면|거든|경우|순간|다면/u;
const STRATEGY_KEYS = ['doNow', 'avoid', 'stopSignal', 'goSignal'];
const STRATEGY_LABELS = { doNow: '지금 할 일', avoid: '피할 선택', stopSignal: '멈출 신호', goSignal: '갈 신호' };
export const flattenHeukwolStrategy = plan => STRATEGY_KEYS.filter(k => plan[k]).map(k => `${STRATEGY_LABELS[k]}: ${plan[k]}`).join('\n');
const citeTokens = label => shortLabel(label).split(/[\s·]+/u).filter(t => t.length >= 2);
export function heukwolEvidenceCited(item, content) {
  const tokens = citeTokens(item.label);
  if (!tokens.length) return false;
  if (content.includes(shortLabel(item.label))) return true;
  const hit = tokens.filter(t => content.includes(t)).length;
  return hit >= Math.min(2, tokens.length) && hit / tokens.length >= 0.6;
}

/**
 * @param {object} value 모델 JSON
 * @param {{analysis:object, chapter:object, question?:string, previous?:object[], items:object[], missingLabels?:string[], anchor?:object|null, unsupported:RegExp, minChars:number}} ctx
 * @param {{relaxed?:boolean, finalAttempt?:boolean}} [mode]
 */
export function validateHeukwolChapterV3(value, ctx, { relaxed = false, finalAttempt = false } = {}) {
  const lenient = relaxed || finalAttempt;
  const { analysis, chapter, items = [], previous = [], missingLabels = [], anchor = null, unsupported } = ctx;
  const corrections = new Set();
  const note = c => corrections.add(c);
  const labels = new Map(items.map(i => [i.id, i.label]));
  const labelNames = new Set(items.flatMap(i => [i.label, shortLabel(i.label)]));
  const year = analysis?.year;
  const str = v => (typeof v === 'string' ? v.trim() : '');
  const rawPlan = value?.strategy && typeof value.strategy === 'object' ? value.strategy : {};
  const t = {
    warning: str(value?.warning), interpretation: str(value?.interpretation), scene: str(value?.scene),
    ...Object.fromEntries(STRATEGY_KEYS.map(k => [k, str(rawPlan[k])])),
    // 질문 연결 문장은 받지 않는다: 질문은 1·26·27장에서만 다룬다(결함 e).
    questionLink: '',
  };
  if (str(value?.questionLink)) note('question-link-drop');
  if (typeof value?.strategy === 'string' && value.strategy.trim() && !t.doNow) { t.doNow = value.strategy.trim(); note('strategy-shape'); }
  let checkpoints = (Array.isArray(value?.checkpoints) ? value.checkpoints : []).map(str).filter(Boolean);
  const VOICE = { warning: 'neo', interpretation: 'yeoni', scene: 'yeoni', questionLink: 'yeoni', doNow: 'neo', avoid: 'neo', stopSignal: 'neo', goSignal: 'neo' };
  const FIELDS = Object.keys(VOICE);
  const BODY_FIELDS = ['warning', 'interpretation', 'scene', ...STRATEGY_KEYS];

  // 1) 오탈자·내부 용어·근거 ID 노출 → 사용자 이름으로 (항상)
  for (const k of FIELDS) t[k] = fixTerms(t[k], labels, note, year, labelNames);
  checkpoints = checkpoints.map(c => fixTerms(c, labels, note, year, labelNames)).filter(Boolean);
  // 2) 말투 정규화 (항상): 연이 해요체, 네오·흑월 반말
  for (const k of FIELDS) { const n = normalizeHeukwolRegister(t[k], VOICE[k]); if (n !== joinSentences(splitHeukwolSentences(t[k]))) note('register'); t[k] = n; }
  // 3) 지시어만 남은 문장 삭제, 나열 번호 잇기 (항상)
  for (const k of FIELDS) {
    const kept = splitHeukwolSentences(t[k]).filter(s => !isDemonstrativeOnly(s));
    if (kept.length !== splitHeukwolSentences(t[k]).length) note('demonstrative');
    const r = renumberHeukwolEnumeration(joinSentences(kept));
    if (r.changed) note('enumeration');
    t[k] = r.text;
  }
  // 4) 흑월 경고 모양: 4문장까지, 2문장 이상, 조건 표지
  let warn = splitHeukwolSentences(t.warning);
  if (warn.length > 4) { warn = warn.slice(0, 4); t.warning = joinSentences(warn); note('warning-trim'); }
  if (!t.warning || !t.interpretation) throw soft('HEUKWOL_CHAPTER_INVALID');
  if (!lenient && (warn.length < 2 || !WARNING_CONDITION.test(t.warning))) throw soft('HEUKWOL_V3_WARNING_SHAPE');
  // 5) 멈춤·진행 신호: 둘 다 뒤바뀌면 맞바꾸고(항상), 하나만 어긋나면 엄격 시도에서 다시 쓴다
  const sw = heukwolSignalsSwapped(t.stopSignal, t.goSignal);
  if (sw.stopInverted && sw.goInverted) { [t.stopSignal, t.goSignal] = [t.goSignal, t.stopSignal]; note('signal-swap'); }
  else if (!lenient && (sw.stopInverted || sw.goInverted)) throw soft('HEUKWOL_V3_SIGNAL_SWAPPED');
  // 6) 근거 없는 단정·공포·결제 유도
  const dropWhere = (k, bad) => { const all = splitHeukwolSentences(t[k]); const kept = all.filter(s => !bad(s)); if (kept.length !== all.length) { t[k] = joinSentences(kept); return true; } return false; };
  if (unsupported && [...FIELDS.map(k => t[k]), ...checkpoints].some(x => unsupported.test(x))) {
    if (!lenient) throw soft('HEUKWOL_UNSUPPORTED_CLAIM');
    for (const k of FIELDS) dropWhere(k, s => unsupported.test(s));
    checkpoints = checkpoints.filter(c => !unsupported.test(c));
    note('unsupported-scrub');
  }
  // 7) 별·궁 짝, 합충형파해 관계
  const allowedRel = heukwolAllowedRelations(analysis, chapter.part === 'natal');
  for (const k of FIELDS) {
    const out = [];
    for (let s of splitHeukwolSentences(t[k])) {
      const bad = heukwolStarPalaceMismatches(s, analysis);
      if (bad.length) {
        if (!lenient) throw soft('HEUKWOL_V3_EVIDENCE_MISMATCH');
        if (bad.every(b => b.to)) { for (const b of bad) s = s.replace(b.raw, b.raw.replace(b.palace, b.to)); note('star-palace-fix'); }
        else { note('star-palace-drop'); continue; }
      }
      if (heukwolRelationMentions(s).some(r => !allowedRel.has(r.key))) {
        if (!lenient) throw soft('HEUKWOL_V3_EVIDENCE_MISMATCH');
        note('relation-drop'); continue;
      }
      out.push(s);
    }
    t[k] = joinSentences(out);
  }
  // 받은 칸을 비우게 되는 삭제는 마지막 시도에서는 되돌리고(원칙 17), 그 전 시도에서는 다시 쓰게 한다.
  const dropKeeping = (bad, code) => {
    for (const k of BODY_FIELDS) {
      const before = t[k];
      if (dropWhere(k, bad) && !t[k] && (k === 'warning' || k === 'interpretation' || STRATEGY_KEYS.includes(k))) {
        if (!finalAttempt) throw soft(code);
        t[k] = before;
      }
    }
  };
  // 8) 질문 쏠림: 질문 답 장(1·26·27)이 아니면 질문 내용을 담은 문장을 받지 않는다(결함 e)
  if (!chapter.question) {
    const tokens = heukwolQuestionTokens(ctx.question);
    const hit = BODY_FIELDS.reduce((n, k) => n + splitHeukwolSentences(t[k]).filter(s => echoes(s, tokens)).length, 0);
    if (hit) {
      if (!lenient) throw soft('HEUKWOL_V3_QUESTION_DOMINANT');
      dropKeeping(s => echoes(s, tokens), 'HEUKWOL_V3_QUESTION_DOMINANT');
      note('question-trim');
    }
  }
  // 8-1) 가장 조심할 해는 riskScan10.top3 의 세 해뿐(결함 a)
  const rs = analysis?.riskScan10;
  if (rs && BODY_FIELDS.some(k => splitHeukwolSentences(t[k]).some(s => heukwolRiskTopMismatch(s, rs)))) {
    if (!lenient) throw soft('HEUKWOL_V3_RISK_TOP_MISMATCH');
    dropKeeping(s => heukwolRiskTopMismatch(s, rs), 'HEUKWOL_V3_RISK_TOP_MISMATCH');
    note('risk-top-drop');
  }
  // 8-2) 장면 시각에는 날짜가 있어야 한다(결함 d: "2027년 오후")
  if (BODY_FIELDS.some(k => heukwolUndatedTime(t[k]))) {
    if (!lenient) throw soft('HEUKWOL_V3_SCENE_UNDATED');
    const when = chapter.month ? `${chapter.month}월 어느 날 ` : '어느 날 ';
    for (const k of BODY_FIELDS) t[k] = t[k].replace(UNDATED_TIME, (m, y, part) => `${y}년 ${when}${part}`);
    note('scene-date');
  }
  // 9) 앞 장과 겹치는 문장, 앞 달과 닮은 월 장, 상투어 상한
  const priorText = previous.map(c => c.content || '').join('\n');
  const prior = shingles(priorText, 8);
  const repeated = s => s.replace(/\s/g, '').length >= 20 && overlap(s, prior) >= 0.6;
  if (prior.size) {
    const n = BODY_FIELDS.reduce((acc, k) => acc + splitHeukwolSentences(t[k]).filter(repeated).length, 0);
    if (n >= 2 && !lenient) throw soft('HEUKWOL_CHAPTER_REPEATED');
    if (n) for (const k of BODY_FIELDS) { const before = t[k]; if (dropWhere(k, repeated) && !t[k]) t[k] = before; else if (t[k] !== before) note('repeat-drop'); }
  }
  if (chapter.month) {
    const priorMonths = previous.filter(c => /^month-\d+$/.test(c.key || '')).map(c => c.content || '');
    const draft = BODY_FIELDS.map(k => t[k]).join('\n');
    if (priorMonths.some(p => heukwolJaccard(draft, p) > HEUKWOL_V3_MONTH_SIMILARITY_CAP)) {
      if (!lenient) throw soft('HEUKWOL_V3_MONTH_SIMILAR');
      const monthPrior = shingles(priorMonths.join('\n'), 8);
      for (const k of BODY_FIELDS) { const before = t[k]; dropWhere(k, s => overlap(s, monthPrior) >= 0.4); if (!t[k]) t[k] = before; }
      note('month-similar-drop');
    }
  }
  const stockCount = () => BODY_FIELDS.reduce((n, k) => n + HEUKWOL_V3_STOCK_PHRASES.reduce((m, p) => m + t[k].split(p).length - 1, 0), 0);
  if (stockCount() > HEUKWOL_V3_STOCK_CAP) {
    if (!lenient) throw soft('HEUKWOL_V3_STOCK_PHRASES');
    let used = 0;
    for (const k of BODY_FIELDS) dropWhere(k, s => { const c = HEUKWOL_V3_STOCK_PHRASES.filter(p => s.includes(p)).length; if (!c) return false; used += c; return used > HEUKWOL_V3_STOCK_CAP; });
    note('stock-trim');
  }
  // 10) 월 장 고정 사실: 핵심 경보 영역·경계 날짜·두 유월
  const appendInterp = sentence => { t.interpretation = joinSentences([...splitHeukwolSentences(t.interpretation), sentence]); };
  if (chapter.month && anchor) {
    const all = () => [...FIELDS.map(k => t[k]), ...checkpoints].join('\n');
    const needDomain = anchor.domain && !DOMAIN_WORDS[anchor.domain]?.test(all());
    const needDay = anchor.boundaryDays?.length && !anchor.boundaryDays.some(d => dayMentioned(all(), d));
    if (needDomain || needDay) {
      if (!lenient) throw soft('HEUKWOL_V3_MONTH_ANCHOR');
      appendInterp(`이달의 핵심 경보는 ${anchor.domainTitle || '생활 전반'}${anchor.boundaryDays?.length ? `이고, ${anchor.boundaryDays[0]}을 기준으로 흐름이 갈려요` : '이에요'}.`);
      note('month-anchor');
    }
    const split = anchor.lunarSplit || [];
    if (split.length > 1 && split.some(s => !all().includes(s.label))) {
      if (!lenient) throw soft('HEUKWOL_V3_LUNAR_SPLIT');
      appendInterp(`${split.map(s => `${s.label}(${s.from}~${s.to})`).join('과 ')}은 유월의 별과 궁이 달라서 따로 봐야 해요.`);
      note('lunar-split');
    }
  }
  // 11) 빠진 계산 블록은 숨기지 않는다 (항상)
  if (missingLabels.length && !/빠졌|빠져|빠진|계산되지|계산하지 못/u.test(t.interpretation)) {
    appendInterp(`이번 계산에서는 ${missingLabels.join('·')} 근거가 빠져서, 남은 근거로만 정리했어요.`);
    note('missing-disclosure');
  }
  // 12) 필수 칸: 마지막 시도는 비어 있는 칸을 결정적으로 채운다
  if (!t.scene) {
    const s = splitHeukwolSentences(t.interpretation);
    if (!finalAttempt || s.length < 3) throw soft('HEUKWOL_CHAPTER_INVALID');
    const cut = Math.ceil(s.length * 2 / 3);
    t.interpretation = joinSentences(s.slice(0, cut)); t.scene = joinSentences(s.slice(cut)); note('scene-split');
  }
  const fills = { avoid: '확인할 조건이 비어 있는 채로 결정을 서두르지 마.', stopSignal: '같은 문제가 이틀 연속 되풀이되면 멈추고 일정을 다시 짜.', goSignal: '확인할 조건을 모두 글로 받아 두었으면 그때 진행해.' };
  for (const k of STRATEGY_KEYS) if (!t[k]) {
    if (!finalAttempt || k === 'doNow') throw soft('HEUKWOL_CHAPTER_INVALID');
    t[k] = fills[k]; note('strategy-fill');
  }
  if (!lenient && checkpoints.length < 3) throw soft('HEUKWOL_CHECKPOINTS_REQUIRED');
  if (checkpoints.length > 3) checkpoints = checkpoints.slice(0, 3);
  for (const k of ['stopSignal', 'goSignal', 'doNow']) if (checkpoints.length < 3 && !checkpoints.includes(t[k])) { checkpoints.push(t[k]); note('checkpoint-fill'); }
  // 13) 근거: 목록 안 id 두 개 이상 + 본문에서 이름으로 인용
  const allowedIds = new Set(items.map(i => i.id));
  const rawIds = (Array.isArray(value?.evidenceIds) ? value.evidenceIds : []).filter(id => typeof id === 'string');
  let evidenceIds = [...new Set(rawIds.filter(id => allowedIds.has(id)))];
  const plan = Object.fromEntries(STRATEGY_KEYS.map(k => [k, t[k]]));
  const strategy = flattenHeukwolStrategy(plan);
  const content = [t.warning, t.interpretation, t.scene, strategy, ...checkpoints, t.questionLink].filter(Boolean).join('\n\n');
  const cited = items.filter(i => heukwolEvidenceCited(i, content));
  if (!lenient) {
    if (evidenceIds.length < 2 || evidenceIds.length !== new Set(rawIds).size) throw soft('HEUKWOL_EVIDENCE_INVALID');
    if (cited.length < 2) throw soft('HEUKWOL_V3_EVIDENCE_UNCITED');
  }
  for (const i of [...cited, ...items]) { if (evidenceIds.length >= 2) break; if (!evidenceIds.includes(i.id)) { evidenceIds.push(i.id); note('evidence-fill'); } }
  // 14) 말투가 정규화 뒤에도 남아 있으면 마지막 시도 전까지 다시 쓴다
  if (!finalAttempt) {
    const yeoni = `${t.interpretation} ${t.scene}`;
    if (banmalRegisterDrift(yeoni).length || hapnidaDrift(yeoni) || politeDrift(STRATEGY_KEYS.map(k => t[k]).join(' '))) throw soft('HEUKWOL_CHAPTER_REGISTER');
  }
  if (!lenient && content.length < ctx.minChars) throw soft('HEUKWOL_CHAPTER_SHORT');
  if (HEUKWOL_V3_FORBIDDEN_USER_TERMS.some(term => content.includes(term))) throw soft('HEUKWOL_CHAPTER_INVALID');
  return {
    key: chapter.key, no: chapter.no, part: chapter.part, title: chapter.title,
    warning: t.warning, interpretation: t.interpretation, scene: t.scene, strategy, strategyPlan: plan, checkpoints,
    ...(t.questionLink ? { questionLink: t.questionLink } : {}),
    evidenceIds, content, totalChars: content.length,
    ...(corrections.size ? { corrections: [...corrections] } : {}),
  };
}
