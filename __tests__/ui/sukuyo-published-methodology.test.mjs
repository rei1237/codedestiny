import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:'export { INSIGHT_SEED_ARTICLES } from "./app/insights/seed-articles.js"; export { INSIGHT_SEO_TITLES } from "./app/insights/seo-titles.js"; export { natalMansionFromBirth } from "./worker/lib/natal-mansion.js"; export { NAKSHATRA_CROSSWALK } from "./constants/nakshatra-crosswalk.js";',resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {INSIGHT_SEED_ARTICLES,INSIGHT_SEO_TITLES,natalMansionFromBirth,NAKSHATRA_CROSSWALK}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const body=slug=>INSIGHT_SEED_ARTICLES.find(a=>a.slug===slug).contentHtml;
test('공개 본명숙 예시는 현행 월숙표 계산과 일치한다',()=>{
  const found=natalMansionFromBirth({birthDate:'1990-05-15'});
  assert.deepEqual([found.mansion,found.lunarMonth,found.lunarDay],['위(危)',4,21]);
  for(const slug of ['sukuyo-27-mansions','sukuyo-bonmyeongsuk-how-to-find']) assert.match(body(slug),/위숙\(危宿\)/,slug);
  const example=readFileSync('lib/seo-reading-examples.js','utf8').split("'/sukuyo': {")[1];
  assert.equal(natalMansionFromBirth({birthDate:'1997-02-10'}).mansion,'규(奎)');
  assert.match(example,/규숙\(奎宿\)/);
});
test('관련 원고는 음력 월숙표를 현행 계산으로 안내하고 예전 결과와 다를 수 있음을 알린다',()=>{
  for(const slug of ['sukuyo-bonmyeongsuk-how-to-find','sukuyo-what-is','sukuyo-compatibility-guide','sukuyo-27-mansions','sukuyo-bonmyeongsuk-vs-wolmyeongsuk','sukuyo-vs-saju-compatibility']) {
    const text=body(slug);
    assert.match(text,/음력 날짜|월숙표/,slug);
    assert.doesNotMatch(text,/출생 순간의 항성 달 황경을 사용|본명숙은 .{0,20}달의 항성 황경으로/,slug);
  }
  for(const slug of ['sukuyo-bonmyeongsuk-how-to-find','sukuyo-what-is','sukuyo-27-mansions']) assert.match(body(slug),/예전.{0,60}다를 수도? 있/,slug);
});
test('랜딩·비교·안내 화면이 같은 계산 기준과 시간을 몰라도 되는 이유를 설명한다',()=>{
  const landing=readFileSync('lib/seo-landing-pages.js','utf8').split('  sukuyo: page({')[1].split('  nakshatra: page({')[0];
  const read=file=>readFileSync(file,'utf8');
  for(const [name,text] of [['landing',landing],['compare',read('app/compare/sukuyo-vs-vedic/page.tsx')],['guide',read('app/sukuyo/guide/page.js')],['compat',read('app/sukuyo/compatibility/page.js')],['calendar',read('app/sukuyo/calendar/page.tsx')]]){
    assert.match(text,/음력/,name);assert.match(text,/예전.{0,70}다를\s+수 있/s,name);
    assert.doesNotMatch(text,/라히리 기준 항성황도에서|항성 달 황경을 27|기본 시각에서는 본명숙/,name);
  }
  for(const file of ['app/sukuyo/guide/page.js','app/sukuyo/compatibility/page.js']) assert.match(read(file),/시간을 몰라도|시각은 몰라도/,file);
});
test('숙요 연애·결혼 글은 빈도와 장기 안정성을 관찰값처럼 단정하지 않는다',()=>{
  const love=body('sukuyo-love');
  const marriage=body('sukuyo-marriage');
  for(const [slug,text] of [['sukuyo-love',love],['sukuyo-marriage',marriage]]) {
    assert.match(text,/관찰 (자료|통계)|빈도 자료|통계는 확인하지 못했다/,slug);
    assert.doesNotMatch(text,/결혼 제도와 가장 잘 맞는|충돌 빈도가 올라간다|장기 안정성을 봅니다/,slug);
  }
  assert.match(marriage,/결혼 기간, 이혼 위험, 갈등 빈도, 회복 속도 같은 장기 안정성 지표를 계산하지 않는다/);
  assert.match(love,/실제 대화·동의·행동 기록/);
});
test('나크샤트라만 일본 구력과 베다 좌표를 분리하고 기존 정렬 자료는 보존한다',()=>{
  const landing=readFileSync('lib/seo-landing-pages.js','utf8').split('  nakshatra: page({')[1].split('  vedic: page({')[0];
  const component=readFileSync('app/nakshatra/NakshatraLanding.jsx','utf8');
  assert.equal(NAKSHATRA_CROSSWALK.find(entry=>entry.sukuyoHan==='角')?.nakshatraEn,'Uttara Phalguni');
  for(const text of [landing,component]) {
    assert.match(text,/일본 시간/); assert.match(text,/윤달/); assert.match(text,/Lahiri/);
    assert.doesNotMatch(text,/NAKSHATRA_CROSSWALK\.map|고정 오프셋/);
  }
  assert.match(landing,/정오를 확정 출생시각으로 해석하지/);
});
test('나크샤트라 설명 글은 공개 출처와 시간 미상 한계를 함께 제시한다',()=>{
  const text=body('nakshatra-what-is');
  assert.match(text,/doi\.org\/10\.3390\/rel14101276/);
  assert.match(text,/eco\.mtk\.nao\.ac\.jp/);
  assert.match(text,/역사 문헌의 대표 별 대응표와 서비스의 계산 인덱스 정렬은 목적이 다르므로/);
  assert.match(text,/시각을 모르면 화면에 안내한 기본 시각을 적용하고 파다를 표시하지 않습니다/);
});
test('나크샤트라 검색 제목은 H1을 줄이지 않고 표시 폭 한도를 지킨다',()=>{
  const searchTitle=`${INSIGHT_SEO_TITLES['nakshatra-what-is']} | 운세 인사이트`;
  const width=[...searchTitle].reduce((sum,char)=>sum+(/[\u1100-\u115F\u2E80-\u303E\u3041-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA000-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]/u.test(char)?2:1),0);
  assert.equal(INSIGHT_SEED_ARTICLES.find((article)=>article.slug==='nakshatra-what-is').title,'나크샤트라란? 27개 달 구간의 계산과 숙요 비교');
  assert.ok(width<=60,`${searchTitle}: ${width}`);
});
