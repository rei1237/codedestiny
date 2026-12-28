import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const text = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const copy = JSON.parse(text('public/i18n/ko/contentsHome.json')).contentsHome;
const page = text('app/contents/page.tsx');

test('콘텐츠 홈은 기존 경로와 있는 표지로만 연결하고 색인·사이트맵·전체 서비스 진입을 갖춘다', () => {
  assert.match(page, /buildSeoMetadata\(\{\s*path,/);
  assert.match(page, /const path = '\/contents';/);
  assert.equal((page.match(/<h1>/g) || []).length, 1);
  for (const route of ['entry-webtoon', 'recipes', 'moonlit-lotus/story', 'stories', 'world', 'music', 'music/guide', 'saju/free']) {
    assert.ok(page.includes(`'/${route}/'`) || page.includes(`"/${route}/"`), route);
    assert.ok(['page.tsx', 'page.jsx', 'page.js'].some(file => existsSync(new URL(`../../app/${route}/${file}`, import.meta.url))), route);
  }
  for (const image of page.match(/image: '[^']+'/g)) {
    assert.ok(existsSync(new URL('../../public' + image.slice(8, -1), import.meta.url)), image);
  }
  assert.match(text('scripts/generate-sitemap.mjs'), /\{ path: "\/contents", changefreq: "monthly", priority: 0\.7 \}/);
  assert.match(text('lib/catalog/services-directory.mjs'), new RegExp(`\\{ href: '/contents/', label: '${copy.title} — `));
});

test('문구는 한 파일에서 오고 브랜드 이름·가짜 수치를 직접 적지 않는다', () => {
  for (const key of page.match(/\bt\.[a-zA-Z]+/g)) assert.ok(Object.hasOwn(copy, key.slice(2)), key);
  assert.doesNotMatch(page.replace(/\/\/[^\n]*/g, ''), /[가-힣]/);
  const lines = Object.values(copy).flat().join('\n');
  assert.doesNotMatch(lines, /꿀꿀|조회|감상 중|[0-9][0-9,]*\s*명|누적|100%|무조건|보장/);
  assert.ok(copy.metaTitle.length >= 10 && copy.metaDescription.length >= 50 && copy.metaDescription.length <= 80);
});

test('이어 보기 줄은 이미 쓰이는 저장 키를 읽기만 한다', () => {
  const source = text('app/contents/ContentsContinue.tsx');
  const key = name => source.match(new RegExp(`${name} = '([^']+)'`))[1];
  assert.ok(text('app/stories/StoryReaderTools.tsx').includes(`LAST_EPISODE_KEY = '${key('NOVEL_LAST_EPISODE_KEY')}'`));
  assert.ok(text('app/music/_hooks/useMusicPlayer.ts').includes(`STORAGE_KEY = "${key('MUSIC_PLAYER_KEY')}"`));
  assert.doesNotMatch(source, /setItem|removeItem/);
  assert.match(source, /if \(!saved \|\| \(!episode && !saved\.music\)\) return null;/);
});
