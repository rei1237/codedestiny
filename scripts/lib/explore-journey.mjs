// 둘러보기(/ggulggul/services/) 화면을 브라우저로 볼 때 쓰는 공용 도구.
// 홈 안의 '모든 운세' 창을 걷어낸 뒤(2026-12-29) 운세를 모아 보는 화면은 둘러보기 하나다.
// 정적 셸은 public/ 에서, 둘러보기 같은 App Router 화면은 마지막으로 빌드한 dist/ 에서 읽는다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

export const EXPLORE_PATH = '/ggulggul/services/';
export const EXPLORE_CARDS = 'a[data-explore-service]';
export const EXPLORE_SEARCH = 'form[role="search"] input[type="search"]';
export const exploreCardSelector = (id) => `a[data-explore-service="${id}"]`;

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.mjs': 'application/javascript', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

/** 로컬 서버. 둘러보기 빌드가 없으면 빈 문서로 넘어가지 않고 여기서 멈춘다. */
export async function serveShellAndExplore({ root = process.cwd() } = {}) {
  const roots = [path.join(root, 'public'), path.join(root, 'dist')];
  if (!fs.existsSync(path.join(roots[1], 'ggulggul/services/index.html'))) {
    throw new Error('dist/ggulggul/services/index.html 이 없습니다. npm run build 뒤에 다시 실행하세요.');
  }
  const locate = (pathname) => {
    // 첫 화면 `/` 의 정본은 app/page.js 다. public/index.html 은 옛 셸 미러라 쓰지 않는다.
    const rel = '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname);
    for (const base of pathname === '/' ? [roots[1]] : roots) {
      const file = path.resolve(base, rel);
      if (file.startsWith(base + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) return file;
    }
    return null;
  };
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (pathname.startsWith('/api/')) {
      const me = pathname === '/api/auth/me';
      res.writeHead(me ? 200 : 401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(me ? { authenticated: false } : { ok: false, mock: true }));
      return;
    }
    const file = locate(pathname);
    if (!file) { res.writeHead(404); res.end('not found'); return; }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((resolve) => { server.closeAllConnections?.(); server.close(resolve); }) };
}

/** 둘러보기에 도착했고 카드가 실제로 그려졌는지 확인한다. */
export async function assertArrivesAtExplore(page, label = 'explore') {
  await page.waitForURL((url) => url.pathname === EXPLORE_PATH, { timeout: 15000 });
  await page.locator('main h1').waitFor({ state: 'visible', timeout: 15000 });
  assert.equal((await page.locator('main h1').innerText()).trim(), '둘러보기', `${label}: Explore heading`);
  await page.locator(EXPLORE_CARDS).first().waitFor({ state: 'visible', timeout: 15000 });
}

/** 검색어를 넣고 주소와 결과가 함께 바뀔 때까지 기다린다. 보이는 카드 id 를 돌려준다. */
export async function searchExplore(page, text) {
  const input = page.locator(EXPLORE_SEARCH);
  await input.fill(text);
  await page.waitForFunction((q) => (new URLSearchParams(location.search).get('q') || '') === q, text.trim(), { timeout: 15000 });
  let before = null;
  for (let i = 0; i < 20; i += 1) {
    const ids = await exploreCardIds(page);
    if (before && before.join() === ids.join()) return ids;
    before = ids;
    await page.waitForTimeout(150);
  }
  throw new Error(`explore results for "${text}" did not settle`);
}

export async function exploreCardIds(page) {
  return page.locator(`main ${EXPLORE_CARDS}`).evaluateAll((nodes) => nodes.filter((node) => node.getClientRects().length).map((node) => node.dataset.exploreService));
}
