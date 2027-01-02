// Toss sells Yeoni's Saju letter and Yeongnyangi's Saju and fusion consultations.
// Stored orders keep the product and owner recorded at the time of purchase.
export const reviewProductIds = Object.freeze([
  'chat_saju', 'saju_mackerel', 'saju_salmon', 'saju_flounder', 'saju_tuna',
  'fusion_saju_ziwei', 'fusion_sukuyo_vedic', 'fusion_astrology_tarot', 'fusion_all',
]);

export function isReviewSale(productId, serviceId = 'yeongnyangi') {
  return reviewProductIds.includes(productId)
    && serviceId === (productId === 'chat_saju' ? 'yeoni' : 'yeongnyangi');
}
