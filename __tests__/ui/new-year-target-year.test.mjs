import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NEW_YEAR_SEASON_YEAR,defaultNewYearTargetYear,newYearCurrentYear,requestedNewYearTargetYear} from '../../lib/fortune/new-year-target-year.mjs';
import {kstYearNow} from '../../lib/life-calibration/input-state.mjs';
import {currentKstYear} from '../../lib/saju/crystal-recommendation.mjs';
import {consultationDetails} from '../../lib/brand/consultation-stories.mjs';
import {GUIDE_CTA_TARGETS} from '../../app/components/guide-cta-targets.js';

// 신년운세 상세 제목의 연도와 시작 화면의 기본 연도는 같은 함수에서 나온다(2026-12-15).
// 기본 연도는 검색 제목과 같은 시즌 연도다. 해가 바뀌었다고 다음 해로 넘어가지 않는다(2027-01-01 새해 직후 2028 자동 선택 회귀).
test('default stays on the titled season year across the new year and never falls behind the KST year',()=>{
 const lastKstMoment=Date.parse('2026-12-31T14:59:59.999Z'); // 한국 2026-12-31 23:59:59.999
 const firstKstMoment=Date.parse('2026-12-31T15:00:00.000Z'); // 한국 2027-01-01 00:00
 assert.equal(newYearCurrentYear(lastKstMoment),2026);
 assert.equal(NEW_YEAR_SEASON_YEAR,2027);
 assert.equal(defaultNewYearTargetYear(lastKstMoment),2027);
 assert.equal(newYearCurrentYear(firstKstMoment),2027);
 assert.equal(defaultNewYearTargetYear(firstKstMoment),2027);
 assert.equal(defaultNewYearTargetYear(Date.parse('2027-12-31T14:59:59.999Z')),2027);
 assert.equal(defaultNewYearTargetYear(Date.parse('2027-12-31T15:00:00.000Z')),2028,'a stale season constant never offers a past year');
 // UTC 로는 아직 12월 31일 낮이어도 한국이 새해면 새해 기준이다.
 assert.equal(new Date(firstKstMoment).getUTCFullYear(),2026);
 assert.equal(defaultNewYearTargetYear(new Date(firstKstMoment)),2027,'Date objects work too');
});

test('2027 campaign and explicit links stay on 2027 across KST midnight without changing normal defaults',()=>{
 const times=['2026-12-31T14:59:59.999Z','2026-12-31T15:00:00.000Z'].map(Date.parse);
 for(const now of times){
  for(const query of ['?year=2027','?year=2027&utm_source=naver&utm_campaign=ggulggul_2027_test','?utm_source=naver&utm_campaign=ggulggul_2027_test']){
   assert.equal(requestedNewYearTargetYear(query) ?? defaultNewYearTargetYear(now),2027);
  }
 }
 assert.equal(requestedNewYearTargetYear('?utm_campaign=other'),null);
 assert.equal(requestedNewYearTargetYear('?year=2028&utm_campaign=ggulggul_2027_test'),2028);
 for(const query of ['','?year=','?year=1899','?year=2101','?year=2027.0','?year=2e3','?year=2027&year=2028','?year=2027%20','?utm_campaign=ggulggul_2027_test&utm_campaign=other']){
  assert.equal(requestedNewYearTargetYear(query),null,query);
 }
 assert.equal(requestedNewYearTargetYear('?year=1900'),1900);
 assert.equal(requestedNewYearTargetYear('?year=2100'),2100);
});

test('both explicit CTAs and both guide CTAs select the advertised 2027 year',()=>{
 const href='/new-year-ai-consultation/?year=2027';
 for(const path of ['app/fortune/2027/page.tsx','app/fortune/2027/[sign]/page.tsx']){
  assert.ok(readFileSync(path,'utf8').includes(`href="${href}"`),path);
 }
 for(const route of ['/fortune/2027','/fortune/2027/[sign]']){
  const link=GUIDE_CTA_TARGETS[route].secondary.find(item=>item.label==='2027 신년운세 개인 상담');
  assert.equal(link?.href,href,route);
 }
 const client=readFileSync('app/new-year-ai-consultation/NewYearAiClient.tsx','utf8');
 assert.match(client,/paymentSurface === "web"\) \{\s*const requestedYear = requestedNewYearTargetYear\(window.location.search\)/);
 assert.match(client,/setForm\(\(prev\) => \(\{ \.\.\.prev, targetYear: String\(requestedYear\) \}\)\)/);
 assert.ok(client.indexOf('const requestedYear = requestedNewYearTargetYear') < client.indexOf('const kept = takeLoginWallDraft'),'login return input wins');
 assert.match(client,/targetYear: Number\(form.targetYear\)/,'selected year still enters normal submission');
});

test('KST year matches the existing KST helpers at and around the boundary',()=>{
 for(const iso of ['2026-12-31T14:59:59.999Z','2026-12-31T15:00:00.000Z','2027-06-30T23:00:00.000Z','2027-12-31T15:00:00.000Z']){
  const ms=Date.parse(iso);
  assert.equal(newYearCurrentYear(ms),kstYearNow(ms),iso);
  assert.equal(newYearCurrentYear(ms),currentKstYear(new Date(ms)),iso);
 }
});

test('start screen and detail headline both read the shared helper',()=>{
 const client=readFileSync('app/new-year-ai-consultation/NewYearAiClient.tsx','utf8');
 assert.match(client,/targetYear: String\(defaultNewYearTargetYear\(\)\)/,'form default');
 assert.match(client,/const currentYear = newYearCurrentYear\(\);/,'올해·내년 chips');
 assert.doesNotMatch(client,/new Date\(\)\.getFullYear\(\) \+ 1/,'no second year rule');
 const landing=readFileSync('app/new-year-ai-consultation/page.tsx','utf8');
 assert.match(landing,/const SEASON_YEAR = String\(NEW_YEAR_SEASON_YEAR\);/,'search title and default year share one constant');
 const headline=consultationDetails['new-year'].headline;
 assert.equal(headline,'{targetYear}년, 열두 달을 한 장씩 넘겨 봐요');
 assert.doesNotMatch(headline,/20\d\d/,'no hardcoded year');
 const page=readFileSync('app/consultations/[slug]/page.tsx','utf8');
 assert.match(page,/<TargetYear initial=\{defaultNewYearTargetYear\(\)\}\/>/);
 const island=readFileSync('app/consultations/[slug]/TargetYear.tsx','utf8');
 assert.match(island,/useEffect\(\(\) => \{ setYear\(defaultNewYearTargetYear\(\)\); \}, \[\]\)/,'re-reads the year after hydration');
});
