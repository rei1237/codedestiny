import { selectLifeCalibration, lifeCalibrationPinned } from './engine-rollout.js';
import { buildPersonalHistoryBlock, lifeHistoryGuardFacts } from '../../lib/life-calibration/personal-history-block.mjs';

/** 영냥이 상담 엔진을 함께 쓰는 상품의 소비처 id. 화자(연이·네오)가 있으면 한 질문 상담이다. */
export const lifeHistoryConsumer = persona => persona ? 'fortune-chat' : 'yeongnyangi';

export async function pinConsultationHistory(env, consumer, owner, profileId, load) {
  const version = selectLifeCalibration(env, consumer);
  if (!version || !owner || !profileId || !load) return undefined;
  try {
    const out = await load(env, { uid: String(owner), profileId });
    if (out?.status !== 'ok' || !out.sourceHash) return undefined;
    return { lifeCalibration: version, lifeHistoryRevision: out.sourceHash };
  } catch { return undefined; }
}

// Canonical question categories come from question-intent; aliases here are only event schema values.
const experienceDomain = Object.freeze({
  love:'relationship', reunion:'relationship', marriage:'relationship', compatibility:'relationship',
  relationships:'social', job_change:'career', move:'relocation', wealth:'money',
});

/** @param {string|null} [category] */
export async function readConsultationHistory(env, consumer, pin, owner, profileId, load, category = null, contextOnly = false) {
  if (!pin?.lifeHistoryRevision || !lifeCalibrationPinned(pin, env, consumer) || !load) return null;
  try {
    const out = await load(env, { uid: String(owner), profileId, cacheOnly: true });
    if (out?.status !== 'ok' || out.sourceHash !== pin.lifeHistoryRevision) return null;
    if (!Object.values(out.calibration?.engines || {}).some(engine => engine.overall?.status === 'applied')) return null;
    const domain = category ? experienceDomain[category] || category : null;
    const block = buildPersonalHistoryBlock(out.calibration, {domain,contextOnly});
    return block ? { block, facts: lifeHistoryGuardFacts(out.calibration, domain) } : null;
  } catch { return null; }
}
