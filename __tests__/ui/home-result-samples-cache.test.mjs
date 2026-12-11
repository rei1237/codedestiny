import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('home does not load the result-sample stylesheet after cards are integrated into the signature section', () => {
  for(const file of ['index.html','public/ggulggul/index.html','public/en/index.html']) {
    const html=readFileSync(file,'utf8');
    assert.ok(!html.includes('/styles/result-samples.css'),file);
    // 2026-12-11 6단계: 상담 비교 링크는 카탈로그로 옮긴 고민별 상담 접힘 안에 있다.
    assert.ok(JSDOM.fragment(html).querySelector('#cdAllFortunesRoot .yh-more-consults .cd-picker-links a[href="/consultation-samples/"]'),file);
  }
});
