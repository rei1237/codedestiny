// Server-only catalogue. The review endpoint returns registered phrases, never customer text.
import { archiveCopy } from './archive-copy.generated.mjs';
import { CASE_COPY_KO, METHOD_COPY_KO, NARRATOR_COPY_KO, REMEDY_INTRO_KO } from '../saju/remedy/copy.ko.mjs';

export const archiveGroups = {
  saju: ['사주 라이트 궁합', 'saju-compat-light'],
  astro: ['점성술 궁합', 'astro-synastry', 'astro-direct-synastry'],
  ziwei: ['자미두수 궁합', 'ziwei-compatibility'],
  compass: ['운명의 나침반', 'destiny-compass-crossroads', 'destiny-compass-future-sim', 'destiny-compass-life-voyage'],
  mayi: ['마의상법 심층 관상', 'physiognomy-mayi-deep'],
  sukuyo: ['숙요 궁합', 'sukuyo-compatibility', 'sukuyo-compatibility-precision'],
  nature: ['숙요 본성 심화', 'sukuyo-nature-deep-dive'],
  extreme: ['숙요 극T', 'sukuyo-extreme-t-relationship'],
};
const fields = Object.create(null);
for (const [group,rows] of Object.entries(archiveCopy)) {
  const [name,serviceId] = archiveGroups[group];
  rows.forEach(([id,base],i) => {
    fields['archive.'+group+'.'+id] = Object.freeze({
      base, serviceId, archiveOnly:true, type:'text', page:'/records/view/',
      label:name+' / 보관함 해석 '+(i+1), max:Math.max(200,base.length*2),
    });
  });
}

function remedy(key,label,base) {
  fields['remedy.'+key] = Object.freeze({
    base, serviceId:'remedy', type:'text', page:'/records/view/', literal:false,
    pages:['/records/view/','/new-year-ai-consultation/','/ziwei-ai/','/heukwol/','/fortune-tea-house/','/today/'],
    label:'액땜 카드 / '+label,
    max: Math.max(55,base.length*2),
  });
}
remedy('intro','첫 안내',REMEDY_INTRO_KO.text);
for (const [id,row] of Object.entries(CASE_COPY_KO)) {
  remedy('case.'+id+'.title',row.title+' / 제목',row.title);
  remedy('case.'+id+'.topic',row.title+' / 주제',row.topic);
}
for (const [id,row] of Object.entries(METHOD_COPY_KO)) {
  remedy('method.'+id+'.title',row.title+' / 제목',row.title);
  remedy('method.'+id+'.text',row.title+' / 방법',row.text);
  for (const [el,text] of Object.entries(row.textByEl||{})) {
    remedy('method.'+id+'.'+el,row.title+' / 오행별 방법 '+el,text);
  }
}
for (const [id,row] of Object.entries(NARRATOR_COPY_KO)) {
  remedy('narrator.'+id+'.frame',row.name+' / 말풍선',row.frame);
  row.closings.forEach((text,index)=>remedy('narrator.'+id+'.'+index,row.name+' / 맺음말 '+(index+1),text));
}
export const archiveFields = Object.freeze(fields);
