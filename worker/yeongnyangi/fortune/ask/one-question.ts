// 한 질문 상담(2026-12-23): 질문 하나에 3·4·5장으로 답하는 세 등급.
// 2026-12-28 사용자 결정: 장 수와 분량은 언제나 영냥이가 더 많다. 영냥이 최저 등급인 고등어가 7장(타로 6장)이라 여기서는 5장이 상한이다.
// 고등어 질문 상담의 장을 그대로 골라 쓰므로 근거 선택·분량·검증 계약은 기존 것을 따른다.
// 순서는 타고난 성향 → 이번 질문에서 걸리는 지점 → 답과 지금 할 행동 → (4장부터) 상황이 달라질 때 → (5장) 다음 순서.
// 저장된 주문은 snapshot 의 manifest·questionContract 를 읽으므로 이 표를 바꿔도 이미 산 상담은 달라지지 않는다.
import type {DomainId} from '../shared/contracts';
import {timingSelectors} from '../consultation-layout';
import {sexagenaryYearOfDate} from '../saju/sexagenary-year';
import {questionManifest} from './question-policy';

export const ONE_QUESTION_VERSION='one-question-20261228';
export const ONE_QUESTION_PLANS={
 core:{name:'핵심 상담',chapters:3,followups:0,priceKRW:3000},
 flow:{name:'흐름 상담',chapters:4,followups:1,priceKRW:5000},
 deep:{name:'심층 상담',chapters:5,followups:2,priceKRW:10000},
} as const;
/** 연이 이어 묻기 답 하나의 목표 분량. 안내일 뿐이며 이보다 짧거나 길어도 답을 막지 않는다. */
export const ONE_QUESTION_FOLLOWUP_TARGET=[700,1000] as const;
export type OneQuestionPlan=keyof typeof ONE_QUESTION_PLANS;
export const ONE_QUESTION_PLAN_IDS=Object.keys(ONE_QUESTION_PLANS) as OneQuestionPlan[];
export const isOneQuestionPlan=(value:unknown):value is OneQuestionPlan=>typeof value==='string'&&Object.hasOwn(ONE_QUESTION_PLANS,value);
export const oneQuestionFeatureKey=(plan:OneQuestionPlan)=>`yeongnyangi-one-question-${plan}`;
/** 총 질문 횟수 = 첫 질문 1회 + 이어 묻기. */
export const oneQuestionTurns=(plan:OneQuestionPlan)=>1+ONE_QUESTION_PLANS[plan].followups;

type Manifest=ReturnType<typeof questionManifest>;
type Chapter=Manifest[number];
const FIRST_STEP=' 끝에는 오늘 바로 할 수 있는 행동 하나와 멈출 조건을 적는다. 보낼 말을 묻는 질문이면 그대로 쓸 수 있는 한 문장을 예시로 든다.';

const YEONI_ANSWER=' 첫 문장에서 질문에 바로 답하고, 그렇게 보는 저장된 근거 두세 가지를 쉬운 말로 풀어 이유를 밝힌 뒤, 결론이 달라지는 조건을 적고, 오늘 할 행동 하나로 맺는다. 할지 말지를 물으면 어느 쪽인지, 왜를 물으면 가장 큰 원인이 무엇인지, 어떻게를 물으면 무엇부터 할지를 첫 문장에 담는다. 근거가 엇갈리면 양쪽 모두 맞다고 쓰지 않고 더 강한 근거가 가리키는 쪽을 고른 까닭을 밝힌다. 상대의 속마음, 연락이 올 날짜, 합격, 수익, 건강 상태는 정해진 사실처럼 쓰지 않는다. 의료·법률·투자 결정은 대신 내리지 않고 확인할 곳과 기준을 알려 준다.';
const YEONI_TIMED=' 언제를 물으면 계산된 시기 근거에 있는 구간으로 답하고, 근거에 없는 날짜는 만들지 않는다. 앞 장에서 푼 흐름은 되풀이하지 않고 이번 질문에 닿는 부분만 쓴다.';
const YEONI_UNTIMED=' 언제를 물으면 날짜나 달을 지어내지 않고, 움직여도 좋은 조건과 기다려야 할 신호로 답한다.';

/** 새 연이 한 질문 주문의 모든 장에 붙는 표시. 저장된 옛 주문과 영냥이 상담에는 없다. */
export const YEONI_ANSWER_VERSION='yeoni-answer-20261230';
const YEONI_BASIS:Record<DomainId,string>={
 saju:'일간, 이번 질문에 닿는 합이나 충, 지금 지나는 대운',
 ziwei:'명궁의 주성, 이번 질문에 닿는 궁이나 사화, 지금 지나는 대한',
 vedic:'라그나, 달의 나크샤트라, 지금 지나는 다샤',
 astrology:'태양·달·상승 별자리, 이번 질문에 닿는 행성의 각도',
 sukuyo:'본명숙의 이름과 그 숙이 가진 성질',
 tarot:'뽑힌 카드의 이름과 그 카드가 놓인 자리',
};
const STEMS:Record<string,string>={甲:'갑목',乙:'을목',丙:'병화',丁:'정화',戊:'무토',己:'기토',庚:'경금',辛:'신금',壬:'임수',癸:'계수'};
const BRANCHES:Record<string,string>={子:'자',丑:'축',寅:'인',卯:'묘',辰:'진',巳:'사',午:'오',未:'미',申:'신',酉:'유',戌:'술',亥:'해'};
type Fact={label:string;value:unknown};
export const yeoniGanji=(pillar:unknown)=>{const [stem,branch]=[...String(pillar||'')];return STEMS[stem]&&BRANCHES[branch]?STEMS[stem][0]+BRANCHES[branch]:'';};
type Relation={label?:string;pillars?:string[];pillarLabels?:string[]};
export interface YeoniBasisRow {name:string;place?:string;meaning:string}
// 일간의 전통 물상. 본문 비유와 화면 표가 같은 그림을 쓰게 한다.
const STEM_IMAGE:Record<string,string>={甲:'곧게 자라는 큰 나무',乙:'풀과 덩굴',丙:'한낮의 해',丁:'촛불과 등불',戊:'큰 산',己:'논밭의 흙',庚:'바위와 큰 쇠',辛:'다듬은 보석',壬:'바다와 큰 강',癸:'비와 이슬'};
const PILLAR_PLACE:Record<string,string>={년주:'해',월주:'달',일주:'날',시주:'시'};
function yeoniBasis(domain:DomainId,facts:readonly Fact[]){
 if(domain!=='saju')return null;
 const value=(label:string)=>facts.find(fact=>fact.label===label)?.value as any;
 const stem=STEMS[String(value('dayMaster')||'')],interactions=(value('natalInteractions')||{}) as Record<string,Relation[]>;
 // 나를 뜻하는 일주가 낀 관계를 먼저, 그 안에서는 충을 합보다 먼저 본다.
 const relations=['branchClashes','stemClashes','branchCombinations','stemCombinations'].flatMap(key=>(interactions[key]||[]).map(relation=>({...relation,outer:key.startsWith('stem')})))
  .filter(relation=>relation.label).sort((a,b)=>Number(Boolean(b.pillars?.includes('day')))-Number(Boolean(a.pillars?.includes('day'))));
 const named=relations.filter((relation,i)=>relations.findIndex(other=>other.label===relation.label)===i).slice(0,2);
 const luck=String(value('majorLuck')?.currentCycle?.pillar||''),luckName=STEMS[luck[0]]&&BRANCHES[luck[1]]?STEMS[luck[0]][0]+BRANCHES[luck[1]]:'';
 return {stem,image:STEM_IMAGE[String(value('dayMaster')||'')],named,luckName};
}
/** 이 손님의 사주에서 이미 계산된 이름만 뽑는다. 자료가 길어 모델이 종류만 말하고 이름을 빼먹는 일을 막는다(2026-12-30 실호출). */
export function yeoniNamedBasis(domain:DomainId,facts:readonly Fact[]):string[]{
 const basis=yeoniBasis(domain,facts);if(!basis)return [];
 return [...(basis.stem?[`일간 ${basis.stem}`]:[]),...basis.named.map(relation=>`${relation.label}(${(relation.pillarLabels||[]).join('와 ')})`),...(basis.luckName?[`지금 지나는 ${basis.luckName} 대운`]:[])];
}
/** 묶음 이름("합·충·형 관계", "대운의 흐름") 대신 연이의 장에 보내는 이름. 모델이 묶음 이름을 본문에 그대로 옮겼다(2026-12-31 실호출). */
export function yeoniEvidenceNames(domain:DomainId,facts:readonly Fact[]):Record<string,string>{
 const basis=yeoniBasis(domain,facts);if(!basis)return {};
 return {seasonalBalance:'태어난 계절의 기운',tenGods:'사주 안의 역할',tenGodsByPillar:'태어난 자리마다 맡은 역할',tenGodProfile:'사주 안에서 두드러진 역할',yearlyLuck:'올해의 운',monthlyLuck:'이번 달의 운',
  natalInteractions:basis.named.map(relation=>relation.label).join(', ')||'타고난 사주 안의 관계',
  majorLuck:basis.luckName?`${basis.luckName} 대운`:'지금 지나는 대운'};
}
/** "먼저 연락하기보다는 마음을 정돈하고 …해 보세요"는 끝말이 권하는 꼴이어도 멈추라는 말이다(2026-12-31 실호출). */
export const yeoniHoldsBack=(text:string)=>/(?:연락하기|연락|고백하기|다가가기|다가서기|움직이기)보다|서두르기보다.*(?:정돈|정리|가라앉|기다)/.test(text);
/** 앞에서 고른 결론이 움직이는 쪽인지 멈추는 쪽인지. 먼저 나온 권하는 말로 가르고, 분명하지 않으면 비워 둔다. */
export function yeoniVerdictSide(verdict:string):'go'|'stop'|''{
 const first=verdict.trim().split(/(?<=[.!?])\s+/)[0]||'',yes=/^네(?=[,.\s])/.test(first);
 const at=(pattern:RegExp)=>{const index=first.search(pattern);return index<0?Infinity:index;};
 const lean=at(/(?:않는|기다리는|미루는|멈추는|보류하는|쉬는|삼가는) (?:편|쪽|것|게)(?!보다)/),wait=at(/(?:기다려|미뤄|멈춰|참아) ?(?:보|주|두)?(?:세요|시는|셔도)|(?:기다리|미루|멈추|보류하|삼가)(?:세요|시는)|지 (?:마세요|않으)/);
 const go=at(/(?:셔|아|어|해)도 (?:괜찮|좋|돼|됩|되)|(?<!기다려|미뤄|멈춰|참아)(?:(?<=[아어해가내려꿔눠춰펴]) ?보세요)/);
 if(yeoniHoldsBack(first))return 'stop';
 if(go<Math.min(lean,wait))return 'go';
 if(lean<Infinity)return 'stop';
 // "네, 연락하고 답을 기다려 보세요"처럼 두 쪽으로 읽히면 단정하지 않는다.
 if(wait<Infinity)return yes?'':'stop';
 return yes?'go':'';
}
/** 계산으로 정해진 결론(yeoni-direction.ts). 없으면 지금까지처럼 앞 장의 답에서 방향을 읽는다. */
type YeoniSettled={side?:'go'|'stop';rule?:object};
/** 결론을 장마다 직접 싣고, "달라지는 신호"가 어느 쪽 신호인지 알려 준다. 3장이 결론을 뒤집어 "상대가 먼저 신호를 보여야 한다"고 쓴 일을 막는다(2026-12-31 실호출). */
function yeoniVerdictRule(verdict:string,settled:''|'go'|'stop'=''){
 if(!verdict.trim())return {};
 const side=settled||yeoniVerdictSide(verdict);
 return {verdict:verdict.trim(),verdictRule:'verdict는 손님이 화면 맨 위에서 이미 읽은 답이다. 이 장의 모든 문장은 이 답과 같은 쪽을 가리킨다. '+({
  go:'이 답은 움직여도 된다는 쪽이다. 손님은 지금 바로 해도 되며, 먼저 확인할 신호나 상대의 허락이 필요하지 않다. 따라서 이 장에서 말하는 신호는 이미 움직인 뒤에 보이는 "잠시 멈출 신호"다. 신호가 안 보이면 하던 대로 이어 간다고 쓴다. "상대가 먼저 신호를 보여야 한다", "아직은 기다려야 한다", "섣불리 움직이면 부담이 된다"는 뜻의 문장은 쓰지 않는다. 조심할 점은 하지 말라는 말이 아니라 어떻게 하면 부드럽게 할 수 있는지로 쓴다.',
  stop:'이 답은 지금은 멈추거나 기다리는 쪽이다. 따라서 이 장에서 말하는 신호는 "이제 움직여도 되는 신호"다. 신호가 보이기 전에는 움직이라고 권하지 않고, 기다리는 동안 손님이 할 일을 쓴다.',
  '':'신호나 조건은 이 답을 잠시 바꾸어야 하는 예외로만 쓰고, 평소에는 이 답대로 하면 된다는 뜻이 남게 쓴다.',
 }[side])};
}
const LUCK_RELATIONS=['stemClashes','branchClashes','stemCombinations','branchCombinations','branchHarms','branchBreaks'];
const luckRelations=(row:any)=>LUCK_RELATIONS.flatMap(key=>(row?.natalInteractions?.[key]||[]) as Relation[]).filter(relation=>relation.label);
/** 계산된 개수와 관계를 문장으로 적어 준다. 모델이 하나뿐인 글자를 '여럿'이라 하거나, 관계가 없는 대운에 충돌을 지어내는 일을 막는다(2026-12-30 실호출). */
export function yeoniChartFacts(domain:DomainId,facts:readonly Fact[],asOf=''):string[]{
 if(domain!=='saju')return [];
 const value=(label:string)=>facts.find(fact=>fact.label===label)?.value as any,out:string[]=[];
 const counts=(value('elementProfile')?.elements||[]) as {label:string;count:number}[];
 if(counts.length===5)out.push(`여덟 글자의 오행: ${counts.map(row=>`${row.label} ${row.count}개`).join(', ')}`);
 const line=(name:string,row:any)=>{
  const found=luckRelations(row),labels=[...new Set(found.map(relation=>String(relation.label)))];
  const placed=labels.map(label=>`${label}(${[...new Set(found.filter(relation=>relation.label===label).flatMap(relation=>(relation.pillarLabels||[]).filter(place=>place!=='운')))].join('·')})`);
  return `${name}${placed.length?`: 태어난 사주와 ${placed.join(', ')}`:': 태어난 사주와 맺는 합·충 없음'}${placed.length&&!labels.some(label=>label.endsWith('충'))?', 충은 없음':''}`;
 };
 const cycle=value('majorLuck')?.currentCycle,ganji=(row:any)=>yeoniGanji(row?.pillar);
 if(ganji(cycle))out.push(line(`지금 지나는 ${ganji(cycle)} 대운`,cycle));
 const rows=value('yearlyLuck'),year=/^\d{4}-\d{2}-\d{2}$/.test(asOf)?sexagenaryYearOfDate(asOf):0;
 const now=Array.isArray(rows)?rows.find((row:any)=>row?.year===year):undefined;
 if(ganji(now))out.push(line(`${year}년 ${ganji(now)}년의 운`,now));
 return out;
}
/** 천간은 밖으로 드러나는 쪽, 지지는 안쪽과 생활 바탕으로 읽는다. 충 두 개가 같은 풀이로 보이지 않게 나눈다. */
function relationMeaning(label:string,outer:boolean){
 if(label.endsWith('충'))return outer?'겉으로 드러나는 생각과 말이 맞부딪히기 쉬워요.':'속마음과 생활 습관이 맞부딪혀 변화나 긴장이 생기기 쉬워요.';
 return outer?'겉으로 드러나는 생각과 말이 서로 끌리기 쉬워요.':'속마음과 생활 습관이 서로 끌어당겨 가까워지기 쉬워요.';
}
/** 결과 화면의 "답에 참고한 근거" 표. 요청문의 namedBasis와 같은 계산에서 나오며 AI가 쓰지 않는다. */
export function yeoniBasisRows(domain:DomainId,facts:readonly Fact[]):YeoniBasisRow[]{
 const basis=yeoniBasis(domain,facts);if(!basis)return [];
 return [
  ...(basis.stem?[{name:`일간 ${basis.stem}`,place:'태어난 날',meaning:`나를 뜻하는 글자예요. 자연에 빗대면 ${basis.image}에 가까워요.`}]:[]),
  ...basis.named.map(relation=>{
   const place=(relation.pillarLabels||[]).map(label=>PILLAR_PLACE[label]).filter(Boolean).join('·');
   return {name:String(relation.label),...(place?{place:`태어난 ${place} 사이`}:{}),meaning:relationMeaning(String(relation.label),relation.outer)};
  }),
  ...(basis.luckName?[{name:`${basis.luckName} 대운`,place:'지금 지나는 구간',meaning:'약 10년마다 바뀌는 큰 흐름이에요.'}]:[]),
 ];
}
/** 첫 장이 아닌 장에서는 공통 문단 순서와 "이렇게 하면 도움이 된다" 문구 지시를 빼고 문단 수와 분량만 남긴다. */
export const yeoniReadingDepth=<T extends object>(depth:T)=>{const {flow,help,...rest}=depth as T&{flow?:unknown;help?:unknown};return rest;};
// 손님이 맨 먼저 읽는 첫 장의 짧은 답과 답 장이 같은 문장으로 지시를 받는다.
const YEONI_VERDICT='할지 말지를 물으면 "네, …해 보세요"나 "지금은 …하지 않는 편이 좋아요"처럼 어느 쪽인지, 언제를 물으면 근거에 있는 시기나 움직일 조건을, 왜를 물으면 가장 큰 원인을, 어떻게를 물으면 가장 먼저 할 일을 말한다. 짧고 분명한 한 문장으로 쓰고 예시는 그대로 베끼지 않는다.';
/** 답 장이 아닌 연이의 장에도 거는 말투 규칙. 약점을 도움 행동으로 잇는 공통 흐름은 막지 않는다. */
const YEONI_VOICE='눈앞의 한 사람에게 이야기하듯 손님이 적은 상황을 짚어 말한다. 데이터, 계산된 근거, 명반, 천문학, 신호와 조건들 같은 보고서 말투와 뜻이 불분명한 비유를 쓰지 않는다. 한 문장에는 한 이야기만 담아 짧게 끊는다. 명리나 별자리 용어를 부르면 바로 뒤에 그 뜻이 곧장 떠오르는 생활 장면이나 비유 하나를 붙인다. 이런 비유는 한 장에 한두 개만 쓰고, 어떤 행동이나 마음을 말하는지 같은 문장에서 밝힌다. 읽는 재미는 손님이 "내 얘기네" 하고 알아볼 구체적인 장면에서 나오게 하고, 고민을 농담거리로 만들지 않는다. 글자의 개수와 기간의 날짜는 화면의 표에 따로 나오므로 길게 늘어놓지 않는다. "조급해하지 마세요", "호흡을 가다듬으세요", "마음의 온도"처럼 누구에게나 할 수 있는 말로 자리를 채우지 않고, 언제 무엇을 어떻게 할지를 쓴다. 문장 끝은 "~예요", "~해요", "~보세요"로 맞추고 "~입니다"를 섞지 않는다. 넘겨받은 글이 반말이어도 옮길 때는 "~예요", "~해요"로 바꾸고, 손님을 "너"나 "네"로 부르지 않는다. 상대가 지금 어떤 마음인지는 명식으로 알 수 없으므로 "상대도 그리워하고 있을 거예요"처럼 짐작하지 않고 손님의 기운과 할 수 있는 행동만 말한다. persona 항목에는 연이가 손님에게 직접 건네는 완결된 한 문장을 쓴다. 자기소개, "다정한 상담가" 같은 별명, 명사로 끝나는 말은 쓰지 않는다. "판정", "규칙", "자료", "앞서 살핀 사실" 같은 말은 손님에게 쓰지 않는다.';
/** 약점 다음에 도움 행동을 말하는 순서는 지키고, 그 순서를 알리는 문구만 막는다. */
export const YEONI_CHAPTER_VOICE=YEONI_VOICE+' 약점을 말한 뒤 도움이 되는 행동으로 잇는 순서는 지키되, "이렇게 하면 도움이 된다"는 말을 그대로 쓰지 않고 할 일을 바로 말한다. 다른 지시가 그 말을 쓰라고 해도 이 규칙을 따른다.';
const YEONI_PLAIN_WORDS=YEONI_VOICE+' "이렇게 하면 도움이 됩니다" 같은 예고 문장 없이 할 일을 바로 말한다. 앞에서 한 조언을 말만 바꾸어 되풀이하지 않는다.';
const yeoniImageRule=(domain:DomainId,facts:readonly Fact[])=>{const image=yeoniBasis(domain,facts)?.image;return image?{dayMasterImage:image,dayMasterImageRule:'dayMasterImage는 이 손님의 일간을 자연에 빗대는 전통적인 그림이다. 일간을 풀 때 이 그림을 손님의 평소 행동 한 장면과 이어 쉽게 말한다. 다른 자연물로 바꾸지 않고, 같은 그림을 여러 번 되풀이하지 않는다.'}:{};};
/** 답 장의 요청 맨 끝에 놓는 규칙. 앞의 공통 문단 순서와 "용어는 최소로"가 답과 근거를 밀어내지 않게 한다. */
export function yeoniAnswerContract(domain:DomainId,facts:readonly Fact[]=[],todayAction='',asOf='',verdict='',settled:YeoniSettled={}){const named=yeoniNamedBasis(domain,facts);return {
 priority:'이 장에서는 이 규칙이 다른 공통 지시보다 먼저다. 공감을 먼저 전하라, 전문 용어를 줄여라, 성향과 약점을 말한 뒤 "이렇게 하면 도움이 된다"로 이어라, 근거를 professionalEvidenceNames의 묶음 이름으로 불러라, 앞 장에서 푼 근거는 한 줄로만 가리켜라, 먼저 할 때와 기다릴 때의 조건을 나란히 적어라 같은 지시와 부딪히면 이 규칙을 따른다. 문단 수와 분량은 readingDepth를, 출력 형식과 근거에 없는 사실을 쓰지 않는 규칙은 그대로 지킨다. 손님은 화면에서 이 장을 앞 장보다 먼저 읽는다. "앞에서 본 것처럼"처럼 앞 장을 가리키지 않으며, 이미 답한 결론과 같은 결론으로 시작해도 된다.',
 firstSentence:'meaning 소절 첫 문단의 첫 문장은 손님 질문에 대한 결론이다. '+YEONI_VERDICT+' 손님의 상황을 되풀이하는 말, 위로, 성향 설명, 풀이 예고로 시작하지 않는다. 공감은 그다음 문장부터 전한다. 조건은 결론을 말한 뒤에 붙인다.',
 summary:'summary에는 결론을 다시 적지 않고, 같은 방향에서 그 결론을 받치는 가장 큰 이유와 결론이 달라지는 조건을 쓴다. "때문입니다"로 끝내지 않고 그 문장만 읽어도 뜻이 통하게 쓴다. highlights에는 fixedConclusions의 문장과 본문 문장을 옮기지 않고, 조건과 행동을 짧게 새로 쓴다. fixedConclusions가 있으면 meaning의 첫 문장도 그 결론과 같은 쪽을 새 말로 말한다.',
 evidence:`결론의 이유로 calculatedData에 실제로 있는 근거 두세 가지를 이름 그대로 부르고, 바로 이어 쉬운 말로 무슨 뜻인지와 이번 질문에 어떻게 닿는지 푼다. 이 운세에서 먼저 볼 근거는 ${YEONI_BASIS[domain]}이다. 없는 근거는 만들지 말고 있는 것만 쓴다. 근거가 한 가지뿐이면 그 한 가지를 깊게 푼다. 이름만 늘어놓지 않으며, 본문에서 부른 근거의 id는 sources에도 넣는다. 앞 장에서 이미 푼 근거라도 이름은 다시 부르고, 뜻은 한 문장으로만 짚은 뒤 이번 질문에 닿는 의미를 새로 쓴다.`,
 ...(named.length?{namedBasis:named,namedBasisRule:'대운이 끝나는 연도는 화면의 표가 날짜로 보여 주므로 본문에 적지 않는다. namedBasis는 이 손님의 사주에서 계산된 이름이다. 본문에서 이 가운데 두세 가지를 적힌 이름 그대로 부르고, 각각 무슨 뜻인지 한 문장, 이번 질문에서 어떻게 나타날 수 있는지 한두 문장으로 푼다. "합과 충의 작용"처럼 이름 없이 뭉뚱그리지 않고, "합·충·형 관계"나 "대운의 흐름" 같은 묶음 이름 대신 이 이름을 쓴다. 괄호 안은 그 관계가 놓인 자리이니 옮겨 적지 않고 "태어난 해와 태어난 날 사이"처럼 풀어 말한다. sources에 넣을 id는 일간이면 saju.dayMaster, 합이나 충이면 saju.natalInteractions, 대운이면 saju.majorLuck이다.'}:{}),
 ...yeoniImageRule(domain,facts),
 ...settled.rule,
 ...yeoniVerdictRule(verdict,settled.side),
 oneVerdict:'결론은 하나다. 첫 문장에서 고른 쪽을 끝까지 지키고, 반대쪽 행동은 결론이 달라지는 조건을 말하는 문장 안에서만 한 번 말한다. 오늘 할 행동은 결론과 같은 방향의 한 가지만 쓴다. highlights와 persona도 같은 결론만 말한다. 기다리라는 결론이면 보낼 문장을 제안하지 않는다.',
 ...(todayAction?{todayAction,todayActionRule:'todayAction은 앞에서 손님에게 이미 권한 오늘 할 일이다. 다른 행동을 새로 권하지 않고, 같은 행동을 언제 어떻게 하면 되는지 더 구체적으로 풀어 준다.'}:{}),
 scene:'공감하는 자리에서 손님이 적은 상황에 있을 법한 생활 장면 하나를 두세 문장으로 보여 준다. 실제로 겪은 일처럼 단정하지 않는다.',
 condition:'결론이 달라지는 조건은 손님이 눈이나 귀로 확인할 수 있는 신호 하나로 쓴다. 해도 된다는 결론이면 어떤 모습이 보일 때 잠시 멈추면 되는지를, 기다리라는 결론이면 어떤 모습이 보일 때 움직여도 되는지를 말한다. "마음이 편해지면"처럼 확인하기 어려운 조건은 쓰지 않는다.',
 ...yeoniPlainChart(domain,yeoniChartFacts(domain,facts,asOf)),
 plainWords:YEONI_PLAIN_WORDS,
 split:'meaning의 문단은 차례로 결론과 공감, 가장 강한 근거 하나, 결론이 달라지는 조건, 오늘 할 행동을 맡는다. evidence 소절의 문단은 차례로 나머지 근거 하나의 뜻과 손님에게 나타나는 모습, 또 다른 근거의 뜻과 모습, 그 근거들이 함께 결론을 받치는 까닭, 지금 시기에 특히 살필 점을 맡는다. 근거가 모자라면 없는 것을 만들지 않고 같은 근거가 잘 쓰일 때와 지나칠 때를 나누어 푼다. 문단마다 맡은 이야기만 하고 meaning에서 한 말을 되풀이하지 않는다.',
};}
/** 첫 장에 실리는 짧은 답의 규칙. 결과 화면 맨 위 "연이의 답"이 이 글이다. 본문 규칙은 그대로 두고 questionAnswers에만 답 장과 같은 기준을 건다. */
export function yeoniShortAnswerContract(domain:DomainId,facts:readonly Fact[]=[],settled:YeoniSettled={}){const named=yeoniNamedBasis(domain,facts);return {
 scope:'이 규칙은 questionAnswers에만 적용한다. 손님이 결과 화면에서 가장 먼저 읽는 연이의 답이다. 전문 용어를 줄이라는 지시, professionalEvidenceNames의 묶음 이름, 공감을 먼저 짚으라는 지시, timing에 기준일과 요청 기간과 한계를 적으라는 지시와 부딪히면 questionAnswers에서는 이 규칙을 따른다. 본문 소절은 sectionContract와 readingDepth를, 항목마다의 분량은 answerLength를 그대로 따른다.',
 answer:'answer의 첫 문장은 손님 질문에 대한 결론이다. '+YEONI_VERDICT+' 결론은 하나만 고른다. 손님의 상황을 되풀이하는 말, 위로, 성향 설명으로 시작하지 않는다.',
 ...settled.rule,
 reason:`reason에서는 calculatedData에 실제로 있는 근거 두 가지를 이름 그대로 부르고, 쉬운 뜻과 이번 질문에 닿는 의미를 잇는다. 근거가 하나뿐이면 하나만 쓴다. 이 운세에서 먼저 볼 근거는 ${YEONI_BASIS[domain]}이다. 없는 근거는 만들지 않는다.${named.length?' namedBasis는 이 손님의 사주에서 계산된 이름이다. 이 가운데 두 가지를 적힌 이름 그대로 부르되, 괄호 안의 자리는 "태어난 해와 태어난 날 사이"처럼 풀어 말한다.':''}`,
 ...(named.length?{namedBasis:named}:{}),
 ...yeoniImageRule(domain,facts),
 timing:'timing은 timingVoice의 names가 있으면 이번 질문에 닿는 시기 하나를 이름과 기간으로 부르고, 그때 조심할 점이나 결론이 달라지는 조건 하나를 잇는다. names가 없으면 달라지는 조건만 적는다. 근거에 없는 날짜는 만들지 않는다.',
 action:'action은 결론과 같은 방향의 행동 하나다. 결론과 반대되는 행동은 권하지 않는다. "조급해하지 말고" 같은 마음가짐은 덧붙이지 않는다.',
 plainWords:YEONI_PLAIN_WORDS,
};}

type RoleChapter={layoutRole?:string;sections?:readonly {id:string}[]};
/** 답 장이 아닌 장의 몫(2026-12-30). 앞 장의 문장 목록을 받으면 모델이 그 문장을 베꼈으므로, 목록 대신 장마다 할 이야기를 나누어 준다. */
export function yeoniChapterRole(chapter:RoleChapter,domain:DomainId,facts:readonly Fact[]=[],asOf='',verdict='',settled:YeoniSettled={}){
 const has=(id:string)=>Boolean(chapter.sections?.some(section=>section.id===id)),chart=yeoniChartFacts(domain,facts,asOf),saju=domain==='saju';
 const kind=chapter.layoutRole==='foundation'?'nature':chapter.layoutRole==='synthesis'?'sequence':has('opportunity')?'shift':'why';
 const job={
  nature:'이 장은 손님이 어떤 사람인지만 말한다. 타고난 성향의 좋은 점과 지나칠 때의 모습, 그 성향 때문에 이번 고민이 왜 더 크게 느껴지는지를 푼다. 질문의 결론과 연락·선택에 대한 조언은 questionAnswers에만 쓰고 blocks, summary, highlights, persona에는 쓰지 않는다. current-flow 소절도 그 시기에 마음이 어떻게 움직이기 쉬운지만 말하고, 물러서라거나 지켜보라거나 서두르라는 말로 결론을 미리 내리지 않는다. 약점 다음에 잇는 도움 행동은 평소 생활 습관 하나로 쓴다.',
  why:'이 장은 결론의 이유와 결론이 바뀌는 신호만 말한다. 손님의 성향은 이미 다른 장에서 설명했으므로 다시 설명하지 않는다. evidence 소절은 아직 풀지 않은 근거를 골라 왜 지금 그런 답이 나왔는지 밝힌다. '+(has('pattern')?'pattern 소절은':'자리 이름이 붙은 소절은 그 자리의 카드만 그 자리의 뜻으로 읽고, 마지막 소절에서')+' 손님이 눈이나 귀로 확인할 수 있는 신호 두세 가지를 든다. 신호마다 무엇을 보면 되는지와, 그 신호가 보이면 결론이 어떻게 달라지는지를 짝지어 쓴다. 마음가짐이나 감정 상태는 신호로 들지 않는다. 결론은 verdict 그대로이고, 신호가 어느 쪽 신호인지는 verdictRule을 따른다.',
  shift:'이 장은 앞으로 상황이 움직일 때의 이야기만 한다. 기회가 될 장면 하나와 조심할 장면 하나를 나누어 보여 주고, 각각 어떻게 대응할지 쓴다. 성향 설명과 결론의 이유는 다시 말하지 않는다.',
  sequence:'이 장은 순서만 말한다. 이미 나온 결론을 지키면서 먼저 할 일, 그다음 할 일, 멈출 때를 차례로 쓴다. 성향과 근거 설명은 되풀이하지 않고, 앞에서 권한 행동은 이름만 짚은 뒤 다음 단계로 넘어간다.',
 }[kind];
 const basis={
  nature:saju?'일간과 여덟 글자의 오행 가운데 가장 많은 기운으로 성향을 푼다. 지금 지나는 대운은 current-flow 소절에서 풀고, 올해의 운은 한 문장으로만 짚는다.':'타고난 성향을 보여 주는 근거로 푼다.',
  why:saju?'올해의 운이 태어난 사주와 맺는 관계를 중심에 두고, 태어난 사주의 역할(tenGodsByPillar)이나 많은 기운 하나를 더한다. 일간과 태어난 사주 안의 충은 이름만 짚는다. 관계는 "합과 충이 맞물린다"처럼 뭉뚱그리지 않고 chartFacts에 적힌 이름으로 한두 가지를 불러 쉬운 뜻을 붙인다.':'explainedEvidence에 없는 근거를 중심에 두고, 이미 푼 근거는 이름만 짚는다.',
  shift:'explainedEvidence에 없는 근거가 있으면 그것을 쓰고, 없으면 같은 근거의 다른 쪽 모습을 푼다.',
  sequence:'새 근거를 늘어놓지 않는다. 순서를 그렇게 잡은 까닭이 되는 근거 하나만 짚는다.',
 }[kind];
 const scene={nature:'손님이 평소 가까운 사람을 대하는 모습',why:'신호를 실제로 알아차리는 순간',shift:'상황이 움직이는 날의 모습',sequence:'오늘 하루 가운데 한때'}[kind];
 return {
  priority:'이 규칙은 다른 공통 지시보다 먼저다. 문단 수와 분량, 출력 형식, 근거에 없는 사실을 쓰지 않는 규칙은 그대로 지킨다.',
  job,basis,
  ...settled.rule,
  ...yeoniVerdictRule(verdict,settled.side),
  scene:`본문에 생활 장면 하나를 꼭 넣는다: ${scene}. 장소나 물건, 손의 움직임이 보이게 두세 문장으로 쓰고, 손님이 실제로 겪은 일처럼 단정하지 않는다.`,
  fresh:'summary, highlights, persona, topics에는 이 장에서 새로 나온 이야기만 쓴다. highlights는 본문 문장을 옮기지 말고 짧게 새로 쓴다. summary는 그 문장만 읽어도 뜻이 통해야 한다. summary와 본문 어디에서도 "이번 해석은"이나 "근거로 삼았습니다"처럼 풀이를 소개하지 않고 바로 이야기한다. 같은 낱말로 된 조언을 두 번 넘게 쓰지 않는다.',
  ...yeoniPlainChart(domain,chart),
 };
}
/** 사주 용어를 쉬운 말로 부르고, 개수와 관계는 계산된 것만 말하게 한다. */
const yeoniPlainChart=(domain:DomainId,chart:string[])=>({
 ...(domain==='saju'?{plainTerms:'원국은 "타고난 사주", 세운은 "올해의 운", 십성은 "사주 안의 역할"로 쓴다. 관성, 재성, 식상, 비겁, 인성이나 정관, 편관, 정재, 편재, 식신, 상관, 비견, 겁재, 정인, 편인 같은 말은 부르지 않고 책임감, 돈을 다루는 힘, 표현하는 힘처럼 뜻으로만 쓴다. 월령은 "태어난 계절", 지장간은 "글자 속에 숨은 기운"으로 쓴다.'}:{}),
 ...(chart.length?{chartFacts:chart,chartFactsRule:'chartFacts는 계산이 끝난 사실이다. 글자의 많고 적음과 합·충은 여기와 namedBasis에 적힌 대로만 말한다. 한 개뿐인 기운을 여럿이나 강하다고 하지 않는다. 대운과 올해의 운은 서로 다른 것이므로 한쪽의 관계를 다른 쪽에 붙이지 않고, 충이 없다고 적힌 시기에는 부딪힌다거나 충돌한다고 쓰지 않는다.'}:{}),
});

export function oneQuestionManifest(domain:DomainId,plan:OneQuestionPlan,...rest:Parameters<typeof questionManifest> extends [any,any,...infer R]?R:never):Manifest{
 const base=questionManifest(domain,'mackerel',...rest);
 const role=(name:string)=>base.filter(chapter=>chapter.layoutRole===name);
 const [nature]=role('foundation'),[why,shift]=role('question'),[answer]=role('answer'),[sequence]=role('synthesis');
 if(!nature||!why||!shift||!answer||!sequence)throw new Error('ONE_QUESTION_BASE_MISMATCH');
 const answerSections=answer.sections;
 if(!answerSections)throw new Error('ONE_QUESTION_BASE_MISMATCH');
 const direct:Chapter={...answer,sections:answerSections.map(section=>section.id==='meaning'?{...section,instruction:section.instruction+FIRST_STEP}:section)};
 return [nature,why,direct,shift,sequence].slice(0,ONE_QUESTION_PLANS[plan].chapters).map((chapter,ordinal)=>({...chapter,ordinal}));
}

/** 연이의 한 질문(2026-12-28): 장 구성은 같고, 답 장만 현재 대운·대한·다샤까지 읽어 답 → 이유 → 달라지는 조건 → 오늘 할 행동 순서로 쓴다. */
export function yeoniQuestionManifest(...args:Parameters<typeof oneQuestionManifest>):Manifest{
 const [domain,,decision]=args,timing=timingSelectors[domain];
 // 옮겨 가는 시기를 묻는 질문은 questionTiming 이 같은 주기를 이미 담는다.
 const added=decision.horizon==='transition'?[]:(timing||[]).map(selector=>domain==='saju'&&selector==='majorLuck'?'majorLuck.currentCycle':selector);
 return oneQuestionManifest(...args).map(chapter=>({...chapter,answerVersion:YEONI_ANSWER_VERSION})).map(chapter=>chapter.layoutRole!=='answer'?chapter:{...chapter,
  factSelectors:{...chapter.factSelectors,[domain]:[...new Set([...(chapter.factSelectors?.[domain]||[]),...added])]},
  sections:chapter.sections?.map(section=>section.id==='meaning'?{...section,instruction:section.instruction+YEONI_ANSWER+(timing?YEONI_TIMED:YEONI_UNTIMED)}:section)});
}
