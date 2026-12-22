import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { staticFields } from "../lib/cms/static-inventory.mjs";
import { buildMasterReading } from "../js/core/tarot/master-reading.mjs";
import { DAILY_PROSE_POOLS } from "../lib/fortune/daily-prose.mjs";
import { ZODIAC_SIGN_IDS, zodiacDailyReadingKo } from "../lib/fortune/zodiac-sky-reading.mjs";
import { judgeDayFortune } from "../worker/lib/sukuyo-relation-core.js";

execFileSync(process.execPath, ["scripts/build-static-inventory.mjs", "--check"], {stdio: "inherit"});

const pages = new Map();
const entries = Object.entries(staticFields);
for (const [key, item] of entries) {
  assert.match(key, /^static\.[a-zA-Z0-9_.-]+$/);
  assert.equal(item.type, "text");
  assert.equal(item.literal, true);
  assert.ok(item.label.includes(" / ") && !item.label.includes("undefined"), key);
  assert.doesNotMatch(item.base, /[<>{}]|(?:\d[\d,.]*\s*(?:원(?!소)|월정석|개월권|회권|% 할인)|무제한 제공|평생 이용|자동 지급)/);
  assert.ok(item.base.length <= item.max, key);
  assert.ok(!item.fragment || item.base.length >= 12, key);
  assert.equal(item.page, item.pages[0]);
  for (const page of item.pages) {
    if (!pages.has(page)) {
      const route = page.replace(/^\/fortune\/(today|tomorrow|weekly|monthly)\/(?:[a-z]+\/)?$/, path =>
        path.split("/").length === 5 ? "/fortune/[period]/[sign]/" : "/fortune/[period]/")
        .replace(/^\/nakshatra\/codex\/\d+\/$/, "/nakshatra/codex/[index]/");
      assert.ok(existsSync("public" + page + "index.html") ||
        [".tsx", ".js", ".jsx"].some(ext => existsSync("app" + route + "page" + ext)), "없는 경로 " + page);
      pages.set(page, new Map());
    }
    const at = pages.get(page), text = item.base.replace(/\s+/g, " ");
    assert.equal(at.has(text), false, "같은 화면에 중복된 문구 " + page + " " + key);
    at.set(text, item);
  }
}
const on = (page, text) => {
  const entry = pages.get(page)?.get(text);
  assert.ok(entry, page + " 문구 누락 " + text);
  return entry;
};
assert.ok(staticFields["static.sukuyo-mansion.mansion.0.archetype"].base.startsWith("각숙"));
assert.equal(entries.filter(([, row]) => row.serviceId === "tarot-healing").length, 78 * 2 * 4);
assert.equal(entries.filter(([, row]) => row.serviceId === "sukuyo-calendar").length, 27 * 6);
assert.equal(entries.filter(([, row]) => row.serviceId === "vedic-nakshatra").length, 27 * 5);
assert.ok(entries.some(([, row]) => row.label.includes("십성 해설") && row.pages.includes("/saju-guardian/")));
assert.ok(entries.some(([, row]) => row.label.includes("격국 해설")));
assert.ok(entries.some(([, row]) => row.label.includes("신살 해설")));
for (const key of ["love", "money", "health", "work", "advice"]) {
  for (const row of DAILY_PROSE_POOLS[key]) {
    on("/fortune/today/rat/", row.kr);
    on("/fortune/tomorrow/aries/", row.kr.replaceAll("오늘", "내일"));
  }
}
for (let i = 0; i < 27; i++) {
  for (let j = 0; j < 27; j++) {
    assert.equal(on("/sukuyo/calendar/", judgeDayFortune(i, j).advice).fragment, true);
  }
}
for (const signId of ZODIAC_SIGN_IDS) {
  for (const sunSignId of ZODIAC_SIGN_IDS) {
    const reading = zodiacDailyReadingKo({dateStr:"2026-12-22", signId, sunSignId, moonSignId:sunSignId});
    const path = "/fortune/today/" + signId + "/";
    on(path, reading.planet);
    const pieces = [...pages.get(path).values()].filter(e => e.fragment && reading.overall.includes(e.base));
    assert.ok(pieces.some(e => reading.overall.startsWith(e.base)));
    assert.ok(pieces.some(e => reading.overall.endsWith(e.base)));
  }
}
const result = buildMasterReading({category:"love", cards:[{code:"M00"},{code:"M01",reversed:true},{code:"M02"}]});
const parts = [...pages.get("/tarot/mingri/").values()];
for (const {text} of result.positions) {
  const matched = parts.filter(e => e.fragment && text.includes(e.base));
  assert.ok(matched.some(e => text.startsWith(e.base)));
  assert.ok(matched.some(e => text.endsWith(e.base)));
}
console.log("정적 해석 " + entries.length + "개, 화면 " + pages.size + "개, 계산 조건별 문구 검증 통과");
