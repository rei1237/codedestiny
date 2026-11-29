const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {JSDOM} = require('jsdom');

test('꽃 진입은 JavaScript 없이도 로그인 URL을 가진 링크다', () => {
  const source = fs.readFileSync('index.html','utf8');
  const tag = source.match(/<a\s+id="cdAdminFlowerBtn"[\s\S]*?<\/a>/)?.[0];
  assert.ok(tag);
  assert.match(tag, /href="\/admin\/login\/"/);
  assert.doesNotMatch(tag, /data-action/);
});

test('폴백도 기본 링크를 만들고 중복 추가하지 않는다', () => {
  const dom = new JSDOM('<footer></footer>', {runScripts:'outside-only'});
  const source = fs.readFileSync('public/js/admin-flower.js','utf8');
  vm.runInContext(source,dom.getInternalVMContext());
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  vm.runInContext(source,dom.getInternalVMContext());
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  const links=dom.window.document.querySelectorAll('#cdAdminFlowerBtn');
  assert.equal(links.length,1);
  assert.equal(links[0].tagName,'A');
  assert.equal(links[0].getAttribute('href'),'/admin/login/');
  dom.window.close();
});

test('오류 안내는 중복되지 않고 사용자가 닫을 수 있다', () => {
  const dom = new JSDOM('<body></body>', {runScripts:'outside-only'});
  vm.runInContext(fs.readFileSync('js/inline/global-error-guard.js','utf8'),dom.getInternalVMContext());
  const error = () => dom.window.dispatchEvent(new dom.window.ErrorEvent('error',{error:new Error('fixture')}));
  error();error();
  const note=dom.window.document.querySelector('#cdGlobalErrorToast');
  assert.equal(note.getAttribute('role'),'alert');
  assert.equal(dom.window.document.querySelectorAll('#cdGlobalErrorToast').length,1);
  assert.match(note.textContent,/새로고침/);
  note.querySelectorAll('button')[1].click();
  assert.equal(note.hidden,true);
  dom.window.close();
});
