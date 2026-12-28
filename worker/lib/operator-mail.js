import { BUSINESS_IDENTITY } from "../../lib/site-policy-config.js";
import { BRAND_FACTS } from "../../lib/brand/brand-facts.mjs";
import { withMongoRetry } from "./db.js";
import { Feedback, FEEDBACK_CATEGORY_LABELS } from "./feedback-models.js";
import { Review } from "./review-models.js";
import { buildTicketNo, notifyOperators } from "./feedback-notify.js";
import { sendEmail } from "./resend.js";

const MINUTE = 60_000;
const MAX_ATTEMPTS = 6;
const models = { review: Review, feedback: Feedback };
const reviewStatus = { pending: "승인 대기", approved: "승인", hidden: "숨김", rejected: "반려" };

function event(kind) {
  const now = new Date();
  return { eventId: crypto.randomUUID(), kind, occurredAt: now, dueAt: now, attempts: 0 };
}

export function createReviewMail({ productName, rating, status }, kind = "new") {
  return { ...event(kind), productName, rating, status };
}

export function createFeedbackMail(category) {
  return { ...event("feedback"), category };
}

function escapeText(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// 제목과 본문은 허용된 필드만으로 만든다. 접수 원문이나 요청의 Host를 사용하지 않는다.
export function buildOperatorMail(row, mail) {
  const feedback = mail.kind === "feedback";
  const site = BRAND_FACTS.service.siteUrl.replace(/\/$/, "");
  const link = site + (feedback ? "/admin/feedback/" : "/admin/reviews/");
  const action = feedback ? "제보 관리 열기" : "후기 관리 열기";
  const title = feedback ? FEEDBACK_CATEGORY_LABELS[mail.category] + " 제보"
    : mail.kind === "edit" ? "후기 수정" : "새 후기";
  const ticket = feedback ? buildTicketNo(row) : String(row._id);
  const subject = "[꿀꿀운세] " + title + " · " + (feedback ? ticket : "별점 " + mail.rating + "점");
  const time = new Date(mail.occurredAt).toLocaleString("sv-SE", {
    timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short",
  });
  const fields = feedback ? [["접수 번호", ticket], ["제보 유형", FEEDBACK_CATEGORY_LABELS[mail.category]]]
    : [["상품", mail.productName], ["별점", mail.rating + "점"], ["후기 번호", ticket],
      ["접수 당시 상태", reviewStatus[mail.status] || "확인 필요"]];
  fields.push(["접수 시각", time + " (한국 시간)"]);
  const lines = fields.map(([label, value]) => label + "  " + value);
  const html = `<div lang="ko" style="max-width:460px;margin:16px auto;padding:22px;font:16px/1.65 sans-serif;color:#31242b">
    <strong style="color:#994459">꿀꿀운세</strong>
    <h2 style="font-size:21px;margin:6px 0 16px">${escapeText(title)}</h2>
    ${fields.map(([label, value]) => `<div style="margin:6px 0;overflow-wrap:anywhere"><span style="color:#725e65">${label}</span>&nbsp; ${escapeText(value)}</div>`).join("")}
    <a href="${link}" style="display:inline-block;margin-top:18px;padding:12px 20px;background:#87394e;color:#fff;border-radius:8px;text-decoration:none">${action}</a>
  </div>`;
  return {
    to: BUSINESS_IDENTITY.email, subject, html, text: [title, ...lines, action + " " + link].join("\n"),
    idempotencyKey: "operator-mail:" + mail.eventId, privateErrors: true,
  };
}

// 선점이 끊기면 다음 예약 작업에서 같은 발송 키로 회수한다. 발송 작업은 접수의 updatedAt을 바꾸지 않는다.
export async function deliverOperatorMail(env, source, id, eventId, { now = new Date(), send = sendEmail } = {}) {
  const model = models[source];
  const row = await withMongoRetry(env, () => model.findOneAndUpdate(
    { _id: id, operatorMail: { $elemMatch: { eventId, dueAt: { $lte: now } } } },
    { $set: { "operatorMail.$.dueAt": new Date(+now + 5 * MINUTE) }, $inc: { "operatorMail.$.attempts": 1 } },
    { returnDocument: "after", timestamps: false },
  ).select("operatorMail createdAt").lean(), { retries: 0 });
  const mail = row?.operatorMail?.find(item => item.eventId === eventId);
  if (!mail) return;
  const { attempts } = mail;
  const filter = { _id: id, operatorMail: { $elemMatch: { eventId, attempts } } };
  // 공급자의 중복 방지 유효기간을 넘긴 모호한 성공은 재전송하지 않는다.
  const expired = attempts > MAX_ATTEMPTS || (attempts > 1 && +now - +mail.occurredAt >= 23 * 60 * MINUTE);
  let result, webhook;
  if (!expired) {
    const message = buildOperatorMail(row, mail);
    webhook = source === "review" && attempts === 1
      ? notifyOperators(env, { skipEmail: true, text: message.text }) : null;
    result = await send(env, { ...message, signal: AbortSignal.timeout(8000) });
  }
  const ok = result?.ok === true;
  const retry = !ok && !expired && attempts < MAX_ATTEMPTS;
  const outcome = ok ? "accepted" : expired ? "expired" : result?.configError ? "configuration"
    : result?.status ? "http_" + result.status : "unavailable";
  const set = { lastOperatorMail: { eventId, at: now, result: outcome } };
  if (source === "feedback") {
    set.notifyError = ok ? "" : outcome;
    if (ok) set.notifiedAt = now;
  }
  const update = { $set: set };
  if (retry) set["operatorMail.$.dueAt"] = new Date(+now + 10 * MINUTE);
  else update.$pull = { operatorMail: { eventId } };
  if (!ok && (!retry || result?.configError)) console.error("[operator-mail]", source, String(id), outcome);
  await withMongoRetry(env, () => model.updateOne(filter, update, { timestamps: false }));
  await webhook;
}

export async function scheduleOperatorMail(env, ctx, source, id, eventId) {
  const task = deliverOperatorMail(env, source, id, eventId)
    .catch(() => console.error("[operator-mail] pending", source, String(id)));
  if (typeof ctx?.waitUntil === "function") ctx.waitUntil(task);
  else await task;
}

export async function retryOperatorMail(env) {
  await Promise.all(Object.entries(models).map(async ([source, model]) => {
    const now = new Date();
    const rows = await withMongoRetry(env, () => model.find({ "operatorMail.dueAt": { $lte: now } })
      .select("operatorMail").sort({ "operatorMail.dueAt": 1 }).limit(10).lean());
    for (const row of rows) {
      const next = row.operatorMail.find(mail => mail.dueAt <= now);
      if (next) await scheduleOperatorMail(env, null, source, row._id, next.eventId);
    }
  }));
}
