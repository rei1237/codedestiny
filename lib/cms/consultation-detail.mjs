import { editions } from '../marketing/consultation-editions.mjs';

import { liveFields } from './live-registry.mjs';
import { episodeGuides } from '../brand/episode-guides.mjs';
import { storyPrompts, conceptPrompts } from '../marketing/story-prompts.mjs';
import conceptLocale from '../../public/i18n/ko/concept.json' with {type:'json'};

const productLabels={
  'new-year-2027':'2027 신년운세', 'saju-reading':'내 사주 풀이', 'saju-question':'고민 하나 사주로 물어보기',
  'tarot-three':'찻집 타로', 'love-now':'연애운', 'love-pattern':'인연의 서 개인판', compatibility:'두 사람 궁합',
  'life-golden-map':'인생 황금기 지도', 'year-caution':'흑월', 'six-arts-fusion':'6가지 점술 종합 풀이',
  'neo-direct-strategy':'네오의 팩폭 전략실', 'baby-naming':'아이 이름 짓기',
};
const fields = Object.create(null);
const labels = {
  title:'첫 질문', intro:'상담 소개', cta:'시작 버튼', concern:'고민 제목', reason:'상황 설명',
  voice:'풀이 방식', question:'자주 묻는 질문', answer:'답변',
};
function add(slug, id, label, base, max=220) {
  const key = 'detail.'+slug+'.'+id;
  if (!base || fields[key]) throw new Error('Invalid consultation copy: '+key);
  const name = productLabels[slug] || liveFields['episode.'+slug+'.name']?.base || conceptLocale.concept[conceptPrompts[slug]?.[0]]?.name || slug;
  fields[key] = { type:'text', label:name+' / '+label, base, max, page:'/consultations/'+slug+'/', serviceId:slug };
}
for (const [slug, copy] of Object.entries(editions)) {
  for (const [id, label] of Object.entries(labels)) add(slug,id,label,copy[id],id==='cta'?36:id==='title'?64:220);
  for (const [id,[title,body]] of Object.entries(copy.chapters)) {
    add(slug,'chapter.'+id+'.title',title+' · 제목', title, 70);
    add(slug,'chapter.'+id+'.body',title+' · 설명',body);
  }
}
for(const [slug,[concern,reason,cta]] of Object.entries(storyPrompts)){
  add(slug,'concern','고민 제목',concern,84);
  add(slug,'reason','상황 설명',reason);
  add(slug,'cta','시작 버튼',cta,36);
  for(const {cut,title,description} of episodeGuides[slug].points){
    add(slug,'point.'+cut+'.title',title+' · 제목',title,70);
    add(slug,'point.'+cut+'.body',title+' · 설명',description);
  }
}
for(const [slug,[namespace,title,intro,cta,question,answer]] of Object.entries(conceptPrompts)){
  const book=conceptLocale.concept[namespace];
  const parts={title,intro,cta,question,answer};
  for(const [id,base] of Object.entries(parts)) add(slug,id,labels[id],base,id==='cta'?36:220);
  for (const [id,part] of Object.entries(book)) {
    if (/^c[0-9]+$/.test(id)) add(slug,id+'.title',part.title+' · 제목',part.title,96);
    if (/^fit[0-9]+$/.test(id)) add(slug,id,'추천 상황',part,130);
  }
}
export const consultationDetailFields = Object.freeze(fields);
