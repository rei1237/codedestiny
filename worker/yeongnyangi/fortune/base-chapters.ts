import type {ChapterSpec, Theme} from './book-contracts';
import type {DomainId} from './shared/contracts';

// 필수 기본 장 정본(2026-12-03). 상담 종류(consultation-kinds.ts)마다 어떤 구매 경로·등급이든 빠지면 안 되는 기본 주제다.
// 장 수는 바꾸지 않는다: 기본 주제는 이미 있는 장에 배정되고, 그 장의 focus 에 한 번만 다루라는 과제로 붙는다.
export type BaseChapter={id:string;title:string;task:string;themes:Theme[];match:RegExp};
const B=(id:string,title:string,task:string,themes:Theme[],match:RegExp):BaseChapter=>({id,title,task,themes,match});

const nature=(title:string,task:string)=>B('nature',title,task,['self'],/nature|temperament|foundation|기질|성향|바탕|본명|차트|명반/);
const lens=(title:string,task:string,themes:Theme[]=['career','wealth','relations'])=>B('lens',title,task,themes,/work|money|relation|love|marriage|career|wealth|일과|재물|관계|적성|연애|결혼|사업|건강|이동/);
const flow=(title:string,task:string)=>B('flow',title,task,['timing'],/current|transition|decade|timing|roadmap|대운|세운|다샤|흐름|시기|전환/);
const pattern=(title:string,task:string)=>B('pattern',title,task,['self'],/strength|trigger|pattern|강점|반복|패턴/);
const action=(title:string,task:string)=>B('action',title,task,['action'],/priorities|action|synthesis|행동|실천|우선순위/);

const DOMAIN:Record<DomainId|'fusion',BaseChapter[]>={
 saju:[
  nature('기질과 오행 균형','일간·월령·신강약으로 기질의 중심을 설명한다. 오행 개수로 강약을 정하지 않는다.'),
  lens('십성으로 본 일·돈·관계 습관','궁위에 놓인 십성과 성립한 패턴으로 일·돈·관계의 습관을 설명한다.'),
  flow('지금 대운과 올해 세운','계산된 현재 대운과 올해 세운이 원국을 건드리는 곳만 해석한다. 근거가 없는 시기는 예측하지 않는다.'),
  pattern('강점과 반복 함정','같은 구조가 강점으로 쓰일 때와 과하게 작동할 때를 나눈다.'),
  action('올해의 행동 원칙','앞 장의 판단을 올해의 행동 원칙 몇 가지로 연결한다.')],
 ziwei:[
  nature('명궁·신궁으로 본 삶의 중심','명궁·신궁의 주성과 사화로 삶의 중심을 설명한다.'),
  lens('관록·재백·부처궁의 연결','일·돈·관계 궁의 별 배치가 서로 어떻게 이어지는지 설명한다.'),
  flow('대한과 올해 유년','계산된 대한·유년 궁만 해석한다.'),
  pattern('강점과 반복 패턴','명반의 강한 궁과 약한 궁이 만드는 반복 선택을 설명한다.'),
  action('올해의 행동 원칙','앞 장의 판단을 올해의 행동 원칙으로 연결한다.')],
 vedic:[
  nature('라그나·달·나크샤트라','라그나와 달의 나크샤트라로 기질의 중심을 설명한다.'),
  lens('하우스로 본 일·돈·관계','관련 하우스와 지배 행성의 배치로 일·돈·관계를 설명한다.'),
  flow('지금의 다샤','계산된 현재 다샤와 다음 다샤만 해석한다.'),
  pattern('강점과 반복 패턴','강한 행성과 약한 행성이 만드는 반복 선택을 설명한다.'),
  action('지금의 행동 원칙','앞 장의 판단을 행동 원칙으로 연결한다.')],
 astrology:[
  nature('태양·달·상승궁','태양·달·상승궁으로 기질의 중심을 설명한다.'),
  lens('하우스와 애스펙트로 본 일·돈·관계','관련 하우스와 주요 애스펙트로 일·돈·관계를 설명한다.'),
  flow('지금의 트랜짓','계산된 트랜짓만 해석한다.'),
  pattern('강점과 반복 패턴','조화·긴장 애스펙트가 만드는 반복 선택을 설명한다.'),
  action('지금의 행동 원칙','앞 장의 판단을 행동 원칙으로 연결한다.')],
 sukuyo:[
  nature('본명숙의 기질','본명숙으로 기질의 중심을 설명한다. 건강·재물 사건은 예측하지 않는다.'),
  lens('사람 사이의 거리','27숙 관계 거리로 가까워지는 방식과 부딪히는 방식을 설명한다.',['relations','love']),
  pattern('강점과 반복 패턴','본명숙의 강점이 과하게 작동할 때를 설명한다.'),
  action('관계에서의 행동 원칙','앞 장의 판단을 관계의 행동 원칙으로 연결한다.')],
 tarot:[
  nature('카드에 비친 지금의 마음','뽑힌 카드마다 카드 뜻·정역방향·자리의 의미를 풀어 지금의 마음과 태도를 설명한다. 카드로 타고난 기질을 지어내지 않는다.'),
  lens('질문에 비친 카드의 뜻','카드 자리별 의미를 질문에 적용한다.',['self','cross']),
  pattern('지금 반복되는 태도','카드가 보여 주는 지금의 반복 태도를 설명한다.'),
  action('지금 해 볼 행동','카드의 조언을 작은 행동으로 연결한다.')],
 fusion:[
  nature('체계별 기질의 공통점','각 체계가 보는 기질의 공통점을 설명한다. 공유된 관측은 한 번만 센다.'),
  lens('일·돈·관계에서 겹치는 판단','체계마다 일·돈·관계 판단이 겹치는 곳과 엇갈리는 곳을 나눈다.'),
  flow('지금의 시기 흐름','계산된 체계별 현재 시기만 비교한다.'),
  pattern('강점과 반복 함정','여러 체계에서 반복되는 강점과 함정을 설명한다.'),
  action('올해의 행동 원칙','앞 장의 판단을 올해의 행동 원칙으로 연결한다.')],
};

// 메뉴 kind 는 두 번째 기본 주제(lens)를 자기 렌즈로 바꾼다. 나머지는 체계 기본을 쓴다.
const KIND_LENS:Record<string,{title:string;task:string;themes:Theme[]}>={
 love:{title:'연애에서 드러나는 마음의 구조',task:'일지(배우자 자리)와 재성·관성 또는 해당 체계의 연애 근거로 끌림과 표현을 설명한다.',themes:['love','relations']},
 marriage:{title:'배우자 자리와 결혼의 조건',task:'배우자 자리의 근거로 함께 사는 조건을 설명한다. 결혼 연도를 확정하지 않는다.',themes:['love','relations']},
 compatibility:{title:'두 사람이 맞는 곳과 부딪히는 곳',task:'두 사람의 같은 기준 근거로 맞는 점·부딪히는 점·조율법을 설명한다.',themes:['relations','love']},
 relationship:{title:'관계의 거리와 역할',task:'두 사람의 거리와 역할을 같은 기준으로 비교한다.',themes:['relations','love']},
 work:{title:'일과 적성의 구조',task:'일과 적성의 근거로 맞는 역할과 소모되는 환경을 설명한다.',themes:['career']},
 money:{title:'돈을 다루는 구조',task:'재물 근거로 모으는 습관과 새는 지점을 설명한다. 수익을 보장하지 않는다.',themes:['wealth']},
 business:{title:'사업의 구조와 감당할 규모',task:'사업 근거로 시작 조건과 규모 상한을 설명한다.',themes:['wealth','career']},
 health:{title:'몸의 리듬과 회복',task:'생활 리듬과 회복 신호만 다룬다. 진단·치료를 말하지 않는다.',themes:['self']},
 movement:{title:'이동과 변화의 조건',task:'이동 신호의 근거로 옮길 조건과 준비를 설명한다. 날짜를 확정하지 않는다.',themes:['timing','self']},
 timing:{title:'시기 흐름의 구조',task:'계산된 주기의 순서와 현재 위치를 설명한다.',themes:['timing']},
};

export function baseChapters(domain:DomainId|'fusion',kindId?:string):BaseChapter[]{
 const rows=DOMAIN[domain]||DOMAIN.fusion;
 const lensOverride=kindId?KIND_LENS[kindId]:undefined;
 return rows.map(row=>row.id==='lens'&&lensOverride?{...row,...lensOverride}:row);
}

/**
 * 기본 주제마다 이미 있는 장 하나를 주인으로 정한다: 키·제목이 맞는 장 → 주제가 맞는 장 → 마지막 장.
 * 장 수·순서·예산은 그대로이고, 주인 장의 focus 에 과제가 한 번 붙는다.
 */
export function assignBaseChapters(rows:ChapterSpec[],domain:DomainId|'fusion',kindId?:string):ChapterSpec[]{
 if(!rows.length)return rows;
 const owners=new Map<number,BaseChapter[]>();
 const answerIndex=rows.findIndex(r=>r.layoutRole==='answer');
 for(const base of baseChapters(domain,kindId)){
  const candidates=rows.map((r,i)=>({r,i})).filter(({i})=>i!==answerIndex||rows.length===1);
  const hit=candidates.find(({r})=>r.baseHint?.includes(base.id))
   ||candidates.find(({r})=>base.match.test(`${r.key} ${r.title}`))
   ||candidates.find(({r})=>base.themes.includes(r.theme as Theme))
   ||candidates[candidates.length-1];
  owners.set(hit.i,[...(owners.get(hit.i)||[]),base]);
 }
 return rows.map((row,i)=>{
  const own=owners.get(i);
  if(!own)return row;
  return {...row,baseChapters:own.map(b=>b.id),
   focus:[row.focus,...own.map(b=>`기본 장 「${b.title}」을 이 장이 맡는다: ${b.task} 다른 장은 이 내용을 다시 풀지 않는다.`)].filter(Boolean).join(' ')};
 });
}
