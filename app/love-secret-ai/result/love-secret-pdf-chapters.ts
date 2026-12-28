import { loveChapterKicker, resolveLoveSpeaker, splitLoveSecretAnswerByTitles, type LoveSectionInput, type LoveSpeaker } from "./love-secret-sections";
import { actionPlanFigures } from "@/lib/consultation/action-plan-labels";
import { loveReportMasters } from "./love-report-overview";

export type LoveSecretPdfChapter = { kicker: string; title: string; body: string; speaker: string; portraitSrc?: string; figures?: ReturnType<typeof actionPlanFigures> };
export type LoveSecretPdfSource = {
  pdfSections?: LoveSectionInput[] | null;
  sections?: LoveSectionInput[] | null;
  messages?: Array<{ role: string; content?: string }> | null;
  /** 3판부터 저장되는 7일 실천표. */
  reading?: { actionPlan?: unknown } | null;
  actionPlan?: unknown;
};
const PRACTICE_TITLE = "7일 실천 가이드";

export const LOVE_SECRET_PDF_SPEAKERS: Record<LoveSpeaker, string> = { yeoni: "연이", hanbi: "서한비" };
export const LOVE_SECRET_PDF_BYLINE = "연이 · 서한비";
export const LOVE_SECRET_PDF_FALLBACK_TITLE = "연애 비책 상담";

const clean = (sections?: LoveSectionInput[] | null) =>
  (sections || []).filter((section) => String(section?.title || "").trim() && String(section?.body || "").trim());

/**
 * 받은 상담 전체를 조판 PDF 장 목록으로 바꾼다. 화면의 접힘·덱 페이지와 상관없이 모든 장이 들어가고,
 * 본문 글자는 한 자도 고치지 않는다. 원천 순서: pdfSections → sections → 첫 상담 답변을 장 제목으로 다시 나눈 것.
 * 알려진 장 제목이 없는 예전 답변은 통째로 한 장이 된다.
 */
export function buildLoveSecretPdfChapters(source: LoveSecretPdfSource, speakerNames: Record<LoveSpeaker, string> = LOVE_SECRET_PDF_SPEAKERS, locale = "ko"): LoveSecretPdfChapter[] {
  // 결과 화면은 reading 안에, 보관함은 맨 위에 실천표를 싣는다.
  const figures = actionPlanFigures(source.reading?.actionPlan ? source.reading : source, locale);
  let sections = clean(source.pdfSections);
  if (!sections.length) sections = clean(source.sections);
  if (!sections.length) {
    const answer = String(source.messages?.find((message) => message.role === "assistant")?.content || "").trim();
    sections = splitLoveSecretAnswerByTitles(answer);
    if (!sections.length && answer) sections = [{ title: LOVE_SECRET_PDF_FALLBACK_TITLE, body: answer }];
  }
  const planTitles = sections.map((section) => section.title);
  return sections.map((section) => {
    const speaker = resolveLoveSpeaker(section.title);
    return {
      kicker: loveChapterKicker(section.title, planTitles),
      title: section.title.trim(),
      body: section.body,
      speaker: speakerNames[speaker],
      portraitSrc: loveReportMasters[speaker].avatar,
      ...(figures.length && section.title.trim() === PRACTICE_TITLE ? { figures } : {}),
    };
  });
}
