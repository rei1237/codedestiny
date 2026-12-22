import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {existsSync, readFileSync} from "node:fs";
import {editorialFields} from "../lib/cms/editorial-inventory.mjs";

execFileSync(process.execPath, ["scripts/build-editorial-inventory.mjs","--check"], {stdio:"inherit"});
const pages = new Map();
for (const [key, entry] of Object.entries(editorialFields)) {
  assert.match(key, /^editorial\.[a-zA-Z0-9_.-]+$/);
  assert.equal(entry.type, "text");
  assert.equal(entry.literal, true);
  assert.ok(entry.base.length > 0 && entry.base.length <= entry.max);
  assert.doesNotMatch(entry.label, /undefined/);
  assert.doesNotMatch(entry.base, /[<>{}@]|https?:|\d[\d,.]*\s*원|무제한 제공|평생 이용|자동 지급/);
  if (entry.serviceId !== "story") assert.doesNotMatch(entry.base, /개인정보|이용권|결제|월정석|환불|약관|평생 소장/);
  for (const page of entry.pages) {
    if (!pages.has(page)) {
      const route = page.replace(/^\/stories\/[^/]+\/$/, "/stories/[episode]/");
      assert.ok(["js", "tsx"].some(ext => existsSync("app" + route + "page." + ext)), page);
      pages.set(page,new Set());
    }
    const lines = pages.get(page);
    const normalized = entry.base.replace(/\s+/g," ");
    assert.ok(!lines.has(normalized), key);
    lines.add(normalized);
  }
}
for (const page of ["/faq/","/about/","/entry-webtoon/","/fortune-tea-house/","/neo-operation-room/"]) {
  assert.ok(pages.get(page)?.size, page);
}
const {episodes} = JSON.parse(readFileSync(new URL("../lib/stories/vn/episodes.generated.json",import.meta.url)));
for (const {slug, title, beats} of episodes) {
  const lines = pages.get("/stories/" + slug + "/");
  assert.ok(pages.get("/stories/").has(title));
  assert.ok(lines.has(title));
  for (const beat of beats) assert.ok(lines.has(beat.t.trim().replace(/\s+/g, " ")), slug);
}
console.log("본문 " + episodes.length + "회 전체, 고유 문구 " + Object.keys(editorialFields).length + "개, 경로 " + pages.size + "개 확인");
