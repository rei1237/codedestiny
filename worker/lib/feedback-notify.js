// 제보 웹훅과 공용 운영자 알림. 제보 메일은 operator-mail.js에서 별도로 발송한다.
// 알림 실패로 접수 결과가 바뀌지 않도록 전송 오류는 결과로 반환한다.

import { getEnv } from "./env.js";
import { sendEmail } from "./resend.js";
import { FEEDBACK_CATEGORY_LABELS } from "./feedback-models.js";

// 사용자에게 보여줄 짧은 티켓 번호. ObjectId 는 생성 시각이 앞 4바이트에 들어 있어
// 별도 시퀀스 없이도 "연월-일련" 형태를 만들 수 있다.
export function buildTicketNo(doc) {
  const id = String(doc?._id || "");
  if (!id) return "";
  const createdAt = doc?.createdAt ? new Date(doc.createdAt) : new Date();
  const yy = String(createdAt.getUTCFullYear()).slice(2);
  const mm = String(createdAt.getUTCMonth() + 1).padStart(2, "0");
  return `CD-${yy}${mm}-${id.slice(-6).toUpperCase()}`;
}

// daily-fortune-task.js 의 동명 헬퍼를 export 하도록 고치면 제보 요청마다 크론 태스크
// 의존(구독·사주계산) 전체가 번들에 들어온다. Worker 1MB 제약 때문에 6줄을 의도적으로 복제한다.
function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function labelOf(map, key, fallback = "") {
  return map[String(key || "")] || String(key || "") || fallback;
}

function clamp(value, max) {
  const text = String(value || "").trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// ── 웹훅 채널 ────────────────────────────────────────────────────────────────
// "스텁"을 두지 않는 이유: Discord/Slack 둘 다 단일 JSON POST 라 실구현이 스텁보다 짧다.
// 스텁을 두면 읽히지 않는 env 조회와 not_implemented 반환이 남아 데드코드가 된다.
// Telegram 은 봇 토큰 + chat_id 두 개와 다른 URL 형태가 필요해 이 표에 안 맞는다 — 필요해지면 추가한다.
const WEBHOOK_CHANNELS = Object.freeze([
  { name: "discord", envKey: "FEEDBACK_DISCORD_WEBHOOK_URL", buildBody: (text) => ({ content: text.slice(0, 1900) }) },
  { name: "slack", envKey: "FEEDBACK_SLACK_WEBHOOK_URL", buildBody: (text) => ({ text: text.slice(0, 3000) }) },
]);

async function postWebhook(url, payload) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { ok: response.ok, status: response.status };
  } catch (error) {
    return { ok: false, status: 0, error: String(error?.message || "webhook_failed") };
  }
}

// 🔴 PRIV-006: 웹훅은 외부 서비스(Discord/Slack)로 나간다. 제목·본문·URL·제보자 정보는 사용자가 쓴
//    개인정보를 담을 수 있으므로 싣지 않고, ID·카테고리·관리 화면 링크만 보낸다. 상세 내용은 관리자 화면에서만 확인한다.
function adminFeedbackLink(env) {
  const origin = String(getEnv(env, "PUBLIC_SITE_URL") || getEnv(env, "SITE_URL") || "").trim().replace(/\/+$/, "");
  return `${origin}/admin/feedback/`;
}

function buildNotificationText(env, doc) {
  const lines = [
    `🐞 새 제보 · ${labelOf(FEEDBACK_CATEGORY_LABELS, doc?.category)}`,
    doc?._id ? `ID: ${clamp(doc._id, 40)}` : "",
    `관리 화면: ${adminFeedbackLink(env)}`,
  ];
  return lines.filter(Boolean).join("\n");
}

// 메일 수신자가 설정되어 있어도 여기서는 웹훅만 발송한다.
export async function notifyNewFeedback(env, doc) {
  return notifyOperators(env, { text: buildNotificationText(env, doc), skipEmail: true });
}

/**
 * 운영자 알림(결제 미이행·PG 대조 실패, worker/payments/fulfillment-alert.js). 제보 알림과 같은 운영자 전용
 * 채널 — 관리자 메일 + 선택적 Discord/Slack 웹훅 — 만 쓴다. 공개 채널은 이 목록에 없다.
 *
 * 🔴 전달 판정은 "ok 이면서 skipped 가 아닌 채널이 하나 이상"이다. 수신자 없음을
 *    ok:true·skipped 로 돌려주는 채널을 그대로 세면 아무에게도 안 갔는데 전달로 오판한다.
 *    설정된 채널이 0개면 { ok:false, error:"unconfigured" } 이고 fetch 는 한 번도 나가지 않는다.
 * throw 하지 않는다(이 모듈 관례).
 */
export async function notifyOperators(env, { subject = "", text = "", idempotencyKey, skipEmail = false } = {}) {
  try {
    const body = String(text || "");
    const tasks = [];
    const to = String(getEnv(env, "ADMIN_FEEDBACK_EMAIL") || "").trim();
    if (to && !skipEmail) {
      tasks.push(sendEmail(env, {
        to,
        subject: String(subject || ""),
        idempotencyKey,
        html: `<pre style="white-space:pre-wrap;word-break:break-word;font-size:13px;">${escapeHtml(body)}</pre>`,
      }).then((result) => ({ channel: "email", ok: Boolean(result?.ok), status: result?.status, error: result?.error })));
    }
    for (const channel of WEBHOOK_CHANNELS) {
      const url = String(getEnv(env, channel.envKey) || "").trim();
      if (!url) continue;
      tasks.push(postWebhook(url, channel.buildBody(body)).then((result) => ({ channel: channel.name, ...result })));
    }
    if (tasks.length === 0) return { ok: false, error: "unconfigured", results: [] };

    const settled = await Promise.allSettled(tasks);
    const results = settled.map((entry) => (entry.status === "fulfilled" ? entry.value : { ok: false, error: String(entry.reason?.message || "notify_failed") }));
    const delivered = results.some((entry) => entry?.ok === true && !entry?.skipped);
    return { ok: delivered, error: delivered ? "" : (results.find((entry) => entry?.error)?.error || "not_delivered"), results };
  } catch (error) {
    return { ok: false, error: String(error?.message || "notify_failed"), results: [] };
  }
}

