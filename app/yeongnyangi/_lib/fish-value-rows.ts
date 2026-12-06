import {products,packages} from '@/worker/yeongnyangi/payments/catalog';
import {single,tierRows} from '@/worker/yeongnyangi/support-knowledge';
import {consultationBudget} from '@/worker/yeongnyangi/fortune/consultation-budget';
import {EXPANDED_CHAPTERS} from '@/worker/yeongnyangi/fortune/consultation-expansion';

// 🔴 One source for the yeongnyangi fish rows shown with prices: the #yn-prices list (YeongnyangiGuide) and the
//    first-screen value table (FishValueTable). Prices come from the payment catalog (paid-feature-registry),
//    chapters from EXPANDED_CHAPTERS (new Korean question), follow-ups from the question policy and the
//    consultation budget, systems from the catalog products. Never type a number here.
export const fishRows=[
 ...tierRows.map(row=>({...row,chapters:EXPANDED_CHAPTERS[row.tier],systems:single('saju',row.tier).systems.length,href:'/yeongnyangi/fortune/?flow=question&domain=saju&fish='+row.tier})),
 ...(['assorted','omakase'] as const).map(tier=>{const product=products.find(p=>p.fishId===tier)!;return {tier,name:packages[tier].name,price:product.priceKRW,followups:consultationBudget(tier).followups,chapters:EXPANDED_CHAPTERS[tier],systems:product.systems.length,depth:tier==='assorted'?'두 체계의 해석과 생활 분야를 엮은 상세 상담서':'여섯 체계의 해석과 삶의 흐름을 담은 초융합 상담서',href:tier==='omakase'?'/yeongnyangi/fortune/?product=fusion_all':'/yeongnyangi/fortune/?domain=fusion'};}),
];
