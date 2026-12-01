import {withoutSingleYongshinText} from '../../../lib/saju-authority-consumer.js';
import {buildSajuAdvancedFactors} from '../../../lib/saju-ai-prompt.js';
import {explanationFacts} from '../shared/privacy';
import type {DomainContext} from '../shared/contracts';
import {cycleTag} from './major-luck';
import {sajuPeriodIncludesYear} from '../../../../lib/saju/luck-periods.mjs';

export const SAJU_CYCLE_VERSION='saju-cycle-evidence-v2-tomb';
type Row=Record<string,any>;
const pick=(row:Row,keys:string[])=>Object.fromEntries(keys.filter(key=>row?.[key]!==undefined).map(key=>[key,row[key]]));
const GYEOKGUK_JUDGMENT=['finalGyeokguk','finalType','judgmentReason','confident','monthBranch','monthHiddenStems','candidates'];
const luckRow=(row:Row,scope:string)=>({scope,stem:row.heavenlyStem||row.pillar?.[0],branch:row.earthlyBranch||row.pillar?.[1],
  age:row.startDate?undefined:row.startAge,startDate:row.startDate,endDate:row.endDate,startYear:row.startYear,endYear:row.endYear,year:row.year,label:scope==='daewoon'?(row.startDate?cycleTag(row):`${row.startYear}–${row.endYear} ${row.pillar}`):`${row.year} ${row.pillar}`});

/** Fixed projection, no prompt prose/config or raw birth data in cycle evidence. */
export function projectAdvancedFactors(raw:Row):Row {
  return explanationFacts({
    hiddenStems:Array.isArray(raw.hiddenStems) ? {
      columns:['지지','지지 독음','천간','천간 독음','자리','층','분석 가중치','오행','십성'],
      rows:raw.hiddenStems.map((r:Row)=>[r.branch,r.branchKorean,r.hiddenStem,r.hiddenStemKorean,r.position,r.layer,r.weight,r.element,r.tenGodFromDayMaster]),
    } : raw.hiddenStems,
    hiddenStemExposures:raw.hiddenStemExposures?.map((r:Row)=>pick(r,['hiddenStem','sourceBranches','exposedInNatalHeavenlyStem','exposedNatalPositions','exposedByLuckStem','exposedLuckPositions','interpretationLevel','favorable'])),
    doChung:pick(raw.doChung,['exists','repeatedBranch','repeatedCount','inducedOppositeBranch','strength','affectedAreas']),
    earthStorageOpenings:raw.earthStorageOpenings?.map((r:Row)=>({
      ...pick(r,['sourceBranch','sourcePosition','triggerBranch','triggerPosition','relationType','openingStrength','mainActivatedTenGods','affectedAreas','timingType','timingLabel','isFavorableOverall']),
      // Full conditional judgments live in tombAnalysis. Their frame IDs must not make
      // an otherwise identical natal opening look like a new event in every year.
      openedHiddenStems:r.openedHiddenStems?.map(({tombEvidence:_tombEvidence,...hidden}:Row)=>hidden),
    })),
    tombAnalysis: raw.tombAnalysis?.eventColumns ? raw.tombAnalysis : raw.tombAnalysis ? {version:raw.tombAnalysis.version,rule:raw.tombAnalysis.rule,events:raw.tombAnalysis.events?.map((r:Row)=>pick(r,['id','target','tomb','period','status','role','roleBasis','verdict','reasons','mitigations']))} : null,
    gyeokguk:pick(raw.gyeokguk,['finalGyeokguk','finalType','judgmentReason','confident','monthBranch','monthHiddenStems','candidates','breakFactors','luckTiming']),
  }) as Row;
}

// Repeat only changes against the natal/decade baseline, not its entire hidden-stem table in every year.
function periodFactors(raw:Row,baseline:Row):Row {
  const changed=(rows:Row[]=[],before:Row[]=[])=>rows.filter(row=>!before.some(old=>JSON.stringify(old)===JSON.stringify(row)));
  return {
    hiddenStemExposures:changed(raw.hiddenStemExposures,baseline.hiddenStemExposures),
    doChung:JSON.stringify(raw.doChung)===JSON.stringify(baseline.doChung)?{exists:raw.doChung?.exists,unchangedFromBaseline:true}:raw.doChung,
    earthStorageOpenings:changed(raw.earthStorageOpenings,baseline.earthStorageOpenings),
    tombAnalysis: raw.tombAnalysis ? {
      version:raw.tombAnalysis.version,rule:raw.tombAnalysis.rule,eventColumns:raw.tombAnalysis.eventColumns,
      baseline:'원국 또는 직전 대운의 입묘 판정 중 달라진 항목만 표시',
      events:(raw.tombAnalysis.events||[]).filter((row:Row)=>(baseline.tombAnalysis?.events||[]).every((old:Row)=>{
        const {period:_period,...current}=row,{period:_oldPeriod,...previous}=old;
        return JSON.stringify(current)!==JSON.stringify(previous);
      })),
    } : null,
    structureConditions:{breakFactors:changed(raw.gyeokguk?.breakFactors,baseline.gyeokguk?.breakFactors),luckTiming:raw.gyeokguk?.luckTiming},
  };
}

/** New purchase preparation only. Never combine mutually exclusive decades/years. */
export function withSajuCycleEvidence(context:DomainContext,asOf:string):DomainContext {
  if(context.domain!=='saju')return context;
  const values=Object.fromEntries(context.facts.map(f=>[f.label,f.value])) as Row;
  const major=values.majorLuck;
  if(!Array.isArray(major?.cycles)||!values.advancedFactors)return context;
  const pillars=Object.fromEntries(Object.entries(values.pillars||{}).map(([key,value])=>{
    const text=String(value||'');return [key,{g:text[0]||'',j:text[1]||''}];
  }));
  const source={pillars,power:values.strengthHeuristic,jong:values.jong,promptConfig:values.advancedFactors.promptConfig};
  const calculate=(rows:Row[])=>{
    const factors=buildSajuAdvancedFactors(source,undefined,{luckRows:rows});
    return projectAdvancedFactors(context.approvedSajuProjection==='candidate-facts-v1'?withoutSingleYongshinText(factors) as Row:factors);
  };
  const natal=calculate([]);
  // This recalculation only strips decade rows; the seal below must not turn its judgment into the approved one.
  natal.gyeokguk={...natal.gyeokguk,...pick(projectAdvancedFactors(values.advancedFactors).gyeokguk,GYEOKGUK_JUDGMENT)};
  const annual=Array.isArray(values.yearlyLuck)?values.yearlyLuck:[];
  const cycles=major.cycles.map((cycle:Row)=>{
    const advanced=calculate([luckRow(cycle,'daewoon')]);
    // Natal identity remains authoritative; period helpers may report pressure/activation, not a new natal chart.
    return {...cycle,interpretation:{version:SAJU_CYCLE_VERSION,asOf,
      ...periodFactors(advanced,natal),
      annual:annual.filter((y:Row)=>sajuPeriodIncludesYear(cycle,y.year)).map((y:Row)=>{
        const joint=calculate([luckRow(cycle,'daewoon'),luckRow(y,'sewoon')]);
        return {year:y.year,pillar:y.pillar,...periodFactors(joint,advanced)};
      })}};
  });
  const updated={...major,counselVersion:SAJU_CYCLE_VERSION,cycles,currentCycle:cycles.find((c:Row)=>c.index===major.currentCycle?.index)||null};
  return {...context,facts:context.facts.map(f=>f.label==='majorLuck'?{...f,value:updated}:f.label==='advancedFactors'?{...f,value:context.approvedSajuRules?{...natal,gyeokguk:values.advancedFactors.gyeokguk}:natal}:f)};
}
