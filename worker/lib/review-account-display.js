import { User } from "./models.js";
import { withMongoRetry } from "./db.js";
import { maskReviewEmail } from "../../js/review-public-contract.mjs";

// Never resolve an account for a seeded review, including seeds linked by an administrator.
export async function reviewAccountMasks(docs, env) {
  const ids = [...new Set(docs.filter(doc => !doc.createdByAdmin && !doc.privacyHold && doc.publicConsent !== false)
    .map(doc => String(doc.userId || "")).filter(id => /^[a-f0-9]{24}$/i.test(id)))];
  if (!ids.length) return new Map();
  const users = await withMongoRetry(env, () => User.find({ _id: { $in: ids }, status: { $ne: "withdrawn" } })
    .select("_id email").lean());
  return new Map(users.map(user => [String(user._id), maskReviewEmail(user.email)]));
}
