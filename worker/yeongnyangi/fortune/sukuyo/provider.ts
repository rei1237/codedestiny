import { FortuneError } from '../shared/contracts';
import { selectNatalMansionRule } from '../../../lib/natal-mansion.js';
import { applyMansionRule } from '../../../lib/sukuyo-coordinate.js';

/** 새 상담의 숙 산출법(engine-rollout.js NATAL_MANSION_LUNAR_TABLE_V1). 시작한 상담은 저장된 context 를 읽으므로 이 값에 흔들리지 않는다. */
const ruleFor = (env: Record<string, unknown>) => selectNatalMansionRule(env, 'yeongnyangi');
/** 월숙표로 정한 숙인가. 화면 근거와 프롬프트 문구가 저장된 값만 보고 고른다. */
export const byLunarTable = (mansion: unknown) => Boolean((mansion as { rule?: string } | undefined)?.rule);

export async function sukuyoForReading(env: Record<string, unknown>, moment: {
  year:number; month:number; day:number; hour:number; minute:number; timezoneOffsetHours:number;
  calendarType:'solar'; latitude?:number; longitude?:number;
}, verified: boolean) {
  if (verified && env.SUKUYO_IMD_NEW_ORDERS_V1 === 'true') {
    const { verifiedSukuyoForCivilTime } = await import('../../../lib/sukuyo-verified-provider.js');
    const result = verifiedSukuyoForCivilTime(moment);
    if (!result) throw new FortuneError('PRECISION_UNAVAILABLE',503);
    return applyMansionRule(result, ruleFor(env));
  }
  const { calculateSukuyoForMoment } = await import('../../../lib/sukuyo-astronomy.js');
  return calculateSukuyoForMoment(env,moment,{strictSwiss:true,mansionRule:ruleFor(env)});
}
