import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const root=new URL('../../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const source=file=>read('app/moonlit-lotus/'+file);
const js=ts.transpileModule(source('_lib/wishes.ts'),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022},
}).outputText;
const {WISHES,TOPICS,recordName,filterRecords,topicOf,WISH_LINK}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));

test('all ten wishes have distinct editable prayers, guides and two-line card blessings',()=>{
  assert.deepEqual(TOPICS.map(key=>WISHES[key].label),['재물운','연애운','재회운','신년운','취업운','사업운','합격운','건강운','가족운','자유소원']);
  for (const property of ['prayer','guide','blessing']) {
    const values=TOPICS.map(key=>WISHES[key][property]);
    assert.equal(new Set(values).size,10);
    assert.ok(values.every(value=>value.trim().length>0 && value.length<300));
  }
  assert.ok(TOPICS.every(key=>WISHES[key].blessing.split('\n').length===2));
});

test('date and prayer filters include old unclassified prayers and preserve record order',()=>{
  const day='2026-01-01';
  const ritual={kind:'prayer',id:'user|profile|prayer|ritual-123',day};
  const note={kind:'prayer',id:'user|profile|abc',day:'2025-12-31'};
  const wealth={kind:'prayer',id:'new',topic:'wealth',day,fulfilledOn:day,gratitude:'감사해요'};
  const rows=[wealth,ritual,{kind:'bow',day},{kind:'affirmation',day},note];
  assert.equal(recordName(ritual),'소원 연등');
  assert.equal(recordName(note),'나의 기도');
  assert.equal(topicOf({...note,topic:'toString'}),'personal');
  assert.deepEqual(filterRecords(rows,'',''),rows);
  assert.deepEqual(filterRecords(rows,'','allPrayers'),[wealth,ritual,note]);
  assert.deepEqual(filterRecords(rows,'','personal'),[ritual,note]);
  assert.deepEqual(filterRecords(rows,day,'personal'),[ritual]);
  assert.deepEqual(filterRecords(rows,day,'wealth'),[wealth]);
  assert.deepEqual(filterRecords(rows,day,'family'),[]);
});

test('share card uses only catalogue artwork, topic and a fixed public link',()=>{
  const card=source('_components/WishCard.tsx');
  assert.equal(WISH_LINK,'https://code-destiny.com/moonlit-lotus/');
  assert.doesNotMatch(card,/PrivateRecord|private-store|profile\.|\.gratitude|\.prayer|location\.|fetch\(|localStorage/);
  assert.match(card,/navigator\.share\(\{files\}\)/);
  assert.match(card,/platform\.savePhoto\(png,filename\)/);
  assert.match(card,/navigator\.clipboard\.writeText\(WISH_LINK\)/);
});

test('both lantern flows await storage before showing success and keep retryable drafts',()=>{
  const flow=source('_ritual/RitualFlow.tsx');
  const book=source('_components/WishBook.tsx');
  assert.match(flow,/const saved=await writeRecord[\s\S]*if\(saved\)dispatch\(\{type:'sendWish'/);
  assert.match(flow,/disabled=\{savingWish\}/);
  assert.match(book,/await writeRecord\(row\)[\s\S]*if \(!saved\) throw[\s\S]*setSent\(true\)/);
  assert.match(book,/readOnly=\{busy\}/);
  assert.doesNotMatch(book,/localStorage|fetch\(|XMLHttpRequest|navigator\.share/);
  const authored=JSON.parse(read('i18n/authored/moonlitRitual-01.json'));
  for (const [locale,storage] of Object.entries(authored['moonlitRitual.wish.storage'])) {
    const wish=JSON.parse(read('public/i18n/'+locale.toLowerCase()+'/moonlitRitual.json')).moonlitRitual.wish;
    assert.equal(wish.storage,storage);
    assert.equal(wish.saveFailed,authored['moonlitRitual.wish.saveFailed'][locale]);
  }
});
