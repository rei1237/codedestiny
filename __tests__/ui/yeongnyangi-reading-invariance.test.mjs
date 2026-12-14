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
// 2026-12-15 consultation-voice 2.1: persona/master voice and hedge cleanup change all 199 request hashes and 198 preparations
// (stored manifest instructions). The prevention limits section is retitled 나를 돕는 조건, so 104 flounder/tuna/fusion/tarot
// mock bodies that echo section titles change; the tarot per-card reading line changes 27 tarot salmon+ catalog manifests.
// All IDs stay fixed; stored purchases keep their saved manifests and are never regenerated.
const EXPECTED = {
 "saju_mackerel:legacy": "fd39a242f217 7391e5e58cae cd44874c9db1 4729015d54a5 42f2c5c373fe",
 "saju_mackerel:personal": "4f84ab794b8e 678f54e6a9af aa0ecef2f9e9 c2d70a7b3a18 8c9adb9e6d01",
 "saju_mackerel:compatibility": "c5273f667ffe 1bf573e2d9d8 4dbd90cd36ad 55e83e57f700 163444337fa9",
 "saju_mackerel:love": "d34fab4265f7 a48bb29b1a9a e4746fcdcc7c d8092781fa30 3e239ee154a7",
 "saju_mackerel:work": "d75dd71bca28 b75eb4fbcc40 190bd4ba802c 581ab0f96374 1dfa9237efd8",
 "saju_mackerel:money": "2269ee04a912 13f9019f8369 01d222e3c52a 5666783b6eb2 054738d4280d",
 "saju_mackerel:health": "2b05860b89ac 5cd87c6d5575 4fdf1a443e31 43357615366e 6f349850e339",
 "saju_mackerel:marriage": "39fd7f2df685 d6a2bce13948 b650366837eb bc843a992f3d d0f64253c7e4",
 "saju_mackerel:movement": "284b12f18706 fabf74bbf6dd 5d34320c550c 80d30827a033 2629d158d3bf",
 "saju_mackerel:ask": "1284fddae164 c44f4ce5e76f d7d6b2dc40c7 b3b77efa9c12 b9cb87c20d32",
 "saju_salmon:legacy": "fd5928a61d80 14eba99a2d7c 1cf716007383 f464955cce2d 5a931b290957",
 "saju_salmon:personal": "2347af783703 77a09e881a3e 7b21063322d0 13ccd06fa07c 459c1c844aea",
 "saju_salmon:compatibility": "e909a7446fd5 4a820f1b5d7d 9061e91c9cf2 cfecae67051c 5ee9aa8dd2ae",
 "saju_salmon:love": "e3424258023b 9d368c92ded5 fa76b1a54f72 1df9c620428b 8fe7b01b938d",
 "saju_salmon:work": "8e52b9053f30 ae97a80ac60a e6596bf46993 ca1c5ced65c8 fa41008e9044",
 "saju_salmon:money": "bfe5d5beb3d0 ab2d942ac349 8eea2602590d cef4b15c8d7e 6ae138fbccb6",
 "saju_salmon:health": "bc05b7ec9e83 af5b50674692 ca27e2ba864f ac404c65004c c2825221fee0",
 "saju_salmon:marriage": "f1d233245f5d 501acb337b4d f920e7b4a017 16b2ab41b30a f9ab1067c762",
 "saju_salmon:movement": "6b1a6e08b5d6 af33138f896a 6b810015db6e c45512ab2658 7dfcbf891f12",
 "saju_salmon:ask": "db54101c4140 4a66aa0d44a8 c2c0a5980b65 05853c4206fe 459c1c844aea",
 "saju_flounder:legacy": "cd594316b680 bf5e4fc0d305 ff35db95bd58 83eb9b9eb906 d0a1fba4b309",
 "saju_flounder:personal": "9f0e382671a5 f0f74b8d6961 30ee9698980c cb23a1503e28 9092b43d5b23",
 "saju_flounder:compatibility": "5c560c0623a5 de112d5bd402 abe26424ef47 8cc63b0d85ac 3e8926b65705",
 "saju_flounder:love": "29d04360d300 bdf31d7d4eeb fd35e34e82dc c5ca42188e7e 703f985f1df5",
 "saju_flounder:work": "f6f915afdd31 9040d0d5950b a5500f5e67e0 d3ffbbe50c46 686fbc52450a",
 "saju_flounder:money": "efa2358bc9c1 d40aade06bea bcc5ff512c9f 9b39161e75d8 6c151b1de8ff",
 "saju_flounder:health": "d3bc2885c8e9 893a940b3c94 03f825ebe7c5 1c5105f23590 1944e876aec8",
 "saju_flounder:marriage": "f79ac33fc0f7 27fdedb77795 7dd04a4e3789 6bde2adeaf05 c9a479d092d3",
 "saju_flounder:movement": "c76187faf3b5 a33d2da5261d 9d1a9eab48c0 a8202db2f7dd caadd5f9127a",
 "saju_flounder:ask": "979fe6673869 a8bd68fde2cb bb7566ac4d3a 93738c5bf7aa 9092b43d5b23",
 "saju_tuna:legacy": "356b024ce814 ac7659178248 80444e42326b b71f413f89b3 a19a748c8350",
 "saju_tuna:personal": "7d578af159f3 3c190f912fb0 1a16230a5519 c1be30277f00 004fdfa8ed6a",
 "saju_tuna:compatibility": "f8642c297702 3c576571af9b a2d5df254b43 3414585cb878 6e327a0ca069",
 "saju_tuna:timing": "18921fa9dc3a f539a9f9ddb7 9dbb4a0eaadb 9c8fde1895b4 410bef112275",
 "saju_tuna:love": "f0eaae6bc658 46dec6a33ec2 d01c58782e95 06b7f0f3a7c1 135beac68a67",
 "saju_tuna:work": "c7d4fe25ba4b f4273ba8e1b0 4e945370f676 26fe1ab67ecd f96ef8e37722",
 "saju_tuna:money": "e83acdf4d7a6 b3e454f9e474 6d2b530cf43b 984c327205f0 d0bff6c53db5",
 "saju_tuna:health": "9acfae2ce6a0 531f9e0301bf 32a7d0dea8d3 8fdff65d3e00 0ff921b2a8bb",
 "saju_tuna:marriage": "17fde381a0ce 657f9a671d2a c899cdd7dde8 a6319869bca4 0ec0359f02ad",
 "saju_tuna:movement": "dc1bca68fda8 9400b41dc455 44304ccc49ef ba3a160595b5 128d0b22895e",
 "saju_tuna:ask": "470fd152414b e1814502ed1e 3611881c863c cc166f7e21a5 004fdfa8ed6a",
 "ziwei_mackerel:legacy": "1459055e9f64 452ccafebfb8 a6449cd8c966 d8a434aa452d 2371774a80c3",
 "ziwei_mackerel:personal": "d2095f4cb8b4 eb7f29661d60 f47dca8ee21d 53ee302f4422 4d36af752c53",
 "ziwei_mackerel:money": "f3b4a92fe48d 0116ccc5544d 42d9fe19e5f8 d44271a0176c 49682968473e",
 "ziwei_mackerel:business": "ca853fd769f0 aa3ac794fd1f fffb0783bb42 7060854ef9b6 8760a0a3cb97",
 "ziwei_mackerel:love": "c9ce1e295c83 3ad706564bfd 6d8dffa9db1a 7f70dcd84384 5263a982930a",
 "ziwei_mackerel:marriage": "1a2bb5b21527 ff39bb4d47e8 f86735e92ddb b985d0d2986c 34fd69b9fa1a",
 "ziwei_mackerel:health": "8ad18d0dcf33 8a044b245d00 1335c253a535 57d921266171 5c5632463fed",
 "ziwei_mackerel:compatibility": "ac7b49fadf4c 1f7c0dbf1c88 245cad9966ff d8030486c36a 18e9ddeda17d",
 "ziwei_mackerel:ask": "f8d37ce6399f 139ad5a4d80f 01403605dc3a 205d35a63f27 11a73d36d268",
 "ziwei_salmon:legacy": "7d013818f9c9 b22bccee1b98 e4e1cc3aa408 0923075ed97e 3fbe37463d18",
 "ziwei_salmon:personal": "0b7feeb06fb7 aa16b84fac23 3248648231e6 58713471d73f e53afa1fd005",
 "ziwei_salmon:money": "30b700a6ac79 cdf0906a63d1 edee9d58ddc6 9d0611b725aa 5b9032100edd",
 "ziwei_salmon:business": "5250d6ec35b4 bc0cd1f3015a 7f6eb9c64fe2 b219f5302e25 6369360a3c1a",
 "ziwei_salmon:love": "fae165e9fbf8 d53ff25b329d 8772bdd0fe12 531378441765 04b6c4bb9963",
 "ziwei_salmon:marriage": "7dbfd2788397 81762f4d63d6 f042994d4c83 10583ed0b276 87adae473ea9",
 "ziwei_salmon:health": "1d97b26ab68a b58131dba989 672aa23a82f4 ad5aa8135f99 68bd7a6f8c8f",
 "ziwei_salmon:compatibility": "086a87368774 681c76b47025 785483d749e9 d55240acdca6 b2dde48c94ff",
 "ziwei_salmon:ask": "c9b054b767d3 661ba599e6c7 232731994caf 1cd4c4dcea29 e53afa1fd005",
 "ziwei_flounder:legacy": "ab675d5516d3 12c07d436ae9 97e2e2acbfcf b2b7e7fa95ee 9201b10cbef5",
 "ziwei_flounder:personal": "3a0c055aa7b6 0967ed5d34be cc4d60b4769d 99ba18a75633 379f9e9c59c7",
 "ziwei_flounder:money": "9202a42931c6 5286d5f1c9d2 3f1bb6c16027 4d2d62b1c25a 93ce966131ef",
 "ziwei_flounder:business": "a5e04ffa0d65 2b5c4dd86e2f 0cd651b12eaf 0b08be2d84f9 f57c13332209",
 "ziwei_flounder:love": "a1675d7b4907 31b18220e704 c41080790b51 1fb84fbe65d0 3641d17b484b",
 "ziwei_flounder:marriage": "d060e53f6e04 390f2b9e9f7e b99bc44840b7 1c8da68a28b6 7617a833fc9e",
 "ziwei_flounder:health": "4c29ae27273e a72fa1df52a5 cdc106019079 3282d4d20618 583e184502b9",
 "ziwei_flounder:compatibility": "77969eb2278b b50bba087142 438c29e17941 30ab39c767f2 63bf3208b946",
 "ziwei_flounder:ask": "f0f7c15b137f d2bf466dae20 dcdd9985fd09 7649e4898970 379f9e9c59c7",
 "ziwei_tuna:legacy": "cd3c28740b2d 9aa331205cba ad6728330480 6e23b4a68c35 8d87087ff586",
 "ziwei_tuna:personal": "410661889360 76ac02227c9b 93c8bb9aada8 aa94d0e832fe 4f4beb638beb",
 "ziwei_tuna:money": "062748ca9df5 599ce3825f23 275b3cf8f8c9 00c94aa58e24 f3746b2a9fe7",
 "ziwei_tuna:business": "cf33dd97f67e 7c226fcfa9d2 bd6c725c94f6 1a40d50646fd ce52fe2adca8",
 "ziwei_tuna:love": "eb5564a368a4 7171e159cc18 b0d1df5244df eb827020fad3 300807ac1eec",
 "ziwei_tuna:marriage": "873accb48a98 637e24e6fe44 6b61a2824b02 1a5c1da08345 93391b2a2e3b",
 "ziwei_tuna:health": "262fb7a38515 6a744e2b9e3d 9b931080a8a3 4ac09bf6b2bf 65bbc46fd5db",
 "ziwei_tuna:compatibility": "0c2f3fd7ba7b cd39e72b6d35 6382b211b082 40597d238c58 3edd1557eb29",
 "ziwei_tuna:ask": "7af1ae953142 9807cb5bd847 c2716c2408f0 266482ea5a3e 4f4beb638beb",
 "sukuyo_mackerel:legacy": "6c5845b75e5b 20382310d1c2 9220810738f6 a449f043448f 09cac5e57c93",
 "sukuyo_mackerel:personal": "0a61226dc8a5 66d174df55ed 74d823133bcf 5d81d8861aed 60c2f71db056",
 "sukuyo_mackerel:compatibility": "27fde6510612 47ac26ad1274 9ea129e178fb 7c8fbb017035 7dd8a795e33d",
 "sukuyo_mackerel:relationship": "176e9d1a3191 ddf8106b0bdf 329303f4fc4e 5f41f101797d 51c64f67c10e",
 "sukuyo_mackerel:ask": "d565cc5384bc 2cb2f8ef7cff a816a2c49351 a7911e46235a c1b4a3466991",
 "sukuyo_salmon:legacy": "dfc1d45ea886 0e7759ce2469 b72b9244f072 b72cfebdfe27 40764a5a48f1",
 "sukuyo_salmon:personal": "73b73a3092b7 350e2b2f6e5b f09a17549474 9a39b75ba869 c7963d52d5c2",
 "sukuyo_salmon:compatibility": "fd7613441af7 220994d684b3 937aaead9790 511fc07919d3 cc372c1aa463",
 "sukuyo_salmon:relationship": "9eee3bb75b8f 75769896e707 6b0503b938fa 675515733d62 4a2ab417052e",
 "sukuyo_salmon:ask": "8e0b9daaeaa1 b1a1eeb2870a 109f26881f32 777030280c73 c7963d52d5c2",
 "sukuyo_flounder:legacy": "595d72ff068a 3c48b667acfa 34d10c68f7c4 b47a83598eb1 41630a4b9f1f",
 "sukuyo_flounder:personal": "655b049304ca 36ac4ecab840 a7fa8aa46473 ad3e46f8f7e4 337c369df170",
 "sukuyo_flounder:compatibility": "44588e43f1f1 e70c71166466 7867bf2ab8f2 cd8fb7ce9be2 3b18417c9ffd",
 "sukuyo_flounder:relationship": "676744ac1f10 437ee05df51d 71cb3e93eac1 20a9e2d03b79 b69fd6f8148e",
 "sukuyo_flounder:ask": "19f0bec0141d ebb172e31b74 34669f6cd9f0 3c61404019b4 337c369df170",
 "sukuyo_tuna:legacy": "fc3bb70ae112 b764da30e78b eaba441f13d5 088a9f6903aa bbdcc5db3d05",
 "sukuyo_tuna:personal": "d2255f58d54a 5f98538e8d40 300273a69f1d ae5db054f0c4 933a3eee4cc4",
 "sukuyo_tuna:compatibility": "ad30c87bfdee 2bfac99fd1b0 4a9ecd1ac9cd e0faea95a6d9 cf557e59d9fd",
 "sukuyo_tuna:relationship": "ccc767726a42 430378b05ea1 80cdc15009b7 0d3646550aa4 6371bf908ad4",
 "sukuyo_tuna:ask": "7398acfb95e0 03a1d799065a 5a149810f676 b9ce35e534e4 933a3eee4cc4",
 "vedic_mackerel:legacy": "4f5570c36030 12414a7d61d2 9f37efbb090d 0096ff6a2f05 0ab96e7ba746",
 "vedic_mackerel:personal": "bec4847a30a2 5710686b7ce9 a012808f04e1 b4ca340d4b5d 3b771e8d6049",
 "vedic_mackerel:compatibility": "dc5216fc7bd2 73c831d44f86 784beaa51c4a c60e004270a8 93639036c9de",
 "vedic_mackerel:health": "94b88d66350b e1d054d9fbff 8bcfaa085968 a794e235952c 1d731a0d27b6",
 "vedic_mackerel:ask": "1846bbbdb8c2 3bb2b2823abe 58a93d2b51c7 f0c0f46def80 0f802baef856",
 "vedic_salmon:legacy": "2d6c28795849 900156bffc14 ba8e1f6809bc a84871023771 d832b44c39d3",
 "vedic_salmon:personal": "cdc09a11655b 8a97486a0039 320b99b6480d 6ac5773867ba 5474c6f3d686",
 "vedic_salmon:compatibility": "49409b7c415c 0d0edef39019 b0afe89aab25 67213258e2bb fa9d3f4db03e",
 "vedic_salmon:health": "620d8750f1ca c409d194302c 7ec501c0da7f e75680000a4b f88b928d0896",
 "vedic_salmon:ask": "0c9d6f33aa88 2b3920d1eba7 f0b8e364ca7d c7eeedac1d4a 5474c6f3d686",
 "vedic_flounder:legacy": "f14c7768895c 2e5d7242fe70 de8c641f9459 49dc9fd84db9 f4c3879ba491",
 "vedic_flounder:personal": "e3fed513a49f 8f9ea8bda482 15d9836d083b 84b276a2c54d fc7c88f2f9c7",
 "vedic_flounder:compatibility": "6f1d50ac270b 262411865d81 6f188b68a84f 8a5da848624a 42739f81cb7b",
 "vedic_flounder:health": "f9cdcb383dab 6fbdf672a651 8711e343ebce fa9eecbd483b 966635149b77",
 "vedic_flounder:ask": "3b135e4874c7 c70f332d1fc5 43aeb9c4b5d0 7d5182980bab fc7c88f2f9c7",
 "vedic_tuna:legacy": "0eb28fa5e6ea 1069126e98d8 2cbb06e7d5dd 7b576c5ad60e 9a50bce25627",
 "vedic_tuna:personal": "4327a12db79b 8a3582b14c1c 4b3c65b575e1 be609131f1ee 621ad1cb46ba",
 "vedic_tuna:compatibility": "58273a8ae81d d522bf609c0a 2375bdaf145e 19e4b56b5f51 81b70a1080b0",
 "vedic_tuna:timing": "188577efe11d 4534d689d287 6fc784a78821 d7624bfb391d d48d8fcb6c1c",
 "vedic_tuna:health": "498eae4d0156 07d1675175b3 62f1eee3229e 69274710e7cb 2c61521bdda7",
 "vedic_tuna:ask": "421d2289a789 d06a7bc6e14c 2ea32e0bcab7 dc6bdd6d5870 621ad1cb46ba",
 "astrology_mackerel:legacy": "e51a5e01dda9 c9466d797f4d fbad6a7b7965 35ad5816864e a01f7e3b5491",
 "astrology_mackerel:personal": "12c3ca714edd abf635be3e34 28d8bf1a1388 13ba36c1e3e4 97192bfd920b",
 "astrology_mackerel:compatibility": "d5c22439eb6d b32b1a774abf 1e389e17a028 d1a94dd80f87 947276fd4fb0",
 "astrology_mackerel:work": "0872288a7d22 c658b673dd42 6d883f2fd90d baa45aa47698 e4a4f0f408bf",
 "astrology_mackerel:health": "9f029fc17d67 466f0617889b 076827711ce7 a193b0b8f149 d385b09c4704",
 "astrology_mackerel:ask": "d164520000d8 6835154de8f2 66a9c0752f39 612e843cb82e 91f01265e663",
 "astrology_salmon:legacy": "e47724847d5f 71519f9f4dcc bfb74114bfa7 e2d178efdaee 86295650d714",
 "astrology_salmon:personal": "a53da79791d8 f388b786b07f e95dac06c4f7 86ca63e01edc 72ca7e92b68c",
 "astrology_salmon:compatibility": "9610fb124bdd 038b0893aecb 743220d3977c fa60dc20a202 44ac79cc8a00",
 "astrology_salmon:work": "c846929a87c2 67b0fa08d916 2f1e6c3e9554 cd8d5297ecdb fff231879a7a",
 "astrology_salmon:health": "6d9fdcce4bb6 4501695e7984 594d2ae9c8c9 0a10ab0d29f0 20e4a60a5d0a",
 "astrology_salmon:ask": "d4ba6b0c31a9 9259c372d48d 8a50552fc5e0 a668f895a00f 72ca7e92b68c",
 "astrology_flounder:legacy": "4c5380affba1 514b019c4659 6b1cd67d3203 4756edcc96ea 30093a83fd6a",
 "astrology_flounder:personal": "295f04802e40 47eacff33ae7 0f49e3b5641c f8cb33236c6f 6c9e8804cea9",
 "astrology_flounder:compatibility": "d6c95cd79932 f9d5684d2b2d a673fcf862b9 b6dae98636e2 ec7069c5b342",
 "astrology_flounder:work": "1afce6174374 b51cb5428879 e47bd24255cc a7efb5244a73 39c8e4a84a00",
 "astrology_flounder:health": "ddeba6059018 d3b77fa806c6 1e22e292cc53 537dc3649ad8 4d71440d56a5",
 "astrology_flounder:ask": "8822a83e9faa 42b256c29237 84bdd2ad0eb4 ba382add6940 6c9e8804cea9",
 "astrology_tuna:legacy": "02b06023eff5 83f36b34bb3f 2d038cfd19a7 f8c341bca058 448e1eeab4e4",
 "astrology_tuna:personal": "12b4149e79e3 c3a10d45cd81 73876cb82061 d610c04bcce7 24cb225a6499",
 "astrology_tuna:compatibility": "90243a278a20 9193ae2f2acc d844ddac6ad9 d6eb3b9dc8a6 5a7751a54441",
 "astrology_tuna:work": "8d0e5d1bd6b0 1aa19445659d b656af85caef beadf61c1603 22515b7f0512",
 "astrology_tuna:health": "8d1af0567569 a201b91bbfdc 2b2e4f0c280e 792a88cfccbe d1a3aa0ef9a0",
 "astrology_tuna:ask": "8777a917b06b 851b3ac216fe 4e95958eba64 e638bcd9a2a1 24cb225a6499",
 "tarot_mackerel:legacy": "9de5bfe75911 eccfa0ebd8e0 e58ab9a2e52c ba44c1332ca9 6aa275b457cb",
 "tarot_mackerel:choice": "df81395f0d5c 8ac4fbde1b90 21b32e1ddf7d c6d110f4cf29 3040b60d8f9a",
 "tarot_mackerel:love": "b8eebcfdce1a cfc4e4710e45 783907d13842 9af4e3199486 ec43dbbb0b03",
 "tarot_mackerel:feelings": "886649f25a1c 8721e7a6e6d9 8b9a27e76135 d2f92c4c53e8 bc0e5ae95bf7",
 "tarot_mackerel:contact": "1fdf6236fd8c 494d8b68ae06 7edda40005b8 4ee3c2c06bec 21a5bd9065e1",
 "tarot_mackerel:reunion": "d15de15e33f0 ed473abb7ff6 9e9c623aadaa 9fa9d19a0d4f df15382a96e6",
 "tarot_mackerel:compatibility": "0f27c577a06b 865086dad741 905bd640b543 4bd28c918692 4d861b98fe65",
 "tarot_mackerel:career": "74328e6b6f1f d2717434f9a0 d5e3dfc79e76 3c33bc383612 13497923b755",
 "tarot_mackerel:money": "7fbb7fa0a780 6e74251fd488 f678d5c0c04e 63c03e027386 224b9c813d4f",
 "tarot_mackerel:healing": "59388b8fe1cb 85979b712dc7 980185e7cb7e a1427bceda16 1eb77aa56722",
 "tarot_salmon:legacy": "5b9fa1218b45 6891aa69acba 8a05dec58f61 aec1c40187eb c3a12d10a0fe",
 "tarot_salmon:choice": "74009905e2bb aa105c8e8c95 6f19ba7adcbd fa865bbf3830 e907c8ea737c",
 "tarot_salmon:love": "19af7baadf99 79ee2877b0fa aa39fa2c87fa 53d9676ffe2b 9f8eb782dc00",
 "tarot_salmon:feelings": "7c4c66a0df29 3e1a76f03326 89bd042419af e90a68ddb485 afb139429093",
 "tarot_salmon:contact": "eecaf88ed0e2 5cb351f84547 2a10ac593b97 f30bbe742031 e29194a78848",
 "tarot_salmon:reunion": "d9656d5c6a9d 2df6574551cf 0fadee9654b4 1e56ad50dc19 c2e02511894f",
 "tarot_salmon:compatibility": "a348c79d986d 531af6cc6490 adb97c3226b8 31826a4c452a 64cb1d618363",
 "tarot_salmon:career": "56de65b82a10 3c120de818cb 2bb2cb384935 c031bfaddddf 97a223eae43a",
 "tarot_salmon:money": "602cf255383d 3c5c6343c9f0 7014fb16b575 b30ed18c75cd 1f82be6ac9df",
 "tarot_salmon:healing": "824f983271ee 79aab34d11df e73866f45b76 2abf20d8aee1 c703443c87de",
 "tarot_flounder:legacy": "8fc047fa8c8b 1406e58863d2 20cc6934823b 1468366c6132 200019185775",
 "tarot_flounder:choice": "414a23595a33 aefa97ac97b0 c4ce046c82c7 ca28acbb17d1 2966cff73b96",
 "tarot_flounder:love": "20b90516caa6 64535c8cb593 d1dcb687dad8 caf701f07bbc 7ef8347b3ac5",
 "tarot_flounder:feelings": "99611f16b9ac ea7f2ce8b4f9 58a38d75367a b02b9c5a53d0 dbb3661a1be0",
 "tarot_flounder:contact": "be2ded516b7f 4c0e04516454 29fa879e4c33 a5b1b390b813 f188f75af8fe",
 "tarot_flounder:reunion": "b696569a31ca d911a1c87248 cb64ec4779bf b38c3771686d 72d256aacddc",
 "tarot_flounder:compatibility": "2d8dc0aff93c 16176681ee93 b775fa9cae69 366331fcc130 21a964210db1",
 "tarot_flounder:career": "2f6517d1b974 c4f0828ce4ae 47a9b4476f8e c806a14c4f18 dbeb861652be",
 "tarot_flounder:money": "f6fe1be79301 28667595de16 784b8f5a5d6f 8f88d64d387f 8e69e65a2680",
 "tarot_flounder:healing": "7530bccddee5 95b60d486cf6 6edf51ac5292 3ede4c8d41cd 2e0bd00c1639",
 "tarot_tuna:legacy": "d752a896960b 35d858d24c05 62b16027d28b 568b55304598 cdfa81f3a8a1",
 "tarot_tuna:choice": "b10b6fda1154 f01d7c993abd 6dbaafe64947 db76812c9105 ba11f2a88ba8",
 "tarot_tuna:love": "080da1df3506 1e569eb0a159 2ec34e23d630 92b81766acf3 7fd45ecdc5b9",
 "tarot_tuna:feelings": "777177460814 1a9b72ea85d7 efdc7c508779 cf4d52428349 e9e8d2fec92e",
 "tarot_tuna:contact": "aaaf3c2a30d4 b9500fd21dc0 83fc4a013a7f 845bccb96943 370b57e2cc2e",
 "tarot_tuna:reunion": "e301692fc335 a85a5f48995d c8f1fbd8b8cf 4e69d4f53374 b23f2397f1c7",
 "tarot_tuna:compatibility": "db2a0da1dbd3 c35b1566679a 307187b02a2a 994f92016c03 fb53ab2037dc",
 "tarot_tuna:career": "9f2b96b69e7e 8c24faa14a1b 0e83acb048ce 87c3bfc0aa71 e43fc3efc95b",
 "tarot_tuna:money": "8c537b6a25d0 3a60c2345773 d72c25c6a9dd a41ec7c5822f c82f2293a604",
 "tarot_tuna:healing": "95237eaf1eb6 e07426406aae 5c344c2f01f5 dffe6ac8dadf 4655facfa006",
 "fusion_saju_ziwei:legacy": "d8a3a1b9dc9e 712012885a26 31ce0622d1af ebc8a22b65a2 8d73543657a4",
 "fusion_saju_ziwei:personal": "0c259c5813bd 0997b36824a7 d5d991a15d88 f2887b4ebe58 bfa4f82013fa",
 "fusion_saju_ziwei:ask": "f3f3931e2b47 00e09b9ca4a9 fc6cbfeca093 64adbf0caa7a 8d73543657a4",
 "fusion_sukuyo_vedic:legacy": "b9668808c61a 6dbb7b37209c 20f5f26e0ae6 fbe8beed5e21 f5e2367a6a10",
 "fusion_sukuyo_vedic:personal": "7c34cff54083 4c1b0ede5d3f 49513fd442be 23eab814d94c defabda6a501",
 "fusion_sukuyo_vedic:ask": "ea9582fba459 85feff9d0474 9a0f5ef703c9 3b898b0719d5 f5e2367a6a10",
 "fusion_astrology_tarot:legacy": "7eb0f10d7751 1cb495d139b2 1016bb423087 a82f845d01b9 25e4aacb63c5",
 "fusion_astrology_tarot:personal": "e3271cce5dca 03deefe733e4 c8151e20862b 94b3e548187a 656712d72276",
 "fusion_astrology_tarot:ask": "9c36a035236e 01f09bc74f27 c78a5440720f 7555cf7c6d31 25e4aacb63c5",
 "fusion_all:legacy": "dce6cef7628a 0cc7bc1cf554 b84de1c7b1f9 b1a0f1cf8543 41723e0e4970",
 "fusion_all:personal": "6c1cec6e4f99 5b5caee6a3fd 34b970c2eab1 5f9fa85eb9a5 8d19aca0ff68",
 "fusion_all:ask": "19a87fc0d85a ee810b2f5b6c ecfdd1578389 db8f29c71339 41723e0e4970",
 "saju_salmon@timeUnknown": "17320ec62b87 541bf70861a5 7f4d5ed06f91 c6146193713a -",
 "saju_salmon@timeUnknown:ask": "a8825288a49a 573791a3d95f 40bf8f95d575 d8b9b75be424 -",
 "ziwei_salmon@noPlace": "b677ba32df09 d7e3402bf3bf 3248648231e6 58713471d73f -",
 "ziwei_salmon@noPlace:ask": "6539e4e533ea f2e307c837c6 232731994caf 1cd4c4dcea29 -",
 "saju_mackerel@spirit": "7957bcfcf071 80526d5df92b ed5fa95c5151 c3b521dd1883 -"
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
