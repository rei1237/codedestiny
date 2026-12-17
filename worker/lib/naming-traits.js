// 새 작명첩이 시작할 때 한 번 저장하는 성향 묶음(2026-12-17 2-3b). 읽는 쪽은 naming-trait-lines.js 다.
import { SAJU_COUNSEL_WORDING, approvedSajuLabels, consumerPillars, sajuAuthorityOn } from './saju-authority-consumer.js';
import { TRAIT_PACK_VOICE, buildTraitPack, traitPackOn } from './consultation-trait-pack.js';
import { systemTraitProfile } from './consultation-trait-source.js';
import { TRAIT_FIRST_META_V2 } from './trait-profile/index.js';

// 1장은 대표 성향, 2장은 마음의 결, 5장은 사람들 사이에서의 결, 6장은 고르는 결. 나머지 장은 이름의 실무라 성향을 되풀이하지 않는다.
const CHAPTERS = [{ id: '1' }, { id: '2', topic: 'mind' }, { id: '5', topic: 'people' }, { id: '6', topic: 'decision' }];
const ADULT_AGE = 19;
const POSITIONS = ['year', 'month', 'day', 'hour'];

/** 저장된 명식(한자·한글 어느 쪽이든)을 한자 기둥으로. 시각을 모르면 시주는 비운다. */
function pillarsOf(saju, timeUnknown) {
  const rows = POSITIONS.flatMap((position) => {
    const text = String(saju?.[`${position}Pillar`] || '');
    return (position === 'hour' && timeUnknown) || [...text].length !== 2 ? [] : [{ position, stem: [...text][0], branch: [...text][1] }];
  });
  return Object.fromEntries(Object.entries(consumerPillars(rows)).map(([position, row]) => [position, row?.ganji || null]));
}

/**
 * 켜지지 않았거나 명식을 읽지 못하면 null — 예전 방식으로 시작한다. 작명은 성향이 없어도 나간다.
 * @returns {null|{traitFirst:string, answerVoice:string, owner:'child'|'grown', traitPack:object, approvedSaju:object|null}}
 */
export function startNamingReading(env, input, saju, { locale = 'ko', nowMs = Date.now() } = {}) {
  if (!traitPackOn(env, 'naming-prompt', locale)) return null;
  try {
    const timeUnknown = input.birthTimeUnknown === true, pillars = pillarsOf(saju, timeUnknown);
    const years = new Date(nowMs).getUTCFullYear() - Number(String(input.birthDate).slice(0, 4));
    const child = !(years >= ADULT_AGE);
    const traitPack = buildTraitPack({ profiles: [systemTraitProfile('saju', { pillars, timeUnknown })], chapters: CHAPTERS, speech: 'hamnida', subject: child ? 'partner' : 'self' });
    if (!traitPack) return null;
    // 상대를 여는 말을 아이를 여는 말로 바꾼다. 어른이 된 모습이라 자라며 드러난다고 잇는다.
    for (const [id, row] of child ? Object.entries(traitPack.rows) : []) {
      if (row.say) row.say = `${id === traitPack.opening ? '이 아이는 이런 결을 타고났습니다.' : '이 아이에게는 이런 결도 있습니다.'} 자라면서 이런 모습으로 드러납니다. ${row.say.replace(/^[^.]*\.\s*/u, '')}`;
    }
    const labels = sajuAuthorityOn(env) ? approvedSajuLabels(pillars, { wording: SAJU_COUNSEL_WORDING }) : null;
    return { traitFirst: TRAIT_FIRST_META_V2, answerVoice: TRAIT_PACK_VOICE, owner: child ? 'child' : 'grown', traitPack,
      approvedSaju: labels && { gyeokguk: labels.gyeokguk, strength: labels.strength, yongshinLabel: labels.yongshinLabel, promptRules: labels.promptRules } };
  } catch {
    return null;
  }
}
