import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
const require = createRequire(import.meta.url);
const React = require('react');
const { createRoot } = require('react-dom/client');
const products = [
  ['app/neo-education/NeoEducationClient.tsx', 'ne', 'neo-education'],
  ['app/yeoni-beauty/BeautyOrderPanel.tsx', 'yb', 'yeoni-beauty'],
];
for (const [entry, prefix, product] of products) {
  test(product + ' opens exactly the saved order on return without a second checkout', async () => {
    const modules = {
      auth: 'export const authFetch = (...args) => globalThis.orderReturnFetch(...args);',
      store: 'export const getAuthState = () => ({user:{id:"owner"}, authReady:true, isAuthenticated:true}); export const useAuthStore=getAuthState; export const refreshAuth=async()=>{};',
      styles: 'export default {};',
      report: 'import React from "react"; export default props => React.createElement("p", null, (props.report || props.result)?.marker);',
      checkout: 'export const purchaseNeoEducation=()=>{throw Error("unexpected purchase")}; export const resumeNeoEducationCheckout=purchaseNeoEducation;',
    };
    const bundle = await build({ entryPoints:[entry], bundle:true, write:false, jsx:'automatic', format:'cjs', platform:'node', external:['react','react/jsx-runtime'],
      plugins:[{ name:'return-fixtures', setup(b) {
        for (const [filter, path] of [[/auth-client$/, 'auth'], [/auth-store$/, 'store'], [/\.module\.css$/, 'styles'], [/NeoReportBook$|BeautyResultPreview$/, 'report'], [/^\.\/checkout$/, 'checkout']]) {
          b.onResolve({filter}, () => ({path,namespace:'fixture'}));
        }
        b.onLoad({filter:/.*/,namespace:'fixture'}, ({path}) => ({contents:modules[path]}));
      }}],
    });
    const mod = {exports:{}};
    new Function('require','module','exports',bundle.outputFiles[0].text)(require, mod, mod.exports);
    const id = prefix + '-' + 'a'.repeat(32);
    const dom = new JSDOM('<div id="root"></div>', {url:'http://localhost/'+product+'/?orderId='+id, pretendToBeVisual:true});
    const scrolled = [];
    dom.window.HTMLElement.prototype.scrollIntoView = function() { scrolled.push(this); };
    const calls = [];
    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    globalThis.orderReturnFetch = async (path, options) => {
      calls.push([path, JSON.parse(options.body).orderId]);
      const data = {ok:true, state:'completed', orderId:id};
      if (path.endsWith('/read')) data.result = {marker:'saved-order-body'};
      return {json:async()=>data};
    };
    const root=createRoot(document.querySelector('#root'));
    try {
      await React.act(async()=>root.render(React.createElement(mod.exports.default)));
      await new Promise(resolve => dom.window.requestAnimationFrame(resolve));
      const panel = document.querySelector(prefix === 'ne' ? '#my-report' : 'section[aria-labelledby="beauty-owned"]');
      assert.ok(panel);
      assert.equal(document.activeElement, panel);
      assert.ok(scrolled.includes(panel));
      assert.deepEqual(calls,[['/api/'+product+'/status',id],['/api/'+product+'/read',id]]);
      assert.ok(document.body.textContent.includes('saved-order-body'));
      if (prefix === 'ne') {
        await React.act(async()=>root.render(null));
        const paymentId = 'cd' + 'b'.repeat(38);
        dom.window.history.replaceState(null, '', '?orderId=' + id + '&paymentId=' + paymentId);
        const returned = [];
        globalThis.orderReturnFetch = async path => {
          returned.push(path);
          const data = returned.length === 1
            ? {ok:true, state:'awaiting_payment', orderId:id, checkoutOrderId:paymentId}
            : {ok:true, state:'completed', orderId:id, result:{marker:'returned-report'}};
          return {json:async()=>data};
        };
        await React.act(async()=>root.render(React.createElement(mod.exports.default)));
        assert.deepEqual(returned, ['/api/neo-education/status', '/api/payments/orders/'+paymentId+'/confirm', '/api/neo-education/status', '/api/neo-education/read']);
        assert.ok(document.body.textContent.includes('returned-report'));
      }
    } finally {
      await React.act(async()=>root.unmount());
      dom.window.close();
      for (const name of ['window','document','IS_REACT_ACT_ENVIRONMENT','orderReturnFetch']) delete globalThis[name];
    }
  });
}
