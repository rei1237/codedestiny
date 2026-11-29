import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import dotenv from 'dotenv';

export async function provisionGgulQueues({ target, apply = false, accountId, token, fetchImpl = fetch }) {
  if (!['production', 'staging'].includes(target)) throw new Error('Explicit --target production|staging required');
  if (!accountId || !token) throw new Error('Cloudflare account and token are required');
  const base = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/queues`;
  const call = async (url, init = {}) => {
    const response = await fetchImpl(url, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const payload = await response.json();
    if (!response.ok || payload.success !== true) throw new Error(`Cloudflare queue operation failed (${response.status}; ${payload.errors?.[0]?.code || 'unknown'})`);
    return payload;
  };
  const names = [`ggul-delivery-${target}`, `ggul-delivery-dlq-${target}`];
  const all = [];
  for (let page = 1; ; page++) {
    const result = await call(`${base}?page=${page}&per_page=100`);
    all.push(...result.result);
    if (page >= (result.result_info?.total_pages || 1)) break;
  }
  const outcomes = [];
  for (const queue_name of names) {
    if (all.some(queue => queue.queue_name === queue_name)) { outcomes.push({ queue: queue_name, state: 'exists' }); continue; }
    if (!apply) { outcomes.push({ queue: queue_name, state: 'missing' }); continue; }
    await call(base, { method: 'POST', body: JSON.stringify({ queue_name }) });
    outcomes.push({ queue: queue_name, state: 'created' });
  }
  return outcomes;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] || '')).href) {
  for (const name of ['.env.cloudflare.local', '.env.cloudflare', '.env.local', '.env']) if (existsSync(name)) dotenv.config({ path: name, quiet: true, override: false });
  const target = process.argv[process.argv.indexOf('--target') + 1];
  try {
    const result = await provisionGgulQueues({ target, apply: process.argv.includes('--apply'),
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CF_ACCOUNT_ID || process.env.ACCOUNT_ID || process.env.Account_ID,
      token: process.env.CLOUDFLARE_API_TOKEN || process.env.CF_API_TOKEN || process.env.CLOUDFLARE_APITOKEN || process.env.CLOUDFLARE_PublishToken || process.env.CLOUDFLARE_PUBLISH_TOKEN,
    });
    console.log(JSON.stringify({ target, apply: process.argv.includes('--apply'), queues: result }));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
