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
// 챕터는 D6(2026-12-15 사용자 결정 "일반 확장 장만 줄이기")로 단일 질문 상담 8/14/19/30 → 7/12/16/24장. 가격·추가 질문·모둠·오마카세는 그대로.
test('the yeongnyangi value table rows read the confirmed sales contract from code',()=>{
 const rows=Object.fromEntries(loaded.exports.fishRows.map(row=>[row.tier,[row.price,row.chapters,row.followups,row.systems]]));
 assert.deepEqual(rows,{mackerel:[10000,7,0,1],salmon:[15000,12,1,1],flounder:[20000,16,2,1],tuna:[30000,24,6,1],assorted:[50000,35,5,2],omakase:[70000,45,7,6]});
});

test('the value table shows facts only and is placed right after the question journey',()=>{
 const table=readFileSync('app/yeongnyangi/_components/FishValueTable.tsx','utf8').replace(/^\s*\/\/.*$/gm,'');
 assert.match(table,/import \{fishRows\} from '\.\.\/_lib\/fish-value-rows'/);
 assert.doesNotMatch(table,/\d{1,3},\d{3}원|\d+만 ?원/,'prices are not typed');
 assert.doesNotMatch(table,/최저가|꿀꿀|연이/,'no lowest-price claim or comparison with the other space');
 assert.match(readFileSync('app/yeongnyangi/_home/FortuneHome.tsx','utf8'),/<QuestionJourney source="home"\/>\r?\n\s*\{valueTable\}/);
 assert.match(readFileSync('app/yeongnyangi/page.tsx','utf8'),/valueTable=\{<KoreanOnly key="value-table"><FishSizeChooser\/><\/KoreanOnly>\}/);
});

// 2026-12-14 D3 A안 승인(카피 덱 #15): 홈의 가격 안내 세 곳과 꿀단지 이용권을 「상담 크기 고르기」 한 블록·표 하나로 합친다.
test('the home prices live in one "consultation size" block with one table, read from code',()=>{
 const block=readFileSync('app/yeongnyangi/_components/FishSizeChooser.tsx','utf8').replace(/^\s*\/\/.*$/gm,'');
 assert.match(block,/import \{fishRows\} from '\.\.\/_lib\/fish-value-rows'/);
 assert.match(block,/import \{passFishCoverage\} from '@\/lib\/payment\/pass-fish-coverage\.js'/,'which pot reaches which fish comes from the pass policy');
 assert.doesNotMatch(block,/\d{1,3},\d{3}원|\d+만 ?원|\d+챕터|\d+회/,'prices and counts are not typed');
 assert.doesNotMatch(block,/최저가|꿀꿀|연이/,'no lowest-price claim or comparison with the other space');
 assert.match(block,/<section id="yn-prices"/,'the #yn-prices anchor (header, llms.txt) lands on this block');
 assert.match(block,/>상담 크기 고르기</);
 assert.match(block,/>생선 등급이 곧 상담 크기예요\.</);
 assert.match(block,/가장 작은 \{smallest\.name\} 상담은 \{won\(smallest\.price\)\}에 \{smallest\.chapters\}챕터/,'the fish unit is explained with its price and size on first appearance');
 assert.equal((block.match(/<table>/g)||[]).length,1,'one table');
 assert.match(block,/<PassBenefits kind="honey" id="home-fish-pass"\/>/,'the honey pass details stay, inside this block');
 const home=readFileSync('app/yeongnyangi/_home/FortuneHome.tsx','utf8');
 assert.doesNotMatch(home,/NightPriceDetails|passBenefits/,'no second or third price place on the home');
 assert.doesNotMatch(readFileSync('app/yeongnyangi/_components/Home.tsx','utf8'),/<PassBenefits/);
 assert.doesNotMatch(readFileSync('app/yeongnyangi/_components/YeongnyangiGuide.tsx','utf8'),/id="yn-prices"|fishRows\.map/,'the guide keeps examples and FAQ, not a second price list');
});

// 2026-12-07 서비스 완성 Phase 4: 영냥이 상세 틀 "이렇게 답한다" ①~⑧. 등급표는 위 표를 그대로 다시 쓰고 숫자를 새로 적지 않는다.
test('the yeongnyangi product guide follows the "how Yeongnyangi answers" frame',()=>{
 const guide=readFileSync('app/yeongnyangi/_components/ProductGuide.tsx','utf8').replace(/^\s*\/\/.*$/gm,'');
 // The lead CTA and the closing CTA use the same editable text and the same domain link.
 const cover=readFileSync('app/yeongnyangi/_components/ReadingIntro.tsx','utf8');
 assert.match(cover,/<a href=\{href\}[^>]*><span data-cd-copy=\{'detail\.cat\.'\+id\+'\.cta'\}>\{copy\.cta\}<\/span>/);
 assert.ok(guide.includes("const startHref='/yeongnyangi/fortune/?domain='+domain;"));
 const steps=['<ReadingCover id={detailId}','copy={intro} href={startHref}','questionGuideHref(q.id)','어떤 글을 받는지 먼저 읽어보세요','<FishValueTable/>','결과를 받은 뒤 이어 묻기','결제부터 결과까지','{YEONGNYANGI_DELIVERY_PROMISE}','이런 편지가 도착했어요','이용 전에 알아 두세요','{copy.limit}',"href={startHref}><span data-cd-copy={'detail.cat.'+detailId+'.cta'}>{intro.cta}</span>",'분야별 상담 목차와 가격 보기'];
 let at=-1;for(const step of steps){const next=guide.indexOf(step,at+1);assert.ok(next>at,`${step} comes after the previous step`);at=next;}
 assert.match(guide,/fishRows\.map\(row=>`\$\{row\.name\} \$\{row\.followups\?`\$\{row\.followups\}회`:'없음'\}`\)/,'follow-up counts come from the value table rows');
 assert.doesNotMatch(guide,/\d+회|\d{1,3},\d{3}원/,'no typed counts or prices');
 assert.equal(guide.split('가상의').length-1,1,'the virtual example is marked once');
 const localized=readFileSync('app/yeongnyangi/_components/LocalizedProductGuide.tsx','utf8').replace(/^\s*\/\/.*$/gm,'');
 at=-1;for(const step of ['{copy.suitable}','{start}','{copy.sample}','data-reading-depth-note','{copy.afterPayment}','{copy.limits}','{start}']){const next=localized.indexOf(step,at+1);assert.ok(next>at,`${step} comes after the previous step`);at=next;}
});
