import './lib/mock-network-guard.cjs';
import { REVIEW_REWARD_POLICY } from '../worker/lib/review-reward-policy.js';
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const base = process.env.REVIEW_UI_BASE_URL || "http://localhost:3107";
// 저장소 밖에 쓴다: 저장소 안 쓰기는 Next dev 재컴파일을 일으켜 /reviews 를 로딩 셸에 멈추게 한다.
const output = join(tmpdir(), "code-destiny-review-anytime");
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const user = { id: "507f1f77bcf86cd799439011", name: "mock-user", profileSubscription: {} };
const products = { ok: true, rewardPolicy: REVIEW_REWARD_POLICY, items: [] };
let mode = "ready", posts = 0;
let summaryMode = "ready";
const items = [
  { productId: "tarot", productName: "타로 상담", usedAt: "2025-01-02T00:00:00Z", alreadyReviewed: false },
  { productId: "saju-ai", productName: "AI 사주 분석", usedAt: "2024-01-01T00:00:00Z", alreadyReviewed: true, existingReviewStatus: "pending" },
  { productId: "ziwei", productName: "자미두수", usedAt: "", alreadyReviewed: true, existingReviewStatus: "approved" },
  { productId: "vedic", productName: "베다점", usedAt: "", alreadyReviewed: true, existingReviewStatus: "rejected" },
];
try {
  const context = await browser.newContext();
  await context.addInitScript((mockUser) => {
    localStorage.setItem("fortune_auth_user", JSON.stringify(mockUser));
    window.CODE_DESTINY_API_BASE_URL = window.location.origin;
  }, user);
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) return route.abort();
    if (url.pathname === "/version.json") return route.abort();
    if (!url.pathname.startsWith("/api/")) return route.continue();
    let data = { ok: true, user, items: [], histories: [], payments: [], profileSubscription: {} }, status = 200;
    if (mode === "guest" && ["/api/auth/me", "/api/auth/refresh"].includes(url.pathname)) {
      status = 401; data = { ok: false };
    }
    if (url.pathname === "/api/auth/login") { mode = "ready"; data = { ok: true, user, nextPath: "/reviews/?write=1" }; }
    if (url.pathname === "/api/reviews/products") data = products;
    else if (url.pathname === "/api/reviews/eligibility") {
      status = mode === "guest" ? 401 : mode === "error" ? 503 : 200;
      data = { ok: status === 200, items: mode === "empty" ? [] : items };
    } else if (url.pathname === "/api/reviews" && route.request().method() === "POST") {
      posts += 1; status = 201; data = { ok: true, id: "507f1f77bcf86cd799439012", status: "pending", publicConsent: route.request().postDataJSON().publicConsent === true, privacyHold: false };
    } else if (url.pathname === "/api/reviews/summary") {
      if (summaryMode === "invalid-json") return route.fulfill({ status: 200, contentType: "application/json", body: "{invalid" });
      status = summaryMode === "unavailable" ? 503 : 200;
      data = summaryMode === "missing-total" ? { average: 0, distribution: {} } : { total: 0, average: 0, distribution: {} };
    }
    await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
  });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(180000);
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + "/reviews/");
    await page.getByRole("button", { name: "후기 남기기", exact: true }).waitFor();
    await page.getByText("일반 후기 · 1,000원 상당 (월정석 100개)", { exact: false }).first().waitFor();
    await page.getByText("게시 확인된 SNS 후기 · 30,000원 상당 (월정석 3,000개)", { exact: false }).first().waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "reviews overflow");
    await page.locator(".cd-review-invite").screenshot({ path: `${output}/invite-${width}.png` });
  }
  for (const failure of ["invalid-json", "unavailable", "missing-total"]) {
    summaryMode = failure;
    await page.goto(base + "/reviews/");
    await page.getByText("공개 후기 집계를 확인하지 못했어요. 잠시 후 다시 확인해 주세요.", { exact: true }).waitFor();
    assert.equal(await page.locator(".cd-review-zero").count(), 0, `${failure} must not claim zero public reviews`);
  }
  summaryMode = "ready";
  await page.goto(base + "/reviews/");
  await page.locator(".cd-review-zero").waitFor();
  assert((await page.locator(".cd-review-zero").innerText()).includes("공개된 후기 0건"));
  await page.goto(base + "/reviews/?write=1");
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await page.locator("#review-product option").filter({ hasText: "2025" }).waitFor({ state: "attached" });
  for (const status of ["검수 대기", "공개", "반려"]) assert((await page.locator("#review-product").innerText()).includes(status));
  await dialog.getByRole("button", { name: "별점 4점 선택", exact: true }).click();
  await dialog.getByRole("button", { name: "리뷰 등록", exact: true }).click();
  await page.getByText("비공개로 접수했어요.", { exact: false }).waitFor();
  assert.equal(posts, 1);
  assert.equal(await dialog.getByRole("button", { name: "리뷰 등록", exact: true }).count(), 0);
  await dialog.getByRole("button", { name: "마치고 내 후기 확인하기", exact: true }).waitFor();
  await page.keyboard.press("Escape"); assert.equal(await dialog.count(), 0);
  mode = "error"; await page.goto(base + "/reviews/?write=1");
  await page.getByRole("button", { name: "이용 내역 다시 확인하기" }).waitFor();
  mode = "empty"; await page.getByRole("button", { name: "이용 내역 다시 확인하기" }).click();
  await page.getByText("이 상품을 구매한 사용자만 리뷰를 작성할 수 있습니다.", { exact: false }).waitFor();
  mode = "guest"; await page.goto(base + "/reviews/?write=1");
  const login = page.getByRole("dialog").getByRole("link", { name: "로그인하기", exact: true });
  await login.waitFor();
  assert.equal(new URL(await login.getAttribute("href"), base).searchParams.get("next"), "/reviews/?write=1");
  await login.click();
  await page.locator("#auth-email").fill("review-mock@example.com");
  await page.locator("#auth-password").fill("mock-password-123");
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL("**/reviews/?write=1");
  await page.getByRole("dialog").waitFor();
  const close = page.getByRole("button", { name: "리뷰 작성 닫기", exact: true });
  await close.focus();
  await page.keyboard.press("Shift+Tab");
  assert(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')), "dialog focus trap");
  await page.goto(base + "/points/history/");
  await page.getByRole("link", { name: "후기 남기기", exact: true }).waitFor();
  await page.locator(".cd-review-invite").screenshot({ path: `${output}/history.png` });
  await page.evaluate(() => document.documentElement.setAttribute("data-cd-theme", "neo"));
  await page.locator(".cd-review-invite").screenshot({ path: `${output}/invite-neo.png` });
  console.log(`PASS: 320/390/1280px, auto-open, star-only submit, mock login return, date/status, submit once, empty/error/retry, keyboard focus, history CTA, neo theme (mock); screenshots: ${output}`);
} finally { await browser.close(); }
