import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {SERVICES_DIRECTORY} from '../../lib/catalog/services-directory.mjs';

test('Yeongnyangi keeps one entry in the Explore list and its question artwork', () => {
 const html = readFileSync('index.html', 'utf8');
 // 2026-12-28: 홈의 영냥이 질문 카드는 '모든 운세' 창과 함께 빠졌다. 둘러보기 전체 목록과 하단 '질문하기'가 이어 준다.
 assert.doesNotMatch(html, /data-cd-signature-id="yeongnyangi-question"/);
 assert.equal(SERVICES_DIRECTORY.flatMap(group => group.links).filter(link => link.href === '/yeongnyangi/').length, 1);
 assert.match(html, /data-nav-key="ask"[^>]*href="\/yeongnyangi\/fortune\/\?flow=question"/);
 assert.ok(existsSync('public/images/service-introductions/yeongnyangi-question-v2-640.webp'));
 assert.doesNotMatch(html, /data-marker="cd-soulcat-home-primary-v20261008"/);
});
test('Yeongnyangi translations remain available to their other surfaces', () => {
 const authored = JSON.parse(readFileSync('i18n/authored/homeYeongnyangiEntry-01.json','utf8'));
 const files = {ko:'ko',en:'en',ja:'ja','zh-CN':'zh-cn','zh-TW':'zh-tw',vi:'vi',hi:'hi',es:'es',fr:'fr',de:'de',nl:'nl',ms:'ms'};
 for (const [key, translations] of Object.entries(authored)) {
  assert.equal(Object.keys(translations).length, 12, key);
  for (const [locale, file] of Object.entries(files)) {
   const dictionary = JSON.parse(readFileSync(`public/i18n/${file}.json`,'utf8'));
   assert.equal(key.split('.').reduce((value, part) => value?.[part], dictionary), translations[locale], `${locale} ${key}`);
  }
 }
});
test('Yeongnyangi stylesheet carries a content cache key', () => {
 for (const file of ['index.html','public/ggulggul/index.html']) assert.match(readFileSync(file,'utf8'), /href="\/styles\/saju-reading\.css\?v=build-[0-9a-f]{12}"/, file);
});
