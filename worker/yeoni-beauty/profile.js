import { computeShinsal } from '../../lib/saju/natal-core/shinsal/index.mjs';
import { auraStarIds } from './aura.js';
import { calculateNatalSaju } from '../../lib/korean-calendar/natal.js';
import { projectApprovedGyeokguk } from '../../lib/saju/gyeokguk-authority.mjs';
import { resolveYeoniBeautyTheme } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';

const PROFILE_PROJECTION = 'birth.year birth.month birth.day birth.hour birth.minute birth.timeUnknown birth.calType location.label location.tz location.lng -_id';

export const YEONI_BEAUTY_PROFILE_FIELDS = { 'birth.year': 1, 'birth.month': 1, 'birth.day': 1, 'birth.hour': 1, 'birth.minute': 1, 'birth.timeUnknown': 1, 'birth.calType': 1, 'location.label': 1, 'location.tz': 1, 'location.lng': 1, _id: 0 };

export async function readYeoniBeautyProfile(ProfileCard, userId, profileId) {
  return ProfileCard.findOne({ userId, profileId }).select(PROFILE_PROJECTION).lean();
}

export function deriveBeautyReading(profile) {
  const { birth, location } = profile ?? {};
  const birthParts = [birth?.year, birth?.month, birth?.day, birth?.hour, birth?.minute];
  // Legacy profiles can have default coordinates even when a city was never selected.
  if (birth?.timeUnknown !== false || !birthParts.every(Number.isInteger)
    || !['solar', 'lunar', 'lunar_leap'].includes(birth.calType)
    || typeof location?.label !== 'string' || !location.label.trim()
    || !location.tz || !Number.isFinite(location.lng)
    || birth.hour < 0 || birth.hour > 23 || birth.minute < 0 || birth.minute > 59) return null;

  const pad = value => String(value).padStart(2, '0');
  try {
    const { pillars, calculationMeta } = calculateNatalSaju({
      birthDate: `${birth.year}-${pad(birth.month)}-${pad(birth.day)}`,
      birthTime: `${pad(birth.hour)}:${pad(birth.minute)}`,
      calendarType: birth.calType,
      birthPlace: { timezone: location.tz, longitude: location.lng },
    });
    const rows = Object.fromEntries(Object.entries(pillars).map(([position, [stem, branch]]) => [
      position, { stem, branch },
    ]));
    const { core, yongshinAnalysis } = projectApprovedGyeokguk(rows);
    const theme = resolveYeoniBeautyTheme({
      status: yongshinAnalysis.status,
      usefulCandidates: yongshinAnalysis.usefulCandidates,
      calculationVersion: `${calculationMeta.engineVersion}:${calculationMeta.policyVersion}:${yongshinAnalysis.calculationVersion}`,
    });
    if (!theme) return null;
    const chart = computeShinsal(rows);
    if (!chart.valid) return null;
    const stars = auraStarIds.flatMap(id => {
      const hit = chart.hits.find(hit => hit.ruleId === id);
      return hit ? [{id, position:hit.pillar}] : [];
    });
    return {theme, aura:{counts:core.counts.byEl,stars}};
  } catch {
    return null;
  }
}

export function deriveYeoniBeautyTheme(profile) { return deriveBeautyReading(profile)?.theme ?? null; }
