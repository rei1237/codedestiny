import test from 'node:test';
import assert from 'node:assert/strict';
import {chartFixture} from './chart-fixture.mjs';
const {dom,React,createRoot,Component}=await chartFixture('ZiweiChart.tsx','/ziwei/chart');

test('known birth time still draws the twelve palaces',async()=>{
  const root=createRoot(document.getElementById('chart'));
  const set=(field,value)=>{
    const select=field.tagName==='SELECT';
    const proto=select?window.HTMLSelectElement.prototype:window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto,'value').set.call(field,value);
    field.dispatchEvent(new window.Event(select?'change':'input',{bubbles:true}));
  };
  try{
    await React.act(()=>root.render(React.createElement(Component)));
    const selects=document.querySelectorAll('select');
    await React.act(()=>{
      set(document.querySelector('input[type=date]'),'1990-05-15');
      set(document.querySelector('input[type=time]'),'09:30');
      set(selects[1],'F');set(selects[2],selects[2].options[1].value);
    });
    await React.act(()=>document.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})));
    assert.equal(document.querySelectorAll('.ziwei-palace').length,12);
    assert.equal(document.querySelector('[data-ziwei-chart-time-unknown]'),null);
  }finally{await React.act(()=>root.unmount());}
});

test('unknown birth time shows the guidance instead of a noon chart and a changed session discards the input',async()=>{
  const root=createRoot(document.getElementById('chart'));
  const set=(field,value)=>{
    const select=field.tagName==='SELECT';
    const proto=select?window.HTMLSelectElement.prototype:window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto,'value').set.call(field,value);
    field.dispatchEvent(new window.Event(select?'change':'input',{bubbles:true}));
  };
  try{
    await React.act(()=>root.render(React.createElement(Component)));
    const selects=document.querySelectorAll('select');
    await React.act(()=>{
      set(document.querySelector('input[type=date]'),'1990-05-15');
      document.querySelector('input[type=checkbox]').click();
      set(selects[1],'F');set(selects[2],selects[2].options[1].value);
    });
    await React.act(()=>document.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})));
    // 2026-12-19 자미두수는 태어난 시간이 있어야 명반이 정해진다. 정오 명반을 그리지 않는다.
    assert.equal(document.querySelectorAll('.ziwei-palace').length,0);
    assert.ok(document.querySelector('[data-ziwei-chart-time-unknown]'));
    assert.match(document.body.textContent,/자미두수는 태어난 시간이 정확해야 하며, 시간이 다르면 명반 자체가 모두 달라집니다\./);
    assert.doesNotMatch(document.body.textContent,/정오를 기준으로/);
    assert.match(document.body.textContent,/인생의 책/);
    await React.act(()=>{window.testSessionEpoch=1;window.dispatchEvent(new window.Event('session'));});
    assert.equal(document.querySelector('[data-ziwei-chart-time-unknown]'),null);
    assert.equal(document.querySelectorAll('.ziwei-palace').length,0);
    assert.equal(document.querySelector('input[type=date]').value,'');
    assert.equal(window.sessionStorage.length,0);
  }finally{await React.act(()=>root.unmount());dom.window.close();}
});
