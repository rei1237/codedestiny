// Compile public, authored text only. Do not copy story routing, choice targets,
// speaker IDs, account data, billing terms, metadata or prompt instructions.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import { loadTsModule } from "./lib/load-ts-module.mjs";
import { mergeOfficialInformation } from "../lib/brand/official-information.mjs";
import { HOME_COPY_BANNED } from "../lib/cms/home-copy.mjs";

const file = new URL("../lib/cms/editorial-prose.generated.mjs", import.meta.url);
const require = createRequire(import.meta.url);
const {loadBaseEntries} = loadTsModule("app/admin/cms/_lib/base-values.ts");
const original = require.extensions[".js"];
// The about-page JS module imports an extensionless sibling via the Next resolver.
require.extensions[".js"] = (m, path) => path.endsWith("about-copy.js")
  ? require.extensions[".ts"](m, path) : original(m, path);
let about;
try {
  [about] = await loadBaseEntries("page-copy");
} finally {
  require.extensions[".js"] = original;
}
const rows = [];
const policy = /이용권|월정석|결제|할인|구매|환불|가격|구독|지급|무제한|평생 (?:소장|이용)|개인정보|로그인|약관|보상|차감|유료|무료|단건|중복 주문|본인 인증|쿠폰|사용 한도|추가 질문|[0-9]+회|[0-9]+일간/;
function add(service, id, page, label, text) {
  if (typeof text !== "string") throw Error("기본 문구 누락 " + id);
  if (text.trim().length < 3 || !/[가-힣]/.test(text) || /[<>{}@]|https?:|\d[\d,.]*\s*원/.test(text) || policy.test(text)) return;
  rows.push([service, id.replaceAll(":", "."), page, label, text.trim()]);
}
const aboutPage = readFileSync(new URL("../app/about/page.js", import.meta.url), "utf8");
for (const [key, {text}] of Object.entries(about.fields.record)) {
  if (!aboutPage.includes('aboutPageText("' + key + '")') || /^(?:payment|pass|refund|docs|editorial)\./.test(key)) continue;
  add("about", key, "/about/", "서비스 소개 / " + text.slice(0, 20), text);
}
const [webtoon] = await loadBaseEntries("home-copy");
let i = 0;
for (const [key, {text}] of Object.entries(webtoon.fields.record)) {
  if (!HOME_COPY_BANNED.test(text)) add("webtoon", key, "/entry-webtoon/", "서비스 안내 웹툰 / 대사 " + (++i), text);
}
const [faq] = await loadBaseEntries("faq");
const shown = mergeOfficialInformation(faq.fields.items);
faq.fields.items.forEach((item, i) => {
  if (!shown.includes(item) || policy.test(item.question + item.answer)) return;
  const label = "자주 묻는 질문 / " + item.question;
  add("faq", i + ".question", "/faq/", label, item.question);
  add("faq", i + ".answer", "/faq/", label + " · 답변", item.answer);
});
const categories = {
  hero:"첫 인사", entrance:"입장", methodSelect:"방식 선택", topicSelect:"주제 선택", birthCheck:"출생 정보",
  intensitySelect:"강도 선택", questionInput:"질문 입력", loading:"준비 중", initialResult:"첫 결과",
  realityCheck:"현실 점검", refinedResult:"상세 결과", badge:"배지", closing:"마무리", error:"오류 안내",
};
for (const entry of await loadBaseEntries("feature-copy")) {
  if (!entry.key.startsWith("neo-war-room:")) continue;
  add("neo", entry.key, "/neo-operation-room/", "네오의 팩폭 전략실 / " + categories[entry.hint], entry.fields.text);
}

// The current tea-house landing uses its own KO table, not the historical
// feature-copy landing defaults. Read literal text from the mounted components.
for (const [component, label] of Object.entries({
  FortuneTeaHouseLanding:"첫 화면", TeaHouseEntryScene:"첫 만남", TeaCupSelectionScene:"찻잔 선택",
  QuestionInputScene:"질문 입력", ScentLoadingScene:"준비 중", TarotRevealScene:"타로 공개",
  TeaCompletionGreeting:"인사말", TeaHouseHistoryPanel:"상담 내역",
})) {
  const path = "../src/features/fortune-tea-house/components/" + component + ".tsx";
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
  for (const statement of ast.statements.filter(ts.isVariableStatement)) {
    for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.text !== "KO" || !declaration.initializer) continue;
      let obj = declaration.initializer;
      while (ts.isAsExpression(obj) || ts.isSatisfiesExpression(obj)) obj = obj.expression;
      if (!ts.isObjectLiteralExpression(obj)) continue;
      for (const prop of obj.properties.filter(ts.isPropertyAssignment)) {
        const id = prop.name.text;
        if (!id || /alt|price|policy|billing|payment|notice|guide|aria|benefit|credit|pass/i.test(id)) continue;
        const value = prop.initializer;
        if (ts.isStringLiteral(value) && new RegExp("\\bcopy\\." + id + "\\b").test(source)) {
          add("tea", component + "." + id, "/fortune-tea-house/", "운명의 찻집 / " + label, value.text);
        }
        if (component === "FortuneTeaHouseLanding" && id === "questions" && ts.isArrayLiteralExpression(value)) {
          value.elements.forEach((el, j) => {
            if (ts.isStringLiteral(el)) add("tea", "question." + j, "/fortune-tea-house/", "운명의 찻집 / 고민 선택", el.text);
          });
        }
      }
    }
  }
}
const episodes = await loadBaseEntries("light-novel");
const stories = episodes.map(({key, label, fields}) => {
  const beats = Object.values(fields.beats);
  if (!beats.length || beats.some(text => typeof text !== "string" || /[<>{}@]|https?:|\d[\d,.]*\s*원|무제한 제공|평생 이용|자동 지급/.test(text))) {
    throw Error("소설 문구 검토 필요 " + key);
  }
  return [key, label.split(" · ")[0], fields.title, beats];
});
const output = "// Generated by scripts/build-editorial-inventory.mjs.\nexport const rows = [\n" +
  rows.map(r => "  " + JSON.stringify(r)).join(",\n") + "\n];\nexport const stories = [\n" +
  stories.map(([key, no, title, beats]) => "  [" + JSON.stringify(key) + "," + JSON.stringify(no) + "," + JSON.stringify(title) +
    ",[\n" + beats.map(text => "    " + JSON.stringify(text)).join(",\n") + "\n  ]]").join(",\n") + "\n];\n";
if (process.argv.includes("--check")) {
  if (readFileSync(file,"utf8").replaceAll("\r\n","\n") !== output) throw Error("node scripts/build-editorial-inventory.mjs 실행 필요");
} else writeFileSync(file, output);
console.log("공개 문구 " + rows.length + "개, 소설 " + stories.length + "회, " + stories.reduce((n,s) => n + s[3].length,0) + "문단");
