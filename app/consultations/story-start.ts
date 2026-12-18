// The existing service still owns its form, payment gate, and resume links.
const targets: Readonly<Record<string, string>> = {
  heukwol: "heukwol-profile",
  "love-secret": "love-secret-form",
  "new-year": "new-year-form",
  "life-book": "life-book-form",
  tea: "tea-methods",
  neo: "neo-operation-command-deck",
  codex: "codex-birth",
  ziwei: "ziwei-consultation-form",
  astrology: "astrology-ai-form",
  vedic: "vedic-consultation-form",
  "sukuyo-compat": "sukuyo-consultation-form",
  "legacy-naming": "naming-form",
  karma: "karma-destiny-consultation",
  fusion: "fusion-form",
  "neo-education": "intake",
  "yeoni-beauty": "beauty-order",
};

const resumeKeys = [
  "orderId", "paymentId", "requestId", "sessionId", "resultId", "result", "attemptId", "id", "cid", "sid",
  "recoverResultId", "executionId", "history", "prologue", "neoPrologue", "resume", "cp",
  "consult", "consultation", "session", "counsel", "restoreTeaDraft",
];

export function isConsultationReturn(search: string) {
  const params = new URLSearchParams(search);
  return resumeKeys.some(key => params.has(key));
}

export function storyStartHref(slug: string, href: string): string {
  if (!Object.prototype.hasOwnProperty.call(targets, slug) || !href || href.includes("#") || isConsultationReturn(href.split("?")[1] || "")) return href;
  return href + "#" + targets[slug];
}

export function isStoryStart(slug: string) {
  return typeof window !== "undefined" && window.location.hash === "#" + targets[slug] && !isConsultationReturn(window.location.search);
}

/** Client-only forms can mount after native fragment navigation. Focus the group, never open the keyboard. */
export function focusStoryStart(node: HTMLElement | null) {
  if (!node?.id || typeof window === "undefined" || window.location.hash !== "#" + node.id || isConsultationReturn(window.location.search)) return;
  window.requestAnimationFrame(() => {
    if (!node.isConnected || window.location.hash !== "#" + node.id || isConsultationReturn(window.location.search)) return;
    const active = document.activeElement;
    if (active && active !== document.documentElement && active !== document.body && active !== node) return;
    node.tabIndex = -1;
    if (node.style && !node.style.scrollMarginBlockStart) node.style.scrollMarginBlockStart = "5rem";
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "start", behavior: "instant" });
  });
}
