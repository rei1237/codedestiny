const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");

const read = file => readFileSync(resolve(__dirname, "../..", file), "utf8");
const hub = read("app/stories/page.tsx");
const novel = read("lib/stories/vn/index.ts");
const characters = Object.fromEntries(
  [...hub.matchAll(/key: "([^"]+)", role: "([^"]+)"/g)].map(([, id, role]) => [id, role]),
);
const loglines = Object.fromEntries(
  [...novel.matchAll(/^  "?(prologue|ep-[\da-z]+)"?: "([^"]+)"/gm)].map(([, id, line]) => [id, line]),
);
const arcs = [...novel.matchAll(/summary:\s*"([^"]+)"/g)].map(([, summary]) => summary);
const introductions = [...hub.matchAll(/<StoryHubText>([^<{}]+)<\/StoryHubText>/g)]
  .map(([, text]) => text.replace(/\s+/g, " ").trim()).filter(Boolean);

test("식상의 섬 재판관과 모카의 친구인 관록궁 문지기를 구분한다", () => {
  assert.match(characters.crow, /식상의 섬.*재판관/);
  assert.match(characters.mu, /관록궁 문지기.*모카의 .*친구/);
  assert.match(loglines["ep-09"], /까마귀/);
  assert.match(loglines["ep-32"], /무성.*모카/);
  for (const id of ["ep-31", "ep-32", "ep-32a"]) {
    assert.doesNotMatch(loglines[id], /까마귀/);
  }
});

for (const locale of ["en", "ja", "zh-CN", "zh-TW"]) {
  test(`${locale}판 소개와 목차에 번역 누락이 없고 두 인물의 무대가 구별된다`, () => {
    const copy = JSON.parse(read(`content/novel/hub-${locale}.json`));
    assert.equal(Object.keys(loglines).length, 73);
    for (const key of [...introductions, ...Object.values(characters), ...arcs, ...Object.values(loglines)]) {
      assert.ok(copy[key]?.trim(), `${locale} 번역 누락 · ${key}`);
    }
    assert.match(copy[characters.mu], /Palace of Career|官禄宮|官禄宫|官祿宮/);
    assert.match(copy[characters.crow], /Judge|裁判官|法官/);
    assert.ok(!copy[loglines["ep-32"]].includes(copy["까마귀"]));
  });
}

test("회차와 대화 기록의 화자 이름은 등장인물·세계관 소개와 일치한다", () => {
  const ui = JSON.parse(read("content/novel/ui-copy.json"));
  const names = ["연이", "네오", "무성", "거울 속 연이", "모카", "까마귀", "루나", "청토끼", "서한비", "윤달", "흑월"];
  for (const [index, locale] of ui.locales.entries()) {
    const copy = JSON.parse(read(`content/novel/hub-${locale}.json`));
    const world = JSON.parse(read(`content/novel/world-${locale}.json`));
    for (const name of names) {
      assert.equal(ui.copy[name][index], copy[name], locale + " " + name);
      if (world[name]) assert.equal(world[name], copy[name], locale + " " + name);
    }
    const source = read(`content/novel/translations/${locale}.json`);
    assert.doesNotMatch(source, /Heukwol|Seohanbi/);
    if (locale.startsWith("zh-")) assert.doesNotMatch(source, /Hanbi|Moka/);
  }
});
