export const goals = [9, 27, 108] as const;
export type Goal = typeof goals[number];
export type Strand = { goal: Goal; counts: Record<Goal, number>; vibration: boolean; sound: boolean };
export const beadKey = (scope: string) => 'cd:moonlit:beads:' + scope;
export const visitKey = (scope: string) => 'cd:moonlit:petals:' + scope;

function parse(raw: string | null) {
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export function restoreStrand(raw: string | null): Strand {
  const saved = parse(raw);
  const counts = {9: 0, 27: 0, 108: 0};
  for (const goal of goals) {
    const value = saved?.counts?.[goal];
    if (Number.isInteger(value) && value >= 0 && value <= goal) counts[goal] = value;
  }
  return {
    counts, goal: goals.includes(saved?.goal) ? saved.goal : 9,
    vibration: saved?.vibration === true, sound: saved?.sound !== false,
  };
}

// At most one credit per pointer. Overshooting the spacing cannot skip a bead.
export function dragFraction(deltaY: number, width: number) {
  return Math.min(1, Math.max(0, deltaY / Math.max(24, width * 0.13)));
}

export function turnBead(strand: Strand): Strand {
  const {goal, counts} = strand;
  if (counts[goal] >= goal) return strand;
  return {...strand, counts: {...counts, [goal]: counts[goal] + 1}};
}

export function visitDays(raw: string | null): string[] {
  const days = parse(raw);
  if (!Array.isArray(days)) return [];
  return [...new Set<string>(days.filter(day =>
    typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
    && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day
  ))].slice(0, 7);
}

export function addVisit(storage: Pick<Storage, 'getItem' | 'setItem'> | null, scope: string, day: string) {
  if (!storage || !scope) return false;
  const key = visitKey(scope);
  try {
    const previous = visitDays(storage.getItem(key));
    if (previous.includes(day) || previous.length >= 7) return false;
    storage.setItem(key, JSON.stringify([...previous, day]));
    return true;
  } catch {
    return false;
  }
}
