import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
// 2026-12-23 ask v3: new ask requests (period resolver) carry a per-category answerGuide and ASK_FOCUS_GUIDE, so the 26 :ask rows (and 3 trait :ask rows) move only their request hash; ids, prepares, validations, manifests and stored v2 orders stay.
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
    const input={locale:m.readingLocale(snapshot.locale),chapter,analysis:m.snapshotAnalysis(snapshot),previous:[...previous],repair:undefined,ask:ordinal===0?ask:undefined,...(snapshot.analysis.traitReading?{answerVoice:snapshot.answerVoice}:{})};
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
async function prepared(productId,kindId,extra={},flags=env){
  globalThis.__invariance.rows=new Map();
  const restore=fixedWorld();
  try{
    const body={productId,profileId:'self',timezone:'Asia/Seoul',topicId:'general',question:'올해 일과 관계에서 무엇을 먼저 살필까요?',...(kindId?{consultationKind:kindId}:{}),...extra};
    const kind=kindId&&m.consultationKinds[m.consultationDomain(m.products.find(p=>p.id===productId))].find(k=>k.id===kindId);
    if(kind?.partner)body.partnerProfileId='partner';
    if(productId.startsWith('tarot_')&&kindId==='compatibility')body.participants={self:'Alex',partner:'Sam'};
    const row=await m.prepareFortune(flags,'owner',body);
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
// 2026-12-15 consultation-voice 2.1g: the same new Korean books mark every chapter with depthVersion (prepare, 198 rows). Their requests
// carry the paragraph plan, the 대운·세운·유년·다샤 names and the weakness-then-help order, and drop the older depth keys that told the model
// to merge thin paragraphs (requests, 198); mock chapters gain the help lead, timing names and a summary that is not their own opening line
// (validated, 198). IDs, catalog manifests and the spirit row stay fixed; a stored manifest has no marker, so its requests do not change.
// 2026-12-16 consultation-voice 2.4-0: new requests pin answer-voice-v5 and lose the hedge instructions of the shared prompt layer,
// so all 199 rows move their request hash only. IDs, prepares, validated results and manifests stay fixed.
// 2026-12-16 consultation-voice rules 10-11: the shared counsel guide and answer-voice-v5 add one certainty/mystery/no-repeat line,
// so the request hash of every counsel row moves again. IDs, prepares, validated results and manifests stay fixed.
// 2026-12-16 consultation-voice 2.4-6d: shared tarot card sentences lose their hedged predictions, so 38 tarot-bearing rows move their
// request hash only. IDs, prepares, validated results and manifests stay fixed; stored purchases keep their saved cards.
const EXPECTED = {
 "saju_mackerel:legacy": "fd39a242f217 311be23d0bd2 9499bb79aba3 84d1ddbfefe2 42f2c5c373fe",
 "saju_mackerel:personal": "4f84ab794b8e 5f364fe9e43d 5a640f108d5f fea06bac479b 8c9adb9e6d01",
 "saju_mackerel:compatibility": "c5273f667ffe 8c37c19a9697 6f7c992bdd63 aaf85bd41e5d 163444337fa9",
 "saju_mackerel:love": "d34fab4265f7 f7cd0101893b 0fe4245be013 1fd52e9b7c05 3e239ee154a7",
 "saju_mackerel:work": "d75dd71bca28 41649ab00beb 0ad1601ec119 b054a8a25116 1dfa9237efd8",
 "saju_mackerel:money": "2269ee04a912 221bf0a20764 939475a6abe3 a21398fafc53 054738d4280d",
 "saju_mackerel:health": "2b05860b89ac 900b20583667 d7b839898e26 2270617d57ba 6f349850e339",
 "saju_mackerel:marriage": "39fd7f2df685 ba50f835a352 3add723369de f28158369293 d0f64253c7e4",
 "saju_mackerel:movement": "284b12f18706 caafb2a030dc 0b9ba8902b99 3a238a9c6ec6 2629d158d3bf",
 "saju_mackerel:ask": "1284fddae164 5ff68bf011ba e2067545aeeb ab25a04a7e0c b9cb87c20d32",
 "saju_salmon:legacy": "fd5928a61d80 dccb16a5f934 261893e1bcf2 45d1ba05de3b 5a931b290957",
 "saju_salmon:personal": "2347af783703 736b6fcd1988 fd2619f22419 311b730ca04f 459c1c844aea",
 "saju_salmon:compatibility": "e909a7446fd5 198f37320e5e 1c7196cc214b 9024f74f240c 5ee9aa8dd2ae",
 "saju_salmon:love": "e3424258023b e5839f235e9a aeda872098d5 66f63edf133b 8fe7b01b938d",
 "saju_salmon:work": "8e52b9053f30 d4b5efb1426f 5b82437826a7 b891097d47ee fa41008e9044",
 "saju_salmon:money": "bfe5d5beb3d0 8d133ea508ee bb3c6760538e bd85355bf26a 6ae138fbccb6",
 "saju_salmon:health": "bc05b7ec9e83 9a363399348c d242ea700453 231d4992031b c2825221fee0",
 "saju_salmon:marriage": "f1d233245f5d a8d1f4479e31 5c8026a4c192 00f41f6687bf f9ab1067c762",
 "saju_salmon:movement": "6b1a6e08b5d6 6fadcf0a55b8 e8bd2d9376a1 dcc781cdc991 7dfcbf891f12",
 "saju_salmon:ask": "db54101c4140 2341b43ccd6f 5c05f13a1435 2193938eca48 459c1c844aea",
 "saju_flounder:legacy": "cd594316b680 2288cbc1b7ef 63491315b617 f2613cbfe0a1 d0a1fba4b309",
 "saju_flounder:personal": "9f0e382671a5 619a2713ed1e 6b0b9bda4309 db194eaaca2c 9092b43d5b23",
 "saju_flounder:compatibility": "5c560c0623a5 3779d6699804 a9e01972c8ee 4632989a8acf 3e8926b65705",
 "saju_flounder:love": "29d04360d300 762658586ec0 0ae7d5105549 556ba34a0fd4 703f985f1df5",
 "saju_flounder:work": "f6f915afdd31 0fd091c7112e aa799bd7f8b9 8e64754369ff 686fbc52450a",
 "saju_flounder:money": "efa2358bc9c1 d91555e62e39 9577b1679270 a6b01a13fd4f 6c151b1de8ff",
 "saju_flounder:health": "d3bc2885c8e9 1e86535f97f7 f2f2210494ab 0d017d482ab1 1944e876aec8",
 "saju_flounder:marriage": "f79ac33fc0f7 65af2ee9ed5e 52e5496b1cd2 847becb34988 c9a479d092d3",
 "saju_flounder:movement": "c76187faf3b5 ab477541eecf 4ba40bfc4756 e8b547985c1c caadd5f9127a",
 "saju_flounder:ask": "979fe6673869 d54a73516d9c 99d646b935e9 39e51ebde280 9092b43d5b23",
 "saju_tuna:legacy": "356b024ce814 781ab13113b2 1046fa2d9535 ade4f732ba3e a19a748c8350",
 "saju_tuna:personal": "7d578af159f3 1fc9044359fd bbfdd08bb27d b32fa63fefbb 004fdfa8ed6a",
 "saju_tuna:compatibility": "f8642c297702 467ffa65d88e 8016fc5c543c e9f2c45f1cac 6e327a0ca069",
 "saju_tuna:timing": "18921fa9dc3a 92e56f5903e3 6257b5ff7178 e59fefacfc7a 410bef112275",
 "saju_tuna:love": "f0eaae6bc658 abf4074a1d39 1b9723e9e318 4eaae9e3187e 135beac68a67",
 "saju_tuna:work": "c7d4fe25ba4b acbeda8de385 6a3728f55b7b 22b846debdfe f96ef8e37722",
 "saju_tuna:money": "e83acdf4d7a6 f3f71a3e8505 58b39dc8682e 80ea3062a5cf d0bff6c53db5",
 "saju_tuna:health": "9acfae2ce6a0 dc914468dd61 973b3c870ad7 e4c4c94ce5fd 0ff921b2a8bb",
 "saju_tuna:marriage": "17fde381a0ce fad6832e8690 ab11a962ce7c c7529e85c4f0 0ec0359f02ad",
 "saju_tuna:movement": "dc1bca68fda8 4541dd9a548f 70d61d265876 3e9895d89015 128d0b22895e",
 "saju_tuna:ask": "470fd152414b 6e25a44ca81a ad5cb29b19e0 10f1eb9840f5 004fdfa8ed6a",
 "ziwei_mackerel:legacy": "1459055e9f64 b4a5fffdefa5 2baabb6d8eeb 8792f93de599 2371774a80c3",
 "ziwei_mackerel:personal": "d2095f4cb8b4 aac86ccd9b54 96c0f3e1a2f5 15bc1ad78852 4d36af752c53",
 "ziwei_mackerel:money": "f3b4a92fe48d 619b00e96fba ed1237ef90a7 4aaed2c6056f 49682968473e",
 "ziwei_mackerel:business": "ca853fd769f0 591c4c1caea0 227f25d90607 9c36faa4c9cd 8760a0a3cb97",
 "ziwei_mackerel:love": "c9ce1e295c83 bfcc6f0bd7e7 59ac47001ae5 490479c29365 5263a982930a",
 "ziwei_mackerel:marriage": "1a2bb5b21527 67ff8ab3dc57 72ead64dc1e3 924cba8f1d82 34fd69b9fa1a",
 "ziwei_mackerel:health": "8ad18d0dcf33 ec30b6a81bb7 6679e29e174e 970d804020b1 5c5632463fed",
 "ziwei_mackerel:compatibility": "ac7b49fadf4c 847e6fab4c02 5d364df2406d 48cea3d8a37e 18e9ddeda17d",
 "ziwei_mackerel:ask": "f8d37ce6399f db6e6cd16af4 9a90fc236860 f86a041796a1 11a73d36d268",
 "ziwei_salmon:legacy": "7d013818f9c9 ef7db56ad41d 0a2ba6cb157d 29881c6c4570 3fbe37463d18",
 "ziwei_salmon:personal": "0b7feeb06fb7 a3527de97ab3 4673160ad880 05e6a9141f27 e53afa1fd005",
 "ziwei_salmon:money": "30b700a6ac79 fb6c34c8ae1d c644bef5d747 8f54883600bb 5b9032100edd",
 "ziwei_salmon:business": "5250d6ec35b4 53cd92cbb07f e59f38e23f4d 0cde53bffc92 6369360a3c1a",
 "ziwei_salmon:love": "fae165e9fbf8 44953f52bb95 b910087088d4 71a19be43182 04b6c4bb9963",
 "ziwei_salmon:marriage": "7dbfd2788397 3fc960d062ef 0fa23f8a2579 b00a8bf7619d 87adae473ea9",
 "ziwei_salmon:health": "1d97b26ab68a 4e11e185f311 4519478e32e1 5167be4283b2 68bd7a6f8c8f",
 "ziwei_salmon:compatibility": "086a87368774 42f88a033dc6 9ddad93da7f8 80a74c7b78fa b2dde48c94ff",
 "ziwei_salmon:ask": "c9b054b767d3 3183a88e1adf 73058801cc05 ee918be4e210 e53afa1fd005",
 "ziwei_flounder:legacy": "ab675d5516d3 ad0ac93ece3c 967ed7467828 9f42489adff1 9201b10cbef5",
 "ziwei_flounder:personal": "3a0c055aa7b6 42cc7f50760b 762ff997041a b5d2eb4e2a57 379f9e9c59c7",
 "ziwei_flounder:money": "9202a42931c6 30efcef4c230 83d3b45514c3 045cf28b72a0 93ce966131ef",
 "ziwei_flounder:business": "a5e04ffa0d65 3645b5baf1a8 89602ebfe2e1 e297dce44987 f57c13332209",
 "ziwei_flounder:love": "a1675d7b4907 55c4ca73b992 9ff3afe086fe 81129d71dd03 3641d17b484b",
 "ziwei_flounder:marriage": "d060e53f6e04 e6e6abc6ad7d 70312f482beb 0cc342b57bab 7617a833fc9e",
 "ziwei_flounder:health": "4c29ae27273e c0a5ec475f4d d5a942ee9eb5 40338cbd7a2c 583e184502b9",
 "ziwei_flounder:compatibility": "77969eb2278b 7aa0b7f3b88d f4bf72946e23 d214eb4fda8f 63bf3208b946",
 "ziwei_flounder:ask": "f0f7c15b137f 0dff873e07e6 daad9ce12f8b 8c23ae6f30f0 379f9e9c59c7",
 "ziwei_tuna:legacy": "cd3c28740b2d 6659df73ecbb 87fca282a571 6c9b08729807 8d87087ff586",
 "ziwei_tuna:personal": "410661889360 eede36d6d6ec 7a5bf636ba26 2eab3e10ba94 4f4beb638beb",
 "ziwei_tuna:money": "062748ca9df5 319634f4e03e 8af381b8af33 117e288f4c63 f3746b2a9fe7",
 "ziwei_tuna:business": "cf33dd97f67e a65bd042261d 41ea3a94269f 9f6a827c00ba ce52fe2adca8",
 "ziwei_tuna:love": "eb5564a368a4 9ba716ce54c0 b69800971cbe b67a990f0775 300807ac1eec",
 "ziwei_tuna:marriage": "873accb48a98 2c14276b33e5 cf7a069821cc e546f4d0d86a 93391b2a2e3b",
 "ziwei_tuna:health": "262fb7a38515 36919c6c5ab6 6baccc49d353 aa63c6c74936 65bbc46fd5db",
 "ziwei_tuna:compatibility": "0c2f3fd7ba7b 7d4cd0bbc873 2cfce3a8242e b56e58b3730f 3edd1557eb29",
 "ziwei_tuna:ask": "7af1ae953142 11725e785ae1 a2e7790cdf7f 3ad6291a9c83 4f4beb638beb",
 "sukuyo_mackerel:legacy": "6c5845b75e5b 4486d13ce55d 8c85374c9abe ec31564055b8 09cac5e57c93",
 "sukuyo_mackerel:personal": "0a61226dc8a5 323e3c102403 cf4f8bbae36d 58cf8a35b5b1 60c2f71db056",
 "sukuyo_mackerel:compatibility": "27fde6510612 83e3a604c430 64cdb7b5443f f847f91bc1a9 7dd8a795e33d",
 "sukuyo_mackerel:relationship": "176e9d1a3191 8c3632d96d8e 0d2d90bfde16 821857036c20 51c64f67c10e",
 "sukuyo_mackerel:ask": "d565cc5384bc 260e5e2e504d 09baaa9300b4 ec87d9de708e c1b4a3466991",
 "sukuyo_salmon:legacy": "dfc1d45ea886 aca4be91483d 3750de20dd32 8c1b6c66cd09 40764a5a48f1",
 "sukuyo_salmon:personal": "73b73a3092b7 41ef21fc9090 814b8bb953ec 3ed9278dc524 c7963d52d5c2",
 "sukuyo_salmon:compatibility": "fd7613441af7 83680e36016f a782468a0f28 9b8b2d07d6f6 cc372c1aa463",
 "sukuyo_salmon:relationship": "9eee3bb75b8f 428db0df0bf5 48c074947715 7fb3ba7c869b 4a2ab417052e",
 "sukuyo_salmon:ask": "8e0b9daaeaa1 695c53408cc6 14dbd9308305 43ce03113e13 c7963d52d5c2",
 "sukuyo_flounder:legacy": "595d72ff068a ea834ce4ca37 18eeeaf8bfaf 6375625a24fd 41630a4b9f1f",
 "sukuyo_flounder:personal": "655b049304ca 57ed1ca31210 b3941fadbbba 77ce34feea82 337c369df170",
 "sukuyo_flounder:compatibility": "44588e43f1f1 394f6edd6cdf 1a2eed675793 0b1417be078c 3b18417c9ffd",
 "sukuyo_flounder:relationship": "676744ac1f10 aaff04c3f83e c78a337b4b93 14be20a137e2 b69fd6f8148e",
 "sukuyo_flounder:ask": "19f0bec0141d 0319f1942bfb 69dfae16a66a 2711ff7d51da 337c369df170",
 "sukuyo_tuna:legacy": "fc3bb70ae112 bfc1abec4d1c 4a58eac8b910 cd2c90a3eeb3 bbdcc5db3d05",
 "sukuyo_tuna:personal": "d2255f58d54a 166500b89798 57a2e3c0195b fb2e0f827be3 933a3eee4cc4",
 "sukuyo_tuna:compatibility": "ad30c87bfdee 77414869b822 3f8c1b1c6968 e6569bae9f7a cf557e59d9fd",
 "sukuyo_tuna:relationship": "ccc767726a42 3457fbce1ff2 fe7788ac88f7 6bced74a5869 6371bf908ad4",
 "sukuyo_tuna:ask": "7398acfb95e0 d8d5cf0ef33a 9048c6ad45d6 05d8cfe283f4 933a3eee4cc4",
 "vedic_mackerel:legacy": "4f5570c36030 fe0f22e1d327 46b51fed499f 8923b56d1fbe 0ab96e7ba746",
 "vedic_mackerel:personal": "bec4847a30a2 703f57c346df b1afd7200fd2 6f72f613348a 3b771e8d6049",
 "vedic_mackerel:compatibility": "dc5216fc7bd2 6c76c7637b11 1e9a13ade966 d04fe69dc652 93639036c9de",
 "vedic_mackerel:health": "94b88d66350b 98fc01ddc01f fc8579ab8eae 6c1abbaab864 1d731a0d27b6",
 "vedic_mackerel:ask": "1846bbbdb8c2 656b7449c730 36ddbbb60e7a cf801a5d48e5 0f802baef856",
 "vedic_salmon:legacy": "2d6c28795849 1b97c6dcf71c 2b07e16ea5d4 1ee7fd4fd2cd d832b44c39d3",
 "vedic_salmon:personal": "cdc09a11655b e9eeae0952b6 76f6d0131773 32a86767d1d8 5474c6f3d686",
 "vedic_salmon:compatibility": "49409b7c415c 9053d3afb37a fb4207145b75 a3bc470f15d7 fa9d3f4db03e",
 "vedic_salmon:health": "620d8750f1ca 13f759fac02c a784f12d3599 27126a9bdd57 f88b928d0896",
 "vedic_salmon:ask": "0c9d6f33aa88 82802a18e8d2 bf04f7246f10 1a7476a49e19 5474c6f3d686",
 "vedic_flounder:legacy": "f14c7768895c e15fc0a22b25 d9565152a401 9a30822598d9 f4c3879ba491",
 "vedic_flounder:personal": "e3fed513a49f 9abf65557128 0ee4d70477d7 360877f53a67 fc7c88f2f9c7",
 "vedic_flounder:compatibility": "6f1d50ac270b 4150bbbbfa36 2db5a3a98941 cca03ed80a17 42739f81cb7b",
 "vedic_flounder:health": "f9cdcb383dab 006a91a2034b 1698c22b05ee ae6eac61f1f3 966635149b77",
 "vedic_flounder:ask": "3b135e4874c7 13c59b2d89e7 a54c6a29f5de 95940d8a6f85 fc7c88f2f9c7",
 "vedic_tuna:legacy": "0eb28fa5e6ea 1a113a055ae6 5a90fd58d22b 705e18703354 9a50bce25627",
 "vedic_tuna:personal": "4327a12db79b f3b8a30798da b8d66125f1ac ee4bfc2d5d40 621ad1cb46ba",
 "vedic_tuna:compatibility": "58273a8ae81d 6ffa183965a5 1940c4ac8f55 92fbd7122799 81b70a1080b0",
 "vedic_tuna:timing": "188577efe11d e6af79709a3e ea898d16aae7 49bc25397602 d48d8fcb6c1c",
 "vedic_tuna:health": "498eae4d0156 86fa10058a7f 6123e9aa4f23 3ef9fa1ba10a 2c61521bdda7",
 "vedic_tuna:ask": "421d2289a789 8e7ac2fd26fb 264801cf0b93 a407fafb47b9 621ad1cb46ba",
 "astrology_mackerel:legacy": "e51a5e01dda9 0940ea2bc5d5 ba82120e6a2f 4b70190ee734 a01f7e3b5491",
 "astrology_mackerel:personal": "12c3ca714edd d9783870d3d2 13983c8b8992 de5d5e7c9873 97192bfd920b",
 "astrology_mackerel:compatibility": "d5c22439eb6d 59e2720713d1 f005b6b1d7fc 486aa5ca4b8a 947276fd4fb0",
 "astrology_mackerel:work": "0872288a7d22 779f2d92de58 21b2738899ac 043811f338fb e4a4f0f408bf",
 "astrology_mackerel:health": "9f029fc17d67 a86760c21bd7 2878f33ceda1 2019034e1c89 d385b09c4704",
 "astrology_mackerel:ask": "d164520000d8 4cc5b0bfa465 c78c6b9c31c9 f9a771159f2e 91f01265e663",
 "astrology_salmon:legacy": "e47724847d5f 2c24cd9d21e2 5b96bfaa97f6 250279aef3f7 86295650d714",
 "astrology_salmon:personal": "a53da79791d8 82e113d0bcbc ba58ba8fb592 a4e372b4d54a 72ca7e92b68c",
 "astrology_salmon:compatibility": "9610fb124bdd a5598943855e 3a7627f553be e399540b2a75 44ac79cc8a00",
 "astrology_salmon:work": "c846929a87c2 2a47d877d0b7 7ee14d55ba4e a9051c80dc6c fff231879a7a",
 "astrology_salmon:health": "6d9fdcce4bb6 7494b52bc543 04cf96986b72 1d675e7b2b9d 20e4a60a5d0a",
 "astrology_salmon:ask": "d4ba6b0c31a9 39752820b143 6946d21f5f1a 8fba43d34f7b 72ca7e92b68c",
 "astrology_flounder:legacy": "4c5380affba1 ebb034aa62c1 9be7c34e1b78 37863852bc6e 30093a83fd6a",
 "astrology_flounder:personal": "295f04802e40 34f2974bc022 d6e81477db85 40f09ce34545 6c9e8804cea9",
 "astrology_flounder:compatibility": "d6c95cd79932 39a8f03ddd91 939eae28b9fc 7a83eae6aeab ec7069c5b342",
 "astrology_flounder:work": "1afce6174374 c2774f9c7c90 6b936e930cc8 af1256d8aa75 39c8e4a84a00",
 "astrology_flounder:health": "ddeba6059018 2839536723da 372bb8cd9fd0 6a46e6a7e5bb 4d71440d56a5",
 "astrology_flounder:ask": "8822a83e9faa b29372165723 cabd4394c080 e6ab383b3a45 6c9e8804cea9",
 "astrology_tuna:legacy": "02b06023eff5 2624f19badb4 fe544058f0d0 81c799a07741 448e1eeab4e4",
 "astrology_tuna:personal": "12b4149e79e3 8269425d0294 c078eb2bb3de 96b5f4514a4a 24cb225a6499",
 "astrology_tuna:compatibility": "90243a278a20 9e70292f6caa 21eee1d765ec cfbf639a35eb 5a7751a54441",
 "astrology_tuna:work": "8d0e5d1bd6b0 5427790d2363 a2e3dccc9b0e 2595a5cce0e6 22515b7f0512",
 "astrology_tuna:health": "8d1af0567569 3a95a2da54bd 1486d56ce7eb adeaf211e92b d1a3aa0ef9a0",
 "astrology_tuna:ask": "8777a917b06b 2e341e775355 ffbfd63d15fe 07cbabfa3378 24cb225a6499",
 "tarot_mackerel:legacy": "9de5bfe75911 97cc64e6652d f8467ead46a8 17545e3f12c5 6aa275b457cb",
 "tarot_mackerel:choice": "df81395f0d5c 17e3fbd48b9e 30463992be2a 7260e866362b 3040b60d8f9a",
 "tarot_mackerel:love": "b8eebcfdce1a f748f002f784 e71bae0bb62a 7ad263d3593f ec43dbbb0b03",
 "tarot_mackerel:feelings": "886649f25a1c f4bc5e05804a f771c1a857ff c8fe54af1fb1 bc0e5ae95bf7",
 "tarot_mackerel:contact": "1fdf6236fd8c c61cf674675e 4fc936a7b4ce 6169146a61ad 21a5bd9065e1",
 "tarot_mackerel:reunion": "d15de15e33f0 be29812e60f7 d9893e9a3b2d 82511bb36fff df15382a96e6",
 "tarot_mackerel:compatibility": "0f27c577a06b 3ffc4f9ffb32 aacb82a7ebed 4bbddd9ae70b 4d861b98fe65",
 "tarot_mackerel:career": "74328e6b6f1f 06e5f73ec953 50435ad8a913 6c60e62d201d 13497923b755",
 "tarot_mackerel:money": "7fbb7fa0a780 ca2278bdf096 9e725392e704 63667adfc1d6 224b9c813d4f",
 "tarot_mackerel:healing": "59388b8fe1cb 418de5501eb4 dfaf9c0fd2a3 27398cf2b41b 1eb77aa56722",
 "tarot_salmon:legacy": "5b9fa1218b45 0d2a663111b3 81e87d9779ee e4d3442cd1f8 c3a12d10a0fe",
 "tarot_salmon:choice": "74009905e2bb fc23d1fd1cd4 7fbc6837ca1e b701233fe518 e907c8ea737c",
 "tarot_salmon:love": "19af7baadf99 487ef718820f f79fe95d403d 21e83d18ff40 9f8eb782dc00",
 "tarot_salmon:feelings": "7c4c66a0df29 c8a0ad3d4f8e 52fd158a7ec9 e2084dbf1f26 afb139429093",
 "tarot_salmon:contact": "eecaf88ed0e2 e2b30c3c9ae5 9eefc5e60c98 3240bb6a8a6c e29194a78848",
 "tarot_salmon:reunion": "d9656d5c6a9d 68e7ce08e46d 013f4e74f6a9 1c671e048cc7 c2e02511894f",
 "tarot_salmon:compatibility": "a348c79d986d 4573b3b47adc d4142b6a3d7b 110187a28951 64cb1d618363",
 "tarot_salmon:career": "56de65b82a10 222fb400f0b6 4b98522a4406 0da82e4cd206 97a223eae43a",
 "tarot_salmon:money": "602cf255383d 3f450bd33d8e cf886591bc4d 2c117daf4471 1f82be6ac9df",
 "tarot_salmon:healing": "824f983271ee 768566d28745 7e26c90ed210 51b12bab5804 c703443c87de",
 "tarot_flounder:legacy": "8fc047fa8c8b e3b25a160c5f 1afe46964946 c233af30fa3c 200019185775",
 "tarot_flounder:choice": "414a23595a33 7f05d7effa94 6302e49fa81b 1cda79cda16c 2966cff73b96",
 "tarot_flounder:love": "20b90516caa6 86eed7e8aec9 9da1ad48f516 49ac4e7463a9 7ef8347b3ac5",
 "tarot_flounder:feelings": "99611f16b9ac 2d8928eec715 e966f3f52cec ba2d7d71fa4a dbb3661a1be0",
 "tarot_flounder:contact": "be2ded516b7f 0b0843adacaa d08350d1b6b3 e2a9403768be f188f75af8fe",
 "tarot_flounder:reunion": "b696569a31ca fe223a9ab1f9 63a0d1de3f8c 4b29b5f2a2ae 72d256aacddc",
 "tarot_flounder:compatibility": "2d8dc0aff93c 584619b0609d cad11da30d65 57532463a97a 21a964210db1",
 "tarot_flounder:career": "2f6517d1b974 91fb52c1ea90 b19c5e69ea30 b3144454d348 dbeb861652be",
 "tarot_flounder:money": "f6fe1be79301 f62c6673a325 e387fc4b9ed5 dcff4e0f623d 8e69e65a2680",
 "tarot_flounder:healing": "7530bccddee5 5a21e2aa66b6 c03e1eefb27d 7249891dcf08 2e0bd00c1639",
 "tarot_tuna:legacy": "d752a896960b 4d83034598b1 4db3974168be 967c83327641 cdfa81f3a8a1",
 "tarot_tuna:choice": "b10b6fda1154 c32bf3dae949 a1c3f3371713 01ff0d4609c0 ba11f2a88ba8",
 "tarot_tuna:love": "080da1df3506 07c5360bc811 621e67b3baaa 064a7e33aa7f 7fd45ecdc5b9",
 "tarot_tuna:feelings": "777177460814 5a88e378dc09 959ab162f84e 058905555cf7 e9e8d2fec92e",
 "tarot_tuna:contact": "aaaf3c2a30d4 622698f59991 8ddb46bfb1d0 3285cc94ef32 370b57e2cc2e",
 "tarot_tuna:reunion": "e301692fc335 e8858857f45e 2e2f3b7a8194 2982faffd5c8 b23f2397f1c7",
 "tarot_tuna:compatibility": "db2a0da1dbd3 f2928b1eb8ce c80d7ea03cbe 6282c4db3007 fb53ab2037dc",
 "tarot_tuna:career": "9f2b96b69e7e 9cceef0b5fc9 a179d906cc82 1d66cd99509e e43fc3efc95b",
 "tarot_tuna:money": "8c537b6a25d0 5d86db8337dd faa5488f412e 723ad7637903 c82f2293a604",
 "tarot_tuna:healing": "95237eaf1eb6 c444da6bfdb7 2d462e722f01 08e3114b253d 4655facfa006",
 "fusion_saju_ziwei:legacy": "d8a3a1b9dc9e a8fc43124d1e 11f5526b58cf 9b87011b1712 8d73543657a4",
 "fusion_saju_ziwei:personal": "0c259c5813bd 92ef30f7fde8 5a08d7900aa9 6c87e482ffb6 bfa4f82013fa",
 "fusion_saju_ziwei:ask": "f3f3931e2b47 53b31c0322ee 9d9f947ea49a d0625eac9958 8d73543657a4",
 "fusion_sukuyo_vedic:legacy": "b9668808c61a 8008f03cd4e2 8f700b009f17 abfc5aa6294c f5e2367a6a10",
 "fusion_sukuyo_vedic:personal": "7c34cff54083 f2d745e2ffee a97e03a339da e2455c364b88 defabda6a501",
 "fusion_sukuyo_vedic:ask": "ea9582fba459 2d6c4fcfce7a 9aeed3b08e6d bad60067c7fe f5e2367a6a10",
 "fusion_astrology_tarot:legacy": "7eb0f10d7751 95ceca14d867 2339fdadbbd2 7bacd85b6298 25e4aacb63c5",
 "fusion_astrology_tarot:personal": "e3271cce5dca f159a55224fb 0b68cbb6137f 29cfc46396e8 656712d72276",
 "fusion_astrology_tarot:ask": "9c36a035236e d9aee31b5537 8d1ee0dd82ef 19a2313afe9d 25e4aacb63c5",
 "fusion_all:legacy": "dce6cef7628a a70f21043996 21068ef1e84a c95b8a33f01d 41723e0e4970",
 "fusion_all:personal": "6c1cec6e4f99 2e8acc69db7b 1fde24f11e90 84e20db3680c 8d19aca0ff68",
 "fusion_all:ask": "19a87fc0d85a 3a821caa1421 94c17d401386 5eb22baf31e4 41723e0e4970",
 "saju_salmon@timeUnknown": "17320ec62b87 d12e10362f85 b08779659d23 a14fd8f1379d -",
 "saju_salmon@timeUnknown:ask": "a8825288a49a 2f365a89135e 25134fef0bb9 f1991e96959c -",
 "ziwei_salmon@noPlace": "b677ba32df09 667f80443550 4673160ad880 05e6a9141f27 -",
 "ziwei_salmon@noPlace:ask": "6539e4e533ea 7176ab6b8a57 73058801cc05 ee918be4e210 -",
 "saju_mackerel@spirit": "7957bcfcf071 80526d5df92b e5bd2b763ab2 c3b521dd1883 -"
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

// 2026-12-17 2-2 타고난 성향 먼저: a new order with TRAIT_PROFILE_V2 on pins traitReading, so it gets its own rows below. The table above runs
// without the switch and did not move: a started or stored order, and a product taken out of the switch, keeps its earlier prompt exactly.
const EXPECTED_TRAITS = {
 "saju_mackerel:ask": "1284fddae164 0bf4ebf7d71b d78dffcddff6 0b342746e488 -",
 "ziwei_salmon:personal": "0b7feeb06fb7 6dd453577ee6 cd28ee72ea50 608080afbb1d -",
 "vedic_flounder:personal": "e3fed513a49f 914dfddafb9c 490fb1760ad9 a297a10c3154 -",
 "astrology_tuna:personal": "12b4149e79e3 fdac40691e49 9ddb0d7acc54 d8edcb56866d -",
 "sukuyo_mackerel:ask": "d565cc5384bc a3461bf0e0ba 8e0f4410989d 353fb8ddfbba -",
 "fusion_saju_ziwei:ask": "f3f3931e2b47 b7e0bdf690ae 778f69c7d88f b735c96c065e -",
 "fusion_all:legacy": "dce6cef7628a aaf69e9006ae f40262e32be7 edc080e3f9a1 -"
};
test('orders with the pinned trait profile have their own rows', async () => {
  const flags={...env,CONSULTATION_ANSWER_VOICE_V1:'true',TRAIT_PROFILE_V2:'true',YEONGNYANGI_NATAL_PROFILE_V1:'true'},actual={};
  for(const key of ['saju_mackerel:ask','ziwei_salmon:personal','vedic_flounder:personal','astrology_tuna:personal','sukuyo_mackerel:ask','fusion_saju_ziwei:ask','fusion_all:legacy']){
    const [productId,kindId]=key.split(':');
    actual[key]=row(await prepared(productId,kindId==='legacy'?undefined:kindId,{},flags),'-');
  }
  if(process.env.YEONGNYANGI_INVARIANCE_PRINT==='1'){console.log(JSON.stringify(actual,null,1));return;}
  assert.deepEqual(actual,EXPECTED_TRAITS);
});

test('an unversioned client retains the original paid outline and delivery contract', async () => {
  globalThis.__invariance.rows = new Map();
  const restore = fixedWorld();
  try {
    const row = await m.prepareFortune({...env, CONSULTATION_ANSWER_VOICE_V1:'true'}, 'owner', {
      productId:'saju_mackerel', profileId:'self', timezone:'Asia/Seoul', consultationKind:'personal',
    });
    const snapshot = row.snapshot;
    assert.equal(snapshot.answerVoice, 'answer-voice-v5');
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
  {productId:'saju_salmon',limit:1,questionFirst:false,traits:true},{productId:'fusion_saju_ziwei',limit:5,questionFirst:false,traits:true},
];
for (const {productId,limit,questionFirst,traits} of purchases) {
  test(`a completed ${productId} ${questionFirst ? 'question-first' : 'catalog'} ${traits ? 'trait ' : ''}report answers its purchased followups exactly once`, async () => {
    globalThis.__invariance.rows = new Map();
    let calls = 0;
    const restore = fixedWorld();
    try {
      const row = await m.prepareFortune(traits ? {...env,CONSULTATION_ANSWER_VOICE_V1:'true',TRAIT_PROFILE_V2:'true'} : env,'owner',{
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
        // The follow-up reads the same stored trait lines as the report, and none for an order without them.
        assert.equal(JSON.stringify(packet).includes(JSON.stringify(snapshot.analysis.traitReading?.head?.[0]||'innateTraits')),Boolean(traits));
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
