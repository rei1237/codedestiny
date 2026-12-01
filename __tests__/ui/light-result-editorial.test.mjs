import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import test from "node:test";

const source = name => readFileSync(new URL("../../" + name, import.meta.url), "utf8");

test("Kemet's three selected gods keep their positions and render practical symbolic advice", () => {
  const result = {style:{}};
  const document = {
    cookie:"",
    getElementById: id => id === "kemetResult" ? result : null,
    createElement: () => ({}),
  };
  const text = source("js/oracle-kcg.js");
  const runtime = vm.createContext({window:{},document});
  vm.runInContext(text.slice(text.indexOf("const KEMET_ORACLE_COPY")), runtime);
  vm.runInContext("showKemetSpread('일을 다시 시작하려면?', ['오시리스','마아트','토트'].map(name => KEMET_GODS.findIndex(g => g.god.includes(name))))", runtime);
  assert.match(result.innerHTML, /흩어진 것을 다시 모으는 상징/);
  assert.match(result.innerHTML, /할 수 있는 행동 하나/);
  assert.doesNotMatch(result.innerHTML, /기록된 의지는 반드시 현실|아픔은 반드시 더 위대한/);
});

test("the four rune spreads render the same selected symbol without guaranteeing a crisis", () => {
  const sourceText = source("StonehengeRune.jsx");
  const block = (start, end) => sourceText.slice(sourceText.indexOf(start), sourceText.indexOf(end,sourceText.indexOf(start)));
  const runtime = vm.createContext({});
  vm.runInContext([
    block("const RUNES_DATA =", "];") + "];",
    block("const SPREAD_OPTIONS =", "const RUNE_BILLING_SUB_FEATURE_BY_SPREAD"),
    block("const RUNE_GUIDE =", "function getMeaningText"),
    block("function getMeaningText", "function compactRunePromptText"),
  ].join("\n"), runtime);
  const readings = vm.runInContext(`SPREAD_OPTIONS.map(({count})=>{
    const rune=RUNES_DATA.find(r=>r.id==="hagalaz");
    const drawn=[rune,...RUNES_DATA.filter(r=>r!==rune)].slice(0,count);
    return {count,meaning:getMeaningText(rune),narrative:buildSpreadNarrative(drawn)};
  })`, runtime);
  assert.deepEqual(Array.from(readings,r=>r.count),[1,3,5,12]);
  for (const row of readings) {
    assert.match(row.meaning,/우박.*지킬 약속 하나/);
    assert.ok(row.narrative.length >= 2);
  }
});
