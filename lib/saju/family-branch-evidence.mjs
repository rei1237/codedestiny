// Preserve the two positions. Two names on the same pair describe one placement.
// Three-branch formations and stem relations have a different scope.
const names = { wonjin: '원진', gwimun: '귀문', chung: '충', hyeong: '형', hae: '해', pa: '파' };

export function familyBranchPairs(result) {
  if (!result?.valid) return [];
  const pairs = new Map();
  for (const hit of [...result.hits, ...result.relations]) {
    if (!Object.hasOwn(names, hit.ruleId) || hit.basisKey !== 'pair' || hit.pair?.length !== 2) continue;
    const [a, b] = hit.pair;
    const key = JSON.stringify(hit.pair);
    if (!pairs.has(key)) {
      const luck = result.perPillar.luck.find(row => row.pillar === a.pillar && row.index === a.luckIndex);
      const scope = luck ? 'luck' : a.pillar === 'year' && b.pillar === 'month' ? 'year-month' : 'other-natal';
      pairs.set(key, { scope, pair: hit.pair, relations: [], ...(luck ? { period: luck.ganji,
        year: luck.year, month: luck.month, age: luck.age } : {}) });
    }
    pairs.get(key).relations.push(names[hit.ruleId]);
  }
  return [...pairs.values()];
}
