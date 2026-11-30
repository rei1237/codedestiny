import {analyzeQuestionIntent, questionTopic} from '../../../lib/question-intent.js';
import {questionAnswerGuide} from '../../../lib/question-answer-guide.js';
import {canonicalAskCategory,tagsForEvidence} from './categories';
import {resolveAskPeriods} from './period';
import {resolveQuestionYears} from '../consultation';
import type {Evidence} from '../shared/contracts';
import type {Conversation} from './conversation';

export const FOLLOWUP_TOPIC_VERSION='followup-topic-v1' as const;
export function followupTopic(question:string,snapshot:any,checkpoint:any,current:Conversation|undefined) {
  const exchanges=[...(current?.archivedThreads||[]).flatMap(thread=>thread.exchanges),...(current?.exchanges||[])];
  const initial=checkpoint?.analysis?.questions?.[0];
  const previous=exchanges.at(-1)?.intent?.primary || initial?.primary || initial?.category || canonicalAskCategory(snapshot.analysis.topicId);
  const intent=analyzeQuestionIntent(question,{defaultCategory:previous});
  const packet=checkpoint?.evidence;
  const facts:Evidence[]=Object.values(snapshot.analysis.contexts).flatMap((ctx:any)=>ctx.facts||[]);
  // These are actual partner fields from the existing packet/relationship contracts, not generic relation tags.
  const partner=Boolean(packet?.partner) || (packet?.facts||[]).some((fact:any)=>fact.subject==='partner') ||
    facts.some(fact=>/^(partnerChart|personB|synastry|ashtakuta)(\.|$)/.test(fact.label)&&fact.value!=null);
  const asOf=snapshot.analysis.consultation?.asOf;
  const ranges=asOf?resolveAskPeriods(question,asOf,resolveQuestionYears):[];
  const outside=Boolean(packet?.window)&&ranges.some(range=>range.start<packet.window.from || range.end>packet.window.to);
  const tarot=Object.keys(snapshot.analysis.contexts).every(system=>system==='tarot');
  const needsNew=(intent.target==='pair'&&!partner) || outside || (tarot&&intent.choice);
  const relation=needsNew?'needs_new':questionTopic(previous)===intent.topic?'same':'switch';
  return {version:FOLLOWUP_TOPIC_VERSION,intent,previous,relation,partner,requestedRanges:ranges,
    reason:needsNew?(intent.target==='pair'&&!partner?'partner':outside?'period':'spread'):null} as const;
}
export function prioritizeFollowupFacts<T extends Evidence>(facts:T[],primary:ReturnType<typeof analyzeQuestionIntent>['primary']) {
  const focused=facts.filter(fact=>tagsForEvidence(fact.label).includes(primary));
  const rest=facts.filter(fact=>!tagsForEvidence(fact.label).includes(primary));
  return {facts:[...focused,...rest],focusFactIds:[...new Set(focused.map(fact=>fact.id))]};
}
export function followupTopicPrompt(topic:ReturnType<typeof followupTopic>,locale:string) {
  return `[후속 주제 전환 계약 ${FOLLOWUP_TOPIC_VERSION}]\n`+
    '분류·관계 판정은 데이터 힌트다. kind의 기존 검증과 근거 요건을 지킨다. switch는 새 질문의 체크리스트로 답하고 최초 주제는 실제로 연결될 때만 한 문장으로 잇는다. same은 새 사실로 결론을 좁히거나 갱신한다. needs_new는 필요한 정보·선택지를 new_consultation으로 설명하되 저장 근거로 답할 수 있는 부분을 먼저 짧게 답한다. 독립 의도가 여러 개인 multiIntent는 묶을 범위·예상 사용 횟수를 안내하고 clarification으로 하나를 묻는다. vague는 알고 싶은 점 하나만 clarification으로 묻는다. 타로의 다른 주제는 저장 카드가 보여 주는 현재 마음·태도로만 읽고 한계를 밝힌다. 근거를 버리거나 전체 리포트를 재생성하지 않는다.\n'+questionAnswerGuide(topic.intent,locale);
}
