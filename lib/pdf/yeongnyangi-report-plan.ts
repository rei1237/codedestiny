import type {ChapterBody,ChapterSpec} from '@/worker/yeongnyangi/fortune/book-contracts';
import type {ReadingChart} from '@/worker/yeongnyangi/fortune/reading-presentation';

export type ReadingReportInput={manifest:ChapterSpec[];chapters:ChapterBody[];charts?:ReadingChart[];consultation?:{question?:string;asOf?:string};createdAt:string;completedAt?:string;locale?:string;product:{name:string;readingKind:string};conversation?:{exchanges:{id:string;question:string;kind:string;text:string}[]}};
import type {GridTable} from './grid-table';
import type {WheelPoint,ZiweiPalaceCell} from './chart-figures';
import {hasActionPlanContent,normalizeActionPlan,type ActionPlanData} from '../consultation/action-plan.mjs';
export type ReadingReportBlock={kind:'heading'|'body'|'lead'|'table';text:string;rows?:{label:string;value:string}[]}
 |{kind:'grid';text:string;table:GridTable}
 |{kind:'ziwei';text:string;palaces:ZiweiPalaceCell[]}
 |{kind:'wheel';text:string;cusps?:number[];points:WheelPoint[]}
 |{kind:'practice';text:string;data:ActionPlanData};
export type ReadingReportChapter={id:string;title:string;part:string;blocks:ReadingReportBlock[]};
const text=(value:unknown)=>typeof value==='string'?value.trim():'';
const systems:Record<string,string>={saju:'사주',ziwei:'자미두수',sukuyo:'숙요점',vedic:'베다점',astrology:'서양점성술',tarot:'타로'};

/** The same canonical body feeds the reader and PDF: structured blocks replace the legacy analysis copy. */
export function readingBodyBlocks(chapter:ChapterBody){
 return chapter.blocks?.length?chapter.blocks:[{id:'analysis',title:'',paragraphs:chapter.analysis||[]}];
}
export function readingPartHeading(manifest:ChapterSpec[],index:number){
 const part=manifest[index]?.part;
 return part&&part!==manifest[index-1]?.part?part:undefined;
}
export function readingChapterBlocks(chapter:ChapterBody):ReadingReportBlock[]{
 const blocks:ReadingReportBlock[]=[];
 const add=(kind:'heading'|'body'|'lead',value:unknown)=>{const clean=text(value);if(clean)blocks.push({kind,text:clean});};
 add('lead',chapter.summary);
 for(const answer of chapter.questionAnswers||[]){
  add('heading','질문에 대한 답');add('body',answer.answer);
  for(const [label,value] of [['그렇게 보는 이유',answer.reason],['시기와 조건',answer.timing],['지금 할 행동',answer.action],['판단을 바꿀 조건',answer.review]])if(text(value)){add('heading',label);add('body',value);}
 }
 for(const block of readingBodyBlocks(chapter)){add('heading',block.title);for(const paragraph of block.paragraphs)add('body',paragraph);}
 // 2.1b: the closing chapter's practice plan, drawn as bars and a table (lib/pdf/action-plan.ts). Earlier results have none.
 const practice=chapter.practice?normalizeActionPlan(chapter.practice):null;
 if(practice&&hasActionPlanContent(practice))blocks.push({kind:'practice',text:'실천 계획',data:practice});
 if(chapter.highlights?.length){add('heading','기억할 핵심');for(const value of chapter.highlights)add('body',value);}
 for(const [label,value] of [['생활 속 예시',chapter.example],['실천과 점검',chapter.advice],['영냥이의 한마디',chapter.persona]])if(text(value)){add('heading',label);add('body',value);}
 return blocks;
}

/** Appendices select existing conclusions; they never generate a new prediction or expose internal source IDs. */
export function readingReportAppendices(row:ReadingReportInput):ReadingReportChapter[]{
 const pair=row.chapters.map((body,i)=>({body,spec:row.manifest.find(spec=>body.chapterId&&spec.id===body.chapterId)||row.manifest[i]})).filter(x=>x.spec);
 const comparison=pair.filter(x=>x.spec.layoutRole==='foundation'&&x.spec.systems?.length===1).map(x=>({kind:'body' as const,text:`${systems[x.spec.systems![0]]||x.spec.title}: ${x.body.summary}`}));
 const actions=pair.filter(x=>x.spec.layoutRole==='synthesis'||x.spec.layoutRole==='application').flatMap(x=>{
  const ids=new Set(x.spec.sections?.filter(section=>section.role==='action').map(section=>section.id));
  const values=text(x.body.advice)?[x.body.advice]:(x.body.blocks||[]).filter(block=>block.id&&ids.has(block.id)).flatMap(block=>block.paragraphs);
  return values.length?[{kind:'heading' as const,text:x.spec.title},...values.map(text=>({kind:'body' as const,text}))]:[];
 });
 const terms:Record<string,string>={'오행':'목·화·토·금·수로 기질과 균형을 설명하는 분류','십성':'일간과 다른 글자의 관계를 역할과 행동으로 읽는 분류','용신':'원국의 균형을 해석할 때 도움을 주는 조건','명궁':'자미두수에서 기본 성향을 살피는 궁','신궁':'자미두수에서 삶의 활동 방향을 함께 살피는 궁','사화':'별의 작용을 기회와 부담의 변화로 읽는 네 가지 분류','본명숙':'숙요점에서 출생 기준으로 정해진 숙','라그나':'베다점에서 출생 시 동쪽 지평선에 놓인 상승점','다샤':'베다점에서 행성별 과제를 살피는 시기 체계','하우스':'점성술에서 삶의 영역을 구분하는 구역','상승점':'출생 시 동쪽 지평선의 지점으로 읽는 삶을 대하는 태도','정방향':'펼쳐진 카드의 기본 방향','역방향':'뒤집힌 카드의 방향으로, 지연·내면화 등은 위치와 함께 해석'};
 const corpus=pair.flatMap(x=>readingChapterBlocks(x.body).map(b=>b.text)).join('\n');
 const glossary=Object.entries(terms).filter(([term])=>corpus.includes(term)).map(([term,meaning])=>({kind:'body' as const,text:`${term}: ${meaning}`}));
 return [
  {id:'appendix-comparison',title:'체계별 핵심 해석 비교',part:'다시 펼치는 상담 노트',blocks:comparison},
  {id:'appendix-actions',title:'나의 실행·점검표',part:'다시 펼치는 상담 노트',blocks:[{kind:'lead' as const,text:'아래는 본문에 제안된 행동입니다. 실행 여부와 관찰한 변화를 기록해 보세요. 점검일은 예측된 사건 날짜가 아닙니다.'},...actions]},
  {id:'appendix-glossary',title:'내 리포트에 나온 용어',part:'다시 펼치는 상담 노트',blocks:glossary},
 ].filter(chapter=>chapter.blocks.length&&(chapter.id!=='appendix-actions'||actions.length));
}
const PILLARS=['시주','일주','월주','년주'];
/** 글꼴에 없는 한자 풀이 "(甲子)"는 좁은 칸에서 빈칸이 되므로 걷는다. 한글 값은 그대로다. */
const stripGloss=(value:string)=>value.replace(/\s?[(（][\u3400-\u9fff\uf900-\ufaff·,\s]+[)）]/g,'').trim();
/**
 * 화면 계산 근거와 같은 모양의 도표 블록(사주 만세력 격자·자미두수 명반·출생 차트 원). 저장된 차트 값만 옮긴다.
 * 그릴 수 없는 모양이면 null — 그 차트는 예전처럼 라벨·값 표로만 실린다.
 */
export function readingChartVisual(chart:ReadingChart,locale?:string):Extract<ReadingReportBlock,{kind:'grid'|'ziwei'|'wheel'}>|null{
 if(chart.domain==='saju'&&(!locale||locale==='ko')){
  const pillars=PILLARS.map(label=>chart.groups.find(g=>g.label===label));
  if(pillars.some(p=>!p))return null;
  const rows=[...new Set(pillars.flatMap(p=>p!.items.map(i=>i.label)))];
  if(!rows.length)return null;
  return {kind:'grid',text:'사주 만세력 · 태어난 순간의 네 기둥',table:{headers:['구분',...PILLARS],rows:rows.map(label=>[label,...pillars.map(p=>stripGloss(text(p!.items.find(i=>i.label===label)?.value))||'미상')]),firstColumnMm:30,emphasizeFirstRow:true,emphasizeColumn:2}};
 }
 if(chart.domain==='ziwei'){
  const cells=chart.groups.filter(g=>g.kind!=='timing');
  if(cells.length!==12||!cells.every(g=>g.ziwei))return null;
  const palaces=cells.map(g=>({name:g.ziwei!.name,branch:g.ziwei!.branch,body:g.ziwei!.body,stars:g.ziwei!.stars.filter(s=>s.kind==='main').map(s=>[s.name,s.hua].filter(Boolean).join(' '))}));
  return new Set(palaces.map(p=>p.branch)).size===12?{kind:'ziwei',text:'자미두수 명반 · 열두 궁',palaces}:null;
 }
 if(chart.domain==='astrology'){
  const points=chart.groups.filter(g=>typeof g.longitude==='number'&&Number.isFinite(g.longitude)).map(g=>({label:stripGloss(g.label),longitude:g.longitude!}));
  const cusps=(chart.cusps||[]).filter(Number.isFinite);
  if(points.length<3||(cusps.length&&cusps.length!==12))return null;
  return {kind:'wheel',text:'출생 차트 · 하우스와 행성 위치',cusps,points};
 }
 return null;
}
export function buildYeongnyangiReportPlan(row:ReadingReportInput,{includeQuestion=false,includeFollowups=false}={}):ReadingReportChapter[]{
 const chapters=row.chapters.map((body,i)=>{
  const spec=row.manifest.find(spec=>body.chapterId&&spec.id===body.chapterId)||row.manifest[i];
  if(!spec)throw new Error('상담 본문과 목차를 연결할 수 없어요. 다시 열어 주세요.');
  return {id:spec.id,title:row.locale&&row.locale!=='ko'?body.title||spec.title:spec.title,part:spec.part,blocks:readingChapterBlocks(body)};
 });
 const question=includeQuestion?text(row.consultation?.question):'';
 const charts=(row.charts||[]).map(chart=>{
  const visual=readingChartVisual(chart,row.locale);
  // 격자에 이미 담긴 네 기둥 표는 다시 싣지 않는다. 명반·차트 원은 요약이라 상세 표를 그대로 둔다.
  const groups=visual?.kind==='grid'?chart.groups.filter(g=>!PILLARS.includes(g.label)):chart.groups;
  return {id:'chart-'+chart.domain,title:chart.title,part:'계산 근거',blocks:[...(visual?[visual]:[]),...groups.flatMap(group=>[{kind:'heading' as const,text:group.label},{kind:'table' as const,text:group.label,rows:group.items}]),...chart.limitations.map(text=>({kind:'body' as const,text}))] as ReadingReportBlock[]};
 });
 const placed=new Set<string>();
 const body=chapters.flatMap(chapter=>{
  const spec=row.manifest.find(spec=>spec.id===chapter.id);
  const chart=spec?.systems?.length===1&&spec.layoutRole==='foundation'?charts.find(chart=>chart.id==='chart-'+spec.systems![0]):undefined;
  if(!chart||placed.has(chart.id))return [chapter];
  placed.add(chart.id);return [chapter,{...chart,part:chapter.part}];
 });
 return [...(question?[{id:'question',title:'내가 남긴 질문',part:'상담의 시작',blocks:[{kind:'body' as const,text:question}]}]:[]),...body,...charts.filter(chart=>!placed.has(chart.id)),...readingReportAppendices(row),...(includeFollowups?(row.conversation?.exchanges||[]).filter(exchange=>exchange.kind==='answer').map(exchange=>({id:'followup-'+exchange.id,title:'추가 질문과 답변',part:'영냥이와 이어 나눈 상담',blocks:[{kind:'heading' as const,text:'나의 질문'},{kind:'body' as const,text:exchange.question},{kind:'heading' as const,text:'영냥이의 답변'},{kind:'body' as const,text:exchange.text}]})):[])];
}
