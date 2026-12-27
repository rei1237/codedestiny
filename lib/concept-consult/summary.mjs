/**
 * 결과 맨 위에 놓는 요약(결론 한 줄·중요한 시기·오늘 할 일).
 * 서버가 저장한 판정 값과 완성된 마지막 장에서만 뽑는다. 새 계산도 LLM 호출도 없다.
 */
const LIMIT = 3;

const valueOf = (list, test) => (Array.isArray(list) ? list : []).find((item) => item?.id && item.value && test(item))?.value;

/** "무엇을: …" 칸이 있으면 그 글, 없으면 첫 문장. */
function firstAction(body) {
  const text = String(body || "").trim();
  if (!text) return "";
  const labeled = text.match(/무엇을\s*[:：]\s*([^\n]+?)(?=\s*(?:언제까지|어떻게 확인)\s*[:：]|\n|$)/);
  if (labeled) return labeled[1].trim();
  const line = text.split(/\n+/)[0].trim();
  return (line.match(/^.+?[.!?。！？](?=\s|$)/) || [line])[0];
}

/**
 * @param {{ evidence?: { derived?: unknown, timing?: unknown }, chapters?: Array<{ id: string, body?: string }> }} result
 * @returns {{ verdict: string, detail: string, years: number[], months: string[], action: string }}
 */
export function conceptSummary({ evidence, chapters } = {}) {
  const verdict = valueOf(evidence?.derived, ({ value }) => value.label || value.type || value.main);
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
