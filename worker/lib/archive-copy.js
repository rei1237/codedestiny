// Match only registered source phrases inside the plain-text sections of known browser
// reports. Never infer a field from a name, a score, a private message or a saved AI answer.
import { archiveFields, archiveGroups } from '../../lib/cms/archive-fields.mjs';

const sources = new Map();
for (const [group,[label,...types]] of Object.entries(archiveGroups)) {
  const version = ['sukuyo','nature','extreme'].includes(group)
    ? 'sukuyo-result-archive-v1' : 'compat-result-archive-v1';
  const prefixes = new Map();
  for (const [key,field] of Object.entries(archiveFields)) {
    if (!key.startsWith('archive.'+group+'.')) continue;
    const prefix = field.base.slice(0,6);
    if (!prefixes.has(prefix)) prefixes.set(prefix,[]);
    const bucket = prefixes.get(prefix);
    const same = bucket.find(row=>row.base===field.base);
    if (same) same.keys.push(key);
    else bucket.push({base:field.base,keys:[key]});
  }
  for (const rows of prefixes.values()) rows.sort((a,b)=>b.base.length-a.base.length);
  for (const type of types) sources.set(type,{label,version,prefixes});
}
export const archiveTypes = [...sources.keys()];

function sourceFor(archive) {
  const source = sources.get(archive?.reportType);
  if (!source || archive.logicVersion!==source.version || archive.result?.logicVersion!==source.version ||
      !Array.isArray(archive.result.sections) || archive.result.sections.length>40) return null;
  return source;
}

export function reviewSlot(type,position,key) {
  const source=sources.get(type), base=archiveFields[key]?.base;
  if (!source || !Number.isInteger(position) || position<0 || position>=40 || !base) return null;
  const match=source.prefixes.get(base.slice(0,6))?.find(item=>item.keys.includes(key));
  if (!match) return null;
  const id=[source.version,type,position,match.keys[0]].join(':');
  return {id,position,service:source.label,reportType:type,...match};
}

function protectedValues(archive) {
  const facts=archive.result.facts || {};
  return [archive.targetName,archive.displayName,facts.partnerName,facts.optionA,facts.optionB]
    .filter(name=>typeof name==='string' && name.trim().length>=5);
}

// A whole line has one possible source only if its group and original are unique.
// Embedded sentences always require a decision, even if there is just one candidate.
export function presentArchiveCopy(archive,published,decisions={},inspect) {
  const source=sourceFor(archive);
  if (!source) return archive;
  const personal=protectedValues(archive);
  let changed=false;
  const sections=archive.result.sections.map((section,position)=>{
    if (typeof section?.body!=='string' || section.body.length>4000) return section;
    const body=section.body.split('\n').map(line=>{
      if (!line.trim()) return line;
      let output='', start=0, found=false;
      for (let i=0;i<=line.length-6;i++) {
        if (i>0 && !/\s/.test(line[i-1])) continue;
        const match=source.prefixes.get(line.slice(i,i+6))?.find(item=>line.startsWith(item.base,i));
        if (!match) continue;
        const {base,keys}=match, end=i+base.length;
        if (end<line.length && !/\s/.test(line[end])) continue;
        if (personal.some(value=>value.includes(base) || base.includes(value))) continue;
        const automatic=keys.length===1 && line.trim()===base;
        const slot=automatic ? null : reviewSlot(archive.reportType,position,keys[0]);
        const decision=slot && decisions[slot.id];
        const key=automatic ? keys[0] : decision?.action==='approve' && keys.includes(decision.key) ? decision.key : '';
        const replacement=published[key]?.text;
        if (typeof replacement==='string' && replacement.trim() && !/[<>]/.test(replacement)) {
          output+=line.slice(start,i)+replacement;
          start=end;
        }
        if (inspect) inspect(automatic ? 'automatic':'review',slot);
        found=true;
        i=end-1;
      }
      if (!found && inspect) inspect('unmatched');
      return output+line.slice(start);
    }).join('\n');
    if (body===section.body) return section;
    changed=true;
    return {...section,body};
  });
  return changed ? {...archive,result:{...archive.result,sections}} : archive;
}

export const reviewQuery={namespace:'screen-editor',key:'archive-review',locale:'ko'};

export async function readArchivePresentation(archive,env) {
  if (!sourceFor(archive)) return archive;
  try {
    const {readPublishedCopy}=await import('../routes/live-cms.js');
    const published=await readPublishedCopy(env,'/records/view/','ko');
    if (!Object.keys(published).some(key=>archiveFields[key]?.archiveOnly)) return archive;
    const {CmsEntry}=await import('./models.js');
    const head=await CmsEntry.findOne(reviewQuery,{'fields.links':1}).lean();
    const decisions=Object.fromEntries((head?.fields?.links||[]).map(row=>[row.id,row]));
    return presentArchiveCopy(archive,published,decisions);
  } catch {
    // An unavailable content service must never suppress an already paid result.
    return archive;
  }
}
