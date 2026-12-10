import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';

// B3 (2026-12-10): 영냥이 ReadingBook 장 머리 계산 근거 칩·체계별 요지 표·목차 진행 막대.
// 값은 저장된 계산 스냅숏(row.charts)에서만 고르고, 고를 것이 없으면 아무것도 그리지 않는다.
const require=createRequire(import.meta.url),Module=require('node:module');
const ui=await build({stdin:{contents:`export * from './app/yeongnyangi/_lib/chapter-evidence'; export {ChapterEvidence,SystemConclusions} from './app/yeongnyangi/_components/ReadingVisuals';`,resolveDir:process.cwd(),loader:'tsx'},
 bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',alias:{'@':'.'},loader:{'.css':'empty','.module.css':'empty'},external:['react','react/jsx-runtime','react-dom'],logLevel:'silent'});
const mod=new Module(path.resolve('reading-evidence-ui-test.cjs'));mod.paths=Module._nodeModulePaths(process.cwd());mod._compile(ui.outputFiles[0].text,mod.id);
const m=mod.exports,React=require('react'),{renderToStaticMarkup}=require('react-dom/server');

const g=(id,label,chapterIds,items,extra={})=>({id,label,chapterIds,items:items.map(([l,v])=>({label:l,value:v})),...extra});
const charts=[
 {domain:'saju',title:'',source:'',limitations:[],groups:[g('y','년주',['a','b','s'],[['천간·지지','丁丑']]),g('d','일주',['a','b','s'],[['천간·지지','癸未']]),
  g('e','오행 분포 · 보이는 글자 기준',['a'],[['목','1']]),g('t','계산된 시기 · 丙午',['a'],[['주기','丙午']],{kind:'timing'})]},
 {domain:'ziwei',title:'',source:'',limitations:[],groups:[g('m','명궁',['a','b','z'],[['주성','천량']]),g('w','재백궁',['b','z'],[['주성','태음']]),g('x','형제궁',['b'],[['주성','없음'],['보조성','좌보']])]},
 {domain:'astrology',title:'',source:'',limitations:[],groups:[g('as','달 · 수성',['a'],[['각','육분각']]),g('sun','태양',['a','b'],[['별자리','물병자리']],{longitude:321})]},
 {domain:'tarot',title:'',source:'',limitations:[],groups:[g('c1','현재',['a'],[['카드','컵 퀸'],['방향','정방향']]),g('c2','장애물',['a'],[['카드','컵 에이스'],['방향','역방향']])]},
];

test('chips: one stored value per system, the narrowest link first, never timing, element counts, aspects or empty palaces',()=>{
 const chips=m.chapterEvidence(charts,'b',['saju','ziwei','astrology']);
 assert.deepEqual(chips.map(c=>`${c.domain}:${c.label}=${c.value}`),['saju:일주=癸未','ziwei:재백궁=태음','astrology:태양=물병자리']);
 const a=m.chapterEvidence(charts,'a',['saju','astrology','tarot'],{perDomain:3});
 assert.ok(!a.some(c=>c.label.startsWith('오행 분포')||c.label.startsWith('계산된 시기')||c.label.includes(' · ')),'no element, timing or aspect chips');
 assert.ok(a.some(c=>c.value==='컵 에이스 역방향'),'a reversed card says so');
 // 자미 빈 궁은 보조 항목으로 대신 채우지 않는다.
 assert.equal(m.chapterEvidence(charts,'b',['ziwei'],{perDomain:3}).some(c=>c.label==='형제궁'),false);
 // core: 한 체계 장은 중심 근거(명궁)를 먼저.
 assert.equal(m.chapterEvidence(charts,'z',['ziwei'],{core:true})[0].label,'명궁');
 assert.deepEqual(m.chapterEvidence(charts,'nothing-linked',['saju']),[]);
 assert.deepEqual(m.chapterEvidence(undefined,'a'),[]);
});

test('system table: rows come from saved single-system chapters, with the stored timing status; fewer than two rows draw nothing',()=>{
 const manifest=[{id:'life-nature',systems:['saju','ziwei']},{id:'life-saju-structure',systems:['saju']},{id:'life-saju-conditions',systems:['saju']},{id:'life-ziwei-structure',systems:['ziwei']},{id:'life-comparison',systems:['saju','ziwei']}];
 const chapters=[{summary:'n'},{summary:'사주 요약',highlights:['사주 요지']},{summary:'c'},{summary:'자미 요약'},{summary:'비교'}];
 assert.equal(m.comparisonIndex(manifest,5),4);
 assert.equal(m.comparisonIndex(manifest,4),-1,'an unsaved comparison chapter has no table');
 const stored=[{domain:'saju',title:'',source:'',limitations:[],groups:[g('d','일주',['life-saju-structure'],[['천간·지지','癸未']])]}];
 const rows=m.systemConclusionRows(manifest,chapters,stored,i=>`T${i}`,{'사주':'계산 있음','자미두수':'해당 계산 없음 (x)'},d=>({saju:'사주',ziwei:'자미두수'})[d]);
 assert.deepEqual(rows.map(r=>[r.domain,r.chapterId,r.point,r.timing]),[['saju','life-saju-structure','사주 요지','계산 있음'],['ziwei','life-ziwei-structure','자미 요약','해당 계산 없음']]);
 const html=renderToStaticMarkup(React.createElement(m.SystemConclusions,{rows}));
 assert.match(html,/data-system-conclusions/);assert.match(html,/href="#chapter-life-saju-structure"/);assert.match(html,/일주 <strong lang="zh-Hant">癸未/);assert.match(html,/저장된 계산 값 없음/,'a system without stored values says so instead of an empty cell');
 assert.equal(renderToStaticMarkup(React.createElement(m.SystemConclusions,{rows:rows.slice(0,1)})),'');
 assert.equal(renderToStaticMarkup(React.createElement(m.ChapterEvidence,{chips:[]})),'');
 assert.match(renderToStaticMarkup(React.createElement(m.ChapterEvidence,{chips:m.chapterEvidence(charts,'b',['saju'])})),/data-chapter-evidence[\s\S]*癸未/);
});

test('ReadingBook: chips and the system table are Korean-only, and the progress bar is decorative',()=>{
 const src=readFileSync('app/yeongnyangi/_components/ReadingBook.tsx','utf8');
 assert.match(src,/const ko=!row\.locale\|\|row\.locale==='ko'/);
 assert.match(src,/evidence=\(index:number\)=>\{const spec=row\.manifest\[index\];if\(!ko/);
 assert.match(src,/compareAt=ko&&!singleSystem\?comparisonIndex/);
 assert.match(src,/data-reading-progress-bar aria-hidden="true"/);
});

// B4: 영냥이 PDF 는 저장된 행 데이터로 jsPDF 에 직접 조판한다(화면 캡처 아님). 화면 전용 칩·요지 표·진행 막대가 PDF 에 섞이거나 깨뜨릴 경로가 없다.
test('PDF: the Yeongnyangi report never captures the reading screen, so screen-only visuals stay out of it',()=>{
 const pdf=readFileSync('lib/pdf/export-yeongnyangi-report-pdf.ts','utf8'),plan=readFileSync('lib/pdf/yeongnyangi-report-plan.ts','utf8');
 for(const src of [pdf,plan]){assert.doesNotMatch(src,/html2canvas|querySelector|data-chapter-evidence|data-system-conclusions|data-reading-progress-bar/);}
 assert.match(pdf,/drawGridTable\(/,'stored chart tables are still typeset as text grids');
});
