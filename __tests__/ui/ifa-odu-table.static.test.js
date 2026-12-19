const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "../..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

/**
 * 이파점 신탁표 가드.
 *
 * 왜 (2026-08-24): 오두 배열에 항목이 17개였다. 코드는 오펠레의 여덟 표시를 네 개씩 두 다리로
 * 나눠 `O[L]`·`O[R]` 로 읽는데 L·R 은 4비트라 **0~15 만** 나온다. 전통 16 주요 오두에 없는
 * Otua(Otura 의 표기 변형)가 인덱스 12 에 끼어 있어서, 인덱스 16 으로 밀려난 Ofun(오푼)이
 * 절대 나오지 않았다. 결과 번호 계산(L*16 + R + 1 → 1~256)은 처음부터 정확했다.
 *
 * 같은 배열이 두 파일에 복제돼 있어 둘 다 본다 — 한쪽만 고치면 같은 자리에서 다른 오두가
 * 나오는 새 불일치가 생긴다.
 */
const IFA_FILES = ["public/ifa-oracle.html", "ifa_oracle_v2_full.html"];

// 요루바 이파의 주요 오두 열여섯. 순서가 곧 인덱스이며 두 다리의 조합이 16 × 16 = 256 이 된다.
const CANONICAL_ODU = [
  "Ogbe", "Oyeku", "Iwori", "Odi", "Irosun", "Owonrin", "Obara", "Okanran",
  "Ogunda", "Osa", "Ika", "Oturupon", "Otura", "Irete", "Ose", "Ofun",
];

function readOduNames(file) {
  return [...read(file).matchAll(/\{n:"([^"]+)",k:"([^"]+)"/g)].map((match) => match[1]);
}

test("ifa odu table is exactly the sixteen principal odu, in order", () => {
  for (const file of IFA_FILES) {
    const names = readOduNames(file);
    assert.equal(
      names.length,
      16,
      `${file}: 오두가 ${names.length}개다. 4비트 인덱스는 0~15 만 만들므로 16개를 넘으면 넘친 항목은 절대 나오지 않는다.`,
    );
    assert.deepEqual(
      names,
      CANONICAL_ODU,
      `${file}: 오두 이름·순서가 정본과 다르다. 인덱스가 곧 두 다리의 값이라 순서가 바뀌면 결과가 통째로 어긋난다.`,
    );
  }
});

// 전통 무늬(머리부터 아래로, Ⅰ = 홑표식, Ⅱ = 겹표식). 엔진 표와 따로 적은 독립 기준이다.
// 2026-12-19: 예전 엔진은 네 표식을 이진수로 읽어 순번에 바로 댔다. 16개 중 12개가 어긋났고
// 겹표식 넷(Oyeku)이 Ofun 으로 나왔다. 열린 표식(홑표식)도 반대로 셌다.
const TRADITIONAL_MARKS = {
  Ogbe: "Ⅰ Ⅰ Ⅰ Ⅰ", Oyeku: "Ⅱ Ⅱ Ⅱ Ⅱ", Iwori: "Ⅱ Ⅰ Ⅰ Ⅱ", Odi: "Ⅰ Ⅱ Ⅱ Ⅰ",
  Irosun: "Ⅰ Ⅰ Ⅱ Ⅱ", Owonrin: "Ⅱ Ⅱ Ⅰ Ⅰ", Obara: "Ⅰ Ⅱ Ⅱ Ⅱ", Okanran: "Ⅱ Ⅱ Ⅱ Ⅰ",
  Ogunda: "Ⅰ Ⅰ Ⅰ Ⅱ", Osa: "Ⅱ Ⅰ Ⅰ Ⅰ", Ika: "Ⅱ Ⅰ Ⅱ Ⅱ", Oturupon: "Ⅱ Ⅱ Ⅰ Ⅱ",
  Otura: "Ⅰ Ⅱ Ⅰ Ⅰ", Irete: "Ⅰ Ⅰ Ⅱ Ⅰ", Ose: "Ⅰ Ⅱ Ⅰ Ⅱ", Ofun: "Ⅱ Ⅰ Ⅱ Ⅰ",
};
// 화면은 0 을 홑표식, 1 을 겹표식으로 그린다(renderBit·buildPatternDisplay).
const legBits = (name) => TRADITIONAL_MARKS[name].split(" ").map((mark) => (mark === "Ⅰ" ? 0 : 1));

function loadEngine(file) {
  const source = read(file).replace(/\r\n/g, "\n");
  const start = source.indexOf("const O = [");
  const end = source.indexOf("async function cast(){");
  return vm.runInNewContext(`(()=>{${source.slice(start, end)}
;return {O,oduIndex,getInterp,setBits:(value)=>{bits=value}};})()`);
}

test("every leg pattern names the traditional odu, and the count of open marks is the single marks", () => {
  for (const file of IFA_FILES) {
    const engine = loadEngine(file);
    for (const name of CANONICAL_ODU) {
      assert.equal(engine.O[engine.oduIndex(legBits(name))].n, name, `${file}: ${TRADITIONAL_MARKS[name]} 은 ${name} 이다`);
    }
    // 16 무늬가 모두 서로 다른 오두로 간다.
    const seen = new Set();
    for (let value = 0; value < 16; value++) seen.add(engine.oduIndex([0, 1, 2, 3].map((i) => (value >> i) & 1)));
    assert.equal(seen.size, 16, `${file}: 네 표식 16가지가 16 오두에 하나씩 가야 한다`);
    assert.ok(!seen.has(-1), `${file}: 이름이 없는 무늬가 있다`);

    const ogbe = legBits("Ogbe");
    engine.setBits([...ogbe, ...ogbe]);
    assert.match(engine.getInterp(0, 0, "total"), /열린 것이 8개, 닫힌 것이 0개/, `${file}: Ogbe Méjì 는 여덟 표식이 모두 열려 있다`);
    const oyeku = legBits("Oyeku");
    engine.setBits([...oyeku, ...oyeku]);
    assert.match(engine.getInterp(1, 1, "total"), /열린 것이 0개, 닫힌 것이 8개/, `${file}: Oyeku Méjì 는 여덟 표식이 모두 닫혀 있다`);
  }
});

test("ifa reading stays a 16 x 16 = 256 table", () => {
  for (const file of IFA_FILES) {
    const source = read(file);
    // 두 다리를 네 표식씩 전통 무늬표로 읽는다.
    assert.match(source, /const L=oduIndex\(bits\.slice\(0,4\)\)/, `${file}: 왼쪽 다리 계산이 바뀌었다`);
    assert.match(source, /const R=oduIndex\(bits\.slice\(4,8\)\)/, `${file}: 오른쪽 다리 계산이 바뀌었다`);
    // 번호는 1~256 이어야 한다.
    assert.match(source, /L\*16\+R\+1/, `${file}: 신탁 번호 계산이 16 × 16 표를 벗어났다`);
  }
});
