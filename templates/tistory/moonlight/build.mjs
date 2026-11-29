import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const original = process.argv[2];
if (!original) throw new Error('Usage: node build.mjs <original-skin-directory>');
const source = await fs.readFile(path.join(original, 'skin.html'), 'utf8');
const css = await fs.readFile(path.join(original, 'style.css'), 'utf8');
const before = await fs.readFile(path.join(dir, 'home-before.html'), 'utf8');
const after = await fs.readFile(path.join(dir, 'home-after.html'), 'utf8');
const brand = '<h1><a href="[##_blog_link_##]" title="[##_title_##]">달빛 예화<span class="my-brand-sub">꿀꿀 운세 · 명리 매거진</span></a></h1>\n<nav class="my-top-nav" aria-label="매거진 바로가기"><a href="/4">처음 읽는 명리학</a><a href="/category">모든 이야기</a><a href="https://code-destiny.com/manse/">내 만세력 ↗</a></nav>';
function once(text, from, to) {
  if (text.split(from).length !== 2) throw new Error(`Expected exactly one source anchor: ${from}`);
  return text.replace(from, to);
}
let skin = once(source, '<link rel="stylesheet" href="./style.css">', '<link rel="stylesheet" href="./style.css">\n  <link rel="stylesheet" href="./images/moonlight.css">');
skin = once(skin, 'class="<s_if_var_color-type>', 'class="my-magazine <s_if_var_color-type>');
skin = once(skin, '<h1><a href="[##_blog_link_##]">[##_title_##]</a></h1>', brand);
skin = once(skin, '<article id="content">', '<article id="content">\n' + before);
skin = once(skin, '</article>', after + '\n        </article>');
skin = once(skin, '<script src="./images/script.js"></script>', '<script src="./images/script.js"></script>\n    <script src="./images/moonlight.js" defer></script>');
// Allow user zoom; all other head tags and third-party verification remain untouched.
skin = once(skin, 'user-scalable=no, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, width=device-width', 'width=device-width, initial-scale=1.0');
const tokens = value => [...value.matchAll(/\[##_[\s\S]*?_##\]/g)].map(m => m[0]).sort();
if (JSON.stringify(tokens(source)) !== JSON.stringify(tokens(skin))) throw new Error('Tistory substitution tokens changed');
await fs.writeFile(path.join(dir, 'skin.html'), skin);
await fs.writeFile(path.join(dir, 'style.css'), css);
await fs.writeFile(path.join(dir, 'source-manifest.json'), JSON.stringify({
  blog: 'https://myblog0895.tistory.com/', skin: 'Poster', captured: '2026-11-29',
  sourceHtmlSha256: createHash('sha256').update(source).digest('hex'),
  sourceCssSha256: createHash('sha256').update(css).digest('hex'),
  tokenCount: tokens(source).length, deployment: 'awaiting-preview-approval',
  preservation: ['all Tistory substitution tokens', 'original CSS bytes', 'search', 'comments', 'categories', 'RSS', 'advertising placeholders', 'verification tags'],
  references: ['docs/design/character-references/yeoni-profile-v1.png', 'public/assets/yeongnyangi/original/hero-800.webp'],
  cover: 'New original illustration made with imagegen from identity references; desktop/mobile are crops of this one source.',
  video: 'lib/marketing/moonlight-video.mjs',
}, null, 2) + '\n');
console.log(`Prepared skin.html and unchanged style.css; all ${tokens(source).length} substitution tokens preserved.`);
