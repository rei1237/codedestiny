import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { DESTINY_STORY_WORKS, listDestinyStoryShelf } from "../../lib/destiny-story/catalog.mjs";

const publicFile = (sitePath) => fileURLToPath(new URL(`../../public${sitePath}`, import.meta.url));

test("작품은 여섯 편이고 키·번호·출시 순서가 겹치지 않는다", () => {
  assert.equal(DESTINY_STORY_WORKS.length, 6);
  for (const field of ["key", "order", "releaseOrder", "title"]) {
    assert.equal(new Set(DESTINY_STORY_WORKS.map((work) => work[field])).size, 6, field);
  }
  assert.deepEqual(listDestinyStoryShelf().map((work) => work.releaseOrder), [1, 2, 3, 4, 5, 6]);
});

test("모든 작품이 표지에 필요한 값을 갖고 준비 중 상태다", () => {
  for (const work of DESTINY_STORY_WORKS) {
    for (const field of ["title", "subtitle", "genre", "setting", "stage", "synopsis", "fortuneLink"]) {
      assert.ok(typeof work[field] === "string" && work[field].trim(), `${work.key}.${field}`);
    }
    assert.ok(work.guide.id && work.guide.name, `${work.key}.guide`);
    assert.equal(work.status, "coming", work.key);
  }
});

test("표지 그림과 배경 파일이 실제로 있다", () => {
  for (const { key, cover } of DESTINY_STORY_WORKS) {
    assert.ok(existsSync(publicFile(cover.src)), `${key}: ${cover.src}`);
    if (cover.fit === "contain") assert.ok(cover.backdrop, `${key}: 투명 그림은 배경이 있어야 한다`);
    if (cover.backdrop) assert.ok(existsSync(publicFile(cover.backdrop)), `${key}: ${cover.backdrop}`);
  }
});

test("무성이 안내하는 작품에는 연애 설정이 없다", () => {
  const works = DESTINY_STORY_WORKS.filter((work) => work.guide.id === "musung");
  assert.equal(works.length, 1);
  for (const work of works) {
    const text = [work.genre, work.setting, work.title, work.subtitle, work.synopsis, work.fortuneLink].join(" ");
    assert.doesNotMatch(text, /연애|사랑|애칭|스킨십|궁합/, work.key);
    assert.ok(!work.profileRefs.some((ref) => /love|relationship/.test(ref)), work.key);
  }
});

test("네오 작품 표지는 인간형 그림을 쓰지 않는다", () => {
  const neo = DESTINY_STORY_WORKS.find((work) => work.guide.id === "neo");
  assert.match(neo.cover.src, /\/neo-lion\//);
});
