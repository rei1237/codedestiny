import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
// 2026-12-15 consultation-voice 2.1g: what the server corrects or supplements in a generated chapter. Every case comes from a
// 2.1f live book. No model is called, nothing is rejected, and a chapter without the marker is returned as it is.
const Module=createRequire(import.meta.url)('node:module');
const bundle=await build({stdin:{contents:`export * from './worker/yeongnyangi/fortune/counsel-help';export * from './worker/yeongnyangi/fortune/counsel-finish';export * from './worker/yeongnyangi/fortune/timing-voice';export * from './worker/yeongnyangi/fortune/latin-terms';export * from './worker/yeongnyangi/fortune/astrology/claims';export {correctPracticePlan,practicePlanContract} from './worker/yeongnyangi/fortune/practice-plan';export {correctChapterProse} from './worker/yeongnyangi/providers/chapter';export {deliverChapter} from './worker/yeongnyangi/providers/delivery';export {READING_DEPTH_VERSION} from './worker/yeongnyangi/fortune/reading-depth';export {weaknessFollowUp} from './lib/consultation/weakness-help.mjs';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false});
const loaded=new Module(path.resolve('counsel-finish-test.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;
const chapter={id:'work',key:'life-work',ordinal:2,title:'일',theme:'career',systems:['saju'],version:'destiny-book-v6',depthVersion:m.READING_DEPTH_VERSION,sections:[{id:'meaning'},{id:'evidence'},{id:'action'}]};
const book=(sections,extra={})=>({title:'일',summary:'',analysis:[],example:'',advice:'',persona:'',highlights:[],topics:[],sources:[],blocks:Object.entries(sections).map(([id,paragraphs])=>({id,title:id,paragraphs,sources:[]})),...extra});
const prose=body=>body.blocks.flatMap(block=>block.paragraphs);
const never=()=>false;
const finish=(body,input={})=>m.finishCounselChapter(body,{locale:'ko',chapter,analysis:{contexts:{}},previous:[],...input},never);

test('a named weakness is joined to the action the chapter already wrote, in the chapter\'s own speech level',()=>{
 for(const [input,weak,action,ending] of [
  [{},'일이 몰리면 혼자 떠안다가 지치기 쉬워.','마감 전날에는 남은 일을 세 칸으로 나눠 적어 봐.','돼.'],
  [{voiceStyle:'honorific'},'일이 몰리면 혼자 떠안다가 지치기 쉬워요.','마감 전날에는 남은 일을 세 칸으로 나눠 적어 보세요.','돼요.'],
  [{persona:'yeoni'},'일이 몰리면 혼자 떠안다가 지치기 쉽습니다.','마감 전날에는 남은 일을 세 칸으로 나눠 적어 보십시오.','됩니다.'],
 ]){
  const body=book({meaning:[weak],action:[action]});
  assert.equal(m.weaknessFollowUp(prose(body)).followed,false);
  const {body:out,added}=m.supplementCounselHelp(body,{locale:'ko',chapter,analysis:{contexts:{}},...input});
  assert.deepEqual(added,{lead:1,sentence:0});
  assert.equal(m.weaknessFollowUp(prose(out)).followed,true);
  assert.equal(out.blocks[0].paragraphs[0],weak);
  assert.match(out.blocks[1].paragraphs[0],new RegExp(`^.{6,15} 도움이 ${ending.replace('.','\\.')} ${action.slice(0,10)}`));
  assert.deepEqual(m.supplementCounselHelp(out,{locale:'ko',chapter,analysis:{contexts:{}},...input}).body,out,'a joined chapter is left alone');
 }
 // A spoken example and the words that close it are one sentence: the lead-in never splits them.
 const spoken=m.supplementCounselHelp(book({meaning:['맡은 일이 늘면 부담이 커져.','"어디까지 진행됐어요?" 하고 먼저 물어봐.']}),{chapter,analysis:{contexts:{}}}).body;
 assert.match(spoken.blocks[0].paragraphs[1],/도움이 돼\. "어디까지 진행됐어요\?" 하고 먼저 물어봐\.$/);
 // The prompt's own phrase quoted as a name is said plainly, and the action after it answers the weakness.
 const quoted=m.supplementCounselHelp(book({meaning:['일이 몰리면 혼자 떠안다가 지치기 쉬워.',"그럴 때는 한 박자 쉬어 가며, '이렇게 하면 도움이 돼'라는 원칙을 지켜 봐. 마감 전날에는 남은 일을 세 칸으로 나눠 적어 봐."]}),{chapter,analysis:{contexts:{}}});
 assert.equal(quoted.body.blocks[0].paragraphs[1],'그럴 때는 한 박자 쉬어 가며, 이렇게 하면 도움이 돼. 마감 전날에는 남은 일을 세 칸으로 나눠 적어 봐.');
 assert.deepEqual(quoted.added,{lead:0,sentence:0});
});
test('a weakness with no action gets one help sentence; unmarked, foreign and symbolic chapters stay as they are',()=>{
 const body=book({meaning:['일이 몰리면 혼자 떠안다가 지치기 쉬워.'],action:['맡은 자리에서 힘이 살아나는 사람이야.']});
 const {body:out,added}=m.supplementCounselHelp(body,{chapter,analysis:{contexts:{}}});
 assert.deepEqual(added,{lead:0,sentence:1});
 assert.match(prose(out).at(-1),/면 도움이 돼\.$/);assert.equal(m.weaknessFollowUp(prose(out)).followed,true);
 // 사주: the strongest ten-god's own stored adjustment is used before the general sentences.
 const temperament={tenGods:[{facts:{visible:3},interpretation:{action:'일을 나누기 전에 내가 끝낼 한 가지를 확인한다'}}]};
 const own=m.supplementCounselHelp(body,{chapter:{...chapter,ordinal:0},analysis:{contexts:{saju:{facts:[{id:'saju.tenGodProfile',label:'tenGodProfile',value:{temperament}}]}}}});
 assert.match(prose(own.body).at(-1),/내가 끝낼 한 가지를 확인하면 도움이 돼\.$/);
 const {depthVersion:_marker,...stored}=chapter;
 for(const input of [{chapter:stored},{chapter,locale:'en'},{chapter,analysis:{contexts:{},consultation:{spirit:{}}}}])
  assert.equal(m.supplementCounselHelp(body,{analysis:{contexts:{}},...input}).body,body);
 assert.equal(finish(body,{chapter:stored}),body);
});

const cycle=(index,pillar,from,to,age)=>({index,pillar,startDate:`${from}-11-20`,endDate:`${to}-11-20`,startAgeMan:age,endAgeMan:age+9});
const cycles=[cycle(2,'甲辰',2014,2024,17),cycle(3,'乙巳',2024,2034,27),cycle(4,'丙午',2034,2044,37)];
const facts=(system,rows)=>({domain:system,facts:Object.entries(rows).map(([label,value])=>({id:`${system}.${label}`,label,value}))});
const contexts={
 saju:facts('saju',{majorLuck:{available:true,currentCycle:cycles[1],cycles},yearlyLuck:[{year:2026,stemTenGod:'겁재'},{year:2027,stemTenGod:'식신'}]}),
 ziwei:facts('ziwei',{minorLuck:{current:{age:30}},majorLuck:[{palaceName:'복덕궁',startAge:22,endAge:31},{palaceName:'부모궁',startAge:32,endAge:41}],
  yearlyLuck:{year:2026,palaceName:'천이궁',transformations:['화기:천기']},yearlyTimeline:[{year:2027,palaceName:'질액궁',transformations:[]}]}),
 vedic:facts('vedic',{vimshottariDasha:{currentMahadasha:{lord:'Mercury',startDate:'2014-08-01',endDate:'2031-08-01'},currentAntardasha:{lord:'Jupiter',startDate:'2026-09-01',endDate:'2028-12-01'},periods:[]}}),
};
const analysis={contexts,consultation:{asOf:'2026-12-15',questions:[]}};
const timed=(key,systems,extra={})=>({...chapter,key,systems,...extra});

test('the chapter that owns timing names every calculated period it left out',()=>{
 const body=book({meaning:['현재 대운과 내년의 세운에서 일이 넓어져.'],evidence:['바탕을 먼저 봐.']},{sources:['saju.majorLuck','saju.yearlyLuck']});
 const current=m.supplementTimingVoice(body,{chapter:timed('life-current',['saju','ziwei','vedic'],{tier:'tuna'}),analysis}).body.blocks[1];
 const [saju,ziwei,vedic]=current.paragraphs;
 assert.match(saju,/을사\(乙巳\) 대운이고, 2024년 11월부터 2034년 11월까지 만 27~36세/);
 assert.match(saju,/2026년은 병오\(丙午\) 세운이라 겁재/);assert.match(saju,/2027년은 정미\(丁未\) 세운이라 식신/);
 assert.match(ziwei,/22세부터 31세까지 복덕궁 대한/);assert.match(ziwei,/2026년 유년은 천이궁에 들어.+천기에 타고난 화기가/);
 assert.match(vedic,/수성 마하다샤 안에서도 목성 안타르다샤.+2026년 9월부터 2028년 12월까지/);
 assert.equal(current.paragraphs.at(-1),'바탕을 먼저 봐.');assert.deepEqual(current.sources,['saju.majorLuck','saju.yearlyLuck']);
 const decade=prose(m.supplementTimingVoice(body,{chapter:timed('life-decade',['saju'],{tier:'tuna'}),analysis}).body).join(' ');
 assert.match(decade,/병오\(丙午\) 대운으로, 2034년 11월 만 37세부터 시작돼/);assert.doesNotMatch(decade,/세운이라/);
 // A report below 참치 may name the year only, and a chapter that does not own timing gets nothing.
 const report=prose(m.supplementTimingVoice(body,{chapter:timed('life-current',['saju'],{tier:'mackerel'}),analysis}).body).join(' ');
 assert.match(report,/병오\(丙午\) 세운/);assert.doesNotMatch(report,/을사\(乙巳\) 대운/);
 assert.equal(m.supplementTimingVoice(body,{chapter,analysis}).body,body);
 assert.equal(m.timingVoicePrompt({chapter,analysis}),undefined);
 const prompt=m.timingVoicePrompt({chapter:timed('life-current',['saju'],{tier:'tuna'}),analysis});
 assert.deepEqual(prompt.names.map(row=>row.name),['을사(乙巳) 대운','병오(丙午) 세운','정미(丁未) 세운']);assert.match(prompt.today,/2026년 12월.+'올해 하반기' 대신/);
});
test('half-year words and the practice table follow the consultation date',()=>{
 for(const [text,asOf,expected] of [
  ['올해 하반기에는 지출을 정리해 봐.','2026-12-15','내년 상반기에는 지출을 정리해 봐.'],
  ['2026년 하반기부터 준비해.','2026-11-02','2027년 상반기부터 준비해.'],
  ['올해 상반기에는 넓혀 봐.','2026-08-02','올해 하반기에는 넓혀 봐.'],
  ['올해 하반기에는 넓혀 봐.','2026-08-02','올해 하반기에는 넓혀 봐.'],
  ['올해 하반기에는 힘들었어.','2026-12-15','올해 하반기에는 힘들었어.'],
 ])assert.equal(m.alignHalfYears(text,asOf).text,expected);
 const rows=[{period:'석 달 안',action:'지출을 세 칸으로 나눠 적어 봐.',why:'흐름이 보여.'},{period:'올해 하반기',action:'남길 몫을 먼저 떼어 둬.',why:'돈이 남아.'}];
 const yearFacts=m.timingFacts({chapter:timed('life-priorities',['saju'],{tier:'mackerel'}),analysis});
 const plan=m.correctPracticePlan({actionPlan:rows},{asOf:'2026-12-15',facts:yearFacts,register:'banmal'}).data.actionPlan;
 assert.deepEqual(plan.map(row=>row.period),['석 달 안(2027년 3월까지)','내년 상반기']);
 assert.equal(plan[1].why,'돈이 남아. 2027년 정미(丁未) 세운의 흐름과 맞물리는 때야.');
 assert.deepEqual(m.correctPracticePlan({actionPlan:rows}).data.actionPlan,rows,'without the date nothing moves');
 const asked=m.practicePlanContract(['saju'],{asOf:'2026-12-15',timed:true});
 assert.match(asked,/'2027년 3월까지'·'2027년 상반기'/);assert.doesNotMatch(asked,/올해 하반기/);assert.match(asked,/timingVoice\.names/);
});

// The live chart of 2026-12-15: Venus–Mars opposition, Venus–Jupiter trine, Mars–Jupiter sextile.
const aspects=[{p1:'Venus',p2:'Mars',type:'Opposition'},{p1:'Venus',p2:'Jupiter',type:'Trine'},{p1:'Mars',p2:'Jupiter',type:'Sextile'},{p1:'Sun',p2:'Saturn',type:'Square'}];
const spoken=text=>prose(m.correctAstrologyClaims(book({meaning:[text]}),aspects).body)[0];
test('an aspect claim the chart does not hold takes the stored name or goes; a true one is untouched',()=>{
 assert.equal(spoken('금성과 화성이 마주 보고 있으면서 목성과 긴장각을 이루고 있기 때문에 마음이 바빠.'),'금성과 화성이 마주 보고 있으면서 목성과 조화각을 이루고 있기 때문에 마음이 바빠.');
 assert.equal(spoken('태양과 토성이 트라인으로 만나 힘이 생겨.'),'태양과 토성이 스퀘어로 만나 힘이 생겨.');
 assert.equal(spoken('달과 수성이 긴장각을 이뤄. 그래서 말이 빨라져.'),'그래서 말이 빨라져.','a pair without an aspect loses the sentence');
 for(const text of ['금성과 화성이 대립각을 이뤄 끌림과 속도가 엇갈려.','금성과 목성이 조화각이라 사람이 모여.','이번 달 목성과 화성의 배치 및 긴장각을 살펴봐.','상대의 화성과 내 금성이 긴장각을 이뤄.','트랜짓 목성이 금성과 긴장각을 이뤄.'])
  assert.equal(spoken(text),text);
 assert.deepEqual(m.aspectPromptRows(aspects)[1],{p1:'금성',p2:'목성',type:'조화각(트라인, 120도)'});
 // Wired: the correction step reads the stored fact itself, after an engine code word is read in Korean.
 const wired=m.correctChapterProse(book({meaning:['Venus와 목성이 긴장각을 이뤄서 앞으로 1년 동안은 큰돈을 쓰지 않는 게 좋아.']}),{locale:'ko',chapter:{...chapter,systems:['astrology']},previous:[],
  analysis:{contexts:{astrology:facts('astrology',{aspects})},question:'돈은 어떻게 모을까?',consultation:{asOf:'2026-12-15',questions:[]}}});
 assert.equal(prose(wired)[0],'금성과 목성이 조화각을 이뤄서 지금부터는 큰돈을 쓰지 않는 게 좋아.');
});
test('a length of time no system calculated is dropped, and engine code words are read in Korean',()=>{
 const period=(text,domains,question)=>prose(m.correctOpenPeriods(book({meaning:[text]}),domains,question).body)[0];
 assert.equal(period('앞으로 1년 동안은 아껴 봐.',['astrology'],''),'지금부터는 아껴 봐.');
 assert.equal(period('앞으로 3년 동안은 아껴 봐.',['astrology'],'앞으로 3년, 돈은 어떨까요?'),'앞으로 3년 동안은 아껴 봐.');
 assert.equal(period('앞으로 1년 동안은 아껴 봐.',['saju','astrology'],''),'앞으로 1년 동안은 아껴 봐.');
 const latin=(text,question='')=>prose(m.correctLatinTerms(book({meaning:[text]}),question).body)[0];
 assert.equal(latin('화기가 천기 Star에 실려 있어.'),'화기가 천기에 실려 있어.');
 assert.equal(latin('부부궁(palace)에서 Venus와 Jupiter가 만나.'),'부부궁에서 금성과 목성이 만나.');
 for(const text of ['MBTI와 SNS는 잠시 내려놔.','Star Wars를 본 날을 떠올려 봐.'])assert.equal(latin(text),text);
 assert.equal(latin('Star라는 가게 이름은 좋아.','Star라는 이름은 어때요?'),'Star라는 가게 이름은 좋아.');
});

const opening='태음이 명궁에 앉아 조용히 살피고 오래 생각하는 힘이 큰 사람이야.',middle='사람이 많은 자리보다 둘이 마주 앉은 자리에서 훨씬 편하게 속마음을 꺼내는 편이야.';
test('the quote, the key points and spoken examples never repeat what was already read',()=>{
 const body=book({meaning:[`${opening} 그 힘은 준비할 때 빛나.`],evidence:[`밤에 정리할수록 생각이 맑아져. ${middle}`]},{summary:opening});
 assert.equal(finish(body).summary,middle,'the quote is not the sentence printed right below it');
 assert.equal(finish({...body,summary:'준비가 길수록 결과가 단단해지는 사람이야.'}).summary,'준비가 길수록 결과가 단단해지는 사람이야.');
 const points=['혼자 정리하는 시간이 힘이 돼.','말보다 글이 편한 사람이야.'];
 const copied=finish({...body,summary:'',highlights:points},{previous:[{summary:'',highlights:points}]}).highlights;
 assert.ok(copied.length>0&&copied.every(line=>!points.includes(line)&&prose(body).join(' ').includes(line)));
 const line="'이 부분은 어디까지 진행되었을까요?'";
 const later=finish(book({meaning:['회의 전에는 순서를 정해 둬.',`${line} 하고 물어봐.`,'끝난 일은 바로 지워 둬.']}),{previous:[book({meaning:[`${line} 하고 먼저 물어봐.`]})]});
 assert.doesNotMatch(prose(later).join(' '),/어디까지 진행/);assert.equal(prose(later).length,2);
});
test('a section made only of earlier sentences keeps what is new, or one sentence, and is never empty',()=>{
 const said='태음이 명궁에 앉아 조용히 살피고 오래 생각하는 힘이 큰 사람이야. 그래서 중요한 일일수록 혼자 정리할 시간을 먼저 챙기면 훨씬 편안하게 움직일 수 있어.';
 const fresh='내년에는 그 정리한 내용을 가까운 사람에게 한 줄로 먼저 보여 주는 연습이 잘 맞아.';
 const previous=[book({meaning:[said]})];
 assert.deepEqual(m.unsaidSentences([`${said} ${fresh}`],previous),[fresh]);
 const only=m.unsaidSentences([said],previous);assert.equal(only.length,1);assert.ok(said.includes(only[0])&&only[0].length<said.length);
 // Local delivery does the same for a stored order without the marker, whose finishing pass never runs.
 const {depthVersion:_marker,...stored}=chapter;
 for(const own of [chapter,stored]){
  const delivered=m.deliverChapter({summary:'정리한 것을 나누면 일이 가벼워져.',blocks:[{id:'meaning',title:'뜻',paragraphs:[said]},{id:'evidence',title:'근거',paragraphs:[fresh]}],sources:[]},
   {locale:'ko',chapter:{...own,sections:[{id:'meaning'},{id:'evidence'}]},analysis:{contexts:{},signals:[],themes:[]},previous});
  assert.equal(delivered.blocks.length,2);assert.equal(delivered.blocks[0].paragraphs.length,1);assert.ok(delivered.blocks[0].paragraphs[0].length<said.length);
 }
});
