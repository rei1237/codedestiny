// The live editor is path-scoped. Distinguish query-driven readings by a stable domain/kind key as well.
import {readingIntros, readingGuideIntros, readingTopics, topicSamples, concernIntros, skyIntros} from '../../app/yeongnyangi/_lib/reading-intros.mjs';

import {directedQuestions, questionIntro} from '../../app/yeongnyangi/_lib/question-intros.mjs';

export const catDetailFields = {};
const labels = {title:'제목', intro:'소개', cta:'시작 버튼', question:'예시 질문', example:'예문', faq:'자주 묻는 질문', answer:'안내'};
const maxLengths = {title:80, intro:220, cta:40, question:120, example:500, faq:100, answer:280};
const entry = '/yeongnyangi/fortune/';
function register(id, name, copy, page = entry) {
  for (const [slot, base] of Object.entries(copy)) {
    catDetailFields['detail.cat.'+id+'.'+slot] = {
      type:'text', page, serviceId:'yeongnyangi', label:'영냥이 '+name+' / '+labels[slot], base, max:maxLengths[slot],
    };
  }
}
const names = {saju:'사주', ziwei:'자미두수', sukuyo:'숙요점', vedic:'베다점', astrology:'서양 점성술', tarot:'타로',
  'fusion-saju-ziwei':'사주·자미두수', 'fusion-sukuyo-vedic':'숙요·베다점', 'fusion-astrology-tarot':'점성술·타로', 'fusion-all':'종합 해석'};
for (const [id, copy] of Object.entries(readingIntros)) {
  register(id,names[id],copy);
  if (!id.startsWith('fusion-')) {
    const {title,intro,cta,faq,answer}=readingGuideIntros[id];
    register('guide.'+id,names[id]+' 안내',{title,intro,cta,faq,answer},'/yeongnyangi/readings/'+id+'/');
  }
}
for (const [id, [title, intro]] of Object.entries(readingTopics)) {
  const [question,example]=topicSamples[id];
  register(id,names[id.split('-')[0]]+' · '+title.replace(/\s+/g,' '),{title,intro,question,example});
}
for (const [id, copy] of Object.entries(concernIntros)) {
  register('concern.'+id,id==='timing'?'시기와 선택':'일과 돈',copy,'/yeongnyangi/consult/'+id+'/');
}
for (const [id,copy] of Object.entries(skyIntros)) register(id,id==='horary'?'호라리':'신점',copy);
register('question','질문 상담',questionIntro);
for (const [id,copy] of Object.entries(directedQuestions)) register('question.'+id,names[id]+' 질문 상담',copy);
