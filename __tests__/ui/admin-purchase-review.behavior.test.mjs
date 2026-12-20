import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("구매 검수함은 서버 권한 확인 후 마스킹된 결과만 열고 명시한 작업만 제출한다", {
  skip: process.env.RESULT_REVIEW_BROWSER !== "1",
},async()=>{
  const {build}=await import("esbuild");
  const {chromium}=await import("playwright");
  const {default:postcss}=await import("postcss");
  const {default:tailwind}=await import("tailwindcss");
  const bundle=await build({
    stdin:{contents:`import React from 'react';
      import {createRoot} from 'react-dom/client';
      import Page from './app/admin/result-review/page';
      import Login from './app/admin/login/page';
      import Settings from './app/admin/settings/page';
      import Shell from './app/admin/_components/AdminShell';
      const View=location.pathname==='/admin/login/' ? Login : location.pathname==='/admin/settings/' ? Settings : Page;
      createRoot(document.getElementById('app')).render(<Shell><View/></Shell>);`,resolveDir:process.cwd(),loader:"jsx"},
    bundle:true,write:false,outdir:"out",jsx:"automatic",external:["/assets/*","/fonts/*","/images/*"],
    define:{"process.env.NODE_ENV":'"production"',"process.env.NEXT_PUBLIC_EFFECTIVE_API_BASE_URL":'"http://localhost"',
      "process.env.NEXT_PUBLIC_EDITION_WORKSHOP":'""'},
    plugins:[{name:"local-router",setup(ctx) {
      ctx.onResolve({filter:/^next\/(link|navigation)$/},({path})=>({path,namespace:"test"}));
      ctx.onLoad({filter:/.*/,namespace:"test"},()=>({contents:"export const usePathname=()=>location.pathname;export default 'a';"}));
    }}],
  });
  const {css}=await postcss([tailwind({content:["app/admin/result-review/*.tsx","app/admin/_components/*.tsx","app/admin/login/page.tsx","app/admin/settings/page.tsx"]})])
    .process("@tailwind base; @tailwind utilities;",{from:undefined});
  const styles=[css,fs.readFileSync("app/admin/admin-yehwa.css","utf8"),bundle.outputFiles.find(f=>f.path.endsWith(".css")).text].join("\n");
  const browser=await chromium.launch();
  try {
    for (const width of [360,390,768,1440]) {
      const page=await browser.newPage({viewport:{width,height:930}});
      page.setDefaultTimeout(6500);
      const unexpected=[],requests=[],errors=[];
      let access=401, failed=0;
      const row={version:"isolated-v1",id:"pay:demo",customer:"회원 · 0000",orderId:"DEMO-0001",master:"윤달",service:"인생의 책",
        paidAt:"2026-12-20T03:00:00.000Z",amount:null,method:"단건 결제",payment:"결제 완료",generation:"생성 완료",
        storage:"저장 완료",access:"열람 가능",viewed:"열람 여부 미확인",review:"미검수",issues:["결과 연결 누락"],
        resultId:"demo",product:"life-book"};
      const detail={...row,input:[],options:[],notes:[],timeline:[],checks:[{title:"첫 장",status:"정상",issues:[]}],
        chapters:[{title:"첫 장",paragraphs:["[가림]님의 상담을 시작합니다.","약속을 잡고 나서 그날의 일정을 한 번 더 확인하는 편인가요? 계획을 세밀하게 다듬을수록 마음이 편안해질 수 있어요. 이번 주에는 일정 사이에 잠깐의 여유도 남겨 보세요."]}],
        actions:[{id:"link",label:"결과 연결 복구",impact:"구매 당시 상담 신청에 같은 계정의 저장 결과 번호를 연결합니다. 본문과 결제 내역은 유지됩니다."}],
        customerUrl:"https://example.invalid/reading",mailPreview:"상담 결과를 다시 확인하실 수 있어요. 구매하신 계정으로 로그인한 뒤 아래 링크를 열어 주세요.\n\nhttps://example.invalid/reading",sendAllowed:false};
      page.on("pageerror",e=>errors.push(e.message));
      await page.route("**/*",route=>{
        const req=route.request(), url=new URL(req.url());
        const {pathname}=url;
        if(url.origin==="http://localhost"){
          if(["/admin/result-review/","/admin/login/","/admin/settings/"].includes(pathname)) return route.fulfill({contentType:"text/html",body:
            '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body><div id="app"></div><script src="/bundle.js"></script></body></html>'});
          if(pathname==="/images/master-profiles/avatars/yun-life-book.webp") return route.fulfill({
            contentType:"image/webp",body:fs.readFileSync("public/images/master-profiles/avatars/yun-life-book.webp")});
          if(pathname==="/api/admin/entry/password" && req.method()==="POST") {
            access=200;
            return route.fulfill({json:{adminToken:"x".repeat(20)+"."+"a".repeat(64)}});
          }
          if(pathname==="/bundle.js") return route.fulfill({contentType:"text/javascript; charset=utf-8",body:bundle.outputFiles.find(f=>f.path.endsWith(".js")).text});
          if(pathname==="/api/admin/session") return access===401 ? route.fulfill({status:401,json:{}}) :
            route.fulfill({json:{ok:true,userId:"demo",permissions:access===403 ? ["admin.access"] :
              ["admin.access","results.read","results.review","results.recover","audit.read","orders.read","content.read","content.edit","content.publish","content.rollback"]}});
          if(pathname==="/api/admin/hq/ui-mode") return route.fulfill({json:{uiEnabled:true}});
          if(pathname.startsWith("/api/admin/result-review/")){
            const action=pathname.split("/").at(-1);
            const body=req.method()==="POST" ? req.postDataJSON() : undefined;
            requests.push({action,body});
            if(action==="search" && body){
              if(failed) return route.fulfill({status:failed,json:{}});
              return route.fulfill({json:{items:[row],services:[row.service],masters:[row.master],
                counts:{paid:1,completed:1,available:1,failed:0,missing:0,reviewed:0,pending:1,generating:0,delayed:0,recover:1}}});
            }
            if(action==="purchase" && url.searchParams.get("id")===row.id && req.method()==="GET") return route.fulfill({json:detail});
            if(["review","recover","notify"].includes(action))assert.equal(body?.version,row.version);
            if(action==="review" && body?.id===row.id){
              detail.review=body.status;
              detail.notes.push({at:row.paidAt,text:body.note});
              return route.fulfill({json:{ok:true}});
            }
            if(action==="recover" && body?.confirm && body.action==="link"){
              detail.actions=[];detail.sendAllowed=true;detail.issues=[];detail.review="복구 완료";
              return route.fulfill({json:{ok:true}});
            }
          }
        }
        unexpected.push(pathname);
        return route.abort();
      });
      const click=name=>page.getByRole("button",{name,exact:typeof name==="string"}).click();
      const capture=async name=>{
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+" overflow");
        if (["confirmation","notify"].includes(name)) {
          const bounds=await page.getByRole("dialog").boundingBox();
          assert.ok(bounds && bounds.y>=0 && bounds.y+bounds.height<=930,name+" clipped");
        }
        if (process.env.REVIEW_SCREENSHOTS==="1" && [390,1440].includes(width)) await page.screenshot({animations:"disabled",fullPage:width>1000 && ["purchases","reading","settings"].includes(name),path:path.join(".tmp","admin-review",name+"-"+width+".png")});
      };
      await page.goto("http://localhost/admin/result-review/");
      await page.addStyleTag({content:styles});
      try {
        await page.getByText("로그인 시간이 만료되었습니다. 다시 로그인해 주세요.").waitFor();
        access=403;
        await click("다시 시도");
        await page.getByText("현재 계정에는 상담 결과를 열람할 권한이 없습니다.").waitFor();
        assert.equal(requests.length,0);
        access=200; failed=500;
        await click("다시 시도");
        await page.getByText("결과를 불러오는 중 문제가 발생했습니다.").waitFor();
        failed=0;
        await click("다시 시도");
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        await page.evaluate(()=>window.scrollTo(0,0));
        await capture("purchases");
        await click("원인과 복구 방법 보기");
        await page.getByRole("button",{name:"결과 연결 복구",exact:true}).waitFor();
        await click("구매 목록으로");
        await click(/기간·서비스·상태 선택/);
        await page.getByLabel("서비스",{exact:true}).selectOption(row.service);
        await page.getByRole("searchbox").fill("demo@example.invalid");
        await click("검색하기");
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        assert.equal(requests.at(-1).body.service,row.service);
        assert.equal(requests.at(-1).body.q,"demo@example.invalid");
        assert.ok(!page.url().includes("example"));
        await page.getByRole("searchbox").fill("DEMO-0001");
        await click("검색하기");
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        assert.equal(requests.at(-1).body.q,"DEMO-0001");
        await click(/^복구 필요/);
        await click(/상세보기/);
        assert.equal(requests.at(-2).body.filter,"recover");
        await page.getByRole("button",{name:"챕터별 검수"}).waitFor();
        if (!page.frames().some(f=>f.url()==="about:srcdoc")) await page.waitForEvent("framenavigated",{predicate:f=>f.url()==="about:srcdoc"});
        const frame=page.frames().find(f=>f.url()==="about:srcdoc");
        assert.ok(frame);
        await frame.getByText("[가림]님의 상담을 시작합니다.").waitFor();
        assert.ok(!await page.evaluate(()=>document.body.innerText.includes("상담을 시작합니다.")));
        await capture("reading");
        await click("챕터별 검수");
        await page.getByText("전체 1개 항목 중 1개 정상").waitFor();
        await click("검수 상태와 메모 남기기");
        await capture("notes");
        await page.getByLabel("검수 상태").selectOption("추가 확인 필요");
        await page.getByRole("textbox").fill("보관함 연결 확인");
        await click("검수 내용 저장");
        await page.getByText("검수 내용을 저장했습니다.").waitFor();
        await click("생성 상태");
        await capture("recovery");
        assert.equal(await page.getByRole("button",{name:"안내 이메일 발송"}).count(),0);
        await click("결과 연결 복구");
        await capture("confirmation");
        await click("결과 연결 복구 확인");
        await page.getByText("현재 실행할 수 있는 복구 작업이 없습니다.").waitFor();
        await capture("notice");
        await click("안내 이메일 발송");
        await capture("notify");
        await click("취소");
        await click("구매 목록으로");
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        assert.ok(await page.getByRole("button",{name:/상세보기/}).evaluate(el=>el===document.activeElement));
        assert.deepEqual(requests.filter(r=>!["search","purchase"].includes(r.action)).map(r=>r.action),["review","recover"]);
        for (const name of ["settings","login"]) {
          await page.goto("http://localhost/admin/"+name+"/"+(name==="login" ? "?next=/admin/result-review/" : ""));
          await page.addStyleTag({content:styles});
          await page.getByRole("heading",{name:name==="settings" ? "관리자 설정" : "관리자 로그인"}).waitFor();
          await capture(name);
        }
        await page.getByLabel("비밀번호",{exact:true}).fill("synthetic-example");
        await click("로그인");
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        await page.reload();
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        access=403;
        await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
        await page.getByText("현재 계정에는 상담 결과를 열람할 권한이 없습니다.").waitFor();
        assert.equal(await page.getByRole("button",{name:/상세보기/}).count(),0);
        assert.deepEqual(unexpected,[]);
        assert.deepEqual(errors,[]);
        assert.ok(!page.url().includes("DEMO"));
      } catch(error) {
        console.error({unexpected,errors,step:requests.at(-1)?.action,text:(await page.locator("body").innerText()).slice(-440)});
        throw error;
      }
      await page.close();
    }
  } finally {await browser.close();}
});
