import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {extractIfaEngine} from '../service/ifa-engine-loader.mjs';
import {isFreeFortuneFeatureKey} from '../../../lib/payment/free-fortune-policy.mjs';

const html=await readFile(new URL('../../../public/ifa-oracle.html',import.meta.url),'utf8');
const moduleSource=extractIfaEngine(html);
const {CATEGORY_META,readIfaPattern}=await import('data:text/javascript;base64,'+Buffer.from(moduleSource).toString('base64'));
const script=html.match(/<script>\s*(const O = \[[\s\S]*?)<\/script>/)[1];
// Run the original web definitions. Leave the DOM, payment hooks and animations out.
const web=runInNewContext(script.slice(0,script.indexOf('/* ── 결제 후 자동 재개'))+
  '\n((values,l,r,c)=>{bits=values;return getInterp(l,r,c);})');

// Traditional leg marks, head first: 0 = single mark (open), 1 = double mark. Ogbe, Oyeku, Iwori … Ofun.
const MARKS=['0000','1111','1001','0110','0011','1100','0111','1110','0001','1000','1011','1101','0100','0010','0101','1010'];
const NAMES=['Ogbe','Oyeku','Iwori','Odi','Irosun','Owonrin','Obara','Okanran','Ogunda','Osa','Ika','Oturupon','Otura','Irete','Ose','Ofun'];

test('all 256 Odu preserve their index, marks and full web reading for every category',()=>{
  assert.equal(isFreeFortuneFeatureKey('ifa-oracle',Date.UTC(2026,10,22)),true);
  assert.deepEqual(Object.keys(CATEGORY_META),['total','love','wealth','health']);
  for(let left=0;left<16;left++)for(let right=0;right<16;right++){
    const bits=[...MARKS[left],...MARKS[right]].map(Number);
    for(const category of Object.keys(CATEGORY_META)){
      const actual=readIfaPattern(bits,category);
      assert.equal(actual.num,left*16+right+1);
      assert.equal(actual.text,web(bits,left,right,category));
      assert.deepEqual(actual.bits,bits);
      assert.equal(actual.name,left===right?NAMES[left]+' Meji':NAMES[left]+' '+NAMES[right]);
    }
  }
});

test('invalid marks and categories never produce a reading',()=>{
  for(const input of [[],Array(7).fill(1),[2,0,0,0,0,0,0,0]])assert.throws(()=>readIfaPattern(input,'total'));
  assert.throws(()=>readIfaPattern(Array(8).fill(1),'__proto__'));
  assert.throws(()=>extractIfaEngine(html.replace('function getInterp(l,r,cat){','function changed(){')));
});
