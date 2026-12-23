import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';

// 디자인 시스템(app/components/ds) CSS 는 토큰만 쓴다. docs/plans/concept-consult/01-design-system.md 2.1절.
const ROOT = 'app/components/ds';
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : path.endsWith('.css') ? [path] : [];
});
const files = walk(ROOT);
const tokenSource = ['styles/theme-tokens.css', 'styles/ds/tokens.css', 'styles/brand-typography.css'].map((file) => readFileSync(file, 'utf8')).join('\n');
const defined = new Set([...tokenSource.matchAll(/(--[a-z][a-z0-9-]*)\s*:/g)].map((match) => match[1]));
const SPACING = /^(margin|padding|gap|row-gap|column-gap|inset)(-|$)/;
const ALLOWED_SPACE = /var\(--cd-(space-\d+|btn-pad(-lg)?)\)|env\([^)]*\)/g;

test('ds stylesheets exist and every one is a CSS module', () => {
  assert.ok(files.length > 0, 'no ds stylesheets found');
  for (const file of files) assert.match(file, /\.module\.css$/, `${file}: ds styles must be CSS modules`);
});

test('ds stylesheets use tokens only', () => {
  for (const file of files) {
    const root = postcss.parse(readFileSync(file, 'utf8'));
    const local = new Set();
    root.walkDecls(/^--/, (decl) => local.add(decl.prop));
    root.walkDecls((decl) => {
      const where = `${file}: ${decl.parent.selector || decl.parent.name} { ${decl.prop}: ${decl.value} }`;
      assert.ok(!decl.important, `${where} — !important`);
      assert.doesNotMatch(decl.value, /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i, `${where} — color literal`);
      assert.doesNotMatch(decl.value, /--(yn|moon)-/, `${where} — legacy token family`);
      for (const [, name] of decl.value.matchAll(/var\((--[a-z][a-z0-9-]*)/g)) {
        assert.ok(defined.has(name) || local.has(name), `${where} — ${name} is not defined in the token files`);
      }
      if (SPACING.test(decl.prop) && !decl.prop.startsWith('--')) {
        assert.doesNotMatch(decl.value.replace(ALLOWED_SPACE, ''), /\d(px|rem|em)\b/, `${where} — spacing literal`);
      }
      if (decl.prop === 'z-index') assert.match(decl.value, /^(var\(--cd-layer-[a-z]+\)|auto|0|1|-1)$/, `${where} — z-index must be a layer token`);
      if (decl.prop === 'transition' || decl.prop === 'transition-property') assert.doesNotMatch(decl.value, /\b(all|width|height|top|left|margin|padding)\b/, `${where} — animate transform/opacity/color only`);
    });
  }
});

test('night and toss themes define the same color names', () => {
  const root = postcss.parse(readFileSync('styles/ds/tokens.css', 'utf8'));
  const names = (selector) => {
    const set = new Set();
    root.walkRules(selector, (rule) => rule.walkDecls(/^--cd-/, (decl) => set.add(decl.prop)));
    return set;
  };
  const night = names('[data-cd-theme="night"]');
  const toss = names('[data-cd-theme="toss"]');
  for (const name of ['--cd-bg', '--cd-surface', '--cd-surface-2', '--cd-surface-quiet', '--cd-text', '--cd-text-muted', '--cd-primary', '--cd-primary-hover', '--cd-primary-ink', '--cd-accent-soft', '--cd-gold', '--cd-line', '--cd-line-strong', '--cd-focus-ring']) {
    assert.ok(night.has(name), `night theme is missing ${name}`);
    assert.ok(toss.has(name), `toss theme is missing ${name}`);
    assert.ok(defined.has(name), `${name} has no base definition`);
  }
});
