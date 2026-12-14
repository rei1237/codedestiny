import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
// 2026-12-15 consultation-voice: 영냥이 chapters lose generated disclaimers after generation (correct, never reject).
// Mock only: chapters are written by hand and run through the same correction both delivery paths use.
const built=await build({stdin:{contents:"export {scrubChapterVoice,spokenSafetyTopics} from './worker/yeongnyangi/fortune/voice-scrub'; export {persona,honorificPersona} from './worker/yeongnyangi/prompts/persona/yeongnyangi'; export {fortuneMaster,YEONGNYANGI_SAFETY_LINE} from './worker/yeongnyangi/prompts/system/fortune-master';",
 resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false,logLevel:'silent'});
const m=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));

const chapter=(paragraphs,extra={})=>({summary:'너는 甲木 일간이라 시작하는 힘이 큰 사람이야.',analysis:[],example:'',advice:'',highlights:['시작하는 힘'],sources:['saju.pillars'],persona:'흥, 그 힘 아껴 써.',topics:[],
 blocks:[{id:'nature',title:'타고난 성향',paragraphs}],...extra});

test('generic disclaimers leave the prose; facts and the paragraph stay',()=>{
 const out=m.scrubChapterVoice(chapter([
  '너는 甲木 일간이고 寅月에 태어나 곧게 뻗는 힘을 타고났어. 이 풀이는 참고 자료일 뿐이야. 그래서 남보다 먼저 손을 드는 사람이지.',
  '사주는 미래를 단정하지 않습니다.',
 ]),{});
 assert.deepEqual(out.body.blocks[0].paragraphs,['너는 甲木 일간이고 寅月에 태어나 곧게 뻗는 힘을 타고났어. 그래서 남보다 먼저 손을 드는 사람이지.']);
 assert.equal(out.removed,2);
 assert.equal(out.body.summary,'너는 甲木 일간이라 시작하는 힘이 큰 사람이야.');
});

test('a disclaimer that is the only sentence of a field is kept, so no field is emptied',()=>{
 const out=m.scrubChapterVoice(chapter(['너는 甲木 일간이고 寅月에 태어나 곧게 뻗는 힘을 타고났어.'],{advice:'재미로 보는 풀이야.'}));
 assert.equal(out.body.advice,'재미로 보는 풀이야.');
 assert.equal(out.kept,1);
});

test('D3: a medical safety line stays once per result, an earlier chapter that said it drops it here',()=>{
 const text='수면이 들쭉날쭉한 시기라 저녁 루틴을 먼저 정해 봐. 이 풀이는 의학적 진단이 아니니 몸이 아프면 병원 진료를 받아 봐.';
 const first=m.scrubChapterVoice(chapter([text]));
 assert.equal(first.body.blocks[0].paragraphs[0],text,'first chapter keeps one medical line');
 const prior=[chapter([text])];
 assert.ok(m.spokenSafetyTopics(prior).has('medical'));
 const later=m.scrubChapterVoice(chapter([text]),{previous:prior});
 assert.equal(later.body.blocks[0].paragraphs[0],'수면이 들쭉날쭉한 시기라 저녁 루틴을 먼저 정해 봐.');
 assert.deepEqual(later.categories,['medical']);
});

test('a drawn card name only in the disclaimer sentence is a fact and keeps the sentence',()=>{
 const out=m.scrubChapterVoice(chapter(['지금 마음은 바쁘게 움직이는 중이야. 연인 카드는 확정된 미래를 보여 주지 않아.']),{facts:['연인']});
 assert.match(out.body.blocks[0].paragraphs[0],/연인 카드/);
});

test('the 영냥이 prompts ask for temperament first and carry one safety line, no possibility style',()=>{
 for(const voice of [m.persona,m.honorificPersona]){
  assert.match(voice,/타고난 성향과 기질을 먼저 분명하게 짚고/);
  assert.match(voice,/약점과 고칠 점/);
  assert.doesNotMatch(voice,/가능성으로 그리고|성향은 확정된 인격|여지를 남기/);
 }
 assert.match(m.persona,/'이렇게 하면 도움이 돼'/);
 assert.match(m.honorificPersona,/'이렇게 하면 도움이 돼요'/);
 assert.ok(m.fortuneMaster.includes(m.YEONGNYANGI_SAFETY_LINE));
 assert.match(m.fortuneMaster,/해명·면책 문장을 쓰지 않는다/);
 assert.doesNotMatch(m.fortuneMaster,/가능성으로 제시|생활의 가능성/);
 // The scrubber runs inside correctChapterProse, so validateChapter and deliverChapter both use it.
 const provider=readFileSync('worker/yeongnyangi/providers/chapter.ts','utf8');
 assert.match(provider,/const voice=scrubChapterVoice\(v,\{previous:input\.previous,facts:cards\}\);/);
});
