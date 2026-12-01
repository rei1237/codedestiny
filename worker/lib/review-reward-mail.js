import { connectDb, withMongoRetry } from "./db.js";
import { User } from "./models.js";
import { Review } from "./review-models.js";
import { getReviewProduct, reviewProductPresentation } from "./review-product-catalog.js";
import { sendEmail } from "./resend.js";
import { BRAND_FACTS } from "../../lib/brand/brand-facts.mjs";
import { maskReviewEmail, reviewPublicationState } from "../../js/review-public-contract.mjs";

const MINUTE = 60_000;
const states = ["pending", "retry", "sending"];

export async function deliverReviewRewardMail(env, id, { now = new Date(), send = sendEmail } = {}) {
  const claimUntil = new Date(+now + 5 * MINUTE);
  const row = await withMongoRetry(env, () => Review.findOneAndUpdate({
    _id: id, status: "approved", createdByAdmin: { $ne: true }, "reviewReward.granted": true,
    "rewardMail.state": { $in: states }, "rewardMail.dueAt": { $lte: now },
  }, { $set: { "rewardMail.state": "sending", "rewardMail.dueAt": claimUntil }, $min: { "rewardMail.firstAttemptAt": now }, $inc: { "rewardMail.attempts": 1 } }, { new: true })
    .select("userId productId featureKey productName status publicConsent privacyHold reviewReward rewardMail").lean(), { retries: 0 });
  if (!row) return;
  const receipt = row.reviewReward;
  const finish = (state, retry = false) => withMongoRetry(env, () => Review.updateOne({
    _id: id, "rewardMail.state": "sending", "rewardMail.dueAt": claimUntil,
  }, {
    $set: { "rewardMail.state": state, ...(state === "sent" ? { "rewardMail.sentAt": now } : {}),
      ...(retry ? { "rewardMail.dueAt": new Date(+now + 10 * MINUTE) } : {}) },
    ...(!retry ? { $unset: { "rewardMail.dueAt": 1 } } : {}),
  }));
  // Stop ambiguous retries before the provider's idempotency window expires.
  if (!(+now - +new Date(row.rewardMail.firstAttemptAt) < 23 * 60 * MINUTE) ||
      !receipt.ledgerSourceId || !Number.isSafeInteger(receipt.amount) || receipt.amount <= 0) return finish("needs_review");
  const user = await withMongoRetry(env, () => User.findOne({ _id: row.userId, status: { $ne: "withdrawn" } }).select("email").lean());
  if (!maskReviewEmail(user?.email)) return finish("no_email");
  const product = getReviewProduct(row.productId);
  const site = BRAND_FACTS.service.siteUrl.replace(/\/$/, "");
  const subject = "남겨주신 후기가 승인되고 보상이 지급되었어요";
  const lead = (product ? reviewProductPresentation(row).productName : "상담") + " 후기를 남겨주셔서 고마워요. 작성하신 후기가 승인되어 월정석 " + receipt.amount.toLocaleString("ko-KR") + "개를 지급했어요.";
  const links = [["내 후기와 보상 내역", site + "/reviews/#my-reviews"]];
  if (reviewPublicationState(row) === "published" && product) links.push(["공개 후기 보기", site + "/reviews/?product=" + encodeURIComponent(product.productId)]);
  const text = [lead, ...links.map(([label, url]) => label + " " + url)].join("\n");
  const html = "<p>" + lead + "</p>" + links.map(([label, url]) => '<p><a href="' + url + '">' + label + '</a></p>').join("");
  const result = await send(env, { to: user.email, subject, html, text, privateErrors: true,
    signal: AbortSignal.timeout(8000), idempotencyKey: receipt.ledgerSourceId });
  return result?.ok ? finish("sent") : finish("retry", true);
}

export async function sendDueReviewRewardMails(env) {
  await connectDb(env);
  const due = await withMongoRetry(env, () => Review.find({ status: "approved", "rewardMail.dueAt": { $lte: new Date() } })
    .select("_id").sort({ "rewardMail.dueAt": 1 }).limit(5).lean());
  for (const row of due) await deliverReviewRewardMail(env, row._id);
}
