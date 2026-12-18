// 정적 셸(극T·테토/에겐·네컷 카드)이 지연 로드하는 대표 성향 번들의 진입점(3-1c).
// scripts/build-saju-natal-core.mjs 가 전역 SajuTemperament 로 묶어 js/core/saju/temperament.generated.js 를 만든다.
// 셸은 js/core/saju/extremeTResult.js 의 cdSajuTemperamentParts 로만 이 번들을 부른다.
import { decideReadingEdition, STATIC_JUDGEMENT_EDITION } from '../consultation/reading-edition.mjs';

export { buildTemperamentParts } from './temperament-headline.mjs';

/**
 * 저장본 없이 다시 그리는 무료 카드는 산 기록이 없으므로 시각으로 판을 고른다(3-1b 오늘의 사주와 같은 규칙).
 * @param {number|Date} [now]
 * @returns {boolean} 4판(성향 먼저) 문구를 그릴 시각인가
 */
export function temperamentEditionLive(now = Date.now()) {
  return decideReadingEdition([now]) >= STATIC_JUDGEMENT_EDITION;
}
