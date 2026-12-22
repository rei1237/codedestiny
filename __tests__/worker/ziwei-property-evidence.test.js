/** @jest-environment node */
import { ziweiPropertyLines, isZiweiPropertyQuestion } from '../../worker/lib/ziwei-property-evidence.js';
import { buildZiweiAIPromptWithDomain, classifyQuestionToZiweiDomain } from '../../worker/lib/ziwei-ai-prompt.js';
import { buildZiweiDeepChapterPrompt, ZIWEI_DEEP_CHAPTERS } from '../../worker/lib/ziwei-deep-report-prompt.mjs';
import { __ziweiAiTestUtils as utils } from '../../worker/routes/ziwei-ai.js';
import { calculateZiweiAiChart } from '../../worker/lib/ziwei-ai-chart.js';

const question = '상가가 안 팔려 불안해요. 매도 조건과 계약서에서 무엇을 볼까요?';
const birthInfo = { birthDate:'1990-05-15', birthTime:'10:30', calendarType:'solar', gender:'female' };
const input = {birthInfo, focusArea:'custom', userQuestion:question, topic:'직접 질문'};
const chart = calculateZiweiAiChart(input,{year:2026});
const options = {question,gender:birthInfo.gender,allowAnnual:true};

test('전택 질문에만 적용하고 분쟁의 우선순위와 명시한 주제는 유지한다', () => {
  expect(classifyQuestionToZiweiDomain(question)).toBe('property');
  expect(classifyQuestionToZiweiDomain('임대차 보증금 반환 소송은 어떻게 할까요?')).toBe('lawsuit');
  expect(classifyQuestionToZiweiDomain('올해 문서운은 어떤가요?')).toBe('property');
  expect(isZiweiPropertyQuestion('주식을 매도할까요?')).toBe(false);
  expect(ziweiPropertyLines(chart,{question:'영업직 이직에 관하여'})).toEqual([]);
  const legacy = {palaceStarData:[{palace:'전택궁',stars:[{name:'천부'}],auxStars:[{name:'문창'}]}]};
  const basic = domain => buildZiweiAIPromptWithDomain({question,chartResult:legacy,domain}).generatedPrompt;
  expect(basic('property')).toContain('전택궁 문창');
  expect(basic('property')).toContain('매도는 매수자와 조건 접점, 계약은 문구 합의');
  expect(basic('career')).not.toContain('매도는 매수자와 조건 접점');
});

test('같은 별의 자화기와 유년 화과를 구분하고 자료가 없는 시기는 보류한다', () => {
  const names=['명궁','형제궁','부부궁','자녀궁','재백궁','질액궁','천이궁','노복궁','관록궁','전택궁','복덕궁','부모궁'];
  const palaces=names.map(name=>({name}));
  Object.assign(palaces[9],{mainStars:['무곡'],assistantStars:['문창'],transformations:['화권:무곡'],selfTransformations:['화기:문창','화권:없는별']});
  Object.assign(palaces[5],{assistantStars:['문곡']});
  const fixture={palaces,yearlyLuck:{year:2026,transformations:['화기:천동']},lunar:{year:1990},
    majorLuck:[{startAge:34,endAge:43,palaceName:'관록궁',transformations:['화기:무곡(전택궁)','화기:무곡(형제궁)']}]};
  const text=ziweiPropertyLines(fixture,options).join('\n');
  expect(text).toContain('전택궁 문창·생년 화권:무곡·자화기:문창');
  expect(text).toContain('질액궁 문곡');
  expect(text).toContain('현재 대한 관록궁 화기:무곡(전택궁)');
  expect(text).toContain('2026년 유년 화과:문창(전택궁)');
  expect(text).not.toMatch(/없는별|화기:무곡\(형제궁\)|화기:천동/);
  expect(ziweiPropertyLines(fixture,{...options,gender:''}).join('')).not.toContain('현재 대한');
  expect(ziweiPropertyLines(fixture,{...options,knownTime:false}).join('')).not.toMatch(/2026|문창|무곡/);
  expect(ziweiPropertyLines({},options).join('')).toContain('보류');
  expect(ziweiPropertyLines(chart,options).join('\n').length).toBeLessThan(760);
});

test('결제 후 응답 계약은 그대로 두고 질문 담당 묶음과 심화 서장에만 질문별 근거를 싣는다', () => {
  const before=JSON.stringify(chart);
  const plan=utils.ZIWEI_V2_PLAN;
  for(const group of plan.specs) {
    const prompt=utils.buildSectionGroupPrompt(input,chart,group,plan);
    expect(prompt.includes('매도는 매수자와 조건 접점')).toBe(Boolean(group.questionOwner));
    for(const section of group.sections) expect(prompt).toContain(section);
  }
  const overview=ZIWEI_DEEP_CHAPTERS.find(c=>c.id==='overview');
  const deep=buildZiweiDeepChapterPrompt(chart,birthInfo,overview,{question},'ko',{planVersion:2});
  expect(deep).toContain('현재 대한');
  expect(deep).toContain('2026년 유년');
  expect(deep).toContain('대궁 자녀궁→삼합 형제궁·질액궁');
  expect(JSON.stringify(chart)).toBe(before);
});
