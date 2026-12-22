// Never import customer data or configure provider credentials in this check.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { serve } from './neo-review.mjs';
import { deliveryJournal, reviewQueue } from './lib/neo-review-queue.mjs';

const browser = await chromium.launch();
try {
  for (const width of [360,1280]) {
    const folder = await mkdtemp(join(tmpdir(),'neo-review-browser-'));
    const order = {id:'sample',version:1,state:'received',deliveryMode:'manual_email',
      payment:{status:'paid'},email:'reader@example.invalid',questions:[{readingMode:'saju',text:'가상 상담입니다. 새로운 일을 시작해도 될까요?'}]};
    const sends=[], records=[];
    const queue=reviewQueue({
      journal:deliveryJournal(folder),
      adapters:{list:async()=>[order],get:async()=>order,
        send:async msg=>{sends.push(msg);return {providerId:'test'};},
        confirm:async()=>true,complete:async id=>{records.push(id);return {manualDelivery:{sentAt:'test'}};}},
      calculate:async()=>({}),generate:async({previous,instructions})=>({
        draft:{pages:[{paragraphs:['이직을 결정하기 전에 새 직장의 실제 업무 범위를 확인해 보세요.']}],
          subject:'네오의 전략 편지',email:'AI 상담입니다. '+instructions.join(' ')},
        pdf:Buffer.from('%PDF-test'),issues:[],
        changes:instructions.map(instruction=>({instruction,detail:'수정 완료',applied:true})),
        diff:previous?[{title:'메일',before:previous.email,after:instructions.join(' ')}]:[],
      }),
    });
    await queue.scan();
    const {server,url}=await serve(queue);
    try {
      const origin=new URL(url).origin;
      assert.equal((await fetch(origin+'/list',{method:'POST',headers:{Origin:origin}})).status,403);
      const p=await browser.newPage({viewport:{width,height:850}});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(url);
      const click=name=>p.getByRole('button',{name,exact:true}).click({timeout:6000});
      await p.locator('textarea').fill('수정 지시 보관');
      await click('보류');
      await p.getByRole('button',{name:'검수 재개'}).waitFor({timeout:6000});
      assert.equal(await p.getByRole('button',{name:'승인하고 이메일 보내기'}).count(),0);
      await click('검수 재개');
      const edit=p.locator('textarea');
      assert.equal(await edit.inputValue(),'수정 지시 보관');
      await edit.fill('업무 사례 추가\n시기 해석을 쉽게 수정');
      await click('수정 후 다시 검수');
      await p.getByText('메일 변경 전후').click({timeout:6000});
      await p.getByText('업무 사례 추가 · 수정 완료',{exact:true}).waitFor();
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      if(process.env.NEO_REVIEW_QA_DIR) await p.screenshot({path:join(process.env.NEO_REVIEW_QA_DIR,'review-'+width+'.png'),fullPage:true});
      assert.equal(sends.length,0);
      p.once('dialog',dialog=>dialog.accept());
      await click('승인하고 이메일 보내기');
      await p.getByText('이메일 발송과 기록을 마쳤습니다.').waitFor({timeout:6000});
      assert.equal(sends.length,1);
      assert.ok(sends[0].email.includes('업무 사례 추가'));
      assert.deepEqual(records,['sample']);
      assert.deepEqual(errors,[]);
      await p.close();
      console.log(width+'px 검수·보류·수정·승인·모의 발송 및 기록 통과');
    } finally {server.close();await rm(folder,{recursive:true,force:true});}
  }
} finally {await browser.close();}
