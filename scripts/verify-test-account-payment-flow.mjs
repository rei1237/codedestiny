import { runPaymentFlowFixture } from "./lib/payment-flow-fixture.mjs";

process.exitCode = runPaymentFlowFixture("account");
