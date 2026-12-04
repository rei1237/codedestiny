// 흑월(월간 리포트)과 영냥이(질문 상담)가 같은 출생 정보에서 같은 명리 사실을 쓰는지 대조한다(2026-12-03).
// 흑월 파일(worker/routes/heukwol.js, worker/lib/heukwol-*.js)은 읽기만 하고 고치지 않는다. 불일치가 나면 영냥이 쪽을 정본에 맞춘다.
import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {buildSibylAnnual, kstYear} from '../../worker/lib/sibyl-annual.js';
import {buildShinsalFactsBlock} from '../../lib/saju/shinsal-facts-block.mjs';

const built=await build({stdin:{contents:"export {saju} from './worker/yeongnyangi/fortune/saju/index';export {buildSajuJudgement} from './worker/yeongnyangi/fortune/saju/judgement';",
 resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));

// 흑월은 시주가 있어야 하므로 출생 시각이 있는 프로필만 쓴다. 절입 경계·자시·윤년 생일을 섞었다.
const PROFILES=[
 {date:'1990-05-17',time:'08:30',gender:'male'},
 {date:'1997-02-04',time:'05:10',gender:'female'},
 {date:'1985-12-31',time:'23:40',gender:'female'},
 {date:'2000-02-29',time:'13:05',gender:'male'},
 {date:'1978-08-08',time:'18:20',gender:'female'},
];
// 흑월은 '그 해'를 덮는 대운을, 영냥이는 오늘 날짜의 대운을 고른다(같은 엔진, 기준 시점만 다름).
// 그래서 대운은 영냥이 대운 목록에서 흑월의 해를 덮는 기둥과 대조한다. 입춘 당일생(1997-02-04)이 이 경계를 밟는다.
const year=kstYear();
const asOf=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());
const KEY={년주:'year',월주:'month',일주:'day',시주:'hour'};

for(const p of PROFILES){
 test(`${p.date} ${p.time}: 원국·세운·대운·십성·신살이 흑월과 같다`, async () => {
  const heukwol=buildSibylAnnual({...p,timeKnown:true},year);
  const ctx=await m.saju.calculate({personA:{birthDate:p.date,birthTime:p.time,gender:p.gender,calendar:'solar'},readingMode:'personal'},{asOf});
  const fact=label=>ctx.facts.find(f=>f.label===label)?.value;
  const pillars=fact('pillars');
  assert.deepEqual(Object.fromEntries(heukwol.pillars.map(r=>[KEY[r.label],r.pillar])),pillars,'원국 네 기둥');
  assert.equal((fact('yearlyLuck')||[]).find(r=>r.year===year)?.pillar,heukwol.annual.pillar,'세운 간지');
  const cycle=(fact('majorLuck')?.cycles||[]).find(c=>c.pillar&&c.startYear<=year&&year<=c.endYear);
  assert.equal(cycle?.pillar??null,heukwol.major?.pillar??null,'그 해의 대운 간지');
  assert.deepEqual(fact('tenGods'),heukwol.natal.tenGods,'원국 십성 분포');
  // 영냥이 판단 패킷의 신살은 흑월이 쓰는 정본 신살 블록에 모두 있어야 한다(블록 기본 상한 6개를 풀고 전체와 대조).
  const judgement=m.buildSajuJudgement(ctx,{premium:true,today:asOf});
  const block=buildShinsalFactsBlock({pillars,timeUnknown:false},{maxChars:100000,maxNatal:100,maxLuck:100,maxLineChars:100000});
  for(const s of judgement.shinsal)assert.ok(block.includes(s.name),`정본 신살 블록에 ${s.name}`);
 });
}
