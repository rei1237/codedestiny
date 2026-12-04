// 제보 화면의 표면과 조작 색은 서비스 테마 토큰을 사용한다.
export const CANVAS = "min-h-screen bg-[var(--cd-bg)]";
export const INK = "text-[var(--cd-text)]";
export const INK_MUTED = "text-[var(--cd-text-muted)]";
export const ACCENT = "text-[var(--cd-accent)]";

export const GLASS_CARD = "rounded-[var(--cd-r-card)] border border-[var(--cd-line-strong)] bg-[var(--cd-surface)] shadow-[var(--cd-shadow)]";

export const FIELD_LABEL = "block text-sm font-bold text-[var(--cd-text)]";

// 입력 글씨는 16px부터 사용해 모바일 Safari의 자동 확대를 방지한다.
export const FIELD_INPUT =
  "w-full min-h-11 rounded-[var(--cd-r-control)] border border-[var(--cd-line-strong)] bg-[var(--cd-surface-quiet)] px-3 py-2.5 text-base text-[var(--cd-text)] placeholder:text-[var(--cd-text-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cd-focus-ring)]";

export const CTA_BUTTON =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--cd-r-control)] bg-[var(--cd-cta-primary-bg)] px-5 text-sm font-bold text-[var(--cd-cta-primary-ink)] hover:bg-[var(--cd-cta-primary-bg-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cd-focus-ring)] disabled:cursor-not-allowed disabled:opacity-60";

export const GHOST_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--cd-r-control)] border border-[var(--cd-line-strong)] bg-[var(--cd-surface)] px-4 text-sm font-bold text-[var(--cd-accent)] hover:bg-[var(--cd-surface-quiet)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cd-focus-ring)]";
