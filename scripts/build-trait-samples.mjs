// 성향 프로필 2판의 고객용 문장 표본을 다시 만든다. 원고나 이음말을 고친 뒤 `node scripts/build-trait-samples.mjs` 로 돌린다.
// LLM 과 바깥 네트워크를 쓰지 않는다. 서양 차트는 실제 Swiss Ephemeris(플라시두스 하우스)로 계산하고, 천체력 파일은 로컬 루프백으로 먹인다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toNatalReadingChart } from '../worker/lib/astro-basic-deep-report.js';
import { getSwissWesternChart } from '../worker/lib/swiss-ephemeris.js';
import { traitResultParagraphs } from '../worker/lib/trait-profile/frame.js';
import { natalMansionFromBirth } from '../worker/lib/natal-mansion.js';
import { crossTraitProfileV2, sajuTraitProfileV2, sukuyoTraitProfileV2, tarotTraitProfileV2, vedicTraitProfileV2, westernTraitProfileV2, ziweiTraitProfileV2 } from '../worker/lib/trait-profile/index.js';
import { calculateVedicAiChart } from '../worker/lib/vedic-ai-chart.js';
import { calculateZiweiAiChart } from '../worker/lib/ziwei-ai-chart.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = path.join(root, 'docs/handoff/innate-temperament-2026-12-17/results');
const CHAPTERS = [['첫 장', ''], ['일', 'work'], ['사랑', 'love'], ['돈', 'money']];
const chapters = CHAPTERS.map(([id, topic]) => ({ id, topic }));
const body = (profile) => traitResultParagraphs(profile, chapters).filter((row) => row.paragraphs.length).flatMap(({ id, paragraphs }) => [`**${id}**`, '', ...paragraphs.flatMap((text) => [text, ''])]);

// 사주 표본은 머리말·명식·쓴 사실 줄을 그대로 두고, 고객 문장만 다시 쓴다.
const sajuFile = path.join(results, '2-1a-samples.md');
const [intro, ...people] = fs.readFileSync(sajuFile, 'utf8').replace(/\r\n/g, '\n').split(/^(?=## )/mu);
fs.writeFileSync(sajuFile, intro + people.map((section) => {
  const [year, month, day, hour = null] = /^명식 (.+?) (?:·|\()/mu.exec(section)[1].split(' ');
  const profile = sajuTraitProfileV2({ pillars: { year, month, day, hour }, timeUnknown: !hour });
  return `${section.slice(0, section.indexOf('**첫 장**'))}${body(profile).join('\n')}\n`;
}).join('').trimEnd() + '\n');

const PEOPLE = [
  ['1990-05-15', '10:30', '여성'], ['1987-05-17', '05:20', '남성'], ['1999-04-17', '01:20', '여성'], ['2001-01-23', '03:20', '남성'], ['1985-11-26', '', '여성'],
];
const server = http.createServer((req, res) => {
  const file = path.join(root, 'public/ephe', path.basename(new URL(req.url, 'http://localhost').pathname));
  if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': 'application/octet-stream', Connection: 'close' }).end(fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const env = { SWISS_EPHE_BASE_URL: `http://127.0.0.1:${server.address().port}/ephe/` };
const swiss = async (date, time, known) => {
  const [year, month, day] = date.split('-').map(Number), [hour, minute] = time.split(':').map(Number);
  return toNatalReadingChart(await getSwissWesternChart(env, { year, month, day, hour, minute, timezone: 9, lat: 37.5665, lon: 126.978 }, { localOnly: true }), known);
};
const out = { ziwei: [], western: [], vedic: [], sukuyo: [], cross: [] };
try {
  for (const [index, [date, time, gender]] of PEOPLE.entries()) {
    const title = `### ${index + 1}. ${date} ${time || '시각 모름'} 서울 ${gender} (양력)`;
    const star = ziweiTraitProfileV2(calculateZiweiAiChart({ birthDate: date, birthTime: time, birthTimeUnknown: !time, gender, birthPlace: '서울', calendarType: 'solar' }));
    const noon = await swiss(date, time || '12:00', !!time);
    const daySigns = time ? null : await Promise.all(['00:00', '23:59'].map((at) => swiss(date, at, false))).then(([a, b]) => Object.fromEntries(Object.keys(a.planets).map((name) => [name, [a.planets[name].sign.idx, b.planets[name].sign.idx]])));
    const sky = westernTraitProfileV2({ chart: noon, timeUnknown: !time, daySigns });
    const vedic = vedicTraitProfileV2(await calculateVedicAiChart(env, { birthInfo: { birthDate: date, birthTime: time, birthTimeUnknown: !time, birthPlace: { name: '서울', latitude: 37.5665, longitude: 126.978, timezone: 'Asia/Seoul' } } }));
    const mansion = sukuyoTraitProfileV2(natalMansionFromBirth({ birthDate: date, birthTime: time, birthTimeUnknown: !time }));
    const [year, month, day, hour = null] = /^명식 (.+?) (?:·|\()/mu.exec(people[index])[1].split(' ');
    const cross = crossTraitProfileV2([sajuTraitProfileV2({ pillars: { year, month, day, hour }, timeUnknown: !hour }), star, sky, vedic, mansion]);
    for (const [system, profile] of [['ziwei', star], ['western', sky], ['vedic', vedic], ['sukuyo', mansion], ['cross', cross]]) {
      if (!profile) throw new Error(`TRAIT_SAMPLE_UNAVAILABLE:${system}:${date}`);
      const agreed = profile.agreed ? `함께 가리키는 성향: ${profile.agreed.map((row) => `${row.label}(${row.support.join(', ')})`).join(' / ') || '없음'}` : '';
      out[system].push(title, '', ...(agreed ? [agreed, ''] : []), `계산된 사실: ${profile.facts.map((fact) => `${fact.label}(${fact.evidence})`).join(' / ')}`, '', ...body(profile));
    }
  }
} finally {
  server.close();
}
fs.writeFileSync(path.join(results, '2-1b-samples.md'), [
  '---', 'status: done', 'updated: 2026-12-17', 'next: "사용자가 문장을 읽고 고칠 곳을 알려 주면 worker/lib/trait-profile/kb/ 원고를 고치고 node scripts/build-trait-samples.mjs 로 다시 만든다"', '---', '',
  '# 2-1b 성향 프로필 2판: 자미두수와 서양 점성 고객용 문장, 체계마다 5명', '',
  '코드가 만든 문장 그대로다(LLM 없음, 손으로 고친 곳 없음). 첫 장·일·사랑·돈 네 장에 나눠 실은 모습이다. 모두 만들어 낸 출생 정보이고 출생지는 서울로 두었다. 5번은 태어난 시각을 모르는 경우다. 자미두수는 시각을 모르면 태어난 해로 정해지는 사실 하나만 남으므로 첫 장만 있다. 서양 차트는 저장소의 Swiss Ephemeris와 플라시두스 하우스로 계산했다.', '',
  '## 자미두수', '', ...out.ziwei, '## 서양 점성', '', ...out.western].join('\n').trimEnd() + '\n');
const SPREADS = [
  ['석 장: 요즘 나는 어떤 마음인가', [['C08', 0, '지금의 나'], ['P04', 1, '막고 있는 것'], ['W01', 0, '다음 걸음']]],
  ['다섯 장: 관계를 이어 갈까', [['S02', 0, '내 마음'], ['S14', 1, '상대의 마음'], ['S09', 0, '걸림돌'], ['S05', 1, '조언'], ['C02', 0, '흐름']]],
  ['일곱 장: 일을 옮길까', [['W12', 1, '지금의 나'], ['P10', 1, '지금 자리'], ['S08', 1, '두려움'], ['C04', 1, '바라는 것'], ['P07', 1, '준비'], ['M16', 1, '바뀌는 것'], ['M17', 0, '다음 문']]],
  ['한 장: 오늘의 나', [['M14', 0, '오늘']]],
  ['석 장: 사랑을 시작해도 될까', [['M18', 1, '나의 마음'], ['C13', 0, '나의 힘'], ['C10', 0, '다음 장면']]],
].map(([title, cards]) => [title, cards.map(([code, down, position]) => ({ code, orientation: down ? 'reversed' : 'upright', position }))]);
const tarot = SPREADS.flatMap(([title, cards], index) => {
  const profile = tarotTraitProfileV2({ cards });
  return [`### ${index + 1}. ${title}`, '', `뽑은 카드: ${cards.map((card) => `${card.position} ${card.code}${card.orientation === 'reversed' ? ' 역방향' : ''}`).join(' / ')}`, '', `계산된 사실: ${profile.facts.map((fact) => `${fact.label}(${fact.evidence})`).join(' / ')}`, '', ...body(profile)];
});
fs.writeFileSync(path.join(results, '2-1c-samples.md'), [
  '---', 'status: done', 'updated: 2026-12-17', 'next: "사용자가 문장을 읽고 고칠 곳을 알려 주면 worker/lib/trait-profile/kb/ 원고를 고치고 node scripts/build-trait-samples.mjs 로 다시 만든다"', '---', '',
  '# 2-1c 성향 프로필 2판: 베다·숙요·타로와 교차 일치 고객용 문장, 저마다 5명', '',
  '코드가 만든 문장 그대로다(LLM 없음, 손으로 고친 곳 없음). 첫 장·일·사랑·돈 네 장에 나눠 실은 모습이고, 근거가 다 쓰인 장은 비운다. 모두 만들어 낸 출생 정보와 카드이며 출생지는 서울로 두었다. 5번은 태어난 시각을 모르는 사람이다. 타로는 타고난 성격이 아니라 지금의 태도를 말한다.', '',
  '## 교차 일치(사주·자미·서양·베다·숙요)', '', ...out.cross, '## 베다', '', ...out.vedic, '## 숙요', '', ...out.sukuyo, '## 타로', '', ...tarot].join('\n').trimEnd() + '\n');
console.log(`trait-samples: ${people.length} saju, ${PEOPLE.length} ziwei, ${PEOPLE.length} western, vedic, sukuyo and cross, ${SPREADS.length} tarot`);
