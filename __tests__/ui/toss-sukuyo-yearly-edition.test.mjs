// 3-3c3 (2026-12-19, docs/handoff/innate-temperament-first-2026-12-17.md): the Toss sukuyo yearly reading follows the web edition pin.
// - The account's edition decides the calculation and the natal-mansion rule together, exactly as worker/routes/sukuyo.js does.
// - Edition 4 is the web edition-4 computation, byte for byte (canonical 三九 relation, judgeDayFortune scores, no hash values).
// - Editions 1–3 are the original reading; edition 3 is byte-identical to what Toss served before this change.
// User decision 2026-12-19 "토스는 일단 빼고 진행해": TOSS_SUKUYO_YEARLY_EDITION4 stayed false until the Toss app with the null-score screen shipped (20261228-25, 2026-12-29); it is now true;
// off, the route serves exactly the pre-edition-4 Toss reading. The edition tests below turn the switch on.
// The ephemeris is the real engine, the dates are fixed, and nothing here depends on TZ or the clock.
// The Toss route passes its public request URL, so the checked-in ephemeris files are served from a loopback origin (no network).
import test,{after} from 'node:test';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {basename,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {tossSukuyoYearly,SUKUYO_YEARLY_FEATURE,TOSS_SUKUYO_YEARLY_EDITION4} from '../../worker/toss/sukuyo-yearly.js';
import {buildSukuyoYearlyFortuneResultV2 as webBuild} from '../../worker/lib/sukuyo-yearly.js';
import {NATAL_MANSION_META,selectNatalMansionRule} from '../../worker/lib/natal-mansion.js';
import {judgeDayFortune} from '../../worker/lib/sukuyo-relation-core.js';

const EPHE=resolve('public/js/vendor/sweph-wasm/ephe');
const server=createServer(async(req,res)=>{try{res.end(await readFile(resolve(EPHE,basename(new URL(req.url,'http://localhost').pathname))));}catch{res.writeHead(404).end();}});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
after(()=>server.close());
const ENV={SWISS_EPHEMERIS_FILES_BASE_URL:'http://127.0.0.1:'+server.address().port+'/'};

const PEOPLE=[{year:1990,month:5,day:15,hour:9,minute:30,gender:'F'},{year:1985,month:11,day:2,hour:23,minute:10,gender:'M'},{year:2001,month:1,day:1,hour:0,minute:5,gender:'F'}];
const profileOf=person=>({profileId:'p-'+person.year,name:'지우',gender:person.gender,birth:{...person,calType:'solar'}});
const toss=(profile,pin,{year=2027,edition4=true}={})=>tossSukuyoYearly(ENV,{ownerId:'owner-A'},{profileId:profile.profileId,year},{findProfile:async()=>profile,free:()=>true,edition:async()=>pin,edition4});
const web=(profile,extra,year=2027)=>webBuild({auth:{userId:'owner-A'},profile,targetYear:year,env:ENV,requestUrl:'https://code-destiny.com/api/toss/sukuyo/yearly',...extra});

test('the edition lookup gets the owner account and its edition and rule reach the builder',async()=>{
 let looked,built;
 const res=await tossSukuyoYearly({flag:1},{ownerId:'owner-A'},{profileId:'p',year:2027},{findProfile:async()=>({profileId:'p'}),free:()=>true,edition4:true,
  edition:async(env,owner)=>{looked={env,owner};return {edition:4,mansionRule:NATAL_MANSION_META};},build:async input=>{built=input;return {original:true};}});
 assert.deepEqual(looked,{env:{flag:1},owner:{userId:'owner-A'}});
 assert.equal(built.edition,4);assert.equal(built.mansionRule,NATAL_MANSION_META);assert.equal(built.auth.userId,'owner-A');
 assert.deepEqual(res.result,{original:true});assert.equal(res.stored,false);assert.equal(SUKUYO_YEARLY_FEATURE,'sukyo_yearly_fortune_unlock');
});

test('edition 4 is the web edition-4 computation byte for byte, with no hashed field scores',async()=>{
 for(const person of PEOPLE){
  const profile=profileOf(person);
  const {result}=await toss(profile,{edition:4,mansionRule:NATAL_MANSION_META});
  assert.equal(JSON.stringify(result),JSON.stringify(await web(profile,{mansionRule:NATAL_MANSION_META,edition:4})));
  assert.equal(result.calculationBasis.methodVersion,'sukuyo-yearly-v4');
  for(const key of ['loveAndRelationship','workAndBusiness','money','healthAndMind'])assert.equal(result[key].score,null);
  const natal=result.calculationBasis.natalSukuyo.index;
  for(const month of result.monthlyFlow)assert.equal(month.score,judgeDayFortune(natal,month.monthSukuyo.index).score);
  const mean=items=>Math.round(items.reduce((sum,item)=>sum+item.score,0)/items.length);
  assert.equal(result.totalFortune.score,mean(result.monthlyFlow));
  assert.equal(result.firstHalf.score,mean(result.monthlyFlow.slice(0,6)));
  assert.equal(result.secondHalf.score,mean(result.monthlyFlow.slice(6)));
 }
});

test('editions 1–3 are the original reading; edition 3 is exactly what Toss served before',async()=>{
 for(const person of PEOPLE){
  const profile=profileOf(person);
  const before=JSON.stringify(await web(profile,{mansionRule:NATAL_MANSION_META}));
  assert.equal(JSON.stringify((await toss(profile,{edition:3,mansionRule:NATAL_MANSION_META})).result),before);
  // Bought before the lunar-table edition: the web keeps that purchase's old natal mansion (rule null), and so does Toss now.
  const legacy=JSON.stringify(await web(profile,{mansionRule:null}));
  for(const edition of [1,2])assert.equal(JSON.stringify((await toss(profile,{edition,mansionRule:null})).result),legacy);
  assert.equal(JSON.parse(before).calculationBasis.methodVersion,'sukuyo-yearly-v2');
 }
});

test('switch off (the rollback position; the default is on since the app release) serves the pre-edition-4 Toss reading and never looks up the edition',async()=>{
 assert.equal(TOSS_SUKUYO_YEARLY_EDITION4,true);
 for(const person of PEOPLE){
  const profile=profileOf(person);
  // The Toss call before fc0daa10e4: no edition, the rollout switch's natal-mansion rule, the raw result.
  const before=JSON.stringify(await web(profile,{mansionRule:selectNatalMansionRule(ENV,SUKUYO_YEARLY_FEATURE)}));
  for(const pin of [{edition:4,mansionRule:NATAL_MANSION_META},{edition:1,mansionRule:null}]){
   const {result}=await tossSukuyoYearly(ENV,{ownerId:'owner-A'},{profileId:profile.profileId,year:2027},{findProfile:async()=>profile,free:()=>true,edition4:false,edition:async()=>{throw new Error('edition lookup while off');}});
   assert.equal(JSON.stringify(result),before);
   assert.equal(JSON.stringify((await toss(profile,pin,{edition4:false})).result),before);
  }
  assert.equal(JSON.parse(before).calculationBasis.methodVersion,'sukuyo-yearly-v2');
 }
});
