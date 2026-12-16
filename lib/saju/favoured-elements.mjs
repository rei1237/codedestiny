// 명식이 반기는 오행과 꺼리는 오행 — 승인 엔진(natal-core)의 최종 용신(종격 > 급한 조후 > 억부)을 그대로 읽는다.
// 순수 함수라 워커(오늘의 사주)와 브라우저(인연의 장소)가 같은 판정을 쓴다.
import { analyzeNatalCore } from './natal-core/index.mjs';
import { possibleHourPillars } from './natal-core/relations.mjs';
import { ELEMENTS } from './natal-core/tables.mjs';

/**
 * lean 은 오행마다 +1(반김) ~ -1(꺼림)이다. 태어난 시를 모르면 열두 시주를 모두 대입한 평균이고,
 * 대부분의 시에서 같은 쪽인 오행(평균 절반 이상)만 반긴다·꺼린다고 말한다. 그런 오행이 없으면 가장 자주 반기는 하나만 남긴다.
 *
 * @param {{y:{g:string,j:string}, m:{g:string,j:string}, d:{g:string,j:string}, h?:{g:string,j:string}|null}} chart 한자 간지
 * @returns {{useful:string[], avoid:string[], lean:Record<string, number>, hourKnown:boolean, reason:string}|null}
 *   reason 은 맨 앞 useful 오행이 먼저인 까닭(엔진 문장). 용신을 정하지 못하면 null
 */
export function favouredElements({ y, m, d, h }) {
  if (!y || !m || !d) return null;
  const finals = (h ? [h] : possibleHourPillars(d.g)).map((hour) => analyzeNatalCore({ y, m, d, h: hour }).yongsinMethods.final);
  if (!finals.length || finals.some((final) => !final?.useful?.length)) return null;
  const lean = Object.fromEntries(ELEMENTS.map((el) => [el,
    finals.reduce((sum, final) => sum + (final.useful.includes(el) ? 1 : final.avoid.includes(el) ? -1 : 0), 0) / finals.length]));
  // 같은 세기끼리는 엔진이 낸 순서(먼저 필요한 것부터)를 지킨다.
  const ranked = (key) => [...new Set(finals.flatMap((final) => final[key]))].sort((a, b) => Math.abs(lean[b]) - Math.abs(lean[a]));
  const liked = ranked('useful').filter((el) => lean[el] > 0);
  const sure = liked.filter((el) => lean[el] >= 0.5);
  const useful = sure.length ? sure : liked.slice(0, 1);
  return {
    useful,
    avoid: ranked('avoid').filter((el) => lean[el] <= -0.5),
    lean,
    hourKnown: Boolean(h),
    reason: finals.find((final) => final.useful[0] === useful[0])?.reason || '',
  };
}
