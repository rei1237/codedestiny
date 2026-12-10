"use client";
import {
  CELL_CLASS, CELL_TEXT, COUNCIL_DOMAIN_NAMES, COUNCIL_SYSTEMS, COUNCIL_SYSTEM_LABELS, CellMark, STATUS_TEXT, cellOf, conclusionText,
  type FusionCouncilData, type FusionCouncilEvidence,
} from "./FusionCouncil";
import styles from "./fusion-fortune.module.css";

// 초융합 v3 결과의 "한눈에" 시각 요약. 회의(result.council)가 있는 결과에서만 그린다.
// 값은 저장된 구조 필드(council·councilEvidence·consultationPlan·tarotCards)에서만 읽는다 — 본문 글을 파싱하지 않는다.
// 값이 없으면 그 줄을 그리지 않는다(빈 껍데기 금지).

type Domains = NonNullable<NonNullable<FusionCouncilEvidence["matrix"]>["domains"]>;
const rangeText = (start?: string | null, end?: string | null) => !start ? "" : !end || start === end ? start : `${start} – ${end}`;

/** (a) 결과 맨 위 한눈 요약: 질문·모인 결론·합의/갈림 수·같은 때를 가리킨 구간. */
export function CouncilGlance({ question, council, evidence }: { question?: string; council: FusionCouncilData; evidence?: FusionCouncilEvidence }) {
  const domains = evidence?.matrix?.domains;
  const statuses = domains ? Object.values(domains).map((item) => item.status).filter((status) => status !== "none") : [];
  const counts = (["resolved", "split", "single"] as const).map((status) => [status, statuses.filter((item) => item === status).length] as const);
  const splitCount = domains ? counts[1][1] : (council.split || []).length;
  const together = (evidence?.zones || []).filter((zone) => zone.kind === "동조");
  return <section aria-labelledby="fusion-glance-heading" data-council-glance className="rounded-[1.25rem] border border-[rgba(232,213,163,0.3)] bg-[var(--fx-surface)] px-4 py-5 sm:px-6">
    <p id="fusion-glance-heading" className="m-0 font-display text-[0.72rem] uppercase tracking-[0.3em] text-[var(--fx-gold-2)]">한눈에 보기</p>
    {question && <p className="m-0 mt-3 text-[0.85rem] text-[var(--fx-ink-3)] [text-wrap:pretty]">질문 <span className="ml-1 text-[0.95rem] text-[var(--fx-ink-1)]">{question}</span></p>}
    <p className="m-0 mt-3 text-[0.85rem] text-[var(--fx-mint)]">모인 결론</p>
    <p className={`m-0 mt-1 line-clamp-4 ${styles.reading} text-[var(--fx-ink-1)] [text-wrap:pretty]`}>{council.consensus}</p>
    <dl className="m-0 mt-4 grid grid-cols-3 gap-2" data-council-glance-counts>
      {domains ? counts.map(([status, count]) => <div key={status} data-status={status} className={`rounded-xl border px-2 py-2.5 text-center ${status === "split" ? "border-[rgba(232,213,163,0.34)]" : "border-white/[0.1]"}`}>
        <dt className="text-[0.78rem] text-[var(--fx-ink-3)]">{STATUS_TEXT[status]}</dt>
        <dd className={`m-0 mt-0.5 font-display text-[1.25rem] tabular-nums ${status === "split" ? "text-[var(--fx-gold)]" : "text-[var(--fx-ink-1)]"}`}>{count}<span className="ml-0.5 text-[0.75rem] text-[var(--fx-ink-3)]">영역</span></dd>
      </div>) : <div data-status="split" className="col-span-3 rounded-xl border border-white/[0.1] px-3 py-2.5 text-[0.88rem] text-[var(--fx-ink-2)]">갈린 영역 <b className="font-display text-[var(--fx-gold)]">{splitCount}</b></div>}
    </dl>
    {evidence && <div className="mt-4" data-council-glance-zones>
      <p className="m-0 text-[0.85rem] text-[var(--fx-ink-3)]">여러 체계가 같은 때를 가리킨 구간</p>
      {together.length ? <ul className="m-0 mt-1.5 grid list-none gap-1.5 p-0">
        {together.map((zone, index) => <li key={index} className="rounded-lg bg-[rgba(134,220,184,0.1)] px-3 py-2 text-[0.88rem] text-[var(--fx-ink-1)] ring-1 ring-inset ring-[rgba(134,220,184,0.45)]">
          <span aria-hidden="true" className="mr-1.5 text-[var(--fx-mint)]">◆</span>{COUNCIL_DOMAIN_NAMES[zone.domain] || zone.domain} · <span className="whitespace-nowrap tabular-nums">{rangeText(zone.start, zone.end)}</span>
          <span className="ml-1.5 text-[0.8rem] text-[var(--fx-ink-3)]">{zone.systems.map((system) => COUNCIL_SYSTEM_LABELS[system] || system).join("·")}</span>
        </li>)}
      </ul> : <p className="m-0 mt-1 text-[0.88rem] text-[var(--fx-ink-2)]">같은 때를 함께 가리킨 구간은 없었습니다.</p>}
    </div>}
  </section>;
}

// 근거 경로(체계.expertEvidence.키)의 키 → 화면 이름. 뜻이 분명한 키만 둔다. 모르는 키는 보이지 않는다.
const EVIDENCE_NAMES: Record<string, Record<string, string>> = {
  saju: { majorLuck: "대운", yearlyLuck: "세운", gyeokguk: "격국", hiddenStemExposures: "지장간 투출", pillars: "원국" },
  ziwei: { lifePalace: "명궁", bodyPalace: "신궁", palaces: "12궁", majorLuck: "대한", minorLuck: "소한", yearlyLuck: "유년" },
  vedic: { dasha: "다샤", lagna: "라그나", moonNakshatra: "달 낙샤트라" },
  sukuyo: { birth: "본명숙" },
  astrology: { ascendant: "상승궁", planets: "행성 배치", aspects: "애스펙트", transits: "트랜짓" },
};

/** (d) 체계 장 머리의 근거 칩: 엔진이 계산한 시기 이름·뽑힌 카드(값) + 의견이 짚은 근거 항목 이름. */
export function SystemEvidenceChips({ system, evidence, tarotCards }: { system: string; evidence?: FusionCouncilEvidence; tarotCards?: { name: string; orientation?: string }[] }) {
  const values = system === "tarot"
    ? (tarotCards || []).filter((card) => card?.name).map((card) => `${card.name}${card.orientation === "reversed" ? " (역)" : ""}`)
    : (evidence?.timingRows || []).filter((row) => row.system === system && row.label).map((row) => row.label);
  const names = EVIDENCE_NAMES[system] || {};
  const consulted = [...new Set((evidence?.opinions || []).filter((opinion) => opinion.system === system)
    .flatMap((opinion) => opinion.evidenceIds || []).map((id) => names[String(id).split(".")[2] || ""]).filter(Boolean))];
  const shown = [...new Set(values)];
  if (!shown.length && !consulted.length) return null;
  return <div className="mt-3 flex flex-wrap items-center gap-1.5" data-council-evidence-chips={system}>
    <span className="mr-1 text-[0.78rem] text-[var(--fx-ink-3)]">{shown.length ? "계산 근거" : "살핀 근거"}</span>
    {shown.map((label) => <span key={`v-${label}`} className="rounded-full border border-[rgba(232,213,163,0.4)] bg-[rgba(232,213,163,0.08)] px-2.5 py-1 text-[0.8rem] text-[var(--fx-gold)]">{label}</span>)}
    {consulted.map((label) => <span key={`c-${label}`} className="rounded-full border border-white/[0.14] px-2.5 py-1 text-[0.8rem] text-[var(--fx-ink-2)]">{label}</span>)}
  </div>;
}

// 영역 장 → 회의 영역. 관계 계열 세 장은 같은 '관계' 행을 본다.
const CHAPTER_DOMAIN: Record<string, string> = {
  natureSection: "psychology", lifeCycleSection: "timing", loveSection: "relationship", marriageSection: "relationship",
  wealthSection: "money", careerSection: "work", healthSection: "health", relationsSection: "relationship",
};

/** (e) 영역 장 머리: 그 영역의 합의 상태·결론과 여섯 체계의 입장 기호. 의견이 없는 영역이면 그리지 않는다. */
export function DomainAgreementStrip({ chapterKey, evidence }: { chapterKey: string; evidence?: FusionCouncilEvidence }) {
  const domain = CHAPTER_DOMAIN[chapterKey];
  const domains: Domains | undefined = evidence?.matrix?.domains;
  const row = domain && domains ? domains[domain] : undefined;
  if (!domain || !domains || !row || row.status === "none") return null;
  const conclusion = conclusionText(row.conclusion);
  return <div className="mt-3 rounded-xl border border-white/[0.09] bg-white/[0.03] px-3 py-2.5" data-council-domain-strip={domain} data-status={row.status}>
    <p className="m-0 text-[0.82rem] text-[var(--fx-ink-3)]">
      여섯 체계의 입장 · {COUNCIL_DOMAIN_NAMES[domain]} 영역
      {STATUS_TEXT[row.status] && <b className={`ml-1.5 font-normal ${row.status === "split" ? "text-[var(--fx-gold)]" : "text-[var(--fx-ink-1)]"}`}>{STATUS_TEXT[row.status]}</b>}
      {conclusion && <span className="ml-1.5 text-[var(--fx-ink-1)]">· 결론 {conclusion}</span>}
    </p>
    <ul className="m-0 mt-2 grid list-none grid-cols-3 gap-1.5 p-0 sm:grid-cols-6">
      {COUNCIL_SYSTEMS.map((system) => { const cell = cellOf(domains, domain, system); return <li key={system} data-cell={cell} className={`rounded-lg px-1.5 py-1.5 text-center text-[0.78rem] leading-tight ${CELL_CLASS[cell]} ${cell === "none" ? "border border-white/[0.08]" : ""}`}>
        <span className="block text-[var(--fx-ink-2)]">{COUNCIL_SYSTEM_LABELS[system]}</span>
        <span className="mt-0.5 block"><CellMark cell={cell} />{CELL_TEXT[cell]}</span>
      </li>; })}
    </ul>
  </div>;
}
