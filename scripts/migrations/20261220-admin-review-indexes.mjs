/** Additive rollout. Checks metadata by default. Never update a purchase document. */
import {readFileSync} from 'node:fs';
import {parse} from 'dotenv';
import {MongoClient} from 'mongodb';

export const indexes = [
  ['payments', {createdAt:-1, _id:-1}, 'operator_payment_window'],
  ['pointhistories', {kind:1, createdAt:-1, _id:-1}, 'operator_usage_window'],
  ['monthly_credit_ledger', {type:1, createdAt:-1, _id:-1}, 'operator_credit_window'],
  ['toss_purchases', {environment:1, verifiedAt:-1, _id:-1}, 'operator_toss_window'],
  ['admin_operator_sessions', {expiresAt:1}, 'operator_session_expiry', {expireAfterSeconds:0}]
];

async function inspect(db) {
  const missing=[];
  for (const [name,key,indexName,opts={}] of indexes) {
    const collection=db.collection(name);
    const existing=await collection.listIndexes().toArray().catch(e=>{
      if(e.code===26 && name==='admin_operator_sessions') return [];
      throw e;
    });
    const equal=existing.find(i=>JSON.stringify(i.key)===JSON.stringify(key));
    if (equal && (equal.partialFilterExpression || equal.sparse || equal.hidden ||
        equal.expireAfterSeconds!==opts.expireAfterSeconds)) throw Error('incompatible index');
    if (!equal && existing.some(i=>i.name===indexName)) throw Error('index name conflict');
    console.log(equal?'OK':'MISSING',indexName);
    if(!equal) missing.push({collection,key,options:{name:indexName,...opts}});
  }
  return missing;
}

async function run() {
  const [mode='--check',file='.env.local',...extra]=process.argv.slice(2);
  if(!['--check','--apply'].includes(mode) || extra.length) throw Error('expected --check or --apply');
  const env=parse(readFileSync(file));
  if(!env.MONGO_DB_NAME || !env.MONGO_URI) throw Error('database target required');
  const client=new MongoClient(env.MONGO_URI,{serverSelectionTimeoutMS:10000});
  try {
    const db=client.db(env.MONGO_DB_NAME);
    const pending=await inspect(db);
    if(mode==='--check') return;
    for(const {collection,key,options} of pending) {
      await collection.createIndex(key,options);
      console.log('CREATED',options.name);
    }
    if((await inspect(db)).length) throw Error('missing index');
  } finally {await client.close();}
}
run().catch(e=>{console.error('Index inspection or creation failed',e.codeName || e.name);process.exitCode=1;});
