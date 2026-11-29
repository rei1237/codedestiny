import { AsyncLocalStorage } from 'node:async_hooks';

const context = new AsyncLocalStorage();
export const GGUL_GENERATION_MS = 240000;
export const GGUL_LEASE_MS = GGUL_GENERATION_MS + 90000;
export const inGgulDeliveryWorker = () => context.getStore() === true;
export const runWithGgulDeliveryWorker = work => context.run(true, work);
export const paidDeliveryLeaseMs = ordinary => inGgulDeliveryWorker() ? Math.max(ordinary, GGUL_LEASE_MS) : ordinary;
