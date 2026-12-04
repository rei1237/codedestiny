import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const built=await build({stdin:{contents:"export * from './worker/yeongnyangi/fortune/question-tier-prose';",resolveDir:process.cwd(),loader:'ts'},
 bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'});
const m=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));

const FILL='월주에 정관이 있어 맡은 일을 끝까지 책임지는 편이야. 올해 세운에서 재성이 들어와 성과를 숫자로 보여 줄 기회가 생겨. 이번 달에는 보고서 하나를 먼저 마무리해 봐.';
const body=paragraphs=>({summary:'요약',blocks:[{id:'answer',title:'답',paragraphs},{id:'action',title:'행동',paragraphs:[FILL,FILL.replace('보고서','기획안')]}]});
const judgement={patterns:[{name:'재생관'}]};
const text=b=>b.blocks.flatMap(x=>x.paragraphs).join(' ');

test('판단 패킷에 없는 패턴과 신살 단독 결론만 지운다', () => {
 const out=m.correctQuestionTierProse(body([
  '재성이 관성을 돕는 재생관 흐름이라 성과가 평판으로 이어져. 식상생재 구조라서 부업도 잘 풀릴 거야.',
  '도화살이 있어서 올해 반드시 새 인연이 생긴다. 그러니 주말 약속을 늘려 봐.',
  '정관이 월주에 있어 책임감이 강해. 그래서 도화가 있어도 인연은 일터에서 차분히 생겨.',
 ]),{judgement,polite:false});
 assert.equal(out.counts.pattern,1);
 assert.equal(out.counts.shinsal,1);
 assert.doesNotMatch(text(out.body),/식상생재|반드시 새 인연/);
 assert.match(text(out.body),/재생관 흐름/,'패킷에 있는 패턴은 남는다');
 assert.match(text(out.body),/도화가 있어도/,'앞 문장에 주 근거가 있으면 남는다');
});

test('양식 문장은 한 장에 두 번까지만 남기고, 말투 이탈은 세기만 한다', () => {
 const tpl=['꾸준히 기록하는 것이 중요해.','쉬는 시간을 지키는 것이 중요해.','작은 약속을 지키는 것이 중요해.','먼저 연락하는 것이 중요해.'];
 const out=m.correctQuestionTierProse(body([tpl.join(' ')+' 이 부분은 천천히 봐요.']),{judgement,polite:false});
 assert.equal(out.counts.template,2);
 assert.equal((text(out.body).match(/것이 중요해/g)||[]).length,2);
 assert.equal(out.counts.registerDrift,1);
 assert.match(text(out.body),/천천히 봐요/,'말투는 고치지 않는다');
});

test('지우는 양은 본문의 15%를 넘지 않고, 빈 블록은 첫 문단을 되살린다', () => {
 const only=m.correctQuestionTierProse({blocks:[{id:'a',paragraphs:['도화살이라 반드시 연애가 생긴다.']}]},{judgement,polite:false});
 assert.equal(only.counts.removedChars,0,'예산을 넘으면 남긴다');
 assert.equal(text(only.body),'도화살이라 반드시 연애가 생긴다.');
 const clean=body([FILL]);
 const same=m.correctQuestionTierProse(clean,{judgement,polite:false});
 assert.equal(same.body,clean,'고칠 것이 없으면 같은 객체');
});

test('교정은 질문 계층 계약 장에서만 돈다', () => {
 const src=readFileSync('worker/yeongnyangi/providers/chapter.ts','utf8');
 assert.match(src,/if\(input\.chapter\.questionTier&&\(input\.locale\|\|'ko'\)==='ko'\)\{\s*const prose=correctQuestionTierProse/);
});
