// 로그인·가입 표면(2026-12-07 Phase 5 톤): 복귀 경로가 /yeongnyangi/ 아래면 영냥이 밤, 그 밖은 네오 다크.
// 부트 스크립트(스켈레톤용)와 셸(resolveAuthSpace)이 같은 판정을 하는지, 새 신호 없이 next·returnTo 만 읽는지 지킨다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';

const { resolveAuthSpace, AUTH_SPACE_BOOT_SCRIPT } = loadTsModule('app/components/auth/auth-space.ts');

function bootSpace(search) {
  const attrs = new Map();
  const documentElement = { setAttribute: (k, v) => attrs.set(k, v), removeAttribute: (k) => attrs.delete(k) };
  vm.runInNewContext(AUTH_SPACE_BOOT_SCRIPT, { location: { search }, document: { documentElement }, URL, URLSearchParams, String });
  return attrs.get('data-auth-space') || 'neo';
}

const CASES = [
  ['?next=%2Fyeongnyangi%2Flibrary%2F', 'yeongnyangi'],
  ['?next=%2Fyeongnyangi%2F', 'yeongnyangi'],
  ['?next=%2Fyeongnyangi', 'yeongnyangi'],
  ['?next=%2Fyeongnyangi%3Flang%3Den', 'yeongnyangi'],
  ['?returnTo=%2Fyeongnyangi%2Fresult%2F%3Fid%3D1&next=%2Fyeongnyangi%2Fresult%2F%3Fid%3D1', 'yeongnyangi'],
  ['?next=%2Fggulggul%2F', 'neo'],
  ['', 'neo'],
  ['?next=%2Fyeongnyangi-fake%2F', 'neo'],
  ['?next=%2F%2Fevil.com%2Fyeongnyangi%2F', 'neo'],
  ['?next=https%3A%2F%2Fevil.com%2Fyeongnyangi%2F', 'neo'],
  ['?returnTo=%2F%2Fevil.com&next=%2Fyeongnyangi%2F', 'yeongnyangi'],
  ['?returnTo=%2Fpoints%2F&next=%2Fyeongnyangi%2F', 'neo'],
  ['?next=%2Flogin%3Fnext%3D%2Fyeongnyangi%2F&redirect=%2Fyeongnyangi%2Flibrary%2F', 'yeongnyangi'],
  ['?next=%2Fyeongnyangi%2F..%2Fpoints%2F', 'neo'],
  ['?next=%2F%5Cyeongnyangi', 'neo'],
];

test('auth surface follows the existing return path only', () => {
  for (const [search, expected] of CASES) assert.equal(resolveAuthSpace(search), expected, search);
});

test('pre-paint boot script makes the same call as the shell', () => {
  for (const [search] of CASES) assert.equal(bootSpace(search), resolveAuthSpace(search), search);
  assert.doesNotMatch(AUTH_SPACE_BOOT_SCRIPT, /localStorage|sessionStorage|document\.cookie/);
});

test('both auth routes boot the surface before the skeleton and share the tokens', () => {
  for (const route of ['login', 'signup']) {
    assert.match(fs.readFileSync(`app/${route}/layout.tsx`, 'utf8'), /__html: AUTH_SPACE_BOOT_SCRIPT/, route);
    const skeleton = fs.readFileSync(`app/${route}/${route === 'login' ? 'Login' : 'Signup'}RouteClient.tsx`, 'utf8');
    assert.match(skeleton, /data-auth-space="boot"/, route);
    assert.match(skeleton, /auth-space\.css/, route);
  }
  const shell = fs.readFileSync('app/components/auth/AuthShell.tsx', 'utf8');
  assert.match(shell, /data-auth-space=\{space\}/);
  // 네오 다크는 기본값이다: 예전 리터럴과 같은 값이 토큰의 첫 블록에 남아 있다.
  const css = fs.readFileSync('app/components/auth/auth-space.css', 'utf8');
  const neo = css.slice(0, css.indexOf('[data-auth-space="yeongnyangi"]'));
  for (const value of ['#090b1a', '#12152b', '#7c5cbf', '#0a0818', '#d7c1ff']) assert.ok(neo.includes(value), value);
});
