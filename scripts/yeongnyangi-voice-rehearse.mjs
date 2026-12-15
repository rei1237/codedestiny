// 영냥이 상담 목소리 mock 리허설(2026-12-15 consultation-voice 2.1). LLM·네트워크·DB 를 부르지 않는다.
// 손으로 쓴 "모델이 흔히 내는" 장 본문(면책 문장을 일부러 섞었다)을 실제 교정기(worker/yeongnyangi/fortune/voice-scrub.ts)에
// 통과시키고, 그 결과를 채점기 표본 형식(consultation-voice-sample-v1)으로 쓴다. 채점기 목록
// config/consultation-voice-manifest.json 의 영냥이 상품이 이 표본을 문다. 표본 내용은 가상의 mock 이다(실고객·실호출 아님).
// 사용: node scripts/yeongnyangi-voice-rehearse.mjs [--write] [--out <절대 경로 폴더>]
//   --write : lib/consultation/samples/yeongnyangi-*.json 을 갱신한다. 없으면 현재 표본과 같은지만 확인한다(다르면 exit 1).
//   --out   : 원문·교정문·교정 기록을 그 폴더에 남긴다(검수용).
import './lib/mock-network-guard.cjs';
import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';

const args=process.argv.slice(2);
const WRITE=args.includes('--write');
const outIndex=args.indexOf('--out');
const OUT=outIndex>=0?args[outIndex+1]:'';
if(outIndex>=0&&!OUT)throw new Error('--out 다음에 폴더 경로가 필요하다');

const built=await build({stdin:{contents:"export {scrubChapterVoice} from './worker/yeongnyangi/fortune/voice-scrub';export {correctPracticePlan} from './worker/yeongnyangi/fortune/practice-plan';export {supplementCounselHelp} from './worker/yeongnyangi/fortune/counsel-help';export {READING_DEPTH_VERSION} from './worker/yeongnyangi/fortune/reading-depth';",resolveDir:process.cwd(),loader:'ts'},
 bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'});
const {scrubChapterVoice,correctPracticePlan,supplementCounselHelp,READING_DEPTH_VERSION}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));

const NOTE='가상 입력으로 만든 mock 표본이다(실고객 결과·LLM 실호출 아님). 원문에 섞은 면책 문장은 voice-scrub 가 지웠다.';
// 각 표본: 장마다 [role, title, paragraphs(원문)], 실천 블록 데이터, 타로면 카드·흐름.
const FAMILIES={
 'yeongnyangi-saju':{narrator:'영냥이',question:'올해 이직을 준비해도 될까?',chapters:[
  ['temperament','타고난 성향 — 한겨울 바위틈의 소나무',[
   '너는 庚金 일간이야. 다듬기 전의 쇳덩이처럼 단단하고, 한번 옳다고 정한 기준은 쉽게 꺾지 않는 사람이지. 월령이 子月이라 차가운 물 기운이 강해서, 겉으로는 무심해 보여도 속으로는 계산이 빠르고 상황을 오래 곱씹어. 이 풀이는 참고 자료일 뿐이야.',
   '식신이 월간에 드러나 있어서 손에 익은 일을 끝까지 파고드는 힘이 남달라. 회의에서 다들 큰 그림만 말할 때 너 혼자 "그래서 마감은 언제야?" 하고 실무를 챙기는 장면이 바로 네 기질이다냥.']],
  ['counsel','약점과 고칠 점, 그리고 도움이 되는 행동',[
   '이 단단함이 과해지면 남의 방식이 틀려 보여서 혼자 다 떠안게 돼. 庚金에 물이 많으면 생각이 길어지고 결정을 미루는 버릇도 같이 생기거든. 사주는 미래를 단정하지 않습니다.',
   '그래서 이렇게 하면 도움이 돼. 이직을 고민할 때는 지금 회사에서 배울 것과 이미 다 배운 것을 종이 한 장에 두 칸으로 나눠 적어 봐. 다 배운 칸이 더 길어지는 달이 오면, 그때 이력서를 꺼내도 늦지 않아.']],
  ['timing','올해와 다음 해의 흐름',[
   '2026년 丙午년은 불 기운이 네 쇠를 달구는 해라 일의 무게가 커지고 평가도 날카로워져. 버티는 힘은 충분하니 이 해에는 실력을 숫자로 남기는 데 집중해. 해석에는 분명한 한계가 있어요.',
   '2027년 丁未년에는 정관 기운이 들어와 자리를 옮기거나 직함이 바뀌는 이야기가 오가기 쉬워. 그 전에 포트폴리오를 정리해 두면 제안이 왔을 때 바로 고를 수 있어.']],
 ],practice:{strengths:[{label:'끝까지 파고드는 힘',score:84,note:'월간 식신이 손에 익은 일을 깊게 만든다.'},{label:'기준을 지키는 힘',score:78,note:'庚金 일간의 단단함.'}],improvements:[{label:'결정 속도',score:42,help:'고민은 사흘, 결정은 하루로 기한을 정해 봐.'},{label:'맡기기',score:38,help:'주 1회 한 가지 일을 동료에게 넘겨 봐.'}],actionPlan:[{period:'이번 주',action:'배울 것과 다 배운 것을 두 칸으로 적기',why:'이직 시점을 감이 아니라 기록으로 정하게 해 줘.'},{period:'2026년 하반기',action:'성과를 숫자로 정리한 포트폴리오 만들기',why:'丙午년의 평가를 기회로 바꿔.'},{period:'2027년 상반기',action:'제안이 오면 두 곳 이상 비교하기',why:'정관 기운이 들어오는 때라 선택지가 생기기 쉬워.'}]}},
 'yeongnyangi-ziwei':{narrator:'영냥이',question:'나한테 맞는 일은 뭘까?',chapters:[
  ['temperament','타고난 성향 — 명궁의 자미와 천부',[
   '네 명궁에는 자미와 천부가 함께 앉아 있어. 왕의 별과 곳간의 별이 한자리에 있으니, 사람을 이끌면서도 살림을 꼼꼼히 챙기는 타입이야. 이건 은유적 지표일 뿐이에요.',
   '신궁이 관록궁에 있어서 나이가 들수록 일에서 자기 존재를 확인하려는 마음이 커져. 친구들이 놀러 가자고 할 때도 머릿속으로 다음 주 일정을 정리하고 있는 네 모습이 보여.']],
  ['counsel','약점과 고칠 점',[
   '자미가 강하면 체면 때문에 도움을 청하지 못하고 혼자 버티는 일이 잦아. 천부까지 겹치면 잃을까 봐 새 판에 뛰어들기를 망설이지. 재미로 보는 풀이야.',
   '이렇게 하면 도움이 돼. 한 달에 한 번, 네가 모르는 분야의 사람에게 먼저 질문하는 자리를 만들어 봐. 자미의 리더십은 남의 말을 들을 때 더 크게 빛나.']],
 ],practice:{strengths:[{label:'이끄는 힘',score:82,note:'명궁 자미.'},{label:'살림 감각',score:76,note:'명궁 천부.'}],improvements:[{label:'도움 청하기',score:40,help:'한 달에 한 번 먼저 질문하는 자리 만들기.'}],actionPlan:[{period:'이번 달',action:'모르는 분야 사람에게 질문 하나 하기',why:'혼자 버티는 버릇을 줄여 줘.'},{period:'올해',action:'관리와 기획이 함께 있는 업무에 지원하기',why:'자미·천부 조합이 가장 편하게 쓰이는 자리야.'}]}},
 'yeongnyangi-sukuyo':{narrator:'영냥이',question:'사람 관계가 왜 이렇게 피곤할까?',chapters:[
  ['temperament','타고난 성향 — 본명숙 각숙',[
   '네 본명숙은 각숙이야. 뿔처럼 앞으로 뻗는 별이라 호기심이 많고, 새로운 사람과 금방 말을 트는 재주가 있어. 숙요는 과학적 근거가 아닙니다.',
   '각숙은 즐거움을 나누는 데서 힘을 얻어서, 모임에서 분위기가 가라앉으면 네가 먼저 농담을 꺼내 살리는 일이 많지.']],
  ['counsel','약점과 고칠 점',[
   '그 재주가 과해지면 모두에게 맞춰 주느라 정작 네 기분은 뒤로 밀려. 그래서 집에 오면 이유 없이 지치는 거야.',
   // 2.1g: 모델이 흔히 내는 꼴 그대로 도움 문구 없이 행동만 쓴 장. supplementCounselHelp 가 "이렇게 하면 도움이 돼"로 잇는다.
   '약속을 잡기 전에 이번 주에 쓸 수 있는 저녁을 먼저 두 개만 정해 두고, 나머지는 너를 위해 비워 둬.']],
 ],practice:{strengths:[{label:'말을 트는 재주',score:85,note:'본명숙 각숙.'}],improvements:[{label:'내 기분 챙기기',score:41,help:'주 2회만 약속 잡기.'}],actionPlan:[{period:'이번 주',action:'약속 가능한 저녁 두 개만 정하기',why:'맞춰 주느라 지치는 패턴을 끊어 줘.'}]}},
 'yeongnyangi-vedic':{narrator:'영냥이',question:'요즘 왜 이렇게 마음이 붕 떠 있을까?',chapters:[
  ['temperament','타고난 성향 — 사자 라그나와 로히니의 달',[
   '네 라그나는 사자자리야. 무대 한가운데서 빛나야 숨이 쉬어지는 사람이지. 달은 황소자리 로히니 낙샤트라에 있어서, 마음은 아름다운 것과 안정된 관계에서 쉽게 채워져. 베다 점성술은 예측하지 않습니다.',
   '그래서 너는 사람들 앞에서는 당당한데, 혼자 있을 때는 좋아하는 음악과 향으로 방을 꾸며야 마음이 가라앉아.']],
  ['counsel','약점과 고칠 점, 그리고 시기',[
   '지금 지나는 라후 마하다샤는 낯선 것에 끌리게 해서, 익숙한 일상이 시시하게 느껴지는 때야. 그 마음이 커지면 충동적으로 판을 엎고 싶어져.',
   '이렇게 하면 도움이 돼. 새로운 걸 해 보고 싶을 때는 한 달짜리 작은 실험으로 시작해 봐. 수업 하나, 여행 하나처럼 끝이 정해진 것부터.']],
 ],practice:{strengths:[{label:'존재감',score:83,note:'사자 라그나.'}],improvements:[{label:'충동 조절',score:44,help:'새 일은 한 달짜리 실험으로.'}],actionPlan:[{period:'이번 달',action:'끝이 정해진 작은 실험 하나 시작하기',why:'라후 다샤의 들뜬 기운을 안전하게 써.'}]}},
 'yeongnyangi-astrology':{narrator:'영냥이',question:'연애가 늘 같은 데서 막혀.',chapters:[
  ['temperament','타고난 성향 — 쌍둥이 태양과 전갈 달',[
   '네 태양은 쌍둥이자리라 말이 빠르고 재치가 넘쳐. 그런데 달이 전갈자리에 있어서 마음 깊은 곳은 한 사람에게 깊이 묶이고 싶어 하지. 별자리는 참고용으로만 봐.',
   '상승점이 처녀자리라 처음 만난 사람에게는 꼼꼼하고 차분한 인상을 줘. 그래서 연애 초반에는 상대가 네 깊은 속을 잘 몰라.']],
  ['counsel','약점과 고칠 점',[
   '가벼운 말투와 깊은 마음이 따로 놀아서, 상대는 네가 진지하지 않다고 오해하기 쉬워. 금성과 토성이 긴장각을 이뤄서 서운함을 말하기 전에 먼저 거리를 두는 버릇도 있어.',
   '이렇게 하면 도움이 돼. 서운한 일이 생기면 사흘 안에 "나 이게 마음에 걸렸어" 한 문장만 먼저 보내 봐. 길게 설명하지 않아도 돼.']],
 ],practice:{strengths:[{label:'대화의 재치',score:80,note:'쌍둥이 태양.'}],improvements:[{label:'속마음 말하기',score:39,help:'사흘 안에 한 문장 보내기.'}],actionPlan:[{period:'다음 서운한 일',action:'사흘 안에 한 문장으로 마음 전하기',why:'거리를 두는 버릇보다 오해가 덜 쌓여.'}]}},
 'yeongnyangi-fusion':{narrator:'영냥이',question:'앞으로 3년, 일과 돈은 어떻게 흘러갈까?',chapters:[
  ['temperament','타고난 성향 — 사주와 자미가 같이 가리키는 기질',[
   '사주로 보면 너는 戊土 일간이라 넓은 땅처럼 사람과 일을 품는 기질이야. 자미두수 명궁의 천기는 머리 회전이 빨라 계획을 세우는 데 능하다는 별이지. 두 체계가 같이 말하는 건 하나야. 너는 판을 짜고 사람을 모으는 사람이야. 이 풀이는 가능성일 뿐이에요.',
   '그래서 팀에서 누가 시키지 않아도 일정표를 만들고 역할을 나누는 게 자연스러워.']],
  ['counsel','약점과 고칠 점, 그리고 3년의 흐름',[
   '판을 짜는 힘이 과하면 모든 걸 통제하려다 지쳐. 戊土에 토가 많으면 고집이 세지고, 천기가 화기를 만나면 생각이 꼬리를 물고 잠을 설치게 돼.',
   '2026년부터 2028년까지 사주 세운은 火에서 土로 이어져 네 바탕을 단단히 받쳐 줘. 이렇게 하면 도움이 돼. 첫해에는 수입 구조를 하나 더 만들고, 둘째 해에는 그걸 키울 사람을 모아 봐.']],
 ],practice:{strengths:[{label:'판을 짜는 힘',score:86,note:'戊土 일간과 명궁 천기.'}],improvements:[{label:'내려놓기',score:37,help:'통제할 일과 맡길 일을 매주 나눠 적기.'}],actionPlan:[{period:'2026년',action:'수입 구조 하나 더 만들기',why:'火 세운이 새 시도를 밀어 줘.'},{period:'2027년',action:'함께 키울 사람 모으기',why:'土 세운이 사람을 모으는 힘을 보태.'}]}},
 'yeongnyangi-chat-question':{narrator:'연이',question:'지금 연애를 시작해도 될까요?',chapters:[
  ['temperament','타고난 성향 — 봄비를 머금은 꽃나무',[
   '당신은 乙木 일간이에요. 덩굴처럼 유연하게 사람 사이를 잇는 힘을 타고나서, 처음 만난 사람도 금세 편하게 만들어요. 사주는 미래를 단정하지 않습니다.',
   '월지에 정재가 있어 관계에서도 약속과 일상을 소중히 여겨요. 그래서 설렘보다 믿음이 먼저 쌓여야 마음을 여는 편이에요.']],
  ['counsel','약점과 고칠 점, 그리고 도움이 되는 행동',[
   '유연함이 지나치면 상대에게 맞추느라 원하는 것을 말하지 못하고 혼자 서운함을 쌓아요.',
   '이렇게 하면 도움이 돼요. 만남을 시작하기 전에 꼭 지키고 싶은 것 세 가지를 적어 두고, 세 번째 만남쯤 그중 하나를 부드럽게 꺼내 보세요.']],
 ],practice:{strengths:[{label:'관계를 잇는 힘',score:84,note:'乙木 일간.'}],improvements:[{label:'원하는 것 말하기',score:40,help:'세 번째 만남에 하나 꺼내기.'}],actionPlan:[{period:'이번 달',action:'지키고 싶은 것 세 가지 적기',why:'맞추느라 서운함이 쌓이는 걸 막아요.'}]}},
};
const TAROT={narrator:'영냥이',question:'이 사람과 다시 연락해도 될까?',chapters:[
 ['tarot','세 장의 카드가 들려주는 이야기',['세 장을 펼쳐 보니 지난 마음과 지금의 망설임, 그리고 다음 걸음이 한 줄로 이어져 있어. 카드는 확정된 미래를 보여 주지 않아요.','결론부터 말할게. 연락은 해도 돼. 다만 답을 재촉하지 말고, 네 마음이 정리된 다음에 해.']],
 ['advice','영냥이의 처방',['이렇게 하면 도움이 돼. 연락하기 전에 "나는 이 대화에서 무엇을 얻고 싶은가"를 한 줄로 적어 봐. 그 한 줄이 분명하면 어떤 답이 와도 흔들리지 않아.']],
],cards:[
 {name:'컵 5',orientation:'upright',position:'과거',raw:'과거 자리의 컵 5 정방향은 쏟아진 잔 세 개 앞에서 고개를 숙인 사람이야. 잃은 것에 마음이 묶여 뒤에 남은 두 잔을 못 보는 장면이지. 정방향이라 그 아쉬움이 아직 생생하다는 뜻이고, 과거 자리에 왔으니 헤어진 뒤 한동안 후회 속에 머물렀던 네 시간을 말해. 질문과 이으면, 연락하고 싶은 마음의 절반은 그 아쉬움에서 나온다는 거야. 그래서 연락 전에는 아쉬움과 지금의 마음을 따로 적어 보는 게 먼저야.'},
 {name:'소드 2',orientation:'reversed',position:'현재',raw:'현재 자리의 소드 2 역방향은 눈을 가린 채 칼 두 자루를 교차해 든 사람이 균형을 잃는 모습이야. 정방향이면 결정을 미루는 교착이지만, 역방향이라 이제 더는 미룰 수 없을 만큼 마음이 기울었다는 뜻이지. 현재 자리에서는 네가 이미 답을 알고 있다는 신호야. 질문과 이으면, 연락할지 말지보다 무엇을 말할지가 더 중요한 때라는 거지. 칼 두 자루를 내려놓듯, 하고 싶은 말을 한 문장으로 줄여 두면 대화가 덜 흔들려.'},
 {name:'별',orientation:'upright',position:'미래',raw:'미래 자리의 별 정방향은 밤하늘 아래 물을 붓는 사람이야. 상처 뒤에 찾아오는 회복과 희망을 뜻하고, 정방향이라 그 회복이 순하게 흐른다는 말이지. 미래 자리에 왔으니 대화의 결과와 상관없이 네 마음은 가벼워진다는 이야기야. 질문과 이으면, 솔직하게 말하는 쪽이 너를 회복으로 데려가. 답이 늦게 와도 별 카드의 물줄기처럼 네 일상을 먼저 채우면, 기다림이 덜 아프게 지나가.'},
],flow:'세 장을 이어 보면 이야기가 또렷해. 컵 5의 아쉬움이 소드 2 역방향에서 더는 미룰 수 없는 결심으로 바뀌고, 그 결심이 별의 회복으로 이어져. 그러니까 연락의 핵심은 상대의 답이 아니라 네가 아쉬움을 정리하고 말하는 데 있어.',
practice:{actionPlan:[{period:'연락 전',action:'이 대화에서 얻고 싶은 것을 한 줄로 적기',why:'소드 2 역방향의 결심을 말로 정리해 줘.'},{period:'연락 후 일주일',action:'답을 재촉하지 않고 내 일상 지키기',why:'별의 회복은 기다릴 때 더 순하게 와.'}]}};

const toSample=(id,family,scrubbed,extra={})=>({schema:'consultation-voice-sample-v1',id,note:NOTE,narrator:family.narrator,question:family.question,
 chapters:scrubbed.map(row=>({id:row.id,role:row.role,title:row.title,paragraphs:row.paragraphs})),practice:practiceOf(id,family.practice),...extra});
// 2.1b: the practice plan goes through the same generation-time correction as a closing chapter (practice-plan.ts).
function practiceOf(id,practice){
 const out=correctPracticePlan(practice);
 report.push({id,chapter:'practice',removed:out.removed,kept:0,dropped:out.dropped,raw:practice,clean:out.data});
 return out.data||undefined;
}
const report=[];
const THEMES={'yeongnyangi-saju':'career','yeongnyangi-ziwei':'career','yeongnyangi-sukuyo':'relations','yeongnyangi-astrology':'love','yeongnyangi-tarot':'love','yeongnyangi-fusion':'wealth','yeongnyangi-chat-question':'love'};
function scrubChapters(id,rows,facts=[]){
 const previous=[];
 return rows.map(([role,title,paragraphs],index)=>{
  const body={summary:'',analysis:[],example:'',advice:'',highlights:[],sources:[],persona:'',topics:[],blocks:[{id:role,title,paragraphs}]};
  const out=scrubChapterVoice(body,{previous,facts});
  // 2.1g: the same weakness → help join a delivered chapter gets (counsel-help.ts).
  const persona=FAMILIES[id]?.narrator==='연이'?'yeoni':undefined;
  const help=supplementCounselHelp(out.body,{locale:'ko',persona,chapter:{id:role,title,part:title,theme:THEMES[id]||'self',ordinal:index,depthVersion:READING_DEPTH_VERSION},analysis:{contexts:{}},previous});
  previous.push(help.body);
  report.push({id,chapter:index,removed:out.removed,kept:out.kept,help:help.added,raw:paragraphs,clean:help.body.blocks[0].paragraphs});
  return {id:`${role}-${index+1}`,role,title,paragraphs:help.body.blocks[0].paragraphs};
 });
}
const samples={};
for(const [id,family] of Object.entries(FAMILIES))samples[id]=toSample(id,family,scrubChapters(id,family.chapters));
{
 const facts=TAROT.cards.map(card=>card.name);
 const chapters=scrubChapters('yeongnyangi-tarot',TAROT.chapters,facts);
 const cards=TAROT.cards.map(card=>{
  const out=scrubChapterVoice({summary:'',analysis:[],example:'',advice:'',highlights:[],sources:[],persona:'',topics:[],blocks:[{id:'card',title:card.position,paragraphs:[card.raw]}]},{facts});
  return {name:card.name,orientation:card.orientation,position:card.position,reading:out.body.blocks[0].paragraphs[0]};
 });
 samples['yeongnyangi-tarot']=toSample('yeongnyangi-tarot',TAROT,chapters,{tarot:{cards,flow:TAROT.flow}});
}

let stale=0;
for(const [id,sample] of Object.entries(samples)){
 const file=path.join('lib/consultation/samples',id+'.json'),text=JSON.stringify(sample,null,1)+'\n';
 if(WRITE)fs.writeFileSync(file,text);
 else if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==text){stale++;console.error('stale sample:',file);}
}
if(OUT){
 fs.mkdirSync(OUT,{recursive:true});
 fs.writeFileSync(path.join(OUT,'rehearsal-mock.json'),JSON.stringify({label:'MOCK — LLM 실호출 없음',samples,corrections:report},null,1));
}
const removed=report.reduce((n,row)=>n+row.removed,0);
console.log(JSON.stringify({samples:Object.keys(samples).length,chapters:report.length,disclaimersRemoved:removed,kept:report.reduce((n,row)=>n+row.kept,0),helpJoined:report.reduce((n,row)=>n+(row.help?row.help.lead+row.help.sentence:0),0),written:WRITE,stale}));
if(!WRITE&&stale)process.exit(1);
