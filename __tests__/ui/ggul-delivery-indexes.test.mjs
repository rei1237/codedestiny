import test from 'node:test';
import assert from 'node:assert/strict';
import { provisionGgulDeliveryIndexes } from '../../scripts/provision-ggul-delivery-indexes.mjs';
test('dry-run does not create indexes and apply only adds non-TTL outbox indexes', async () => {
  const writes = [];
  const db = {collection:name=>({
    indexes:async()=>[],
    createIndex:async(key,options)=>writes.push({name,key,options}),
  })};
  assert.equal((await provisionGgulDeliveryIndexes(db)).length,4);
  assert.equal(writes.length,0);
  await provisionGgulDeliveryIndexes(db,{apply:true});
  assert.equal(writes.length,4);
  assert.ok(writes.every(row=>row.name.startsWith('ggul_') && row.options.expireAfterSeconds===undefined));
});
test('matching existing indexes are never dropped or recreated',async()=>{
  const db={collection:()=>({
    indexes:async()=>[{key:{status:1,nextAttemptAt:1},name:'existing'},{key:{state:1,nextAttemptAt:1},name:'existing'},{key:{userId:1,createdAt:-1},name:'owner'}],
    createIndex:async()=>assert.fail('must not create'),
  })};
  assert.ok((await provisionGgulDeliveryIndexes(db,{apply:true})).every(row=>row.state==='exists'));
});
