/** @jest-environment node */
import {jest} from "@jest/globals";
import {maskReviewEmail, publicReviewAuthor, reviewDayPillarLabel, REVIEW_AUTHOR_CONSENT_VERSION as VERSION} from "../../js/review-public-contract.mjs";

let rows = [];
const userId = "507f1f77bcf86cd799439011";
const owned = {userId,profileId:"mine",name:"내 프로필",birth:{year:1990,month:1,day:2,hour:12,minute:0,calType:"solar",timeUnknown:true},location:{lng:127,tz:"Asia/Seoul"}};
const matches = (doc, filter) => Object.entries(filter).every(([key,value]) => value && typeof value === "object" ? "$ne" in value ? doc[key] !== value.$ne : value.$in.includes(doc[key]) : doc[key] === value);
const query = value => ({select(){return this;},sort(){return this;},skip(){return this;},limit(){return this;},lean:async()=>value});
const create = jest.fn(async doc => {const result={...doc,_id:"507f1f77bcf86cd799439099"}; rows.push(result);return result;});
let routes;
beforeAll(async () => {
  await jest.unstable_mockModule("../../worker/lib/operator-mail.js", () => ({
    createReviewMail: () => ({ eventId: "mock-review" }), scheduleOperatorMail: async () => {},
  }));
  await jest.unstable_mockModule("../../worker/lib/db.js",()=>({connectDb:async()=>{},withMongoRetry:async(_env,op)=>op()}));
  await jest.unstable_mockModule("../../worker/lib/auth.js",()=>({requireUserFromRequest:async()=>({userId}),isAuthDbInfraError:()=>false}));
  await jest.unstable_mockModule("../../worker/lib/models.js",()=>({
    User:{find:filter=>query(filter._id.$in.includes(userId) ? [{_id:userId,email:"minji@example.com"}] : []),findById:()=>query({email:"minji@example.com",name:"private-name"})},
    ProfileCard:{find:filter=>query(matches(owned,filter)?[owned]:[]),findOne:filter=>query(matches(owned,filter)?owned:null)},
  }));
  await jest.unstable_mockModule("../../worker/lib/review-models.js",()=>({
    PUBLIC_REVIEW_STATUS:"approved",REVIEW_BODY_MAX_LENGTH:1000,REVIEW_TITLE_MAX_LENGTH:60,
    Review:{create,find:filter=>query(rows.filter(doc=>matches(doc,filter))),countDocuments:async filter=>rows.filter(doc=>matches(doc,filter)).length,
      aggregate:async pipeline=>{const counts=new Map(); for(const row of rows.filter(doc=>matches(doc,pipeline[0].$match)))counts.set(row.rating,(counts.get(row.rating)||0)+1);return [...counts].map(([rating,count])=>({_id:rating,count}));}},
  }));
  await jest.unstable_mockModule("../../worker/lib/review-eligibility.js",()=>({listReviewableProducts:async()=>[],findUsedReviewProduct:async()=>({featureKey:"tarot-year-fortune"}),resolveUsageVerification:()=>({isVerifiedPurchase:true,usageSource:"purchase"})}));
  ({handleReviewRoutes:routes}=await import("../../worker/routes/reviews.js"));
});
beforeEach(()=>{rows=[];create.mockClear();});
const get = async path => routes(new Request("https://mock.local/api/reviews"+path),{});
const post = async fields => routes(new Request("https://mock.local/api/reviews",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({productId:"tarot",rating:3,publicConsent:true,...fields})}),{});

test("마스킹은 도메인을 표시하되 전체 로컬파트·가상 이메일을 공개하지 않는다",()=>{
  expect(maskReviewEmail("minji@example.com")).toBe("mi***@example.com");
  expect(maskReviewEmail("ab@company.com")).toBe("a***@company.com");
  expect(maskReviewEmail("a@company.com")).toBe("***@company.com");
  expect(maskReviewEmail("kakao_123@social.code-destiny.local")).toBe("");
  expect(maskReviewEmail("bad")).toBe("");
  expect(reviewDayPillarLabel("甲子")).toBe("갑자일주");
  expect(reviewDayPillarLabel("甲丑")).toBe("");
  expect(publicReviewAuthor({publicAuthor:{maskedEmail:"raw@example.com",dayPillar:"甲子",consentVersion:VERSION}})).toEqual({authorName:"익명의 운세손님",dayPillar:""});
});

test("기존 일주 동의는 유지하고 도메인은 새 동의에서만 표시한다",()=>{
  const doc = {publicConsent:true, publicAuthor:{consentVersion:"masked-email-day-pillar-v1",dayPillar:"甲子"}};
  expect(publicReviewAuthor(doc,"eh***@naver.com")).toEqual({authorName:"eh***@***",dayPillar:"甲子"});
  doc.publicAuthor.consentVersion = VERSION;
  expect(publicReviewAuthor(doc,"eh***@naver.com")).toEqual({authorName:"eh***@naver.com",dayPillar:"甲子"});
  expect(publicReviewAuthor(doc,"ehraw@naver.com").authorName).toBe("익명의 운세손님");
});

test("선택한 본인 프로필의 일주는 서버에서 계산하고 원본 개인정보는 공개하지 않는다",async()=>{
  const eligibility = await (await get("/eligibility")).json();
  expect(eligibility.authorPreview.maskedEmail).toBe("mi***@example.com");
  const pillar=eligibility.authorPreview.profiles[0].dayPillar;
  expect(reviewDayPillarLabel(pillar)).not.toBe("");
  const response=await post({authorConsentVersion:VERSION,authorProfileId:"mine",dayPillar:"甲子",email:"forged@example.com"});
  expect(response.status).toBe(201);
  expect(rows[0].publicAuthor).toMatchObject({maskedEmail:"mi***@***",dayPillar:pillar,profileId:"mine",consentVersion:VERSION});
  rows[0].status="approved";
  const published=await (await get("")).json();
  expect(published.items[0]).toMatchObject({authorName:"mi***@example.com",dayPillar:pillar});
  const serialized=JSON.stringify(published);
  for(const secret of ["minji@example.com","private-name","1990","mine","forged@example.com"])expect(serialized).not.toContain(secret);
});

test("다른 계정 프로필로는 제출할 수 없고 프로필 없이도 이메일 표시로 제출한다",async()=>{
  expect((await post({authorConsentVersion:VERSION,authorProfileId:"someone-else"})).status).toBe(400);
  expect(create).not.toHaveBeenCalled();
  expect((await post({authorConsentVersion:VERSION})).status).toBe(201);
  expect(rows[0].publicAuthor.dayPillar).toBe("");
});

test("기존 공개 후기는 계정 이메일만 복구하고 일주 입력은 무시한다",async()=>{
  await post({authorProfileId:"mine",publicAuthor:{maskedEmail:"mi***@***",consentVersion:VERSION}});
  rows[0].status="approved";
  expect((await (await get("")).json()).items[0]).toMatchObject({authorName:"mi***@***",dayPillar:""});
});

test("승인·숨김·동의 철회는 캐시 없이 바로 다음 목록과 집계에 반영한다",async()=>{
  rows=[{_id:"one",productId:"tarot",rating:3,status:"pending",publicConsent:true,privacyHold:false}];
  expect((await (await get("")).json()).items).toHaveLength(0);
  rows[0].status="approved";
  const response=await get("");
  expect(response.headers.get("Cache-Control")).toContain("no-store");
  expect((await response.json()).items).toHaveLength(1);
  expect((await (await get("/summary")).json()).total).toBe(1);
  rows[0].publicConsent=false;
  expect((await (await get("")).json()).items).toHaveLength(0);
  expect((await (await get("/summary")).json()).total).toBe(0);
  rows[0].publicConsent=true;rows[0].status="hidden";
  expect((await (await get("")).json()).items).toHaveLength(0);
});

test("서비스와 상품 필터는 교집합이며 알 수 없는 서비스는 거부한다",async()=>{
  rows=["tarot","yeongnyangi"].map(productId=>({_id:productId,productId,rating:5,status:"approved",publicConsent:true}));
  expect((await (await get("?service=ggulggul")).json()).items.map(row=>row.productId)).toEqual(["tarot"]);
  expect((await (await get("?service=yeongnyangi&productId=tarot")).json()).items).toEqual([]);
  expect((await get("?service=unknown")).status).toBe(400);
  expect((await (await get("/summary?service=yeongnyangi")).json()).total).toBe(1);
});

test("과거 스냅샷이 남아도 삭제 계정·운영 등록 후기의 이메일은 익명이다",async()=>{
  const snapshot = {maskedEmail:"ab***@***",consentVersion:VERSION};
  rows = [{userId:"507f1f77bcf86cd799439019"}, {userId, createdByAdmin:true}, {userId, privacyHold:true}]
    .map((fields,i)=>({...fields,_id:String(i),productId:"tarot",rating:4,status:"approved",publicConsent:true,publicAuthor:snapshot}));
  const items = (await (await get("")).json()).items;
  expect(items).toHaveLength(2);
  expect(items.every(row=>row.authorName==="익명의 운세손님")).toBe(true);
});

test("등록된 세부 기능은 해당 소개 화면과 이미지로 연결하고 미등록 상품은 링크를 만들지 않는다",async()=>{
  rows=[{productId:"tarot",featureKey:"tarot-reunion-reading"}, {productId:"obsolete"}, {productId:"yeongnyangi"}, {productId:"yeongnyangi",featureKey:"yeongnyangi-vedic-salmon"}, {productId:"tarot",featureKey:"tarot-myeongri-three-card"}]
    .map((fields,i)=>({...fields,_id:String(i),rating:4,status:"approved",productName:"지난 상담"}));
  const {items}=await (await get("")).json();
  expect(items[0]).toMatchObject({productName:"재회운 타로",productHref:"/features/tarot-reunion/",productImage:expect.stringContaining("tarot-reunion")});
  expect(items[1]).toMatchObject({productName:"지난 상담",productHref:"",productImage:""});
  expect(items[2]).toMatchObject({productHref:"/yeongnyangi/",productImage:expect.stringContaining("yeongnyangi")});
  expect(items[3]).toMatchObject({productName:"영냥이 베다점 연어",productHref:"/yeongnyangi/fortune/?flow=legacy&product=vedic_salmon",productImage:expect.stringContaining("yeongnyangi-vedic")});
  expect(items[4].productHref).toBe("");
});
