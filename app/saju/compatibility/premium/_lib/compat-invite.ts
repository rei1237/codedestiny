// 사주 고급 궁합 초대 링크(?cp=). 보내는 사람(나)의 출생 정보를 담아 받는 사람 화면의 '상대' 칸을 채운다.
// cp 형식은 js/share.js cdBuildCompatInviteUrl·숙요 궁합 초대와 같은 base64url(JSON) { n, y, m, d, h?, mi?, c } 이고,
// 고급 궁합은 성별이 필수라 g("male"|"female")를 더한다. 다른 해석기는 모르는 필드를 무시하므로 하위 호환이다.
// 🔴 개인정보: 링크에는 보낸 사람이 직접 고른 값만 담고, 받은 쪽은 읽자마자 주소창에서 cp 를 지운다.
//    로그인 왕복에도 남도록 sessionStorage 에 30분만 보관하고, 꺼내면 지운다(premium-delivery 프리필과 같은 규칙).
import type { PremiumPerson } from "./premium-delivery";

export const COMPAT_INVITE_PARAM = "cp";
export const COMPAT_INVITE_STORAGE_KEY = "cd:sajuCompatPremium:invite:v1";
const COMPAT_INVITE_TTL_MS = 30 * 60 * 1000;
const PREMIUM_PATH = "/saju/compatibility/premium/";

type InvitePayload = { n?: string; y: number; m: number; d: number; h?: number; mi?: number; c: "solar" | "lunar" | "lunar_leap"; g?: "male" | "female" };

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  let s = value.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const binary = atob(s);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function isValidDate(y: number, m: number, d: number): boolean {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  return true;
}

// 내 입력으로 초대 값을 만든다. 생년월일이 온전하지 않으면 null(버튼을 막는다).
export function encodeCompatInvite(person: PremiumPerson): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(person.birthDate || "");
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (!isValidDate(y, m, d)) return null;
  const payload: InvitePayload = {
    y, m, d,
    c: person.calendarType === "lunar" ? (person.isLeapMonth ? "lunar_leap" : "lunar") : "solar",
  };
  const name = (person.name || "").trim().slice(0, 20);
  if (name) payload.n = name;
  const time = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(person.birthTime || "");
  if (!person.birthTimeUnknown && time) {
    payload.h = Number(time[1]);
    payload.mi = Number(time[2]);
  }
  if (person.gender === "male" || person.gender === "female") payload.g = person.gender;
  try {
    return toBase64Url(JSON.stringify(payload));
  } catch {
    return null;
  }
}

// 초대 값을 '상대' 칸 값으로 푼다. 모양이 틀리면 null — 받는 화면은 조용히 무시한다.
export function decodeCompatInvite(cp: string): PremiumPerson | null {
  if (!cp || cp.length > 600) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(fromBase64Url(cp));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const src = raw as Record<string, unknown>;
  const [y, m, d] = [Number(src.y), Number(src.m), Number(src.d)];
  if (!isValidDate(y, m, d)) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = Number(src.h);
  const mi = Number(src.mi);
  const hasTime = src.h != null && src.mi != null && Number.isInteger(h) && Number.isInteger(mi) && h >= 0 && h <= 23 && mi >= 0 && mi <= 59;
  const lunar = src.c === "lunar" || src.c === "lunar_leap";
  return {
    name: typeof src.n === "string" ? src.n.trim().slice(0, 20) : "",
    gender: src.g === "male" || src.g === "female" ? src.g : "",
    birthDate: `${y}-${pad(m)}-${pad(d)}`,
    birthTime: hasTime ? `${pad(h)}:${pad(mi)}` : "",
    birthTimeUnknown: !hasTime,
    calendarType: lunar ? "lunar" : "solar",
    isLeapMonth: src.c === "lunar_leap",
  };
}

// 받는 사람이 열 수 있는 주소만 쓴다. 앱 WebView(https://localhost·capacitor://)나 낯선 호스트는 공개 주소로 바꾼다.
const PUBLIC_ORIGIN = "https://code-destiny.com";
function shareOrigin(origin: string): string {
  try {
    const url = new URL(origin);
    const host = url.hostname;
    if (url.protocol === "https:" && (host === "code-destiny.com" || host.endsWith(".code-destiny.com") || host.endsWith(".pages.dev"))) return url.origin;
    if (url.protocol === "http:" && (host === "localhost" || host === "127.0.0.1") && url.port) return url.origin;
  } catch {
    // 아래 공개 주소
  }
  return PUBLIC_ORIGIN;
}

export function buildCompatInviteUrl(origin: string, person: PremiumPerson): string | null {
  const cp = encodeCompatInvite(person);
  if (!cp) return null;
  return `${shareOrigin(origin)}${PREMIUM_PATH}?${COMPAT_INVITE_PARAM}=${encodeURIComponent(cp)}`;
}

// 받는 쪽: 주소창의 cp 를 읽어 sessionStorage 로 옮기고 주소창에서 지운다. 주소창에 없으면 보관값을 꺼낸다(로그인 왕복).
export function takeReceivedCompatInvite(now = Date.now()): PremiumPerson | null {
  try {
    const url = new URL(window.location.href);
    const cp = url.searchParams.get(COMPAT_INVITE_PARAM);
    if (cp) {
      url.searchParams.delete(COMPAT_INVITE_PARAM);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      const person = decodeCompatInvite(cp);
      if (person) window.sessionStorage.setItem(COMPAT_INVITE_STORAGE_KEY, JSON.stringify({ v: 1, savedAt: now, cp }));
      return person;
    }
    const stored = window.sessionStorage.getItem(COMPAT_INVITE_STORAGE_KEY);
    if (!stored) return null;
    window.sessionStorage.removeItem(COMPAT_INVITE_STORAGE_KEY);
    const parsed = JSON.parse(stored) as { v?: number; savedAt?: number; cp?: string } | null;
    if (!parsed || parsed.v !== 1 || typeof parsed.cp !== "string" || !(now - Number(parsed.savedAt || 0) < COMPAT_INVITE_TTL_MS)) return null;
    return decodeCompatInvite(parsed.cp);
  } catch {
    return null;
  }
}
