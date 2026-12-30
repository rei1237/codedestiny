import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {PHONE_ART_WIDTH,phoneArtBytes} from '../service/vite-service.mjs';
const read=ref=>readFile(new URL('../../../public/'+ref,import.meta.url));

test('wide unruled art is narrowed to phone width in its own format',async()=>{
 for(const ref of ['images/career-style/yeoni-work-style.webp','images/consultation-webtoons/heukwol/report/cover.jpg']){
  const source=await read(ref),encoded=await phoneArtBytes(ref,source);
  const before=await sharp(source).metadata(),after=await sharp(encoded).metadata();
  assert.equal(after.width,PHONE_ART_WIDTH,ref);
  assert.equal(after.height,Math.round(before.height*PHONE_ART_WIDTH/before.width),ref);
  assert.deepEqual([after.format,after.hasAlpha],[before.format,before.hasAlpha],ref);
  assert.ok(encoded.length<source.length,ref);
  assert.deepEqual(await read(ref),source,ref);
 }
});

test('sheets, strips, share art and narrow art keep their original bytes',async()=>{
 for(const ref of [
  'fuctionassets/연이 캐릭터 스프라이트 시트.webp',
  'images/fortune-tea-house/hanbok-yeoni/listen.webp',
  'neo-operation-room/sprites/neo-talk-v1-1280.webp',
  'assets/yeongnyangi/original/walk-strip.webp',
  'assets/sharing/yeoni-letter-v1.webp',
  'assets/yeongnyangi/original/hero-480.webp'
 ]){
  const source=await read(ref);
  assert.equal(await phoneArtBytes(ref,source),source,ref);
 }
});
