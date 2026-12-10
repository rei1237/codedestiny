import { fusionSubchapters, FUSION_DOMAIN_CHAPTERS, FUSION_DEPTH_CHAPTERS } from "../fusion-premium-report.js";
// 초융합 텍스트 PDF 의 **문서 구성**. 조판(jsPDF)·DOM·네트워크를 하나도 타지 않는 순수 모듈이다.
//
// 왜 .ts 가 아니라 .js 인가: 이 레포의 Jest 에는 TypeScript 프리셋이 없고(jest.config.cjs 주석 참고)
// package-lock.json 을 건드릴 수 없어 새로 넣을 수도 없다. 구성 로직을 여기 JS 로 두면
// verify 스크립트가 **실제로 실행해** "빠진 장·빈 장·개인정보 유출"을 잴 수 있다.
// export-fusion-report-pdf.ts 는 이 결과를 받아 그리기만 한다.

/** @typedef {{kind: 'body'|'lead'|'heading'|'caption', text: string}|{kind: 'bullets', items: string[]}|{kind: 'visual'}|{kind: 'keyvalue', rows: {label: string, value: string}[]}|{kind: 'grid', table: {headers: string[], rows: string[][], firstColumnMm?: number}}} FusionReportBlock */
/** @typedef {{ title?: string, content?: string, keyPoints?: string[] }} FusionReportSection */

export const FUSION_REPORT_SECTIONS = Object.freeze([
  { key: "sajuSection", fallbackTitle: "사주" },
  { key: "ziweiSection", fallbackTitle: "자미두수" },
  { key: "vedicSection", fallbackTitle: "베다점" },
  { key: "sukuyoSection", fallbackTitle: "숙요점" },
  { key: "astrologySection", fallbackTitle: "점성술" },
  { key: "tarotSection", fallbackTitle: "타로" },
  { key: "integratedReading", fallbackTitle: "여섯 체계 통합 리딩" },
]);

// 초융합 v3 회의 발언자 표시 이름(components/fortune/master-profiles.ts fusionNarrators 와 같다).
const COUNCIL_SPEAKER_NAMES = Object.freeze({ neo: "네오", musung: "무성", hanbi: "서한비", yun: "윤달", yeoni: "연이", chair: "의장" });
const COUNCIL_DOMAIN_NAMES = Object.freeze({ timing: "시기", relationship: "관계", psychology: "마음", work: "일", money: "돈", health: "건강 리듬" });

// 회의 근거층 표(app/fusion-fortune/FusionCouncil.tsx 와 같은 이름표·순서·칸 문구).
const COUNCIL_SYSTEMS = Object.freeze(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"]);
const COUNCIL_SYSTEM_LABELS = Object.freeze({ saju: "사주", ziwei: "자미두수", vedic: "베다", sukuyo: "숙요", astrology: "점성", tarot: "타로" });
const COUNCIL_DOMAIN_ORDER = Object.freeze(["timing", "relationship", "psychology", "work", "money", "health"]);
const COUNCIL_CELL_TEXT = Object.freeze({ agree: "같음", conflict: "반대", neutral: "중립", none: "근거 없음" });
const COUNCIL_STATUS_TEXT = Object.freeze({ resolved: "합의", split: "갈림", single: "한 체계만", unstated: "입장 없음" });

/**
 * 저장된 councilEvidence 로 영역별 합의표·시기 근거 표 블록을 만든다. 화면 CouncilMatrix·CouncilTimeline 과 같은 값이다.
 * 근거층이 없는 결과(v2·회의 전 결과)는 빈 배열 — PDF 는 예전과 같다.
 */
export function councilEvidenceBlocks(evidence) {
  const blocks = [];
  const domains = evidence?.matrix?.domains;
  const rows = domains && typeof domains === "object"
    ? COUNCIL_DOMAIN_ORDER.filter((domain) => domains[domain] && domains[domain].status !== "none")
    : [];
  if (rows.length) {
    blocks.push({ kind: "heading", text: "영역별 합의표" });
    blocks.push({ kind: "caption", text: "각 체계가 그 영역에서 낸 입장이 결론과 같은지, 반대인지를 칸마다 적었습니다." });
    blocks.push({ kind: "grid", table: {
      headers: ["영역", ...COUNCIL_SYSTEMS.map((system) => COUNCIL_SYSTEM_LABELS[system])],
      rows: rows.map((domain) => {
        const status = COUNCIL_STATUS_TEXT[domains[domain].status];
        return [`${COUNCIL_DOMAIN_NAMES[domain]}${status ? ` · ${status}` : ""}`,
          ...COUNCIL_SYSTEMS.map((system) => COUNCIL_CELL_TEXT[domains[domain]?.cells?.[system]] || COUNCIL_CELL_TEXT.none)];
      }),
      firstColumnMm: 34,
    } });
  }
  const range = (row) => row.precision === "age" && row.startAge != null
    ? `${row.startAge}~${row.endAge}세`
    : !row.start ? "기간 자료 없음" : !row.end || row.start === row.end ? row.start : `${row.start} – ${row.end}`;
  const timing = (Array.isArray(evidence?.timingRows) ? evidence.timingRows : [])
    .filter((row) => COUNCIL_SYSTEM_LABELS[row?.system] && cleanReportText(row?.label, 200))
    .sort((a, b) => COUNCIL_SYSTEMS.indexOf(a.system) - COUNCIL_SYSTEMS.indexOf(b.system));
  if (timing.length) {
    blocks.push({ kind: "heading", text: "체계별 시기 근거" });
    blocks.push({ kind: "grid", table: {
      headers: ["체계", "근거", "기간"],
      rows: timing.map((row) => [COUNCIL_SYSTEM_LABELS[row.system], cleanReportText(row.label, 200), `${cleanReportText(range(row), 80)}${row.approximate ? " 무렵" : ""}`]),
      firstColumnMm: 24,
    } });
  }
  return blocks;
}

export function cleanReportText(value, max = 60000) {
  return String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
}

/**
 * 결과 JSON 을 장(chapter) 목록으로 옮긴다.
 *
 * @param {object} result 배달된 초융합 결과
 * @param {{ includeVisual?: boolean }} [options] 도표 캡처에 성공했을 때만 그 장을 넣는다
 * @returns {{ kicker: string, title: string, blocks: FusionReportBlock[] }[]}
 */
export function buildFusionReportPlan(result = {}, { includeVisual = false } = {}) {
  const chapters = [];
  const push = (kicker, title, blocks) => {
    const kept = blocks.filter(Boolean);
    // 빈 장은 만들지 않는다 — 제목만 있는 페이지가 곧 "빈 페이지"다.
    if (kept.length) chapters.push({ kicker, title, blocks: kept });
  };
  const list = (items, heading) => {
    const kept = (items || []).map((item) => cleanReportText(item, 600)).filter(Boolean);
    return kept.length ? [{ kind: "heading", text: heading }, { kind: "bullets", items: kept }] : [];
  };

  const sectionBlocks = section => {
    const subchapters = fusionSubchapters(section);
    return subchapters.length ? subchapters.flatMap(chapter => [
      { kind: "heading", text: chapter.title }, { kind: "body", text: chapter.paragraphs.join("\n\n") },
    ]) : [{ kind: "body", text: cleanReportText(section?.content) }];
  };
  if (result.consultationPlan) push("상담 질문", cleanReportText(result.consultationPlan.question), list(result.consultationPlan.questions?.map(q => q.title), "이번 상담이 답할 질문"));
  const opening = cleanReportText(result.openingMessage);
  const summary = cleanReportText(result.executiveSummary);
  push("여는 말", "이번 리딩이 답하려는 것", [
    opening ? { kind: "lead", text: opening } : null,
    summary ? { kind: "heading", text: "한 문단 요약" } : null,
    summary ? { kind: "body", text: summary } : null,
  ]);

  if (includeVisual) {
    push("한눈에", "여섯 체계가 가리키는 방향", [
      { kind: "visual" },
      { kind: "caption", text: "체계별 신호 강도 · 12개월 시기 라인 · 교차 검증. 사람을 평가하는 점수가 아닙니다." },
    ]);
  }

  // v3 심화 장은 그 체계 장 바로 뒤에 싣는다. 심화 키가 없는 v2 결과는 예전 구성과 같다.
  const reportSections = FUSION_REPORT_SECTIONS.flatMap(entry => [entry, ...FUSION_DEPTH_CHAPTERS
    .filter(depth => `${depth.system}Section` === entry.key).map(depth => ({ key: depth.key, fallbackTitle: depth.label }))]);
  for (const { key, fallbackTitle } of reportSections) {
    const section = result[key];
    const content = cleanReportText(section?.content);
    if (!content) continue;
    push(fallbackTitle, cleanReportText(section?.title, 200) || fallbackTitle, [
      ...list(section?.keyPoints, "이 장의 핵심"),
      ...sectionBlocks(section),
    ]);
  }
  // 초융합 v3 회의(result.council)는 있을 때만 장을 만든다 — 없으면 예전 구성과 같다.
  const council = result.council;
  const turns = (council?.turns || []).map((turn) => {
    const line = cleanReportText(turn?.line, 2000);
    return line ? `${COUNCIL_SPEAKER_NAMES[turn.speaker] || cleanReportText(turn?.speaker, 40)}: ${line}` : "";
  }).filter(Boolean);
  if (turns.length) {
    const consensus = cleanReportText(council.consensus, 2000);
    const split = (council.split || []).map((item) => {
      const summary = cleanReportText(item?.summary, 600);
      if (!summary) return "";
      const domain = COUNCIL_DOMAIN_NAMES[item.domain];
      const criterion = cleanReportText(item?.criterion, 600);
      return `${domain ? `${domain} — ` : ""}${summary}${criterion ? ` (판단 기준: ${criterion})` : ""}`;
    }).filter(Boolean);
    push("마스터 회의", "여섯 체계 마스터의 회의 기록", [
      { kind: "body", text: turns.join("\n\n") },
      consensus ? { kind: "heading", text: "모인 결론" } : null,
      consensus ? { kind: "body", text: consensus } : null,
      ...list(split, "갈린 지점"),
      ...councilEvidenceBlocks(result.councilEvidence),
    ]);
  }
  // v2 영역별 장. 빠진 장(배달 우선으로 비어 온 장)은 위와 같이 장을 만들지 않는다.
  for (const { key, label } of FUSION_DOMAIN_CHAPTERS) {
    const section = result[key];
    if (!cleanReportText(section?.content)) continue;
    push(`영역별 상담 · ${label}`, cleanReportText(section?.title, 200) || label, [
      ...list(section?.keyPoints, "이 장의 핵심"),
      ...sectionBlocks(section),
    ]);
  }

  const verdict = result.finalVerdict;
  const rationale = cleanReportText(verdict?.rationale);
  if (rationale && result.expertMeta?.complete !== false) {
    const headline = cleanReportText(verdict?.headline, 400);
    const confidence = Number(verdict?.confidence);
    const stances = (verdict?.systemVerdicts || [])
      .map((item) => `${cleanReportText(item?.label, 40)} — ${cleanReportText(item?.note, 400)}`)
      .filter((line) => line.replace(/[—\s]/g, "").length > 1);
    push("결론", "여섯 체계의 최종 교차 판정", [
      headline ? { kind: "lead", text: headline } : null,
      !result.expertMeta && Number.isFinite(confidence) ? { kind: "caption", text: `체계 간 합의 ${Math.round(confidence)}%` } : null,
      ...(stances.length ? [{ kind: "heading", text: "체계별 입장" }, { kind: "bullets", items: stances }] : []),
      { kind: "heading", text: "이 결론이 남는 이유" },
      { kind: "body", text: rationale },
      ...list(verdict?.doNow, "지금 할 것"),
      ...list(verdict?.avoid, "피할 것"),
    ]);
  }

  const timing = result.timingAndAction;
  const timingContent = cleanReportText(timing?.content);
  if (timingContent) {
    push("시기와 행동", cleanReportText(timing?.title, 200) || "앞으로 12개월", [
      ...sectionBlocks(timing),
      ...list(timing?.luckyActions, "이번 흐름에서 해볼 일"),
      ...list(timing?.cautionPatterns, "주의해서 볼 반복 패턴"),
    ]);
  }

  const crossCheck = result.evidenceCrossCheck;
  if (crossCheck) for (const kind of ["aligned", "divergent"]) {
    const labels = { saju: "사주", ziwei: "자미두수", vedic: "베다점", sukuyo: "숙요점", astrology: "점성술", tarot: "타로" };
    const rows = (crossCheck[kind] || []).map(entry => ({ kind: "keyvalue", rows: entry.positions.map(position => ({label: labels[position.system] || position.system, value: [entry.period, position.summary].join(" · ")})) }));
    push("근거 대조", kind === "aligned" ? "같은 방향을 가리키는 근거" : "다른 조건을 살펴야 하는 근거", rows);
  }
  if (result.tarotCards?.length) push("실제 카드", "저장된 타로 배치", list(result.tarotCards.map(card => [card.positionKey, card.name, card.orientation === "reversed" ? "역방향" : "정방향", card.meaningSummary].join(" · ")), "여섯 카드"));
  const closing = cleanReportText(result.closingMessage);
  push("맺음말", "마지막으로", [closing ? { kind: "lead", text: closing } : null]);

  return chapters;
}

/** 조판 없이 본문 글자 수만 센다 — 캡처 PDF 와 분량을 비교할 때 쓴다. */
export function countFusionReportChars(chapters = []) {
  return chapters.reduce((total, chapter) => total + chapter.blocks.reduce((sum, block) => {
    if (block.kind === "bullets") return sum + block.items.join("").length;
    if (block.kind === "keyvalue") return sum + block.rows.map(row => row.label + row.value).join("").length;
    return sum + String(block.text || "").length;
  }, chapter.title.length), 0);
}
