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
      import Recovery from './app/admin/result-review/recovery/page';
      import Audit from './app/admin/audit/page';
      import Login from './app/admin/login/page';
      import Settings from './app/admin/settings/page';
      import Shell from './app/admin/_components/AdminShell';
      const View=location.pathname==="/admin/result-review/recovery/" ? Recovery : location.pathname==="/admin/audit/" ? Audit : location.pathname==='/admin/login/' ? Login : location.pathname==='/admin/settings/' ? Settings : Page;
      createRoot(document.getElementById('app')).render(<Shell><View/></Shell>);`,resolveDir:process.cwd(),loader:"jsx"},
    bundle:true,write:false,outdir:"out",jsx:"automatic",external:["/assets/*","/fonts/*","/images/*"],
    define:{"process.env.NODE_ENV":'"production"',"process.env.NEXT_PUBLIC_EFFECTIVE_API_BASE_URL":'"http://localhost"',
      "process.env.NEXT_PUBLIC_EDITION_WORKSHOP":'""'},
    plugins:[{name:"local-router",setup(ctx) {
      ctx.onResolve({filter:/^next\/(link|navigation)$/},({path})=>({path,namespace:"test"}));
      ctx.onLoad({filter:/.*/,namespace:"test"},()=>({contents:"export const usePathname=()=>location.pathname;export default 'a';"}));
    }}],
  });
  const {css}=await postcss([tailwind({content:["app/admin/result-review/*.tsx","app/admin/audit/page.tsx","app/admin/_components/*.tsx","app/admin/login/page.tsx","app/admin/settings/page.tsx"]})])
    .process("@tailwind base; @tailwind utilities;",{from:undefined});
  const styles=[css,fs.readFileSync("app/admin/admin-yehwa.css","utf8"),bundle.outputFiles.find(f=>f.path.endsWith(".css")).text].join("\n");
  const browser=await chromium.launch();
  try {
    for (const width of [360,390,768,1440]) {
      const page=await browser.newPage({viewport:{width,height:930}});
      page.setDefaultTimeout(12000);
      const unexpected=[],requests=[],errors=[];
      let access=401, failed=0, operator="demo";
      let maskStats={bodyVisiblePercent:94.5,bodySentences:27,hiddenSentences:2,maskedSentences:1,hiddenTitles:3,
        previousVisiblePercent:12.3,previousHiddenSentences:12,previousHiddenTitles:2};
      const row={version:"isolated-v1",id:"pay:demo",customer:"회원 · 0000",orderId:"DEMO-0001",master:"윤달",service:"인생의 책",
        paidAt:"2026-12-20T03:00:00.000Z",amount:null,method:"단건 결제",payment:"결제 완료",generation:"생성 완료",
        storage:"저장 완료",access:"열람 가능",viewed:"열람 여부 미확인",review:"미검수",issues:["결과 연결 누락"],
        resultId:"demo",product:"life-book",source:"life-book"};
      const detail={...row,canMarkReviewed:false,canMarkRecovered:false,input:[],options:[],notes:[],timeline:[],checks:[{title:"첫 장",status:"정상",issues:[]}],
        chapters:[{title:"첫 장",paragraphs:["[가림]님의 상담을 시작합니다.","약속을 잡고 나서 그날의 일정을 한 번 더 확인하는 편인가요? 계획을 세밀하게 다듬을수록 마음이 편안해질 수 있어요. 이번 주에는 일정 사이에 **잠깐의 여유**도 남겨 보세요."]}],
        actions:[{id:"link",label:"결과 연결 복구",impact:"구매 당시 상담 신청에 같은 계정의 저장 결과 번호를 연결합니다. 본문과 결제 내역은 유지됩니다."}],
        customerUrl:"https://code-destiny.com/records/view/?source=life-book&id=demo",mailPreview:"상담 결과를 다시 확인하실 수 있어요. 구매하신 계정으로 로그인한 뒤 아래 링크를 열어 주세요.\n\nhttps://code-destiny.com/records/view/?source=life-book&id=demo",sendAllowed:false};
      page.on("pageerror",e=>errors.push(e.message));
      await page.route("**/*",route=>{
        const req=route.request(), url=new URL(req.url());
        const {pathname}=url;
        if(url.origin==="http://localhost"){
          if(["/admin/result-review/","/admin/audit/","/admin/result-review/recovery/","/admin/login/","/admin/settings/"].includes(pathname)) return route.fulfill({contentType:"text/html",body:
            '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body><div id="app"></div><script src="/bundle.js"></script></body></html>'});
          if(/^\/images\/(?:service-introductions|master-profiles\/avatars|home\/illustrated)\/[a-z0-9-]+\.webp$/.test(pathname)) return route.fulfill({
            contentType:"image/webp",body:fs.readFileSync("public"+pathname)});
          if(pathname==="/api/admin/entry/password" && req.method()==="POST") {
            access=200;
            return route.fulfill({json:{adminToken:"x".repeat(20)+"."+"a".repeat(64)}});
          }
          if(pathname==="/bundle.js") return route.fulfill({contentType:"text/javascript; charset=utf-8",body:bundle.outputFiles.find(f=>f.path.endsWith(".js")).text});
          if(pathname==="/") return route.fulfill({contentType:"text/html",body:
            '<!doctype html><meta name="viewport" content="width=device-width"><script src="/cd-screen.js" data-operator="1"></script><h1 style="margin-top:180px" data-cd-copy="home.hero.title">오늘의 운세</h1>'});
          if(["/cd-screen.js","/cd-screen-editor.mjs"].includes(pathname)) return route.fulfill({contentType:"text/javascript",body:fs.readFileSync("public"+pathname)});
          if(pathname==="/api/admin/cms/live/draft" && req.method()==="POST") return route.fulfill({json:{release:0,revision:1,published:{},draft:{},history:[]}});
          if(pathname==="/api/admin/cms/live") return route.fulfill({json:{registry:{"home.hero.title":{type:"text",base:"오늘의 운세",label:"제목",page:"/"}},release:0,revision:0,published:{},draft:{},history:[]}});
          if(pathname==="/api/cms/live") return route.fulfill({json:{release:0,entries:{}}});
          if(pathname==="/api/admin/session/audit")return route.fulfill({json:{items:[]}});
          if(pathname==="/api/admin/session") return access===401 ? route.fulfill({status:401,json:{}}) :
            route.fulfill({json:{ok:true,userId:operator,permissions:access===403 ? ["admin.access"] :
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
            if(action==="purchase" && url.searchParams.get("id")===row.id && req.method()==="GET") {
              if(detail.maskReview==="available" && url.searchParams.get("maskReview")==="1") {
                return route.fulfill({json:{...detail,reason:null,maskReview:"partial",hiddenSentences:5,maskStats,
                  canMarkReviewed:false,canMarkRecovered:false}});
              }
              return route.fulfill({json:detail.reason ? {...detail,chapters:null} : detail});
            }
            if(["review","recover","notify"].includes(action))assert.equal(body?.version,detail.version);
            if(action==="review" && body?.id===row.id){
              if(body.note==="다른 검수자가 변경") {
                detail.version+="-newer";
                return route.fulfill({status:409,json:{}});
              }
              if(body.note==="입력 거부 예시") return route.fulfill({status:400,json:{}});
              detail.review=body.status;
              detail.version+="-review";
              detail.sendAllowed=body.status==="복구 완료" && detail.canMarkRecovered;
              detail.notes.push({at:row.paidAt,text:body.note});
              return route.fulfill({json:{ok:true}});
            }
            if(action==="recover" && body?.confirm && body.action==="link"){
              detail.version+="-recovered";
              detail.actions=[];detail.issues=[];detail.review="추가 확인 필요";
              detail.canMarkReviewed=true; detail.canMarkRecovered=true;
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
        if (width<1024 && name!=="login") {
          assert.ok(await page.evaluate(()=>{
            const main=document.querySelector(".cd-adm-content");
            const bar=document.querySelector(".cd-adm-ops-tabs");
            return main.scrollWidth<=main.clientWidth && (!bar.offsetHeight || (bar.getBoundingClientRect().top>=main.getBoundingClientRect().bottom &&
              [...bar.children].every(a=>a.offsetHeight>=44 && a.offsetWidth>=44)));
          }),name+" mobile bar overlaps content");
        }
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
        assert.equal(await page.getByRole("button",{name:/화면 편집/}).count(),0);
        access=200; failed=500;
        await click("다시 시도");
        await page.getByText("결과를 불러오는 중 문제가 발생했습니다.").waitFor();
        failed=0;
        await click("다시 시도");
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.getByText("고객 열람 기록",{exact:true}).waitFor();
        await capture("purchases");
        const tools=page.getByRole("navigation",{name:"운영 바로가기"});
        if(width<1024) {
          assert.deepEqual(await tools.locator("a,button").allTextContents(),["홈","화면 편집","검수함","복구"]);
          assert.equal(await tools.locator('[aria-current="page"]').textContent(),"검수함");
          assert.equal(await tools.getByRole("button",{name:"화면 편집"}).count(),1);
          await click("메뉴 열기");
          await page.getByRole("navigation",{name:"관리자 메뉴"}).getByText("퀘스트 게시판").first().waitFor();
          await click("메뉴 닫기");
        } else assert.equal(await tools.count(),0);
        if (width===390 || width===1440) {
          const open=async()=>{
            await page.getByRole("button",{name:width===390?"화면 편집":"실시간 화면 편집",exact:true}).click();
            const editor=page.frameLocator('iframe[data-cd-workspace]');
            await editor.locator('#cd-editor-host nav').waitFor();
            assert.equal(await page.locator('iframe[data-cd-workspace]').evaluate(el=>el.clientWidth),width);
            return editor;
          };
          const editor=await open();
          await editor.locator("h1").click();
          await editor.locator("#cd-editor-host textarea").fill("확인할 문구");
          await editor.getByRole("button",{name:"변경 취소",exact:true}).click();
          const exit=editor.getByRole("button",{name:"편집 종료",exact:true});
          if(!await exit.isVisible()) await editor.getByRole("button",{name:"도구",exact:true}).click();
          await exit.click();
          const closed=()=>page.locator('iframe[data-cd-workspace]').waitFor({state:'detached'});
          await closed();
          await open();
          await page.evaluate(()=>window.dispatchEvent(new StorageEvent('storage',{key:'cd-operator-logout'})));
          await closed();
          await open();
          operator="other";
          await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
          await closed();
          operator="demo";
        }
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
        await frame.locator('[data-reading-appearance="lifeBook"] strong').waitFor();
        assert.equal(await frame.locator("script,a,form").count(),0);
        assert.equal(await frame.locator('[data-consultation-illustration="lifeBook"]').count(),1);
        assert.ok(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await capture("reading");
        if (width===390) {
          const formats={"love-secret":"love","new-year":"newYear",karma:"karma",astrology:"astrology",vedic:"vedic",ziwei:"ziwei","sukuyo-compat":"sukuyo"};
          for (const [source,appearance] of Object.entries(formats)) {
            detail.product=null;
            detail.source=source;
            const wait=page.waitForEvent("framenavigated",{predicate:f=>f.url()==="about:srcdoc"});
            await click("복구 상태 다시 확인");
            const rendered=await wait;
            assert.equal(await rendered.locator("[data-reading-appearance] strong").textContent(),"잠깐의 여유");
            assert.equal(await rendered.locator("[data-reading-appearance]").getAttribute("data-reading-appearance"),appearance);
            assert.equal(await rendered.locator("script,a,form").count(),0);
            assert.ok(await rendered.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),source);
          }
          detail.product=row.product;
          detail.source=row.source;
        }
        await click("챕터별 검수");
        await page.getByText("전체 1개 항목 중 1개 정상").waitFor();
        const chapter=page.waitForEvent("framenavigated",{predicate:f=>f.url()==="about:srcdoc"});
        await page.getByText("이 장 읽기").click();
        assert.equal(await (await chapter).locator("h2").textContent(),"첫 장");
        await click("검수 상태와 메모 남기기");
        await capture("notes");
        assert.ok(await page.getByRole("option",{name:"복구 완료",exact:true}).evaluate(el=>el.disabled));
        assert.ok(await page.getByRole("option",{name:"검수 완료",exact:true}).evaluate(el=>el.disabled));
        await page.getByLabel("검수 상태").selectOption("추가 확인 필요");
        await page.getByRole("textbox").fill("입력 거부 예시");
        if (width<1024) {
          assert.equal(await tools.isVisible(),false);
          await page.keyboard.press("Tab");
          const button=await page.getByRole("button",{name:"검수 내용 저장"}).boundingBox();
          const bottom=await tools.boundingBox();
          assert.ok(button.y+button.height<=bottom.y);
        }
        await click("검수 내용 저장");
        await page.getByText(/메모에서 개인정보와 링크/).waitFor();
        assert.equal(await page.getByRole("textbox").inputValue(),"입력 거부 예시");
        await page.getByRole("textbox").fill("다른 검수자가 변경");
        await click("검수 내용 저장");
        await page.getByText(/처리 상태가 변경되었습니다/).waitFor();
        assert.ok(await page.getByRole("button",{name:"검수 내용 저장"}).isDisabled());
        await click("상태 다시 확인");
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
        assert.equal(await page.getByRole("button",{name:"안내 이메일 발송"}).count(),0);
        await click("저장된 결과 다시 읽기");
        await page.getByText(/고객에게 제공된 장/).waitFor();
        await click("관리자 메모");
        await page.getByLabel("검수 상태").selectOption("복구 완료");
        await click("검수 내용 저장");
        await click("고객 안내 확인");
        await capture("notice");
        await click("안내 이메일 발송");
        await capture("notify");
        await click("취소");
        detail.customerUrl="https://code-destiny.com/admin/result-review/";
        detail.reason="privacy";
        await click("복구 상태 다시 확인");
        await page.getByText(/고객용 열람 경로를 확인할 수 없어/).waitFor();
        assert.equal(await page.getByRole("button",{name:"안내 이메일 발송"}).count(),0);
        await click("고객 화면으로 보기");
        await page.getByText(/개인정보를 안전하게 가릴 수 없어.*별도 마스킹 검토/).waitFor();
        assert.equal(await page.locator('main.cd-review[translate=no][lang=ko]').count(),1);
        detail.maskReview="available";
        await click("복구 상태 다시 확인");
        await page.getByRole("button",{name:"문장별로 다시 검토하기"}).waitFor();
        assert.equal(page.frames().filter(f=>f.url()==="about:srcdoc").length,0);
        await click("문장별로 다시 검토하기");
        const privacy=page.getByLabel("개인정보 보호",{exact:true});
        await privacy.getByText("본문 표시 94.5%").waitFor();
        await privacy.getByText("전체 본문 27문장").waitFor();
        assert.deepEqual(await privacy.getByRole("listitem").allTextContents(),
          ["완전히 가린 문장 2개","일부만 가린 문장 1개","숨긴 제목 3개"]);
        const compare=privacy.getByText("이전 표시와 비교",{exact:true});
        const proportion=privacy.getByText("이전 표시 12.3% · 현재 표시 94.5%");
        assert.equal(await proportion.isVisible(),false);
        await compare.click();
        await proportion.waitFor();
        await privacy.getByText("이전 가림 본문 12개 · 제목 2개").waitFor();
        await capture("mask-comparison");
        if (!page.frames().some(f=>f.url()==="about:srcdoc")) await page.waitForEvent("framenavigated",{predicate:f=>f.url()==="about:srcdoc"});
        await page.frames().find(f=>f.url()==="about:srcdoc").getByText(/약속을 잡고/).first().waitFor();
        const checkCompletionBlocked=async()=>{
          await click("관리자 메모");
          for(const name of ["검수 완료","복구 완료"]) {
            assert.ok(await page.getByRole("option",{name,exact:true}).evaluate(el=>el.disabled));
          }
          await click("고객 화면으로 보기");
        };
        await checkCompletionBlocked();
        maskStats={...maskStats,bodyVisiblePercent:92,previousVisiblePercent:0,previousHiddenSentences:0,previousHiddenTitles:0};
        await click("복구 상태 다시 확인");
        await privacy.getByText("본문 표시 92.0%").waitFor();
        await compare.click();
        await privacy.getByText("이전 표시 0.0% · 현재 표시 92.0%").waitFor();
        await privacy.getByText("이전 가림 본문 0개 · 제목 0개").waitFor();
        maskStats=undefined;
        await click("복구 상태 다시 확인");
        await privacy.getByText(/가린 문장 5개/).waitFor();
        assert.doesNotMatch(await privacy.textContent(),/%|undefined|NaN/);
        assert.equal(await compare.count(),0);
        await checkCompletionBlocked();
        detail.maskReview="held";
        await click("복구 상태 다시 확인");
        await privacy.getByText(/개인정보 담당자의 별도 검토/).waitFor();
        assert.equal(await privacy.locator("button,details").count(),0);
        assert.equal(page.frames().filter(f=>f.url()==="about:srcdoc").length,0);
        await checkCompletionBlocked();
        delete detail.maskReview;
        detail.reason="unavailable";
        detail.access="열람 가능";
        detail.storage="저장 완료";
        await click("복구 상태 다시 확인");
        await click("고객 화면으로 보기");
        await page.getByText(/고객 열람 권한과 결과 저장은 확인했습니다/).waitFor();
        assert.equal(page.frames().filter(f=>f.url()==="about:srcdoc").length,0);
        await click("구매 목록으로");
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        assert.ok(await page.getByRole("button",{name:/상세보기/}).evaluate(el=>el===document.activeElement));
        assert.deepEqual(requests.filter(r=>!["search","purchase"].includes(r.action)).map(r=>r.action),["review","review","review","recover","review"]);
        failed=401;
        await click("검색하기");
        await page.getByText("로그인 시간이 만료되었습니다. 다시 로그인해 주세요.").waitFor();
        assert.equal(await page.getByRole("searchbox").count(),0);
        failed=0;
        await click("다시 시도");
        await page.getByRole("button",{name:/상세보기/}).waitFor();
        assert.equal(await page.getByRole("searchbox").inputValue(),"");
        if (width<1024) {
          await tools.getByText("복구").click();
          await page.waitForURL(url=>url.pathname==="/admin/result-review/recovery/");
          await page.addStyleTag({content:styles});
          await page.getByRole("button",{name:/상세보기/}).waitFor();
          assert.equal(await tools.locator('[aria-current="page"]').textContent(),"복구");
          await capture("recovery-list");
          await page.goto("http://localhost/admin/audit/");
          await page.addStyleTag({content:styles});
          await tools.waitFor();
          assert.equal(await tools.locator('[aria-current="page"]').count(),0);
          await capture("audit");
        }
        for (const name of ["settings","login"]) {
          if(name==="settings") await page.goto("http://localhost/admin/settings/");
          else {
            access=401;
            await page.goto("http://localhost/admin/result-review/?id=synthetic-private-id");
            await click("다시 로그인");
            await page.waitForURL(url=>url.pathname==="/admin/login/");
            assert.equal(new URL(page.url()).searchParams.get("next"),"/admin/result-review/");
            assert.ok(!page.url().includes("synthetic-private-id"));
          }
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
