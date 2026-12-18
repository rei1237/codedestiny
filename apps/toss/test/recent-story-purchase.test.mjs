import test from 'node:test';
import assert from 'node:assert/strict';
import {findStoryReceipt,recentStoryPurchase} from '../src/recent-story-purchase.mjs';
import {ownsReviewReceipt} from '../src/review-scope.mjs';

const entry='/heukwol/?consult=1';
const paid={status:'PURCHASED',state:'COMPLETED',href:'/heukwol/?result=previous',createdAt:'2026-11-01'};
test('story resume prioritizes the most recent unfinished order and preserves its receipt URL',async()=>{
  const purchases=[paid,
    {...paid,state:'PENDING',href:'/heukwol/?result=old',createdAt:'2026-08-01'},
    {...paid,state:'UNASSIGNED',status:'PAYMENT_COMPLETED',href:'/heukwol/?consult=1&orderId=owned%2F42',createdAt:'2026-09-01'},
    {...paid,state:'GENERATION_FAILED',href:'/heukwol/?result=failed',createdAt:'2026-07-01'},
  ];
  for(const rows of [purchases,purchases.toReversed()]){
    const resume=recentStoryPurchase(rows,entry);
    assert.equal(resume.href,purchases[2].href);
    assert.equal(resume.label,'구매한 상담 이어보기');
    assert.equal(await ownsReviewReceipt(resume.href,async()=>({purchases:rows})),true);
    assert.equal(await ownsReviewReceipt(resume.href,async()=>({purchases:[]})),false);
  }
  assert.equal(recentStoryPurchase([paid],entry).label,'지난 상담 다시 보기');
  assert.equal(recentStoryPurchase([purchases[3]],entry).label,'상담 작성 상태 확인하기');
});

test('no receipt shortcut is created for unverifiable, external, refunded, or unrelated orders',()=>{
  const excluded=['/heukwol/','/heukwol/?result=','/heukwol/?consult=1','/heukwol/?result=a#evil','/heukwol-x/?result=other',
    '/fortune-tea-house/?orderId=other','/heukwol/../redirect/?result=test','//evil.tld/heukwol/?result=a','https://evil.tld/heukwol/?result=a'];
  assert.equal(recentStoryPurchase([null,{},...excluded.map(href=>({...paid,href})),
    ...['REFUNDED','ACCESS_REVIEW','READ_FAILED'].map(state=>({...paid,state})),
    {...paid,status:'PENDING'}],entry),null);
  assert.equal(recentStoryPurchase([paid],undefined),null);
  assert.equal(recentStoryPurchase(null,entry),null);
});

test('reviewed consultation URLs also include result subpages and session keys',()=>{
  for(const [path,href] of [
    ['/new-year-ai-consultation/','/new-year-ai-consultation/?sid=one'],
    ['/love-secret-ai/','/love-secret-ai/result/?resultId=two'],
    ['/fortune-tea-house/','/fortune-tea-house/?session=three&counsel=letter'],
  ])assert.equal(recentStoryPurchase([{...paid,href}],path).href,href);
});

test('a previous receipt remains reachable on another page and review failures block a fresh checkout',async()=>{
  const feature='heukwol-warning-consultation';
  const queue=[{purchases:[],nextCursor:'second'},{purchases:[paid],nextCursor:'unused'}];
  const cursors=[];
  const previous=await findStoryReceipt(entry,feature,async cursor=>{cursors.push(cursor);return queue.shift();});
  assert.equal(previous.href,paid.href);
  assert.deepEqual(cursors,[null,'second']);
  for(const state of ['READ_FAILED','ACCESS_REVIEW']){
    const read=async()=>({purchases:[{...paid,featureKey:feature,state,href:null}]});
    await assert.rejects(findStoryReceipt(entry,feature,read),/REVIEW_REQUIRED/);
    assert.equal(await findStoryReceipt(entry,'other',read),null);
  }
  await assert.rejects(findStoryReceipt(entry,feature,async()=>({purchases:[],nextCursor:'loop'})),/INVALID_CURSOR/);
});

test('the life fortune report and the life book share a path but have separate purchases',async()=>{
  const book={...paid,href:'/life-book-ai/result/?attemptId=book',featureKey:'life-book-ai-consultation'};
  const fortune={...paid,href:'/life-book-ai/result/?attemptId=other',featureKey:'life-fortune-ai-consultation'};
  const read=async()=>({purchases:[fortune,book]});
  assert.equal((await findStoryReceipt('/life-book-ai/',book.featureKey,read)).href,book.href);
});
