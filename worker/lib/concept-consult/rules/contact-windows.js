// 움직이기 좋은 때 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/reunion-reading.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 앞으로 여섯 달(절기 달) 가운데 월지가 내 일지와 육합·삼합인 달을 고르고, 그 달이 상대 일지를 충하면 뺀다.
// 입력은 timing 의 monthLuck, facts 의 pairClash(두 사람 일지), input.targetDate(기준일)뿐이다. 이미 끝난 달은 기준일로 직접 걸러 권하지 않는다.
// 고른 달은 내 쪽 흐름이 부드러운 때일 뿐 상대의 응답을 뜻하지 않는다. 현재 시각·난수·네트워크를 쓰지 않는다.
import { BRANCH_KO, BRANCH_CHUNG } from "../../../../lib/saju/natal-core/tables.mjs";
import { branchPairRelations } from "../evidence/saju-pair.js";

export const CONTACT_WINDOWS_RULE = "contactWindows";
export const CONTACT_WINDOWS_VERSION = 1;
export const CONTACT_WINDOW_MONTHS = 6;

const BRANCH_OF = Object.fromEntries(Object.entries(BRANCH_KO).map(([han, ko]) => [ko, han]));
const branchOf = (text) => { const ch = String(text || "").trim(); return BRANCH_KO[ch] ? ch : BRANCH_OF[ch] || null; };
const fail = (message) => { throw Object.assign(new Error(`contact-windows: ${message}`), { code: "CONCEPT_RULE_INPUT" }); };

export function contactWindowsRule({ facts = [], timing = [], input = {} } = {}) {
  const targetDate = String(input?.targetDate || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) fail("기준일이 없다");
  const day = facts.find((row) => row?.id === "pairClash")?.detail?.day;
  const mine = branchOf(day?.me);
  const theirs = branchOf(day?.partner);
  if (!mine || !theirs) fail("두 사람의 일지 근거가 모자라다");
  const rows = timing.find((row) => row?.id === "monthLuck")?.value;
  if (!Array.isArray(rows) || !rows.length) fail("월운 근거가 없다");

  // 끝나는 날이 기준일보다 뒤인 달만, 이른 순서로 여섯 달.
  const ahead = rows.filter((row) => row?.from && (!row.until || row.until > targetDate))
    .sort((a, b) => String(a.from).localeCompare(String(b.from))).slice(0, CONTACT_WINDOW_MONTHS);
  const months = [];
  const excluded = [];
  for (const row of ahead) {
    const branch = branchOf([...String(row.pillar || "").trim()][1]);
    const tie = branch ? branchPairRelations(mine, branch).find((name) => name === "육합" || name === "삼합") : null;
    if (!tie) continue;
    const base = { month: row.month, pillar: row.pillar };
    const reason = `월지 ${BRANCH_KO[branch]}·내 일지 ${BRANCH_KO[mine]} ${tie}`;
    if (BRANCH_CHUNG[branch] === theirs) {
      excluded.push({ ...base, reason: `${reason}, 월지 ${BRANCH_KO[branch]}·상대 일지 ${BRANCH_KO[theirs]} 충` });
    } else {
      months.push({ ...base, from: row.from > targetDate ? row.from : targetDate, until: row.until || null, reason });
    }
  }
  return {
    id: CONTACT_WINDOWS_RULE,
    version: CONTACT_WINDOWS_VERSION,
    value: {
      months,
      excluded,
      window: { from: targetDate, months: ahead.length },
      note: months.length
        ? "고른 달은 내 쪽 흐름이 부드러운 때다. 상대의 응답을 뜻하지 않으며, 상대가 연락을 거절했다면 이 달에도 연락하지 않는다."
        : "앞으로 여섯 달 안에는 고른 달이 없다. 날짜를 억지로 잡지 않는다.",
    },
    from: ["monthLuck", "pairClash"],
  };
}
