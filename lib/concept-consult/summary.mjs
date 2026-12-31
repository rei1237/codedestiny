/**
 * 결과 맨 위에 놓는 요약(결론 한 줄·중요한 시기·오늘 할 일).
 * 서버가 저장한 판정 값과 완성된 마지막 장에서만 뽑는다. 새 계산도 LLM 호출도 없다.
 */
const LIMIT = 3;

const valueOf = (list, test) => (Array.isArray(list) ? list : []).find((item) => item?.id && item.value && test(item))?.value;

const FIRST_ITEM = /(?:^|[.!?\n])\s*(?:첫\s?번째|첫째)(?:는|로)?,?\s*(?:(?:[가-힣]+\s?)?할 일은\s)?([^\n]+?[.!?])(?=\s|$)/;
/** "이제 알려 드린다"는 예고이거나, "…입니다"로 끝나면서 "…하는 일/것/행동/연습입니다"가 아닌 문장은 할 일이 아니다. */
const PREVIEW = /(?:드립니다|드리겠습니다|할 일입니다)[.!]?$/;
const isAction = (line) => !PREVIEW.test(line) && (!/입니다[.!]?$/.test(line) || /는 (?:일|것|행동|연습)입니다[.!]?$/.test(line));

/** "무엇을: …" 칸 → "첫 번째는 …" 문장 → 첫 문장 순서로 찾는다. 할 일이 담기지 않은 문장이면 비운다. */
function firstAction(body) {
  const text = String(body || "").trim();
  if (!text) return "";
  const labeled = text.match(/무엇을\s*[:：]\s*([^\n]+?)(?=\s*(?:언제까지|어떻게 확인)\s*[:：]|\n|$)/);
  if (labeled) return labeled[1].trim();
  const line = text.split(/\n+/)[0].trim();
  const action = text.match(FIRST_ITEM)?.[1] || (line.match(/^.+?[.!?。！？](?=\s|$)/) || [line])[0];
  return isAction(action) ? action : "";
}

/**
 * @param {{ product?: { id?: string }, evidence?: { facts?: unknown, derived?: unknown, timing?: unknown }, chapters?: Array<{ id: string, body?: string }> }} result
 * @returns {{ verdict: string, detail: string, years: number[], months: string[], action: string }}
 */
export function conceptSummary({ product, evidence, chapters } = {}) {
  // 이 상담의 요약은 저장한 공간 제안이다. 사주 기본 근거에 딸려오는 매력 달은 표시하지 않는다.
  if (product?.id === "feng-shui") {
    const home = (id) => valueOf(evidence?.facts, (row) => row.id === id);
    return {
      verdict: home("homeBalance")?.title || "",
      detail: [home("homePalette")?.accent, home("homeDirection")?.place].filter(Boolean).join(" · "),
      years: [], months: [], action: home("homeRoutine")?.today || "",
    };
  }
  const judged = valueOf(evidence?.derived, ({ value }) => value.label || value.type || value.main);
  // 판매를 마친 옛 풀이는 저장된 단계 이름 대신 가장 강한 힘을 보인다(본문은 산 그대로 둔다).
  const verdict = product?.id === "saju-tier" && judged?.weapon ? { type: judged.weapon.name, line: judged.weapon.line } : judged;
  const windows = valueOf(evidence?.derived, ({ id }) => /Windows$/.test(id));
  // 시기 규칙이 없는 상품(홀림 사주)은 월운에서 매력 글자가 켜지는 달을 쓴다.
  const lit = windows ? null : valueOf(evidence?.timing, ({ id }) => id === "monthLuck");
  const months = windows?.months || (Array.isArray(lit) ? lit.filter((row) => !row.past && (row.dohwa || row.hongyeom)) : []);
  const last = (Array.isArray(chapters) ? chapters : []).at(-1);
  return {
    verdict: verdict ? verdict.label || verdict.type || verdict.main : "",
    detail: verdict ? verdict.line || (verdict.sub && verdict.sub !== "없음" ? verdict.sub : "") : "",
    years: (windows?.years || []).map((row) => Number(row.year)).filter(Boolean).slice(0, LIMIT),
    months: months.map((row) => row.month).filter(Boolean).slice(0, LIMIT),
    action: /action/.test(last?.id || "") ? firstAction(last.body) : "",
  };
}
