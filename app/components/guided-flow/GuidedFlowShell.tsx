'use client';

// 공통 스텝 플로우 화면 골격(명세 docs/context/guided-step-flow-spec.md §1·§2·§6).
// 진행 표시 → 단계 제목(h2, 포커스 대상) → 단계 본문 → 하단 고정 CTA.
// 전환은 transform/opacity 만, 시간은 --cd-dur-base(220ms). reduced-motion 이면 즉시 전환하고 '다음'을 상시 노출한다.
import { type ReactNode, useEffect, useRef } from 'react';
import { progressSteps } from '@/lib/guided-flow/step-controller.mjs';
import type { GuidedFlow, GuidedStep } from './useGuidedFlow';
// 히어로 문장·맺음 가지는 소개 카드 모듈(ServiceIntroSection.module.css)을 빌리지 않고 셸 CSS 로 그린다 —
// 그 모듈을 import 하면 홈 CSS 와 묶인 83KB 공용 청크가 가이드 화면에 렌더 차단으로 실린다(3c-perf).
import masks from './guidedHeroMasks.generated.module.css';
// 영냥이 밤 예화 마스크(--yn-yehwa-mask-*, app/yeongnyangi/yehwa-night.generated.css)는 여기서 import 하지 않는다.
// 꿀꿀 흐름(/today/·/tarot/healing/)이 영냥이 전용 CSS 를 받지 않게, brand='yeongnyangi' 를 쓰는 화면이 직접 import 한다.
import styles from './guided-flow.module.css';

/** 달빛 예화 브랜드. ggulggul = 꽃빛 정원(딥 플럼·샴페인 골드), yeongnyangi = 밤 점술방(--yn-*, 금빛). */
export type GuidedFlowBrand = 'ggulggul' | 'yeongnyangi';

function rootProps(brand: GuidedFlowBrand, className?: string) {
  return {
    className: className ? `${styles.flow} ${className}` : styles.flow,
    'data-brand': brand,
    ...(brand === 'yeongnyangi' ? { 'data-yn-night': '' } : {}),
  };
}

export type GuidedFlowLabels = {
  back: string;
  next: string;
  skip: string;
  /** "{current} / {total} 단계" 형태. 화면과 aria-live 공통. */
  progress: (current: number, total: number) => string;
  slowLine: string;
};

type Props = {
  flow: GuidedFlow;
  labels: GuidedFlowLabels;
  /** 단계 id → 제목. */
  titles: Record<string, string>;
  landing: ReactNode;
  renderStep: (step: GuidedStep, flow: GuidedFlow) => ReactNode;
  /** 기본 ggulggul. */
  brand?: GuidedFlowBrand;
  /** 루트에 덧붙일 클래스(페이지 안에 끼워 넣을 때 높이 등). */
  className?: string;
  /** 단계 id → 하단 주 버튼 문구(없으면 labels.next). 예: 확인 요약 단계의 '확인'. */
  ctaLabels?: Record<string, string>;
};

export function GuidedFlowShell({ flow, labels, titles, landing, renderStep, brand = 'ggulggul', className, ctaLabels }: Props) {
  const { state, step, controller } = flow;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const counted = progressSteps(controller.steps) as GuidedStep[];

  // 단계가 바뀌면 제목으로 포커스(명세 §6 접근성). 새로고침 복원 첫 화면은 포커스를 뺏지 않는다.
  useEffect(() => {
    if (!step || state.source === 'restore' || state.source === 'init') return;
    const title = titleRef.current;
    if (!title) return;
    // 가운데로 스크롤하는 기본 포커스는 360 에서 첫 입력을 화면 아래로 밀어낸다. 제목이 헤더에 가렸거나
    // 화면 위쪽 35% 아래에 있으면 셸 머리를 헤더 바로 아래(scroll-margin-top)로 올린 뒤 스크롤 없이 포커스한다.
    const html = document.documentElement;
    const consentOpen = html.classList.contains('cd-consent-open');
    const rect = title.getBoundingClientRect();
    // 배너가 떠 있으면 아래 측정이 부드러운 스크롤 도중 값을 읽지 않도록 즉시 올린다.
    if (rect.top < 64 || rect.top > window.innerHeight * 0.35) { const root = rootRef.current; if (root && typeof root.scrollIntoView === 'function') root.scrollIntoView({ block: 'start', behavior: consentOpen ? 'instant' as ScrollBehavior : 'auto' }); }
    // 쿠키 안내 배너가 떠 있는 동안(AnalyticsConsent 가 html.cd-consent-open·--cd-consent-offset 을 단다) 첫 입력칸이
    // 배너 밑이면 입력칸 아래 끝이 배너 위에 오도록 더 내린다(360 동물 페이지처럼 제목과 입력 사이가 긴 단계).
    // 48rem 이상은 배너가 오른쪽 카드라 흐름에 놓인 "다음" 버튼까지 배너 위로 올린다(입력칸 위 끝은 헤더 아래 유지).
    if (consentOpen && typeof window.scrollBy === 'function') {
      const field = rootRef.current?.querySelector<HTMLElement>('input:not([type="hidden"]), select, textarea');
      const wide = typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 48rem)').matches;
      const cta = wide ? rootRef.current?.querySelector<HTMLElement>(`.${styles.cta} button`) : null;
      const offset = Number.parseFloat(getComputedStyle(html).getPropertyValue('--cd-consent-offset')) || 0;
      const fieldRect = field?.getBoundingClientRect();
      const limit = window.innerHeight - offset;
      const fieldNeed = (fieldRect?.bottom ?? 0) - limit + 8;
      const ctaNeed = cta ? cta.getBoundingClientRect().bottom - limit + 8 : 0;
      const need = fieldRect && ctaNeed > fieldNeed ? Math.max(fieldNeed, Math.min(ctaNeed, fieldRect.top - 72)) : Math.max(fieldNeed, ctaNeed);
      if (offset > 0 && need > 0) window.scrollBy(0, need);
    }
    // 2026-12-25: 단계가 통째로 보여야 하는 부분(data-gf-keep-visible, 시진 다이얼)이 하단 고정 CTA 에 걸리면
    // 그만큼 더 내린다. 단, 그 부분의 위 끝은 헤더 아래(76px)에 남긴다. 낮은 화면(1366x768 등)만 해당한다.
    if (!consentOpen && typeof window.scrollBy === 'function') {
      const keep = rootRef.current?.querySelector<HTMLElement>('[data-gf-keep-visible]');
      const bar = keep ? rootRef.current?.querySelector<HTMLElement>(`.${styles.cta}`) : null;
      if (keep && bar && typeof window.getComputedStyle === 'function' && window.getComputedStyle(bar).position === 'sticky') {
        const box = keep.getBoundingClientRect();
        const need = Math.min(box.bottom - bar.getBoundingClientRect().top + 12, box.top - 76);
        if (need > 0) window.scrollBy(0, need);
      }
    }
    title.focus({ preventScroll: true });
  }, [step, state.source]);

  // 답을 고르는 동안은 하단 메뉴를 숨긴다(styles/mobile-bottom-nav.css). 시각 입력칸과 '시간을 몰라요'가 메뉴에 가렸다(2026-12-27 실측).
  const collecting = Boolean(step && step.kind !== 'result');
  useEffect(() => {
    if (!collecting) return;
    document.body.classList.add('cd-guided-input');
    return () => document.body.classList.remove('cd-guided-input');
  }, [collecting]);

  if (!step) return <div ref={rootRef} {...rootProps(brand, className)}>{landing}</div>;

  const title = titles[step.id] || '';
  const countedIndex = counted.findIndex((item) => item.id === step.id);
  const progressText = countedIndex >= 0 ? labels.progress(countedIndex + 1, counted.length) : '';
  const answered = controller.canAdvance();
  const reduced = state.reducedMotion;
  const showNext = step.kind === 'input' || (step.kind === 'choice' && (reduced || step.autoAdvance === false || answered));

  return (
    <div ref={rootRef} {...rootProps(brand, className)} data-reduced={reduced ? 'true' : 'false'}>
      <div className={styles.topBar}>
        <button type="button" className={`cd-btn cd-btn--tertiary ${styles.back}`} onClick={flow.goBack}>
          <span aria-hidden="true">‹</span> {labels.back}
        </button>
        {progressText ? (
          <div className={styles.progress}>
            <span className={styles.progressText}>{progressText}</span>
            <span className={styles.progressTrack} aria-hidden="true">
              <span className={styles.progressFill} style={{ transform: `scaleX(${(countedIndex + 1) / counted.length})` }} />
            </span>
          </div>
        ) : null}
      </div>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {progressText ? `${progressText}, ${title}` : title}
      </p>

      <section key={step.id} className={styles.step} data-dir={state.direction} aria-labelledby={`gf-title-${step.id}`}>
        <h2 id={`gf-title-${step.id}`} ref={titleRef} tabIndex={-1} className={styles.title}>{title}</h2>
        {renderStep(step, flow)}
        {state.waiting?.slow ? <p className={styles.slowLine}>{labels.slowLine}</p> : null}
      </section>

      {showNext || state.waiting ? (
        <div className={styles.cta}>
          {showNext ? (
            <button
              type="button"
              className={`cd-yehwa-button cd-yehwa-button--primary ${styles.primary}`}
              disabled={!answered}
              onClick={() => { controller.cancelAutoAdvance(); controller.next('cta', { from: step.id }); }}
            >
              {ctaLabels?.[step.id] || labels.next}
            </button>
          ) : null}
          {state.waiting && !state.waiting.minDone ? (
            <button type="button" className={`cd-btn cd-btn--tertiary cd-btn--block ${styles.ghost}`} onClick={() => controller.skipWait()}>
              {labels.skip}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type ChoiceOption = { value: string; label: string; hint?: string };

/** 단일 선택 칩 목록. 고르면 450ms 뒤 자동 진행(컨트롤러), 같은 칩을 다시 누르면 선택 해제. */
export function GuidedChoiceList({ flow, options, label }: { flow: GuidedFlow; options: ChoiceOption[]; label: string }) {
  const step = flow.step;
  if (!step) return null;
  const selected = flow.state.answers[step.id];
  return (
    <div className={styles.choices} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.choice}
          aria-pressed={selected === option.value}
          onClick={() => flow.controller.select(option.value)}
        >
          <span className={styles.choiceLabel}>{option.label}</span>
          {option.hint ? <span className={styles.choiceHint}>{option.hint}</span> : null}
        </button>
      ))}
    </div>
  );
}

export type GuidedLandingProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  onStart: () => void;
  freeHint?: string;
  trustLine?: string;
  aboutTitle: string;
  aboutBody: string;
  guideTitle: string;
  guideSteps: { title: string; body: string }[];
  /** 페이지에 이미 h1 이 있으면 'h2'(블록 제목은 h3 로 내려간다). 기본 'h1'. */
  titleAs?: 'h1' | 'h2';
};

/** 랜딩: 히어로 → '이 기능은?' → 단계 안내, CTA 는 하단 고정. */
export function GuidedLanding(props: GuidedLandingProps) {
  const Title = props.titleAs ?? 'h1';
  const Block = Title === 'h1' ? 'h2' : 'h3';
  return (
    <div className={styles.landing}>
      <header className={`${styles.hero} ${masks.masks}`}>
        <span className={styles.crest} aria-hidden="true"><span className={styles.halo}><span className={styles.moon} /></span></span>
        <p className={styles.eyebrow}>{props.eyebrow}</p>
        <Title className={styles.heroTitle}>{props.title}</Title>
        <p className={styles.heroSub}>{props.subtitle}</p>
        <span className={styles.sprig} aria-hidden="true" />
      </header>
      <section className={styles.block} aria-labelledby="gf-about">
        <Block id="gf-about" className={styles.blockTitle}>{props.aboutTitle}</Block>
        <p className={styles.blockBody}>{props.aboutBody}</p>
      </section>
      <section className={`${styles.block} ${styles.memo}`} aria-labelledby="gf-guide">
        <Block id="gf-guide" className={styles.blockTitle}>{props.guideTitle}</Block>
        <ol className={styles.guide}>
          {props.guideSteps.map((item, index) => (
            <li key={item.title} className={styles.guideItem}>
              <span className={styles.guideNo} aria-hidden="true">{index + 1}</span>
              <span>
                <strong className={styles.guideTitle}>{item.title}</strong>
                <span className={styles.guideBody}>{item.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
      <div className={styles.cta}>
        <button type="button" className={`cd-yehwa-button cd-yehwa-button--primary ${styles.primary}`} onClick={props.onStart}>{props.ctaLabel}</button>
        {props.freeHint ? <p className={styles.ctaHint}>{props.freeHint}</p> : null}
        {props.trustLine ? <p className={styles.ctaHint}>{props.trustLine}</p> : null}
      </div>
    </div>
  );
}
