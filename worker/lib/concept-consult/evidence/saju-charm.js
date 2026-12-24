// 컨셉 상담 사주 근거 — 도화·홍염·월운. 순수 함수만 둔다(LLM·네트워크·현재 시각 없음).
// 엔진은 고치지 않고 정본을 읽기만 한다:
//   · 신살 판정: lib/saju/natal-core/shinsal computeShinsal(년살=도화는 연지·일지 두 기준의 삼합, 홍염은 일간 기준).
//   · 조견표: lib/saju/sinsal-rules.mjs 의 SAMHAP_GROUPS·HONGYEOM_BY_STEM(shinsal/tables.mjs 가 다시 내보낸다).
//   · 월건: lib/korean-calendar nodeTerms(KST 절입 시각표) + ganji(오호둔). 달은 양력 1일이 아니라 절입 시각에 바뀐다.
//   · 십성: lib/saju/natal-core/tables.mjs tenGod(천간), 지지는 본기(정기) 천간으로 본다.
// 🔴 홍염 표는 유파마다 다르다(레포 정본: 甲午·乙午·丙寅·丁未·戊辰·己辰·庚戌·辛酉·壬子·癸申). 표를 바꾸려면 명리 검수가 먼저다.
import { computeShinsal, normalizeShinsalChart } from "../../../../lib/saju/natal-core/shinsal/index.mjs";
import { HONGYEOM_BY_STEM, samhapGroup, STEM_KO, BRANCH_KO } from "../../../../lib/saju/natal-core/shinsal/tables.mjs";
import { tenGod, mainHidden } from "../../../../lib/saju/natal-core/tables.mjs";
import { nodeTerms, ganji, STEM_HANJA, BRANCH_HANJA, TERM_NAME_KO } from "../../../../lib/korean-calendar/index.js";

export const CONCEPT_SAJU_CHARM_FIELDS = Object.freeze(["dohwa", "hongyeom", "monthLuck"]);

const NATAL = Object.freeze([["year", "연지"], ["month", "월지"], ["day", "일지"], ["hour", "시지"]]);
const TEN_GOD_GROUP = Object.freeze({ 식신: "식상", 상관: "식상", 편재: "재성", 정재: "재성" });
const pad = (value) => String(value).padStart(2, "0");
const isoDate = (term) => `${term.year}-${pad(term.month)}-${pad(term.day)}`;
const koGanji = (stem, branch) => `${STEM_KO[stem]}${BRANCH_KO[branch]}`;

/**
 * 그 해들의 절기 기준 월건. 한 해에 12행(소한=丑月 … 대설=子月)이며, 소한 달은 입춘 전이라 전년 세차의 丑月이다.
 * 지원 범위 밖의 해가 섞이면 null(지어내지 않는다).
 * @param {number[]} years
 * @returns {null|Array<{ month: string, term: string, from: string, until: string|null, stem: string, branch: string }>}
 *   month = 절입일이 속한 양력 연-월, from = 절입일(KST), until = 다음 절입일(그 날부터 다음 달).
 */
export function solarTermMonthPillars(years) {
  const rows = [];
  for (const year of years) {
    const terms = Number.isInteger(year) ? nodeTerms(year) : null;
    if (!terms || terms.length !== 12) return null;
    for (const term of terms) {
      const pillars = ganji({ year: term.year, month: term.month, day: term.day, hour: term.hour, minute: term.minute });
      if (!pillars) return null;
      rows.push({
        month: `${term.year}-${pad(term.month)}`, term: TERM_NAME_KO[term.index], from: isoDate(term), until: null,
        stem: STEM_HANJA[pillars.month.stemIndex], branch: BRANCH_HANJA[pillars.month.branchIndex],
      });
    }
  }
  rows.forEach((row, index) => { row.until = rows[index + 1]?.from ?? null; });
  if (rows.length) {
    const next = nodeTerms(Number(rows[rows.length - 1].from.slice(0, 4)) + 1);
    if (next?.[0]) rows[rows.length - 1].until = isoDate(next[0]);
  }
  return rows;
}

const foundText = (found) => (found.length ? found.map((hit) => `${hit.pillar} ${hit.branch}`).join(", ") : "없음");
const whereText = (found, timeNote) => (found.length
  ? `원국에는 ${found.map((hit) => `${hit.pillar}(${hit.branch})`).join(", ")}에 있습니다.`
  : "원국 지지에는 없습니다.") + timeNote;

/**
 * 도화·홍염(원국)과 월운(올해·내년)을 낸다. 명식을 읽을 수 없으면 아무것도 내지 않는다.
 * @param {{ pillars: object, timeKnown?: boolean, year?: number, targetDate?: string }} args
 *   year: 기준 연도(주입). 없으면 월운을 내지 않는다. targetDate(YYYY-MM-DD)가 있으면 이미 끝난 달에 past 를 붙인다.
 * @returns {{ facts: object[], timing: object[] }}
 */
export function buildSajuCharmEvidence({ pillars, timeKnown = true, year, targetDate } = {}) {
  const natalInput = { ...(pillars || {}), hour: timeKnown ? pillars?.hour : null };
  const chart = normalizeShinsalChart({ pillars: natalInput, timeUnknown: !timeKnown });
  if (!chart.valid) return { facts: [], timing: [] };
  const months = Number.isInteger(year) ? solarTermMonthPillars([year, year + 1]) : null;
  const shinsal = computeShinsal({
    pillars: natalInput, timeUnknown: !timeKnown,
    luckRows: (months || []).map((row) => ({ scope: "wolwoon", ganji: row.stem + row.branch })),
  }, { twelveBasis: "both" });
  if (!shinsal.valid) return { facts: [], timing: [] };

  const label = Object.fromEntries(NATAL);
  const natalHits = (ruleId) => NATAL
    .map(([pillar]) => ({ pillar, hits: shinsal.hits.filter((hit) => hit.ruleId === ruleId && hit.pillar === pillar && hit.luckIndex === undefined) }))
    .filter((row) => row.hits.length);
  const timeNote = chart.timeUnknown ? " 태어난 시간을 몰라 시지는 보지 않았습니다." : "";

  // 도화: 연지·일지가 속한 삼합의 도화 글자(寅午戌→卯, 申子辰→酉, 巳酉丑→午, 亥卯未→子)가 네 지지 어디에 있는가.
  const bases = [["year", "연지", "yearBranch"], ["day", "일지", "dayBranch"]].map(([pillar, basis, basisKey]) => {
    const branch = chart.natal[pillar].branch;
    const group = samhapGroup(branch);
    return { basis, basisKey, branch: BRANCH_KO[branch], group: group.branches.map((char) => BRANCH_KO[char]).join(""), dohwa: BRANCH_KO[group.dohwa] };
  });
  const dohwaFound = natalHits("nyeonsal").map(({ pillar, hits }) => ({
    pillar: label[pillar], branch: BRANCH_KO[hits[0].char],
    basis: bases.filter((base) => hits.some((hit) => hit.basisKey === base.basisKey)).map((base) => base.basis),
  }));
  const facts = [{
    id: "dohwa", label: "도화", value: foundText(dohwaFound),
    plain: `${bases.map((base) => `${base.basis} ${base.branch}(${base.group}) 기준 도화는 ${base.dohwa}`).join(", ")}입니다. ${whereText(dohwaFound, timeNote)}`,
    source: "saju.shinsal.dohwa",
    detail: { found: dohwaFound, bases: bases.map(({ basisKey, ...rest }) => rest) },
  }];

  // 홍염: 일간으로 정한 지지 한 글자가 네 지지 어디에 있는가.
  const dayStem = chart.natal.day.stem;
  const hongyeomBranch = BRANCH_KO[HONGYEOM_BY_STEM[dayStem]];
  const hongyeomFound = natalHits("hongyeom").map(({ pillar, hits }) => ({ pillar: label[pillar], branch: BRANCH_KO[hits[0].char] }));
  facts.push({
    id: "hongyeom", label: "홍염", value: foundText(hongyeomFound),
    plain: `일간 ${STEM_KO[dayStem]} 기준 홍염은 ${hongyeomBranch}입니다. ${whereText(hongyeomFound, timeNote)}`,
    source: "saju.shinsal.hongyeom",
    detail: { found: hongyeomFound, dayStem: STEM_KO[dayStem], branch: hongyeomBranch },
  });

  const timing = [];
  if (months) {
    const luckHit = (ruleId, index) => shinsal.hits.some((hit) => hit.ruleId === ruleId && hit.pillar === "wolwoon" && hit.luckIndex === index);
    const value = months.map((row, index) => {
      const stemTenGod = tenGod(dayStem, row.stem);
      const branchTenGod = tenGod(dayStem, mainHidden(row.branch));
      const groups = [TEN_GOD_GROUP[stemTenGod], TEN_GOD_GROUP[branchTenGod]];
      const out = {
        month: row.month, term: row.term, from: row.from, until: row.until, pillar: koGanji(row.stem, row.branch),
        stemTenGod, branchTenGod,
        dohwa: luckHit("nyeonsal", index), hongyeom: luckHit("hongyeom", index),
        output: groups.includes("식상"), wealth: groups.includes("재성"),
      };
      if (typeof targetDate === "string" && row.until && row.until <= targetDate) out.past = true;
      return out;
    });
    timing.push({ id: "monthLuck", label: "월운", value, from: ["saju.monthPillars", "saju.shinsal", "saju.dayMaster"] });
  }
  return { facts, timing };
}
