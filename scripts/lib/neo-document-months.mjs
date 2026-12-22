import { BRANCH_HANGUL, STEM_HANGUL, solarDayIndex, solarFromDayIndex, solarToLunar } from '../../lib/korean-calendar/index.js';
import { palaceStemIndexes, sihuaLandings, yearBranchIndex, yearStemIndex } from '../../lib/ziwei-derived-facts.js';

// public/js/saju-engine.js zwDoujunMonths uses the birth month and hour.
// The verified life palace already encodes them (month + 1 − hour), including
// the leap-month adjustment. Derive the start from it, without a second chart.
export function propertyMonths(chart, asOf) {
  const rows = chart.palaces.map(p=>({
    name:p.name, branch:p.earthlyBranch, stars:[...p.mainStars,...p.assistantStars,...p.maleficStars],
  }));
  const life = BRANCH_HANGUL.indexOf(rows.find(p=>p.name===chart.lifePalace)?.branch);
  if (life<0) return [];
  const date = n => {
    const {year,month,day} = solarFromDayIndex(n);
    return [year,String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
  };
  let day = solarDayIndex(...asOf.split('-').map(Number));
  const through = solarDayIndex(Number(asOf.slice(0,4))+1,12,31);
  const months=[];
  while (day<=through) {
    const solar=solarFromDayIndex(day);
    const {lunarYear,lunarMonth,lunarDay,monthLengthDays,isLeapMonth}=solarToLunar(solar.year,solar.month,solar.day);
    const begin=day-lunarDay+1;
    day=begin+monthLengthDays;
    // No single universal leap-month convention for 流月. Show the boundary only.
    const period={lunarYear,lunarMonth,start:date(begin),end:date(day-1)};
    if (isLeapMonth) {
      months.push({...period,leap:true});
      continue;
    }
    const first=(yearBranchIndex(lunarYear)+2-life+12)%12;
    const branch=BRANCH_HANGUL[(first+lunarMonth-1)%12];
    const stem=palaceStemIndexes(yearStemIndex(lunarYear))[(lunarMonth+1)%12];
    const marks=sihuaLandings(stem,rows).filter(m=>['전택궁','재백궁','천이궁','부모궁'].includes(m.palaceName) ||
      ['문창','문곡'].includes(m.star)).map(m=>m.star+' '+m.slot+'('+m.palaceName+')');
    months.push({...period,branch,palace:rows.find(p=>p.branch===branch)?.name,stem:STEM_HANGUL[stem],marks});
  }
  return months;
}
