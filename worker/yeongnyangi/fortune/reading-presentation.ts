import {isChartReadingVoice} from '../../lib/consultation-chart-reading.js';
import {sajuPeriodNotes} from './saju/period-notes';
import {SAJU_ENGINE_VERSION} from "../../../lib/korean-calendar/index.js";
import {NATAL_CORE_VERSION} from '../../../lib/saju/natal-core/version.mjs';
// 네 기둥은 같고 격국·종격 판정 기준만 바뀐 저장본. 작성 당시 그대로 보여 주고 차트는 숨기지 않는다.
const NATAL_BASIS_NOTE='이 보고서의 격국·종격 판정은 이전 계산 기준으로 작성되었습니다. 네 기둥은 같지만 현재 기준의 판정과 다를 수 있습니다.';
import { getTarotCardByAnyId } from '../../../lib/tarot/tarot-cards.mjs';
import { yeongnyangiCardArt } from '../../../lib/tarot/yeongnyangi-deck';
import type { ChapterSpec, MasterAnalysis } from './book-contracts';
import type { ChartView } from './charts';
import {storedSajuTombs} from './charts';
import type { DomainContext, DomainId } from './shared/contracts';
import { selectChapterFacts } from './chapter-facts';
import { starStrength } from '../../../lib/ziwei-star-strength.js';
import { ZIWEI_HANJA } from '../../lib/ziwei-hanja.js';
import { enrichZiweiPalaces } from './ziwei/reading-facts';
import { ELEMENT_KO, PLANET_KO } from './block-anchors';
import {yeoniBasisRows,type YeoniBasisRow} from './ask/one-question';
import {yeoniDirection} from './ask/yeoni-direction';

/** 자미 명반 한 칸. 저장 명반으로 표시할 때마다 다시 계산한다 — 강약 정본(lib/ziwei-star-strength.js)이 바뀌면 옛 결과 화면도 따라온다. */
export interface ReadingZiweiStar{name:string;hanja:string|null;kind:'main'|'assistant'|'malefic';grade:string|null;gradeHanja:string|null;basis:'classical'|'modern-confirmed'|'disputed'|'modern-single'|null;hua?:string}
export interface ReadingZiweiPalace{name:string;hanja:string|null;branch:number;body:boolean;stars:ReadingZiweiStar[];notes:string[]}
export interface ReadingChart extends ChartView {
  relationship?: boolean;
  /** 연이의 새 한 질문 주문에만 있는 "답에 쓴 근거" 표. */
  basis?: YeoniBasisRow[];
  groups: (ChartView['groups'][number] & {id:string;chapterIds:string[];longitude?:number;kind?:'timing';cardCode?:string;positionKey?:string;ziwei?:ReadingZiweiPalace})[];
  cusps?: number[];
}
const ZIWEI_BRANCHES=['자','축','인','묘','진','사','오','미','신','유','술','해'];
const hanjaOf=(term:string):string|null=>(ZIWEI_HANJA as Record<string,string>)[term] ?? null;
const strings=(v:unknown):string[]=>Array.isArray(v)?v.filter((x):x is string=>typeof x==='string'&&x.length>0):[];
// 등급 글자는 강약 정본에서만 온다. 정본이 매기지 않는 별·못 앉는 자리는 비워 둔다(없는 강약을 만들지 않는다).
function ziweiPalace(p:any,enriched:any,f:Record<string,any>):ReadingZiweiPalace|undefined{
  const branch=Number.isInteger(p?.branchIndex)&&p.branchIndex>=0&&p.branchIndex<12?p.branchIndex:ZIWEI_BRANCHES.indexOf(p?.earthlyBranch);
  if(branch<0||typeof p?.name!=='string')return undefined;
  const hua=new Map(strings(p.transformations).map(t=>t.split(':')).filter(([kind,star])=>kind&&star).map(([kind,star])=>[star,kind]));
  const star=(name:string,kind:ReadingZiweiStar['kind']):ReadingZiweiStar=>{
    const s=starStrength(name,branch),rated=s.status==='rated';
    return {name,hanja:s.hanja ?? hanjaOf(name),kind,grade:rated?s.rawKo:null,gradeHanja:rated?s.rawHanja:null,basis:rated?s.basis as ReadingZiweiStar['basis']:null,...(hua.has(name)?{hua:hua.get(name)}:{})};
  };
  return {name:p.name,hanja:hanjaOf(p.name),branch,body:p.name===f.bodyPalace,
    stars:[...strings(p.mainStars).map(n=>star(n,'main')),...strings(p.assistantStars).map(n=>star(n,'assistant')),...strings(p.maleficStars).map(n=>star(n,'malefic'))],
    notes:strings(enriched?.readingNotes)};
}
const names:Record<string,string>={...PLANET_KO,Aries:'양자리',Taurus:'황소자리',Gemini:'쌍둥이자리',Cancer:'게자리',Leo:'사자자리',Virgo:'처녀자리',Libra:'천칭자리',Scorpio:'전갈자리',Sagittarius:'사수자리',Capricorn:'염소자리',Aquarius:'물병자리',Pisces:'물고기자리',conjunction:'합',opposition:'충',trine:'삼분각',square:'사각',sextile:'육분각',...ELEMENT_KO};
function text(value:unknown):string {
  if(value===null||value===undefined)return '자료 없음';
  if(Array.isArray(value))return value.map(text).join(' · ')||'없음';
  if(typeof value==='object'){
    const v=value as Record<string,unknown>;
    return text(v.nameKo ?? v.nameKr ?? v.name ?? v.sign ?? v.ganji ?? null);
  }
  return names[String(value)] || String(value);
}
const day=(value:unknown)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(value)?value.slice(0,10):value;
const titles:Record<DomainId,string>={saju:'나의 사주와 오행',ziwei:'열두 궁에 담긴 삶',sukuyo:'별 사이의 관계',vedic:'라시 차트와 별의 주기',astrology:'나의 출생 차트',tarot:'질문 위에 펼친 카드'};

// Presentation is derived only from an owned saved snapshot, never a fresh calculation.
// Explicitly project display fields; raw birth data and internal prompt objects stay private.
export function readingCharts(analysis:MasterAnalysis,manifest:ChapterSpec[], answerVoice?:string|null, locale='ko'):ReadingChart[]{
  const showPeriodNotes=isChartReadingVoice(answerVoice) && locale==='ko';
  return Object.values(analysis.contexts || {}).map((context:DomainContext)=>{
    const d=context.domain;
    const f=Object.fromEntries(context.facts.map(f=>[f.label,f.value])) as Record<string,any>;
    const selected=manifest.map(chapter=>({chapter,facts:(!chapter.systems||chapter.systems.includes(d))?selectChapterFacts(context,chapter,analysis.topicId,answerVoice):[]}));
    const groups:ReadingChart['groups']=[];
    function add(key:string,label:string,items:{label:string;value:string}[],extra:Partial<ReadingChart['groups'][number]>={},palace?:string){
      const related=selected.filter(s=>s.facts.some(f=>f.label===key && (!palace || (f.value as any)?.palaces?.some((p:any)=>p.name===palace))));
      groups.push({id:`${d}-${groups.length}`,label,items,chapterIds:related.map(s=>s.chapter.id),...extra});
    }
    if(d==='saju'){
      // Surface counts leave the hidden stems out, so the board shows them under each pillar instead.
      const hidden=f.fiveElements?.countBasis==='surface'?Object.fromEntries((f.fiveElements.hiddenStems || []).map((h:any)=>[h.pillar,(h.stems || []).map((s:any)=>s.stem).join('·')])):{};
      for(const [key,label] of Object.entries({year:'년주',month:'월주',day:'일주',hour:'시주'}))add('pillars',label,[{label:'천간·지지',value:f.pillars?.[key]?text(f.pillars[key]):'미상'},{label:'천간 십성',value:f.pillars?.[key]?text(f.tenGodsByPillar?.[key]?.stemTenGod):'미상'},...(hidden[key]?[{label:'지장간',value:hidden[key]}]:[])]);
      add('fiveElements',f.fiveElements?.countBasis==='surface'?'오행 분포 · 보이는 글자 기준':'오행 분포 · 월령 가중치 포함',Object.entries(f.fiveElements?.counts || f.fiveElements || {}).filter(([,v])=>typeof v==='number').map(([k,v])=>({label:text(k),value:text(v)})));
      if(f.partnerChart){for(const [key,label] of Object.entries({year:'상대 년주',month:'상대 월주',day:'상대 일주',hour:'상대 시주'}))add('partnerChart',label,[{label:'천간·지지',value:text(f.partnerChart.pillars?.[key])}]);}
    }else if(d==='ziwei'){
      const palaces=Array.isArray(f.palaces)?f.palaces:[],enriched=enrichZiweiPalaces(palaces);
      palaces.forEach((p:any,i:number)=>{const ziwei=ziweiPalace(p,enriched[i],f);add('palaces',`${p.name}${p.name===f.bodyPalace?' · 신궁':''}`,[{label:'주성',value:text(p.mainStars)},{label:'보조성',value:text(p.assistantStars)},{label:'긴장 요소',value:text(p.maleficStars)}],ziwei?{ziwei}:{},p.name);});
    }else if(d==='sukuyo'){
      for(const [key,label] of [['personA','나의 본명숙'],['personB','상대의 본명숙']])if(f[key])add(key,label,[{label:'숙',value:text(f[key].nameKo || f[key].name || f[key].mansion?.name)},{label:'27숙 위치',value:Number.isInteger(f[key].index)?String(f[key].index+1):'자료 없음'}]);
      if(f.relation)add('relation','두 사람의 흐름',[{label:'관계',value:text(f.relation.relationType)},{label:'나의 역할',value:text(f.relation.aRole)},{label:'상대의 역할',value:text(f.relation.bRole)},{label:'정방향 / 역방향 거리',value:`${text(f.forwardDistance)} / ${text(f.reverseDistance)}`},{label:'거리의 결',value:text(f.distanceLabel)}]);
    }else if(d==='vedic'){
      const signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
      for(const sign of signs)add('planets',text(sign)+(f.lagna?.sign===sign?' · 라그나':''),(f.planets || []).filter((p:any)=>p.sign===sign).map((p:any)=>({label:text(p.nameKo || p.name),value:`${text(p.house)}하우스`})));
      add('moon','달의 자리',[{label:'나크샤트라',value:text(f.moon?.nakshatra)},{label:'파다',value:text(f.moon?.pada)}]);
    }else if(d==='astrology'){
      for(const [key,p] of Object.entries(f.planets || {}) as [string,any][])add('planets',text(key),[{label:'별자리',value:text(p.signKo ?? p.sign)},{label:'하우스',value:text(p.house)},{label:'황경',value:typeof p.longitude==='number'?`${p.longitude}°`:'자료 없음'}],{longitude:typeof p.longitude==='number'?p.longitude:undefined});
      add('ascendant','상승점',[{label:'별자리',value:text(f.ascendant?.signKo ?? f.ascendant?.sign)}]);
      for(const a of f.aspects || [])add('aspects',`${text(a.planet1 || a.p1)} · ${text(a.planet2 || a.p2)}`,[{label:'각',value:text(a.type || a.aspect)},{label:'오브',value:text(a.orb)}]);
    }else{
      // v3 spread readings key each card to its stored position so the result can draw the spread map; v2 groups stay as they were.
      const spreadV3=f.tarotConsultation?.version==='yeongnyangi-tarot-consultation-v3';
      for(const card of f.cards || []){
       // 저장된 ID만 정규화한다. 새 카드를 뽑거나 저장된 순서·방향을 바꾸지 않는다.
       const cardCode=getTarotCardByAnyId(card.cardId ?? card.cardCode ?? card.code ?? card.id)?.code;
       add('cards',card.positionLabel || ({cause:'원인',process:'과정',outcome:'결과',current:'현재',inner:'내면',obstacle:'장애물',external:'주변 영향',choice:'선택',action:'행동',self_view_of_other:'내가 바라보는 상대',other_view_of_relationship:'관계에 대한 상대의 시선',other_feeling_toward_me:'상대 감정의 가능성',other_romantic_will:'다가올 의지의 가능성',core_block:'관계의 핵심 장애물',short_term_outcome:'가까운 선택의 방향'} as Record<string,string>)[card.positionKey] || '카드의 자리',[{label:'카드',value:text(card.nameKr || card.nameKo || card.name)},{label:'방향',value:card.orientation==='reversed'?'역방향':'정방향'}],{cardCode,image:yeongnyangiCardArt(cardCode).src,reversed:card.orientation==='reversed',...(spreadV3&&card.positionKey?{positionKey:String(card.positionKey)}:{})});
      }
    }
    // Only expose timing already selected under this purchase's tier policy.
    const timing=new Map(selected.flatMap(s=>s.facts).filter(f=>(['majorLuck','yearlyLuck','vimshottariDasha'].includes(f.label) || showPeriodNotes && d==='saju' && f.label==='monthlyLuck')).map(f=>[JSON.stringify(f),f]));
    const periods=new Set<string>();
    for(const fact of timing.values()){
      const key=fact.label;
      const value=fact.value as any;
      const rows=key==='vimshottariDasha'?[value.currentMahadasha,value.currentAntardasha,...(value.periods || [])]:key==='majorLuck'?[value.currentCycle,...(value.cycles || [])]:Array.isArray(value)?value:[value];
      for(const r of rows.filter(Boolean)){
       const periodKey=JSON.stringify(r);if(periods.has(periodKey))continue;periods.add(periodKey);
       // Only empty cells change: the span before the first 교운 has no pillar, a dated 대운 is titled by its label like the
       // body text, a 세운 row is one year, and a dasha may carry only start/end.
       const name=r.lord || r.planet || r.ganji || r.pillar || r.year || (key==='majorLuck'?'대운 시작 전':null);
       const start=r.startDate || r.startYear || r.startAge || day(r.start),end=r.endDate || r.endYear || r.endAge || day(r.end);
       const term = key==='monthlyLuck' && r.start ? `${r.start.year}-${String(r.start.month).padStart(2,'0')}-${String(r.start.day).padStart(2,'0')}` : '';
       add(key,'계산된 시기 · '+(key==='majorLuck'&&typeof r.label==='string'?r.label:text(name)),[{label:'주기',value:text(name)},
        ...(term ? [{label:'절입일',value:term}] : key==='yearlyLuck'&&r.year&&!start&&!end?[{label:'연도',value:text(r.year)}]:[{label:'시작',value:text(start)},{label:'끝',value:text(end)}]), ...(showPeriodNotes&&d==='saju'?sajuPeriodNotes(r):[])],{kind:'timing'});
      }
    }
    const basis=manifest.some(chapter=>chapter.answerVersion)?yeoniBasisRows(d,context.facts):[];
    const decided=basis.length?yeoniDirection(analysis)?.row:undefined;if(decided)basis.unshift(decided);
    return {domain:d,title:titles[d],groups,...(basis.length?{basis}:{}),...(d==='saju'&&f.tombAnalysis?{sajuTombs:storedSajuTombs(f.tombAnalysis)}:{}),limitations:d!=='saju'?context.limitations:context.engineVersion!==SAJU_ENGINE_VERSION?[...context.limitations,'이 보고서는 이전 계산 기준으로 작성되었습니다. 원국과 관련 해석의 정정 여부를 확인해야 합니다.']:context.natalCore?.version!==NATAL_CORE_VERSION?[...context.limitations,NATAL_BASIS_NOTE]:context.limitations,...(f.spreadId==='yeongnyangi_compatibility_six'?{relationship:true}:{}),source:d==='tarot'?'서버에 저장된 카드 배열':'구매 당시 저장된 계산 근거',...(d==='astrology'?{cusps:Array.isArray(f.houseCusps)?f.houseCusps.filter((n:unknown)=>typeof n==='number'):[]}: {})};
  });
}
