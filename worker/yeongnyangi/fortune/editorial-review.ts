import type {ChapterBody} from './book-contracts';

// Shadow diagnostics only: semantic tags are model-supplied hints, not proof of quality.
// No reader text is logged, and no warning changes delivery or authorises another call.
export function editorialOverlap(body:Pick<ChapterBody,'topics'|'highlights'>,previous:readonly Pick<ChapterBody,'topics'|'highlights'>[]){
 const clean=(s:string)=>s.normalize('NFKC').toLocaleLowerCase().replace(/[\p{P}\p{Z}\p{S}]/gu,'');
 const old=new Set(previous.flatMap(p=>p.topics||[]).map(s=>s.toLowerCase().trim()));
 const conclusions=new Set(previous.flatMap(p=>p.highlights||[]).map(clean));
 const report={conclusions:0,scenes:0,actions:0,opposingActions:0};
 for(const value of new Set(body.topics||[])){
  const tag=value.toLowerCase().trim();
  if(old.has(tag)){
   if(tag.startsWith('scene:'))report.scenes++;
   if(tag.startsWith('action:'))report.actions++;
   if(tag.startsWith('conclusion:'))report.conclusions++;
  }
  if(tag.startsWith('action:')&&old.has('avoid:'+tag.slice(7))||tag.startsWith('avoid:')&&old.has('action:'+tag.slice(6)))report.opposingActions++;
 }
 report.conclusions+=(body.highlights||[]).filter(s=>conclusions.has(clean(s))).length;
 return report;
}
