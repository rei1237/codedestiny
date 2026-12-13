import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { initialStyles, optimizeNextHomeStyles } from '../../scripts/optimize-next-home-styles.mjs';

test('critical home styles retain matching states, module interactions and Unicode font subsets', () => {
  const source = [
    '.home_page__123{color:navy}',
    '.home_dialog__456{color:plum}',
    '.md\\:grid:hover{display:grid}',
    ':where(.other,p){font-size:16px}',
    '.entirely-unused{color:red}',
    '@media(min-width:900px){.absent{display:none}}',
    '@font-face{font-family:display;src:url(ordinary.woff2);unicode-range:U+AC00-D7A3}',
    '@font-face{font-family:display;src:url(other.woff2);unicode-range:U+0400-04FF}',
    '@keyframes fade{from{opacity:0}to{opacity:1}}',
  ].join('');
  const output = initialStyles(source, new Set(['home_page__123','home_*','md:grid']), ['달'.codePointAt(0)]);
  assert.match(output, /home_dialog__456/);
  assert.ok(output.includes('.md\\:grid:hover'));
  assert.ok(output.includes(':where(.other,p)'));
  assert.match(output, /ordinary\.woff2/);
  assert.match(output, /@keyframes fade/);
  assert.doesNotMatch(output, /entirely-unused|\.absent|other\.woff2/);
});

test('home export leaves original sheets dormant and styles the first-visit consent banner', t => {
  const root = mkdtempSync(path.join(tmpdir(), 'next-home-styles-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['yeongnyangi', '_next/static/css', 'assets/fonts/home']) mkdirSync(path.join(root, dir), { recursive: true });
  const cssPath = '/_next/static/css/abc.css';
  const original = '<link rel="stylesheet" href="' + cssPath + '" data-precedence="next"/>';
  const html = '<html><head>' + original + '</head><body><main class="home">오늘</main></body></html>';
  writeFileSync(path.join(root, cssPath), '.home{color:#111}.AnalyticsConsent_banner__abc{position:fixed}.unused{color:red}');
  for (const route of ['index.html', 'yeongnyangi/index.html']) writeFileSync(path.join(root, route), html);
  writeFileSync(path.join(root, 'assets/fonts/home/entry.css'), "@font-face{font-family:CodeDestinyRounded;font-style:normal;font-weight:400;font-display:swap;src:url(/assets/fonts/home/entry-rounded-abc.woff2) format('woff2');unicode-range:U+AC00}@font-face{font-family:CodeDestinyBody;font-style:normal;font-weight:45 920;font-display:swap;src:url(/assets/fonts/home/entry-body-def.woff2) format('woff2');unicode-range:U+AC00}");
  writeFileSync(path.join(root, 'assets/fonts/home/yeongnyangi.css'), '');
  optimizeNextHomeStyles(root);
  const result = readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(result, /rel="stylesheet" media="print" disabled data-cd-home-deferred/, 'print media keeps dormant sheets behind the LCP image');
  assert.ok(result.includes('<noscript>' + original + '</noscript>'));
  const font = result.indexOf('<link rel="preload" as="font" type="font/woff2" crossorigin="" href="/assets/fonts/home/entry-rounded-abc.woff2"/>');
  assert.ok(font > -1 && font < result.indexOf('data-cd-home-critical'), 'the hero title font is requested before the blocking sheet, so it does not re-wrap the title late');
  assert.ok(result.includes('<link rel="preload" as="font" type="font/woff2" crossorigin="" href="/assets/fonts/home/entry-body-def.woff2"/>'), 'the hero body font is requested early too, so the claim does not re-wrap');
  assert.doesNotMatch(result + readFileSync(path.join(root, '_next/static', result.match(/src="\/_next\/static\/(home-styles-[^"]+)"/)[1]), 'utf8'), /moon-floral/, 'the night web home hides the floral background, so nothing fetches it');
  assert.doesNotMatch(result, /<script>/, 'no inline script in the hydrated head (React #418)');
  assert.doesNotMatch(readFileSync(path.join(root, 'yeongnyangi/index.html'), 'utf8'), /moon-floral|entry-rounded/);
  const href = result.match(/data-cd-home-critical href="([^"]+)"/)[1];
  assert.match(readFileSync(path.join(root, href), 'utf8'), /AnalyticsConsent_banner__abc\{position:fixed\}/);
  assert.doesNotMatch(readFileSync(path.join(root, href), 'utf8'), /\.unused\{/);
});

test('server-rendered popular TOP5 skeleton keeps its whole block and the glyphs of rows rendered after hydration', t => {
  const root = mkdtempSync(path.join(tmpdir(), 'next-home-pop5-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['yeongnyangi', '_next/static/css', 'assets/fonts/home']) mkdirSync(path.join(root, dir), { recursive: true });
  const cssPath = '/_next/static/css/def.css';
  const link = '<link rel="stylesheet" href="' + cssPath + '" data-precedence="next"/>';
  const page = body => '<html><head>' + link + '</head><body><main class="home">' + body + '</main></body></html>';
  writeFileSync(path.join(root, cssPath), [
    '.home{color:#111}.cd-pop5{min-height:1px}.cd-pop5__rank{color:gold}.cd-pop5__tag{color:plum}',
    '.cd-pop5:not([data-cd-pop5-state=ready]) .cd-pop5__title{font-family:system-ui}',
    '@font-face{font-family:CodeDestinyBody;src:url(tag.woff2);unicode-range:U+CD94}',
    '@font-face{font-family:CodeDestinySerifKR;src:url(serif-tag.woff2);unicode-range:U+CD94}',
  ].join(''));
  writeFileSync(path.join(root, 'index.html'), page('<section class="cd-pop5"><h2 class="cd-pop5__title">TOP</h2></section>'));
  writeFileSync(path.join(root, 'yeongnyangi/index.html'), page('달'));
  for (const name of ['entry', 'yeongnyangi']) writeFileSync(path.join(root, 'assets/fonts/home', name + '.css'), '');
  optimizeNextHomeStyles(root);
  const critical = name => {
    const href = readFileSync(path.join(root, name), 'utf8').match(/data-cd-home-critical href="([^"]+)"/)[1];
    return readFileSync(path.join(root, href), 'utf8');
  };
  const home = critical('index.html');
  assert.match(home, /.cd-pop5__rank{color:gold}/);
  assert.match(home, /.cd-pop5__tag{color:plum}/);
  assert.match(home, /:not\(\[data-cd-pop5-state=ready\]\) \.cd-pop5__title\{font-family:system-ui\}/,'skeleton title keeps a device font before hydration');
  assert.match(home, /tag.woff2/, '"추천" glyph range stays although the skeleton never shows it');
  assert.doesNotMatch(home, /serif-tag.woff2/, 'families the TOP5 never draws drop its late glyph ranges');
  assert.doesNotMatch(critical('yeongnyangi/index.html'), /cd-pop5|tag.woff2/);
});

test('public review letters drawn after hydration keep their star row and thumbnail rules in the first sheet', t => {
  // 2026-12-10: the trimmed first sheet dropped .cd-public-reviews__stars, so the preflight
  // svg{display:block} stacked the five stars vertically until the first tap loaded the full sheet.
  const root = mkdtempSync(path.join(tmpdir(), 'next-home-reviews-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['yeongnyangi', '_next/static/css', 'assets/fonts/home']) mkdirSync(path.join(root, dir), { recursive: true });
  const cssPath = '/_next/static/css/bee.css';
  const link = '<link rel="stylesheet" href="' + cssPath + '" data-precedence="next"/>';
  const page = body => '<html><head>' + link + '</head><body><main class="home">' + body + '</main></body></html>';
  writeFileSync(path.join(root, cssPath), [
    'svg{display:block}.home{color:#111}.cd-public-reviews{padding:1px}',
    '.cd-public-reviews__stars{display:inline-flex;gap:2px}.cd-public-reviews__rating{display:flex}',
    '.cd-review-feature img{width:90px}.cd-review-destination{display:inline-flex}',
  ].join(''));
  writeFileSync(path.join(root, 'index.html'), page('<section class="cd-public-reviews" data-service="ggulggul"><div data-review-content>후기</div></section>'));
  writeFileSync(path.join(root, 'yeongnyangi/index.html'), page('달'));
  for (const name of ['entry', 'yeongnyangi']) writeFileSync(path.join(root, 'assets/fonts/home', name + '.css'), '');
  optimizeNextHomeStyles(root);
  const critical = name => {
    const href = readFileSync(path.join(root, name), 'utf8').match(/data-cd-home-critical href="([^"]+)"/)[1];
    return readFileSync(path.join(root, href), 'utf8');
  };
  const home = critical('index.html');
  assert.match(home, /\.cd-public-reviews__stars\{display:inline-flex;gap:2px\}/, 'stars stay one horizontal row before the full sheet');
  assert.match(home, /\.cd-public-reviews__rating\{display:flex\}/);
  assert.match(home, /\.cd-review-feature img\{width:90px\}/);
  assert.match(home, /\.cd-review-destination\{display:inline-flex\}/);
  assert.doesNotMatch(critical('yeongnyangi/index.html'), /cd-public-reviews__stars/, 'pages without the review host do not carry its sheet');
});
