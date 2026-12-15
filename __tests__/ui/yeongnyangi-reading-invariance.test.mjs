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
// 2026-12-15 consultation-voice 2.1b: new Korean books mark their closing chapter with practiceVersion (prepare, 198 rows),
// that chapter's request carries the practice prompt and schema (requests, 198), and the mock writes its practice plan
// (validated, 198). IDs and catalog manifests stay fixed; stored manifests have no marker and render as saved.
// 2026-12-15 consultation-voice 2.1e: the same new Korean books (연이·네오 included) mark every chapter with supplementVersion
// (prepare, 198 rows); mock chapters whose stored-card position runs short or whose opening temperament chapter cites no
// selected engine fact get deterministic sentences (validated, 108). Requests, IDs and catalog manifests stay fixed.
const EXPECTED = {
 "saju_mackerel:legacy": "fd39a242f217 513c0ba0b2f6 192a1345e67e fae2e3a44ec8 42f2c5c373fe",
 "saju_mackerel:personal": "4f84ab794b8e 937a0a4e577f f78ad308945d 7826198247a4 8c9adb9e6d01",
 "saju_mackerel:compatibility": "c5273f667ffe 10d40f0899e5 ba569ec19d1c c61ec1a722fd 163444337fa9",
 "saju_mackerel:love": "d34fab4265f7 11084f4575b7 41615def82ba 461ba7fe33f7 3e239ee154a7",
 "saju_mackerel:work": "d75dd71bca28 1114116894d7 e1ae0c767b81 33ba15245a40 1dfa9237efd8",
 "saju_mackerel:money": "2269ee04a912 42e1372e175d c933b8b6ff0d 41c4bdbf4c72 054738d4280d",
 "saju_mackerel:health": "2b05860b89ac ececd4ed1ec4 ee529b3245c7 9d71b8fcd430 6f349850e339",
 "saju_mackerel:marriage": "39fd7f2df685 ff5b0992d9e3 175facc194c0 04e04f1045b9 d0f64253c7e4",
 "saju_mackerel:movement": "284b12f18706 0cf3bed6a0f5 f60938d39399 31efcdff766e 2629d158d3bf",
 "saju_mackerel:ask": "1284fddae164 0520ff7a19dc ebd6d98f190e 9bdfc4d6f452 b9cb87c20d32",
 "saju_salmon:legacy": "fd5928a61d80 2dac8298b8a6 99783cbb2579 58d683f60721 5a931b290957",
 "saju_salmon:personal": "2347af783703 572d75a7379c 776f0b8c113a cca17b46cc68 459c1c844aea",
 "saju_salmon:compatibility": "e909a7446fd5 833581e8c96d 7474818b91cd 11a7c1a93891 5ee9aa8dd2ae",
 "saju_salmon:love": "e3424258023b 7b08d1ea87cf 486900509cec aeb40796ac9c 8fe7b01b938d",
 "saju_salmon:work": "8e52b9053f30 2efd08b2f490 9979f121f993 f16579c51c8b fa41008e9044",
 "saju_salmon:money": "bfe5d5beb3d0 3a5b056d3766 1fa113919599 433ade16c1d3 6ae138fbccb6",
 "saju_salmon:health": "bc05b7ec9e83 72d10ff3798d 8b5f352b37d1 7507d82e7eb4 c2825221fee0",
 "saju_salmon:marriage": "f1d233245f5d 292cac002f77 fa2778888234 50ec345ce618 f9ab1067c762",
 "saju_salmon:movement": "6b1a6e08b5d6 f40dbf43c0b0 45bbcac50658 3c291e2a665d 7dfcbf891f12",
 "saju_salmon:ask": "db54101c4140 ec27d17bea9c c881dcedaba1 0d8099d853a9 459c1c844aea",
 "saju_flounder:legacy": "cd594316b680 9a6df162f7ca 0ac6dfa57531 7c7ffdecbd8e d0a1fba4b309",
 "saju_flounder:personal": "9f0e382671a5 f91f7de481bd 779255f352ec f4c0b20c7dcc 9092b43d5b23",
 "saju_flounder:compatibility": "5c560c0623a5 83352e5e6895 2e69dbb59075 fbb14f2f149e 3e8926b65705",
 "saju_flounder:love": "29d04360d300 272cd5f48073 eb7b5b1b2286 90a8d28efd20 703f985f1df5",
 "saju_flounder:work": "f6f915afdd31 3a63f80b03b8 8a17957a4ada 5ba4b5b01c27 686fbc52450a",
 "saju_flounder:money": "efa2358bc9c1 7a529e3db84e 0e74e303fd5b 44a9806ce59a 6c151b1de8ff",
 "saju_flounder:health": "d3bc2885c8e9 e74ab39acfd9 89eff4fd8acb 8ae7d484f067 1944e876aec8",
 "saju_flounder:marriage": "f79ac33fc0f7 b4f38cb2686f 88eb08fb1efd 17d608acadf7 c9a479d092d3",
 "saju_flounder:movement": "c76187faf3b5 5df33a808010 8c5da2f92e3c c574e4bf8f31 caadd5f9127a",
 "saju_flounder:ask": "979fe6673869 b7932e43dfc8 a238ef23ca5a a8bdf0320bd2 9092b43d5b23",
 "saju_tuna:legacy": "356b024ce814 606c67a78c2b 34ffeb626081 33b63aa99794 a19a748c8350",
 "saju_tuna:personal": "7d578af159f3 c74ed8b6cb17 fcaf1b2200fb 6c90284d8bb4 004fdfa8ed6a",
 "saju_tuna:compatibility": "f8642c297702 c67a684a21f0 265167b24639 be9877c16a6b 6e327a0ca069",
 "saju_tuna:timing": "18921fa9dc3a f95b0838be6b 14eb06e8e37c 25880b6c4a20 410bef112275",
 "saju_tuna:love": "f0eaae6bc658 65a06f674ee3 f4e2f8e6d274 fbf3f5ce3abb 135beac68a67",
 "saju_tuna:work": "c7d4fe25ba4b 3be9bb42299a 034feb512261 fbfe3360a0c6 f96ef8e37722",
 "saju_tuna:money": "e83acdf4d7a6 52f590e5352b 1f414be109a2 6afdd944bea8 d0bff6c53db5",
 "saju_tuna:health": "9acfae2ce6a0 00d60015b534 c6d060007216 419be5f418c7 0ff921b2a8bb",
 "saju_tuna:marriage": "17fde381a0ce 60b02fb78c61 a6b0cd1f37f5 ea1087d9da6b 0ec0359f02ad",
 "saju_tuna:movement": "dc1bca68fda8 251fa791a9e8 1d436f8c3c17 eb0860a77141 128d0b22895e",
 "saju_tuna:ask": "470fd152414b d9598c778927 6d9e9caa6113 152b4ed5f0e6 004fdfa8ed6a",
 "ziwei_mackerel:legacy": "1459055e9f64 37d0b7d3b844 a5a2f17fd6b8 7469ae4b0a81 2371774a80c3",
 "ziwei_mackerel:personal": "d2095f4cb8b4 a1b34dce5e12 a6b7347225a3 602ccf871f71 4d36af752c53",
 "ziwei_mackerel:money": "f3b4a92fe48d d293cbd255d8 f5e00d045a4b 3281397bd2bb 49682968473e",
 "ziwei_mackerel:business": "ca853fd769f0 f3097ecc58ea 9353c4e230e2 b574b83e4ade 8760a0a3cb97",
 "ziwei_mackerel:love": "c9ce1e295c83 dab05a317487 3e9572752b04 0de6167a3171 5263a982930a",
 "ziwei_mackerel:marriage": "1a2bb5b21527 bcd5bdc2b7cf f246f2d29818 409442a54cdb 34fd69b9fa1a",
 "ziwei_mackerel:health": "8ad18d0dcf33 295f6c650ed8 59b0e9b33253 ff8b21fabfb5 5c5632463fed",
 "ziwei_mackerel:compatibility": "ac7b49fadf4c ab1e0c6096b1 0387df2511bd 9441847869a5 18e9ddeda17d",
 "ziwei_mackerel:ask": "f8d37ce6399f 23bb7fa8e32e 3e2969d0808c db8e0a622767 11a73d36d268",
 "ziwei_salmon:legacy": "7d013818f9c9 6fbeadce4e90 440f89cd4e7c 334dad3482cf 3fbe37463d18",
 "ziwei_salmon:personal": "0b7feeb06fb7 1dfd455b5e34 0eb4c8b8ae65 57ae44579c8e e53afa1fd005",
 "ziwei_salmon:money": "30b700a6ac79 e483fd5c0c7f ef734b7eda27 71f47302c8f0 5b9032100edd",
 "ziwei_salmon:business": "5250d6ec35b4 f9a10338a1ae 780ca906d062 7ca6140ae501 6369360a3c1a",
 "ziwei_salmon:love": "fae165e9fbf8 25020aeac43b b58ed2dad6db e5bf1a711ef5 04b6c4bb9963",
 "ziwei_salmon:marriage": "7dbfd2788397 ef4ce06540dc b501df2e7013 e9842d702ef1 87adae473ea9",
 "ziwei_salmon:health": "1d97b26ab68a 3fd389087062 4ab6c7d12946 f63b0a4cee77 68bd7a6f8c8f",
 "ziwei_salmon:compatibility": "086a87368774 3e8baace0364 94dda7e490f1 f86887eeb8e9 b2dde48c94ff",
 "ziwei_salmon:ask": "c9b054b767d3 3c445387f272 c6ffb1548603 936d0eda1fc6 e53afa1fd005",
 "ziwei_flounder:legacy": "ab675d5516d3 0d562b8fb0dd 9d7d63973679 c93213e21ea7 9201b10cbef5",
 "ziwei_flounder:personal": "3a0c055aa7b6 e372b72b95d5 9215c87a0ff0 8df62d231c03 379f9e9c59c7",
 "ziwei_flounder:money": "9202a42931c6 b2998c17df55 924d9bc7b84f e723a0f1a9b5 93ce966131ef",
 "ziwei_flounder:business": "a5e04ffa0d65 6a168e67f5c1 2b834ed5bcc8 f14979bdaa65 f57c13332209",
 "ziwei_flounder:love": "a1675d7b4907 1b478f17dc15 4f012f51073a 687c48147005 3641d17b484b",
 "ziwei_flounder:marriage": "d060e53f6e04 390edfa0f549 30fc983bb6ec cc2546c05146 7617a833fc9e",
 "ziwei_flounder:health": "4c29ae27273e c0bea7cb417f 097da7c42214 c3aa025af7ee 583e184502b9",
 "ziwei_flounder:compatibility": "77969eb2278b 46dbc905671e 10a7deb2449b 2faa06fe2315 63bf3208b946",
 "ziwei_flounder:ask": "f0f7c15b137f 38d4a18eeb7a 035473d00e7b bbbece362b62 379f9e9c59c7",
 "ziwei_tuna:legacy": "cd3c28740b2d 4ea2ed9417f9 b0f4153dc3bb 2ef853e707b4 8d87087ff586",
 "ziwei_tuna:personal": "410661889360 73520b959a40 89211824001e 9ce0c8d30cfe 4f4beb638beb",
 "ziwei_tuna:money": "062748ca9df5 3f2125803b20 075b0cb9227a 88b269facde0 f3746b2a9fe7",
 "ziwei_tuna:business": "cf33dd97f67e f67243b10525 0b6a0e324a9d d675791ff93d ce52fe2adca8",
 "ziwei_tuna:love": "eb5564a368a4 80f9ef65e5b4 bec4612616ee 8c618c482ff4 300807ac1eec",
 "ziwei_tuna:marriage": "873accb48a98 f058c25f4276 5eab71bf915d 30cb9c114ef0 93391b2a2e3b",
 "ziwei_tuna:health": "262fb7a38515 4bd28ebe243a 7a82b8062a49 9bcb9a801a91 65bbc46fd5db",
 "ziwei_tuna:compatibility": "0c2f3fd7ba7b fdb7b1018ed7 149cb837c8db a379e0261fca 3edd1557eb29",
 "ziwei_tuna:ask": "7af1ae953142 8bdf2bd27c62 675249036423 997097799113 4f4beb638beb",
 "sukuyo_mackerel:legacy": "6c5845b75e5b 8395df07a2c5 22ab57b16962 d06aaf6b8328 09cac5e57c93",
 "sukuyo_mackerel:personal": "0a61226dc8a5 59e14a0c24da 70a26ad9306d cb5bcdb85b6b 60c2f71db056",
 "sukuyo_mackerel:compatibility": "27fde6510612 c9cd078f002a 820a3d2af357 4caacb2f87a0 7dd8a795e33d",
 "sukuyo_mackerel:relationship": "176e9d1a3191 b207d0010806 9c476524b47b 35277a52cd91 51c64f67c10e",
 "sukuyo_mackerel:ask": "d565cc5384bc caa982376b15 b189e72de5fc ea3f5ec87747 c1b4a3466991",
 "sukuyo_salmon:legacy": "dfc1d45ea886 cd142e8f11d9 a03b0353c498 e69520eaee02 40764a5a48f1",
 "sukuyo_salmon:personal": "73b73a3092b7 bfaaaedf25ba acb3c1adebc0 aa0186f69649 c7963d52d5c2",
 "sukuyo_salmon:compatibility": "fd7613441af7 783d43e24f46 7eb33b5fb914 fdf8b4a1a5ba cc372c1aa463",
 "sukuyo_salmon:relationship": "9eee3bb75b8f 7f24316c28b0 67ad0737e13f 57ebd4600e1c 4a2ab417052e",
 "sukuyo_salmon:ask": "8e0b9daaeaa1 41bce5102c35 96ce0f4fca3c a03d7fabec74 c7963d52d5c2",
 "sukuyo_flounder:legacy": "595d72ff068a 56d77faac44f af8186f4e56f 0f43cad06966 41630a4b9f1f",
 "sukuyo_flounder:personal": "655b049304ca acaa361b4cf4 631f605d7294 843156f1e8d2 337c369df170",
 "sukuyo_flounder:compatibility": "44588e43f1f1 bd8c684cf7c1 58e5e777fc0f 047bfcce2b52 3b18417c9ffd",
 "sukuyo_flounder:relationship": "676744ac1f10 2d77ff0b6cef b35550e13750 c75579491557 b69fd6f8148e",
 "sukuyo_flounder:ask": "19f0bec0141d d74e7391e79b fcef5dcb521e 78446b567423 337c369df170",
 "sukuyo_tuna:legacy": "fc3bb70ae112 28644bc118fd 7378efdff5d5 cc7875c36017 bbdcc5db3d05",
 "sukuyo_tuna:personal": "d2255f58d54a 520a8f8b0ee0 9a1c1c700e64 37dfa589820a 933a3eee4cc4",
 "sukuyo_tuna:compatibility": "ad30c87bfdee 08064564dd5a 68f78ad6fcc2 a142e6b42104 cf557e59d9fd",
 "sukuyo_tuna:relationship": "ccc767726a42 33928ee89953 eb68d42a1bf7 622281a29f3f 6371bf908ad4",
 "sukuyo_tuna:ask": "7398acfb95e0 ea652ce10085 c6915ea2dfe6 8fcde3226bdf 933a3eee4cc4",
 "vedic_mackerel:legacy": "4f5570c36030 598699f5230c a4f1a3451357 59e3029901a7 0ab96e7ba746",
 "vedic_mackerel:personal": "bec4847a30a2 38998c9e9e7d 82fc970a9363 c28202894742 3b771e8d6049",
 "vedic_mackerel:compatibility": "dc5216fc7bd2 63c75bd1ce47 38389ca28895 4b57e14f2ca9 93639036c9de",
 "vedic_mackerel:health": "94b88d66350b f4a58be01654 2285a03154cd 9533f73f7106 1d731a0d27b6",
 "vedic_mackerel:ask": "1846bbbdb8c2 3c63ad930ff3 d56b9d45eb25 5e2a61cad416 0f802baef856",
 "vedic_salmon:legacy": "2d6c28795849 0d10b6f53d02 5e31dec52506 52a890fb17be d832b44c39d3",
 "vedic_salmon:personal": "cdc09a11655b 384859c559b8 a6d1defbba85 a8df399d59ca 5474c6f3d686",
 "vedic_salmon:compatibility": "49409b7c415c 46c1f834146d 98723d059810 dd758c72607f fa9d3f4db03e",
 "vedic_salmon:health": "620d8750f1ca a14cf588cba5 75bfa5ac7d6e 659201460235 f88b928d0896",
 "vedic_salmon:ask": "0c9d6f33aa88 2f5d3418081f c5b8c7d834b1 a2ddd99b3089 5474c6f3d686",
 "vedic_flounder:legacy": "f14c7768895c ef495968a35f 348e083473b0 e225627fc24f f4c3879ba491",
 "vedic_flounder:personal": "e3fed513a49f 9486e68cb1e6 529a75a7bde6 545431d0cba0 fc7c88f2f9c7",
 "vedic_flounder:compatibility": "6f1d50ac270b a67e3d9627f8 270aa3289b8c 368f0effc07d 42739f81cb7b",
 "vedic_flounder:health": "f9cdcb383dab a8752976ecd6 7203052f7c71 ac22ece3a1c1 966635149b77",
 "vedic_flounder:ask": "3b135e4874c7 503a0bedef9e b978e6d25acd 45c75624a06a fc7c88f2f9c7",
 "vedic_tuna:legacy": "0eb28fa5e6ea dc5dec30fcf1 3ebd46f407c8 912a740dcf15 9a50bce25627",
 "vedic_tuna:personal": "4327a12db79b 6df70debec27 2c24d196b080 d98ad649d28b 621ad1cb46ba",
 "vedic_tuna:compatibility": "58273a8ae81d 970b64e89a9a 79a30526eaab fbe72dd87672 81b70a1080b0",
 "vedic_tuna:timing": "188577efe11d 71761d003883 7e89415e6d98 97b235cf757c d48d8fcb6c1c",
 "vedic_tuna:health": "498eae4d0156 f8765d99d85a 230d56002c15 94f0c9f3574e 2c61521bdda7",
 "vedic_tuna:ask": "421d2289a789 29d1686cf4f1 e53c9f7d738f 7b7a96291417 621ad1cb46ba",
 "astrology_mackerel:legacy": "e51a5e01dda9 2ca8abc1f9fd e90a23b4b069 3878bc95f27a a01f7e3b5491",
 "astrology_mackerel:personal": "12c3ca714edd 052412a140e7 fbee618bf9de 0b1ba70e6add 97192bfd920b",
 "astrology_mackerel:compatibility": "d5c22439eb6d 3f68e2f35286 12c66f39d7e7 76b982127c95 947276fd4fb0",
 "astrology_mackerel:work": "0872288a7d22 edab7f4aba67 89a0dee1f1c0 65984216a42b e4a4f0f408bf",
 "astrology_mackerel:health": "9f029fc17d67 74cd5ad6ef9e 47233d63e203 1e7d739feacc d385b09c4704",
 "astrology_mackerel:ask": "d164520000d8 b56c12bb733c e356ae541a0d ddad05f5ce54 91f01265e663",
 "astrology_salmon:legacy": "e47724847d5f c5380eedafa6 a6c1d1c746c0 45e860667f64 86295650d714",
 "astrology_salmon:personal": "a53da79791d8 5e540d3f419d 3c6d3ee989fe c76cd37130ab 72ca7e92b68c",
 "astrology_salmon:compatibility": "9610fb124bdd 76dc4204dc0d cce4db0676c6 06202f15a17f 44ac79cc8a00",
 "astrology_salmon:work": "c846929a87c2 096b468f5c29 4dfa3fa6a3d7 f639d0594332 fff231879a7a",
 "astrology_salmon:health": "6d9fdcce4bb6 5f3aee2f2dbc e55e51bea89a e5ce832e6114 20e4a60a5d0a",
 "astrology_salmon:ask": "d4ba6b0c31a9 abc336a5c69d d1df168b93ae d397a70a87b4 72ca7e92b68c",
 "astrology_flounder:legacy": "4c5380affba1 c1756dc1c9c9 3132777b8944 03ae108d8ada 30093a83fd6a",
 "astrology_flounder:personal": "295f04802e40 326ad50e6e68 c378a7455061 9178255b3a37 6c9e8804cea9",
 "astrology_flounder:compatibility": "d6c95cd79932 b70c409523f0 bc78ec0651df b2955eab6dd3 ec7069c5b342",
 "astrology_flounder:work": "1afce6174374 a8af577040b0 387ca6f61e79 9bcdc39bd584 39c8e4a84a00",
 "astrology_flounder:health": "ddeba6059018 6791768550df 01fc0d89732f 01836edddbb1 4d71440d56a5",
 "astrology_flounder:ask": "8822a83e9faa 29ae59bcbf9e 70b144b777c9 732b97eeec52 6c9e8804cea9",
 "astrology_tuna:legacy": "02b06023eff5 a5700d50ab2c a3d0f58407dc 4ec27c3345da 448e1eeab4e4",
 "astrology_tuna:personal": "12b4149e79e3 e7945e677377 500ddaf853dc 2484dfee0ed1 24cb225a6499",
 "astrology_tuna:compatibility": "90243a278a20 bddf2e01783a cf1cba239b14 57a435e3cb16 5a7751a54441",
 "astrology_tuna:work": "8d0e5d1bd6b0 04e864b1f97c c122a0dc8c54 625a89805e58 22515b7f0512",
 "astrology_tuna:health": "8d1af0567569 2109c1c2d562 2b35383cda14 57537fd27353 d1a3aa0ef9a0",
 "astrology_tuna:ask": "8777a917b06b 72f02c6ca091 9ff61ac4499f eaa9068dfb2f 24cb225a6499",
 "tarot_mackerel:legacy": "9de5bfe75911 1ba40277f08e ac53c7950dff 4429f7a31745 6aa275b457cb",
 "tarot_mackerel:choice": "df81395f0d5c e78f88e969ef e6a18af5aa87 6e83ae7e2948 3040b60d8f9a",
 "tarot_mackerel:love": "b8eebcfdce1a bb71cb8eb152 e00049eace93 aa04a305a375 ec43dbbb0b03",
 "tarot_mackerel:feelings": "886649f25a1c e6fa5b52f13d 0989b755938a 062865efb7f3 bc0e5ae95bf7",
 "tarot_mackerel:contact": "1fdf6236fd8c 91b0cf837995 9209d5e0e91b 4543fef2889d 21a5bd9065e1",
 "tarot_mackerel:reunion": "d15de15e33f0 a6580e144bcd 1123310abd97 076d35092620 df15382a96e6",
 "tarot_mackerel:compatibility": "0f27c577a06b 0794a635a680 bcf101cb68e5 7352e2ec3c0b 4d861b98fe65",
 "tarot_mackerel:career": "74328e6b6f1f f4b50cfcd87c ec60b584f725 0daae0f9daaa 13497923b755",
 "tarot_mackerel:money": "7fbb7fa0a780 27ea143b2c81 2f1957731d10 1bffb15f93d5 224b9c813d4f",
 "tarot_mackerel:healing": "59388b8fe1cb b49397d589af c789fbc70c6a 400306a01fa5 1eb77aa56722",
 "tarot_salmon:legacy": "5b9fa1218b45 5e9c0fc47c2e 05fe0fe83802 26ac54621340 c3a12d10a0fe",
 "tarot_salmon:choice": "74009905e2bb eda7d19e6241 df6c206ee7c0 5e165863621f e907c8ea737c",
 "tarot_salmon:love": "19af7baadf99 ea01a4b2d2dd 1c567d18f331 f69c4b473484 9f8eb782dc00",
 "tarot_salmon:feelings": "7c4c66a0df29 0fbff003be5a 4bd17bdd1c11 68076fd985e0 afb139429093",
 "tarot_salmon:contact": "eecaf88ed0e2 b98759826c1c 857c81b1c48f 081e0b2cb34e e29194a78848",
 "tarot_salmon:reunion": "d9656d5c6a9d ed391359f9bf e2357f93abb4 bd00bd88959f c2e02511894f",
 "tarot_salmon:compatibility": "a348c79d986d f911bcd892bb 5ee5059009e9 4a19cb8208ce 64cb1d618363",
 "tarot_salmon:career": "56de65b82a10 6d772f835c7c abdc0b81e812 c801421ba0ae 97a223eae43a",
 "tarot_salmon:money": "602cf255383d 97bf6886a6ed 0f4845023198 2d6d3864a55b 1f82be6ac9df",
 "tarot_salmon:healing": "824f983271ee 395630527b11 5c4fb3e37071 6a42750f234e c703443c87de",
 "tarot_flounder:legacy": "8fc047fa8c8b 9e41fcb750c5 b5fd0526ed1b 353aa5dd40ed 200019185775",
 "tarot_flounder:choice": "414a23595a33 25ffe6e6e1b3 b4132dd21e70 3397e5f82aba 2966cff73b96",
 "tarot_flounder:love": "20b90516caa6 1d1e9864d4ea f04b229c60e4 6181cc175844 7ef8347b3ac5",
 "tarot_flounder:feelings": "99611f16b9ac c9a1a77fb96a 2484b0350a90 e34176255b27 dbb3661a1be0",
 "tarot_flounder:contact": "be2ded516b7f a316dec9f38b b0d6f52cdfe6 4d3a7586d021 f188f75af8fe",
 "tarot_flounder:reunion": "b696569a31ca 9478da67363e 45d2f55b5d88 e8cf5b7245a7 72d256aacddc",
 "tarot_flounder:compatibility": "2d8dc0aff93c 9b67ab4c9c53 3d745e091877 0ee0bbcd5e33 21a964210db1",
 "tarot_flounder:career": "2f6517d1b974 85c9fe6a0e56 9cfddae59b3f 9a6c1f59cb75 dbeb861652be",
 "tarot_flounder:money": "f6fe1be79301 7b042a388468 e2d10c9d32d2 03f53ef3563a 8e69e65a2680",
 "tarot_flounder:healing": "7530bccddee5 e567990e2a95 a292774b7ce8 296d16458f73 2e0bd00c1639",
 "tarot_tuna:legacy": "d752a896960b 84e80858af0d a7a800801964 4262f5941aab cdfa81f3a8a1",
 "tarot_tuna:choice": "b10b6fda1154 3dffd815682a 6b9c874724cc d54ab9dd94c9 ba11f2a88ba8",
 "tarot_tuna:love": "080da1df3506 e36bf15566c8 297b37f3148c c09c219492ce 7fd45ecdc5b9",
 "tarot_tuna:feelings": "777177460814 d4af2b1b0c94 781d21445a92 7757904bc7a9 e9e8d2fec92e",
 "tarot_tuna:contact": "aaaf3c2a30d4 f752dd0fae88 85acdf6e1aec a988c11c6b76 370b57e2cc2e",
 "tarot_tuna:reunion": "e301692fc335 f9574017fa19 69ed0d1013ba 8513adcb7c0e b23f2397f1c7",
 "tarot_tuna:compatibility": "db2a0da1dbd3 64c091c2dd69 2b2db1cc5c4d 5322f92b0d56 fb53ab2037dc",
 "tarot_tuna:career": "9f2b96b69e7e 8bed66600897 da61fcdfb0ab 6cd82227f341 e43fc3efc95b",
 "tarot_tuna:money": "8c537b6a25d0 b72a004cac14 8f64c67b4e20 d1f42ae72c82 c82f2293a604",
 "tarot_tuna:healing": "95237eaf1eb6 308ddbecf2fd 26502672de02 004ef33d10f2 4655facfa006",
 "fusion_saju_ziwei:legacy": "d8a3a1b9dc9e 2ee0189048d1 249a62a03c39 4bc639444369 8d73543657a4",
 "fusion_saju_ziwei:personal": "0c259c5813bd 51576f9b1622 3fca5facf735 0146d89189b2 bfa4f82013fa",
 "fusion_saju_ziwei:ask": "f3f3931e2b47 15c065f1996a dba8bb07f2a8 5fa5e8cbe2f7 8d73543657a4",
 "fusion_sukuyo_vedic:legacy": "b9668808c61a 488e75fcdef8 5f6fe8c478e4 c24f17daa5b0 f5e2367a6a10",
 "fusion_sukuyo_vedic:personal": "7c34cff54083 59d7aadeaa15 4335e25ae7bf f1da2679ce36 defabda6a501",
 "fusion_sukuyo_vedic:ask": "ea9582fba459 ba0d57a26acc 2a3e863a8531 5bd6e7d67a7d f5e2367a6a10",
 "fusion_astrology_tarot:legacy": "7eb0f10d7751 510b2e832611 442ee18efe76 517b1d47407e 25e4aacb63c5",
 "fusion_astrology_tarot:personal": "e3271cce5dca 0aad5bf34869 9f5360ac30b8 45110db19a8d 656712d72276",
 "fusion_astrology_tarot:ask": "9c36a035236e c11b2a9ac6f5 320bca80ced0 51c3fe5b2bd7 25e4aacb63c5",
 "fusion_all:legacy": "dce6cef7628a 254871ca6dc1 552f31af59bf cdac460cc907 41723e0e4970",
 "fusion_all:personal": "6c1cec6e4f99 cad993f62075 fbb124e02c20 be81e6e40fad 8d19aca0ff68",
 "fusion_all:ask": "19a87fc0d85a 0c8e73e86eb5 93d23a525602 119253f11fd5 41723e0e4970",
 "saju_salmon@timeUnknown": "17320ec62b87 96929ae40dee b98efaa4d98d 63e892ddf448 -",
 "saju_salmon@timeUnknown:ask": "a8825288a49a d8ca22a93ef8 e892c3611267 179a8f6b0527 -",
 "ziwei_salmon@noPlace": "b677ba32df09 570a27a77577 0eb4c8b8ae65 57ae44579c8e -",
 "ziwei_salmon@noPlace:ask": "6539e4e533ea 457c668307ba c6ffb1548603 936d0eda1fc6 -",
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
      // D6 (2026-12-15 "일반 확장 장만 줄이기"): a new mackerel question book drops the generic health chapter (7 chapters).
      const roles = ['nature','answer','work','money','relationships','current','priorities'];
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
