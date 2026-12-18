// 사주 대표 성향(일간 × 태어난 달) 한 문단. 브라우저가 직접 그리는 무료 화면(/saju/free 등)용 가벼운 판이다.
// 서버 화면과 LLM 상담은 ./temperament-summary.mjs(성향 프로필 2판 전체)를 쓴다. 이 파일의 문단은 그쪽 compact 문단과 글자까지 같다
// (__tests__/ui/saju-temperament-summary.test.mjs 가 무작위 명식으로 대조한다).
// 🔴 원고 표(일간 × 태어난 달)와 문장 틀만 가져온다. 프로필 계산·프롬프트·가격표를 끌어오지 않는다(브라우저 묶음 크기).
import { traitCustomerParagraphs, traitFact } from '../../worker/lib/trait-profile/frame.js';
import { MONTH_CELLS_A } from '../../worker/lib/trait-profile/kb/saju-month-a.js';
import { MONTH_CELLS_B } from '../../worker/lib/trait-profile/kb/saju-month-b.js';

const MONTH_ORDER = [...'寅卯辰巳午未申酉戌亥子丑'];
const STEM_HAN = Object.freeze({ 갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊', 기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸' });
const BRANCH_HAN = Object.freeze({ 자: '子', 축: '丑', 인: '寅', 묘: '卯', 진: '辰', 사: '巳', 오: '午', 미: '未', 신: '申', 유: '酉', 술: '戌', 해: '亥' });

/** 일간 × 태어난 달 원고 한 칸을 성향 사실로. saju-profile.js candidatesFor 의 1번 사실과 같은 값이다(주제 문장은 빼고). */
export function monthTraitFact(dayStem, monthBranch) {
  const stem = STEM_HAN[dayStem] || dayStem;
  const month = BRANCH_HAN[monthBranch] || monthBranch;
  const row = (MONTH_CELLS_A[stem] || MONTH_CELLS_B[stem])?.[MONTH_ORDER.indexOf(month)];
  if (!row) return null;
  const [label, axes, scene, misread, need, root, strength, weakness, help] = row;
  return traitFact({ key: `month:${stem}${month}`, layer: '일간×월지', label, evidence: `${stem} 일간이 ${month}월에 태어남`, weight: 100, axes, place: 'usual',
    scene, misread, need, root, strength, weakness, help });
}

const LEAD = /^(?:대신|그런데|그래서|하지만)\s+/u;
/**
 * 대표 성향을 화면 자리마다 나눠 쓸 조각. open 은 장면·오해·속마음·뿌리 문단이고, 장점·약점·도움 행동은 한 문장씩이다.
 * 한 화면에 open 과 한 문장들을 함께 써도 같은 말이 겹치지 않는다(고정 문구 화면이 자리를 나눠 쓴다. 3-1b 수호령).
 * @param {{ dayStem: string, monthBranch: string, speech?: 'haeyo'|'hae' }} input
 * @returns {null | { label: string, evidence: string, scene: string, open: string, strength: string, weakness: string, help: string }}
 */
export function buildTemperamentParts({ dayStem, monthBranch, speech = 'haeyo' } = {}) {
  try {
    const fact = monthTraitFact(dayStem, monthBranch);
    if (!fact) return null;
    const [open] = traitCustomerParagraphs({ system: 'saju', headline: fact, facts: [fact], tensions: [] }, { facts: [{ ...fact, strength: [], weakness: [], help: [] }], speech, compact: true });
    const one = (list) => String(list?.[0] || '').replace(LEAD, '');
    if (!open || !fact.scene?.[0]) return null;
    return { label: fact.label, evidence: fact.evidence, scene: fact.scene[0], open, strength: one(fact.strength), weakness: one(fact.weakness), help: one(fact.help) };
  } catch {
    return null;
  }
}

/**
 * @param {{ dayStem: string, monthBranch: string, speech?: 'haeyo'|'hae' }} input 한자('庚','巳')나 한글('경','사')
 * @returns {null | { label: string, evidence: string, paragraph: string }}
 */
export function buildTemperamentHeadline({ dayStem, monthBranch, speech = 'haeyo' } = {}) {
  try {
    const fact = monthTraitFact(dayStem, monthBranch);
    if (!fact) return null;
    const [paragraph] = traitCustomerParagraphs({ system: 'saju', headline: fact, facts: [fact], tensions: [] }, { facts: [fact], speech, compact: true });
    return paragraph ? { label: fact.label, evidence: fact.evidence, paragraph } : null;
  } catch {
    return null;
  }
}
