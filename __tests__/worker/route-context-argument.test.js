/** @jest-environment node */
// 라우터가 Workers ctx 를 넘기는 핸들러는 그 자리를 인증으로 읽으면 안 된다.
// 2026-11-29 흑월 라우트가 세 번째 인자를 recoveryAuth 로 받아, 운영에서 ctx.userId(=undefined)로
// DB 를 조회해 prepare·start·result 가 전부 500 이었다(2026-12-24 실측). 같은 실수가 다른 서비스에 들어오지 않게 막는다.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const router = fs.readFileSync(path.join(root, 'worker/index.js'), 'utf8');

function handlerModules() {
  const map = new Map();
  for (const m of router.matchAll(/createLazyRouteHandler\("([^"]+)", \(\) => import\("[^"]+"\), "(handle[A-Za-z]+)"/g)) map.set(m[2], path.join(root, 'worker', m[1]));
  for (const m of router.matchAll(/^import \{([^}]*)\} from "(\.\/[^"]+\.js)";/gm)) {
    for (const name of m[1].split(',').map(n => n.trim().split(/\s+as\s+/).pop()).filter(n => /^handle[A-Za-z]+$/.test(n))) if (!map.has(name)) map.set(name, path.join(root, 'worker', m[2]));
  }
  return map;
}
function ctxHandlers() {
  const names = new Set();
  for (const m of router.matchAll(/runAiRouteWithSecurity\(request, env, "[^"]+", (handle[A-Za-z]+), ctx\)/g)) names.add(m[1]);
  for (const m of router.matchAll(/\b(handle[A-Za-z]+)\(request, env, ctx\)/g)) names.add(m[1]);
  names.delete("handler"); // runAiRouteWithSecurity 내부의 일반 호출 — 실제 핸들러는 첫 번째 정규식이 모은다.
  return [...names];
}
function exportedParams(source, name) {
  const m = source.match(new RegExp(`export\\s+(?:async\\s+)?function\\s+${name}\\s*\\(([^)]*)\\)`));
  return m ? m[1].split(',').map(p => p.trim().split('=')[0].trim()).filter(Boolean) : null;
}

const modules = handlerModules();
const handlers = ctxHandlers();

test('every handler the router hands ctx to resolves to a module (fail-closed)', () => {
  expect(handlers.filter(name => !modules.has(name))).toEqual([]);
});

test('the router hands ctx to lazily loaded service handlers (guard has something to bite on)', () => {
  expect(handlers).toEqual(expect.arrayContaining(['handleHeukwolRoutes', 'handleFortuneTeaHouseRoutes', 'handleNeoOperationRoomRoutes']));
  expect(handlers.length).toBeGreaterThanOrEqual(15);
});

test.each(handlers)('%s keeps its third argument as the router context, never an auth object', name => {
  const file = modules.get(name);
  const source = fs.readFileSync(file, 'utf8');
  const params = exportedParams(source, name);
  expect(params).not.toBeNull();
  if (params.length >= 3) expect(params[2]).not.toMatch(/auth|user|owner|identity/i);
  // 결제 뒤 서버 시작·복구가 사용자 권한을 이 진입점 세 번째 자리에 실으면 라우터 ctx 와 같은 자리를 다투게 된다.
  const ownerInThirdSlot = new RegExp(`[^A-Za-z]${name}\\([^;]*?,[^;]*?,\\s*\\{\\s*userId`);
  expect(source).not.toMatch(ownerInThirdSlot);
});
