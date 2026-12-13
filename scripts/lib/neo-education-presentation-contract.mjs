// The education product uses its own page, not the legacy tile popup.
// Validate the presentation people actually see before registering that surface.
export function verifyNeoEducationPresentation({ page, client, homeHtml, product, settings, registry, canPurchase }) {
  const errors = [];
  if (!registry || !Number.isSafeInteger(settings?.priceKRW) || settings.priceKRW <= 0
      || registry.amountKRW !== settings.priceKRW || registry.saleEnabled !== canPurchase) {
    errors.push('전용 상품과 서버의 가격·판매 판정이 일치하지 않습니다.');
  }
  for (const token of ["@/lib/neo-education/product.mjs", 'NEO_EDUCATION_PRODUCT.subtitle',
    "NEO_EDUCATION_SETTINGS.priceKRW.toLocaleString('ko-KR')", '신규 판매 준비 중',
    '학업운과 학습 성향', '전공과 진로 탐색', '시기별 성장 로드맵', '부모의 교육 가이드',
    '성적·합격·취업을 보장하지 않습니다', 'href="/neo-education/policy/"']) {
    if (!page?.includes(token)) errors.push(`전용 페이지 안내 연결 누락: ${token}`);
  }
  if (!/robots:\s*\{\s*index:\s*false,\s*follow:\s*false/.test(page || '')) {
    errors.push('준비 중 전용 페이지의 noindex가 없습니다.');
  }
  for (const token of ['const saleEnabled = canStartNeoEducationPurchase()', 'disabled={!saleEnabled ||',
    "'신규 판매 준비 중'", 'NEO_EDUCATION_SAMPLE_NOTICE', 'NEO_EDUCATION_SAMPLE_REPORT']) {
    if (!client?.includes(token)) errors.push(`전용 상담의 준비 상태·구매 차단 연결 누락: ${token}`);
  }
  // 홈 대표 상담 줄의 추가 카드는 <div> 항목이다(2026-12-11 홈 재구성). 예전 <article> 도 받는다.
  const card = homeHtml?.match(/<(article|div)\b[^>]*\bdata-neo-education-entry\b[^>]*>[\s\S]*?<\/\1>/)?.[0] || '';
  const homePrice = `${settings?.priceKRW?.toLocaleString('ko-KR')}원`;
  // 판매 중이면 가격만, 아니면 "판매 준비 중"을 함께 보여야 한다.
  const homeReady = canPurchase ? !card.includes('판매 준비 중') : card.includes(`${homePrice} · 판매 준비 중`);
  for (const token of [`href="${product?.path}"`, product?.title, homePrice]) {
    if (!token || !card.includes(token) || !homeReady) errors.push('홈 진입점의 상품 이름·경로·가격·준비 상태가 일치하지 않습니다.');
  }
  return errors;
}
