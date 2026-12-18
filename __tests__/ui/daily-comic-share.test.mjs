import test from "node:test";
import assert from "node:assert/strict";
import { loadTsModule } from "../../scripts/lib/load-ts-module.mjs";

const { dailyShareUrl, validateDailyImage, renderDailyImage } = loadTsModule("components/fortune/scroll/daily-share-image.ts");
const { SIGN_PROFILES } = loadTsModule("lib/fortune/sign-profiles.ts");
const { sceneTitles, sceneArt } = loadTsModule("lib/fortune/today-scenes.ts");
const sample = { system: "saju", label: "사주", date: "2026-12-18", art: sceneArt("saju","steady"), caption: sceneTitles.saju[1], practice: "책상을 정리해 봐요." };

test("daily links only carry public destinations", () => {
  const root = "https://code-destiny.com";
  for (const tab of ["saju", "sukuyo", "vedic", "number"]) {
    assert.equal(dailyShareUrl(tab, "https://example.org/?birth=1999-01-01#me"), root + "/today/?tab=" + tab);
  }
  assert.equal(dailyShareUrl("tarot", "/today/?daily_cards=1,2,3"), root + "/today/#daily-tarot");
  const profiles = Object.values(SIGN_PROFILES);
  assert.equal(profiles.length, 24);
  for (const { id, kind } of profiles) {
    const path = "/fortune/today/" + id + "/";
    assert.equal(dailyShareUrl(kind, path + "?user=123#abc"), root + path);
  }
  for (const href of ["//example.org", "/fortune/today/me/", "/fortune/today/rat/"]) {
    assert.equal(dailyShareUrl("zodiac", href), root + "/fortune/today/");
  }
});

test("tomorrow links retain the period and public tab or sign only", () => {
  const root = "https://code-destiny.com";
  for (const tab of ["saju", "sukuyo", "vedic", "number"]) {
    const url = dailyShareUrl(tab, "/today/?birth=1999-01-01&time=1200#me", true);
    assert.equal(url, root + "/today/?period=tomorrow&tab=" + tab);
  }
  for (const { id, kind } of Object.values(SIGN_PROFILES)) {
    const path = "/fortune/tomorrow/" + id + "/";
    assert.equal(dailyShareUrl(kind, path + "?user=123#abc", true), root + path);
  }
  assert.equal(dailyShareUrl("animal", "/fortune/today/rat/?birth=19990101", true), root + "/fortune/tomorrow/rat/");
  assert.equal(dailyShareUrl("zodiac", "//example.org/fortune/tomorrow/leo/", true), root + "/fortune/tomorrow/");
  assert.equal(dailyShareUrl("tarot", "/today/?daily_cards=1,2,3", true), root + "/today/?period=tomorrow");
});

test("the share preview accepts local scenes and rejects unsafe text, dates and images", () => {
  for (const [key, [, caption]] of Object.entries(sceneTitles)) {
    assert.ok(validateDailyImage({ ...sample, art: sceneArt(key), caption }));
  }
  for (const extra of [{ caption: "010-1111-1111" }, { label: "my@example.com" }, { practice: "1999-07-03" },
    { date: "2026-12-18?name=user" }, { art: "/images/today/scenes/../private.webp" }, { art: "https://example.org/face.webp" }]) {
    assert.equal(validateDailyImage({ ...sample, ...extra }), false);
  }
});

test("both local PNGs include only public display fields and use full-bleed-safe bounds", async () => {
  const original = [globalThis.document, globalThis.Image];
  try {
    for (const story of [false, true]) {
      const lines = [];
      const canvas = {
        getContext: () => ({
          fillRect() {}, drawImage() {}, measureText: text => ({ width: text.length * 44 }),
          fillText: (value, x, y) => lines.push({ value, x, y }),
        }),
        toBlob: (cb, type) => cb(new Blob(["png"], { type })),
      };
      globalThis.document = { createElement: () => canvas };
      globalThis.Image = class { async decode() {} };
      const file = await renderDailyImage({ ...sample, birth: "1999-02-03", profile: "private" }, story);
      assert.equal(file.type, "image/png");
      assert.deepEqual([canvas.width, canvas.height], [1080, story ? 1920 : 1080]);
      assert.ok(lines.every(({ x, y }) => x === 540 && y > 0 && y < canvas.height));
      const text = lines.map(line => line.value).join(" ");
      assert.ok(text.includes(sample.caption));
      assert.ok(text.includes(sample.practice));
      assert.doesNotMatch(text, /1999|private/);
      lines.length = 0;
      const caption = "내일은 잠깐 쉬어 가며 마음의 여유를 함께 찾아봐요.";
      await renderDailyImage({ ...sample, tomorrow: true, caption, practice: caption }, story);
      assert.equal(lines.length, 4);
      assert.equal(lines.slice(1, 3).map(line => line.value).join(" "), caption);
      assert.ok(lines[1].y > (story ? 1005 : 697));
      assert.ok(lines[2].y < lines[3].y - 60);
    }
  } finally {
    [globalThis.document, globalThis.Image] = original;
  }
});
