// 연애 비책 Trait-First 판 핀(2026-12-17 2-5b). 이어 쓰는 세션이 저장된 판을 1판 값으로 덮어쓰던 결함.
import assert from 'node:assert/strict';
import test from 'node:test';
import { loveSecretTraitPin } from '../../worker/routes/love-secret-ai.js';

const ON = { TRAIT_FIRST_SAJU: 'true' };
const session = (delivery) => ({ llmMeta: delivery === undefined ? {} : { delivery } });

test('새 세션은 지금 스위치로 정한다(예전과 같다)', () => {
  assert.deepEqual(loveSecretTraitPin(null, ON), { traitFirst: 'v1' });
  assert.deepEqual(loveSecretTraitPin(null, {}), {});
});

test('이어 쓰는 세션은 시작 때 저장한 판을 그대로 쓴다', () => {
  assert.deepEqual(loveSecretTraitPin(session({ traitFirst: 'v2' }), ON), { traitFirst: 'v2' });
  assert.deepEqual(loveSecretTraitPin(session({ traitFirst: 'v2' }), {}), { traitFirst: 'v2' });
  assert.deepEqual(loveSecretTraitPin(session({ traitFirst: 'v1' }), {}), { traitFirst: 'v1' });
});

test('판이 없이 시작한 세션은 스위치를 켜도 끝까지 꺼진 채다', () => {
  assert.deepEqual(loveSecretTraitPin(session({}), ON), {});
  assert.deepEqual(loveSecretTraitPin(session(undefined), ON), {});
});
