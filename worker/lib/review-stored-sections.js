import { buildHumanDesignReportPlan, describeChartId } from '../../lib/human-design/report-plan.js';
import { HD_REPORT_SECTIONS, HD_REPORT_VERSION } from './human-design-report-contract.js';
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
  'human-design':['contractVersion','basis.chart.birthInput.birthDate','basis.chart.birthInput.birthTime',
    'basis.allowed.all',...['key','order','status','title','body','subsections.id','subsections.title','subsections.body',
      'keyPoints','evidence','ok','truncated','provider'].map(key=>'sections.'+key)],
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

// Same narrative order as the customer web/PDF reader, without the private chart, tables or prompts.
// Only contract identifiers are translated here. Free prose still passes through the usual privacy gate.
const topicLabels = {love:'연애',communication:'소통',social:'사회생활',career:'직업',money:'돈',growth:'성장',decision:'의사결정'};
function humanDesignChapters(row) {
  const birth = row.basis?.chart?.birthInput;
  if (row.contractVersion!==HD_REPORT_VERSION || !row.locale || !Array.isArray(row.sections) ||
      !Array.isArray(row.basis?.allowed?.all) || !/^\d{4}-\d{2}-\d{2}$/.test(birth?.birthDate) ||
      !/^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(birth?.birthTime)) return null;
  if (typeof birth.birthDate!=='string' || typeof birth.birthTime!=='string' || !row.basis.allowed.all.length) return null;
  const allowed = new Set(row.basis.allowed.all);
  const seen = new Set();
  const text = value => typeof value==='string' && value.trim().length>0;
  const fixedTopic = (spec,id) => typeof id==='string' && id.startsWith('topic:') && spec.fixedSubsections?.includes(id.slice(6));
  const validId = id => typeof id==='string' && allowed.has(id) &&
    /^(?:center:[A-Z_]+|planet:[A-Za-z]+:(?:personality|design)|gate:[1-9]\d?|channel:[1-9]\d?-[1-9]\d?)$/.test(id);
  const chapters = row.sections.filter(section=>['ok','degraded'].includes(section.status)).map(section=>{
    const spec = HD_REPORT_SECTIONS.find(s=>s.key===section.key);
    if (!spec || spec.order!==section.order || seen.has(section.key) || section.ok===false || section.truncated ||
        section.provider==='fallback' || !text(section.title) || !text(section.body) ||
        !(section.keyPoints ?? []).every(text) || !(section.evidence ?? []).every(id=>validId(id) || fixedTopic(spec,id))) throw Error();
    seen.add(section.key);
    const title = row.locale==='ko' && spec.key==='conditioningShadow' && section.title==='조건화와 그림자 패턴'
      ? '조건화 · 그림자 패턴' : section.title;
    const subsections = (section.subsections ?? []).map(sub=>{
      if (!text(sub.id) || typeof sub.body!=='string' || (sub.title!=null && typeof sub.title!=='string')) throw Error();
      const topic = sub.id.startsWith('topic:') ? sub.id.slice(6) : '';
      if (!fixedTopic(spec,sub.id) && !validId(sub.id)) throw Error();
      // Deduplication can leave a blank body. The customer reader skips it, including its title.
      if (!text(sub.body)) return null;
      if (row.locale!=='ko' || (sub.title && sub.title!==sub.id)) return sub;
      return {...sub,title:topic ? topicLabels[topic] : sub.id==='center:G' ? '지 센터' : sub.title};
    }).filter(Boolean);
    return {...section,title,subsections};
  });
  if (!chapters.length) return null;
  const plan = buildHumanDesignReportPlan({locale:row.locale,sections:chapters},{});
  return plan.chapters.map(c=>{
    const lines = [];
    for (const block of c.blocks) {
      if (['lead','paragraph','quote','heading'].includes(block.kind)) lines.push(block.text);
      if (['insight','steps','summary'].includes(block.kind))
        lines.push(block.title,...block.items.map(item=>block.kind==='steps' ? item.text : item));
      if (block.kind==='bullets') {
        const section = chapters.find(s=>s.key===c.key);
        lines.push(block.title,...block.items.map((label,i)=>{
          const id = section.evidence[i];
          if (row.locale!=='ko' || label!==describeChartId(id,'ko')) return label;
          if (id==='center:G') return '지 센터';
          return id.startsWith('topic:') ? topicLabels[id.slice(6)] : label;
        }));
      }
    }
    return chapter(c.title,lines);
  });
}

export function storedSections(key,row) {
  try {
    if (key==='human-design') return humanDesignChapters(row);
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

export function addFormatChecks(source,checks,chapters,emptySubsections=0) {
  if (source?.id==='human-design' && emptySubsections>0) {
    checks = [...checks,{title:'하위 설명',status:'확인 필요',
      issues:['고객 화면에서 본문이 비어 생략된 하위 설명이 '+emptySubsections+'개 있습니다.']}];
  }
  if (source?.id==='human-design' && chapters.length<HD_REPORT_SECTIONS.length) {
    return [...checks,{title:'상담 구성',status:'확인 필요',
      issues:[HD_REPORT_SECTIONS.length+'개 장 중 고객에게 표시되는 본문은 '+chapters.length+'개입니다.']}];
  }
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
  const humanDesign = source.id==='human-design';
  if (humanDesign && (!row._id || !row.id || !row.userId)) return null;
  const col = db.collection(source.collection || models[source.model].collection.collectionName);
  const people = ['myInfo','personA','personB','self','partner','partnerBirthInfo','targetInfo'];
  const profile = people.flatMap(root=>['name','nickname','birthDate','birthTime','birthPlace.name','phone','email'].map(k=>root+'.'+k));
  const paths = [...privateReviewPaths,...profile,...formats[source.id],'question','userQuestion','locale','llmMeta.locale','llmMeta.input.locale'];
  const stored = await col.findOne({$and:[sourceCondition(source),{_id:row._id,userId:row.userId,updatedAt:row.updatedAt,...(humanDesign ? {id:row.id} : {}),
    status:'completed',deletedAt:null,revokedAt:null,refundStatus:{$nin:['refunded','pending']},'llmMeta.deliveryRefund':null}]},
    {projection:Object.fromEntries(paths.map(path=>[path,1])),maxTimeMS:3500});
  if (!stored) return null;
  stored.birthInfo ||= stored.myInfo || stored.personA || stored.self || stored.targetInfo;
  stored.partnerInfo ||= stored.personB || stored.partner || stored.partnerBirthInfo;
  const questions = [stored.userQuestion,stored.question,...(stored.messages || []).filter(r=>r.role==='user').map(r=>r.content)].filter(Boolean);
  stored.consultation = {...stored.consultation,questions:[...(stored.consultation?.questions || []),...questions]};
  const chapters=storedSections(source.id,stored);
  if (humanDesign) {
    if (!chapters) return null;
    const {birthDate,birthTime} = stored.basis.chart.birthInput;
    if ((stored.birthInfo?.birthDate && stored.birthInfo.birthDate!==birthDate) ||
        (stored.birthInfo?.birthTime && stored.birthInfo.birthTime!==birthTime)) return null;
    stored.birthInfo = {...stored.birthInfo,birthDate,birthTime};
    delete stored.basis;
    const emptySubsections = stored.sections.filter(section=>['ok','degraded'].includes(section.status))
      .reduce((n,section)=>n+(section.subsections || []).filter(sub=>!sub.body.trim()).length,0);
    return {row:stored,chapters,emptySubsections};
  }
  return {row:stored,chapters};
}
