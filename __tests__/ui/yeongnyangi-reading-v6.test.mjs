import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:`export {readingManifestV6} from './worker/yeongnyangi/fortune/reading-v6'; export * from './worker/yeongnyangi/fortune/reading-policy'; export {products} from './worker/yeongnyangi/payments/catalog'; export {readingManifest} from './worker/yeongnyangi/fortune/reading-manifest'; export * from './worker/yeongnyangi/fortune/consultation-kinds'; export {selectChapterFacts} from './worker/yeongnyangi/fortune/chapter-facts'; export {StructuredChapterProvider,validateChapter} from './worker/yeongnyangi/providers/chapter'; export {sectionFloor,chapterFloor,bodyCharacterCount} from './worker/yeongnyangi/fortune/reading-quality'; export {MockChapterProvider} from './__tests__/fixtures/yeongnyangi-chapter'; export {pruneRestatements,REPEAT_POLICY} from './worker/yeongnyangi/fortune/reading-restatement';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false});
const m=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
// Pin the purchased v6 contract independently of the current new-order rollout.
const legacyManifest=(p,k)=>m.readingManifestV6(p,k?.topic||'general',k?.partner?'compatibility':'personal',k);
const counts={mackerel:5,salmon:8,flounder:11,tuna:15};
const minimums={mackerel:5500,salmon:10000,flounder:18000,tuna:40000};
const singles=m.products.filter(p=>p.readingKind==='single');
const context={domain:'saju',engineVersion:'fixture',calculatedAt:'2026-09-23',limitations:[],facts:[{id:'saju.pillars',label:'pillars',value:{day:'甲子'}},{id:'saju.dayMaster',label:'dayMaster',value:'甲'}]};
const product=singles.find(p=>p.id==='saju_tuna');
const chapter=m.readingManifest(product)[0];
const input={chapter,analysis:{contexts:{saju:context},themes:[],signals:[]},previous:[]};
const good=await new m.MockChapterProvider().generateChapter(input);

test('long scalar fields are split in place without losing text or bypassing HTML/evidence checks',()=>{
 const long=Array.from({length:5101},(_,i)=>String.fromCodePoint(0xac00+i)).join('');
 const value={...structuredClone(good),summary:long,persona:long,highlights:[long],topics:[long]};
 const result=m.validateChapter(value,input);
 for(const text of [result.summary,result.persona,...result.highlights,...result.topics]){
  assert.equal(text.replace(/\s/gu,''),long);
  assert.ok(text.split('\n\n').every(p=>Array.from(p).length<=5000));
 }
 assert.equal(value.summary,long,'provider object is not mutated');
 assert.throws(()=>m.validateChapter({...value,summary:long+'<script>x</script>'},input),{code:'INVALID_CHAPTER'});
 assert.throws(()=>m.validateChapter({...value,sources:['saju.fake']},input),{code:'INVALID_EVIDENCE'});
 assert.throws(()=>m.validateChapter(value,{...input,previous:[{summary:long,example:'',topics:[]}]}),{code:'DUPLICATE_CHAPTER'});
});

test('legacy string fields split at 5000 without changing their schema; v4 blocks retain their contract',async()=>{
 const long=Array.from({length:5101},(_,i)=>String.fromCodePoint(0xac00+i)).join('');
 const legacyInput={...input,chapter:{...input.chapter,version:'chapter-v2'}};
 const legacy={...structuredClone(good),analysis:[long],example:long+' 사례',advice:long+' 조언'};
 delete legacy.blocks;
 const result=m.validateChapter(legacy,legacyInput);
 assert.equal(result.analysis.length,1);
 for(const key of ['example','advice'])assert.equal(result[key].replace(/\s/gu,''),legacy[key].replace(/\s/gu,''));
 assert.equal(result.analysis[0].replace(/\s/gu,''),long);
 const c=m.readingManifest(product,'general','personal',m.READING_VERSION)[0],v4Input={...input,chapter:c};
 const v4=await new m.MockChapterProvider().generateChapter(v4Input);
 v4.blocks[0].paragraphs=[long];
 assert.throws(()=>m.validateChapter(v4,v4Input),{code:'INVALID_CHAPTER_BLOCKS'});
});

test('24 single products and every offered consultation have complete tier-specific v6 contracts',()=>{
 assert.equal(singles.length,24);
 for(const p of singles)for(const k of m.consultationKinds[p.domain]){
  if(!m.supportsKind(p,k))continue;
  const rows=legacyManifest(p,k),tag=`${p.id}/${k.id}`;
  assert.equal(p.manifestVersion,m.READING_V6_VERSION,tag);
  assert.equal(p.chapterCount,counts[p.fishId],tag);
  assert.equal(rows.length,counts[p.fishId],tag);
  assert.equal(new Set(rows.map(r=>r.key)).size,rows.length,tag);
  assert.equal(new Set(rows.map(r=>r.title)).size,rows.length,tag);
  assert.equal(rows.at(-1).key,'action',tag);
  assert.ok(rows.reduce((n,c)=>n+c.minimumChars,0)>=minimums[p.fishId],tag);
  for(const c of rows){
   assert.ok(c.title&&c.focus&&c.factSelectors[p.domain].length,tag);
   assert.equal(c.version,m.READING_V6_VERSION);
   assert.ok(c.sections.reduce((n,s)=>n+s.minimumChars,0)>=c.minimumChars);
   assert.ok(c.outputTokens<=16384,tag);
   assert.deepEqual(c.systems,[p.domain]);
  }
 }
});
test('health, marriage, movement and business menus read their own derived basis; only health carries the health contract',()=>{
 const basis={'saju:health':'healthBasis','saju:marriage':'romanceTiming','saju:movement':'movementSignals','ziwei:health':'healthBasis','ziwei:business':'businessBasis','vedic:health':'healthBasis','astrology:health':'healthBasis'};
 const seen=new Set();
 for(const p of singles)for(const k of m.consultationKinds[p.domain]){
  const rows=legacyManifest(p,k),tag=`${p.id}/${k.id}`,fact=basis[`${p.domain}:${k.id}`];
  if(fact){assert.notEqual(k.koOnly,true,tag);seen.add(`${p.domain}:${k.id}`);for(const c of rows.slice(0,-1))assert.ok(c.factSelectors[p.domain].includes(fact),`${tag}/${c.key}`);}
  for(const c of rows)assert.equal(/의료진/.test(c.focus),k.id==='health',`${tag}/${c.key}`);
 }
 assert.deepEqual([...seen].sort(),Object.keys(basis).sort());
 const ziweiBusiness=legacyManifest(singles.find(p=>p.id==='ziwei_mackerel'),m.consultationKinds.ziwei.find(k=>k.id==='business'));
 assert.ok(ziweiBusiness[0].factSelectors.ziwei.includes('palaces[재백궁,자녀궁,전택궁,관록궁]'));
});
test('question consultations keep the full tier depth while internal checkpoints stay an implementation detail',()=>{
 for(const p of singles.filter(p=>p.domain!=='tarot')){
  const ask=m.consultationKinds[p.domain].find(k=>k.id==='ask');
  const rows=legacyManifest(p,ask),tag=`${p.id}/ask`;
  assert.equal(rows.length,counts[p.fishId],tag);
  assert.ok(rows.reduce((sum,row)=>sum+row.minimumChars,0)>=minimums[p.fishId],tag);
  assert.ok(rows[0].factSelectors[p.domain].length>0,tag);
  assert.ok(rows.every(row=>row.sections?.length&&row.outputTokens>0),tag);
 }
});
test('the mackerel closing action chapter is the longest, and every floor sits well under its target',()=>{
 const books=[];
 for(const p of singles)for(const k of m.consultationKinds[p.domain])if(m.supportsKind(p,k))books.push({p,tag:`${p.id}/${k.id}`,rows:legacyManifest(p,k)});
 for(const p of m.products.filter(p=>p.readingKind!=='single'))books.push({p,tag:p.id,rows:m.readingManifest(p)});
 for(const {p,tag,rows} of books){
  const action=rows.at(-1),others=rows.slice(0,-1);
  if(p.readingKind==='single')assert.ok(others.every(c=>p.fishId==='mackerel'?action.targetChars[0]>c.targetChars[0]*1.1:action.targetChars[0]<=c.targetChars[0]),tag);
  // Headroom: a raised target must not drag the floor up with it (CLAUDE.md principle 17). Current tiers sit at .73-.81.
  for(const c of rows)for(const q of [c,...c.sections])assert.ok(q.minimumChars<=q.targetChars[0]*.82,`${tag}/${c.key}/${q.id}`);
  // A single section discards the whole paid chapter only when it is far below its target (incident 2026-09-26).
  for(const c of rows)for(const q of c.sections)assert.ok(m.sectionFloor(q.minimumChars)<=q.targetChars[0]*.6,`${tag}/${c.key}/${q.id} section floor`);
  // The chapter total is rejected only under 70% of its target low; the prompt still asks for minimumChars.
  for(const c of rows)assert.ok(m.chapterFloor(c)<=Math.ceil(c.targetChars[0]*.7)&&m.chapterFloor(c)<=c.minimumChars,`${tag}/${c.key} chapter floor`);
 }
 assert.ok(books.length>=singles.length+2);
});
test('fusion version preserves legacy purchase counts and new chapters have compact roles',()=>{
 for(const p of m.products.filter(p=>p.readingKind!=='single')){
  assert.equal(p.manifestVersion,'fusion-book-v1');
  assert.equal(m.readingManifest(p).length,p.fishId==='assorted'?9:12);
  assert.equal(m.readingManifest(p,'general','personal',m.READING_V5_VERSION).length,p.fishId==='assorted'?18:28);
  assert.equal(m.policyForReading(p.fishId,m.READING_V5_VERSION).minimum,p.fishId==='assorted'?48000:80000);
 }
 for(const p of singles)for(const version of [m.READING_VERSION,m.READING_V5_VERSION]){
  const rows=m.readingManifest(p,'general','personal',version);
  assert.equal(rows.length,m.readingChapterCount(p.domain,p.fishId,version));
  assert.ok(rows.every(c=>c.version===version));
  assert.ok(rows.every(c=>m.chapterFloor(c)<=Math.ceil(c.targetChars[0]*.7)),`${p.id}/${version} chapter floor`);
  assert.ok(rows.reduce((n,c)=>n+c.minimumChars,0)<minimums[p.fishId]);
 }
});
test('personal Sukuyo excludes all partner fields; paired Sukuyo owns both directional distances',()=>{
 const p=singles.find(p=>p.id==='sukuyo_tuna');
 for(const row of m.readingManifest(p))assert.deepEqual(row.factSelectors.sukuyo,['personA']);
 for(const id of ['compatibility','relationship'])for(const row of legacyManifest(p,m.consultationKinds.sukuyo.find(k=>k.id===id))){
  for(const field of ['personB','relation','forwardDistance','reverseDistance'])assert.ok(row.factSelectors.sukuyo.includes(field));
 }
});
test('tarot choice and love use the card-specific 15 questions without invented new draws',()=>{
 const p=singles.find(p=>p.id==='tarot_tuna');
 for(const kind of m.consultationKinds.tarot){
  const rows=legacyManifest(p,kind);
  for(const key of ['positions','flow','choiceA','choiceB','observation','revision'])assert.ok(rows.some(c=>c.key===key));
  assert.ok(rows.every(c=>c.factSelectors.tarot.includes('cards')));
 }
});
test('non-premium scopes exclude specialist data even in action and question chapters',()=>{
 const premium={...context,facts:[...context.facts,...['usefulGod','majorLuck','jong'].map(label=>({id:`saju.${label}`,label,value:{test:true}}))]};
 for(const p of singles.filter(p=>p.domain==='saju'&&p.fishId!=='tuna'))for(const c of m.readingManifest(p)){
  assert.ok(!m.selectChapterFacts(premium,c).some(f=>/usefulGod|majorLuck|jong/.test(f.label)));
 }
});
test('v6 provider uses section schema and adequate budget; old v4/v5 schemas remain versioned',async()=>{
 for(const version of [m.READING_VERSION,m.READING_V5_VERSION,m.READING_V6_VERSION]){
  const c=m.readingManifest(product,'general','personal',version)[0],requestInput={...input,chapter:c};
  const fixture=await new m.MockChapterProvider().generateChapter(requestInput);
  let request;
  await new m.StructuredChapterProvider({generate:async r=>{request=r;return {result:fixture,provider:'mock',model:'test'};}}).generateChapter(requestInput);
  assert.equal(request.promptVersion,version.replace('destiny-book','chapter')+'-grounded-recognition-20261007-reader-counsel-20261029');
  assert.ok(request.maxOutputTokens>=c.outputTokens);
  assert.equal(Boolean(request.outputSchema.properties.blocks.items.properties.id),version!==m.READING_VERSION);
  assert.doesNotThrow(()=>m.validateChapter(fixture,requestInput));
 }
});
test('timing preparations receive next periods rather than repeating only the current period',()=>{
 const timing=m.consultationKinds.saju.find(k=>k.id==='timing');
 const rows=legacyManifest(product,timing);
 const timingContext={...context,facts:[...context.facts,{id:'saju.majorLuck',label:'majorLuck',value:{currentCycle:{index:3},cycles:[{index:2},{index:3},{index:4},{index:5}]}}]};
 for(const key of ['next','preparation','alternatives','limits']){
  const fact=m.selectChapterFacts(timingContext,rows.find(c=>c.key===key)).find(f=>f.label==='majorLuck');
  assert.deepEqual(fact.value.cycles,[{index:4}]);
 }
 const vedic=singles.find(p=>p.id==='vedic_tuna');
 for(const key of ['next','preparation'])assert.ok(legacyManifest(vedic,m.consultationKinds.vedic.find(k=>k.id==='timing')).find(c=>c.key===key).factSelectors.vedic.includes('vimshottariDasha.periods'));
});
test('v6 rejects missing depth, false evidence, duplicated prose and unsupported claims',()=>{
 const absent=structuredClone(good);absent.blocks.pop();assert.throws(()=>m.validateChapter(absent,input),{code:'CHAPTER_DEPTH_INCOMPLETE'});
 const short=structuredClone(good);short.blocks[0].paragraphs=['짧은 설명'];assert.throws(()=>m.validateChapter(short,input),{code:'CHAPTER_SECTION_TOO_SHORT'});
 const forged=structuredClone(good);forged.blocks[0].sources=['saju.fake'];assert.throws(()=>m.validateChapter(forged,input),{code:'INVALID_EVIDENCE'});
 assert.throws(()=>m.validateChapter(good,{...input,previous:[good]}),{code:'DUPLICATE_CHAPTER'});
 const claim=structuredClone(good);claim.blocks[0].paragraphs.push('반드시 재회합니다.');assert.throws(()=>m.validateChapter(claim,input),{code:'UNSUPPORTED_READING_CLAIM'});
 for(const text of ['이 시기에 위장 질환이 생깁니다.','내년에는 병에 걸립니다.','마흔 무렵 발병할 것입니다.']){
  const disease=structuredClone(good);disease.blocks[0].paragraphs.push(text);assert.throws(()=>m.validateChapter(disease,input),{code:'UNSUPPORTED_READING_CLAIM'},text);
 }
 for(const text of ['걱정되는 증상이나 질환이 있다면 의료진과 확인해 보세요.','이 흐름이 병에 걸린다는 뜻은 아닙니다.']){
  const care=structuredClone(good);care.blocks[0].paragraphs.push(text);assert.doesNotThrow(()=>m.validateChapter(care,input),text);
 }
});
test('one section a little short keeps the chapter; only a hollow section discards it (principle 17)',()=>{
 const section=chapter.sections[0];
 const cut=ratio=>{const b=structuredClone(good);b.blocks[0].paragraphs=[Array.from(b.blocks[0].paragraphs.join(' ')).slice(0,Math.ceil(section.minimumChars*ratio)).join('').trim()];return b;};
 assert.doesNotThrow(()=>m.validateChapter(cut(.75),input));
 assert.throws(()=>m.validateChapter(cut(.5),input),e=>e.code==='CHAPTER_SECTION_TOO_SHORT'&&e.detail===`section:${section.id}:${Math.ceil(section.minimumChars*.5)}/${Math.ceil(section.minimumChars*.7)}`);
});
test('a chapter a little under its minimum is kept; only one under 70% of its target low is discarded',()=>{
 const cut=ratio=>{const b=structuredClone(good);b.blocks.forEach((block,i)=>{block.paragraphs=[Array.from(block.paragraphs.join(' ')).slice(0,Math.ceil(chapter.sections[i].targetChars[0]*ratio)).join('').trim()];});return b;};
 const kept=cut(.72);
 assert.ok(m.bodyCharacterCount(kept)<chapter.minimumChars,'the kept chapter is below the old full-minimum floor');
 assert.doesNotThrow(()=>m.validateChapter(kept,input));
 assert.throws(()=>m.validateChapter(cut(.62),input),e=>{const [count,floor]=(e.detail||'').replace(/^chapter:/,'').split('/').map(Number);return e.code==='CHAPTER_TOO_SHORT'&&floor===m.chapterFloor(chapter)&&count<floor;});
});
test('a length repair is never rejected for length again; its other checks still hold',()=>{
 const hollow=structuredClone(good);hollow.blocks.forEach(block=>{block.paragraphs=[Array.from(block.paragraphs.join(' ')).slice(0,40).join('').trim()];});
 for(const code of ['CHAPTER_TOO_SHORT','CHAPTER_SECTION_TOO_SHORT']){
  assert.doesNotThrow(()=>m.validateChapter(hollow,{...input,repair:{code}}),code);
  const claim=structuredClone(hollow);claim.blocks[0].paragraphs.push('반드시 재회합니다.');
  assert.throws(()=>m.validateChapter(claim,{...input,repair:{code}}),{code:'UNSUPPORTED_READING_CLAIM'});
 }
 assert.throws(()=>m.validateChapter(hollow,input),{code:'CHAPTER_SECTION_TOO_SHORT'});
 assert.throws(()=>m.validateChapter(hollow,{...input,repair:{code:'INVALID_EVIDENCE'}}),{code:'CHAPTER_SECTION_TOO_SHORT'});
});
test('repeat policy drops copied sentences before the duplicate check and restatements after it, never under the floor',()=>{
 const copy='이 문장은 같은 장 안에서 그대로 되풀이되어 읽는 사람이 같은 말을 여러 번 보게 만드는 문장입니다.';
 const repeated=structuredClone(good);repeated.blocks[0].paragraphs.push(copy,copy,copy);
 assert.throws(()=>m.validateChapter(repeated,input),{code:'DUPLICATE_CHAPTER'});
 const kept=m.validateChapter(repeated,{...input,chapter:{...chapter,repeatPolicy:m.REPEAT_POLICY}});
 assert.equal(kept.blocks.flatMap(b=>b.paragraphs).filter(p=>p.includes(copy)).length,1);
 const said='올해는 일간의 힘을 아껴 쓰면서 관계의 속도를 천천히 맞추는 편이 마음의 부담을 줄여 준다.';
 const earlier={...structuredClone(good),blocks:[{id:'evidence',title:'근거',paragraphs:[said]}]};
 const restated=structuredClone(good);restated.blocks[1].paragraphs.push('올해는 일간의 힘을 아껴 쓰면서 관계의 속도를 천천히 맞추는 편이 마음의 부담을 많이 줄여 준다.');
 const pruned=m.pruneRestatements(restated,[earlier],chapter);
 assert.equal(pruned.previous,1);
 assert.ok(!pruned.body.blocks[1].paragraphs.some(p=>p.includes('많이 줄여')));
 assert.deepEqual(pruned.body.blocks.map(b=>b.sources),restated.blocks.map(b=>b.sources));
 const total=m.bodyCharacterCount(restated);
 const floored=m.pruneRestatements(restated,[earlier],{...chapter,minimumChars:total,targetChars:[total*2,total*3]});
 assert.equal(floored.previous,0);assert.equal(floored.kept,1);assert.equal(floored.body,restated);
 // 2-6c: a kept sentence that answered the dropped one loses its connective.
 const hinged=structuredClone(good);hinged.blocks[1].paragraphs.push('올해는 일간의 힘을 아껴 쓰면서 관계의 속도를 천천히 맞추는 편이 마음의 부담을 많이 줄여 준다. 하지만 지금은 쉬는 시간을 먼저 정해 두는 쪽이 더 급하다.');
 const unhinged=m.pruneRestatements(hinged,[earlier],chapter);
 assert.equal(unhinged.previous,1);
 assert.ok(unhinged.body.blocks[1].paragraphs.includes('지금은 쉬는 시간을 먼저 정해 두는 쪽이 더 급하다.'));
});
