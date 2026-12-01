import { KRW_PER_COIN, MEMBERSHIP_CREDIT_PER_COIN } from "./billing-policy.js";

function tier(valueKRW) {
  return Object.freeze({ valueKRW, amount: valueKRW / (KRW_PER_COIN / MEMBERSHIP_CREDIT_PER_COIN) });
}

const standard = tier(1_000);
export const REVIEW_REWARD_POLICY = Object.freeze({
  ...standard,
  social: tier(30_000),
  currency: "moonstone",
  trigger: "approved",
});
