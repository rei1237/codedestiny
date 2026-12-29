import {episodeGuides} from '../brand/episode-guides.mjs';
import {AURA_CHAPTERS} from '../lifestyle/yeoni-aura-chapters.mjs';
import {directPrompts,educationNotes} from '../marketing/direct-detail.mjs';
import {questionLead} from '../../app/fortune-chat/question/intro-copy.mjs';

export const directDetailFields = Object.create(null);
function add(serviceId,id,label,base,max=220) {
  const page=serviceId==='yeoni-question'?'/fortune-chat/question/':'/'+serviceId+'/';
  directDetailFields['detail.'+serviceId+'.'+id]={type:'text',serviceId,page,label,base,max};
}
add('yeoni-question','intro','연이의 한 질문 상담 / 소개',questionLead,100);
for(const [slug,prompt] of Object.entries(directPrompts)){
  const episode=episodeGuides[slug];
  const prefix=slug==='neo-education'?'네오의 별빛 진로 지도 / ':'연이의 아우라 사진관 / ';
  add(slug,'concern',prefix+'고민 제목',prompt.concern,84);
  add(slug,'reason',prefix+'상담 소개',prompt.reason);
  for(const point of episode.points){
    add(slug,'point.'+point.cut+'.title',prefix+point.title+' 제목',point.title,70);
    add(slug,'point.'+point.cut+'.body',prefix+point.title+' 설명',point.description);
  }
  const notes=slug==='neo-education'?Object.entries(educationNotes):AURA_CHAPTERS.map(({id,note})=>[id,note]);
  for(const [i,[id,note]] of notes.entries()) add(slug,'chapter.'+id+'.body',prefix+(i+1)+'장 소개',note);
}
