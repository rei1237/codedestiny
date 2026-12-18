import assert from "node:assert/strict";
import { test } from "@jest/globals";
import { dailyMaster } from "../../lib/fortune/today-master.mjs";
import { buildTodaySajuPublic } from "../../worker/lib/today-saju-detail.js";
import { judgeSajuDayFortune } from "../../worker/lib/saju-day-fortune.js";
import { calculateLifeBookAiSaju } from "../../worker/lib/life-book-ai-saju.js";
import { getSukuyoByIndex } from "../../worker/lib/sukuyo-premium.js";
import { buildTodaySukuyoPublic } from "../../worker/lib/today-sukuyo-detail.js";
import { judgeDayFortune } from "../../worker/lib/sukuyo-relation-core.js";
// worker/lib/nakshatra-codex.js 의 타라 발라 순서와 fortune-today.js 의 등급 매핑.
const tara = ["잔마(生)", "삼파트(財)", "비파트(厄)", "크셰마(安)", "프라탸리(敵)", "사다카(成)", "바다(害)", "미트라(友)", "아티미트라(親)"];
import { buildTodayNumberDetail, buildTodayNumberPublic } from "../../worker/lib/today-number-detail.js";

function read(card) {
  const answer = dailyMaster({ ...card, body: "PRIVATE", sections: [{ text: "PRIVATE" }] });
  assert.ok(answer, JSON.stringify(card));
  assert.deepEqual(Object.keys(answer), ["insight","action","mood"]);
  assert.ok(answer.insight && answer.action);
  assert.doesNotMatch(answer.insight + answer.action, /PRIVATE|무조건|절대|반드시/);
  assert.equal(answer.mood, card.tier?.endsWith("caution") ? "pause" : card.tier?.endsWith("auspicious") ? "rise" : "steady");
  return answer.insight;
}

test("사주 엔진의 60일진에서 천간 10종과 개인 십성 10종을 읽는다", () => {
  const natal = calculateLifeBookAiSaju({ birthDate:"1990-05-14", birthTime:"09:30", birthTimeUnknown:false, calendarType:"solar", gender:"female" });
  const guest = new Set(), personal = new Set();
  for (let i = 0; i < 60; i++) {
    const day = { stem: "甲乙丙丁戊己庚辛壬癸"[i%10], branch: "子丑寅卯辰巳午未申酉戌亥"[i%12] };
    guest.add(read({ system:"saju", personalized:false, anchor: buildTodaySajuPublic(day).anchor }));
    const v = judgeSajuDayFortune(natal, day);
    personal.add(read({ system:"saju", personalized:true, anchor:v.anchor, tier:v.tier, detail:"내 일간 PRIVATE · 오늘 " + v.tenGod }));
  }
  assert.equal(guest.size, 10);
  assert.equal(personal.size, 10);
});

test("숙요 27숙과 27×27 격각에서 관계의 방향을 보존한다", () => {
  const guest = new Set(), personal = new Set();
  for (let i = 0; i < 27; i++) {
    const anchor = buildTodaySukuyoPublic(getSukuyoByIndex(i)).anchor;
    guest.add(read({system:"sukuyo", personalized:false, anchor}));
    for (let j = 0; j < 27; j++) {
      const v = judgeDayFortune(j,i);
      personal.add(read({system:"sukuyo", personalized:true, anchor, tier:v.tier, headline:v.headline, detail:"내 본명수 대비 " + v.relationType + "(" + v.relationTypeHan + ")"}));
    }
  }
  assert.equal(guest.size,27);
  assert.equal(personal.size,27 * 11);
});

test("베다 달자리 지배성 9종과 타라 발라 27칸", () => {
  const guest = new Set(), personal = new Set();
  for (let i = 0; i < 27; i++) {
    const lord = ["태양","달","목성","라후","수성","금성","케투","토성","화성"][i%9];
    const anchor = "오늘의 달자리 · PRIVATE (지배성 " + lord + ")";
    guest.add(read({system:"vedic", personalized:false, anchor}));
    const t = { ko:tara[i%9], count:i+1, tier:({0:"mixed",2:"caution",4:"caution",6:"great-caution"})[i%9] || "auspicious" };
    personal.add(read({system:"vedic", personalized:true, anchor, headline:t.ko + " — 판정", tier:t.tier === "mixed" ? "pivotal" : t.tier, detail:"내 본명 별자리에서 " + t.count + "번째 자리 · 본명수 PRIVATE"}));
  }
  assert.equal(guest.size,9);
  assert.equal(personal.size,9);
});

test("보편일수와 개인일수, 마스터 넘버를 줄이지 않는다", () => {
  const results = new Set();
  for (let month=1; month<=12; month++) for (let day=1;day<=28;day++) {
    const today = {year:2026,month,day};
    for (const personalized of [true,false]) {
      const card = personalized ? buildTodayNumberDetail({month:10, day:12}, today) : buildTodayNumberPublic(today);
      results.add(read({system:"number", personalized, anchor:card.anchor}));
    }
  }
  assert.equal(results.size,12);
  for (const card of [null, {}, {system:"saju", personalized:false,anchor:"내일의 일진 · 갑자일"}, {system:"number",personalized:false,anchor:"보편일수(Universal Day) · 10"}]) {
    assert.equal(dailyMaster(card),null);
  }
});
