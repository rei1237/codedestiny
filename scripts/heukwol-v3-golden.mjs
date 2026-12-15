// 흑월 골든 5종(합성 프로필): v2/v3/v4 mock 채점 + 4판 실호출 1회(고객 근사 프로필, 27장) 경로. 실호출은 새 세션과 같은 4판(deliveryPlanVersion 4)이다.
// 기본은 mock 이다. 외부 네트워크는 승인된 실호출 시도 안에서만, Gemini generateContent/countTokens 두 경로만 연다.
// 실호출은 --live + --approve=<--plan 이 출력한 토큰> + 절대 --env-file + 절대 --out 이 모두 있어야 하며 하나라도 없으면 거부한다(fail-closed).
// 토큰은 범위·저장 경로·이 스크립트와 흑월 생성·검증·엔진 파일의 해시로 만든다. 코드가 바뀌면 토큰도 바뀌어 다시 승인받아야 한다.
// 저장된 원문(raw)은 다시 부르지 않고 재검증만 한다. 원문 없이 끊긴 유료 시도는 자동으로 다시 부르지 않는다.
// 비용은 하드 상한 LIVE_USD_CAP(달러) 안에서만 쓴다: 호출 직전에 (지금까지 쓴 비용 + 이번 호출 최악 비용)이 상한을 넘으면 부르지 않고 멈춘다.
// 사용량(usageMetadata)을 못 받은 시도는 그 시도의 최악 비용으로 센다(fail-closed).
// 실제 개인정보는 쓰지 않는다. 고객 사례는 생년월일시·질문만 근사한 합성 프로필이다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {parse} from 'dotenv';

const argv=process.argv.slice(2);
const flag=n=>argv.includes(n);
const arg=n=>{const hit=argv.find(a=>a.startsWith(n+'='));if(hit)return hit.slice(n.length+1);const i=argv.indexOf(n);return i<0||String(argv[i+1]||'').startsWith('--')?undefined:argv[i+1];};
const live=flag('--live'),plan=flag('--plan');
assert.ok(!(live&&plan),'--plan and --live are exclusive');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=arg('--out');
if(!plan)assert.ok(out&&path.isAbsolute(out),'--out must be an absolute local directory');

// ── 네트워크 차단: 모듈을 불러오기 전에 설치한다 ──
const LIVE_PATHS=['/v1beta/models/gemini-2.5-flash:generateContent','/v1beta/models/gemini-2.5-flash:countTokens'];
const LIVE_MAX_ATTEMPTS=3; // 라우트와 같다: strict → relaxed → final
const LIVE_PROVIDER_PAUSE_MS=20000; // 공급자 장애 뒤 쉬는 시간(운영은 큐가 간격을 둔다). 승인 1회의 세 시도를 몇 초 만에 다 쓰지 않게 한다.
const nativeFetch=globalThis.fetch;
let active=null,state=null,persist=()=>{};
globalThis.fetch=async(url,options)=>{
  assert.ok(live&&active,'External network forbidden outside an approved live attempt');
  const target=new URL(String(url));
  assert.equal(target.origin,'https://generativelanguage.googleapis.com');
  assert.ok(LIVE_PATHS.includes(target.pathname),'Unapproved provider endpoint');
  assert.equal(String(options?.method||'').toUpperCase(),'POST');
  const generating=target.pathname.endsWith(':generateContent');
  if(generating){
    // 같은 시도 안의 재호출은 금지한다. 예외는 하나: 출력 스키마가 400으로 거절된 뒤(생성 전, 비용 0) 단순 스키마로 다시 부르는 한 번.
    assert.ok(active.networkCalls===0||(active.networkCalls===1&&active.status===400&&!active.usage),'Provider retries forbidden');
    if(active.networkCalls===1)active.schemaRejected=true;
    assert.ok(state.attempts.filter(a=>a!==active&&a.networkCalls).length<27*LIVE_MAX_ATTEMPTS,'Live call budget exhausted');
    active.networkCalls++;
  }else active.tokenizerCalls=(active.tokenizerCalls||0)+1;
  persist();
  const response=await nativeFetch(url,options);
  const payload=await response.clone().json().catch(()=>({}));
  if(generating){active.status=response.status;active.usage=payload.usageMetadata||null;active.finishReason=payload.candidates?.[0]?.finishReason||null;}
  else active.tokenizerStatus=response.status;
  persist();
  return response;
};

const R=await import('../worker/lib/heukwol-report.js');
const V=await import('../worker/lib/heukwol-v3-validate.js');
const A3=await import('../worker/lib/heukwol-v3-analysis.js');
const A2=await import('../worker/lib/heukwol-analysis.js');
const {banmalRegisterDrift,hapnidaDrift}=await import('../worker/lib/expert-character-persona-text.js');
const {callGeminiJsonWithRetry}=await import('../worker/lib/structured-consultation.js');
const {workersAiInputTokenUpperBound}=await import('../lib/workers-ai-input-token-limit.mjs');
const {classifyHedgeSentence,splitSentences}=await import('../lib/consultation/hedge-scrub.mjs');

const YEAR=2027,NOW=new Date('2026-11-06T00:00:00Z');
const card=(gender,y,mo,d,h,mi)=>({gender,birth:{year:y,month:mo,day:d,hour:h,minute:mi,calType:'solar',timeUnknown:false}});
// 합성 프로필 5종. 첫째는 고객 사례 근사(1985-06-11 11:30 여, 乙丑 壬午 辛巳 癸巳)이며 실호출은 이 프로필만 쓴다.
export const PROFILES=Object.freeze([
  {id:'customer',label:'고객 근사 1985-06-11 11:30 여',card:card('F',1985,6,11,11,30),question:'내년에 지인과 디자인 일을 시작해도 될까요?',domain:'work'},
  {id:'love-1992m',label:'1992-03-24 07:15 남',card:card('M',1992,3,24,7,15),question:'올해 만나는 사람과 결혼까지 생각해도 될까요?',domain:'love'},
  {id:'money-1978f',label:'1978-11-02 21:40 여',card:card('F',1978,11,2,21,40),question:'모아 둔 돈으로 작은 가게를 계약해도 될까요?',domain:'money'},
  {id:'family-2001m',label:'2001-08-17 03:05 남',card:card('M',2001,8,17,3,5),question:'가족과 자꾸 부딪치는데 내년에 따로 나가 살아도 될까요?',domain:'relationships'},
  {id:'work-1969f',label:'1969-01-29 16:50 여(입춘 전)',card:card('F',1969,1,29,16,50),question:'내년에 회사를 그만두고 이직해도 될까요?',domain:'work'},
]);
const fileHash=rel=>createHash('sha256').update(fs.readFileSync(path.join(root,rel))).digest('hex');
const CODE_FILES=['scripts/heukwol-v3-golden.mjs','worker/lib/heukwol-report.js','worker/lib/heukwol-v3-validate.js','worker/lib/heukwol-v3-analysis.js','worker/lib/heukwol-analysis.js','worker/lib/structured-consultation.js',
  'worker/lib/saju-temperament.js','lib/consultation/hedge-scrub.mjs','lib/consultation/action-plan.mjs'];
const LIVE_USD_CAP=2; // 하드 상한(달러). 실호출은 사용자의 정확한 1회 승인이 있을 때만 한다.
// 호출 하나의 최악 출력: maxOutputTokens 에 2.5 Flash 사고 상한(24,576)을 더한다(사고 토큰이 상한에 포함되는지와 무관하게 안전한 쪽).
const FLASH_THINKING_MAX=24576;
const LIVE_SCOPE=Object.freeze({service:'heukwol',deliveryPlanVersion:R.HEUKWOL_DELIVERY_PLAN_VERSION_V4,profile:'customer',question:PROFILES[0].question,year:YEAR,now:NOW.toISOString(),
  chapters:R.HEUKWOL_V4_CHAPTERS.length,provider:'gemini',model:'gemini-2.5-flash',maxAttemptsPerChapter:LIVE_MAX_ATTEMPTS,callBudget:27*LIVE_MAX_ATTEMPTS,workersAiFallback:false,usdCap:LIVE_USD_CAP});
const approvalToken=outDir=>createHash('sha256').update(JSON.stringify({scope:LIVE_SCOPE,out:path.resolve(outDir||''),code:CODE_FILES.map(fileHash)})).digest('hex').slice(0,16);

const analyses=new Map();
function analysesFor(p){
  if(!analyses.has(p.id)){const birth=A2.heukwolProfileBirth(p.card);analyses.set(p.id,{birth,v2:A2.buildHeukwolAnalysis(birth,YEAR,NOW),v3:A3.buildHeukwolV3Analysis(birth,YEAR,NOW),v4:A3.buildHeukwolV3Analysis(birth,YEAR,NOW,{temperament:true})});}
  return analyses.get(p.id);
}

// ── mock 초안(결정적). 문장은 고정 씨앗의 무의미 낱말로 채워 장마다 다르게 만든다(heukwol-v3.test.js 의 goodFor 와 같은 방식) ──
const S1='갈날달랄말발살알잘찰칼탈팔할'.split(''),S2='곰놈돔롬몸봄솜옴좀촘콤톰폼홈'.split('');
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function words(seed){const r=rng(seed);return()=>S1[Math.floor(r()*S1.length)]+S2[Math.floor(r()*S2.length)]+S1[Math.floor(r()*S1.length)];}
const TEMPLATES=[(a,b,c)=>`${a}과 ${b}을 ${c} 옆에서 맞춰 봐요.`,(a,b,c)=>`${a} 장부에 ${b} 날짜와 ${c} 금액을 적어 둬요.`,(a,b,c)=>`${a} 쪽 말과 ${b} 쪽 기록이 ${c}에서 엇갈려요.`];
// 같은 낱말을 다른 문형에 넣은 변형: 문장은 겹치지 않고 낱말만 겹친다(월 유사도 검사가 반복 검사에 가려지는지 재는 데 쓴다).
const ALT_TEMPLATES=[(a,b,c)=>`${b} 일정은 ${a} 다음에 ${c}과 함께 다시 봐요.`,(a,b,c)=>`${c} 메모에는 ${a} 이름과 ${b} 약속이 남아 있어요.`,(a,b,c)=>`${a}보다 ${c}를 먼저 챙기면 ${b} 쪽이 덜 흔들려요.`];
const padText=(seed,n=34,templates=TEMPLATES)=>{const w=words(seed);return Array.from({length:n},(_,i)=>templates[i%3](w(),w(),w())).join(' ');};
const shortLabel=l=>String(l||'').replace(/\([^)]*\)/g,'').trim();
function anchorSentence(anchor){
  if(!anchor)return '';
  const parts=[];
  if(anchor.domainTitle)parts.push(`이달의 주경보는 ${anchor.domainTitle}${anchor.boundaryDays?.length?`이고 ${anchor.boundaryDays[0]}을 기준으로 흐름이 갈려요.`:'이에요.'}`);
  else if(anchor.boundaryDays?.length)parts.push(`${anchor.boundaryDays[0]}을 기준으로 흐름이 갈려요.`);
  if(anchor.lunarSplit?.length>1)parts.push(`${anchor.lunarSplit.map(s=>s.label).join('과 ')}은 따로 봐야 해요.`);
  return parts.join(' ');
}
const ACTIONS=['영수증을 날짜순으로 모아 봉투에 넣어 둬.','통화 기록을 다시 듣고 약속한 숫자만 받아 적어.','달력에 마감일 세 개를 빨간색으로 표시해.','메모장 첫 장에 이번 주에 미룰 일 두 가지를 써.','계약서 사본을 한 부 더 만들어 서랍에 넣어.','통장 내역에서 정기 결제 세 건을 골라 해지 여부를 정해.','일정표에서 겹치는 약속 하나를 다른 주로 옮겨.','부탁받은 일 목록을 만들고 거절할 것 하나를 골라.','점심시간에 십 분 걸으며 내일 할 말을 정리해.','받은 견적서 두 장을 나란히 놓고 빠진 항목을 찾아.','가족에게 보낼 안부 문자를 오늘 저녁에 먼저 보내.','책상 위 서류를 세 더미로 나누고 버릴 것부터 치워.','다음 회의 안건을 한 줄로 줄여 미리 보내 둬.','카드 한 장을 지갑에서 빼서 집에 두고 나가.','잠들기 전 휴대폰을 거실에 두고 열 시 반에 불을 꺼.','미뤄 둔 병원 예약을 이번 주 안에 잡아.','공동 비용 정산표를 만들어 상대와 같이 열어 봐.','하루 지출 상한을 정해 휴대폰 메모 첫 줄에 적어.','약속 장소에 십오 분 먼저 가서 할 말을 정리해.','이번 달 받을 돈과 줄 돈을 두 칸으로 나눠 적어.','부모님과 통화할 날을 정해 달력에 적어 둬.','작업 파일을 날짜별 폴더로 옮기고 백업을 하나 더 떠.','운전 전에 타이어와 브레이크 등을 직접 확인해.','같이 일하는 사람에게 맡은 일 범위를 문자로 다시 보내.','하루 한 번 저녁 여덟 시에만 업무 메시지를 확인해.','다음 달 큰 지출 하나를 골라 그 전에 쓸 돈을 따로 떼어 둬.','주말 하루는 일정 없이 비워 두고 아무 약속도 받지 마.','한 해를 돌아보는 표를 만들어 잘된 일 세 가지를 적어.'];
const SCENE_SPOTS=['현관 앞','주차장','택배 보관함 앞','동네 산책길','부엌 창가','역 대합실','버스 정류장','세탁실','베란다','학원 앞','꽃집 앞','빵집 앞','주유소','체육관 탈의실','전시장','서점 계산대','세무서 민원실','구청 민원실','우체국 창구','자동차 정비소','이삿짐 사이','가구점','안경점','동사무소','야외 벤치','시장 골목','기차 안','공항 출국장'];
// 중립 초안: v3 장(no) 하나에 대응한다. v2 는 같은 순서의 비월 장·같은 달 월 장에 같은 초안을 쓴다.
function neutralDraft(pi,a3,ch,{templates=TEMPLATES,seedShift=0,padCount=34}={}){
  const base=pi*1000003+ch.no*7919+17+seedShift;
  const w=words(base);
  const {items}=R.heukwolV3ChapterEvidence(a3,ch);
  const cite=items.slice(0,2).map(i=>shortLabel(i.label));
  const anchor=ch.month?R.heukwolV3MonthAnchor(a3,ch.month):null;
  return {no:ch.no,month:ch.month||null,
    lead:`${cite[0]}과 ${cite[1]}이 함께 걸려 있어요.`,pad:padText(base+1,padCount,templates),anchor:anchorSentence(anchor),extra:[],
    warning:`${w()} ${w()}을 서두르면 문이 닫혀. ${w()} 없이 ${w()}에 서명할 때 대가를 치러.`,
    // 장면 주어는 당신, 장소는 장마다 다르게(2차 결함 4·5 검사가 정상 초안을 막지 않게).
    scene:`${w()} 날 오후 ${SCENE_SPOTS[ch.no%SCENE_SPOTS.length]}에서 당신이 ${w()} 서류를 내밀며 오늘 안에 정하자고 말하는 장면이에요. 그 자리에서 ${w()} 칸이 비어 있는 걸 보게 돼요.`,
    plan:{doNow:`${w()} ${ACTIONS[ch.no%ACTIONS.length]}`,avoid:`${w()} 약속만 믿고 ${w()}을 먼저 보내지 마.`,stopSignal:`${w()} 쪽이 기한을 하루씩 미루면 멈춰.`,goSignal:`${w()} 조건을 모두 글로 받았으면 그때 진행해.`},
    checkpoints:[`${w()} 칸이 채워졌는지`,`${w()} 기한이 날짜로 적혔는지`,`${w()} 책임자가 누구인지`],
    evidenceIds:items.slice(0,2).map(i=>i.id)};
}
const interpOf=d=>[d.lead,...d.extra.filter(x=>x.at==='head').map(x=>x.text),d.pad,d.anchor,...d.extra.filter(x=>x.at!=='head').map(x=>x.text)].filter(Boolean).join(' ');
const toV3=d=>({warning:d.warning,interpretation:interpOf(d),scene:d.scene,strategy:{...d.plan},checkpoints:[...d.checkpoints],evidenceIds:[...d.evidenceIds]});
function toV2(d,a2,ch){
  const ev=R.chapterEvidence(a2,ch);
  const monthId=ch.month?ev.months.flatMap(m=>[...m.saju,...m.ziwei]).map(e=>e.id)[0]:null;
  const p=d.plan;
  return {warning:d.warning,interpretation:[interpOf(d),d.scene].filter(Boolean).join(' '),
    strategy:`지금 할 일: ${p.doNow} 피할 선택: ${p.avoid} 멈출 신호: ${p.stopSignal} 갈 신호: ${p.goSignal}`,
    checkpoints:[...d.checkpoints],evidenceIds:['natal-saju',...(monthId?[monthId]:[])]};
}

// ── B0 결함 주입(두 판에 같은 중립 초안 기준으로 똑같이) ──
const STARS=['자미','천기','태양','무곡','천동','염정','천부','태음','탐랑','거문','천상','천량','칠살','파군'];
function mismatchSentence(a3){
  for(const p of a3.chart.palaces)for(const s of STARS){
    const sentence=`${p.name}의 ${s} 기운이 이달에 흔들려요.`;
    if(V.heukwolStarPalaceMismatches(sentence,a3).length)return sentence;
  }
  return '';
}
function relationSentence(a3){
  const allowed=V.heukwolAllowedRelations(a3,false);
  for(const rel of ['사·오·미 방합','인·묘·진 방합','신·유·술 방합','해·자·축 방합','자·묘 형','인·사 해','축·오 형','묘·진 해']){
    const sentence=`${rel}이 이 장의 갈림길이에요.`;
    if(V.heukwolRelationMentions(sentence).some(r=>!allowed.has(r.key)))return sentence;
  }
  return '';
}
const STOCK_SENTENCE='흐름을 타면서 균형을 잡아요. 차근차근 한 걸음씩 가요. 마음의 여유를 가지면 좋은 기회가 와요.';
function injectDefects(d,s,{question,prevMonth,mismatch,relation}){
  const x=structuredClone(d);const add=(text,at='tail')=>x.extra.push({text,at});
  add(`${question} 이 물음이 이번 장의 중심이에요.`,'head'); // #1 모든 장 질문 되풀이
  x.warning+=` ${question}에 답하려면 서두르면 안 돼.`;
  if(x.month&&prevMonth)add(prevMonth.pad.split(/(?<=[.!?])\s+/u).slice(0,3).join(' ')); // #4 앞 달 문장 복사
  if(x.month){add(STOCK_SENTENCE);if(x.month%2)x.anchor='';} // #4 상투어, 홀수 달 앵커 누락
  if(s%3===0)add('시빌라 annual-v1 기준 점검 우선순위로 보면 자미해 신호가 먼저 보여요.'); // #8 내부 용어
  if(s%3===1){add('이 시기에는 계약을 서두르지 않는 것이 좋습니다. 조건을 먼저 확인해야 합니다.');x.plan.doNow+=' 금액을 먼저 확인하세요. 서명은 미뤄 주세요.';} // #6 말투
  if(s%4===2)[x.plan.stopSignal,x.plan.goSignal]=[x.plan.goSignal,x.plan.stopSignal]; // #7 신호 뒤바뀜
  if(s%5===3&&mismatch)add(mismatch); // #5 별·궁 짝 오류
  if(s%5===4&&relation)add(relation); // #5 근거 없는 방합·형·해
  if(s%6===5)x.scene=''; // #10 장면 누락
  if(s%7===6)add('이대로 가면 반드시 실패해요. 그렇게 하면 되요.'); // #10 근거 없는 단정, #7 오타
  return x;
}

// ── 라우트 시도 순서 재현: 0 strict, 1 relaxed, 2 final. mock 은 매 시도 같은 초안을 돌려준다(보완 요청을 무시하는 최악) ──
// 4판 실천표 초안: 약점과 처방 3행, 1년 작전표 12행(장마다 다른 낱말).
function practiceDraft(ch,pi){
  const w=words(pi*1000003+ch.no*7919+29);
  if(ch.practice==='improvements')return {improvements:[0,1,2].map(()=>({label:`${w()} 버릇`,help:`${w()} 일과 ${w()} 일을 나눠 적고 한 주에 하나는 ${w()} 쪽에 넘기기`,why:`${w()} 기운이 ${w()}보다 앞서요`}))};
  if(ch.practice==='actionPlan')return {actionPlan:Array.from({length:12},(_,i)=>({period:`${i+1}월`,action:`${w()} ${ACTIONS[(ch.no+i)%ACTIONS.length]}`,why:`${w()} ${w()} 흐름`}))};
  return null;
}
const toParagraphs=(text,n)=>{const s=V.splitHeukwolSentences(text),size=Math.ceil(s.length/n);return Array.from({length:n},(_,i)=>s.slice(i*size,(i+1)*size).join(' ')).filter(Boolean);};
// 4판(새 세션): 성향 블록이 든 분석으로 4판 27장을 라우트와 같은 시도 순서로 돌린다. 초안은 장 하한을 채운다(따르는 모델 가정).
async function runV4(p,pi){
  const {v4:a4}=analysesFor(p);
  const q=p.question,questionDomain=R.classifyHeukwolQuestionDomain(q);
  const previous=[],rows=[];
  for(const ch of R.HEUKWOL_V4_CHAPTERS){
    const draft=neutralDraft(pi,a4,ch,{padCount:Math.ceil(R.heukwolV4ChapterMinChars(ch)/18)});
    const practice=practiceDraft(ch,pi);
    const value={...toV3(draft),...(practice?{practice}:{})};
    value.interpretation=toParagraphs(value.interpretation,R.heukwolV4Paragraphs(ch,ch.month?R.heukwolV3MonthAnchor(a4,ch.month):null).length); // 4판 본문은 문단 배열
    const prompts=[],issues=[];let accepted=null,mode=null,lastIssue;
    for(let attempt=0;attempt<3&&!accepted;attempt++){
      const gen=async(_env,prompt)=>{prompts.push(prompt);return {ok:true,text:JSON.stringify(value)};};
      try{
        accepted=await R.generateHeukwolChapterV3({},a4,ch,q,previous,gen,{relaxed:attempt===1,finalAttempt:attempt===2,repairIssue:lastIssue,questionDomain,deliveryPlanVersion:R.HEUKWOL_DELIVERY_PLAN_VERSION_V4});
        mode=['strict','relaxed','final'][attempt];
      }catch(e){if(!e?.heukwolIssue&&!e?.heukwolTransient)throw e;lastIssue=e.heukwolIssue||e.message;issues.push(lastIssue);}
    }
    if(accepted)previous.push(accepted);
    rows.push({key:ch.key,no:ch.no,month:ch.month||null,question:!!ch.question,mode,issues,prompts,accepted});
  }
  return rows;
}
async function runVersion(version,p,pi,scenario){
  if(version===4)return runV4(p,pi);
  const {v2:a2,v3:a3}=analysesFor(p);
  const q=p.question,questionDomain=R.classifyHeukwolQuestionDomain(q);
  const v3Chapters=R.HEUKWOL_V3_CHAPTERS;
  const clean=v3Chapters.map(ch=>neutralDraft(pi,a3,ch));
  const ctx={question:q,mismatch:mismatchSentence(a3),relation:relationSentence(a3)};
  const drafts=clean.map((d,s)=>scenario==='defect'?injectDefects(d,s,{...ctx,prevMonth:d.month>1?clean.find(c=>c.month===d.month-1):null}):d);
  const nonMonthV3=drafts.filter(d=>!d.month);
  const chapters=version===3?v3Chapters:R.HEUKWOL_CHAPTERS;
  let nonMonthIndex=0;
  const previous=[],rows=[];
  for(const ch of chapters){
    const draft=version===3?drafts[ch.no-1]:ch.month?drafts.find(d=>d.month===ch.month):nonMonthV3[nonMonthIndex++];
    const value=version===3?toV3(draft):toV2(draft,a2,ch);
    const prompts=[],issues=[];let accepted=null,mode=null,lastIssue;
    for(let attempt=0;attempt<3&&!accepted;attempt++){
      const opts={relaxed:attempt===1,finalAttempt:attempt===2,repairIssue:lastIssue};
      const gen=async(_env,prompt)=>{prompts.push(prompt);return {ok:true,text:JSON.stringify(value)};};
      try{
        accepted=version===3?await R.generateHeukwolChapterV3({},a3,ch,q,previous,gen,{...opts,questionDomain})
          :await R.generateHeukwolChapter({},a2,ch,q,previous,gen,{...opts,deliveryPlanVersion:2});
        mode=['strict','relaxed','final'][attempt];
      }catch(e){if(!e?.heukwolIssue&&!e?.heukwolTransient)throw e;lastIssue=e.heukwolIssue||e.message;issues.push(lastIssue);}
    }
    if(accepted)previous.push(accepted);
    rows.push({key:ch.key,no:ch.no||null,month:ch.month||null,question:version===3?!!ch.question:ch.key==='opening',mode,issues,prompts,accepted});
  }
  return rows;
}

// ── 채점(결정적). 실호출 본문에도 그대로 쓴다 ──
// 검증기의 월 영역 낱말과 같은 표(heukwol-v3-validate.js DOMAIN_WORDS). 검증기 쪽이 바뀌면 같이 고친다.
const DOMAIN_WORDS={work:/일|직장|업무|커리어|프로젝트|마감/u,money:/돈|금전|재물|지출|수입|계약/u,love:/연애|애정|배우자|연인|관계/u,relationships:/관계|사람|동료|가족|친구|지인|동업/u,health:/건강|몸|컨디션|안전|체력|휴식/u};
const DAEHAN=/(?<!에\s?)대한(?!민국|다|\s*다)/gu;
const INTERNAL=/\b(?:saju|ziwei|risk|month|natal)-[A-Za-z0-9가-힣一-鿿-]+|\b(?:evidenceIds|mainAlerts|riskScan10|monthsV3|sajuDaeun|ziweiDecade|questionLink|stopSignal|goSignal|doNow|strategyPlan)\b/gu;
const POLITE_END=/(?:요|니다|니까)$/u;
const politeDrift=text=>{const s=V.splitHeukwolSentences(text).map(x=>x.replace(/[\s.!?~…]+$/u,''));const n=s.filter(x=>POLITE_END.test(x)).length;return n>=2&&n/Math.max(1,s.length)>0.3;};
const count=(text,re)=>(String(text||'').match(re)||[]).length;
const signalsOfV2=strategy=>({stop:(strategy.match(/멈출 신호:\s*([\s\S]*?)(?=갈 신호:|$)/u)||[])[1]||'',go:(strategy.match(/갈 신호:\s*([\s\S]*)$/u)||[])[1]||''});
export function scoreRun(version,rows,p,a3){
  const got=rows.filter(r=>r.accepted).map(r=>({...r,c:r.accepted}));
  const tokens=V.heukwolQuestionTokens(p.question);
  const echo=s=>tokens.filter(t=>s.includes(t)).length>=2;
  const months=got.filter(r=>r.month).sort((a,b)=>a.month-b.month);
  const pairs=months.slice(1).map((r,i)=>V.heukwolJaccard(months[i].c.content,r.c.content));
  const allPairs=[];for(let i=0;i<months.length;i++)for(let j=i+1;j<months.length;j++)allPairs.push(V.heukwolJaccard(months[i].c.content,months[j].c.content));
  const allowedRel=V.heukwolAllowedRelations(a3,false);
  const sentences=r=>V.splitHeukwolSentences(r.c.content);
  const yeoni=r=>version>=3?`${r.c.interpretation} ${r.c.scene}`:r.c.interpretation;
  const neo=r=>version>=3?Object.values(r.c.strategyPlan||{}).join(' '):r.c.strategy;
  const anchorOk=r=>{const an=R.heukwolV3MonthAnchor(a3,r.month);if(!an)return false;const t=r.c.content;
    return (!an.domain||DOMAIN_WORDS[an.domain]?.test(t))&&(!an.boundaryDays?.length||an.boundaryDays.some(d=>new RegExp(d.replace(/\s+/g,'\\s*')).test(t)));};
  const cited=r=>R.heukwolV3ChapterEvidence(a3,(version===4?R.HEUKWOL_V4_CHAPTERS:R.HEUKWOL_V3_CHAPTERS)[r.no-1]).items.filter(i=>V.heukwolEvidenceCited(i,r.c.content)).length;
  // 4판: 면책·유보 문장(일반 + 흑월 전용 꼴)과 안전 문장 주제 수. 안전 문장은 결과 전체에서 주제당 한 번까지다.
  const hedgeHits=got.flatMap(r=>splitSentences(r.c.content).map(x=>classifyHedgeSentence(x.text,{extraPatterns:R.HEUKWOL_V4_EXTRA_HEDGES})).filter(Boolean));
  const safetyLines={};for(const h of hedgeHits)if(h.kind==='safety')safetyLines[h.category]=(safetyLines[h.category]||0)+1;
  // 4판: 장이 요구한 문단 수와 실제 문단 수·문단당 글자 수(분량은 문단 수로 건다).
  const bodyParagraphs=got.map(r=>String(r.c.interpretation||'').split(/\n\s*\n/u).filter(Boolean));
  const plannedParagraphs=got.map(r=>R.heukwolV4Paragraphs(r,r.month?R.heukwolV3MonthAnchor(a3,r.month):null).length);
  const swapped=r=>{const s=version>=3?{stop:r.c.strategyPlan?.stopSignal||'',go:r.c.strategyPlan?.goSignal||''}:signalsOfV2(r.c.strategy);const x=V.heukwolSignalsSwapped(s.stop,s.go);return x.stopInverted||x.goInverted;};
  const issueCounts={};for(const r of rows)for(const i of r.issues)issueCounts[i]=(issueCounts[i]||0)+1;
  const top3=a3.riskScan10?.top3?.map(t=>t.year)||[];
  const riskPrompt=rows.some(r=>r.prompts.some(pr=>pr.includes('risk-top')||top3.length&&top3.every(y=>pr.includes(`risk-${y}`))));
  return {
    delivered:got.length,failed:rows.length-got.length,strictPass:got.filter(r=>r.mode==='strict').length,
    relaxedPass:got.filter(r=>r.mode==='relaxed').length,finalPass:got.filter(r=>r.mode==='final').length,
    totalChars:got.reduce((n,r)=>n+r.c.content.length,0),
    questionPromptChapters:rows.filter(r=>r.prompts[0]?.includes(p.question)).length, // 첫 시도 프롬프트만(보완 재요청 제외)
    questionEchoChapters:got.filter(r=>!r.question&&sentences(r).some(echo)).length,
    daeunPromptChapters:rows.filter(r=>r.prompts.some(pr=>pr.includes('대운'))).length,
    daehanPromptChapters:rows.filter(r=>r.prompts.some(pr=>count(pr,DAEHAN)>0)).length,
    daeunBody:got.reduce((n,r)=>n+count(r.c.content,/대운/gu),0),daehanBody:got.reduce((n,r)=>n+count(r.c.content,DAEHAN),0),
    monthSimMax:+Math.max(0,...pairs).toFixed(3),monthSimMean:pairs.length?+(pairs.reduce((a,b)=>a+b,0)/pairs.length).toFixed(3):0,
    monthSimAllPairsMax:+Math.max(0,...allPairs).toFixed(3),monthPairsOverCap:allPairs.filter(x=>x>V.HEUKWOL_V3_MONTH_SIMILARITY_CAP).length,
    evidenceErrors:got.reduce((n,r)=>n+sentences(r).filter(s=>V.heukwolStarPalaceMismatches(s,a3).length||V.heukwolRelationMentions(s).some(m=>!allowedRel.has(m.key))).length,0),
    hapnidaSentences:got.reduce((n,r)=>n+V.splitHeukwolSentences(yeoni(r)).filter(x=>/니(?:다|까)[.!?…]*$/u.test(x.trim())).length,0),
    yeoniRegisterDrift:got.filter(r=>banmalRegisterDrift(yeoni(r)).length||hapnidaDrift(yeoni(r))).length,
    neoRegisterDrift:got.filter(r=>politeDrift(neo(r))||hapnidaDrift(neo(r))).length,
    internalTerms:got.reduce((n,r)=>n+A3.HEUKWOL_V3_FORBIDDEN_USER_TERMS.reduce((m,t)=>m+r.c.content.split(t).length-1,0)+count(r.c.content,INTERNAL),0),
    stockPhrases:got.reduce((n,r)=>n+V.HEUKWOL_V3_STOCK_PHRASES.reduce((m,t)=>m+r.c.content.split(t).length-1,0),0),
    unsupported:got.filter(r=>R.HEUKWOL_V3_UNSUPPORTED.test(r.c.content)).length,
    signalsSwapped:got.filter(swapped).length,
    sceneMissing:version>=3?got.filter(r=>!r.c.scene).length:null,
    ...(version===4?{paragraphs:{planned:plannedParagraphs.reduce((a,b)=>a+b,0),written:bodyParagraphs.flat().length,meanChars:Math.round(bodyParagraphs.flat().reduce((n,x)=>n+x.length,0)/Math.max(1,bodyParagraphs.flat().length)),
        shortChapters:got.filter((r,i)=>bodyParagraphs[i].length<plannedParagraphs[i]).map(r=>r.key)},hedges:hedgeHits.filter(h=>h.kind!=='safety').length,safetyLines,
      temperamentFirst:got.find(r=>r.c.part!=='verdict')?.c.part==='temperament',
      practiceRows:Object.fromEntries(got.filter(r=>r.c.practice).map(r=>[r.key,r.c.practice.actionPlan.length]))}:{}),
    riskTop3Prompt:riskPrompt,
    monthAnchorOk:months.filter(anchorOk).length,monthChapters:months.length,
    evidenceIds2:got.filter(r=>(r.c.evidenceIds||[]).length>=2).length,
    cited2:version>=3?got.filter(r=>cited(r)>=2).length:null,
    issueCounts,strictRejects:rows.filter(r=>r.issues.length).map(r=>`${r.key}:${r.issues[0]}`),
  };
}

// ── 엔진 점검(빈 unavailable[] 기준) + 등급 분포 ──
function engineCheck(p){
  const {v3:a}=analysesFor(p);
  const grades={saju:{},ziwei:{},month:{}};
  for(const y of a.riskScan10?.years||[])for(const d of y.domains||[])for(const sys of ['saju','ziwei']){const g=d[sys]?.grade;if(g)grades[sys][g]=(grades[sys][g]||0)+1;}
  for(const m of a.monthsV3||[]){const g=m.mainAlerts?.[0]?.grade||'경보 없음';grades.month[g]=(grades.month[g]||0)+1;}
  return {profile:p.id,pillars:a.pillars.map(x=>x.pillar).join(' '),questionDomain:R.classifyHeukwolQuestionDomain(p.question),expectedDomain:p.domain,
    unavailable:(a.unavailable||[]).map(u=>u.block),
    daehan:a.ziweiDecade?.current?`${a.ziweiDecade.current.palaceName} ${a.ziweiDecade.current.ageRange?.join('–')}세`:null,
    daeun:a.sajuDaeun?.current?`${a.sajuDaeun.current.pillar} ${a.sajuDaeun.current.startYear}–${a.sajuDaeun.current.endYear}`:null,
    top3:(a.riskScan10?.top3||[]).map(t=>t.year),scanYears:a.riskScan10?.years?.length||0,monthsV3:(a.monthsV3||[]).length,
    monthsWithAlert:(a.monthsV3||[]).filter(m=>m.mainAlerts?.length).length,lunarSplitMonths:(a.monthsV3||[]).filter(m=>(m.lunarSplit||[]).length>1).length,grades};
}

// ── 월 유사도 검사 가림 측정: 앞 달까지 깨끗한 장을 받은 상태에서 이번 달 초안 두 변형을 strict 로 검증 ──
async function maskingProbe(p,pi){
  const {v3:a3}=analysesFor(p);const q=p.question;
  const rows=await runVersion(3,p,pi,'clean');
  const res={copy:{},paraphrase:{},copyOverCap:0,paraphraseOverCap:0,maskedCopy:0,maskedParaphrase:0,copyJaccardMax:0,paraphraseJaccardMax:0};
  for(let m=2;m<=12;m++){
    const ch=R.HEUKWOL_V3_CHAPTERS.find(c=>c.month===m);
    const previous=rows.filter(r=>r.accepted&&r.no<ch.no).map(r=>r.accepted);
    const prevDraft=neutralDraft(pi,a3,R.HEUKWOL_V3_CHAPTERS.find(c=>c.month===m-1));
    const own=neutralDraft(pi,a3,ch);
    const copy={...own,extra:[{text:prevDraft.pad.split(/(?<=[.!?])\s+/u).slice(0,4).join(' '),at:'tail'}]};
    // 앞 달 씨앗으로 다른 문형: 낱말은 같고 문장은 다르다
    const para={...own,pad:padText(pi*1000003+(ch.no-1)*7919+18,34,ALT_TEMPLATES)};
    for(const [name,d] of [['copy',copy],['paraphrase',para]]){
      const value=toV3(d);
      const issue=await R.generateHeukwolChapterV3({},a3,ch,q,previous,async()=>({ok:true,text:JSON.stringify(value)}),{questionDomain:R.classifyHeukwolQuestionDomain(q)}).then(()=> 'ok',e=>e.heukwolIssue||e.message);
      res[name][issue]=(res[name][issue]||0)+1;
      const priorMonths=previous.filter(c=>/^month-\d+$/.test(c.key)).map(c=>c.content);
      const draft=[value.warning,value.interpretation,value.scene,...Object.values(value.strategy)].join('\n');
      const jac=Math.max(0,...priorMonths.map(pc=>V.heukwolJaccard(draft,pc)));
      res[name+'JaccardMax']=Math.max(res[name+'JaccardMax'],+jac.toFixed(3));
      const over=jac>V.HEUKWOL_V3_MONTH_SIMILARITY_CAP;
      if(over){res[name+'OverCap']++;if(issue!=='HEUKWOL_V3_MONTH_SIMILAR')res[name==='copy'?'maskedCopy':'maskedParaphrase']++;}
    }
  }
  // 6월 장에서 앞 달 문장을 n개 그대로 옮겼을 때 월 유사도가 언제 상한을 넘고, 그때 어떤 검사가 먼저 무는지
  const ch6=R.HEUKWOL_V3_CHAPTERS.find(c=>c.month===6),prev6=rows.filter(r=>r.accepted&&r.no<ch6.no).map(r=>r.accepted);
  const prior5=neutralDraft(pi,a3,R.HEUKWOL_V3_CHAPTERS.find(c=>c.month===5)),own6=neutralDraft(pi,a3,ch6);
  const priorPad=prior5.pad.split(/(?<=[.!?])\s+/u),ownPad=own6.pad.split(/(?<=[.!?])\s+/u);
  const priorMonth=prev6.filter(c=>/^month-\d+$/.test(c.key)).map(c=>c.content);
  res.sweep=[];
  for(const n of [2,4,8,12,17,24,34]){
    const value=toV3({...own6,pad:[...priorPad.slice(0,n),...ownPad.slice(n)].join(' ')});
    const draft=[value.warning,value.interpretation,value.scene,...Object.values(value.strategy)].join('\n');
    const issue=await R.generateHeukwolChapterV3({},a3,ch6,q,prev6,async()=>({ok:true,text:JSON.stringify(value)}),{questionDomain:R.classifyHeukwolQuestionDomain(q)}).then(()=> 'ok',e=>e.heukwolIssue||e.message);
    res.sweep.push({copied:n,jaccard:+Math.max(0,...priorMonth.map(pc=>V.heukwolJaccard(draft,pc))).toFixed(3),issue});
  }
  return res;
}

// ── 실호출 계획(추정): 프롬프트 크기는 mock 앞 장을 넣어 만든 실제 프롬프트로 잰다 ──
async function livePlan(){
  const p=PROFILES[0];const rows=await runVersion(4,p,0,'clean');
  const per=rows.map(r=>({no:r.no,key:r.key,promptChars:r.prompts[0].length,inputTokenUpperBound:workersAiInputTokenUpperBound([{role:'user',content:r.prompts[0]}])}));
  const tariff=JSON.parse(fs.readFileSync(path.join(root,'config/llm-tariffs-20260921.json'),'utf8'))['gemini/gemini-2.5-flash'];
  const KRW_PER_USD=1400; // 가정: worker/yeongnyangi/fortune/reading-v7-cost.ts 의 V7_COST.krwPerUsd 와 같은 값
  const inSum=per.reduce((n,x)=>n+x.inputTokenUpperBound,0),inMax=Math.max(...per.map(x=>x.inputTokenUpperBound));
  const krw=(input,output)=>Math.round((input*tariff.inputUsdPerMillion+output*tariff.outputUsdPerMillion)/1e6*KRW_PER_USD);
  const usd=(input,output)=>+((input*tariff.inputUsdPerMillion+output*tariff.outputUsdPerMillion)/1e6).toFixed(4);
  const worstOut=16000+FLASH_THINKING_MAX;
  const uncapped=usd(inSum*LIVE_MAX_ATTEMPTS,27*LIVE_MAX_ATTEMPTS*worstOut);
  return {scope:LIVE_SCOPE,perChapterMax:{inputTokenUpperBound:inMax,key:per.find(x=>x.inputTokenUpperBound===inMax).key},
    usd:{cap:LIVE_USD_CAP,worstCase:Math.min(LIVE_USD_CAP,uncapped),uncappedCeiling81:uncapped,worstPerCall:usd(inMax,worstOut),
      typical27:{assumption:'27회, 장당 출력+사고 6,000 토큰 가정',usd:usd(inSum,27*6000)},
      basis:`호출마다 (쓴 비용 + 이번 호출 최악 비용)이 ${LIVE_USD_CAP}달러를 넘으면 부르지 않는다. 최악 출력은 maxOutputTokens 16000 + 사고 상한 ${FLASH_THINKING_MAX}`},
    estimate:{basis:'추정(실측 아님): 입력은 workersAiInputTokenUpperBound 상한, 출력은 maxOutputTokens 16000(사고 토큰 포함 가정), 캐시 할인 미반영, 1 USD = 1,400원 가정',
      calls:{expected:'27~40',max:27*LIVE_MAX_ATTEMPTS},
      inputTokens27:inSum,
      typicalKRW:{assumption:'27회, 장당 출력+사고 4,000 토큰 가정',krw:krw(inSum,27*4000)},
      ceiling27KRW:krw(inSum,27*16000),ceiling81KRW:krw(inSum*LIVE_MAX_ATTEMPTS,27*LIVE_MAX_ATTEMPTS*16000)},
    tariff:{inputUsdPerMillion:tariff.inputUsdPerMillion,outputUsdPerMillion:tariff.outputUsdPerMillion,reviewedAt:tariff.reviewedAt},perChapter:per};
}

// ── 결과 저장 모양: 세션 report 와 같다(scripts/fixtures/mock-heukwol-v3.mjs buildHeukwolMockV3Report) ──
const reportOf=(p,a3,chapters,label,version=3)=>({title:`[${label}] ${YEAR} 흑월의 경고`,year:YEAR,analysis:a3,chapters,totalChars:chapters.reduce((n,c)=>n+(c.totalChars||0),0),
  reportId:'heukwol:golden-live',generatedAt:NOW.toISOString().slice(0,10),question:p.question,deliveryPlanVersion:version===4?R.HEUKWOL_DELIVERY_PLAN_VERSION_V4:R.HEUKWOL_DELIVERY_PLAN_VERSION_V3,questionDomain:R.classifyHeukwolQuestionDomain(p.question)});
const fullText=report=>[`# ${report.title}`,`질문: ${report.question}`,'',...report.chapters.flatMap(c=>[`## ${c.no}장 ${c.title}`,'',c.content,''])].join('\n');

if(plan){
  const info=await livePlan();
  const liveOut=arg('--live-out');
  console.log(JSON.stringify({...info,perChapter:undefined,approval:liveOut&&path.isAbsolute(liveOut)?{out:path.resolve(liveOut),token:approvalToken(liveOut)}:'--live-out=<절대 경로> 를 주면 그 경로에 묶인 승인 토큰을 출력한다'},null,2));
  process.exit(0);
}

// 실호출 승인 확인은 파일을 하나라도 만들기 전에 한다(fail-closed)
const token=live?arg('--approve'):null,envFile=live?arg('--env-file'):null;
if(live){
  assert.match(String(token||''),/^[a-f0-9]{16}$/,'Live run requires --approve=<token printed by --plan --live-out=<same --out>>');
  assert.equal(token,approvalToken(out),'Approval token does not match this scope, output path or code: re-run --plan and ask again');
  assert.ok(envFile&&path.isAbsolute(envFile),'Explicit absolute --env-file required for live');
}
fs.mkdirSync(out,{recursive:true});
const lock=path.join(out,'running.lock');
fs.writeFileSync(lock,String(process.pid),{flag:'wx'});
process.on('exit',()=>{try{fs.unlinkSync(lock);}catch{}});

if(!live){
  const only=(arg('--profiles')||'').split(',').filter(Boolean);
  const chosen=PROFILES.map((p,pi)=>({p,pi})).filter(({p})=>!only.length||only.includes(p.id));
  assert.ok(chosen.length,'No profile selected');
  const result={mode:'mock',year:YEAR,now:NOW.toISOString(),networkCalls:0,profiles:[]};
  for(const {p,pi} of chosen){
    const {v3:a3}=analysesFor(p);
    const runs={};
    for(const scenario of ['clean','defect'])for(const version of [2,3]){
      const rows=await runVersion(version,p,pi,scenario);
      runs[`v${version}-${scenario}`]=scoreRun(version,rows,p,a3);
      if(version===3&&scenario==='clean'&&p.id==='customer'){
        const report=reportOf(p,a3,rows.map(r=>r.accepted).filter(Boolean),'골든 mock');
        fs.writeFileSync(path.join(out,'customer-v3-mock-report.json'),JSON.stringify(report));
      }
    }
    const rows4=await runVersion(4,p,pi,'clean');
    runs['v4-clean']=scoreRun(4,rows4,p,analysesFor(p).v4);
    if(p.id==='customer')fs.writeFileSync(path.join(out,'customer-v4-mock-report.json'),JSON.stringify(reportOf(p,analysesFor(p).v4,rows4.map(r=>r.accepted).filter(Boolean),'골든 mock',4)));
    result.profiles.push({id:p.id,label:p.label,question:p.question,engine:engineCheck(p),masking:await maskingProbe(p,pi),runs});
  }
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
  process.exit(result.profiles.every(x=>x.engine.unavailable.length===0)?0:1);
}

// ── 실호출(승인 1회, 고객 근사 프로필, 4판 27장) ──
const parsed=parse(fs.readFileSync(envFile));
const keyName=['GEMINIF_API_KEY','GEMINI_API_KEY','GOOGLE_GEMINI_API_KEY'].find(k=>parsed[k]);
assert.ok(keyName,'Gemini key unavailable in --env-file');
// 키는 env 객체에만 넣는다. 출력·저장하지 않고 process.env 에도 넣지 않는다(DB·결제 비밀값도 읽지 않는다).
const env={LLM_PROVIDER_CALL_LOG:'true',LLM_DRY_RUN:'false',WORKERS_AI_ENABLED:'false',[keyName]:parsed[keyName]};
const p=PROFILES[0],{v4:a4}=analysesFor(p),questionDomain=R.classifyHeukwolQuestionDomain(p.question);
const tariff=JSON.parse(fs.readFileSync(path.join(root,'config/llm-tariffs-20260921.json'),'utf8'))['gemini/gemini-2.5-flash'];
const usageUsd=u=>(((u.promptTokenCount||0)-(u.cachedContentTokenCount||0))*tariff.inputUsdPerMillion+(u.cachedContentTokenCount||0)*tariff.cachedInputUsdPerMillion
  +((u.candidatesTokenCount||0)+(u.thoughtsTokenCount||0))*tariff.outputUsdPerMillion)/1e6;
// 쓴 비용: 사용량이 있으면 실측, 없으면 그 시도의 최악 비용(없으면 상한 전체)으로 센다.
const spentUsd=()=>state.attempts.filter(a=>a.networkCalls).reduce((n,a)=>n+(a.usage?usageUsd(a.usage):a.worstUsd??LIVE_USD_CAP),0);
const worstCallUsd=(prompt,opts)=>(workersAiInputTokenUpperBound([{role:'user',content:prompt}])*tariff.inputUsdPerMillion
  +((Number(opts?.capTokens)||Number(opts?.baseTokens)||16000)+FLASH_THINKING_MAX)*tariff.outputUsdPerMillion)/1e6;
let capHit=null;
const statePath=path.join(out,'checkpoint.json');
const identity=createHash('sha256').update(JSON.stringify({scope:LIVE_SCOPE,token})).digest('hex');
state=fs.existsSync(statePath)?JSON.parse(fs.readFileSync(statePath,'utf8')):{identity,scope:LIVE_SCOPE,mode:'live',attempts:[],chapters:[]};
assert.equal(state.identity,identity,'Checkpoint belongs to another scope; refuse to resume');
persist=()=>{fs.writeFileSync(statePath+'.tmp',JSON.stringify(state,null,2));fs.renameSync(statePath+'.tmp',statePath);};
persist();
const output=console.log.bind(console);
for(const level of ['log','info','warn','error'])console[level]=(...args)=>{if(args[0]==='[llm token_usage]'&&active){active.tokenLog=args[1];persist();}};
const previous=[...state.chapters];
for(const ch of R.HEUKWOL_V4_CHAPTERS){
  if(state.chapters.some(c=>c.key===ch.key))continue;
  const history=state.attempts.filter(r=>r.key===ch.key).sort((x,y)=>x.attempt-y.attempt);
  let accepted=null,lastIssue=history.at(-1)?.error;
  for(let attempt=0;attempt<LIVE_MAX_ATTEMPTS&&!accepted;attempt++){
    let record=history.find(r=>r.attempt===attempt);
    if(record?.validated)throw new Error('Checkpoint inconsistent');
    if(record&&!record.raw&&record.networkCalls)throw new Error('Interrupted paid attempt without saved body: refuse automatic re-call');
    if(record?.error&&!record.raw)continue; // 원문 없는 실패 시도는 소진된 것으로 본다
    if(!record){record={key:ch.key,no:ch.no,attempt,networkCalls:0,startedAt:new Date().toISOString()};state.attempts.push(record);history.push(record);persist();}
    const generate=async(genEnv,prompt,opts)=>{
      if(record.raw)return {ok:true,text:record.raw}; // 저장된 원문은 재검증만 한다
      const worst=worstCallUsd(prompt,opts),spent=spentUsd();
      if(spent+worst>LIVE_USD_CAP){capHit={chapter:ch.key,attempt,spentUsd:+spent.toFixed(4),nextWorstUsd:+worst.toFixed(4)};record.error='LIVE_USD_CAP';persist();return {ok:false,error:'LIVE_USD_CAP'};}
      record.worstUsd=+worst.toFixed(4);record.prompt=prompt;record.promptChars=prompt.length;active=record;persist();
      try{
        const ai=await callGeminiJsonWithRetry(genEnv,prompt,opts); // 운영과 같은 호출 함수·옵션
        record.provider={ok:!!ai?.ok,model:ai?.model||null,provider:ai?.provider||null,finishReason:ai?.finishReason||null,error:ai?.error||null};
        if(ai?.ok&&typeof ai.text==='string')record.raw=ai.text;
        persist();return ai;
      }finally{active=null;}
    };
    try{
      accepted=await R.generateHeukwolChapterV3(env,a4,ch,p.question,previous,generate,{relaxed:attempt===1,finalAttempt:attempt===2,repairIssue:lastIssue,questionDomain,deliveryPlanVersion:R.HEUKWOL_DELIVERY_PLAN_VERSION_V4});
      Object.assign(record,{validated:true,mode:['strict','relaxed','final'][attempt],corrections:accepted.corrections||[]});
      state.chapters.push(accepted);previous.push(accepted);persist();
      output(JSON.stringify({chapter:ch.no,key:ch.key,attempt,status:'validated'}));
    }catch(e){
      if(capHit){output(JSON.stringify({chapter:ch.no,key:ch.key,attempt,stopped:'LIVE_USD_CAP',...capHit}));break;}
      // 승인은 1회뿐이다: 예상 밖 오류도 그 시도의 실패로 남기고 다음 시도로 간다(중간에 끊겨 받은 원문을 잃지 않게).
      if(!e?.heukwolIssue&&!e?.heukwolTransient)record.unexpected=String(e?.stack||e).slice(0,800);
      record.error=String(e.heukwolIssue||e.message).replace(/[^A-Z0-9_]/g,'').slice(0,80);lastIssue=record.error;persist();
      output(JSON.stringify({chapter:ch.no,key:ch.key,attempt,error:record.error}));
      if(record.error==='HEUKWOL_GENERATION_UNAVAILABLE'&&attempt<LIVE_MAX_ATTEMPTS-1)await new Promise(done=>setTimeout(done,LIVE_PROVIDER_PAUSE_MS*(attempt+1)));
    }
  }
  if(capHit){state.stopped=`usd-cap:${ch.key}`;state.capHit=capHit;persist();break;}
  // 한 장이 세 번 모두 실패해도 나머지 장은 받는다(운영은 그 장만 다음 라운드에 다시 쓴다). 빠진 장은 failed 에 남고 complete 는 false 다.
  if(!accepted){state.failed=[...new Set([...(state.failed||[]),ch.key])];persist();}
}
const tokens=state.attempts.reduce((s,a)=>({input:s.input+(a.usage?.promptTokenCount||0),output:s.output+(a.usage?.candidatesTokenCount||0),thinking:s.thinking+(a.usage?.thoughtsTokenCount||0),cached:s.cached+(a.usage?.cachedContentTokenCount||0)}),{input:0,output:0,thinking:0,cached:0});
const usd=((tokens.input-tokens.cached)*tariff.inputUsdPerMillion+tokens.cached*tariff.cachedInputUsdPerMillion+(tokens.output+tokens.thinking)*tariff.outputUsdPerMillion)/1e6;
const report=reportOf(p,a4,state.chapters,'골든 실호출',4);
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report));
fs.writeFileSync(path.join(out,'report-full.md'),fullText(report));
// 시도 기록 전체(통과·거절 모두, 모델 원문 그대로). 사용자 검수용이다.
const pretty=raw=>{try{return JSON.stringify(JSON.parse(raw),null,2);}catch{return raw||'';}};
const attemptLines=[`# ${YEAR} 흑월의 경고 4판 골든 실호출 — 시도 기록 전체(모델 원문)`,'',
  `- 프로필: ${p.label}(가상 합성 프로필, 실고객 아님) · 질문: ${p.question}`,
  `- 범위: 4판 ${LIVE_SCOPE.chapters}장, 장당 최대 ${LIVE_MAX_ATTEMPTS}회(strict → relaxed → final), 비용 상한 ${LIVE_USD_CAP}달러, 모델 ${LIVE_SCOPE.model}`,
  `- 호출 ${state.attempts.reduce((n,a)=>n+a.networkCalls,0)}회 · 시도 ${state.attempts.length}회 · 통과 장 ${state.chapters.length}개${state.stopped?` · 멈춤 ${state.stopped}`:''}${state.failed?.length?` · 실패 ${state.failed.join(', ')}`:''}`,''];
for(const a of [...state.attempts].sort((x,y)=>x.no-y.no||x.attempt-y.attempt)){
  const u=a.usage||{};
  attemptLines.push(`## ${a.no}장 ${a.key} · 시도 ${a.attempt+1}${a.mode?`(${a.mode})`:''} · ${a.validated?'통과':a.error?`거절 ${a.error}`:'끝나지 않음'}`,'',
    `- 호출 ${a.networkCalls||0}회 · 프롬프트 ${a.promptChars||0}자 · 토큰 입력 ${u.promptTokenCount??'-'} / 출력 ${u.candidatesTokenCount??'-'} / 사고 ${u.thoughtsTokenCount??'-'} / 캐시 ${u.cachedContentTokenCount??0} · 종료 ${a.finishReason||a.provider?.finishReason||'-'}`,
    ...(a.corrections?.length?[`- 교정: ${a.corrections.join(', ')}`]:[]),'','```json',pretty(a.raw)||'(원문 없음)','```','');
}
fs.writeFileSync(path.join(out,'attempts-full.md'),attemptLines.join('\n'));
const rowsForScore=R.HEUKWOL_V4_CHAPTERS.map(ch=>({key:ch.key,no:ch.no,month:ch.month||null,question:!!ch.question,mode:state.attempts.find(a=>a.key===ch.key&&a.validated)?.mode||null,
  issues:state.attempts.filter(a=>a.key===ch.key&&a.error).map(a=>a.error),prompts:[],accepted:state.chapters.find(c=>c.key===ch.key)||null}));
const summary={mode:'live',scope:LIVE_SCOPE,complete:state.chapters.length===27,stopped:state.stopped||null,failed:state.failed||[],capHit:state.capHit||null,
  networkCalls:state.attempts.reduce((n,a)=>n+a.networkCalls,0),attempts:state.attempts.length,tokens,usd:+usd.toFixed(4),krwAt1400:Math.round(usd*1400),
  usageComplete:state.attempts.filter(a=>a.networkCalls).every(a=>a.usage),score:scoreRun(4,rowsForScore,p,a4)};
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2));
output(JSON.stringify(summary));
if(!summary.complete||!summary.usageComplete)process.exitCode=1;
