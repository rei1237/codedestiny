import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultNewYearTargetYear,newYearCurrentYear} from '../../lib/fortune/new-year-target-year.mjs';
import {kstYearNow} from '../../lib/life-calibration/input-state.mjs';
import {currentKstYear} from '../../lib/saju/crystal-recommendation.mjs';
import {consultationDetails} from '../../lib/brand/consultation-stories.mjs';

// 신년운세 상세 제목의 연도와 시작 화면의 기본 연도는 같은 함수(KST 올해 + 1)에서 나온다(2026-12-15).
test('target year flips at KST midnight, not UTC or the machine clock',()=>{
 const lastKstMoment=Date.parse('2026-12-31T14:59:59.999Z'); // 한국 2026-12-31 23:59:59.999
 const firstKstMoment=Date.parse('2026-12-31T15:00:00.000Z'); // 한국 2027-01-01 00:00
 assert.equal(newYearCurrentYear(lastKstMoment),2026);
 assert.equal(defaultNewYearTargetYear(lastKstMoment),2027);
 assert.equal(newYearCurrentYear(firstKstMoment),2027);
 assert.equal(defaultNewYearTargetYear(firstKstMoment),2028);
 // UTC 로는 아직 12월 31일 낮이어도 한국이 새해면 새해 기준이다.
 assert.equal(new Date(firstKstMoment).getUTCFullYear(),2026);
 assert.equal(defaultNewYearTargetYear(new Date(firstKstMoment)),2028,'Date objects work too');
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
 const headline=consultationDetails['new-year'].headline;
 assert.equal(headline,'{targetYear}년, 열두 달을 한 장씩 넘겨 봐요');
 assert.doesNotMatch(headline,/20\d\d/,'no hardcoded year');
 const page=readFileSync('app/consultations/[slug]/page.tsx','utf8');
 assert.match(page,/<TargetYear initial=\{defaultNewYearTargetYear\(\)\}\/>/);
 const island=readFileSync('app/consultations/[slug]/TargetYear.tsx','utf8');
 assert.match(island,/useEffect\(\(\) => \{ setYear\(defaultNewYearTargetYear\(\)\); \}, \[\]\)/,'re-reads the year after hydration');
});
