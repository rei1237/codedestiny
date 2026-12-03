import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
// 2026-10-14: actionable counsel updates only request prompt hashes; IDs, prepared facts, validated output and manifests stay fixed.
// New preparations pin the concise profile across all supported products and kinds.
// Engine facts, request identities and the original catalog manifests stay fixed.
// A legacy-client label below means a new request without a consultation kind;
// it is not a previously purchased and stored reading.
// 2026-12-03: full-cycle Vedic subperiods and original Moon longitude change only the
// request hashes of 15 Vedic-bearing rows. All IDs, preparations, bodies and manifests stay.
// Post-pilot native-only preparation omits the separate hub for new single-system legacy-client/ask requests;
// 42 prepare and 25 mock-body hashes change, while all IDs/catalog manifests and fusion preparations stay fixed.
// The evidence-language writing contract changes all 123 new concise request hashes.
// The worker 천요 fix (全書 丑起正月) changes the 24 Ziwei-bearing request hashes; ids, prepares, validations and manifests stay.
// Ziwei now charts the longitude+DST corrected birth clock (lib/ziwei-birth-clock.js) with a new chart note, so the same 24 request hashes change again; ids, prepares, validations and manifests stay.
// saju.seasonalBalance (조후) joined the saju anchor refs, so the 8 saju v7 rows change prepare, requests and manifests; ids and validations stay.
// ziwei.businessBasis·healthBasis (궁간 비화 사업운·질액궁 건강, ziwei/derived.ts) joined the Ziwei context and the evidence-name table, so the 16 Ziwei rows change prepare, requests, validations and manifests, the Ziwei fusions change prepare and requests, and every other row changes requests only; ids stay.
// vedic planets·grahas dignity gains moolatrikona and yogas·healthBasis (클래식 요가 성립 조건·1·6·8·12하우스 주인 건강, vedic/derived.ts) joined the Vedic context, so only the Vedic rows and the Vedic fusions change; the evidence-name table already had healthBasis, so no other row moves and ids stay.
// saju healthBasis.climate gained birthSeason (월지 계절) and its rule, so the 11 saju-bearing rows change requests only; ids, prepares, validations and manifests stay.
// Later chapters now receive the question chapter's answers as fixedConclusions (D3, 2026-10-10), so the 102 rows whose mock question chapter answers change requests only; ids, prepares, validations and manifests stay.
// D4 (2026-10-10): the summary-only contract and explainedEvidence change all 199 request hashes. CHAPTER_SUMMARY_REPEATED rejected the
// v5 fixture's fixed '${title} · 모의 상담 구성 확인' summary for parallel titles ('첫 번째/다른 선택의 가능성과 부담'), so the fixture
// summary now carries two seeded words; 198 validated hashes follow that fixture text. ids, prepares and manifests stay.
// D5 (2026-10-10): astrology prompt facts show essential dignity and sect in Korean (자기 별자리(룰러십), 주간…)
// instead of English codes, so the 26 rows carrying astrology facts change request hashes. Stored facts keep the codes.
// D8 (2026-10-10): new snapshots carry chapterTimeoutPolicy (per-tier chapter timeout); only the prepare hash moves, requests/validated/manifests are unchanged.
// D7 (2026-10-10): fusion-book-v2 gives fusion products 28/36 chapters, so the 12 fusion rows move prepare/requests/validated. The mock fixture now writes a section's lead sentence once (longer D7 sections repeated it and tripped DUPLICATE_CHAPTER); that alone moves validated hashes and the request hashes of 9 pair rows whose mock repairs disappear. With the old fixture only the 12 fusion rows change.
// D (2026-10-10): the saju prevention packet sent to the model keeps only the current major luck, 10 years and 12 months it judges and states repeated candidate guides once,
// so the 27 saju prevention rows move only their request hash; stored facts, prepare, validated and manifests are unchanged.
// MO (2026-10-10): the ask first chapter sends a prompt copy whose values already in CALCULATED_DATA become references
// and whose provenance implied by the F/T source is stated once, so the 26 ask rows move only their request hash.
// Fusion stage A (2026-10-11): saju gains tenGodsByPillar.summary and luckOverlap (대운×세운·월운), Ziwei palaces/yearly rows carry
// 대궁·삼합 relations, tarot cards carry a timeFrame without image fields, fusion ask chapters read the requested period (timeScope)
// while the others read the stored year, the fusion ask ch1 title names the question, askPromptView keys rows by name, and
// bodyPalace is forced only into self/wealth chapters. 98 rows move: every one moves requests; 19 move prepare (the four fusion-v2
// products and the saju legacy/ask rows whose base group gained the summary), 13 validated, and the 6 saju·ziwei fusion rows manifests. ids stay.
// Fusion stage C (2026-10-11): prompt copies of seasonalBalance/strengthHeuristic carry words instead of scores, ASK_PERIOD_GUIDE keeps
// tarot positions out of the calendar, fusion chapters gain a per-chapter timeContract, systemSlots, claimLedger and the prevention
// anchor contract with ranked candidates, and fusion layouts ask for 80% of the target low. 66 rows move requests (every saju row, every
// ask row, the four fusion-v2 products); the 12 fusion-v2 rows also move prepare (manifest minimumChars). validated, manifests and ids stay.
// Tarot discipline (2026-10-11): tarot chapters keep the answer chapter's conclusion, list the spread only in the positions
// chapter, use the deck's card names and the persona voice, and take timing from the cards. Merged over fusion stage A/C,
// the 46 tarot rows move requests only; prepare, validated, manifests and ids stay.
// Repetition and accuracy (2026-10-23): new non-v7 manifests carry repeatPolicy 'sentence-v1' (sentence-level restatement
// pruning, previousOpenings in the carry) and question layouts gain the 'question-core' 적성·연애·건강 chapter in place of one
// padding row; 대운 cycles are dated by the 교운일 with 만 나이·대운수 and saju fiveElements count the visible characters only
// (countBasis 'surface'). 185 rows move prepare and requests, the 4 saju salmon personal/ask rows (v7) move requests only, and
// the 10 non-saju salmon personal/ask rows stay; ids, validated and manifests stay.
// natal-core (2026-10-26): analyzeJohu gains hanNan·joSeup·complete·needLevel·supplements (한난·조습 분리, 자료 부족은 판단 보류),
// so the 42 saju-bearing rows move their request hash only; ids, prepares, validations and manifests stay.
// P4 (2026-10-26): 종격·강약은 원국으로만 판정한다. jong fact의 confirmationRequired와 설문 기반·조건부 limitation이 빠져
// 14 rows(사주 궁합 4, saju_tuna 4, fusion_saju_ziwei 3, fusion_all 3)가 requests만 바뀐다; ids, prepares, validations and manifests stay.
// Inborn-disposition overview (2026-10-29): readerCounsel opens with the 타고난 성향 총론 before tying it to the topic, so all
// 199 rows move requests; the fusion answer chapter gains the cross-system 'nature' section, so the 12 fusion rows also move
// prepare and validated. ids and manifests stay.
// Conditional tomb profile (2026-11-17): only the 50 saju-bearing preparations change; period-separated facts,
// additive tomb evidence and compact provider tables update saju request hashes where selected. Request IDs,
// validated mock prose and catalog manifests stay fixed; old stored purchases never run this preparation.
// Life consultation (2026-11-30): 199 rows keep identity and original catalog hashes.
// New editorial metadata changes 198 prepares/requests; 12 fusion rows change mock
// prose for their new owned chapters. A separate offline comparison against
// da1b5adf9356beb6776c16bee400abf3a62e6455 verified all 199 complete contexts
// (raw calculation facts), request IDs, fingerprints and prices were identical.
// All calls are mocks: providers are stubbed, ask analysis falls back to its rules, time and randomness are fixed.
// An intended change outside v7 wiring (engine, prompt, catalog) refreshes the table: YEONGNYANGI_INVARIANCE_PRINT=1.
process.env.TZ='UTC';
const require=createRequire(import.meta.url),Module=require('node:module');
globalThis.__invariance={rows:new Map()};
const replacements={
  'worker/lib/models.js':`export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};export const ProfileCard={findOne:filter=>({lean:async()=>({updatedAt:null,birth:{year:filter.profileId==='partner'?1994:1997,month:2,day:10,hour:12,minute:0,timeUnknown:filter.profileId==='notime',calType:'solar'},gender:'F',location:filter.profileId==='noplace'?{}:{label:'서울',lat:37.5665,lng:126.978,tz:'Asia/Seoul'}})})};`,
  'worker/lib/db.js':`export const connectDb=async()=>{};export const withMongoRetry=async(e,fn)=>fn();`,
  'worker/yeongnyangi/repository.js':`export const YeongnyangiRequest = {
    findOneAndUpdate: (query, update) => ({lean: async () => {
      const row = globalThis.__invariance.rows.get(query._id);
      if (!row || row.userId !== query.userId || row.state !== query.state) return null;
      const revision = row.generationCheckpoint?.conversation?.revision;
      const expected = query['generationCheckpoint.conversation.revision'];
      if (revision !== (typeof expected === 'number' ? expected : undefined)) return null;
      row.generationCheckpoint = {...row.generationCheckpoint, conversation:structuredClone(update.$set['generationCheckpoint.conversation'])};
      return row;
    }}),
  };
  export const commitTarotDraw=async()=>{throw new Error('unexpected tarot draw');};export const reserveQuestionSkyFollowup=async()=>{throw new Error('unexpected followup in this fixture');};export const allowedChapterAttempts=()=>3;export const holdAutoResumes=()=>false;export const userCanRetry=()=>false;export const saveChapterDraft=async()=>{};export const saveAskAnalysis=async()=>{};export const ownerId=x=>x;export const createRequest=async(e,u,id,v)=>{const m=globalThis.__invariance.rows;if(!m.has(id))m.set(id,{...v,_id:id,userId:u,state:'CREATED',chapters:[]});return m.get(id)};export const readRequest=async(e,u,id)=>{const row=globalThis.__invariance.rows.get(id);if(!row)throw Object.assign(new Error('not found'),{code:'FORTUNE_NOT_FOUND'});return row;};export const attachPayment=async()=>{};export const claimChapter=async()=>({});export const finishChapter=async()=>{};export const failChapter=async()=>{};`,
  'worker/yeongnyangi/queue.js':`export const enqueueConsultation=async()=>{};`,
  'worker/yeongnyangi/providers/code-destiny':`export class CodeDestinyProvider{async generate(){throw new Error('UNEXPECTED_PROVIDER_CALL')}}`,
};
const bundle=await build({stdin:{contents:"export {questionConversation} from './worker/yeongnyangi/question-followup'; export {conversationView} from './worker/yeongnyangi/fortune/ask/conversation'; export {prepareFortune,snapshotAnalysis} from './worker/yeongnyangi/service'; export * from './worker/yeongnyangi/fortune/consultation-kinds'; export {products} from './worker/yeongnyangi/payments/catalog'; export {topicIds} from './worker/yeongnyangi/fortune/topics'; export {readingLocale} from './worker/yeongnyangi/fortune/reading-locale'; export {analyzeAsk} from './worker/yeongnyangi/fortune/ask/analysis'; export {MockChapterProvider} from './__tests__/fixtures/yeongnyangi-chapter'; export {StructuredChapterProvider,validateChapter} from './worker/yeongnyangi/providers/chapter'; export {deliverChapter} from './worker/yeongnyangi/providers/delivery';",resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.wasm':'binary'},plugins:[{name:'mock-boundaries',setup(b){
 b.onResolve({filter:/gemini\.js$/}, args => args.importer.endsWith('question-followup.ts')
   ? {path:'followup-mock',namespace:'followup-mock'} : undefined);
 b.onLoad({filter:/.*/,namespace:'followup-mock'}, () => ({
   contents:'export const callGeminiText=(env,input)=>globalThis.__invariance.followup(JSON.parse(input));',loader:'js',
 }));
 b.onLoad({filter:/worker[\\/](?:lib|yeongnyangi)[\\/]/},args=>{const key=Object.keys(replacements).find(k=>args.path.replaceAll('\\','/').endsWith(k)||args.path.replaceAll('\\','/').endsWith(k+'.ts'));return key?{contents:replacements[key],loader:'ts'}:undefined;});}}]});
const loaded=new Module(path.resolve('reading-invariance-tests.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;

const canon=value=>JSON.stringify(value,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v);
const sha=value=>createHash('sha256').update(typeof value==='string'?value:canon(value)).digest('hex').slice(0,12);
const errorCode=error=>`error:${error?.code||error?.message}`;
const RealDate=Date,NOW=RealDate.parse('2026-09-28T03:00:00Z');
class FixedDate extends RealDate{constructor(...a){super(...(a.length?a:[NOW]));}static now(){return NOW;}}
function fixedWorld(){
  let seed=0x9e3779b9;
  const next=()=>{seed=(seed+0x6d2b79f5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
  const saved={Date:globalThis.Date,random:Math.random,values:crypto.getRandomValues};
  globalThis.Date=FixedDate;Math.random=next;
  crypto.getRandomValues=array=>{const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(next()*256);return array;};
  return ()=>{globalThis.Date=saved.Date;Math.random=saved.random;crypto.getRandomValues=saved.values;};
}

const env={GEMINIF_API_KEY:'mock-never-sent',LLM_DRY_RUN:'false'};
const kindsFor=p=>[undefined,...m.consultationKinds[m.consultationDomain(p)]].filter(k=>!k||k.id!=='spread'&&m.supportsKind(p,k));
// Standard localized kinds now join the pinned matrix. V3's pre-payment AWAITING_DRAW contract
// is independently exercised by yeongnyangi-tarot-spread-v3.test.mjs, including all purchase locales.
const variants={'saju_salmon@timeUnknown':{profileId:'notime'},'ziwei_salmon@noPlace':{profileId:'noplace'},'saju_mackerel@spirit':{mode:'spirit-v1',topicId:'relationship',spirit:{relationship:'헤어진 사이',topic:'space',situation:'차단한 상황'}}};

// The chapter fixture writes no questionAnswers, so assigned questions get fixed answers; ask answers stay limited.
async function mockBody(input){
  const c=input.analysis.consultation,assigned=c?.questions?.filter(q=>q.chapterId===input.chapter.id)||[];
  if(!assigned.length)return new m.MockChapterProvider().generateChapter(input);
  const body=await new m.MockChapterProvider().generateChapter({...input,ask:undefined,analysis:{...input.analysis,consultation:{...c,questions:c.questions.filter(q=>!assigned.includes(q))}}});
  return {...body,questionAnswers:assigned.map(q=>({questionId:q.id,answer:'주어진 근거로 지금의 선택지를 차분히 살펴보세요.',reason:'계산된 흐름을 바탕으로 선택지의 조건을 비교합니다.',
    timing:'정해진 시점보다 현재 흐름을 점검하는 기간으로 참고해 보세요.',action:'기록한 상황과 선택지를 나란히 적어 비교해 보세요.',...(input.ask?{factIds:[],timingIds:[],evidenceStatus:'limited'}:{})}))};
}
// End to end through the paid delivery gate (chapter-delivery-contract.js): every mock chapter the strict validator
// accepts must also be delivered under the purchase's contract. Hashes above are untouched by this check.
const deliveryFailures=[];
async function chapterRun(row){
  const {snapshot}=row,requests=[],validated=[],previous=[];
  const checkpoint=row.generationCheckpoint;
  const ask=checkpoint?{analysis:await m.analyzeAsk(snapshot.analysis.consultation,async()=>{throw new Error('mock: rules only');}),evidence:checkpoint.evidence}:undefined;
  for(const [ordinal,chapter] of snapshot.manifest.entries()){
    const input={locale:m.readingLocale(snapshot.locale),chapter,analysis:m.snapshotAnalysis(snapshot),previous:[...previous],repair:undefined,ask:ordinal===0?ask:undefined};
    let body;
    try{body=await mockBody(input);}catch(error){body=undefined;validated.push(`mock ${errorCode(error)}`);}
    const capture={async generate(request){requests.push(sha(request));return {provider:'mock',model:'mock',result:body};}};
    try{await new m.StructuredChapterProvider(capture).generateChapter(input);}catch(error){requests.push(errorCode(error));}
    let result;
    if(body){try{result=m.validateChapter(body,input);validated.push(sha(result));}catch(error){validated.push(errorCode(error));}}
    if(result)try{m.deliverChapter({...body,chapterId:chapter.id,complete:true},{...input,deliveryContract:snapshot.deliveryContract});}
      catch(error){deliveryFailures.push(`${snapshot.product.id}:${snapshot.analysis.consultation?.consultationKind||'legacy'}#${ordinal}/${chapter.key||chapter.id}/${chapter.minimumChars} ${errorCode(error)}`);}
    if(chapter.key==='prevention')assert.ok(result,`prevention must deliver a valid mock chapter: ${snapshot.product.id}: ${validated.at(-1)}`);
    previous.push(result||{summary:`fixture ${ordinal}`,example:'',topics:[]});
  }
  return {requests,validated};
}
async function prepared(productId,kindId,extra={}){
  globalThis.__invariance.rows=new Map();
  const restore=fixedWorld();
  try{
    const body={productId,profileId:'self',timezone:'Asia/Seoul',topicId:'general',question:'올해 일과 관계에서 무엇을 먼저 살필까요?',...(kindId?{consultationKind:kindId}:{}),...extra};
    const kind=kindId&&m.consultationKinds[m.consultationDomain(m.products.find(p=>p.id===productId))].find(k=>k.id===kindId);
    if(kind?.partner)body.partnerProfileId='partner';
    if(productId.startsWith('tarot_')&&kindId==='compatibility')body.participants={self:'Alex',partner:'Sam'};
    const row=await m.prepareFortune(env,'owner',body);
    const {snapshot}=row,{contexts,consultation,...analysis}=snapshot.analysis;
    // Delivery metadata is deliberately new; retain the historical calculation,
    // identity and manifest hashes and pin that metadata independently.
    assert.equal(snapshot.deliveryContract,'chapter-delivery-20261004');
    const prepare={id:row._id,fingerprint:row.fingerprint,amountKRW:row.amountKRW,productId:row.productId,featureKey:row.featureKey,
      checkpoint:row.generationCheckpoint?.version,snapshotKeys:Object.keys(snapshot).filter(key=>key!=='deliveryContract').sort(),product:snapshot.product,manifest:snapshot.manifest,consultation,
      analysisKeys:Object.keys(analysis).sort(),facts:Object.fromEntries(Object.entries(contexts).map(([d,c])=>[d,c.facts.map(f=>f.id)]))};
    return {id:row._id,prepare,...await chapterRun(row)};
  }finally{restore();}
}
const row=(r,manifests)=>[sha(r.id),sha(r.prepare),sha(r.requests),sha(r.validated),manifests].join(' ');
const topicManifests=(p,k)=>sha(Object.fromEntries(m.topicIds.map(t=>[t,m.consultationManifest(p,k,t)])));

// 2026-11-05 fact seal: v7 orders store their timing facts before sealing, so only the six v7 saju prepare hashes change.
// 2026-10-27 오마카세 신규 가격: 세 fusion_all 행은 주문 ID와 준비 스냅샷만 바뀌며 본문·목차 해시는 유지한다.
// New concise preparation changes only snapshot, request and validated prose hashes (2026-09-30).
// Combined with main: saju conditional-basis v1.1 and corrected strength/useful-god
// facts also update saju-containing and cross-daily request payloads.
// Request IDs, prepared concise contracts, validated mock prose and original
// catalog manifests are separately checked against the pre-merge concise table.
// Ziwei palace strength (2026-10-01): consultation quality v2 and the paid-scope text no longer
// ban 삼방사정, so request hashes change for single-system and Ziwei fusion rows. Ziwei salmon/flounder
// v7 manifests drop 삼방사정 from mustNotCover (prepare and manifest columns). IDs and validated prose stay fixed.
// Persona speech level (2026-10-02): the Korean reading contract leaves 존댓말/반말 to the counselor persona and
// Yeongnyangi speaks 반말, so all 123 request hashes change. IDs, preparations, validated prose and manifests stay fixed.
// Blunter Yeongnyangi (2026-10-02, second pass): section openings, hedges and closings tightened in the persona only;
// again every request hash changes and the other four columns stay fixed.
// Ask period consultation (2026-10-02): only the '무엇이든 물어보기' kind resolves the question's
// week/month/year into the stored period (resolver ask-period-v1) and gets the v3 first-chapter prompt,
// so prepare and request hashes change for :ask rows only. IDs, validated prose and manifests stay fixed.
// Persona register directive (2026-10-02): the reading contract now uses the shared builder's persona register
// (the same text the provider appends with outputRegister:'persona'), so all 123 request hashes change; other columns fixed.
// Saju derived signals (2026-10-04): elementProfile·tenGodProfile·movementSignals·healthBasis join the saju facts, the
// v7 anchor/health/timing chapters and the mackerel self chapter, and their four names join the shared evidence-name
// vocabulary every request carries. Saju rows change prepare/requests/validated/manifests (work·money and saju fusions
// prepare/requests), every other row changes requests only, and all IDs stay fixed.
// Saju v7 chapters (2026-10-04): romanceTiming (spouse star, 도화·홍염, day-branch links by year) joins the saju facts
// and the shared vocabulary; elementProfile splits balance from traits; tuna gains elements·loveLuck·marriageLuck·movement.
// Saju personal/ask change prepare/requests/validated/manifests, other saju rows prepare/requests, the rest requests only.
// Astrology derived facts (2026-10-04): traditional dignity on planets, chartSect, houseRulers 1·6·7·10, elementBalance
// and healthBasis join the astrology facts and the shared vocabulary. Astrology v7 rows change all but IDs, other astrology
// and astrology-fusion rows prepare/requests, the rest requests only; all IDs stay fixed.
// Health safety (2026-10-04): the health chapter of each system carries domainRules.healthContract (HEALTH_RULES), so the
// 28 saju·ziwei·vedic·astrology v7 rows change requests only; IDs, prepare, validated and manifests stay fixed.
// 2026-10-07: equal basic quality updates prompt requests; saju compatibility adds actual cross-chart evidence. IDs, validated prose and legacy manifests stay fixed.
// 2026-11-04 temperament and expert guidance: all 199 requests and 12 fusion preparations change; IDs, validated output and catalog manifests stay fixed.
// id prepare requests validated manifests — sha256(canonical JSON) prefixes, fixed 2026-09-28T03:00Z / Asia/Seoul.
// 2026-10-05 approved price correction: price is part of the fingerprint, so IDs and preparations change.
// All provider requests, validated prose and manifests remain identical; mackerel rows are unchanged.
// Locale opening adds the formerly Korean-only standard kinds; all existing 123 rows stay identical.
// 2026-10-06 purpose-counsel-v1: 198 new ordinary identities/preparations/prompts change.
// Only saju tuna personal/timing/ask mock bodies change (cycle ownership/coverage).
// All 199 catalog manifests and the spirit contract remain identical. Stored purchases are not regenerated.
// 2026-10-07 grounded recognition changes prompt requests only; all identities, preparations, validated bodies and manifests are unchanged.
// Topic-linked opening and reader-only evidence change request hashes; calculations, identities, validation and manifests stay fixed.
// 2026-10-10 D1: Ziwei yearly facts drop the natal-sihua copy and carry recalculated annual sihua, so the 19 rows that send yearlyLuck/yearlyTimeline change request hashes only.
// 2026-10-26 natal-core P6: saju chapter prompts carry the fixed 격국 line and rules, so the 50 saju-containing rows change request hashes only.
// 2026-11-02 temperament: 49 saju-bearing rows gain the shared conditional reading lens (compact at the provider boundary).
// Across all 199 rows, ids, prepares, validated mock results and catalog manifests remain fixed.
const EXPECTED = {
 "saju_mackerel:legacy": "fd39a242f217 0783049821f4 a5b1219ac6a1 4729015d54a5 42f2c5c373fe",
 "saju_mackerel:personal": "4f84ab794b8e 73db00bec5ba bcf4f54b1b5d c2d70a7b3a18 8c9adb9e6d01",
 "saju_mackerel:compatibility": "c5273f667ffe 974005794a47 e423e2b68cfa 55e83e57f700 163444337fa9",
 "saju_mackerel:love": "d34fab4265f7 db239c5578bd 5409790c1731 d8092781fa30 3e239ee154a7",
 "saju_mackerel:work": "d75dd71bca28 078c18aedad8 0647b749d118 581ab0f96374 1dfa9237efd8",
 "saju_mackerel:money": "2269ee04a912 c7c25fd1f916 538f1589b82a 5666783b6eb2 054738d4280d",
 "saju_mackerel:health": "2b05860b89ac 125a2d2012c6 141a837f8da7 43357615366e 6f349850e339",
 "saju_mackerel:marriage": "39fd7f2df685 db209251bd1b 2b59a087857c bc843a992f3d d0f64253c7e4",
 "saju_mackerel:movement": "284b12f18706 6417b16a9658 5533c0f34e6e 80d30827a033 2629d158d3bf",
 "saju_mackerel:ask": "1284fddae164 df1864861272 2f18a6a119e3 b3b77efa9c12 b9cb87c20d32",
 "saju_salmon:legacy": "fd5928a61d80 624d02839fc9 2754b0af6c06 f464955cce2d 5a931b290957",
 "saju_salmon:personal": "2347af783703 007acb8c33d3 13815884eaee 13ccd06fa07c 459c1c844aea",
 "saju_salmon:compatibility": "e909a7446fd5 87b4a8716347 9956f60be116 cfecae67051c 5ee9aa8dd2ae",
 "saju_salmon:love": "e3424258023b d586c334c34d 0ea63a41badc 1df9c620428b 8fe7b01b938d",
 "saju_salmon:work": "8e52b9053f30 904d79e32d1c a26a82a1b366 ca1c5ced65c8 fa41008e9044",
 "saju_salmon:money": "bfe5d5beb3d0 7db1bb7f9f3b 9b228fee53a9 cef4b15c8d7e 6ae138fbccb6",
 "saju_salmon:health": "bc05b7ec9e83 c84a58029fd9 50bd986cb29f ac404c65004c c2825221fee0",
 "saju_salmon:marriage": "f1d233245f5d c6e2199cc159 3a177b062e6a 16b2ab41b30a f9ab1067c762",
 "saju_salmon:movement": "6b1a6e08b5d6 ac3a754d6f51 4dd68f3888c0 c45512ab2658 7dfcbf891f12",
 "saju_salmon:ask": "db54101c4140 324b4689ebbd a4706a3ea07e 05853c4206fe 459c1c844aea",
 "saju_flounder:legacy": "cd594316b680 73bec20998ca 432a5f86b838 e0e2e379a0c0 d0a1fba4b309",
 "saju_flounder:personal": "9f0e382671a5 8080e2fb5d23 52d7f362e417 2bd1a2ac62dd 9092b43d5b23",
 "saju_flounder:compatibility": "5c560c0623a5 8c86b1127757 ff061921a48b 8769f3175161 3e8926b65705",
 "saju_flounder:love": "29d04360d300 ef3ec8bc523a 910d74f79421 804abafa8d73 703f985f1df5",
 "saju_flounder:work": "f6f915afdd31 5e8d10c6b19d 6933613bd59f fa7e73cbd21d 686fbc52450a",
 "saju_flounder:money": "efa2358bc9c1 711fa3ee5eea 1810118c9248 c8ed9171f1b4 6c151b1de8ff",
 "saju_flounder:health": "d3bc2885c8e9 23d5449e0fb8 c2703e45ce60 9a55257e6930 1944e876aec8",
 "saju_flounder:marriage": "f79ac33fc0f7 298e3bdbee69 cbc20c1514ef ec04bdca8ef3 c9a479d092d3",
 "saju_flounder:movement": "c76187faf3b5 9c7069f916cb 225d8d4bf7fd ecda8469f6d8 caadd5f9127a",
 "saju_flounder:ask": "979fe6673869 0135e288959d 24332158b97a 1c726900adce 9092b43d5b23",
 "saju_tuna:legacy": "356b024ce814 c4f73ced54a9 21796dcd102b d15e4795c96c a19a748c8350",
 "saju_tuna:personal": "7d578af159f3 8ff8c52ebbed 1a88aeebbd6a 04bfd62e8e1e 004fdfa8ed6a",
 "saju_tuna:compatibility": "f8642c297702 ddb80c76545d bdc0d9787317 3a18f69fc4c2 6e327a0ca069",
 "saju_tuna:timing": "18921fa9dc3a ef928a1d24f0 100e7712e6e9 6b38668a91d3 410bef112275",
 "saju_tuna:love": "f0eaae6bc658 3b0c3b300ec7 ad99d71af3a3 a37be30b2a6f 135beac68a67",
 "saju_tuna:work": "c7d4fe25ba4b 1e68db441795 557cda9509d9 1ee37ef3bf8c f96ef8e37722",
 "saju_tuna:money": "e83acdf4d7a6 fc109d104903 e9e1314a0fda 1e539b93c004 d0bff6c53db5",
 "saju_tuna:health": "9acfae2ce6a0 77e24789df8a 82e092c04d0b 77d03d7af861 0ff921b2a8bb",
 "saju_tuna:marriage": "17fde381a0ce b77e16648cea c12520506608 4cc29139ef07 0ec0359f02ad",
 "saju_tuna:movement": "dc1bca68fda8 de4a7f7edc63 f51ef642aea3 490974e25de3 128d0b22895e",
 "saju_tuna:ask": "470fd152414b 9802e6ae4e40 7d9362a4482c 526e3d2e59fa 004fdfa8ed6a",
 "ziwei_mackerel:legacy": "1459055e9f64 8b39241db5e6 448da2d7296e d8a434aa452d 2371774a80c3",
 "ziwei_mackerel:personal": "d2095f4cb8b4 1893664de189 016f1e926992 53ee302f4422 4d36af752c53",
 "ziwei_mackerel:money": "f3b4a92fe48d 698034be9663 c6012b5314fe d44271a0176c 49682968473e",
 "ziwei_mackerel:business": "ca853fd769f0 a860f8615bae 1b66872b715d 7060854ef9b6 8760a0a3cb97",
 "ziwei_mackerel:love": "c9ce1e295c83 26ec62b38b12 7381a9c7ce7f 7f70dcd84384 5263a982930a",
 "ziwei_mackerel:marriage": "1a2bb5b21527 10d635bdbbb2 e7819293ccd4 b985d0d2986c 34fd69b9fa1a",
 "ziwei_mackerel:health": "8ad18d0dcf33 109a432dcebf 08361e008e0b 57d921266171 5c5632463fed",
 "ziwei_mackerel:compatibility": "ac7b49fadf4c d6e5b0500ec5 a716ae078493 d8030486c36a 18e9ddeda17d",
 "ziwei_mackerel:ask": "f8d37ce6399f 8d4cd808eaa1 dbbcab095eea 205d35a63f27 11a73d36d268",
 "ziwei_salmon:legacy": "7d013818f9c9 4fca9b477485 63e2924d084d 0923075ed97e 3fbe37463d18",
 "ziwei_salmon:personal": "0b7feeb06fb7 c4c985fefc1f 5515a7fa7db7 58713471d73f e53afa1fd005",
 "ziwei_salmon:money": "30b700a6ac79 0e0e507b7639 0070024a93e9 9d0611b725aa 5b9032100edd",
 "ziwei_salmon:business": "5250d6ec35b4 c707a88e8f51 933d0093fef5 b219f5302e25 6369360a3c1a",
 "ziwei_salmon:love": "fae165e9fbf8 3710f5bdf155 c476deeef417 531378441765 04b6c4bb9963",
 "ziwei_salmon:marriage": "7dbfd2788397 79429b6fd374 5e5176087a89 10583ed0b276 87adae473ea9",
 "ziwei_salmon:health": "1d97b26ab68a 6b33f99af9e5 842b2a5906d8 ad5aa8135f99 68bd7a6f8c8f",
 "ziwei_salmon:compatibility": "086a87368774 42ca112c4fd9 9d1d79e34200 d55240acdca6 b2dde48c94ff",
 "ziwei_salmon:ask": "c9b054b767d3 0e28ba147890 c34b9f979029 1cd4c4dcea29 e53afa1fd005",
 "ziwei_flounder:legacy": "ab675d5516d3 1b5b5aba2039 9a2d06a35859 b2c7b3afe72b 9201b10cbef5",
 "ziwei_flounder:personal": "3a0c055aa7b6 4777dd52fce7 114c488c569c d4b7c2bf8692 379f9e9c59c7",
 "ziwei_flounder:money": "9202a42931c6 917196b48e0b 59d702e297f1 470d53599ed7 93ce966131ef",
 "ziwei_flounder:business": "a5e04ffa0d65 a5d235681b68 02b2c230e0c8 fcca332dd55e f57c13332209",
 "ziwei_flounder:love": "a1675d7b4907 748c510b24a7 e03a2c30ebfc ccc2875965b7 3641d17b484b",
 "ziwei_flounder:marriage": "d060e53f6e04 20a51183a0da 71becdb06f41 a901d000daeb 7617a833fc9e",
 "ziwei_flounder:health": "4c29ae27273e 968856135283 8a6812b91403 0688fb3c21c3 583e184502b9",
 "ziwei_flounder:compatibility": "77969eb2278b b74d29295173 f14884cce3ea 07144354163a 63bf3208b946",
 "ziwei_flounder:ask": "f0f7c15b137f d453e1af6d66 e37d37692c24 c457c5b7f2b6 379f9e9c59c7",
 "ziwei_tuna:legacy": "cd3c28740b2d ffc4ef90d6f1 6df80c644f7d 2483fb87f9c3 8d87087ff586",
 "ziwei_tuna:personal": "410661889360 cf8d8129ae32 ebe59dc27a2d a01d494fcb5c 4f4beb638beb",
 "ziwei_tuna:money": "062748ca9df5 de4aa68462f9 90a44f0490d7 1afff2b9f109 f3746b2a9fe7",
 "ziwei_tuna:business": "cf33dd97f67e 1388e984314b 6943e37fc342 6219fb91cfc5 ce52fe2adca8",
 "ziwei_tuna:love": "eb5564a368a4 8445eab7676b 297d2b6592f6 70df6635a0b5 300807ac1eec",
 "ziwei_tuna:marriage": "873accb48a98 522a9f7a89b1 100195cd2f05 edb8a0670249 93391b2a2e3b",
 "ziwei_tuna:health": "262fb7a38515 f1fbe5579bc5 c95dbc6a9eff 449553b250d8 65bbc46fd5db",
 "ziwei_tuna:compatibility": "0c2f3fd7ba7b fc3fdf6f49ea 0aa8f7dfb454 f8c5cb661fd7 3edd1557eb29",
 "ziwei_tuna:ask": "7af1ae953142 88c65591a7b5 34ba3b68138a 04ede67128a0 4f4beb638beb",
 "sukuyo_mackerel:legacy": "6c5845b75e5b 2811bad0028b f10ba468eef0 a449f043448f 09cac5e57c93",
 "sukuyo_mackerel:personal": "0a61226dc8a5 f37294ef213c d3e423c145b7 5d81d8861aed 60c2f71db056",
 "sukuyo_mackerel:compatibility": "27fde6510612 9c5e987f50cc 79f52f4820d8 7c8fbb017035 7dd8a795e33d",
 "sukuyo_mackerel:relationship": "176e9d1a3191 1267d5b99eb2 ae3c7ae89e77 5f41f101797d 51c64f67c10e",
 "sukuyo_mackerel:ask": "d565cc5384bc 8bc83bf7f746 3164ba0778b3 a7911e46235a c1b4a3466991",
 "sukuyo_salmon:legacy": "dfc1d45ea886 58448d534ab9 22f08b2937c5 b72cfebdfe27 40764a5a48f1",
 "sukuyo_salmon:personal": "73b73a3092b7 424ae8810cf4 cd0faa0b2680 9a39b75ba869 c7963d52d5c2",
 "sukuyo_salmon:compatibility": "fd7613441af7 d309a14fcd3b 202a43ff7d1d 511fc07919d3 cc372c1aa463",
 "sukuyo_salmon:relationship": "9eee3bb75b8f 299167b415ec a916caaecba5 675515733d62 4a2ab417052e",
 "sukuyo_salmon:ask": "8e0b9daaeaa1 33fe3790afe9 25515a5b3ae6 777030280c73 c7963d52d5c2",
 "sukuyo_flounder:legacy": "595d72ff068a 2c64ea7bf791 73083f6b8f44 a3a3c5ae25be 41630a4b9f1f",
 "sukuyo_flounder:personal": "655b049304ca 4d62e45c2528 af6a61e6aec6 5134f933585f 337c369df170",
 "sukuyo_flounder:compatibility": "44588e43f1f1 bedb6353fbe3 8238bc726a66 52fb8c9bfc45 3b18417c9ffd",
 "sukuyo_flounder:relationship": "676744ac1f10 a74bd067f63d 0c47e74ebf90 39655e32eb1b b69fd6f8148e",
 "sukuyo_flounder:ask": "19f0bec0141d fff09a435f92 cb14729204e2 8950a5fb9410 337c369df170",
 "sukuyo_tuna:legacy": "fc3bb70ae112 518c9a946ab4 83700e6eb73c 90218cf2bfde bbdcc5db3d05",
 "sukuyo_tuna:personal": "d2255f58d54a 23cc53da376f c532fdc9b603 70349d12137a 933a3eee4cc4",
 "sukuyo_tuna:compatibility": "ad30c87bfdee f9ec75234ba8 a6fc2f0f38e5 a47a1db94aa4 cf557e59d9fd",
 "sukuyo_tuna:relationship": "ccc767726a42 e2d67e0c65a7 c279ecc28b76 80d8843d3e6e 6371bf908ad4",
 "sukuyo_tuna:ask": "7398acfb95e0 55f6c4ed53d3 1ee3e1744194 e5cbd184afba 933a3eee4cc4",
 "vedic_mackerel:legacy": "4f5570c36030 709799dd22f0 95f901b08858 0096ff6a2f05 0ab96e7ba746",
 "vedic_mackerel:personal": "bec4847a30a2 e56f93811429 032b840ceea1 b4ca340d4b5d 3b771e8d6049",
 "vedic_mackerel:compatibility": "dc5216fc7bd2 98424fc9cb14 890186048df4 c60e004270a8 93639036c9de",
 "vedic_mackerel:health": "94b88d66350b be6b49584a64 9e8994cd3dfb a794e235952c 1d731a0d27b6",
 "vedic_mackerel:ask": "1846bbbdb8c2 c52b322093a9 a49b9dbf7d1c f0c0f46def80 0f802baef856",
 "vedic_salmon:legacy": "2d6c28795849 2de51c82ec3f aa59a2860443 a84871023771 d832b44c39d3",
 "vedic_salmon:personal": "cdc09a11655b f203fad2721b 835c69e1c88e 6ac5773867ba 5474c6f3d686",
 "vedic_salmon:compatibility": "49409b7c415c aaf3e4686ef4 7752f34d3c58 67213258e2bb fa9d3f4db03e",
 "vedic_salmon:health": "620d8750f1ca 9be8ea6765f1 f76bb9a4fa6d e75680000a4b f88b928d0896",
 "vedic_salmon:ask": "0c9d6f33aa88 94006cb5bc1e e17f6d252a1c c7eeedac1d4a 5474c6f3d686",
 "vedic_flounder:legacy": "f14c7768895c a1270a32c18e d7494a72d5d1 4caa5f878224 f4c3879ba491",
 "vedic_flounder:personal": "e3fed513a49f 797936c24f4e 9f0b841ca993 31af598f92b5 fc7c88f2f9c7",
 "vedic_flounder:compatibility": "6f1d50ac270b 8cb89bfb0dc0 18f306a61c66 68a0696b2005 42739f81cb7b",
 "vedic_flounder:health": "f9cdcb383dab 4f6e19f21f3d 4333b2aafae0 0ab77e276e4b 966635149b77",
 "vedic_flounder:ask": "3b135e4874c7 7ca4ea31551d 29c774106408 fa3757e16cf0 fc7c88f2f9c7",
 "vedic_tuna:legacy": "0eb28fa5e6ea 9eb74ceac25d 938f28d6516b 4ff2f14f79e8 9a50bce25627",
 "vedic_tuna:personal": "4327a12db79b 7ed8561175ac 1ea86f0cbb13 4eeee8d91d64 621ad1cb46ba",
 "vedic_tuna:compatibility": "58273a8ae81d a9f2987eb880 6fad4c5aa441 d205043cd2a7 81b70a1080b0",
 "vedic_tuna:timing": "188577efe11d e34c1ef969f7 b1de4b5d889d 057a78489289 d48d8fcb6c1c",
 "vedic_tuna:health": "498eae4d0156 25e526e0b48a 6b674882fc5f 5074bb2df060 2c61521bdda7",
 "vedic_tuna:ask": "421d2289a789 86f83f1e0589 6566dd5d70a1 841aaf39ded3 621ad1cb46ba",
 "astrology_mackerel:legacy": "e51a5e01dda9 c2a1be72cb4c 9a552dc1e0e8 35ad5816864e a01f7e3b5491",
 "astrology_mackerel:personal": "12c3ca714edd 6ecaf2df78d0 f58f617ca614 13ba36c1e3e4 97192bfd920b",
 "astrology_mackerel:compatibility": "d5c22439eb6d 8827a27b47a3 65c9a28e2129 d1a94dd80f87 947276fd4fb0",
 "astrology_mackerel:work": "0872288a7d22 43f054259ba0 958dc776340f baa45aa47698 e4a4f0f408bf",
 "astrology_mackerel:health": "9f029fc17d67 5a62a5390263 db7ea12ab5fd a193b0b8f149 d385b09c4704",
 "astrology_mackerel:ask": "d164520000d8 e158be4d6d3b 94459543637c 612e843cb82e 91f01265e663",
 "astrology_salmon:legacy": "e47724847d5f d5b45987b2c3 bb5a5eaa16e8 e2d178efdaee 86295650d714",
 "astrology_salmon:personal": "a53da79791d8 bee20870e63e 3fecc276abd2 86ca63e01edc 72ca7e92b68c",
 "astrology_salmon:compatibility": "9610fb124bdd 85ef1ef32cd8 ec7301b45d02 fa60dc20a202 44ac79cc8a00",
 "astrology_salmon:work": "c846929a87c2 6e72baf03e28 749a6e28ec5b cd8d5297ecdb fff231879a7a",
 "astrology_salmon:health": "6d9fdcce4bb6 87271540d486 0a6131c78ea4 0a10ab0d29f0 20e4a60a5d0a",
 "astrology_salmon:ask": "d4ba6b0c31a9 d2aae28d24f0 ae7ca85d56ea a668f895a00f 72ca7e92b68c",
 "astrology_flounder:legacy": "4c5380affba1 ffd8a2d0f762 105a1765310b 0f7e6ba31905 30093a83fd6a",
 "astrology_flounder:personal": "295f04802e40 e0e3c625b819 4b1890e70f68 e6d340adcb14 6c9e8804cea9",
 "astrology_flounder:compatibility": "d6c95cd79932 c3333536a391 fbdd6a91e111 b65345602c55 ec7069c5b342",
 "astrology_flounder:work": "1afce6174374 42d9058b05de bf05961b22d3 2c4120f140b5 39c8e4a84a00",
 "astrology_flounder:health": "ddeba6059018 cf00f3eb4af7 690905bb6ab2 153b7219e502 4d71440d56a5",
 "astrology_flounder:ask": "8822a83e9faa 63fd5eb97ea7 edf848f0312b 602dd4e175c9 6c9e8804cea9",
 "astrology_tuna:legacy": "02b06023eff5 f925cec96b5f 0e0c3e7b6387 a7c402d39a0b 448e1eeab4e4",
 "astrology_tuna:personal": "12b4149e79e3 44e8df2bd515 24e6a6bda3f0 f7f85730e598 24cb225a6499",
 "astrology_tuna:compatibility": "90243a278a20 92c2dfa1fbed e2ed93a62dff c5ab256d00aa 5a7751a54441",
 "astrology_tuna:work": "8d0e5d1bd6b0 107af092fdfa 6934124d07f7 f5192dd36591 22515b7f0512",
 "astrology_tuna:health": "8d1af0567569 3f3ce6e911a3 25049a283cef e15fcff350cb d1a3aa0ef9a0",
 "astrology_tuna:ask": "8777a917b06b 8754d0634a6f 9237e4e545ff 413eb8287adf 24cb225a6499",
 "tarot_mackerel:legacy": "9de5bfe75911 2d482ab0d709 b3062afa9fbe ba44c1332ca9 6aa275b457cb",
 "tarot_mackerel:choice": "df81395f0d5c 2dd0cbf7882d ef6d745fadbd c6d110f4cf29 3040b60d8f9a",
 "tarot_mackerel:love": "b8eebcfdce1a 9271826cf531 c1c7059eb4b7 9af4e3199486 ec43dbbb0b03",
 "tarot_mackerel:feelings": "886649f25a1c 79d933378c9b 8fb74ec60c1a d2f92c4c53e8 bc0e5ae95bf7",
 "tarot_mackerel:contact": "1fdf6236fd8c 11801ca188ef a013715d4e34 4ee3c2c06bec 21a5bd9065e1",
 "tarot_mackerel:reunion": "d15de15e33f0 44131d1f84ae 631f2a1c90ba 9fa9d19a0d4f df15382a96e6",
 "tarot_mackerel:compatibility": "0f27c577a06b 3641d65744b1 4473d55835a5 4bd28c918692 4d861b98fe65",
 "tarot_mackerel:career": "74328e6b6f1f ad1312782872 e67339db644f 3c33bc383612 13497923b755",
 "tarot_mackerel:money": "7fbb7fa0a780 26115ffd0186 7b72fd2bbfa2 63c03e027386 224b9c813d4f",
 "tarot_mackerel:healing": "59388b8fe1cb 8fe8bab1c2cb 70eb7f3636ea a1427bceda16 1eb77aa56722",
 "tarot_salmon:legacy": "5b9fa1218b45 224a2588a507 6978da8c181d aec1c40187eb c3a12d10a0fe",
 "tarot_salmon:choice": "74009905e2bb ba0fe20f8e7c 3e9357c61820 fa865bbf3830 0847bd77ffd7",
 "tarot_salmon:love": "19af7baadf99 2b75b9d20f43 bd2edf7d6f9e 53d9676ffe2b 827911f6ce9f",
 "tarot_salmon:feelings": "7c4c66a0df29 f1a24d82edaa b0e2d2671540 e90a68ddb485 70b9d4e56209",
 "tarot_salmon:contact": "eecaf88ed0e2 dc6b53c280bf 3b85931bf19f f30bbe742031 4941803d57e7",
 "tarot_salmon:reunion": "d9656d5c6a9d 0dc2c64694a8 19bc4f7cc429 1e56ad50dc19 44d11dd84fc6",
 "tarot_salmon:compatibility": "a348c79d986d 6254da3faa3c 5c12ed695025 31826a4c452a d804ba957030",
 "tarot_salmon:career": "56de65b82a10 2a1bafed16da c8c9bfebec8e c031bfaddddf f46beb4fa9d6",
 "tarot_salmon:money": "602cf255383d 30dba85573c2 3309e81674d8 b30ed18c75cd 21e2fafe34b6",
 "tarot_salmon:healing": "824f983271ee b3840d32ba2a 8a3cc9fd5a44 2abf20d8aee1 430442c7d301",
 "tarot_flounder:legacy": "8fc047fa8c8b c8c8be1a17b1 63f583589e4e 2e87e4b83f0b 200019185775",
 "tarot_flounder:choice": "414a23595a33 e045d2d89440 e6e33e8febc2 59f4247b9708 157bdc132835",
 "tarot_flounder:love": "20b90516caa6 8e5789c6c80d bb445656ac9d ec4ad01413ba cbc2d0bac5dd",
 "tarot_flounder:feelings": "99611f16b9ac 318b71cdd9d3 9a41f13f5e64 15c7f7083c70 155ee41a74e9",
 "tarot_flounder:contact": "be2ded516b7f 90edb66c329a 9af19359510d 97d22f088430 a58662eaa3b3",
 "tarot_flounder:reunion": "b696569a31ca f41dc2c7bd29 88442abc4f40 2b3b593d7efa 965f27fad840",
 "tarot_flounder:compatibility": "2d8dc0aff93c 43ecda4559e7 7720bb359c42 cf82ce7040ba 0bf12194b51a",
 "tarot_flounder:career": "2f6517d1b974 49b47fdd0d2f f512f3bfedc5 847667becfd2 d2acb7269ee1",
 "tarot_flounder:money": "f6fe1be79301 08a4c95afe62 18a3a4b5c360 63027624c785 21275b3046ea",
 "tarot_flounder:healing": "7530bccddee5 4af0936bca8f e30346b9541e c31935325177 0f7fa52555e7",
 "tarot_tuna:legacy": "d752a896960b 961c22fcc861 a61eabd39684 c8da201e064b cdfa81f3a8a1",
 "tarot_tuna:choice": "b10b6fda1154 de89b1d2afb6 b1aa8b001031 49fec8428427 e4dde4d5d80d",
 "tarot_tuna:love": "080da1df3506 501110c70e20 6d9ef89199b3 577edc40f2f0 f40bb48c0c1e",
 "tarot_tuna:feelings": "777177460814 2a097fc08271 77eba87c9597 4d589714a023 b25624fbfb68",
 "tarot_tuna:contact": "aaaf3c2a30d4 cd500a76d641 0dca72fb6e26 63455c1efba3 570e72f29211",
 "tarot_tuna:reunion": "e301692fc335 bd22cf7aa9ee b534eb62512c 2902a3112cb7 fc87f92e1b6c",
 "tarot_tuna:compatibility": "db2a0da1dbd3 3709f67e6051 42a9d8d23814 c4f89c83aa30 40fdc1754827",
 "tarot_tuna:career": "9f2b96b69e7e b5ef3309459d 01009f5a8145 b6ce71632f30 8b7cba3384f8",
 "tarot_tuna:money": "8c537b6a25d0 b85615478d7b 7b0dae28ce28 f4fe4398c3e2 3f92ccf43eb9",
 "tarot_tuna:healing": "95237eaf1eb6 fa91130f087d c9381592aaa5 7968e7e88f17 65e3551e850c",
 "fusion_saju_ziwei:legacy": "d8a3a1b9dc9e e86b8873564a b200a659dc5d 01b8c0a26570 8d73543657a4",
 "fusion_saju_ziwei:personal": "0c259c5813bd 46e9a493b4ea 0246882f1154 33a48af766c5 bfa4f82013fa",
 "fusion_saju_ziwei:ask": "f3f3931e2b47 7c3003991af5 b2d7a7fb5ae0 fd347c018553 8d73543657a4",
 "fusion_sukuyo_vedic:legacy": "b9668808c61a f93e0c39ed59 63b69d465003 777c928aa521 f5e2367a6a10",
 "fusion_sukuyo_vedic:personal": "7c34cff54083 04756d50a049 e2db4f63de14 d5e790d36a90 defabda6a501",
 "fusion_sukuyo_vedic:ask": "ea9582fba459 2081966e849a d026797211fd 7806e922d736 f5e2367a6a10",
 "fusion_astrology_tarot:legacy": "7eb0f10d7751 9be8042016cf 71d787ea5574 7fc900749a45 25e4aacb63c5",
 "fusion_astrology_tarot:personal": "e3271cce5dca 80f0050263ff 9523974247af 9ca60a986a60 656712d72276",
 "fusion_astrology_tarot:ask": "9c36a035236e fa657fa03143 bf7c0b6e12b9 8651d7d795ed 25e4aacb63c5",
 "fusion_all:legacy": "dce6cef7628a 61327d7b7d5a 1d7db4c702a4 a708693f6272 41723e0e4970",
 "fusion_all:personal": "6c1cec6e4f99 731370eb39c7 8b44226b46a7 c2b8f09b3c41 8d19aca0ff68",
 "fusion_all:ask": "19a87fc0d85a 6d89d343becb 49c294f117fc 72b9c0252d57 41723e0e4970",
 "saju_salmon@timeUnknown": "17320ec62b87 0fcf718068e3 aaf9ae7d712c c6146193713a -",
 "saju_salmon@timeUnknown:ask": "a8825288a49a 3f3ab794ac18 39ea94b73736 d8b9b75be424 -",
 "ziwei_salmon@noPlace": "b677ba32df09 e3fb22b2581f 5515a7fa7db7 58713471d73f -",
 "ziwei_salmon@noPlace:ask": "6539e4e533ea 08a6cdb921ca c34b9f979029 1cd4c4dcea29 -",
 "saju_mackerel@spirit": "7957bcfcf071 80526d5df92b dcb27fd81115 c3b521dd1883 -"
};

test('new concise preparations preserve calculation and identity contracts across products',{timeout:600000},async()=>{
  const actual={};
  for(const p of m.products)for(const k of kindsFor(p))actual[`${p.id}:${k?.id||'legacy'}`]=row(await prepared(p.id,k?.id),topicManifests(p,k));
  for(const [key,extra] of Object.entries(variants)){
    const [productId]=key.split('@');
    actual[key]=row(await prepared(productId,extra.mode?undefined:'personal',extra),'-');
    if(!extra.mode)actual[key+':ask']=row(await prepared(productId,'ask',extra),'-');
  }
  if(process.env.YEONGNYANGI_INVARIANCE_PRINT==='1'){
    const changed=Object.fromEntries(Object.entries(actual).filter(([key,value])=>EXPECTED[key]!==value));
    console.log('INVARIANCE_SNAPSHOT_BEGIN'+JSON.stringify(changed,null,1)+'INVARIANCE_SNAPSHOT_END');
  }
  if(process.env.YEONGNYANGI_INVARIANCE_UPDATE==='1'){
    const sourcePath=fileURLToPath(import.meta.url),source=readFileSync(sourcePath,'utf8');
    const start=source.indexOf('const EXPECTED = {'),end=source.indexOf('\n};',start)+3;
    assert.ok(start>=0&&end>start,'EXPECTED snapshot block must exist');
    writeFileSync(sourcePath,source.slice(0,start)+`const EXPECTED = ${JSON.stringify(actual,null,1)};`+source.slice(end));
    return;
  }
  assert.deepEqual(deliveryFailures,[],'every validated mock chapter must pass the delivery contract');
  // Fail closed: a new product or kind without a pinned row is not silently accepted.
  assert.deepEqual(Object.keys(actual).sort(),Object.keys(EXPECTED).sort());
  for(const key of Object.keys(EXPECTED))assert.equal(actual[key],EXPECTED[key],`${key}: id prepare requests validated manifests changed; refresh only for an intended change with YEONGNYANGI_INVARIANCE_PRINT=1`);
});

test('an unversioned client retains the original paid outline and delivery contract', async () => {
  globalThis.__invariance.rows = new Map();
  const restore = fixedWorld();
  try {
    const row = await m.prepareFortune({...env, CONSULTATION_ANSWER_VOICE_V1:'true'}, 'owner', {
      productId:'saju_mackerel', profileId:'self', timezone:'Asia/Seoul', consultationKind:'personal',
    });
    const snapshot = row.snapshot;
    assert.equal(snapshot.answerVoice, 'answer-voice-v4');
    const focus = new Set(), evidence = new Set();
    const previous = [];
    for (const chapter of snapshot.manifest) {
      const input = {chapter, analysis:m.snapshotAnalysis(snapshot), previous, locale:'ko',
        answerVoice:snapshot.answerVoice, deliveryContract:snapshot.deliveryContract};
      const body = await mockBody(input);
      let calls = 0;
      const provider = new m.StructuredChapterProvider({async generate(request) {
        calls++;
        assert.match(request.system,/초등학생/);
        const rules = JSON.parse(request.domainRules);
        focus.add(rules.narrativeTask);
        const ids = request.calculatedData.facts.map(fact => fact.id);
        assert.ok(ids.length, chapter.title);
        evidence.add(ids.join('|'));
        return {provider:'mock', model:'fixture', result:{...body,chapterId:chapter.id,complete:true}};
      }});
      const output = m.deliverChapter(await provider.generateChapter(input), input);
      assert.equal(calls,1);
      assert.equal(output.complete,true);
      previous.push(output);
    }
    assert.equal(focus.size,snapshot.manifest.length);
    assert.ok(evidence.size > 1);
  } finally { restore(); }
});

for (const domain of ['saju','ziwei','sukuyo','vedic','astrology']) {
  test(`a new ${domain} question purchase delivers its answer and independent life chapters`, async () => {
    globalThis.__invariance.rows = new Map();
    const restore = fixedWorld();
    try {
      const question = '수입을 늘리려면 어떻게 할까요?';
      const row = await m.prepareFortune({...env, CONSULTATION_ANSWER_VOICE_V1:'true'}, 'owner', {
        productId:`${domain}_mackerel`, profileId:'self', timezone:'Asia/Seoul', question,
        questionDecision:{version:'question-consultation-20261007', category:'money', target:'self',
          horizon:'current', period:'올해', situation:'일과 수입을 살펴보고 싶어요', options:'현재 역할 또는 다른 일', constraints:'생활비', confirmed:true},
      });
      const {snapshot} = row;
      const previous = [];
      const tasks = new Set();
      const roles = ['nature','answer','work','money','relationships','health','current','priorities'];
      assert.deepEqual(snapshot.manifest.map(chapter => chapter.key), roles.map(role => 'life-' + role));
      for (const chapter of snapshot.manifest) {
        const input = {chapter, analysis:m.snapshotAnalysis(snapshot), previous:[...previous], locale:'ko',
          answerVoice:snapshot.answerVoice, deliveryContract:snapshot.deliveryContract};
        const body = await mockBody(input);
        let calls = 0;
        const provider = new m.StructuredChapterProvider({async generate(request) {
          calls++;
          const rules = JSON.parse(request.domainRules);
          assert.match(request.system,/초등학생/);
          assert.ok(request.calculatedData.facts.length, chapter.key);
          assert.equal(rules.assignedQuestions.length, chapter.ordinal === 0 ? 1 : 0);
          if (chapter.ordinal === 0) assert.equal(rules.assignedQuestions[0].text, question);
          assert.ok(rules.narrativeTask, chapter.key);
          tasks.add(rules.narrativeTask);
          return {provider:'mock', model:'fixture', result:{...body,chapterId:chapter.id,complete:true}};
        }});
        const saved = m.deliverChapter(await provider.generateChapter(input), input);
        assert.equal(calls, 1);
        assert.equal(saved.complete, true);
        previous.push(saved);
      }
      assert.equal(tasks.size, roles.length);
    } finally { restore(); }
  });
}

const questionReportTiers = [
  ['saju_mackerel',0], ['saju_salmon',1], ['saju_flounder',2], ['saju_tuna',6],
  ['fusion_saju_ziwei',5], ['fusion_all',7],
];
const purchases = [
  ...questionReportTiers.map(([productId,limit]) => ({productId,limit,questionFirst:false})),
  ...questionReportTiers.filter(([productId]) => productId.startsWith('saju_'))
    .map(([productId,limit]) => ({productId,limit,questionFirst:true})),
];
for (const {productId,limit,questionFirst} of purchases) {
  test(`a completed ${productId} ${questionFirst ? 'question-first' : 'catalog'} report answers its purchased followups exactly once`, async () => {
    globalThis.__invariance.rows = new Map();
    let calls = 0;
    const restore = fixedWorld();
    try {
      const row = await m.prepareFortune(env,'owner',{
        productId,profileId:'self',timezone:'Asia/Seoul',consultationKind:'personal',
        question:'일에서 맡은 역할을 어떻게 조율할까요?',
        ...(questionFirst ? {questionDecision:{version:'question-consultation-20261007',category:'other',target:'self',
          horizon:'current',period:'올해',situation:'일이 늘어나고 있어요',options:'역할을 나누거나 마감 조율',constraints:'시간',confirmed:true}}
          : {questionReportVersion:1}),
      });
      assert.equal(row.snapshot.questionContract?.followups,limit);
      const {snapshot} = row;
      for (const chapter of snapshot.manifest) {
        const input = {chapter,analysis:m.snapshotAnalysis(snapshot),locale:'ko',deliveryContract:snapshot.deliveryContract};
        const body = await mockBody({...input,previous:[]});
        row.chapters.push(m.deliverChapter({...body,chapterId:chapter.id,complete:true},{...input,previous:row.chapters}));
      }
      row.state = 'COMPLETED';
      row.accessMethod = 'DIRECT_KRW';
      row.paymentId = 'mock-funded-' + productId;
      const original = sha(row.chapters);
      globalThis.__invariance.followup = packet => {
        calls++;
        assert.ok(packet.evidence.length);
        return {ok:true,finishReason:'STOP',text:JSON.stringify({kind:'answer',answered:true,
          text:'먼저 맡을 일을 한 가지 고르고, 함께 일할 사람에게 마감 전에 필요한 도움을 알려 보세요. '.repeat(80).slice(0,snapshot.questionContract.readingBudget.followup[1]),
          reason:'저장된 근거를 보면 역할을 정할 때 내가 조절할 수 있는 범위를 확인하는 편이 좋아요.',
          action:'이번 주에 끝낼 수 있는 작은 일을 적고 필요한 시간을 확인해 보세요.',sources:[packet.evidence[0].id]})};
      };
      assert.equal(m.conversationView(row).limit,limit);
      for (let i=0;i<limit;i++) {
        const background = '마감을 앞두고 동료와 일을 나누려 해요. '.repeat(70).slice(0,1150);
        const body = {id:crypto.randomUUID(),question:background + ` 일에서 ${i+1}번째로 살필 실행 조건이 궁금해요.`};
        let updated = await m.questionConversation(env,'owner',row._id,body);
        if (m.conversationView(updated).continuation) {
          assert.equal(calls,i);
          await m.questionConversation(env,'owner',row._id,{id:body.id,action:'continue'});
          updated = await m.questionConversation(env,'owner',row._id,body);
        }
        const view = m.conversationView(updated);
        assert.equal(view.used,i+1);
        assert.equal(view.remaining,limit-i-1);
        assert.equal(view.exchanges.at(-1).kind,'answer');
        assert.ok(view.exchanges.at(-1).text.includes('이번 주'));
        const replay = await m.questionConversation(env,'owner',row._id,body);
        assert.deepEqual(m.conversationView(replay).exchanges,view.exchanges);
        assert.equal(calls,i+1);
      }
      assert.equal(m.conversationView(row).closed,true);
      await assert.rejects(m.questionConversation(env,'owner',row._id,
        {id:crypto.randomUUID(),question:'다음에 무엇을 확인할까요?'}),e=>e.code==='QUESTION_CONVERSATION_CLOSED');
      assert.equal(calls,limit);
      assert.equal(sha(row.chapters),original);
    } finally { delete globalThis.__invariance.followup; restore(); }
  });
}
