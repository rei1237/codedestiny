// 셸 무료 숙요 화면(본명숙 결과·27숙 도감)이 4판부터 지연 로드하는 한 벌 원고 번들의 진입점(3-3b3).
// scripts/build-saju-natal-core.mjs 가 전역 SukuyoTemperament 로 묶어 js/core/sukuyo-temperament.generated.js 를 만든다.
// 원고는 LLM 상담·본성 심화 4판과 같은 숙요 성향 프로필 2판(worker/lib/trait-profile/sukuyo-profile.js, kb/sukuyo-mansions.js)이다.
// 🔴 화면 원고 표(js/saju-engine-tarot-sukuyo-quantum.js professionalSukuyoTraits·baseData)는 고치지 않는다.
//    extract-saju-section-runtime 이 그 표를 유료 본성 심화 1판에 묶으므로, 고치면 산 사람의 1판 글이 바뀐다.
// 🔴 순수 함수다(DB·LLM·난수·해시 없음). 월숙표로 정한 숙만 받는다 — 달 황경으로 정한 옛 숙이면 null 이고, 화면은 옛 글을 그린다.
import { decideReadingEdition, STATIC_JUDGEMENT_EDITION } from '../consultation/reading-edition.mjs';
import { leadFacts, traitCustomerParagraphs } from '../../worker/lib/trait-profile/frame.js';
import { buildSukuyoTraitProfileV2 } from '../../worker/lib/trait-profile/sukuyo-profile.js';
import { LUNAR_TABLE_RULE } from '../../worker/lib/sukuyo-lunar-table.js';

/** 저장본 없이 매번 다시 그리는 무료 화면이라 시각으로 판을 고른다(3-1b·3-1c 와 같은 규칙). */
export function temperamentEditionLive(now = Date.now()) {
  return decideReadingEdition([now]) >= STATIC_JUDGEMENT_EDITION;
}

const MANSION_HAN = '角亢氐房心尾箕斗女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫';
const MANSION_KO = ['각', '항', '저', '방', '심', '미', '기', '두', '여', '허', '위', '실', '벽', '규', '루', '위', '묘', '필', '자', '삼', '정', '귀', '류', '성', '장', '익', '진'];

// 원고의 약점 문장은 장점 뒤에 이어 읽도록 이음말로 시작하기도 한다. 따로 한 칸에 놓을 때는 떼어 낸다.
const bare = (line) => String(line).replace(/^(?:대신|하지만|그런데|다만|그러면서도) /u, '');

const copula = (word) => {
  const code = String(word).charCodeAt(String(word).length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 ? '이에요' : '예요';
};

function profileOf({ index, lunarMonth, lunarDay, isLeapMonth, weekday }) {
  if (!Number.isInteger(index) || index < 0 || index > 26) return null;
  return buildSukuyoTraitProfileV2({
    rule: LUNAR_TABLE_RULE, index, name: MANSION_KO[index], mansionCh: MANSION_HAN[index],
    lunarMonth, lunarDay, isLeapMonth: Boolean(isLeapMonth), weekday: Number.isInteger(weekday) ? weekday : undefined,
  });
}

/**
 * 셸 화면 원고와 같은 칸 이름(desc·core·hidden·karma·love·social·work·wealth·advice·mantra)으로 한 벌 원고를 낸다.
 * 화면 렌더러와 대시보드는 칸 이름만 보고 그리므로, 이 칸들을 sData.traits 자리에 넣으면 같은 화면에 새 글이 나온다.
 *  - 본문(나의 숙 해석)에는 core·love·social·work·wealth·advice 가 나온다. core 는 대표 성향의 장면·오해·속마음·바탕과 장점·약점이다.
 *  - hidden·karma 는 대시보드(달의 기질·관계 성향·피하면 좋은 행동)만 쓰고 본문에 같은 문장을 두지 않는다
 *    (scripts/verify-sukuyo-reading-house.mjs 가 본문에 hidden·karma·mantra 문장이 있으면 실패시킨다). hidden 은 본문에 쓰지 않은 성향(숙 분류)의 약점이다.
 *  - mantra 는 비운다(옛 주문 문장이 오독을 담고 있었다. 화면은 공용 기본 문장을 쓴다). health·timing(유료 본성 심화 1판 칸)은 싣지 않는다.
 * @returns {null | { label: string, evidence: string[], kbVersion: string, traits: Record<string,string> }}
 */
function shellTraits(profile) {
  if (!profile?.headline) return null;
  const head = profile.headline;
  const [open, balance, second] = traitCustomerParagraphs(profile);
  if (!open || !balance) return null;
  const help = head.help.join(' ');
  // 둘째 문단은 장점 → 약점 → 도움이다. 도움은 '오늘의 작은 실천' 칸에 따로 두므로 성격 칸에는 장점·약점까지만 싣는다.
  const merit = balance.endsWith(help) ? balance.slice(0, balance.length - help.length).trim() : balance;
  // 둘째 문단은 가까운 사이에서 나오는 얼굴(칠요)일 때만 '인연을 이어가는 방식' 칸에 둔다. 칠요를 모르는 도감은 숙 분류 문단이라 성격 칸에 붙인다.
  const lead = leadFacts(profile);
  const close = lead[1]?.place === 'close';
  const unused = profile.facts.find((fact) => !lead.includes(fact));
  const topic = (key, part) => String(head.topics[key]?.[part] || '');
  return {
    label: head.label,
    kbVersion: profile.kbVersion,
    evidence: [head.evidence, ...profile.facts.slice(1, 3).map((fact) => fact.evidence)],
    traits: {
      desc: `${head.label}${copula(head.label)}.`,
      core: [open, merit, close ? '' : second].filter(Boolean).join(' '),
      hidden: unused ? unused.weakness.map(bare).join(' ') : '',
      karma: topic('love', 'help'),
      love: topic('love', 'line'),
      social: close && second ? second : '',
      work: [topic('work', 'line'), topic('work', 'help')].filter(Boolean).join(' '),
      wealth: [topic('money', 'line'), topic('money', 'help')].filter(Boolean).join(' '),
      advice: help,
      mantra: '',
    },
  };
}

/**
 * 본명숙 결과(화면의 lunarObj: rule·mansionIdx·weekday·lunarTable). 월숙표 결과가 아니면 null.
 * @param {{rule?:string, mansionIdx?:number, weekday?:number, lunarTable?:{lunarMonth:number, lunarDay:number, isLeapMonth?:boolean}}} lunarObj
 */
export function natalShellTraits(lunarObj) {
  if (!lunarObj || lunarObj.rule !== LUNAR_TABLE_RULE || !lunarObj.lunarTable) return null;
  const { lunarMonth, lunarDay, isLeapMonth } = lunarObj.lunarTable;
  if (!Number.isInteger(lunarMonth) || !Number.isInteger(lunarDay)) return null;
  return shellTraits(profileOf({ index: lunarObj.mansionIdx, lunarMonth, lunarDay, isLeapMonth, weekday: lunarObj.weekday }));
}

/** 27숙 도감처럼 숙 번호(0~26)만 있을 때. 음력 날짜·칠요는 모른다. */
export function mansionShellTraits(index) {
  return shellTraits(profileOf({ index }));
}
