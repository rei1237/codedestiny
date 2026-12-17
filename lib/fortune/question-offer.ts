import type {QuestionGuide} from './question-journey';
import {getProduct} from '@/worker/yeongnyangi/payments/catalog';
import {consultationKinds, consultationManifest, supportsKind} from '@/worker/yeongnyangi/fortune/consultation-kinds';

// 목차 검증은 해석 엔진까지 참조한다. 홈과 오늘 운세의 질문 추천 코드와 분리해 둔다.
export function questionOffer(q:QuestionGuide){
 const product=getProduct(q.productId);
 const kind=consultationKinds[product.domain].find(k=>k.id===q.kind);
 if(!kind||!supportsKind(product,kind))throw new Error(`Unsupported question product: ${q.id}`);
 return {product,kind,chapters:consultationManifest(product,kind,q.topic)};
}
