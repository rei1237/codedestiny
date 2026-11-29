import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('cancellation does not spend the warning budget, but real errors still show the alert', () => {
  const dom = new JSDOM('<body/>', {runScripts:'outside-only'});
  const w = dom.window;
  try {
    w.eval(readFileSync(new URL('../../js/inline/global-error-guard.js', import.meta.url),'utf8'));
    w.dispatchEvent(new w.ErrorEvent('error', {error:new w.DOMException('Navigation cancelled','AbortError')}));
    assert.equal(w.document.querySelector('[role=alert]'), null);
    w.dispatchEvent(new w.ErrorEvent('error', {error:new w.TypeError('Unable to render result')}));
    const alert = w.document.querySelector('[role=alert]');
    assert.ok(alert);
    assert.equal(alert.hidden, false);
    assert.notEqual(w.getComputedStyle(alert).display, 'none');
  } finally { w.close(); }
});