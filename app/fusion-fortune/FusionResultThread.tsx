"use client";
import MoonReadingSize from "@/app/components/MoonReadingSize";

/**
 * 결과 본문 — 스트림으로 막 받은 결과와 보관본에서 다시 연 결과가 같은 경로로 렌더된다.
 * 그래서 재열람 화면에도 PDF·시각화·교차 판정이 자동으로 따라온다.
 *
 * PDF 캡처 계약: 각 조각의 바깥 `<li>` 에 `data-fusion-pdf-section` 을 달고,
 * `exporting` 중에는 접힌 섹션을 모두 펼치고 진입 애니메이션·content-visibility 를 끈다
 * (둘 다 html2canvas 클론에서 빈 페이지를 만든다).
 */

import type { MouseEvent } from "react";
import { FusionSectionBody } from "./FusionSectionBody";
import { useFusionPremiumCopy } from "./_lib/premium-copy";
import { fusionSubchapters, isDomainFusion, FUSION_NARRATOR_BY_KEY } from "@/lib/fusion-premium-report";
import { fusionNarrators } from "@/components/fortune/master-profiles";
import { ExpertEvidence, useFusionExpertCopy } from "./ExpertEvidence";
import { FusionVisualization } from "./FusionVisualization";
import { FusionChapterArt } from "./FusionChapterArt";
import { FusionCouncil } from "./FusionCouncil";
import { CouncilGlance, DomainAgreementStrip, SystemEvidenceChips } from "./FusionCouncilGlance";
import {
  DOMAIN_SECTION_KEYS,
  SECTION_KEYS,
  SECTION_SYSTEM_KEYS,
  STANCE_CLASS,
  ThreadBubble,
  ThreadRow,
  ThreadSpeaker,
  TypingDots,
  tintVars,
  depthKeyAfter,
  depthShortLabel,
  type DepthSectionKey,
  type DomainSectionKey,
  type Result,
} from "./fusion-thread";
import { useFusionSharedCopy } from "./_lib/copy";
import { countSectionChars, countTimingChars, readingMinutes } from "./_lib/reading";
import styles from "./fusion-fortune.module.css";

/** lib/fusion-premium-report.js FUSION_DOMAIN_ART_KEYS 와 같은 순서 — 영역별 아틀라스 칸. */
const DOMAIN_ART_IDS = ["nature", "lifeCycle", "love", "marriage", "wealth", "career", "health", "relations"];

export function FusionResultThread({ result, openSections, onToggleSection, exporting, readOnly = false, stageTwoGenerating = false }: {
  result: Result;
  openSections: Set<string>;
  onToggleSection: (key: string) => void;
  exporting: boolean;
  readOnly?: boolean;
  /** 1단계만 도착했고 2단계 스트림이 도는 중 — 요약·시기·판정 자리에 대기 말풍선을 둔다. */
  stageTwoGenerating?: boolean;
}) {
  const copy = useFusionSharedCopy();
  const premiumCopy = useFusionPremiumCopy();
  const expertCopy = useFusionExpertCopy();
  const sectionMeta = (chars: number) => `${copy.charsCount(chars.toLocaleString())} · ${copy.minutesAbout(readingMinutes(chars, copy.readingCharsPerMinute))}`;
  // 캡처 중에는 "무엇을 펼쳐 뒀는지"와 무관하게 전부 보여야 한다 — 접힌 섹션은
  // display:none 이 아니라 아예 렌더되지 않으므로 캡처에서 통째로 빠진다.
  const isOpen = (key: string) => exporting || readOnly || openSections.has(key);
  // Each chapter stays independent; opening a TOC target never closes another chapter.
  const toggleVisibleSection = (key: string) => onToggleSection(key);
  const navigateSubchapter = (event: MouseEvent<HTMLAnchorElement>, key: string, index: number, expanded: boolean) => {
    event.preventDefault();
    if (!expanded) onToggleSection(key);
    const id = `fusion-sub-${key}-${index}`;
    // The target is mounted by the expansion; native anchor navigation runs too early.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "instant" });
      window.history.replaceState(window.history.state, "", `#${id}`);
    }));
  };

  // v2 는 장마다 마스터가 말한다(한국어 생성분만 — 다른 로케일은 서버가 화자 지시를 넣지 않는다).
  const domainReport = isDomainFusion(result);
  const voiced = domainReport && (result.expertMeta?.locale || "ko").startsWith("ko");
  // 초융합 v3 회의는 한국어 목소리 보고서에만 저장된다. 회의가 없으면 아래 장은 예전 그대로다.
  const council = voiced && result.council?.turns?.length ? result.council : undefined;
  const narratorOf = (key: string) => voiced ? fusionNarrators[FUSION_NARRATOR_BY_KEY[key as keyof typeof FUSION_NARRATOR_BY_KEY] as keyof typeof fusionNarrators] : undefined;
  const speakerFor = (label: string, key: string) => { const narrator = narratorOf(key); return { label: narrator ? `${label} · ${narrator.name}` : label, avatar: narrator?.avatar }; };
  type Chapter = { kind: "chapter"; key: (typeof SECTION_KEYS)[number] | DomainSectionKey | DepthSectionKey; systemKey: (typeof SECTION_SYSTEM_KEYS)[number]; artKey: string; label: string }
    | { kind: "domains" } | { kind: "missing"; key: DomainSectionKey; label: string };
  // v3 심화 장은 그 체계 장 바로 뒤에 같은 체계 색으로 둔다(장 그림은 본 장에만). 심화 키가 없는 v2 결과는 예전 그대로다.
  const chapters: Chapter[] = SECTION_KEYS.filter((key) => result[key]?.content).flatMap((key): Chapter[] => {
    const systemKey = SECTION_SYSTEM_KEYS[SECTION_KEYS.indexOf(key)];
    const main: Chapter = { kind: "chapter", key, systemKey, artKey: systemKey, label: systemKey === "fusion" ? expertCopy.narrator : copy.systemLabels[systemKey] };
    const depth = depthKeyAfter(key);
    return depth && result[depth]?.content ? [main, { kind: "chapter", key: depth, systemKey, artKey: "", label: depthShortLabel(depth) }] : [main];
  });
  // 영역별 장은 통합 리딩 뒤, 시기·행동 앞. 시도를 다 써서 빠진 장은 배달 뒤에 조용한 한 줄로만 남긴다.
  const domainChapters: Chapter[] = DOMAIN_SECTION_KEYS.flatMap((key, index): Chapter[] => {
    const label = premiumCopy.domainLabels[index];
    if (result[key]?.content) return [{ kind: "chapter", key, systemKey: "fusion", artKey: DOMAIN_ART_IDS[index], label }];
    return result.finalVerdict && !stageTwoGenerating ? [{ kind: "missing", key, label }] : [];
  });
  if (domainReport && domainChapters.some((chapter) => chapter.kind === "chapter")) chapters.push({ kind: "domains" }, ...domainChapters);

  return <>
    {!exporting && !readOnly && <li className="flex flex-wrap gap-3 text-[var(--fx-ink-1)]">
      <MoonReadingSize />
      <button type="button" onClick={() => onToggleSection("all")} className="min-h-11 rounded-full border border-white/20 px-4 text-sm">{premiumCopy.expandAll}</button>
      <button type="button" onClick={() => onToggleSection("none")} className="min-h-11 rounded-full border border-white/20 px-4 text-sm">{premiumCopy.collapseAll}</button>
    </li>}
    {/* v3 회의 결과에만: 맨 위 한눈 요약. 회의 없는 결과(v2·플래그 OFF)는 예전 그대로다. 그림 PDF 캡처 대상이 아니다. */}
    {council && !exporting && <li data-council-glance-row className="animate-fade-in-up motion-reduce:animate-none">
      <CouncilGlance question={result.consultationPlan?.question} council={council} evidence={result.councilEvidence} />
    </li>}
    {result.finalVerdict && result.expertMeta?.complete !== false && <li
      id="fusion-toc-verdict"
      data-fusion-toc="verdict"
      data-fusion-pdf-section="true"
      className={exporting ? "" : "animate-fade-in-up motion-reduce:animate-none"}
      style={exporting ? undefined : { animationDelay: "660ms" }}
    >
      <section aria-labelledby="fusion-final-verdict-heading" className="relative overflow-hidden rounded-[1.5rem] border border-[rgba(232,213,163,0.34)] bg-[linear-gradient(160deg,rgba(48,34,80,0.86),rgba(16,12,32,0.95))] px-5 py-6 sm:px-8 sm:py-8">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--fx-gold-2),transparent)]" />
        <p className="m-0 font-display text-[0.72rem] uppercase tracking-[0.3em] text-[var(--fx-gold-2)]">{expertCopy.final}</p>
        <h3 id="fusion-final-verdict-heading" className={`m-0 mt-3.5 max-w-[28ch] ${styles.readingTitle} text-[clamp(1.5rem,4.4vw,2.25rem)] leading-[1.3] text-[var(--fx-ink-1)]`}>{result.finalVerdict.headline}</h3>
        {!result.expertMeta && <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <span className="text-[0.85rem] text-[var(--fx-ink-3)]">{copy.crossCheckGaugeCaption}</span>
          <span aria-hidden className="h-1.5 min-w-[8rem] flex-1 overflow-hidden rounded-full bg-white/[0.09]">
            <em className="block h-full origin-left rounded-full bg-[linear-gradient(90deg,var(--fx-violet),var(--fx-gold-2))] transition-transform duration-700 ease-out motion-reduce:transition-none" style={{ transform: `scaleX(${Math.min(1, Math.max(0, result.finalVerdict.confidence / 100))})` }} />
          </span>
          <b className="font-display text-[1.05rem] text-[var(--fx-gold)]">{result.finalVerdict.confidence}%</b>
        </div>}
        <ul className="mt-6 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {result.finalVerdict.systemVerdicts.map((item) => (
            <li key={item.key} data-stance={item.stance} style={tintVars(item.key)} className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-black/25 p-4">
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--tint),transparent)]" />
              <div className="flex items-center justify-between gap-2">
                <strong className="font-display text-[0.95rem] text-[var(--fx-ink-1)]">{item.label}</strong>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[0.72rem] ${STANCE_CLASS[item.stance]}`}>{copy.stanceLabels[item.stance]}</span>
              </div>
              <p className="m-0 mt-2.5 text-[0.88rem] leading-[1.75] text-[var(--fx-ink-3)]">{item.note}</p>
            </li>
          ))}
        </ul>
        <p className={`m-0 mt-6 max-w-[72ch] whitespace-pre-wrap ${styles.reading} text-[var(--fx-ink-2)] [text-wrap:pretty]`}>{result.finalVerdict.rationale}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {([[copy.doNowHeading, result.finalVerdict.doNow, "text-[var(--fx-mint)]"], [copy.avoidNowHeading, result.finalVerdict.avoid, "text-[var(--fx-rose)]"]] as const).map(([heading, items, tone]) => (
            <div key={heading}>
              <h4 className={`m-0 font-display text-[0.92rem] ${tone}`}>{heading}</h4>
              <ul className="mt-3 grid list-none gap-2.5 p-0">
                {items.map((item) => <li key={item} className="rounded-lg border border-white/[0.09] bg-white/[0.03] px-3.5 py-3 text-[0.92rem] leading-[1.75] text-[var(--fx-ink-3)]">{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </li>}

    {result.consultationPlan && <ThreadRow systemKey="fusion" index={0} exporting={exporting} pdfSection>
      <ThreadBubble systemKey="fusion" exporting={exporting}>
        <h2 className="font-display text-xl leading-relaxed text-[var(--fx-ink-1)]">{result.consultationPlan.question}</h2>
        <ul className="mt-4 grid gap-3 text-[var(--fx-ink-2)]">{result.consultationPlan.questions.map(q => <li key={q.id}>{q.title}</li>)}</ul>
      </ThreadBubble>
    </ThreadRow>}
    {result.openingMessage && <ThreadRow systemKey="fusion" index={0} exporting={exporting} pdfSection tocKey="opening">
      <ThreadBubble systemKey="fusion" exporting={exporting}>
        <ThreadSpeaker label={expertCopy.narrator} note={<span className="rounded-full bg-[var(--tint-veil)] px-2.5 py-0.5 text-[0.7rem] text-white/80">{result.expertMeta?.complete === false ? expertCopy.review : copy.analysisCompleteBadge}</span>} />
        <p className={`m-0 max-w-[72ch] whitespace-pre-wrap ${styles.reading} text-[var(--fx-ink-2)] [text-wrap:pretty]`}>{result.openingMessage}</p>
      </ThreadBubble>
    </ThreadRow>}

    {/* 2단계 생성의 1단계 결과에는 요약·종합·시기·총평이 아직 없다 — 있는 것만 그린다. */}
    {result.executiveSummary && <ThreadRow systemKey="fusion" index={1} exporting={exporting} pdfSection tocKey="summary">
      <ThreadBubble systemKey="fusion" tone="gold" exporting={exporting}>
        <ThreadSpeaker label={copy.firstParagraphSpeaker} meta={sectionMeta(result.executiveSummary.length)} />
        <p className={`m-0 max-w-[72ch] whitespace-pre-wrap ${styles.reading} text-[var(--fx-ink-1)] [text-wrap:pretty]`}>{result.executiveSummary}</p>
      </ThreadBubble>
    </ThreadRow>}

    {!result.expertMeta && result.visualization && <ThreadRow systemKey="fusion" index={2} exporting={exporting} pdfSection tocKey="visual">
      <ThreadBubble systemKey="fusion" exporting={exporting}>
        <ThreadSpeaker label={copy.sixSystemsDirectionSpeaker} />
        {/* 텍스트 PDF 는 본문을 직접 조판하지만 이 도표만은 그림이라 여기만 캡처한다. */}
        <div data-fusion-visual="true"><FusionVisualization data={result.visualization} /></div>
      </ThreadBubble>
    </ThreadRow>}

    {chapters.map((chapter, index) => {
      if (chapter.kind === "domains") return <li key="domains" data-fusion-pdf-section="true" className="pt-4">
        <p className="m-0 font-display text-[0.72rem] uppercase tracking-[0.3em] text-[var(--fx-gold-2)]">{premiumCopy.domainShort}</p>
        <h2 className={`m-0 mt-2 ${styles.readingTitle} text-[clamp(1.25rem,3.6vw,1.6rem)] text-[var(--fx-ink-1)]`}>{premiumCopy.domainHeading}</h2>
        <p className="m-0 mt-2 max-w-[60ch] text-[0.92rem] leading-[1.75] text-[var(--fx-ink-3)]">{premiumCopy.domainIntro}</p>
      </li>;
      if (chapter.kind === "missing") {
        const speaker = speakerFor(chapter.label, chapter.key);
        return <ThreadRow key={chapter.key} systemKey="fusion" dimmed index={index + 3}>
          <ThreadBubble systemKey="fusion" className="border-dashed border-white/[0.16] bg-transparent">
            <ThreadSpeaker label={speaker.label} avatar={speaker.avatar} />
            <p className="m-0 text-[0.92rem] text-[var(--fx-ink-3)]">{premiumCopy.domainPending}</p>
          </ThreadBubble>
        </ThreadRow>;
      }
      const { key, systemKey } = chapter;
      const section = result[key]!;
      const speaker = speakerFor(chapter.label, key);
      const expanded = isOpen(key);
      // 첫 근거를 "핵심 한 문장"으로 올린다 — 접힌 상태에서도 이 섹션이 무엇을 말하는지 한 줄로 안다.
      // 근거 목록에서는 뺀다(같은 문장을 두 번 보이지 않게). PDF 조판은 결과 JSON 을 직접 읽으므로 무관하다.
      const [keySentence, ...restPoints] = section.keyPoints || [];
      return <ThreadRow key={key} systemKey={systemKey} index={index + 3} exporting={exporting} pdfSection tocKey={key}>
        <ThreadBubble systemKey={systemKey} deferRender exporting={exporting}>
          {!exporting && expanded && <FusionChapterArt systemKey={chapter.artKey} />}
          <ThreadSpeaker label={speaker.label} avatar={speaker.avatar} meta={sectionMeta(countSectionChars(section))} />
          <h3 className="m-0">
            {readOnly ? <span className={`${styles.readingTitle} ${styles.readingSectionTitle} text-[var(--fx-ink-1)]`}>{section.title}</span> : <button
              type="button"
              aria-expanded={expanded}
              aria-controls={`fusion-section-${key}`}
              onClick={() => toggleVisibleSection(key)}
              className={`flex min-h-11 w-full flex-col items-start justify-center gap-1.5 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-3 ${styles.readingTitle} ${styles.readingSectionTitle} text-[var(--fx-ink-1)] transition-colors hover:text-[color:var(--tint-label)] motion-reduce:transition-none`}
            >
              <span className="min-w-0">{section.title}</span>
              <b className="shrink-0 rounded-full border border-white/[0.16] px-3 py-1 text-[0.74rem] font-normal text-white/75">{expanded ? copy.collapseButton : copy.viewEvidenceButton}</b>
            </button>}
          </h3>
          {council && !exporting && chapter.artKey === systemKey && systemKey !== "fusion" && <SystemEvidenceChips system={systemKey} evidence={result.councilEvidence} tarotCards={result.tarotCards} />}
          {council && !exporting && (DOMAIN_SECTION_KEYS as readonly string[]).includes(key) && <DomainAgreementStrip chapterKey={key} evidence={result.councilEvidence} />}
          {!exporting && fusionSubchapters(section).length > 0 && <nav aria-label={section.title} className="mt-4 flex flex-col items-start gap-1">
            {fusionSubchapters(section).map((chapter: {title: string}, chapterIndex: number) => <a key={chapterIndex} href={`#fusion-sub-${key}-${chapterIndex}`} onClick={event => navigateSubchapter(event, key, chapterIndex, expanded)} className="min-h-11 py-2 text-sm text-[var(--fx-ink-2)] underline underline-offset-4">{chapter.title}</a>)}
          </nav>}
          {keySentence && <p className={styles.chapterKeyPoint}>
            <span>{copy.keySentenceLabel}</span>
            <q className={`[quotes:none] ${styles.readingTitle} text-[1.05rem] leading-[1.8] text-[var(--fx-ink-1)] [text-wrap:pretty]`}>{keySentence}</q>
          </p>}
          {expanded && <div id={`fusion-section-${key}`} className="mt-3 border-t border-white/[0.07] pt-4">
            <FusionSectionBody section={section} sectionKey={key} />
            <ul className="mt-4 grid max-w-[72ch] list-none gap-2.5 p-0">
              {restPoints.map((point) => <li key={point} className={`grid grid-cols-[0.375rem_minmax(0,1fr)] items-start gap-3 ${styles.readingBullet} text-[var(--fx-ink-3)]`}>
                <i aria-hidden className="mt-[0.62em] size-1.5 rounded-full bg-[color:var(--tint)]" /><span>{point}</span>
              </li>)}
            </ul>
            {key === "integratedReading" && council && <FusionCouncil council={council} evidence={result.councilEvidence} />}
          </div>}
        </ThreadBubble>
      </ThreadRow>;
    })}

    {result.timingAndAction?.content && (() => {
      const expanded = isOpen("timing");
      return <ThreadRow systemKey="fusion" index={10} exporting={exporting} pdfSection tocKey="timing">
        <ThreadBubble systemKey="fusion" deferRender exporting={exporting}>
          {!exporting && expanded && <FusionChapterArt systemKey="action" />}
          <ThreadSpeaker {...speakerFor(copy.whenWhatSpeaker, "timingAndAction")} meta={sectionMeta(countTimingChars(result.timingAndAction))} />
          <h3 className="m-0">
            {readOnly ? <span className={`${styles.readingTitle} ${styles.readingSectionTitle} text-[var(--fx-ink-1)]`}>{result.timingAndAction.title}</span> : <button
              type="button"
              aria-expanded={expanded}
              aria-controls="fusion-section-timing"
              onClick={() => toggleVisibleSection("timing")}
              className={`flex min-h-11 w-full flex-col items-start justify-center gap-1.5 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-3 ${styles.readingTitle} ${styles.readingSectionTitle} text-[var(--fx-ink-1)] transition-colors hover:text-[color:var(--tint-label)] motion-reduce:transition-none`}
            >
              <span className="min-w-0">{result.timingAndAction.title}</span>
              <b className="shrink-0 rounded-full border border-white/[0.16] px-3 py-1 text-[0.74rem] font-normal text-white/75">{expanded ? copy.collapseButton : copy.viewActionButton}</b>
            </button>}
          </h3>
          {!exporting && fusionSubchapters(result.timingAndAction).length > 0 && <nav aria-label={result.timingAndAction.title} className="mt-4 flex flex-col items-start gap-1">
            {fusionSubchapters(result.timingAndAction).map((chapter: {title: string}, chapterIndex: number) => <a key={chapterIndex} href={`#fusion-sub-timing-${chapterIndex}`} onClick={event => navigateSubchapter(event, "timing", chapterIndex, expanded)} className="min-h-11 py-2 text-sm text-[var(--fx-ink-2)] underline underline-offset-4">{chapter.title}</a>)}
          </nav>}
          {expanded && <div id="fusion-section-timing" className="mt-3 border-t border-white/[0.07] pt-4">
            <FusionSectionBody section={result.timingAndAction} sectionKey="timing" />
            {([[copy.thingsToDoHeading, result.timingAndAction.luckyActions || []], [copy.patternsToWatchHeading, result.timingAndAction.cautionPatterns || []]] as const).map(([heading, items]) => (
              <div key={heading} className="mt-5">
                <h4 className="m-0 font-display text-[0.92rem] text-[var(--fx-gold)]">{heading}</h4>
                <ul className="mt-2.5 grid max-w-[72ch] list-none gap-2.5 p-0">
                  {items.map((item) => <li key={item} className={`grid grid-cols-[0.375rem_minmax(0,1fr)] items-start gap-3 ${styles.readingBullet} text-[var(--fx-ink-3)]`}>
                    <i aria-hidden className="mt-[0.62em] size-1.5 rounded-full bg-[color:var(--tint)]" /><span>{item}</span>
                  </li>)}
                </ul>
              </div>
            ))}
          </div>}
        </ThreadBubble>
      </ThreadRow>;
    })()}

    {/* 2단계 대기. 1단계만 온 화면은 결과가 끝난 것처럼 보이므로, 이어질 자리를 점선 말풍선으로 미리 둔다.
        실패는 여기가 아니라 클라이언트의 stageTwoFailed 카드(이어서 생성 버튼)가 맡는다 — 같은 장치를 둘 두지 않는다.
        캡처 대상이 아니다: data-fusion-pdf-section 없음, exporting 중에는 아예 그리지 않는다. */}
    {stageTwoGenerating && !exporting && !result.finalVerdict && <ThreadRow systemKey="fusion" dimmed index={11}>
      <ThreadBubble systemKey="fusion" className="border-dashed border-white/[0.16] bg-transparent">
        <ThreadSpeaker
          label={expertCopy.narrator}
          note={<span role="status" className="inline-flex items-center gap-2 rounded-full bg-[var(--tint-veil)] px-2.5 py-0.5 text-[0.7rem] text-white/80"><TypingDots />{copy.stageTwoPendingBadge}</span>}
        />
        <p className={`m-0 max-w-[72ch] ${styles.reading} text-[1rem] text-[var(--fx-ink-3)] [text-wrap:pretty]`}>{copy.stageTwoPendingMessage}</p>
        <ul className="mt-3 flex list-none flex-wrap gap-2 p-0">
          {[!result.executiveSummary && copy.summaryShortLabel, !result.timingAndAction?.content && copy.whenWhatSpeaker, domainReport && !DOMAIN_SECTION_KEYS.some((key) => result[key]?.content) && premiumCopy.domainHeading, copy.verdictShortLabel].filter(Boolean).map((label) => (
            <li key={label as string} className="rounded-full border border-dashed border-white/[0.16] px-2.5 py-1 text-[0.78rem] text-[var(--fx-ink-4)]">{label}</li>
          ))}
        </ul>
      </ThreadBubble>
    </ThreadRow>}

    {/* 이 상품이 파는 것은 여섯 해석이 아니라 그들이 만나 남긴 답 하나다 — 대화의 폭을 다 쓴다. */}
    <ExpertEvidence cards={result.tarotCards} crossCheck={result.evidenceCrossCheck} exporting={exporting} />
    {result.closingMessage && <ThreadRow systemKey="fusion" index={12} exporting={exporting} pdfSection tocKey="closing">
      <ThreadBubble systemKey="fusion" exporting={exporting}>
        {!exporting && <FusionChapterArt systemKey="choice" closing />}
        <ThreadSpeaker label={expertCopy.narrator} />
        <p id="fusion-closing-message" className={`m-0 max-w-[72ch] whitespace-pre-wrap ${styles.reading} text-[var(--fx-ink-2)] [text-wrap:pretty]`}>{result.closingMessage}</p>
      </ThreadBubble>
    </ThreadRow>}
  </>;
}
