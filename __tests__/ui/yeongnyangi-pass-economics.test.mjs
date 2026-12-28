import '../../scripts/lib/mock-network-guard.cjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const report = (...args) => JSON.parse(execFileSync(process.execPath, ['scripts/report-yeongnyangi-pass-economics.mjs', ...args], { cwd: root, encoding: 'utf8' }));

test('dedicated-pack scenarios include the reported server bill and each redeemed signup benefit',()=>{
 const result=report();
 assert.equal(result.runtimeBounds.attemptsPerChapter,8);
 assert.equal(result.assumptions['fixed-monthly-usd'],70);
 assert.equal(result.assumptions['fixed-monthly-krw'],98000);
 assert.equal(result.assumptions['target-operating-margin'],.3);
 const proposal=result.dedicatedPackEvaluation;
 assert.equal(proposal.mode,'proposal_not_runtime');
 const pack=proposal.packs.find(pack=>pack.priceKRW===5000&&pack.consultations===7);
 // 2026-12-27: mackerel is costed on its real 7-chapter question book, not the 5-chapter menu manifest.
 assert.equal(pack.contributionBeforeFixedKRW,-15800.34);
 assert.equal(pack.breakEvenMonthlyPacksWithoutSignup,null);
 const hundred=pack.monthlyScenarios.find(row=>row.monthlyPaidPacks===100&&row.signupRedemptions===0);
 assert.ok(hundred.operatingProfitScenarioKRW<0);
 assert.ok(hundred.maximumConsultationCostForTargetMarginKRW<result.signup.acquisitionCostCapScenarioKRW);
 const withSignup=pack.monthlyScenarios.find(row=>row.monthlyPaidPacks===100&&row.signupRedemptions===100);
 assert.equal(withSignup.signupAcquisitionCostKRW,Math.round(result.signup.acquisitionCostCapScenarioKRW*100));
 assert.equal(Math.round(hundred.operatingProfitScenarioKRW-withSignup.operatingProfitScenarioKRW),Math.round(withSignup.signupAcquisitionCostKRW));
 assert.ok(pack.noVariableReserveSensitivity.contributionBeforeFixedKRW>pack.contributionBeforeFixedKRW);
 assert.equal(proposal.termAndExpiry,'Not defined or implemented');
});

test('monthly fifty-pack review exposes mackerel margin limits independently of a profitable mix',()=>{
 const result=report(),review=result.fishPackEvaluation;
 assert.equal(review.mode,'proposal_not_runtime');assert.equal(review.monthlyPaidPacks,50);
 assert.equal(review.packs.length,4);
 for(const pack of review.packs){
  assert.ok(pack.discountToDirect>=.2-1e-9);
  assert.equal(pack.regimes.fullRecoveryPerChapterKRW.allocatedMonthlyFixedPerPackKRW,1960);
  // Since 2026-12-28 tuna is costed on its real 24-chapter question book, so no pack survives every chapter fully recovered.
  assert.equal(pack.regimes.fullRecoveryPerChapterKRW.targetMetWithoutSignup,false);
 }
 const mackerel=review.packs.find(pack=>pack.fishId==='mackerel');
 // The eight-call stress ceiling is not measured cost; the repriced direct sale now leaves a viable margin range.
 assert.equal(mackerel.thirtyPercentMarginPossibleBelowDirectPriceEvenAtInfiniteVolume,true);
 assert.ok(review.costs.every(row=>row.firstAttemptSuccessKRW<row.hypotheticalOneBookRetryKRW&&row.hypotheticalOneBookRetryKRW<row.fullRecoveryPerChapterKRW));
 // Tuna shares the question-book cap scenario of the other fish; the runtime ratio is kept only as a reference.
 const tuna=review.costs.find(row=>row.fishId==='tuna');
 assert.match(tuna.basis,/^gemini\/gemini-2\.5-flash question-book cap scenario: 24 chapters, 8 self-review rewrites, 6 followups/);
 assert.equal(tuna.fullRecoveryPerChapterKRW,Math.max(...result.products.filter(row=>row.fishId==='tuna').map(row=>row.totalCapScenarioKRW)));
 assert.ok(tuna.fullRecoveryPerChapterKRW>review.costs.find(row=>row.fishId==='flounder').fullRecoveryPerChapterKRW);
 assert.equal(tuna.runtimeRatioReference.costCeilingRatio,.2*1.25,'the new prose contract carries a proportional scenario ceiling');
 assert.ok(tuna.runtimeRatioReference.costRatioByProduct.every(row=>row.costRatio<=tuna.runtimeRatioReference.costCeilingRatio));
 const allMackerel=review.monthlyFiftyPackMixes.find(mix=>mix.name==='all_mackerel');
 assert.ok(allMackerel.scenarios.find(row=>row.signupRedemptions===100).operatingProfitScenarioKRW<0);
 const introductory=result.dedicatedPackEvaluation.packs.find(pack=>pack.priceKRW===5000&&pack.consultations===7);
 assert.equal(introductory.monthlyScenarios.find(row=>row.monthlyPaidPacks===50&&row.signupRedemptions===0).maximumConsultationCostForTargetMarginKRW,126.49);
});


test('stress assumptions increase explicit costs without relabeling the result as measured profit',()=>{
 const base=report(),stress=report('--krw-per-usd=1600','--pg-rate=0.05','--operations-per-consultation-krw=100');
 assert.equal(stress.assumptions['fixed-monthly-krw'],112000);
 assert.equal(base.policyEvaluation.mode,'dedicated_pack_proposal_not_runtime');
 assert.equal(base.policyEvaluation.approvedSaleTerms,false);
 assert.equal(base.products.length,28);
 assert.ok(base.fishPackEvaluation.costs.every(cost=>cost.evaluatedManifestVariants>300));
 for(const original of base.fishPackEvaluation.costs){
  const stressed=stress.fishPackEvaluation.costs.find(cost=>cost.fishId===original.fishId);
  assert.ok(stressed.fullRecoveryPerChapterKRW>original.fullRecoveryPerChapterKRW);
 }
 const allMackerel=stress.fishPackEvaluation.monthlyFiftyPackMixes.find(mix=>mix.name==='all_mackerel');
 assert.ok(allMackerel.scenarios[0].operatingProfitScenarioKRW<0);
});

// 2026-12-27: the cost cap reads the new-purchase question book, so the chapter counts match the sales contract.
test('every product is capped on its real new-purchase question book with followups and tuna reviews',()=>{
 const rows=Object.fromEntries(report().products.map(p=>[p.id,[p.kind,p.chapters,p.followupCalls,p.reviewCalls]]));
 assert.deepEqual(rows.saju_mackerel,['question-book',7,0,0]);
 assert.deepEqual(rows.tarot_flounder,['question-book',15,4,0]);
 assert.deepEqual(rows.saju_tuna,['question-book',24,12,8]);
 assert.deepEqual(rows.fusion_saju_ziwei,['question-book',35,10,0]);
 assert.deepEqual(rows.fusion_all,['question-book',45,14,0]);
});
