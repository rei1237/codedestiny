import { createHash } from "node:crypto";

// A retried occurrence keeps its provider key. Keep addresses and birth data out of the header.
export function scheduledEmailKey(kind, recipientId, occurrence) {
  const digest = createHash("sha256")
    .update(JSON.stringify([String(recipientId), occurrence]))
    .digest("hex");
  return `${kind}/${digest}`;
}
