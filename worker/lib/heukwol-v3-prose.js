// 흑월 3판 본문 교정 도구(결정적, LLM 을 부르지 않는다). 2차 실호출(2026-12-05) 고객 검수 결함 2·6·7 용.
// - 한국어 활용: 동사 어간 → 해요체/반말/명사형(-기), 받침에 맞춘 조사
// - 한글 숫자 연도·달·퍼센트 → 아라비아 숫자
// - 근거 이름 낭독(괄호 등급·'목록에서'·'에 나타나듯'·같은 연도 반복) 재작성
// - 점검 기준(checkpoints) 한 형식(…하기)으로 맞추기

/* ---------- 한글 자모 ---------- */
const S0 = 0xac00;
const isSyl = ch => { const c = (ch || '').charCodeAt(0) - S0; return c >= 0 && c < 11172; };
const parts = ch => { const c = ch.charCodeAt(0) - S0; return { cho: Math.floor(c / 588), jung: Math.floor((c % 588) / 28), jong: c % 28 }; };
const make = (cho, jung, jong = 0) => String.fromCharCode(S0 + cho * 588 + jung * 28 + jong);
const J = { a: 0, ae: 1, eo: 4, e: 5, yeo: 6, o: 8, wa: 9, wae: 10, oe: 11, u: 13, wo: 14, wi: 16, eu: 18, ui: 19, i: 20 };
const JONG = { n: 4, l: 8, b: 17 };
const DIGIT_BATCHIM = { 0: true, 1: true, 3: true, 6: true, 7: true, 8: true };
/** 마지막 글자에 받침이 있는가(숫자는 읽는 소리로). ㄹ 받침이면 'rieul'. */
export function batchimOf(word) {
  const ch = String(word || '').trim().slice(-1);
  if (/\d/.test(ch)) return ch === '1' || ch === '7' || ch === '8' ? 'rieul' : DIGIT_BATCHIM[ch] ? 'yes' : 'no';
  if (!isSyl(ch)) return 'no';
  const { jong } = parts(ch);
  return jong === 0 ? 'no' : jong === JONG.l ? 'rieul' : 'yes';
}
const PARTICLES = [['이에요', '예요'], ['이라는', '라는'], ['이라고', '라고'], ['이야', '야'], ['이고', '고'], ['이며', '며'], ['이나', '나'], ['으로', '로'], ['이', '가'], ['은', '는'], ['을', '를'], ['과', '와']];
/** 단어 뒤 조사를 받침에 맞춘다(예: ('壬寅월', '로') → '로', ('2035년', '는') → '은'). */
export function particleFor(word, particle) {
  if (!particle) return '';
  const pair = PARTICLES.find(([a, b]) => particle === a || particle === b);
  if (!pair) return particle;
  const b = batchimOf(word);
  if (pair[0] === '으로') return b === 'yes' ? '으로' : '로';
  return b === 'no' ? pair[1] : pair[0];
}
const PARTICLE_RE = '(이에요|예요|이라는|라는|이야|으로|이고|이며|이나|이|가|은|는|을|를|과|와|로|야|고|며|나)?';

/* ---------- 활용: 어간 → 해요체·반말 ---------- */
// ㅂ 불규칙 어간 끝(입·잡·좁·씹·뽑·업·접·굽 같은 규칙 활용은 넣지 않는다).
const B_IRREGULAR = /(?:스럽|롭|쉽|렵|볍|겁|껍|맙|갑|깝|덥|춥|맵|밉|눕|줍|섭|엽|럽|그립|답|돕|곱)$/u;
/** 어간(…하, 높이, 먹 …) → 반말 어미형(해, 높여, 먹어). */
export function banmalFromStem(stem) {
  const s = String(stem || '');
  const last = s.slice(-1), head = s.slice(0, -1);
  if (!isSyl(last)) return s;
  if (last === '하') return `${head}해`;
  const p = parts(last);
  // 3차 실호출(live3): 르 불규칙(고르→골라, 차오르→차올라)·ㅂ 불규칙(쉽→쉬워, 돕→도와)
  if (last === '르' && isSyl(head.slice(-1))) {
    const pv = parts(head.slice(-1)), bright = [J.a, J.o].includes(pv.jung);
    if (/(?:따|치|들)$/u.test(head)) return head + (bright ? '라' : '러'); // 으 탈락(따라·치러·들러)
    if (/^(?:이|푸)$/u.test(head)) return `${s}러`; // 러 불규칙(이르러·푸르러)
    if (!pv.jong) return head.slice(0, -1) + make(pv.cho, pv.jung, JONG.l) + (bright ? '라' : '러');
  }
  if (p.jong === JONG.b && B_IRREGULAR.test(s)) return head + make(p.cho, p.jung) + (/(?:돕|곱)$/u.test(s) ? '와' : '워');
  if (p.jong) return s + ([J.a, J.o].includes(p.jung) ? '아' : '어');
  switch (p.jung) {
    case J.o: return head + make(p.cho, J.wa);
    case J.u: return head + make(p.cho, J.wo);
    case J.eu: return head + make(p.cho, J.eo);
    case J.i: return p.cho === 11 ? `${head}여` : head + make(p.cho, J.yeo);
    case J.oe: return head + make(p.cho, J.wae);
    case J.wi: case J.ui: return `${s}어`;
    default: return s; // ㅏ·ㅓ·ㅐ·ㅔ·ㅕ 는 그대로(가, 서, 내, 세, 켜)
  }
}
export const haeyoFromStem = stem => `${banmalFromStem(stem)}요`;
/** 어간 → 명사형(…하기). */
export const nominalFromStem = stem => `${stem}기`;

/* ---------- 문장 끝 형태 분석: 서술어 어간 찾기 ---------- */
// 문장 끝(마침표 앞) 서술어에서 어간을 꺼낸다. 모르면 null.
// '…한다/…는다/…ㄴ다', '…합니다/…습니다/…ㅂ니다', '…ㄴ답니다', '…하세요/…세요', '…할 것', '…해/…해요'.
const NOT_VERB_N = new Set(['단', '란', '잖', '건', '런', '전', '산', '간']);
export function stemOfEnding(core) {
  const c = String(core || '');
  let m;
  if ((m = c.match(/^(.*?)(?:([가-힣])는|([가-힣]))답니다$/u))) {
    if (m[2]) return m[1] + m[2]; // 먹는답니다
    const x = m[3]; if (!isSyl(x)) return null;
    const p = parts(x);
    if (p.jong === JONG.n) return m[1] + make(p.cho, p.jung); // 된답니다 → 되
    if (/[었았였했됐겠있없]/u.test(x)) return m[1] + x; // 있답니다 → 있
    return null;
  }
  if ((m = c.match(/^(.*[가-힣])습니다$/u))) return m[1];
  if ((m = c.match(/^(.*)([가-힣])니다$/u))) { const p = parts(m[2]); return p.jong === JONG.b ? m[1] + make(p.cho, p.jung) : null; }
  if ((m = c.match(/^(.*[가-힣])는다$/u))) return m[1];
  if ((m = c.match(/^(.*)([가-힣])다$/u))) {
    const x = m[2]; if (!isSyl(x) || NOT_VERB_N.has(x)) return null;
    if (x === '든') return `${m[1]}들`; // 든다(들다: 꺼내든다·만든다)는 ㄹ 탈락
    if (x === '민' && /(?:^|\s|내|떠|들이)$/u.test(m[1])) return `${m[1]}밀`; // 내민다(내밀다)·민다(밀다). 꾸민다는 그대로
    const p = parts(x);
    return p.jong === JONG.n ? m[1] + make(p.cho, p.jung) : null;
  }
  if ((m = c.match(/^(.*[가-힣])으세요$/u))) return m[1];
  if ((m = c.match(/^(.*[가-힣])(?:세요|십시오)$/u))) return m[1];
  return null;
}

/* ---------- 한글 숫자 → 아라비아 ---------- */
const KD = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 륙: 6, 칠: 7, 팔: 8, 구: 9 };
const KU = { 십: 10, 백: 100, 천: 1000 };
export function parseKoreanNumber(text) {
  let total = 0, digit = 0, seen = false;
  for (const ch of String(text || '')) {
    if (KD[ch] != null) { digit = KD[ch]; seen = true; } else if (KU[ch]) { total += (digit || 1) * KU[ch]; digit = 0; seen = true; } else return null;
  }
  return seen ? total + digit : null;
}
const KNUM = '[일이삼사오육륙칠팔구십백천]';
const MARK = '⁣'; // 한글 숫자에서 바꾼 짧은 연도 표시(문장 정리 뒤 지운다)
/** 이천이십칠년 → 2027년, 칠월 중순 → 7월 중순, 십 퍼센트 → 10%, 이십이 년(짧은 연도) → 2022년(표시). */
export function normalizeKoreanNumerals(text) {
  let out = String(text || '');
  out = out.replace(new RegExp(`(?<![가-힣])([이삼]천(?:${KNUM})*)\\s*년`, 'gu'), (m, n) => { const v = parseKoreanNumber(n); return v ? `${v}년` : m; });
  out = out.replace(/(?<![가-힣])([이삼]십[일이삼사오육칠팔구]?)\s*년(?=부터|까지|에|의|\s)/gu, (m, n) => { const v = parseKoreanNumber(n); return v ? `${MARK}${2000 + v}년${MARK}` : m; });
  out = out.replace(/(?<![가-힣])(십일|십이|이|삼|사|오|육|칠|팔|구|시)월(?=\s*(?:초순|중순|하순|초|말|중|[일이삼사오육칠팔구십]+\s*일|\d|의\s|에는?\s))/gu, (m, n) => `${n === '시' ? 10 : parseKoreanNumber(n)}월`);
  out = out.replace(new RegExp(`(\\d{1,2}월)\\s*(${KNUM}+)\\s*일(?![가-힣])`, 'gu'), (m, mo, d) => { const v = parseKoreanNumber(d); return v && v <= 31 ? `${mo} ${v}일` : m; });
  out = out.replace(new RegExp(`(?<![가-힣])(${KNUM}+)\\s*퍼센트`, 'gu'), (m, n) => { const v = parseKoreanNumber(n); return v != null ? `${v}%` : m; });
  out = out.replace(/(\d+)\s*퍼센트/gu, '$1%');
  return out;
}
// 한글 숫자에서 바꾼 짧은 연도는 같은 문장에 괄호 연도(정답)가 있으면 지운다("이십이 년부터 삼십삼 년까지 이어지는 현재 대운 丙戌(2024~2033년)").
export function dropMarkedYears(sentence) {
  let s = String(sentence || '');
  if (!s.includes(MARK)) return s;
  if (/\(\d{4}(?:~\d{4})?년(?:부터)?\)/u.test(s)) {
    s = s.replace(new RegExp(`${MARK}\\d{4}년${MARK}\\s*부터\\s*${MARK}\\d{4}년${MARK}\\s*까지\\s*(?:이어지는\\s*|이어질\\s*)?`, 'gu'), '')
      .replace(new RegExp(`${MARK}\\d{4}년${MARK}\\s*(?:부터|에)\\s*(?:시작될|시작되는|시작하는|올|오는)?\\s*`, 'gu'), '');
  }
  return s.replaceAll(MARK, '');
}

/* ---------- 근거 이름 낭독 재작성 (결함 2) ---------- */
const GRADE = '(평이|주의|경계|위험)';
const PILLAR = '([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])';
const withParticle = (word, p) => word + particleFor(word, p);
export const HEUKWOL_V3_LABEL_SPEECH = Object.freeze([
  // 'N월 핵심 경보 연애(평이) 구간인' → 'N월 연애 흐름', '(위험) 등급' → 'N월 금전 위험 등급', '(위험)이' → 'N월 금전 위험 신호가'
  [new RegExp(`(\\d{1,2})월\\s*핵심\\s*경보\\s*([가-힣·]+)\\(${GRADE}\\)(\\s*등급)?${PARTICLE_RE}`, 'gu'),
    (_, n, d, g, grade, p) => withParticle(g === '평이' ? `${n}월 ${d} 흐름` : `${n}월 ${d} ${g} ${grade ? '등급' : '신호'}`, p)],
  [new RegExp(`(\\d{1,2})월\\s*사주\\s*월운\\s*${PILLAR}${PARTICLE_RE}`, 'gu'), (_, _n, pillar, p) => withParticle(`${pillar}월`, p)],
  [/(\d{1,2})월\s*자미두수\s*(음력\s*\d{1,2}월(?:\(윤달\))?)/gu, '$2'],
  [/(\d{1,2})월(?:\s*\d{1,2}일)?\s*숨\s*돌릴\s*(구간|때)/gu, '숨 돌릴 $2'],
  // 3차 실호출: '질액궁 주성 없음 자리에' → '주성이 비어 있는 질액궁에'
  [/([가-힣]{1,3}궁)\s*주성\s*없음(?:\s*자리)?/gu, '주성이 비어 있는 $1'],
  // '2027~2036년 가장 조심할 해 2031년·2034년·2035년 목록에서 꼽히는 세 해는' → '가장 조심할 세 해인 2031년·2034년·2035년은'
  [new RegExp(`(?:\\d{4}~\\d{4}년\\s*)?가장\\s*조심할\\s*해\\s*((?:\\d{4}년[·,\\s]*)+?)\\s*목록(?:에서|에|상)?\\s*(?:꼽히는|꼽힌|든|나온)?\\s*(?:세\\s*해)?${PARTICLE_RE}`, 'gu'),
    (_, years, p) => withParticle(`가장 조심할 세 해인 ${years.trim().replace(/[·,\s]+$/u, '')}`, p)],
  [/\d{4}~\d{4}년\s*가장\s*조심할\s*해\s*(?:분석|목록)(?:에서|에|상)?/gu, '10년 흐름에서'],
  [/(\d{4})년\s*연간\s*등급과\s*(\d{4})년\s*연간\s*등급/gu, '$1년과 $2년 연간 등급'],
  [/(\d{4})년\s*연간\s*등급(?:에|에서|이|을|으로)?\s*(?:나타나듯|볼\s*수\s*있듯|보이듯|보여\s*주듯|드러나듯|가리키듯)(?:이)?/gu, '$1년 흐름을 보면'],
  [/(등급|신호|흐름|구간|경보)(?:이|가|에|에서|을|를)?\s*(?:나타나듯|볼\s*수\s*있듯|보이듯|보여\s*주듯|드러나듯|가리키듯|가리키는\s*바와\s*같이)(?:이)?/gu, (_, w) => `${withParticle(w, '을')} 보면`],
  // '2027년 한 해를 맡은 질액궁에는 2027년 한 해 화기 거문이 전택궁에' — 운의 중심 자리와 화기 자리를 섞지 않게 나눈다.
  [/(\d{4})년\s*한\s*해를\s*맡은\s*([가-힣]{1,3}궁)(?:에는|에선|에서는)\s*/gu, (_, y, palace) => `${y}년 운의 중심 자리는 ${withParticle(palace, '이고')}, `],
  [/한\s*해를\s*맡은/gu, '운의 중심 자리인'],
  // 같은 연도 반복: '2027년 한 해 동안 2027년 한 해 화기' → '2027년 한 해 화기'
  [/(\d{4})년\s*(?:한\s*해\s*)?(?:동안|에는|에|의)\s*,?\s*\1년\s*/gu, '$1년 '],
  // '2034년과 2035년은 2034년과 2035년 흐름을 보면' → '2034년과 2035년은 흐름을 보면'
  [/((?:\d{4}년\s*(?:과|와|,|·)\s*)+\d{4}년)(은|는|에는)\s*\1\s*/gu, '$1$2 '],
]);
export function rewriteHeukwolLabelSpeech(text) {
  let out = String(text || '');
  for (const [re, to] of HEUKWOL_V3_LABEL_SPEECH) { re.lastIndex = 0; out = out.replace(re, to); }
  // 같은 문장에 이미 쓴 날짜 구간을 근거 이름 뒤 괄호로 한 번 더 읽는 것('3월 1일~6일 동안 … 壬寅월(3월 1일~6일)')은 괄호를 뺀다.
  out = out.split(/(?<=[.!?])\s+/u).map((s) => s.replace(/\((\d{1,2}월\s*\d{1,2}일(?:~(?:\d{1,2}월\s*)?\d{1,2}일)?)\)/gu, (m, range, at) => {
    const rest = s.slice(0, at) + s.slice(at + m.length);
    return rest.replace(/\s/g, '').includes(range.replace(/\s/g, '')) ? '' : m;
  })).join(' ');
  return out;
}

/* ---------- 오탈자 (결함 6) ---------- */
const VERB_I_STEMS = ['높이', '줄이', '늘이', '보이', '쌓이', '놓이', '붙이', '숙이', '기울이', '들이', '속이', '녹이', '끓이', '섞이', '엮이', '묶이', '꺾이', '먹이', '죽이', '쓰이', '바뀌'];
export const HEUKWOL_V3_TYPO_FIXES_2 = Object.freeze([
  // '들이에요'는 대개 복수 명사 + 이에요(시간들이에요)라 동사로 고치지 않는다(3차 실호출 '시간들여요').
  [new RegExp(`(${VERB_I_STEMS.filter((v) => v !== '들이').join('|')})에요`, 'gu'), (_, stem) => haeyoFromStem(stem)],
  [/하지\s*마기(?![가-힣])/gu, '하지 말기'], [/([가-힣](?:운|은|는|던))투(?=로|가|를|에)/gu, '$1 투'],
  [/보예요/gu, '봐요'], [/역연한/gu, '역력한'], [/역연히/gu, '역력히'],
  [/작장(?=을|를|이|은|하|해)/gu, '작성'],
  [/(들어|나|돌아|다가|찾아|넘어|내려|올라|걸어|뛰어)오\s(?=[가-힣])/gu, '$1와 '],
  [/(\d{1,2}일)부턴(?=\s*\d)/gu, '$1부터'], [/부턴(?=\s)/gu, '부터는'],
  // 받침 없는 명사 + 에요 → 예요(시기에요 → 시기예요). '이에요'·'아니에요'는 맞는 말이라 둔다.
  [/([가-힣])에요(?=[\s.!?,]|$)/gu, (m, ch) => (['이', '니'].includes(ch) || batchimOf(ch) !== 'no' || VERB_I_STEMS.some((v) => v.endsWith(ch))) ? m : `${ch}예요`],
]);
export function fixHeukwolTypos2(text) {
  let out = String(text || '');
  for (const [re, to] of HEUKWOL_V3_TYPO_FIXES_2) { re.lastIndex = 0; out = out.replace(re, to); }
  return out;
}

/* ---------- 점검 기준 한 형식 (결함 7) ---------- */
const CHECK_VERB = '(확인|점검|관찰|기록|체크|대조|정리|검토)';
const toNominal = (stem) => (stem.endsWith('하') ? `${stem}기` : `${stem}기`);
function nominalFromBanmal(core) {
  const last = core.slice(-1), head = core.slice(0, -1);
  if (!isSyl(last)) return null;
  if (last === '해') return `${head}하기`;
  if (last === '돼') return `${head}되기`;
  const p = parts(last);
  if (p.jong) return null;
  if (p.jung === J.wo) return `${head + make(p.cho, J.u)}기`;
  if (p.jung === J.wa) return `${head + make(p.cho, J.o)}기`;
  if (p.jung === J.yeo && p.cho !== 11) return `${head + make(p.cho, J.i)}기`;
  if ((last === '어' || last === '아') && isSyl(head.slice(-1)) && parts(head.slice(-1)).jong) return `${head}기`;
  if (p.jung === J.a || p.jung === J.ae) return `${core}기`; // 짜 → 짜기, 내 → 내기
  return null;
}
/** 점검 기준을 '…하기' 한 형식으로. 모르는 꼴은 그대로 둔다(마침표만 뗀다). */
export function normalizeHeukwolCheckpoint(text) {
  const raw = String(text || '').trim();
  let core = raw.replace(/[\s.!?。？！~…]+$/u, '');
  if (!core) return raw;
  let m;
  if (/기$/u.test(core)) return core;
  if ((m = core.match(new RegExp(`^(.*${CHECK_VERB})(?:했|하였)는가$`, 'u')))) return `${m[1]}하기`;
  if ((m = core.match(/^(.*(?:는|ㄴ|은|었는|았는|였는|했는|있는|없는|않는))가$/u))) return `${m[1]}지 확인하기`;
  if ((m = core.match(/^(.*(?:한|운|른|된|인))가$/u))) return `${m[1]}지 확인하기`;
  if ((m = core.match(/^(.*지)\s*여부$/u))) return `${m[1]} 확인하기`;
  if (/(?:는지|은지|인지|ㄴ지|을지|ㄹ지|었는지|았는지|했는지|됐는지)$/u.test(core) || /[가-힣]지$/u.test(core) && /는지|인지|었는지|았는지/u.test(core.slice(-5))) return `${core} 확인하기`;
  if ((m = core.match(/^(.*)([가-힣])\s것$/u))) { const p = parts(m[2]); if (p.jong === JONG.l) return toNominal(m[1] + make(p.cho, p.jung)); }
  if ((m = core.match(/^(.*[가-힣])(?:해요|해)$/u)) && core.endsWith('해요')) return `${core.slice(0, -2)}하기`;
  const stem = stemOfEnding(core);
  if (stem) return toNominal(stem);
  if (/요$/u.test(core)) { const n = nominalFromBanmal(core.slice(0, -1)); if (n) return n; }
  const n = nominalFromBanmal(core);
  return n || core;
}
