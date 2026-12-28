import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const read = path => readFileSync(new URL('../../' + path, import.meta.url));
const studio = 'app/app/home-widget';
const android = 'apps/mobile/android/app/src/main';
const { masters, wishes } = JSON.parse(read(studio + '/wishes.json'));
const masterIds = ['yeoni', 'hanbi', 'yun', 'yeongnyangi', 'neo'];
const wishIds = ['wealth', 'love', 'relations', 'study', 'health'];
const ids = masterIds.flatMap(master => wishIds.map(wish => `wish-${master}-${wish}`));
const drawable = id => 'widget_talisman_' + id.replaceAll('-', '_');

test('각 마스터와 소망에 이름이 있고 25가지 조합의 두 줄 문구가 모두 다르다', () => {
  assert.deepEqual(masters.map(m => m.id).sort(), [...masterIds].sort());
  assert.deepEqual(wishes.map(w => w.id).sort(), [...wishIds].sort());
  for (const item of [...masters, ...wishes]) {
    assert.match(item.ko, /\S/, item.id);
    assert.match(item.en, /\S/, item.id);
  }
  const messages = new Map();
  for (const wish of wishes) {
    assert.match(wish.seal, /\S/, wish.id);
    assert.deepEqual(Object.keys(wish.blessings).sort(), [...masterIds].sort(), wish.id);
    for (const master of masterIds) {
      const id = `wish-${master}-${wish.id}`;
      const message = wish.blessings[master];
      assert.equal(typeof message, 'string', id);
      const lines = message.split('\n');
      assert.equal(lines.length, 2, id);
      for (const line of lines) assert.match(line, /\S/, id);
      const key = message.normalize('NFC').replace(/\s+/gu, '');
      assert.ok(!messages.has(key), `${id}와 ${messages.get(key)}의 문구가 같습니다`);
      messages.set(key, id);
    }
  }
});

test('Android가 25개 부적 ID를 허용하고 각각의 그림으로 연결한다', () => {
  const java = android + '/java/com/codedestiny/app';
  const policy = read(java + '/HomeWidgetPolicy.java').toString();
  const provider = read(java + '/HomeWidgetProvider.java').toString();
  const list = policy.match(/TALISMANS\s*=\s*Arrays\.asList\(([\s\S]*?)\);/);
  assert.ok(list, 'Android 부적 허용 목록');
  const allowed = Array.from(list[1].matchAll(/"(wish-[a-z-]+)"/g), match => match[1]);
  assert.deepEqual(allowed.sort(), [...ids].sort());
  const cases = provider.matchAll(/case\s+"(wish-[a-z-]+)"\s*:\s*return\s+R\.drawable\.(\w+);/g);
  const mappings = Array.from(cases, ([, id, resource]) => [id, resource]);
  assert.deepEqual(mappings.sort(), ids.map(id => [id, drawable(id)]).sort());
});

test('배경화면과 위젯의 실제 크기·해시를 검증하고 Android와 웹의 위젯 그림을 대조한다', async () => {
  const manifest = JSON.parse(read(studio + '/wish-assets.json'));
  assert.deepEqual(Object.keys(manifest).sort(), [...ids].sort());
  const seen = new Map();
  for (const id of ids) {
    for (const [kind, folder, width, height] of [
      ['wallpaper', 'wishes', 1080, 2160],
      ['widget', 'widget', 420, 540],
    ]) {
      const file = `public/assets/talismans/${folder}/${id}.webp`;
      const bytes = read(file);
      const metadata = await sharp(bytes).metadata();
      assert.equal(metadata.format, 'webp', file);
      assert.equal(metadata.width, width, file);
      assert.equal(metadata.height, height, file);
      const hash = createHash('sha256').update(bytes).digest('hex');
      assert.equal(hash, manifest[id][kind], file);
      assert.ok(!seen.has(hash), `${file}과 ${seen.get(hash)}의 그림이 같습니다`);
      seen.set(hash, file);
      if (kind === 'widget') {
        const packaged = read(`${android}/res/drawable-nodpi/${drawable(id)}.webp`);
        assert.ok(packaged.equals(bytes), `${id}의 Android와 웹 위젯 그림이 다릅니다`);
      }
    }
  }
});
