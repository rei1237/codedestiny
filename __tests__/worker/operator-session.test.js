/** @jest-environment node */
import {jest} from '@jest/globals';
import {randomUUID} from 'node:crypto';
import {hashPassword} from '../../worker/lib/password.js';
let db,handleAdminRoutes;
const id='0123456789ab0123456789ab';
const sessions=new Map();
const collection={
  insertOne:async row=>sessions.set(row._id,row),
  findOne:async q=>sessions.get(q._id)?.uid===q.uid && sessions.get(q._id).expiresAt>q.expiresAt.$gt?{_id:q._id}:null,
  deleteOne:async q=>sessions.delete(q._id)
};
const origin='https://code-destiny.com';
const password=randomUUID();
const env={SECURITY_GUARD_MODE:'off',ADMIN_ENTRY_PASSWORD_HASH:null,
  FLOWER_ADMIN_SECRET:randomUUID(),RESULT_REVIEW_ADMIN_IDS:id,ADMIN_OWNER_EMAIL:'  OWNER@EXAMPLE.TEST ',RESULT_REVIEW_ENABLED:'1'};
let active=true;
const call=(path,cookie='',post=null,ctx=env)=>handleAdminRoutes(new Request(origin+'/api/admin/'+path,{
  headers:{cookie,origin,'content-type':'application/json'},method:post?'POST':'GET',body:post?JSON.stringify(post):undefined
}),ctx);
beforeAll(async()=>{
db=await import('../../worker/lib/db.js');
jest.unstable_mockModule('../../worker/lib/db.js',()=>({...db,connectDb:async()=>db.mongoose.connection}));
const {User,AdminAuditLog}=await import('../../worker/lib/models.js');
({handleAdminRoutes}=await import('../../worker/routes/admin.js'));
  env.ADMIN_ENTRY_PASSWORD_HASH=await hashPassword(password);
  db.mongoose.connection.db={collection:()=>collection};
  jest.spyOn(User,'findOne').mockImplementation(filter=>({select:()=>({lean:async()=>
    active && filter.email==='owner@example.test' && filter.status==='active' && filter.withdrawnAt===null?{_id:id}:null})}));
  jest.spyOn(AdminAuditLog,'create').mockResolvedValue({});
},60000);
afterAll(()=>{jest.restoreAllMocks();db.mongoose.connection.db=undefined;});
test('password login, server identity, recheck after reload, revoked grant, session expiration and logout',async()=>{
  const login=await call('entry/password','',{password});
  expect(login.status).toBe(200);
  const cookie=login.headers.get('set-cookie');
  expect(cookie).not.toContain((await login.json()).adminToken);
  expect(cookie).toMatch(/HttpOnly/);expect(cookie).toMatch(/Secure/);expect(cookie).toMatch(/SameSite=Lax/);
  for(let i=0;i<2;i++) {
    const response=await call('session',cookie);
    expect(response.status).toBe(200);
    const state=await response.json();
    expect(state.userId).toBe(id);expect(state.permissions).toContain('results.read');
    expect(state.permissions).toContain('content.publish');
  }
  expect((await call('result-review/detail?product=bogus&id=bad',cookie)).status).toBe(404);
  expect((await call('result-review',cookie,null,{...env,RESULT_REVIEW_ENABLED:'0'})).status).toBe(403);
  active=false;expect((await call('session',cookie)).status).toBe(403);active=true;
  const row=[...sessions.values()].at(-1);
  const expires=row.expiresAt;row.expiresAt=new Date(0);
  expect((await call('session',cookie)).status).toBe(401);row.expiresAt=expires;
  expect((await call('session/logout',cookie,{})).status).toBe(200);
  expect((await call('session',cookie)).status).toBe(401);
});
test('old unbound session cannot acquire sensitive permissions after configuration changes',async()=>{
  const r=await call('entry/password','',{password},{...env,ADMIN_OWNER_EMAIL:''});
  const info=await (await call('session',r.headers.get('set-cookie'))).json();
  expect(info.permissions).toEqual(['admin.access']);
});

test('single secret grants survive reauthentication, never an expired cookie or a malformed grant',async()=>{
  const config={ADMIN_OWNER_EMAIL:env.ADMIN_OWNER_EMAIL,RESULT_REVIEW_ADMIN_IDS:id,RESULT_REVIEW_ENABLED:'1'};
  const bundled={...env,ADMIN_OWNER_EMAIL:undefined,RESULT_REVIEW_ADMIN_IDS:undefined,RESULT_REVIEW_ENABLED:undefined,ADMIN_OPERATOR_CONFIG:JSON.stringify(config)};
  const login=async()=> {
    const response=await call('entry/password','',{password},bundled);
    expect(response.status).toBe(200);
    return response.headers.get('set-cookie');
  };
  const previous=await login();
  const record=[...sessions.values()].at(-1);
  record.expiresAt=new Date(0);
  expect((await call('session',previous,null,bundled)).status).toBe(401);
  const fresh=await login();
  expect(fresh).not.toBe(previous);
  const state=await (await call('session',fresh,null,bundled)).json();
  expect(state.permissions).toContain('results.read');
  expect(state.permissions).toContain('results.recover');
  expect((await call('result-review/detail?product=bad&id=invalid',fresh,null,bundled)).status).toBe(404);
  expect((await call('session',previous,null,bundled)).status).toBe(401);
  expect((await call('session',fresh,null,{...env,ADMIN_OPERATOR_CONFIG:'{}'})).status).toBe(403);
  expect((await call('session',fresh,null,{...env,ADMIN_OPERATOR_CONFIG:'{'})).status).toBe(403);
  expect((await call('result-review',fresh,null,{...bundled,RESULT_REVIEW_ENABLED:'0'})).status).toBe(403);
  expect((await call('session/logout',fresh,{},bundled)).status).toBe(200);
},30000);

test('activity feed has an indexed upper bound, is private and excludes event metadata',async()=>{
  const {AdminAuditLog}=await import('../../worker/lib/models.js');
  const query={sort:jest.fn().mockReturnThis(),limit:jest.fn().mockReturnThis(),select:jest.fn().mockReturnThis(),lean:async()=>[]};
  const read=jest.spyOn(AdminAuditLog,'find').mockReturnValue(query);
  try {
    const login=await call('entry/password','',{password});
    const cookie=login.headers.get('set-cookie');
    const res=await call('session/audit',cookie);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(read).toHaveBeenCalledWith({createdAt:{$lte:expect.any(Date)}});
    expect(query.sort).toHaveBeenCalledWith({createdAt:-1});
    expect(query.limit).toHaveBeenCalledWith(100);
    expect(query.select).toHaveBeenCalledWith('action createdAt outcome actorUserId -_id');
    expect((await call('session/audit',cookie,null,{...env,RESULT_REVIEW_ADMIN_IDS:''})).status).toBe(403);
    await call('session/logout',cookie,{});
    const unbound=await call('entry/password','',{password},{...env,ADMIN_OWNER_EMAIL:''});
    expect(unbound.status).toBe(200);
    // A legacy cookie carries no named identity. The audit route requires a new login.
    expect((await call('session/audit',unbound.headers.get('set-cookie'))).status).toBe(401);
    expect(read).toHaveBeenCalledTimes(1);
  } finally {read.mockRestore();}
},30000);

test('one signed login can practice, publish and restore without changing a warmed anonymous homepage',async()=>{
  const {CmsEntry,CmsRevision}=await import('../../worker/lib/models.js');
  const {handleCmsRoutes}=await import('../../worker/routes/cms.js');
  const heads=new Map(), versions=new Map();
  const query=value=>({lean:async()=>structuredClone(value)});
  const spies=[
    jest.spyOn(CmsEntry,'findOne').mockImplementation(q=>query(heads.get(q.key))),
    jest.spyOn(CmsEntry,'findOneAndUpdate').mockImplementation((q,{$set})=>{
      if((heads.get(q.key)?.version??0)!==q.version)return query(null);
      heads.set(q.key,structuredClone($set));return query($set);
    }),
    jest.spyOn(CmsRevision,'create').mockImplementation(async r=>{
      const _id=randomUUID();versions.set(_id,structuredClone(r));return {_id};
    }),
    jest.spyOn(CmsRevision,'findOne').mockImplementation(q=>query(versions.get(q._id)))
  ];
  try {
    const config={ADMIN_OWNER_EMAIL:env.ADMIN_OWNER_EMAIL,RESULT_REVIEW_ADMIN_IDS:id,RESULT_REVIEW_ENABLED:'1'};
    const ctx={...env,ADMIN_OPERATOR_CONFIG:JSON.stringify(config)};
    const login=await call('entry/password','',{password},ctx);
    expect(login.status).toBe(200);
    const cookie=login.headers.get('set-cookie').split(';')[0];
    const qa='?scope=qa&locale=ko&page=/admin/screen-qa/';
    const publicView=async (search=qa)=>{
      const res=await handleCmsRoutes(new Request(origin+'/api/cms/live'+search),ctx);
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toContain('no-store');
      return res.json();
    };
    const write=(step,values)=>call('cms/live/'+step+qa,cookie,{qa:{...values,requestId:randomUUID()}},ctx);
    const key='home.hero.title';
    const before=await publicView('?locale=ko&page=/');
    expect((await call('cms/live'+qa,cookie,null,ctx)).status).toBe(200);
    expect((await write('draft',{revision:0,changes:{[key]:{text:'연습 문구'}}})).status).toBe(200);
    expect(await publicView()).toEqual({scope:'qa',defaults:{},entries:{},release:0});
    expect((await write('publish',{revision:1,keys:[key]})).status).toBe(200);
    expect((await publicView()).entries[key].text).toBe('연습 문구');
    expect((await write('restore',{revision:2,version:0,keys:[key]})).status).toBe(200);
    expect(await publicView()).toEqual({scope:'qa',defaults:{},entries:{},release:2});
    expect(await publicView('?locale=ko&page=/')).toEqual(before);
    expect([...heads.keys()]).toEqual(['screen-qa']);
    expect(versions.size).toBe(2);
    await call('session/logout',cookie,{},ctx);
    expect((await write('draft',{revision:3,changes:{[key]:null}})).status).toBe(401);
  } finally { for(const spy of spies)spy.mockRestore(); }
},30000);
