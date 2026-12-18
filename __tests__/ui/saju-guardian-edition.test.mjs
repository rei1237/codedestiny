// 사주 수호령 4판(3-1b): 브라우저가 보낸 글에서 일주·월지를 읽어 60일주 공통 문장을 그 사람의 대표 성향으로 바꾼다.
// 2·3판은 그대로이고, 명식을 못 읽으면 2판 규칙만 입힌다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyReadingCopy, readingCopy } from '../../worker/lib/reading-edition-copy.js';
import { formalSentence, readGuardianChart } from '../../worker/lib/reading-edition-rules-guardian.js';
import { buildTemperamentParts } from '../../lib/saju/temperament-headline.mjs';

const KEY = 'saju-guardian-unlock';
// SajuGuardianClient.tsx·guardianIdentity.ts·ganjiGuardianSprite.ts 가 만드는 글과 같은 틀(1판 그대로).
const texts = (ganji, month, animal = '호랑이') => [
  `당신의 중심축은 ${ganji}일주입니다. 겉으로 드러나는 천간은 ${ganji[0]}의 양목 기운이고, 안쪽의 지지는 ${ganji[1]}의 뿌리로 작동합니다. 이 조합에서 숲의 수호자이 중심을 지키는 첫 번째 인장이 열립니다.`,
  `나무의 수호력은 자라는 방향을 지키는 데서 나옵니다. ${animal} 가디언은 상황을 빠르게 읽고 핵심 에너지를 지키는 힘이 강합니다.`,
  `기운의 축은 성장입니다. 목(木) 성향이 강하게 활성화될수록 당신의 선택은 더 선명해집니다.`,
  `${month}월지와 화 기운이 수호 인장이 현실에서 작동하는 환경을 만듭니다. 월지는 가디언 인장이 현실에서 힘을 얻는 배경입니다.`,
  `${ganji}일주는 과열된 감정에서 결정을 서두르면 흐름이 흔들릴 수 있으니, 호흡을 한 번 고른 뒤 움직이는 것이 좋습니다. 뿌리가 마르면 고집이 됩니다.`,
  `저는 솔이에요. ${animal}의 모습으로 당신 곁에 온 나무 수호령이죠. 곧은 마음을 품고, 바람처럼 당신을 지켜봐요.`,
  `${ganji}일주의 기운이 무르익던 그때, 새벽 숲에 저는 당신에게 왔어요. 가지마다 이름을 새겼어요. 당신이 흔들리는 밤에도 조용히 곁을 지킬게요.`,
];

test('2·3판은 고정 전 규칙 그대로, 4판만 성향 규칙이다', () => {
  assert.equal(readingCopy(KEY, 2), readingCopy(KEY, 3));
  assert.equal(readingCopy(KEY, 1), null);
  assert.notEqual(readingCopy(KEY, 4), readingCopy(KEY, 3));
  const old = applyReadingCopy(KEY, texts('갑인', '인'), readingCopy(KEY, 3));
  assert.match(old.join('\n'), /상황을 빠르게 읽고 핵심 에너지를/);
  assert.match(old.join('\n'), /새벽 숲에 저는 당신에게 왔어요/);
});

test('4판은 일주·월지의 대표 성향으로 공통 문장을 바꾼다', () => {
  const parts = buildTemperamentParts({ dayStem: '갑', monthBranch: '인' });
  const out = applyReadingCopy(KEY, texts('갑인', '인'), readingCopy(KEY, 4));
  const all = out.join('\n');
  assert.doesNotMatch(all, /상황을 빠르게 읽고|성향이 강하게 활성화될수록|과열된 감정에서 결정을 서두르면|새벽 숲에/);
  assert.ok(out[1].includes(formalSentence(parts.strength)), out[1]);
  assert.ok(out[2].includes(formalSentence(parts.help)), out[2]);
  assert.ok(out[4].startsWith(`갑인일주는 ${formalSentence(parts.weakness)}`), out[4]);
  assert.match(out[5], /수호령이죠\. 제가 곁에서 본 당신은 이런 사람이에요\./);
  assert.ok(out[5].includes(parts.open), out[5]);
  assert.match(out[6], /^갑인일주의 기운이 초봄 인\(寅\)월에 무르익던 그때, 저는 당신에게 왔어요\./);
  // 같은 일주라도 월지가 다르면 다른 사람으로 읽는다.
  const other = applyReadingCopy(KEY, texts('갑인', '오'), readingCopy(KEY, 4));
  assert.notEqual(other[5], out[5]);
});

test('120개 일간·월지 조합 모두 합니다체로 바뀌고, 명식을 못 읽으면 2판 규칙만 쓴다', () => {
  for (const stem of '갑을병정무기경신임계') for (const branch of '자축인묘진사오미신유술해') {
    const parts = buildTemperamentParts({ dayStem: stem, monthBranch: branch });
    for (const key of ['strength', 'weakness', 'help']) assert.ok(formalSentence(parts[key]), `${stem}${branch} ${key}: ${parts[key]}`);
  }
  assert.equal(readGuardianChart(['아무 글']), null);
  const lost = texts('갑인', '인').filter((text) => !/중심축|월지와|무르익던/.test(text));
  assert.deepEqual(applyReadingCopy(KEY, lost, readingCopy(KEY, 4)), applyReadingCopy(KEY, lost, readingCopy(KEY, 3)));
});
