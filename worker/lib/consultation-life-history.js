import { selectLifeCalibration, lifeCalibrationPinned } from './engine-rollout.js';
import { buildPersonalHistoryBlock, lifeHistoryGuardFacts } from '../../lib/life-calibration/personal-history-block.mjs';

export async function pinConsultationHistory(env, consumer, owner, profileId, load) {
  const version = selectLifeCalibration(env, consumer);
  if (!version || !owner || !profileId || !load) return undefined;
  try {
    const out = await load(env, { uid: String(owner), profileId });
    if (out?.status !== 'ok' || !out.sourceHash) return undefined;
    return { lifeCalibration: version, lifeHistoryRevision: out.sourceHash };
  } catch { return undefined; }
}

export async function readConsultationHistory(env, consumer, pin, owner, profileId, load) {
  if (!pin?.lifeHistoryRevision || !lifeCalibrationPinned(pin, env, consumer) || !load) return null;
  try {
    const out = await load(env, { uid: String(owner), profileId, cacheOnly: true });
    if (out?.status !== 'ok' || out.sourceHash !== pin.lifeHistoryRevision) return null;
    if (!Object.values(out.calibration?.engines || {}).some(engine => engine.overall?.status === 'applied')) return null;
    const block = buildPersonalHistoryBlock(out.calibration);
    return block ? { block, facts: lifeHistoryGuardFacts(out.calibration) } : null;
  } catch { return null; }
}
