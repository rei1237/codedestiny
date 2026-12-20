import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const shell = readFileSync(new URL('../../index.html', import.meta.url),'utf8');
const inline = marker => shell.split('<script data-cd-marker="' + marker + '">')[1].split('</script>')[0];

test('타로와 꿈해몽 딥링크는 터치 전에 해당 서비스 스타일만 요청한다', () => {
  for (const [action, name] of Object.entries({
    openDreamModal:'fortune-ui',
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

for (const action of ['openSajuGuardianPage','openOlympusOracleModal']) {
test(action + ' 바로가기는 원래 상품 안내만 한 번 연다', () => {
  const tile = {};
  let listener;
  let calls = 0;
  const document = {
    querySelector:selector=>{
      assert.equal(selector,'button[data-action="'+action+'"]');
      return tile;
    },
    addEventListener:(name, cb)=>{listener=cb;},
  };
  const window = { _cdOpenTilePreview(node) { assert.equal(node,tile); calls++; return true; } };
  runInNewContext(inline('guardian-entry-preview'), {window, document, URLSearchParams, location:{search:'?action='+action}});
  listener();
  listener();
  assert.equal(calls,1);
  assert.equal(window.__cdRouteActionHandled,action);
});
}

test('다른 action은 상품 안내로 가로채지 않는다', () => {
  runInNewContext(inline('guardian-entry-preview'), {URLSearchParams,location:{search:'?action=other'}});
});

test('무료 열람은 완료 알림 없이 닫고 실제 구매와 다른 요청의 상태를 보존한다', () => {
  const source = shell.match(/function _cdEndPaidFeatureInFlight\([\s\S]+?\n  }/)[0];
  const updates = [];
  const token = { key:'dream', requestId:1 };
  const gate = { requestId:1, open:true, status:'checking' };
  const ctx = {
    _cdPaidFeatureInFlight:{ dream:token }, _cdPaidFeatureGateState:gate,
    _cdPaidGateOverlayOwnsStatus:()=>true,
    _cdSetCoinGateOverlay:visible=>assert.equal(visible,false),
    _cdUpdatePaidFeatureGate:value=>updates.push(value),
  };
  runInNewContext(source,ctx);
  const finish = detail=>ctx._cdEndPaidFeatureInFlight(token,'paymentSuccess','',0,detail);
  const free = { accessSource:'free', paymentIntentType:'none' };
  finish(free);
  assert.equal(gate.open,false);
  assert.equal(ctx._cdPaidFeatureInFlight.dream,undefined);
  Object.assign(gate,{ requestId:2, open:true });
  finish(free);
  assert.equal(gate.open,true);
  assert.equal(updates.length,0);
  finish({ accessSource:'payment', paymentIntentType:'single' });
  assert.equal(updates[0].status,'paymentSuccess');
});
