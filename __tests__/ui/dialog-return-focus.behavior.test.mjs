import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { transformSync } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act, createElement as el } from 'react';
import { createRoot } from 'react-dom/client';

const source = readFileSync(new URL('../../app/_lib/use-dialog-return-focus.ts', import.meta.url), 'utf8');
const output = transformSync(source, { loader: 'ts', format: 'cjs' });
const hookModule = { exports: {} };
new Function('module', 'require', output.code)(hookModule, createRequire(import.meta.url));
const { useDialogReturnFocus } = hookModule.exports;

function setup(t) {
  const dom = new JSDOM('<main></main><button id="other">Other</button>');
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.querySelector('main'));
  t.after(() => {
    act(() => root.unmount());
    dom.window.close();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  let opener;
  function Panel({ open, loading, disabled }) {
    opener = useDialogReturnFocus(open);
    return el(React.Fragment, null,
      el('button', { id: 'first' }, 'Open'),
      el('button', { id: 'second', disabled }, 'Open'),
      open && el('div', { role: 'dialog', 'aria-modal': true },
        el('button', { key: String(loading), autoFocus: true }, loading ? 'Loading' : 'Close')));
  }
  const render = (open, extra) => act(() => root.render(el(Panel, { open, ...extra })));
  render(false);
  const button = document.getElementById('second');
  assert.equal(document.activeElement, document.body);
  opener.current = button;
  render(true, { loading: true });
  return { button, render, opener };
}

test('replacing the loading dialog does not restore focus until the actual close', t => {
  const { button, render, opener } = setup(t);
  render(true);
  assert.equal(document.activeElement.textContent, 'Close');
  render(false);
  assert.equal(document.activeElement, button);
  assert.equal(opener.current, null);
});

test('a diary result navigation clears the pending focus target', t => {
  const { render, opener } = setup(t);
  opener.current = null;
  render(false);
  assert.equal(document.activeElement, document.body);
});

test('a newly focused control keeps focus', t => {
  const { render } = setup(t);
  const other = document.getElementById('other');
  other.focus();
  render(false);
  assert.equal(document.activeElement, other);
});

test('a disabled opener is skipped and not focused later', t => {
  const { render, opener } = setup(t);
  render(false, { disabled: true });
  assert.equal(opener.current, null);
  render(false);
  assert.equal(document.activeElement, document.body);
});

test('a separate visible modal prevents focus from returning behind it', t => {
  const { render } = setup(t);
  const other = document.createElement('dialog');
  other.open = true;
  other.getClientRects = () => [{ width: 200, height: 200 }];
  document.body.appendChild(other);
  render(false);
  assert.equal(document.activeElement, document.body);
});
