import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { formatReview, reviewStory, readExchanges } from './review-novel-story.mjs';
import { cast, conflicts, threads } from './lib/novel-story-rules.mjs';

const rules = { cast, conflicts, threads: [] };
const beat = (id, s, t) => ({ id, s, t });
const source = (...beats) => ({ episodes: [{ no: 'EP.01', title: '문 앞에서', beats }] });

test('복선 원장의 모든 항목에 심기, 상기, 회수 장면이 등록되어 있다', () => {
  const bible = readFileSync(new URL('../docs/webnovel_review/SAJU_SERIES_BIBLE.md', import.meta.url), 'utf8');
  const keys = [...bible.matchAll(/^\| (F\d{3}) \|/gm)].map(match => match[1]);
  const registered = threads.filter(([key]) => /^F\d{3}$/.test(key));
  assert.ok(keys.length > 0);
  assert.deepEqual(registered.map(([key]) => key), keys);
  for (const [key, , steps] of threads) assert.ok(steps.length >= 3, key);
});

test('현재 정본에서 초상, 시점, 회수 장면을 하나씩 뒤바꾸면 각각 검출한다', () => {
  const draft = JSON.parse(readFileSync(new URL('../content/novel/episodes.source.json', import.meta.url), 'utf8'));
  const report = reviewStory(draft);
  assert.deepEqual(report.issues, []);
  assert.equal(report.chapters.length, 73);
  const scenes = new Map(draft.episodes.flatMap(ep => ep.beats.map(b => [b.id, b])));
  scenes.get('ep-31:38').c.who = 'crow';
  scenes.get('ep-32:42').t = '해맞이 공연 당일 밤.';
  scenes.get('ep-32a:58').t = '아이가 등을 건넸다.';
  scenes.get('ep-50:57').t = '무성이 첫 소절을 뽑았다.';
  const findings = reviewStory(draft).issues;
  assert.deepEqual(findings.map(i => [i.type, i.id]).sort(), [
    ['cast', 'ep-31:38'], ['cue', 'ep-32:42'], ['cue', 'ep-32a:58'], ['cue', 'ep-50:57'],
  ]);
});

test('대사는 남아도 음정·답장·시간 정산·축가의 결과가 뒤집히면 잡는다', () => {
  const draft = JSON.parse(readFileSync(new URL('../content/novel/episodes.source.json', import.meta.url), 'utf8'));
  const edits = {
    'ep-07:54': '끝음이 올라갔다. 노래다.',
    'ep-16:61': '[ 꽃돼지 → 아기 토끼 00:01:00 ] [ 집까지 남은 빚 00:01:00 ]',
    'ep-28:47': '사진 옆에도 서운했어 옆에도 1이 남아 있었다.',
    'ep-53:50': '모카 씨가 랩을 했어요.',
  };
  for (const b of draft.episodes.flatMap(ep => ep.beats)) if (edits[b.id]) b.t = edits[b.id];
  assert.deepEqual(reviewStory(draft).issues.map(i => i.id).sort(), Object.keys(edits).sort());
});

test('재판관과 문지기를 분리한다. 등불 압수와 섬의 침묵은 다르다', () => {
  const draft = source(
    beat('1', 'n', '까마귀는 무성이었다.'),
    beat('2', 'crow', '나는 관록궁의 문지기다.'),
    beat('3', 'mu', '아무도 안 웃는 섬. 내가 만든 거야.'),
    beat('4', 'mu', '나는 관록궁의 문지기다. 내가 뺏은 건데.'),
    beat('5', 'n', '무성은 까마귀를 보았다.'),
    beat('6', 'n', '무성은 까마귀가 아니다.'),
    beat('7', 'n', '무성이 까마귀로 변했다.'),
  );
  assert.deepEqual(reviewStory(draft, rules).issues.map(x => x.id), ['1', '2', '3', '7']);
});

test('장면 ID의 숫자 대신 원고 순서를 쓰고 단서, 화자, 누락을 구분한다', () => {
  const draft = source(beat('a:10', 'moka', '박자.'), beat('a:2', 'mu', '노래.'));
  const threads = [['F', '화해', [['a:10', /박자/, 'moka'], ['a:2', /노래/, 'mu']]]];
  assert.deepEqual(reviewStory(draft, { ...rules, threads }).issues, []);
  draft.episodes[0].beats.reverse();
  assert.equal(reviewStory(draft, { ...rules, threads }).issues[0].type, 'order');
  draft.episodes[0].beats.pop();
  draft.episodes[0].beats[0].s = 'crow';
  assert.deepEqual(reviewStory(draft, { ...rules, threads }).issues.map(x => x.type), ['missing', 'cue']);
});

test('말투와 행동 근거, 문장부호가 다른 반복 대사를 검토 후보로 남긴다', () => {
  const draft = source(
    beat('a', 'moka', '꼬리는 원래 이래!'),
    beat('b', 'n', '모카가 꼬리를 흔들었다.'),
    beat('c', 'moka', '박자를 내가 먼저 짚을게.'),
    beat('d', 'yeon', '박자를 내가 먼저 짚을게!'),
    beat('e', 'sys', '박자를 내가 먼저 짚을게.'),
  );
  const report = reviewStory(draft, rules);
  assert.deepEqual(report.issues, []);
  assert.deepEqual(report.echoes[0].map(x => x.id), ['c', 'd']);
  assert.equal(report.characters[0].voiceHits, 2);
  assert.match(formatReview(report, { character: 'moka' }), /b \[n\] 모카가/);
  assert.match(formatReview(report), /a \[moka\] 꼬리/);
});

test('회차 말미의 긴 지문도 잡고, 회차 경계에서 반복 구절 탐색을 초기화한다', () => {
  const repeated = '연이는 대답하지 못했다. 두 눈을 꾹 감았다.';
  const draft = source(beat('1', 'mu', '안 돼.'), beat('2', 'moka', '내가 먼저 갈게.'),
    ...[3, 4, 5, 6, 7].map(i => beat(String(i), 'n', i === 3 || i === 7 ? repeated : '문이 열렸다.')));
  draft.episodes.push({ no: 'EP.02', beats: [beat('8', 'n', repeated)] });
  const report = reviewStory(draft, rules);
  assert.equal(report.chapters[0].after.id, '3');
  assert.equal(report.chapters[0].silences[0].length, 5);
  assert.equal(report.chapters[0].phrases.length, 1);
  assert.equal(report.chapters[1].phrases.length, 0);
  assert.match(formatReview(report, { episode: 'EP.01' }), /다음 화 첫 장면 · 8/);
});

test('현실 결말 뒤에 다른 분기의 첫 장면을 붙이지 않는다', () => {
  const episodes = ['EP.50', 'EP.51', 'EP.53', 'EP.51S', 'EP.53S'].map(no =>
    ({ no, beats: [beat(no, 'n', '봄이 왔다.')] }));
  const { chapters } = reviewStory({ episodes }, rules);
  assert.deepEqual(chapters[0].next.map(x => x.id), ['EP.51', 'EP.51S']);
  assert.deepEqual(chapters[2].next, []);
  assert.deepEqual(chapters[4].next, []);
});

test('중복 장면이나 본문이 없는 원고를 정상으로 보지 않는다', () => {
  const b = beat('a', 'n', '첫 문장');
  assert.throws(() => reviewStory(source(b, b), rules), /중복/);
  assert.throws(() => reviewStory(source({ ...b, t: ' ' }), rules), /비었습니다/);
});

test('CLI는 --check에서만 설정 충돌로 실패하며 JSON에 장면을 담는다', () => {
  const path = fileURLToPath(new URL('./review-novel-story.mjs', import.meta.url));
  const input = JSON.stringify(source(beat('a', 'n', '무성은 까마귀다.')));
  for (const check of [false, true]) {
    const run = spawnSync(process.execPath, [path, '--source', '-', '--json', ...(check ? ['--check'] : [])], { input, encoding: 'utf8' });
    assert.equal(run.status, Number(check), run.stderr);
    assert.equal(JSON.parse(run.stdout).issues[0].type, 'conflict');
  }
});

test('좌우에 잘못 남은 초상도 잡는다', () => {
  const draft = source({ ...beat('ep-31:5', 'n', '문이 열렸다.'), r: { who: 'crow' } },
    { ...beat('ep-09:4', 'crow', '개정한다.'), l: { who: 'mu' } });
  assert.deepEqual(reviewStory(draft, rules).issues.map(i => i.slot), ['r', 'l']);
});

test('문답은 두 사람 사이의 행동을 살리고, 다른 화자와 배경 전환에서 끊는다', () => {
  const draft = source(beat('1', 'mu', '기억해?'), beat('2', 'n', '꼬리가 떨렸다.'),
    beat('3', 'moka', '삼 초.'), beat('4', 'yeon', '응?'), beat('5', 'mu', '응.'),
    { ...beat('6', 'moka', '가자.'), bg: 'room' });
  assert.deepEqual(readExchanges(draft, '모카,무성').map(g => g.lines.map(b => b.id)), [['1', '2', '3']]);
  assert.throws(() => readExchanges(draft, 'moka,모카'));
  assert.throws(() => readExchanges(draft, 'moka,missing'));
});

test('짧은 지문이 겹치는 곳은 회차 재독 후보로만 표시한다', () => {
  const text = '문이 열렸다. 바람이 불었다. 모자가 날아갔다. 모두 뛰었다.';
  const draft = source(beat('1', 'n', text), beat('2', 'moka', text), beat('3', 'sys', text),
    beat('4', 'n', '길 하나를 사이에 두고 사람들로 가득 찬 가게들이 마주 보고 있었다. 비가 왔다. 셋은 뛰었다. 가게에 들어갔다.'));
  const report = reviewStory(draft, rules);
  assert.deepEqual(report.issues, []);
  assert.deepEqual(report.chapters[0].fragments.map(b => b.id), ['1']);
  assert.match(formatReview(report, { episode: 'EP.01' }), /짧은 지문/);
});

test('사진을 보내지 않거나 감탄사를 센 날이 달라지면 해당 장면을 찾는다', () => {
  const draft = JSON.parse(readFileSync(new URL('../content/novel/episodes.source.json', import.meta.url), 'utf8'));
  const scenes = new Map(draft.episodes.flatMap(ep => ep.beats.map(b => [b.id, b])));
  scenes.get('prologue:33').t = '사진만 저장했다.';
  scenes.get('ep-09:59').t = '오늘 감탄사 수와 같군.';
  assert.deepEqual(reviewStory(draft).issues.map(i => i.id).sort(), ['ep-09:59', 'prologue:33']);
});

test('결심처럼 보이는 감상보다 행동과 변화가 함께 있는 대목을 먼저 제시한다', () => {
  const draft = source(
    beat('a', 'mu', '안 돼.'), beat('b', 'moka', '갚기 힘들겠다.'),
    beat('c', 'n', '돌문이 안 열려요.'), beat('d', 'neo', '열쇠는?'),
    beat('e', 'moka', '하나 남았어.'), beat('f', 'n', '모카가 마지막 열쇠를 건넸다.'),
    beat('g', 'sys', '봉인 해제'), beat('h', 'neo', '문이 열린다!'));
  const result = reviewStory(draft, rules);
  const [window] = result.chapters[0].decisions;
  assert.equal(window.actor, 'moka');
  assert.deepEqual(window.leadIn.map(b => b.id), ['d', 'e']);
  assert.deepEqual([window.obstacle.id, window.choice.id, window.change.id, window.response.id], ['c', 'f', 'g', 'h']);
  const page = formatReview(result, { episode: 'EP.01' });
  assert.match(page, /행동 · 모카/);
  assert.match(page, /다른 인물의 반응 · h/);
  assert.equal(page.split('봉인 해제').length, 2);
});

test('배경과 분기, 먼 대사, 같은 인물의 독백은 갈등이나 상대의 반응으로 엮지 않는다', () => {
  for (const gap of [[{ bg: 'sea' }], [{ choice: [] }], [{}, {}, {}]]) {
    const draft = source(beat('a', 'neo', '안 돼.'),
      ...gap.map((extra, i) => ({ ...beat(String(i), 'n', '날이 밝았다.'), ...extra })),
      beat('b', 'moka', '내가 먼저 갈게.'), beat('c', 'moka', '갈 수 있어.'),
      { ...beat('d', 'neo', '어디로?'), bg: 'boat' });
    const [chapter] = reviewStory(draft, rules).chapters;
    assert.equal(chapter.obstacle, null);
    assert.equal(chapter.choice.id, 'b');
    assert.equal(chapter.after.id, 'c');
    assert.equal(chapter.decisions[0].response, null);
  }
});

test('16화에는 알을 두고 달린 행동과 아이에게 직접 시간을 건넨 결과가 함께 남는다', () => {
  const draft = JSON.parse(readFileSync(new URL('../content/novel/episodes.source.json', import.meta.url), 'utf8'));
  const chapter = reviewStory(draft).chapters.find(c => c.no === 'EP.16');
  assert.deepEqual([chapter.obstacle.id, chapter.choice.id, chapter.after.id], ['ep-16:57', 'ep-16:60', 'ep-16:61']);
  assert.equal(chapter.decisions[0].actor, 'yeon');
  assert.ok(chapter.decisions.some(d => d.choice.id === 'ep-16:48' && d.response.id === 'ep-16:49'));
});

test('인용 속 행동을 지문의 주어에게 돌리지 않고 실제 행위자의 대답까지 보여 준다', () => {
  const draft = source(
    beat('1', 'ln', '못 나가.'), beat('2', 'n', '“윤달이 열쇠를 건넸다.” 루나가 책을 읽었다.'),
    beat('3', 'n', '모카가 열쇠를 내밀었다.'), beat('4', 'mu', '왜 줘?'), beat('5', 'moka', '가져.'));
  const result = reviewStory(draft, rules);
  const [chapter] = result.chapters;
  assert.deepEqual(chapter.decisions.map(d => d.actor), ['moka']);
  assert.equal(chapter.decisions[0].reply.id, '5');
  assert.match(formatReview(result, { episode: 'EP.01' }), /이어진 대답 · 5/);
});
