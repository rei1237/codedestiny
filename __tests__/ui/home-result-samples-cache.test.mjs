import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SERVICES_DIRECTORY} from '../../lib/catalog/services-directory.mjs';

test('home does not load the result-sample stylesheet after cards are integrated into the signature section', () => {
  for(const file of ['index.html','public/ggulggul/index.html','public/en/index.html']) {
    const html=readFileSync(file,'utf8');
    assert.ok(!html.includes('/styles/result-samples.css'),file);
  }
  // 2026-12-28: 상담 결과 예시로 가는 길은 둘러보기의 전체 목록이 맡는다.
  assert.equal(SERVICES_DIRECTORY.flatMap(group=>group.links).filter(link=>link.href==='/consultation-samples/').length,1);
  assert.match(readFileSync('app/ggulggul/services/page.tsx','utf8'),/directory=\{SERVICES_DIRECTORY\}/);
});
