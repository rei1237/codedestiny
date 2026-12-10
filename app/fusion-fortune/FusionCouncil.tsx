"use client";
import { FUSION_NARRATOR_BY_KEY } from "@/lib/fusion-premium-report";
import { fusionNarrators } from "@/components/fortune/master-profiles";
import { ThreadAvatar } from "./fusion-thread";
import styles from "./fusion-fortune.module.css";

// 초융합 v3 마스터 회의 장(result.council·result.councilEvidence). 회의가 없는 결과에는 그리지 않는다.
// 서버 근거층은 lib/fusion-council/*.mjs 에 있지만 워커 계약을 끌어오므로 클라이언트에서는 이름표만 같은 값으로 둔다
// (__tests__/ui/fusion-council-ui.test.mjs 가 원본과 같은지 확인한다). 한국어 생성분에서만 그린다.
export type CouncilSpeaker = "neo" | "musung" | "hanbi" | "yun" | "yeoni" | "chair";
export type FusionCouncilData = {
  version?: string;
  turns: { speaker: CouncilSpeaker | string; domain?: string; line: string; evidenceIds?: string[] }[];
  consensus: string;
  split?: { domain?: string; summary: string; criterion?: string }[];
};
export type Cell = "agree" | "conflict" | "neutral" | "none";
export type FusionCouncilEvidence = {
  matrix?: { domains?: Record<string, { status: string; conclusion?: string | null; cells?: Record<string, Cell>; splitReason?: string | null }> };
  zones?: { kind: string; domain: string; start: string; end: string; systems: string[] }[];
  opinions?: { system: string; domain: string; evidenceIds?: string[] }[];
  timingStatus?: Record<string, string>;
  timingRows?: { id: string; system: string; kind: string; label: string; start: string | null; end: string | null; precision?: string; startAge?: number; endAge?: number; approximate?: boolean }[];
};

export const COUNCIL_SYSTEMS = ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"] as const;
export const COUNCIL_SYSTEM_LABELS: Record<string, string> = { saju: "사주", ziwei: "자미두수", vedic: "베다", sukuyo: "숙요", astrology: "점성", tarot: "타로" };
export const COUNCIL_DOMAIN_ORDER = ["timing", "relationship", "psychology", "work", "money", "health"] as const;
export const COUNCIL_DOMAIN_NAMES: Record<string, string> = { timing: "시기", relationship: "관계", psychology: "마음", work: "일", money: "돈", health: "건강 리듬" };
export const NO_CALCULATION = "해당 계산 없음";
export const CELL_TEXT: Record<Cell, string> = { agree: "같음", conflict: "반대", neutral: "중립", none: "근거 없음" };
// 색만으로 가르지 않게 칸마다 기호를 함께 둔다(색맹·흑백 인쇄).
export const CELL_MARK: Record<Cell, string> = { agree: "○", conflict: "×", neutral: "△", none: "–" };
// 판정 패널(STANCE_CLASS)과 같은 색을 쓴다 — 같은 뜻이 다른 색으로 읽히지 않게.
export const CELL_CLASS: Record<Cell, string> = {
  agree: "bg-[rgba(134,220,184,0.18)] text-[var(--fx-mint)]",
  conflict: "bg-[rgba(244,190,209,0.18)] text-[var(--fx-rose)]",
  neutral: "bg-white/[0.06] text-[var(--fx-ink-3)]",
  none: "text-[var(--fx-ink-3)]",
};
export const STATUS_TEXT: Record<string, string> = { resolved: "합의", split: "갈림", single: "한 체계만", unstated: "입장 없음" };
// 합의 매트릭스의 결론은 입장 코드다(lib/fusion-council/agreement-matrix.mjs). 코드가 아니면 저장된 글을 그대로 보인다.
const STANCE_TEXT: Record<string, string> = { advance: "추진", pause: "멈춤", adapt: "조율", conditional: "조건부" };
export const conclusionText = (value?: string | null) => (value ? STANCE_TEXT[value] || value : "");
export const cellOf = (domains: NonNullable<NonNullable<FusionCouncilEvidence["matrix"]>["domains"]>, domain: string, system: string): Cell => domains[domain]?.cells?.[system] || "none";
export function CellMark({ cell }: { cell: Cell }) {
  return <span aria-hidden="true" className="mr-1 inline-block w-[1em] text-center font-semibold">{CELL_MARK[cell]}</span>;
}
export function CellLegend() {
  return <p className="m-0 mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.78rem] text-[var(--fx-ink-3)]" data-council-legend>
    {(Object.keys(CELL_TEXT) as Cell[]).map((cell) => <span key={cell} className={cell === "agree" ? "text-[var(--fx-mint)]" : cell === "conflict" ? "text-[var(--fx-rose)]" : ""}><CellMark cell={cell} />{CELL_TEXT[cell]}</span>)}
  </p>;
}

export const councilSpeakerSystems = (speaker: string) => COUNCIL_SYSTEMS.filter((system) => FUSION_NARRATOR_BY_KEY[`${system}Section` as keyof typeof FUSION_NARRATOR_BY_KEY] === speaker);

function yearValue(value: string | null | undefined, end = false) {
  const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(String(value || ""));
  if (!match) return undefined;
  const year = Number(match[1]);
  if (!match[2]) return end ? year + 1 : year;
  const month = Number(match[2]) - 1 + (end && !match[3] ? 1 : 0);
  const day = match[3] ? Number(match[3]) - 1 + (end ? 1 : 0) : 0;
  return year + month / 12 + day / 365;
}
const rangeText = (start?: string | null, end?: string | null) => !start ? "기간 자료 없음" : !end || start === end ? start : `${start} – ${end}`;

function CouncilTurns({ turns }: { turns: FusionCouncilData["turns"] }) {
  return <ol className="m-0 grid list-none gap-3 p-0" data-council-turns>
    {turns.map((turn, index) => {
      const chair = turn.speaker === "chair";
      const narrator = chair ? undefined : fusionNarrators[turn.speaker as keyof typeof fusionNarrators];
      const systems = chair ? [] : councilSpeakerSystems(turn.speaker);
      return <li key={index} data-speaker={turn.speaker} className={`grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 rounded-xl border px-3.5 py-3.5 sm:grid-cols-[2.75rem_minmax(0,1fr)] sm:px-4 ${chair ? "border-[var(--fx-line-strong)] bg-[var(--fx-surface)]" : "border-white/[0.09] bg-white/[0.03]"}`}>
        {narrator?.avatar
          ? <img src={narrator.avatar} alt="" width={44} height={44} decoding="async" loading="lazy" className="size-9 rounded-full bg-[var(--fx-deep)] object-cover ring-1 ring-white/20 sm:size-11" />
          : <ThreadAvatar systemKey="fusion" />}
        <div className="min-w-0">
          <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.82rem] text-[var(--fx-ink-3)]">
            <strong className="font-display text-[0.95rem] text-[var(--fx-ink-1)]">{chair ? "의장" : narrator?.name || turn.speaker}</strong>
            {chair ? <span>중립 정리</span> : systems.length > 0 && <span>{systems.map((system) => COUNCIL_SYSTEM_LABELS[system]).join("·")}</span>}
            {turn.domain && COUNCIL_DOMAIN_NAMES[turn.domain] && <span className="rounded-full border border-white/[0.14] px-2 py-0.5 text-[0.72rem]">{COUNCIL_DOMAIN_NAMES[turn.domain]}</span>}
          </p>
          <p className={`m-0 mt-1.5 max-w-[72ch] whitespace-pre-wrap ${styles.reading} text-[var(--fx-ink-2)]`}>{turn.line}</p>
        </div>
      </li>;
    })}
  </ol>;
}

function CouncilSummary({ council }: { council: FusionCouncilData }) {
  const split = council.split || [];
  return <div className="grid gap-3 sm:grid-cols-2" data-council-summary>
    <section className="rounded-xl border border-[rgba(134,220,184,0.3)] bg-[rgba(134,220,184,0.06)] p-4">
      <h4 className="m-0 font-display text-[0.92rem] text-[var(--fx-mint)]">모인 결론</h4>
      <p className={`m-0 mt-2 whitespace-pre-wrap ${styles.reading} text-[var(--fx-ink-2)]`}>{council.consensus}</p>
    </section>
    <section className="rounded-xl border border-[rgba(244,190,209,0.3)] bg-[rgba(244,190,209,0.06)] p-4">
      <h4 className="m-0 font-display text-[0.92rem] text-[var(--fx-rose)]">갈린 지점</h4>
      {split.length ? <ul className="m-0 mt-2 grid list-none gap-3 p-0">
        {split.map((item, index) => <li key={index} className="text-[var(--fx-ink-2)]">
          {item.domain && COUNCIL_DOMAIN_NAMES[item.domain] && <b className="mr-2 text-[0.82rem] font-normal text-[var(--fx-rose)]">{COUNCIL_DOMAIN_NAMES[item.domain]}</b>}
          <span className={styles.reading}>{item.summary}</span>
          {item.criterion && <span className="mt-1 block text-[0.9rem] leading-[1.75] text-[var(--fx-ink-3)]">판단 기준: {item.criterion}</span>}
        </li>)}
      </ul> : <p className="m-0 mt-2 text-[0.92rem] leading-[1.75] text-[var(--fx-ink-3)]">크게 갈린 영역은 없었습니다.</p>}
    </section>
  </div>;
}

function CouncilMatrix({ domains }: { domains: NonNullable<NonNullable<FusionCouncilEvidence["matrix"]>["domains"]> }) {
  const rows = COUNCIL_DOMAIN_ORDER.filter((domain) => domains[domain] && domains[domain].status !== "none");
  if (!rows.length) return null;
  const statusBadge = (domain: string) => {
    const status = domains[domain].status;
    return STATUS_TEXT[status] ? <span data-status={status} className={`ml-2 rounded-full px-2 py-0.5 text-[0.7rem] ${status === "split" ? "bg-[rgba(232,213,163,0.18)] text-[var(--fx-gold)]" : "bg-white/[0.06] text-[var(--fx-ink-3)]"}`}>{STATUS_TEXT[status]}</span> : null;
  };
  return <section aria-labelledby="fusion-council-matrix" data-council-matrix>
    <h4 id="fusion-council-matrix" className="m-0 font-display text-[0.95rem] text-[var(--fx-gold)]">영역별 합의표</h4>
    <p className="m-0 mt-1 text-[0.85rem] leading-[1.7] text-[var(--fx-ink-3)]">각 체계가 그 영역에서 낸 입장이 결론과 같은지, 반대인지를 칸마다 적었습니다.</p>
    <CellLegend />
    <div className="mt-3 hidden overflow-x-auto sm:block">
      <table className="w-full border-collapse text-[0.88rem]">
        <thead><tr>
          <th scope="col" className="border-b border-white/[0.14] px-2 py-2 text-left font-normal text-[var(--fx-ink-3)]">영역</th>
          {COUNCIL_SYSTEMS.map((system) => <th key={system} scope="col" className="border-b border-white/[0.14] px-2 py-2 text-center font-normal text-[var(--fx-ink-3)]">{COUNCIL_SYSTEM_LABELS[system]}</th>)}
        </tr></thead>
        <tbody>{rows.map((domain) => <tr key={domain} data-domain={domain} data-status={domains[domain].status} className={domains[domain].status === "split" ? "bg-[rgba(232,213,163,0.06)]" : ""}>
          <th scope="row" className="whitespace-nowrap border-b border-white/[0.08] px-2 py-2.5 text-left font-normal text-[var(--fx-ink-1)]">{COUNCIL_DOMAIN_NAMES[domain]}{statusBadge(domain)}{conclusionText(domains[domain].conclusion) && <span className="mt-0.5 block text-[0.76rem] text-[var(--fx-ink-3)]">결론 {conclusionText(domains[domain].conclusion)}</span>}</th>
          {COUNCIL_SYSTEMS.map((system) => { const cell = cellOf(domains, domain, system); return <td key={system} data-cell={cell} className="border-b border-white/[0.08] px-1.5 py-2.5 text-center">
            <span className={`inline-block rounded-full px-1.5 py-0.5 text-[0.76rem] ${CELL_CLASS[cell]}`}><CellMark cell={cell} />{CELL_TEXT[cell]}</span>
          </td>; })}
        </tr>)}</tbody>
      </table>
    </div>
    <ul className="m-0 mt-3 grid list-none gap-3 p-0 sm:hidden">
      {rows.map((domain) => <li key={domain} data-domain={domain} data-status={domains[domain].status} className={`rounded-xl border p-3 ${domains[domain].status === "split" ? "border-[rgba(232,213,163,0.34)]" : "border-white/[0.09]"}`}>
        <p className="m-0 text-[0.95rem] text-[var(--fx-ink-1)]">{COUNCIL_DOMAIN_NAMES[domain]}{statusBadge(domain)}{conclusionText(domains[domain].conclusion) && <span className="ml-2 text-[0.8rem] text-[var(--fx-ink-3)]">결론 {conclusionText(domains[domain].conclusion)}</span>}</p>
        <ul className="m-0 mt-2 grid list-none grid-cols-3 gap-1.5 p-0">
          {COUNCIL_SYSTEMS.map((system) => { const cell = cellOf(domains, domain, system); return <li key={system} data-cell={cell} className={`rounded-lg px-2 py-1.5 text-center leading-tight ${CELL_CLASS[cell]} ${cell === "none" ? "border border-white/[0.08]" : ""}`}>
            <span className="block text-[0.78rem] text-[var(--fx-ink-2)]">{COUNCIL_SYSTEM_LABELS[system]}</span>
            <span className="mt-0.5 block text-[0.82rem]"><CellMark cell={cell} />{CELL_TEXT[cell]}</span>
          </li>; })}
        </ul>
      </li>)}
    </ul>
  </section>;
}

function CouncilTimeline({ evidence }: { evidence: FusionCouncilEvidence }) {
  const zones = evidence.zones || [];
  const rows = evidence.timingRows || [];
  const missing = COUNCIL_SYSTEMS.filter((system) => evidence.timingStatus?.[system] === NO_CALCULATION);
  if (!zones.length && !rows.length && !missing.length) return null;
  const drawn = rows.map((row) => ({ row, from: yearValue(row.start), to: yearValue(row.end || row.start, true) })).filter((item) => item.from !== undefined && item.to !== undefined) as { row: NonNullable<FusionCouncilEvidence["timingRows"]>[number]; from: number; to: number }[];
  const zoneSpans = zones.map((zone) => ({ zone, from: yearValue(zone.start), to: yearValue(zone.end, true) })).filter((item) => item.from !== undefined && item.to !== undefined) as { zone: NonNullable<FusionCouncilEvidence["zones"]>[number]; from: number; to: number }[];
  const all = [...drawn, ...zoneSpans];
  const min = all.length ? Math.floor(Math.min(...all.map((item) => item.from))) : 0;
  const max = all.length ? Math.ceil(Math.max(...all.map((item) => item.to))) : 0;
  const span = Math.max(1, max - min);
  const pos = (value: number) => `${(((value - min) / span) * 100).toFixed(2)}%`;
  const lanes = COUNCIL_SYSTEMS.filter((system) => drawn.some((item) => item.row.system === system) || missing.includes(system));
  const zoneLabel = (kind: string) => kind === "동조" ? "같은 때를 가리킴" : "때가 엇갈림";
  const zoneTone = (kind: string) => kind === "동조" ? "bg-[rgba(134,220,184,0.16)] ring-2 ring-[rgba(134,220,184,0.6)]" : "bg-[rgba(244,190,209,0.12)] ring-1 ring-[rgba(244,190,209,0.4)]";
  const zoneMark = (kind: string) => kind === "동조" ? "◆" : "◇";
  return <section aria-labelledby="fusion-council-timeline" data-council-timeline>
    <h4 id="fusion-council-timeline" className="m-0 font-display text-[0.95rem] text-[var(--fx-gold)]">체계별 시기 맞춰 보기</h4>
    <p className="m-0 mt-1 text-[0.85rem] leading-[1.7] text-[var(--fx-ink-3)]">마스터들이 근거로 든 기간입니다. 색 띠는 여러 체계가 같은 때를 가리키거나 서로 엇갈리는 구간입니다.</p>
    {all.length > 0 && <div className="relative mt-4" data-council-timeline-desktop aria-hidden="true">
      <div className="ml-[3.75rem] flex justify-between sm:ml-[5.5rem] text-[0.75rem] tabular-nums text-[var(--fx-ink-4)]"><span>{min}</span><span>{max}</span></div>
      <div className="relative mt-1">
        {lanes.map((system) => <div key={system} className="grid grid-cols-[3.75rem_minmax(0,1fr)] items-center py-1.5 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
          <span className="text-[0.82rem] text-[var(--fx-ink-2)]">{COUNCIL_SYSTEM_LABELS[system]}</span>
          <span className="relative block h-6 rounded-md bg-white/[0.03]">
            {missing.includes(system)
              ? <span className="absolute inset-0 flex items-center px-2 text-[0.72rem] text-[var(--fx-ink-3)] sm:text-[0.75rem]">{NO_CALCULATION}</span>
              : drawn.filter((item) => item.row.system === system).map((item) => <span key={item.row.id} title={item.row.label} className="absolute top-1 bottom-1 rounded bg-[var(--fx-violet)] opacity-80" style={{ left: pos(item.from), width: `calc(${pos(item.to)} - ${pos(item.from)})` }} />)}
          </span>
        </div>)}
        <div className="pointer-events-none absolute inset-y-0 left-[3.75rem] right-0 sm:left-[5.5rem]">
          {zoneSpans.map((item, index) => <span key={index} data-zone={item.zone.kind} className={`absolute inset-y-0 rounded-md ring-inset ${zoneTone(item.zone.kind)}`} style={{ left: pos(item.from), width: `calc(${pos(item.to)} - ${pos(item.from)})`, minWidth: "4px" }} />)}
        </div>
      </div>
    </div>}
    {zones.length > 0 && <ul className="m-0 mt-4 grid list-none gap-2 p-0" data-council-zones>
      {zones.map((zone, index) => <li key={index} data-zone={zone.kind} className={`rounded-lg px-3.5 py-2.5 ring-inset ${zoneTone(zone.kind)}`}>
        <p className="m-0 text-[0.92rem] text-[var(--fx-ink-1)]"><span aria-hidden="true" className="mr-1.5">{zoneMark(zone.kind)}</span><b className="font-normal">{zoneLabel(zone.kind)}</b> · {COUNCIL_DOMAIN_NAMES[zone.domain] || zone.domain} · <span className="whitespace-nowrap tabular-nums">{rangeText(zone.start, zone.end)}</span></p>
        <p className="m-0 mt-0.5 text-[0.82rem] text-[var(--fx-ink-3)]">{zone.systems.map((system) => COUNCIL_SYSTEM_LABELS[system] || system).join(" · ")}</p>
      </li>)}
    </ul>}
    {rows.length > 0 && <ul className="m-0 mt-4 grid list-none gap-3 p-0 sm:hidden" data-council-timeline-mobile>
      {COUNCIL_SYSTEMS.filter((system) => rows.some((row) => row.system === system)).map((system) => <li key={system}>
        <p className="m-0 text-[0.85rem] text-[var(--fx-gold)]">{COUNCIL_SYSTEM_LABELS[system]}</p>
        <ol className="m-0 mt-1 list-none p-0">{rows.filter((row) => row.system === system).map((row) => <li key={row.id} className="flex flex-wrap justify-between gap-x-3 border-b border-white/[0.08] py-2 text-[0.9rem] text-[var(--fx-ink-2)] last:border-b-0">
          <span>{row.label}</span>
          <span className="tabular-nums text-[var(--fx-ink-3)]">{row.precision === "age" && row.startAge != null ? `${row.startAge}~${row.endAge}세` : rangeText(row.start, row.end)}{row.approximate ? " 무렵" : ""}</span>
        </li>)}</ol>
      </li>)}
    </ul>}
    {missing.length > 0 && <p className="m-0 mt-3 text-[0.82rem] leading-[1.7] text-[var(--fx-ink-3)]" data-council-no-calculation><b className="mr-1.5 font-normal text-[var(--fx-gold)]">{NO_CALCULATION}</b>{missing.map((system) => COUNCIL_SYSTEM_LABELS[system]).join(" · ")} — 시기 비교에서 뺐습니다.</p>}
  </section>;
}

export function FusionCouncil({ council, evidence }: { council: FusionCouncilData; evidence?: FusionCouncilEvidence }) {
  const domains = evidence?.matrix?.domains;
  return <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-7 border-t border-white/[0.07] pt-6" data-fusion-council>
    <p className="m-0 font-display text-[0.72rem] uppercase tracking-[0.3em] text-[var(--fx-gold-2)]">마스터 회의</p>
    <CouncilTurns turns={council.turns} />
    <CouncilSummary council={council} />
    {domains && <CouncilMatrix domains={domains} />}
    {evidence && <CouncilTimeline evidence={evidence} />}
  </div>;
}
