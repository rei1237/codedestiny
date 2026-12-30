import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import test from 'node:test';

test('anonymous Pages HTML and private administrator paths stay separate', {skip:process.env.SCREEN_EDGE!=='1',timeout:60000},async()=>{
  const script=await readFile('public/_worker.js','utf8');
  const requests=[];
  const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script,compatibilityDate:'2025-06-01',
    bindings:{API_WORKER_ORIGIN:'https://api.example.test'},
    serviceBindings:{ ASSETS:()=>new Response('<!doctype html><html><head></head><body><h1 data-cd-copy="home.hero.title">before</h1></body></html>',{headers:{'content-type':'text/html;charset=UTF-8'}}) },
    outboundService: req=>{
      const url=new URL(req.url);
      requests.push([url.pathname,url.searchParams.get('page'),req.headers.has('cookie'),req.headers.has('authorization')]);
      return Response.json({release:3,entries:{'home.hero.title':{text:'공개 <제목>'}}});
    }}));
  try{
    const root='https://code-destiny.com';
    for(const owner of [false,true]){
      const r=await mf.dispatchFetch(root+'/',{headers:owner?{cookie:'flower_admin_token=test-hint'}:{}});
      assert.equal(r.status,200);
      const html=await r.text();
      assert.match(html,/공개 &lt;제목&gt;/);
      assert(!html.includes('공개 <제목>'));
      assert(html.includes('data-operator="'+Number(owner)+'"'));
      assert(!html.includes('cd-screen-editor.mjs'));
      assert(!html.includes('test-hint'));
      if(owner)assert.match(r.headers.get('cache-control'),/private/);
    }
    const admin=await mf.dispatchFetch(root+'/admin/result-review/');
    assert.match(admin.headers.get('cache-control'),/no-store/);
    assert.match(admin.headers.get('x-robots-tag'),/noindex/);
    assert(!(await admin.text()).includes('cd-screen.js'));
    // New home editor commands must not override payment, auth or consultation redirects.
    const cookie='flower_admin_token=test-hint';
    for(const query of ['edit=1','edit=history','cd-preview=1','edit=1&cd-key=home.hero.title&utm_source=qa']) {
      const response=await mf.dispatchFetch(root+'/?'+query,{headers:{cookie}});
      assert.equal(response.status,200,query);
      assert.match(await response.text(),/data-operator="1"/);
    }
    for(const [query,headers,target] of [
      ['edit=1',{},'ggulggul'],['edit=1&paymentId=example',{cookie},'ggulggul'],
      ['code=a&state=b',{cookie},'ggulggul'],['question=career',{cookie},'yeongnyangi'],
      ['action=checkout&cd-preview=1',{cookie},'ggulggul']
    ]){
      const response=await mf.dispatchFetch(root+'/?'+query,{headers,redirect:'manual'});
      assert.equal(response.status,302,query);
      assert.equal(response.headers.get('Location'),root+'/'+target+'/?'+query);
    }
    assert.equal(requests.length,6);
    for(const r of requests)assert.deepEqual(r,['/api/cms/live','/',false,false]);
  }finally{await mf.dispose();}
});
