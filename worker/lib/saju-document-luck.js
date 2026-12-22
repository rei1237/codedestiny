import { buildLuckNatalInteractions, buildHiddenStemDetails, tenGodFor } from './life-book-ai-saju.js';
import { nodeTerms } from '../../lib/korean-calendar/index.js';

export function documentLuckGuidance(question) {
  if (!/부동산|문서\s*운|상가|토지|아파트|전세|월세|임대차|매매|매각|등기|계약(?:서|운|\s*체결)|(?:집|건물).{0,10}(?:팔|매도|매수|살까)/u.test(String(question || ''))) return '';
  return '부동산·문서운은 원국과 해당 대운부터 살피고 같은 기간의 세운·월운을 겹쳐 본다. 운의 정인·편인(지지는 본기)이 직접 천간합·육합에 참여하면 문서 조율 후보로 먼저 짚는다. 원국 인성을 건드리는 합과 구별하고 인성 동시 출현·합화 오행만으로 판단하지 않는다. 빠진 대운·시기·합은 추정하지 말고 계약 성사·수익을 장담하지 않는다.';
}

const valid = p => typeof p === 'string' && /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/u.test(p);
const pillar = (p, label) => ({pillar:p, label, heavenlyStem:p[0], earthlyBranch:p[1]});
const pad = n => String(n).padStart(2,'0');
const resource = god => god === '정인' || god === '편인';

// Pair identities come from the same engine as the original reading. A 합's
// resultant element is not evidence of either participant's 십성.
function pairs(day, p, targets) {
  const hits = buildLuckNatalInteractions(p,targets);
  const incoming = [], existing = [];
  for (const [key,slot] of [['stemCombinations',0],['branchCombinations',1]]) {
    const role = char => slot ? buildHiddenStemDetails(day,char)[0]?.tenGod : tenGodFor(day,char);
    for (const hit of hits[key]) {
      const other = targets[hit.pillars.find(k => k !== 'luck')];
      const source = p[slot], target = other.pillar[slot];
      const match = {label:hit.label,source,target,position:other.label};
      if (resource(role(source))) incoming.push({...match,tenGod:role(source)});
      else if (resource(role(target))) existing.push({...match,tenGod:role(target)});
    }
  }
  return {incoming,existing};
}

export function documentLuckEvidence({pillars={},majorLuck=[],yearlyLuck=[],monthlyLuck=[]}={}) {
  const natal = [], periods = [], chart = {};
  if (!valid(pillars.day)) return {natal,periods};
  const day = pillars.day[0];
  for (const [key,label] of Object.entries({year:'년주',month:'월주',day:'일주',hour:'시주'})) {
    const p = pillars[key];
    if (!valid(p)) continue;
    const {incoming,existing} = pairs(day,p,chart);
    natal.push(...[...incoming,...existing].map(hit => ({...hit,origin:label})));
    chart[key] = pillar(p,label);
  }
  // A year crossing a dated handover must not silently inherit either cycle.
  const cycles = majorLuck?.cycles || majorLuck;
  const major = Array.isArray(cycles) ? cycles.filter(c => valid(c.pillar)) : [];
  const years = yearlyLuck.filter(r => valid(r.pillar) && Number.isInteger(r.year));
  const add = (scope,period,p,targets) => {
    const hits = pairs(day,p,targets);
    if (hits.incoming.length || hits.existing.length) periods.push({scope,period,pillar:p,...hits});
  };
  for (const c of major) add('대운',c.startDate || c.startYear || c.label || '해당 대운',c.pillar,chart);
  function at(from,to) {
    const matches = major.filter(c => {
      const start = c.startDate || (c.startYear && c.startYear+'-01-01');
      const end = c.endDate || (c.endYear && c.endYear+'-12-31');
      return start && end && start <= from && to <= end;
    });
    return matches.length === 1 ? {...chart,major:pillar(matches[0].pillar,'대운')} : chart;
  }
  function spring(year) {
    const term = nodeTerms(year).find(t => t.month === 2);
    return year+'-02-'+pad(term.day);
  }
  for (const y of years) {
    const targets = major.length ? at(spring(y.year),spring(y.year+1)) : chart;
    add('세운',y.year,y.pillar,targets);
  }
  for (const row of monthlyLuck) {
    const {year,month,day:date} = row.start || {};
    if (!valid(row.pillar) || !Number.isInteger(year) || !(month >= 1 && month <= 12) || !(date >= 1 && date <= 31)) continue;
    const start = year+'-'+pad(month)+'-'+pad(date);
    // Monthly rows begin at 절입. January's 소한 still belongs to the previous 세운.
    const annual = years.find(t => t.year === (month === 1 ? year-1 : year));
    const targets = at(start,start);
    add('월운',start,row.pillar,annual ? {...targets,annual:pillar(annual.pillar,'세운')} : targets);
  }
  return {natal,periods};
}

// Short, question-specific derivation. Never send all cycles or expand a
// limited packet. A missing row is not evidence against a transaction.
export function documentLuckMatches(facts) {
  const {periods} = documentLuckEvidence(facts);
  const lines = [];
  for (const kind of ['incoming','existing']) {
    for (const row of periods) {
      const hit = row[kind][0];
      if (!hit) continue;
      const role = kind === 'incoming' ? hit.source : hit.target;
      lines.push(`${row.scope} ${row.pillar}의 ${hit.source}↔${hit.position} ${hit.target} ${hit.label}(${role} ${hit.tenGod})`);
      if (lines.length === 3) return lines.join(' · ');
    }
  }
  return lines.join(' · ');
}
