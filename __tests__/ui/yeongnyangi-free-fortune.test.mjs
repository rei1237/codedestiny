import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';

const read=path=>readFileSync(path,'utf8');

test('room restores all sixteen anchovy fortunes without a provider call',()=>{
  const categories=JSON.parse(read('worker/yeongnyangi/fortune/free/categories.json'));
  assert.equal(categories.length,16);
  assert.equal(new Set(categories.map(item=>item.id)).size,16);
  const calculator=read('worker/yeongnyangi/fortune/free/readings.ts');
  assert.doesNotMatch(calculator,/createProvider|\.generate\(/);
  const service=read('worker/yeongnyangi/free-service.ts');
  assert.doesNotMatch(service,/CodeDestinyProvider|GEMINI|LLM/);
});

test('home keeps one clear Yeongnyangi consultation entry without a repeated free CTA',()=>{
  const shell=read('index.html');
  assert.doesNotMatch(shell,/class="cdh-free__more"/);
  // 2026-12-28: 홈 안 질문 카드가 빠져 하단 '질문하기' 하나만 영냥이 질문 상담을 연다.
  assert.equal((shell.match(/href="\/yeongnyangi\/fortune\/\?flow=question"/g)||[]).length,1);
  assert.match(shell,/data-nav-key="ask"[^>]*href="\/yeongnyangi\/fortune\/\?flow=question"/);
  assert.ok(existsSync('app/yeongnyangi/room/page.tsx'));
});

test('room keeps original artwork and restores its purple selection surface',()=>{
  const room=read('app/yeongnyangi/_home/Room.tsx');
  const presence=read('app/yeongnyangi/_home/RoomPresence.tsx');
  const free=read('app/yeongnyangi/_components/FreeFortune.tsx');
  const css=read('app/yeongnyangi/_home/free-fortune.css');
  assert.match(room,/id: 'daily', [^\n]*Panel: FreeFortune/);assert.match(room,/<RoomPresence\/>/);
  assert.match(presence,/src=\{asset\('room-1440'\)\}/);
  assert.match(presence,/asset\('room-780'\)/);assert.match(presence,/<PetMascot\s/);
  assert.match(free,/freeCategories\.map/);assert.match(free,/멸치 \$\{state\.unlockCost\?\?3\}마리 건네기/);assert.match(free,/3마리로 오늘의 16종/);
  assert.match(css,/#261834/);assert.match(css,/#7541ad/);assert.match(css,/#e9c78d/);
  for(const asset of ['anchovy.webp','reaction-anchovy.webp'])assert.ok(existsSync(`public/assets/yeongnyangi/fish/${asset}`),asset);
  assert.ok(existsSync('public/assets/yeongnyangi/original/expression-calm.webp'));
});
