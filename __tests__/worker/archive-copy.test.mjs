import {test} from '@jest/globals';
import assert from 'node:assert/strict';
import { archiveFields } from '../../lib/cms/archive-fields.mjs';
import { presentArchiveCopy, reviewSlot } from '../../worker/lib/archive-copy.js';
import { archiveCopyReview, summarizeReview } from '../../worker/routes/archive-copy-review.js';

const [key,field]=Object.entries(archiveFields).find(([id,row])=>id.startsWith('archive.saju.') && row.base.startsWith('기본 코드와 에너지'));
const next='두 사람이 함께할 때의 장점을 하나씩 이야기해 보세요.';
const published={[key]:{text:next}};
const logicVersion='compat-result-archive-v1';
const reportType='saju-compat-light';
const report=body=>({reportType,logicVersion,displayName:'테스트고객',result:{
  score:92,logicVersion,sections:[{title:'비공개 단락',body}],facts:{partnerName:'가상상대',score:92},
}});

test('reopen replaces only an unambiguous source phrase and never edits stored data',()=>{
  const input=report('테스트고객 92점\n'+field.base);
  const before=JSON.parse(JSON.stringify(input));
  const view=presentArchiveCopy(input,published);
  assert.equal(view.result.sections[0].body,'테스트고객 92점\n'+next);
  assert.deepEqual(view.result.facts,input.result.facts);
  assert.deepEqual(input,before);
  assert.equal(presentArchiveCopy(input,{}),input);
  for (const other of [{...input,reportType:'astro-synastry'}, {...input,logicVersion:'unknown'},
      {...input,result:{...input.result,logicVersion:'unknown'}},{...input,displayName:field.base}]) {
    assert.equal(presentArchiveCopy(other,published),other);
  }
});

test('partial matches require review by product, version and section index',()=>{
  const input=report('비공개문구 92점 '+field.base+' 다음 표현');
  const item=summarizeReview([input,input],published,[]).items[0];
  assert.equal(item.count,2);
  assert.doesNotMatch(JSON.stringify(item),/비공개|92점|테스트고객|가상상대|다음 표현/);
  for (const decision of [undefined,{action:'hold',key},{action:'approve',key:'another'}]) {
    assert.equal(presentArchiveCopy(input,published,{[item.id]:decision}),input);
  }
  const approved={[item.id]:{action:'approve',key}};
  assert.equal(presentArchiveCopy(input,published,approved).result.sections[0].body,'비공개문구 92점 '+next+' 다음 표현');
  input.result.sections.unshift({title:'새 단락',body:'본문'});
  assert.equal(presentArchiveCopy(input,published,approved),input);
  assert.equal(reviewSlot('unsupported',0,key),null);
  assert.equal(reviewSlot(reportType,99,key),null);
});

test('administrator can hold, approve and undo, but cannot submit an arbitrary source or a stale preview',async()=>{
  const input=report('고객입력 92점 '+field.base);
  let head;
  const db={
    connectDb:async()=>{},
    readPage:async()=>[input],
    readPublished:async()=>published,
    CmsEntry:{
      findOne:()=>({lean:async()=>head}),
      findOneAndUpdate:(filter,update)=>({lean:async()=>{
        assert.equal(filter.version,head?.version||0);
        head=update.$set;
        return head;
      }}),
    },
  };
  const request=(body,actor={userId:'owner'})=>archiveCopyReview(
    new Request('https://example.test/api/admin/cms/live/copy-review',body ? {method:'POST',body:JSON.stringify(body)}:{}),
    {},actor,db);
  assert.equal((await request(null,null)).status,403);
  const res=await request();
  assert.equal(res.headers.get('cache-control'),'private, no-store');
  const page=await res.json();
  assert.doesNotMatch(JSON.stringify(page),/고객입력|비공개|테스트고객|가상상대|92점/);
  const id=page.items[0].id;
  const base={action:'approve',revision:0,key,preview:next,id};
  for (const patch of [{revision:7},{key:'remedy.intro'},{preview:'다른 버전'},{id:'wrong'}]) {
    assert.equal((await request({...base,...patch})).status,409);
  }
  assert.equal(head,undefined);
  assert.equal((await request({...base,action:'hold'})).status,200);
  assert.equal(head.fields.links[0].action,'hold');
  assert.equal((await request(base)).status,409);
  assert.equal((await request({...base,revision:1})).status,200);
  assert.equal(head.fields.links[0].action,'approve');
  assert.equal((await request({...base,revision:2,action:'cancel'})).status,200);
  assert.deepEqual(head.fields.links,[]);
});
