import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
const dir = path.dirname(fileURLToPath(import.meta.url));
const cache = path.resolve(dir, '../../../.tmp/tistory-moonlight-preview');
const origin = 'https://myblog0895.tistory.com';
const category = '/category/' + encodeURIComponent('사주 명리학 이론');
const routes = ['/', '/11', '/4', '/1', '/2', '/3', '/5', '/7', '/8', '/9', '/10', '/?page=2', '/category', category, '/search/' + encodeURIComponent('목')];
const key = route => Buffer.from(route).toString('base64url') + '.html';
if (process.argv.includes('--capture')) {
  await fs.mkdir(cache, { recursive: true });
  for (const route of routes) {
    const response = await fetch(origin + route);
    if (!response.ok) throw new Error(`Public page ${route}: ${response.status}`);
    const doc = new JSDOM(await response.text(), { url: origin + route }).window.document;
    const nativeScript = Array.from(doc.scripts).find(s => /\/images\/script\.js/.test(s.src));
    if (route === '/' && nativeScript) {
      const assetBase = new URL('.', nativeScript.src);
      await fs.writeFile(path.join(cache, 'script.js'), await (await fetch(nativeScript.src)).text());
      const icon = await fetch(new URL('ico_package.png', assetBase));
      await fs.writeFile(path.join(cache, 'ico_package.png'), Buffer.from(await icon.arrayBuffer()));
      const icon2 = await fetch(new URL('ico_package_2x.png', assetBase));
      await fs.writeFile(path.join(cache, 'ico_package_2x.png'), Buffer.from(await icon2.arrayBuffer()));
    }
    // Public content only. Never cache live sessions, config tokens or tracking scripts.
    doc.querySelectorAll('script,iframe,.revenue_unit_wrap,ins.adsbygoogle,#tistorytoolbarid,.toolbar_lb,.another_category').forEach(n => n.remove());
    // Preview cannot reproduce Tistory's logged-in toolbar; keep the public skin only.
    for (const child of [...doc.body.children]) if (!['wrap', 'acc-nav'].includes(child.id)) child.remove();
    doc.querySelectorAll('[data-tiara-action-name]').forEach(n => { for (const a of [...n.attributes]) if (a.name.startsWith('data-tiara')) n.removeAttribute(a.name); });
    doc.head.innerHTML = '<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>달빛 예화 · 승인 전 미리보기</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/images/moonlight.css">';
    doc.querySelectorAll('a[href]').forEach(a => { if (a.getAttribute('href').startsWith(origin)) a.setAttribute('href', a.getAttribute('href').slice(origin.length) || '/'); });
    doc.querySelectorAll('[src]').forEach(n => { if (n.getAttribute('src').startsWith('//')) n.setAttribute('src', 'https:' + n.getAttribute('src')); });
    await fs.writeFile(path.join(cache, key(route)), doc.documentElement.outerHTML);
  }
  console.log(`Captured ${routes.length} public pages without sessions, tracking scripts or live ads.`);
}
const mime = { '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.vtt': 'text/vtt', '.woff2': 'font/woff2' };
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname === '/style.css' || u.pathname.startsWith('/images/')) {
      const relative = u.pathname.slice(1);
      const fallback = ['images/script.js', 'images/ico_package.png', 'images/ico_package_2x.png'].includes(relative);
      const file = fallback ? path.join(cache, path.basename(relative)) : path.resolve(dir, relative);
      if (!file.startsWith(dir + path.sep) && !fallback) throw new Error('Invalid asset');
      res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      res.end(await fs.readFile(file));
      return;
    }
    const route = u.pathname + (u.searchParams.has('page') ? '?page=' + u.searchParams.get('page') : '');
    if (!routes.includes(route)) { res.writeHead(302, { Location: origin + req.url }); res.end(); return; }
    const doc = new JSDOM(await fs.readFile(path.join(cache, key(route)), 'utf8')).window.document;
    doc.body.classList.add('my-magazine');
    const brand = doc.querySelector('#header h1 a');
    brand.innerHTML = '달빛 예화<span class="my-brand-sub">꿀꿀 운세 · 명리 매거진</span>';
    brand.title = '코드 데스니티';
    doc.querySelector('#header h1').insertAdjacentHTML('afterend', '<nav class="my-top-nav" aria-label="매거진 바로가기"><a href="/4">처음 읽는 명리학</a><a href="/category">모든 이야기</a><a href="https://code-destiny.com/manse/">내 만세력 ↗</a></nav>');
    for (const [file, where] of [['home-before.html', 'afterbegin'], ['home-after.html', 'beforeend']]) {
      doc.querySelector('#content').insertAdjacentHTML(where, (await fs.readFile(path.join(dir, file), 'utf8')).replaceAll('./images/', '/images/'));
    }
    const jquery = doc.createElement('script'); jquery.src = 'https://t1.daumcdn.net/tistory_admin/lib/jquery/jquery-1.12.4.min.js'; doc.body.append(jquery);
    const native = doc.createElement('script'); native.src = '/images/script.js'; doc.body.append(native);
    const enhance = doc.createElement('script'); enhance.src = '/images/moonlight.js'; doc.body.append(enhance);
    const shim = doc.createElement('script'); shim.textContent = 'window.looseURIEncode=encodeURIComponent;'; doc.body.append(shim);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.end('<!doctype html>' + doc.documentElement.outerHTML);
  } catch (error) { res.statusCode = 500; res.end('Preview unavailable: ' + error.message); }
});
if (!process.argv.includes('--capture-only')) server.listen(4178, '127.0.0.1', () => console.log('Preview: http://127.0.0.1:4178/ (local only; live comments and ads do not run)'));
