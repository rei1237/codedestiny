import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { liveFields } from "../../lib/cms/live-registry.mjs";
import { masterEpisodes } from "../../lib/brand/master-episodes.mjs";
import { renderFeatureDetailPanels } from "../../js/feature-detail-panels.mjs";
import { markLiveGarden } from "../../scripts/design/mark-live-garden.mjs";

const source = path => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const keys = Object.keys(liveFields);
const catalog = JSON.parse(source("lib/marketing/feature-visual-details.generated.json"));
const gardenKeys = keys.filter(k => k.startsWith("garden.")).sort();
const markers = text => [...text.matchAll(/data-cd-(copy|card|image)="([^"]+)"/g)];
const strip = text => text.replace(/ data-cd-(?:copy|card|image)="[^"]+"/g, "");

test("화면 편집 허용 목록은 경로와 기본값을 가지며 가격·정책·결과 본문을 제공하지 않는다", () => {
  for (const [key, field] of Object.entries(liveFields)) {
    assert.match(key, /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);
    assert.doesNotMatch(key, /^(?:prompt|payment|auth|customer|admin|privacy|terms)\./);
    assert.match(field.page, /^\/(?!\/)/);
    assert.ok(field.base && field.label, key);
    if (field.type === "text") {
      assert.ok(field.max >= field.base.length, key);
      assert.doesNotMatch(field.base, /[<>]|\d[\d,.]*\s*(?:원|월정석|개월권|회권|% 할인)|(?:₩|\$)\s*\d|무제한 제공|평생 이용|자동 지급/);
    } else if (field.type === "image") assert.match(field.base, /^(?:\/(?!\/)|https:\/\/assets\.code-destiny\.com\/)/);
    else {
      assert.equal(field.type, "card");
      assert.ok(field.serviceId && field.group, key);
    }
  }
  assert.equal(liveFields["home.hero.disclaimer"], undefined);
  assert.equal(liveFields["yn.room.daily.detail"], undefined);
  assert.equal(liveFields["yn.guide.faq"].page, "/yeongnyangi/faq/");
  assert.equal(liveFields["yn.saved.empty"].page, "/yeongnyangi/library/");
  assert.equal(liveFields["records.emptyState"].page, "/records/");
  assert.equal(liveFields["garden.home.gk.heroLead"].page, "/ggulggul/");
});

test("홈 생성기는 카드·그림·문구 키를 한 번만 넣고 두 HTML의 정적 키가 같다", () => {
  for (const file of ["index.html", "public/ggulggul/index.html"]) {
    const html = source(file);
    const rows = markers(html).filter(([, , key]) => key.startsWith("garden."));
    assert.deepEqual([...new Set(rows.map(([, , k]) => k))].sort(), gardenKeys, file);
    for (const [, type, key] of rows) assert.equal(liveFields[key].type, type === "copy" ? "text" : type);
    const chunk = html.match(/<!-- cd-home-funnel:start[\s\S]*?<!-- cd-home-funnel:end -->/)?.[0];
    assert.ok(chunk, file);
    const restored = markLiveGarden(strip(chunk));
    assert.equal(restored === chunk, true, "홈 재생성 후 표식 보존 · " + file);
    assert.equal(markLiveGarden(restored) === restored, true, "중복 표식 금지 · " + file);
  }
  const untrusted = '<p data-cd-trans="payment.price">금액</p><p data-cd-trans="home.gk.heroLead"><em>서식</em></p>';
  assert.equal(markLiveGarden(untrusted), untrusted);
});

test("검증된 서비스 상세와 요약이 같은 키를 사용하며 기존 마크업과 가격을 유지한다", () => {
  const items = Object.values(catalog.items);
  for (const item of items) {
    const prefix = "service." + item.slug + ".";
    if (item.verification !== "verified") {
      assert.equal(liveFields[prefix + "title"], undefined);
      continue;
    }
    const page = "/features/" + item.slug + "/";
    const options = { headingLevel: 2, startPriceLabel: "결제 조건 확인" };
    const original = renderFeatureDetailPanels(item, { ...options, liveCopy: false });
    const output = renderFeatureDetailPanels(item, { ...options, liveCopy: true });
    assert.equal(strip(output) === original, true, item.slug);
    const summary = renderFeatureDetailPanels(item, { conversionPrompt: true, summary: true });
    for (const key of ["title", "headline", "description", "image"]) {
      assert.equal(liveFields[prefix + key].base, item[key]);
      assert.equal(liveFields[prefix + key].page, page);
      if (key !== "title") {
        assert.ok(output.includes('="' + prefix + key + '"'), prefix + key);
        assert.ok(summary.includes('="' + prefix + key + '"'), prefix + key);
      }
    }
    assert.ok(liveFields[prefix + "title"].pages.includes("/features/"));
    assert.equal(!!liveFields[prefix + "cta"], !/무료|이용권|결제|월정석|[0-9]원/.test(item.ctaLabel));
    for (const [, , key] of markers(output + summary)) assert.ok(liveFields[key], key);
  }
  assert.equal(source("js/feature-detail-panels.mjs"), source("public/js/feature-detail-panels.mjs"));
});

test("웹툰 소개 원본과 화면 기본값이 일치한다", () => {
  for (const [id, row] of Object.entries(masterEpisodes)) {
    const key = "episode." + id + ".";
    for (const name of ["title","name","summary"]) assert.equal(liveFields[key + name].base, row[name]);
    assert.equal(liveFields[key + "cover"].base, row.cover.src);
  }
  const files = ["live-registry", "live-pages", "live-catalog"].map(n => source("lib/cms/" + n + ".mjs"));
  console.log(`등록 키 ${keys.length}개 · 홈 셸 ${gardenKeys.length}개 · 정의 파일 gzip ${gzipSync(files.join("")).length}바이트`);
});
