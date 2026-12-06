import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),Module=require('node:module');
const built=await build({entryPoints:['app/yeongnyangi/_lib/fish-value-rows.ts'],bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
const loaded=new Module('fish-value-rows.cjs');loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(built.outputFiles[0].text,'fish-value-rows.cjs');

// 2026-12-06 사용자 확정 판매 계약: 가격·챕터·추가 질문. 값은 코드(결제 카탈로그·EXPANDED_CHAPTERS·질문 정책)에서 온다.
test('the yeongnyangi value table rows read the confirmed sales contract from code',()=>{
 const rows=Object.fromEntries(loaded.exports.fishRows.map(row=>[row.tier,[row.price,row.chapters,row.followups,row.systems]]));
 assert.deepEqual(rows,{mackerel:[10000,8,0,1],salmon:[15000,14,1,1],flounder:[20000,19,2,1],tuna:[30000,30,6,1],assorted:[50000,35,5,2],omakase:[70000,45,7,6]});
});

test('the value table shows facts only and is placed right after the question journey',()=>{
 const table=readFileSync('app/yeongnyangi/_components/FishValueTable.tsx','utf8').replace(/^\s*\/\/.*$/gm,'');
 assert.match(table,/import \{fishRows\} from '\.\.\/_lib\/fish-value-rows'/);
 assert.doesNotMatch(table,/\d{1,3},\d{3}원|\d+만 ?원/,'prices are not typed');
 assert.doesNotMatch(table,/최저가|꿀꿀|연이/,'no lowest-price claim or comparison with the other space');
 assert.match(readFileSync('app/yeongnyangi/_home/FortuneHome.tsx','utf8'),/<QuestionJourney source="home"\/>\r?\n\s*\{valueTable\}/);
 assert.match(readFileSync('app/yeongnyangi/page.tsx','utf8'),/valueTable=\{<KoreanOnly key="value-table"><FishValueTable\/><\/KoreanOnly>\}/);
});
