// 체계별 시기 행(timing row)과 동조·엇갈림 구간.
//
// 행 모양: { id, system, kind, label, start, end, precision: 'date'|'month'|'year'|'age', evidenceId, ... }
//   start/end 는 precision 에 맞춘 문자열('YYYY-MM-DD' | 'YYYY-MM' | 'YYYY')이며 끝은 그 기간을 포함한다.
//   precision 'age' 는 연도로 바꿀 기준이 없을 때만 쓰고 start/end 는 null, startAge/endAge 를 둔다.
//
// 이 모듈은 아무것도 다시 계산하지 않는다. 엔진이 이미 낸 값만 행으로 옮긴다(chart-facts 의 세 입력 모양 모두).
//   saju    대운: majorLuck.cycles — 교운일(startDate)이 있으면 precision 'date', 없으면 startYear~endYear 'year'.
//                 교운일은 절입 시각에서 거꾸로 센 근삿값이라 늘 approximate:true, approximation '무렵'.
//                 pillar 가 빈 0번 주기(교운 전)는 행을 만들지 않는다.
//           세운: yearlyLuck[] — 연 단위(입춘 경계라 양력 1월~입춘 전은 앞 해 세운이다. note 에 남긴다).
//           월운: monthlyLuck[] — start(절입 시각)의 날짜부터 다음 행의 시작까지. 마지막 행의 end 는 null(한 달로 본다).
//   ziwei   대한: majorLuck[] 의 startAge~endAge(세는 나이) → 연도 = 기준해 + 나이 − 1 (lib/ziwei-minor-limit.js 와 같은 식).
//                 기준해는 minorLuck.baseYear(세차 기준 출생해) 우선, 없으면 options.ziweiBirthYear. 둘 다 없으면 precision 'age'.
//           소한: minorLuck.entries[] (age·year). 유년: yearlyLuck(단건 또는 배열)·yearlyTimeline[] — 해마다 한 행.
//   vedic   마하다샤: vimshottariDasha(없으면 dasha).periods[] 와 현재 안타르다샤 한 행.
//   astrology: 이 모듈에서 행성 운행을 계산하지 않는다. js/core/astro/transits.js 의 AstroTransits.period 는 워커에서
//           부를 수 있지만(worker/lib/astro-section/yearly.js) 스위스 천체력 비동기 준비와 수백 일 표본이 들어간다.
//           호출자가 이미 계산한 결과를 점성 근거의 `transitPeriod`(events[]) 로 붙여 넘길 때만 행을 만든다.
//           없으면 status '해당 계산 없음'.
//   sukuyo·tarot: 시기 계산이 없다. 늘 '해당 계산 없음'.
//
// 동조·엇갈림(buildConcordanceZones): 같은 영역(domain)에서 서로 다른 두 체계의 의견 window 가 기간상 겹칠 때
//   같은 stance → '동조', advance↔pause → '엇갈림'. 같은 영역·같은 종류에서 겹치는 구간은 하나로 합친다.
//   동조 구간은 같은 stance 끼리만 합친다. stance 가 없거나 adapt 와 advance/pause 처럼 반대가 아닌 쌍은 구간을 만들지 않는다.
import { FUSION_SYSTEM_KEYS } from "../../worker/lib/fusion-expert-contract.js";
import { chartFacts } from "./chart-facts.mjs";

export const NO_CALCULATION = "해당 계산 없음";
export const CONCORDANCE = "동조";
export const DIVERGENCE = "엇갈림";
const SYSTEMS_WITHOUT_TIMING = new Set(["sukuyo", "tarot"]);
const OPPOSITE = { advance: "pause", pause: "advance" };

const pad = (n) => String(n).padStart(2, "0");
const isYear = (value) => Number.isInteger(Number(value)) && Number(value) > 0 && String(value).trim() !== "";
const dateOnly = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
};
const dateFromParts = (parts) => parts && isYear(parts.year) && parts.month && parts.day
  ? `${parts.year}-${pad(parts.month)}-${pad(parts.day)}` : dateOnly(parts);

function sajuRows(facts) {
  const rows = [];
  const cycles = Array.isArray(facts.majorLuck?.cycles) ? facts.majorLuck.cycles : [];
  cycles.forEach((cycle, index) => {
    if (!cycle?.pillar) return;
    const dated = dateOnly(cycle.startDate) && dateOnly(cycle.endDate);
    if (!dated && !(isYear(cycle.startYear) && isYear(cycle.endYear))) return;
    rows.push({
      id: `saju:daeun:${index}`, system: "saju", kind: "대운",
      label: cycle.label || `${cycle.pillar} 대운`,
      start: dated ? dateOnly(cycle.startDate) : String(cycle.startYear),
      end: dated ? dateOnly(cycle.endDate) : String(cycle.endYear),
      precision: dated ? "date" : "year",
      approximate: true, approximation: "무렵",
      pillar: cycle.pillar, stemTenGod: cycle.stemTenGod || null, isCurrent: cycle.isCurrent === true,
      evidenceId: `saju.expertEvidence.majorLuck.cycles.${index}`,
    });
  });
  const seen = new Set();
  (Array.isArray(facts.yearlyLuck) ? facts.yearlyLuck : []).forEach((row, index) => {
    if (!row?.pillar || !isYear(row.year) || seen.has(Number(row.year))) return;
    seen.add(Number(row.year));
    rows.push({
      id: `saju:seun:${row.year}`, system: "saju", kind: "세운", label: `${row.year}년 ${row.pillar} 세운`,
      start: String(row.year), end: String(row.year), precision: "year",
      note: "입춘 경계 — 양력 1월~입춘 전은 앞 해 세운", pillar: row.pillar, stemTenGod: row.stemTenGod || null,
      evidenceId: `saju.expertEvidence.yearlyLuck.${index}`,
    });
  });
  const months = (Array.isArray(facts.monthlyLuck) ? facts.monthlyLuck : [])
    .map((row, index) => ({ row, index, start: dateFromParts(row?.start) }))
    .filter((item) => item.row?.pillar && item.start);
  months.forEach(({ row, index, start }, i) => {
    rows.push({
      id: `saju:wolun:${start.slice(0, 7)}`, system: "saju", kind: "월운", label: `${start.slice(0, 7)} ${row.pillar} 월운`,
      start, end: months[i + 1]?.start ?? null, precision: "date",
      pillar: row.pillar, stemTenGod: row.stemTenGod || null,
      evidenceId: `saju.expertEvidence.monthlyLuck.${index}`,
    });
  });
  return rows;
}

function ziweiRows(facts, options) {
  const rows = [];
  const base = isYear(facts.minorLuck?.baseYear) ? Number(facts.minorLuck.baseYear)
    : isYear(options.ziweiBirthYear) ? Number(options.ziweiBirthYear) : null;
  (Array.isArray(facts.majorLuck) ? facts.majorLuck : []).forEach((item, index) => {
    if (!Number.isFinite(Number(item?.startAge)) || !Number.isFinite(Number(item?.endAge))) return;
    const startAge = Number(item.startAge), endAge = Number(item.endAge);
    rows.push({
      id: `ziwei:daehan:${startAge}`, system: "ziwei", kind: "대한",
      label: `${item.palaceName || ""} 대한 (${startAge}~${endAge}세)`.trim(),
      start: base ? String(base + startAge - 1) : null, end: base ? String(base + endAge - 1) : null,
      precision: base ? "year" : "age", startAge, endAge, palaceName: item.palaceName || null,
      evidenceId: `ziwei.expertEvidence.majorLuck.${index}`,
    });
  });
  (Array.isArray(facts.minorLuck?.entries) ? facts.minorLuck.entries : []).forEach((entry, index) => {
    if (!isYear(entry?.year)) return;
    rows.push({
      id: `ziwei:sohan:${entry.year}`, system: "ziwei", kind: "소한", label: `${entry.year}년 소한 ${entry.palaceName || ""}`.trim(),
      start: String(entry.year), end: String(entry.year), precision: "year", age: entry.age ?? null, palaceName: entry.palaceName || null,
      evidenceId: `ziwei.expertEvidence.minorLuck.entries.${index}`,
    });
  });
  const yearly = [];
  if (Array.isArray(facts.yearlyLuck)) facts.yearlyLuck.forEach((row, i) => yearly.push([row, `ziwei.expertEvidence.yearlyLuck.${i}`]));
  else if (facts.yearlyLuck) yearly.push([facts.yearlyLuck, "ziwei.expertEvidence.yearlyLuck"]);
  (Array.isArray(facts.yearlyTimeline) ? facts.yearlyTimeline : []).forEach((row, i) => yearly.push([row, `ziwei.expertEvidence.yearlyTimeline.${i}`]));
  const seen = new Set();
  for (const [row, evidenceId] of yearly) {
    if (!isYear(row?.year) || seen.has(Number(row.year))) continue;
    seen.add(Number(row.year));
    rows.push({
      id: `ziwei:yunyeon:${row.year}`, system: "ziwei", kind: "유년", label: `${row.year}년 유년 ${row.palaceName || ""}`.trim(),
      start: String(row.year), end: String(row.year), precision: "year", palaceName: row.palaceName || null, evidenceId,
    });
  }
  return rows;
}

function vedicRows(facts) {
  const key = facts.vimshottariDasha ? "vimshottariDasha" : facts.dasha ? "dasha" : null;
  if (!key) return [];
  const dasha = facts[key];
  const rows = [];
  (Array.isArray(dasha.periods) ? dasha.periods : []).forEach((period, index) => {
    const start = dateOnly(period?.startDate ?? period?.start), end = dateOnly(period?.endDate ?? period?.end);
    if (!period?.lord || !start || !end) return;
    rows.push({
      id: `vedic:maha:${index}`, system: "vedic", kind: "마하다샤", label: `${period.lord} 마하다샤`,
      start, end, precision: "date", lord: period.lord, evidenceId: `vedic.expertEvidence.${key}.periods.${index}`,
    });
  });
  const antar = [["currentAntardasha", dasha.currentAntardasha], ["currentAntardashaPeriod", dasha.currentAntardashaPeriod]]
    .find(([, value]) => value && typeof value === "object" && dateOnly(value.startDate) && dateOnly(value.endDate));
  if (antar) {
    const [field, value] = antar;
    rows.push({
      id: "vedic:antar:current", system: "vedic", kind: "안타르다샤", label: `${value.lord || ""} 안타르다샤`.trim(),
      start: dateOnly(value.startDate), end: dateOnly(value.endDate), precision: "date", lord: value.lord || null,
      evidenceId: `vedic.expertEvidence.${key}.${field}`,
    });
  }
  return rows;
}

function astrologyRows(facts) {
  const events = Array.isArray(facts.transitPeriod?.events) ? facts.transitPeriod.events : [];
  return events.flatMap((event, index) => {
    const start = dateOnly(event?.start?.date ?? event?.start), end = dateOnly(event?.end?.date ?? event?.end);
    if (!start || !end) return [];
    return [{
      id: `astrology:transit:${index}`, system: "astrology", kind: "트랜짓",
      label: [event.transit, event.type, event.natal].filter(Boolean).join(" "),
      start, end, precision: "date", tone: event.tone || null,
      evidenceId: `astrology.expertEvidence.transitPeriod.events.${index}`,
    }];
  });
}

const BUILDERS = { saju: sajuRows, ziwei: ziweiRows, vedic: vedicRows, astrology: astrologyRows };

/**
 * 체계별 차트 입력 맵에서 시기 행을 만든다.
 * @param {Record<string, object>} charts 체계 → 초융합 어댑터 결과 | 영냥이 DomainContext | 엔진 원본
 * @param {{ ziweiBirthYear?: number }} [options]
 * @returns {{ rows: object[], status: Record<string, { status: 'ok'|'해당 계산 없음', reason?: string, rows: number }> }}
 */
export function buildTimingRows(charts = {}, options = {}) {
  const rows = [];
  const status = {};
  for (const system of FUSION_SYSTEM_KEYS) {
    if (SYSTEMS_WITHOUT_TIMING.has(system)) {
      status[system] = { status: NO_CALCULATION, reason: "이 체계에는 시기 계산이 없다", rows: 0 };
      continue;
    }
    const facts = chartFacts(charts?.[system]);
    const built = facts ? BUILDERS[system](facts, options) : [];
    rows.push(...built);
    status[system] = built.length ? { status: "ok", rows: built.length }
      : { status: NO_CALCULATION, reason: !facts ? "입력 없음" : system === "astrology" ? "미리 계산한 transitPeriod 없음" : "시기 값 없음", rows: 0 };
  }
  return { rows, status };
}

/** 행의 기간을 [시작 ms, 끝 ms) 로 바꾼다. 연도로 놓을 수 없는 행(precision 'age')은 null. */
export function timingRowRange(row) {
  const begin = (value) => {
    const s = String(value || "");
    if (/^\d{4}$/.test(s)) return Date.UTC(Number(s), 0, 1);
    if (/^\d{4}-\d{2}$/.test(s)) return Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, 1);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
    return null;
  };
  const after = (value) => {
    const s = String(value || "");
    if (/^\d{4}$/.test(s)) return Date.UTC(Number(s) + 1, 0, 1);
    if (/^\d{4}-\d{2}$/.test(s)) return Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)), 1);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return begin(s) + 86400000;
    return null;
  };
  const start = begin(row?.start);
  if (start === null) return null;
  // 월운 마지막 행처럼 end 가 비면 한 달로 본다. 월운 end 는 다음 행의 시작일이라 그날은 빼고 센다.
  const end = row.end ? (row.kind === "월운" ? begin(row.end) : after(row.end)) : Date.UTC(new Date(start).getUTCFullYear(), new Date(start).getUTCMonth() + 1, new Date(start).getUTCDate());
  return end !== null && end > start ? [start, end] : null;
}

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * 같은 영역의 의견 window 가 겹치는 곳을 동조·엇갈림 구간으로 묶는다.
 * @param {Array<{system, domain, stance?, window?}>} opinions normalizeCouncilOpinions 결과
 * @param {{ rows: object[] }} timing buildTimingRows 결과
 */
export function buildConcordanceZones(opinions = [], timing = { rows: [] }) {
  const rowById = new Map((timing?.rows || []).map((row) => [row.id, row]));
  const placed = opinions.map((opinion, index) => {
    const row = opinion?.window ? rowById.get(opinion.window) : null;
    return { opinion, index, range: row ? timingRowRange(row) : null };
  }).filter((item) => item.range && ["advance", "pause", "adapt"].includes(item.opinion.stance));
  const pairs = [];
  for (let i = 0; i < placed.length; i += 1) for (let j = i + 1; j < placed.length; j += 1) {
    const a = placed[i], b = placed[j];
    if (a.opinion.system === b.opinion.system || a.opinion.domain !== b.opinion.domain) continue;
    const start = Math.max(a.range[0], b.range[0]), end = Math.min(a.range[1], b.range[1]);
    if (start >= end) continue;
    const kind = a.opinion.stance === b.opinion.stance ? CONCORDANCE
      : OPPOSITE[a.opinion.stance] === b.opinion.stance ? DIVERGENCE : null;
    if (kind) pairs.push({ kind, domain: a.opinion.domain, key: kind === CONCORDANCE ? a.opinion.stance : "", start, end, members: [a, b] });
  }
  const zones = [];
  for (const pair of pairs) {
    const zone = zones.find((z) => z.kind === pair.kind && z.domain === pair.domain && z.key === pair.key && pair.start < z.end && z.start < pair.end);
    if (zone) {
      zone.start = Math.min(zone.start, pair.start);
      zone.end = Math.max(zone.end, pair.end);
      pair.members.forEach((member) => zone.members.set(member.index, member));
    } else {
      zones.push({ ...pair, members: new Map(pair.members.map((member) => [member.index, member])) });
    }
  }
  return zones.map((zone) => {
    const members = [...zone.members.values()].sort((a, b) => a.index - b.index);
    return {
      kind: zone.kind, domain: zone.domain,
      start: isoDay(zone.start), end: isoDay(zone.end - 86400000),
      systems: [...new Set(members.map((m) => m.opinion.system))],
      stances: Object.fromEntries(members.map((m) => [m.opinion.system, m.opinion.stance])),
      windows: [...new Set(members.map((m) => m.opinion.window))],
      opinionIndexes: members.map((m) => m.index),
    };
  });
}
