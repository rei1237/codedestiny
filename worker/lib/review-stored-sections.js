import { sourceCondition } from './record-library.js';
import * as models from './models.js';
import { privateReviewPaths } from './result-review-privacy.js';
import { SAJU_COMPAT_PREMIUM_GROUPS, SAJU_COMPAT_PREMIUM_ACCEPT_RATIO, SAJU_COMPAT_PREMIUM_GROUP_MIN_CHARS } from './saju-compat-premium-prompt.js';

// Explicit fields only. Raw documents, arbitrary nested report keys and customer
// messages never become chapters. For structured replies only the stored display
// sections are accepted. Unknown versions stay hidden.
const answers = ['astrology','vedic','ziwei','sukuyo-compat'];
const formats = {
  'saju-compat-premium':['result.chapters','result.summaryTitle','result.oneLine','result.finalMessage','result.actionTips'],
  'love-secret':['llmMeta.sections','strategy'],
  karma:['chapters','finalLetter'],
  'ziwei-deep':['chapters'],
  nakshatra:['sections'],
  'human-design':['sections'],
  compass:['sections'],
  relationship:['sections','finalMessage'],
  tea:['result.sections','result.honeyLetter'],
  ...Object.fromEntries(answers.map(id=>[id,['messages.role','messages.content']]))
};
export const extendedFormat = key => Object.hasOwn(formats,key);

function chapter(title, ...values) {
  const paragraphs = values.flat().filter(v=>v != null && v !== '');
  if (typeof title !== 'string' || !paragraphs.length || paragraphs.some(v=>typeof v !== 'string' || !v.trim())) throw Error();
  return {title,paragraphs};
}
function sections(rows) {
  if (!Array.isArray(rows) || !rows.length) throw Error();
  return rows.map(r=>{
    if (r.ok === false || r.truncated || r.provider === 'fallback') throw Error();
    return chapter(r.title || r.label || r.heading || '',r.body || r.content || r.text);
  });
}

export function storedSections(key,row) {
  try {
    if (answers.includes(key)) {
      const replies = row.messages.filter(r=>r.role === 'assistant');
      return replies.flatMap(r=>{
        if (typeof r.content !== 'string') throw Error();
        if (!/^\s*[{[]/.test(r.content)) return chapter('',r.content);
        const parsed = JSON.parse(r.content);
        const entries = parsed.sections;
        return sections(Array.isArray(entries) ? entries : Object.values(entries));
      });
    }
    if (key === 'saju-compat-premium') {
      const result = row.result;
      const parts = SAJU_COMPAT_PREMIUM_GROUPS.map(group=>{
        const item = result.chapters.find(c=>c.key === group.key);
        return chapter(item.label,sections(item.sections).flatMap(section=>[section.title,...section.paragraphs]).filter(Boolean));
      });
      if (result.oneLine) parts.unshift(chapter(result.summaryTitle || '',result.oneLine));
      if (result.finalMessage) parts.push(chapter('',result.actionTips,result.finalMessage));
      return parts;
    }
    if (key === 'karma') {
      const parts = [...row.chapters].sort((a,b)=>a.order-b.order).map(c=>chapter(c.title,c.summary,c.content,c.keyTakeaways));
      if (row.finalLetter) parts.push(chapter('',row.finalLetter));
      return parts;
    }
    if (key === 'love-secret') return sections(row.llmMeta.sections);
    if (key === 'tea') {
      const parts = sections(row.result.sections);
      if (row.result.honeyLetter) parts.push(chapter('',row.result.honeyLetter));
      return parts;
    }
    if (key === 'ziwei-deep') return sections(row.chapters);
    const parts = sections(row.sections);
    if (row.finalMessage) parts.push(chapter('',row.finalMessage));
    return parts;
  } catch { return null; }
}

export function addFormatChecks(source,checks,chapters) {
  if (source?.id !== 'saju-compat-premium') return checks;
  return checks.map((check,i)=>{
    const length = chapters[i]?.paragraphs.join('').replace(/\s/g,'').length || 0;
    const min = SAJU_COMPAT_PREMIUM_GROUP_MIN_CHARS * SAJU_COMPAT_PREMIUM_ACCEPT_RATIO;
    if (check.status === '정상' && length > 0 && length < min && SAJU_COMPAT_PREMIUM_GROUPS.some(g=>g.label===check.title))
      return {...check,status:'확인 필요',issues:['상담 구성에 비해 짧은 장']};
    return check;
  });
}

export async function readStoredSections(db,m) {
  const {source,row} = m;
  if (!extendedFormat(source.id) || !row?.updatedAt) return null;
  const col = db.collection(source.collection || models[source.model].collection.collectionName);
  const people = ['myInfo','personA','personB','self','partner','partnerBirthInfo','targetInfo'];
  const profile = people.flatMap(root=>['name','nickname','birthDate','birthTime','birthPlace.name','phone','email'].map(k=>root+'.'+k));
  const paths = [...privateReviewPaths,...profile,...formats[source.id],'question','userQuestion','locale','llmMeta.locale','llmMeta.input.locale'];
  const stored = await col.findOne({$and:[sourceCondition(source),{_id:row._id,userId:row.userId,updatedAt:row.updatedAt,
    status:'completed',deletedAt:null,revokedAt:null,refundStatus:{$nin:['refunded','pending']},'llmMeta.deliveryRefund':null}]},
    {projection:Object.fromEntries(paths.map(path=>[path,1])),maxTimeMS:3500});
  if (!stored) return null;
  stored.birthInfo ||= stored.myInfo || stored.personA || stored.self || stored.targetInfo;
  stored.partnerInfo ||= stored.personB || stored.partner || stored.partnerBirthInfo;
  const questions = [stored.userQuestion,stored.question,...(stored.messages || []).filter(r=>r.role==='user').map(r=>r.content)].filter(Boolean);
  stored.consultation = {...stored.consultation,questions:[...(stored.consultation?.questions || []),...questions]};
  return {row:stored,chapters:storedSections(source.id,stored)};
}
