// 작명첩이 읽는 성향 묶음(2026-12-17 2-3b, docs/context/trait-first.md "상담 묶음"). 만드는 쪽은 naming-traits.js 다.
// 아이의 이름이면 읽는 사람(부모)과 성향의 주인(아이)이 다르다. 그래서 상대를 말하는 묶음을 쓰고, 부르는 말만 아이와 부모로 바꾼다.
// 🔴 묶음이 없는 기록은 빈 배열과 원문만 받는다. 예전 지시문은 글자 하나 바뀌지 않는다.
import { missingTraitText, traitPackLines, traitPackOf } from './consultation-trait-lines.js';

export const namingReadingOf = (reading) => (traitPackOf(reading?.traitPack) ? reading : null);

// 성향 원고('  · '로 시작하는 줄)의 글은 건드리지 않는다. 원고 속 "상대"는 그 사람의 상대다.
const aboutChild = (line) => (/^\s+·/u.test(line)
  ? line.replace('상대에게 도움이 되는 것(상담자가 곁에서', '이 아이에게 도움이 되는 것(부모가 곁에서')
  : line.replace('상대를 다룬 장에서', '첫 장에서').replaceAll('상대', '이 아이').replaceAll('상담자', '부모'));
const CHILD = '- 성향의 주인은 이름을 받을 아이이고, 읽는 사람은 부모다. "이 아이는 …한 결을 타고났습니다"처럼 분명히 말한다. 어른의 일·연애·돈 장면은 아이가 자라며 보일 모습으로 옮긴다. 아이가 이미 그렇게 행동했다고 지어내지 않고, 부모의 성격도 말하지 않는다.';
const GROWN = '- 성향의 주인은 새 이름을 받을 어른이다. 아이나 아기라고 부르지 않고, 지금의 모습으로 현재형으로 말한다.';

/** 장 하나(또는 서술 단계 'narration')의 지시문 줄. */
export function namingTraitLines(reading, id) {
  const saved = namingReadingOf(reading);
  if (!saved) return [];
  if (id === 'narration') return ['[타고난 성향]', `- 대표 성향: ${saved.traitPack.lead}`];
  const child = saved.owner === 'child', lead = String(id) === saved.traitPack.opening;
  const lines = traitPackLines(saved.traitPack, String(id), { then: '이어서 그 결에 이름이 무엇을 보태는지 말한다.' });
  return [...(child ? lines.map(aboutChild) : lines), ...(!child ? [GROWN] : saved.traitPack.rows[String(id)] ? [CHILD] : []),
    ...(lead ? ['- 이름의 뜻과 소리가 이 결의 어떤 장점을 살리고 어떤 약점을 덜어 주는지 한 번 잇는다. 이름이 성격이나 앞날을 바꾼다고 약속하지 않는다.'] : [])];
}

/** 다 쓴 장에 성향이 빠졌으면 저장된 원고 문장을 앞에 더한다. 빠진 것이 없거나 실패하면 본문 그대로다. */
export function withNamingTraits(reading, id, body, spoken = '') {
  const saved = namingReadingOf(reading);
  const missing = saved ? missingTraitText(saved.traitPack, String(id), body, spoken) : '';
  return missing ? `${missing}\n\n${body}` : body;
}
