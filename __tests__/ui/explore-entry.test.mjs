import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const shell = readFileSync(new URL('../../index.html', import.meta.url),'utf8');
const inline = marker => shell.split('<script data-cd-marker="' + marker + '">')[1].split('</script>')[0];

test('타로 딥링크는 터치 전에 해당 서비스 스타일만 요청한다', () => {
  for (const [action, name] of Object.entries({
    openTarotLoveModal:'tarot-love-mystic',
    openTarotReunionModal:'tarot-reunion-lighthouse',
    openTarotYearFortuneModal:'tarot-year-fortune',
  })) {
    const url = '/styles/' + name + '.css';
    assert.ok(shell.includes('data-cd-noncritical-style-src="' + url));
    const link = { getAttribute:()=>url, removeAttribute() {} };
    const document = { querySelector(selector) {
      assert.ok(selector.includes(url));
      return link;
    }};
    runInNewContext(inline('tarot-entry-styles'), { document, URLSearchParams, location:{ search:'?action='+action } });
    assert.equal(link.media,'all');
    assert.equal(link.href,url);
    assert.equal(link.rel,'stylesheet');
  }
});

test('가디언 바로가기는 원래 상품 안내만 한 번 연다', () => {
  const tile = {};
  let listener;
  let calls = 0;
  const document = {querySelector:()=>tile, addEventListener:(name, cb)=>{listener=cb;}};
  const window = { _cdOpenTilePreview(node) { assert.equal(node,tile); calls++; return true; } };
  runInNewContext(inline('guardian-entry-preview'), {window, document, URLSearchParams, location:{search:'?action=openSajuGuardianPage'}});
  listener();
  listener();
  assert.equal(calls,1);
  assert.equal(window.__cdRouteActionHandled,'openSajuGuardianPage');
});
