// LLM 을 쓰지 않는 상담(결정적 문구) 목소리 표본(2026-12-16 consultation-voice 2.4-6).
// 가상 입력으로 실제 렌더러를 돌려 손님이 보는 글을 채점기 표본 형식(consultation-voice-sample-v1)으로 쓴다.
// 채점기 목록 config/consultation-voice-manifest.json 이 이 표본을 문다. LLM·네트워크·DB 를 부르지 않는다.
// 사용: node scripts/static-voice-samples.mjs [--write] [--only <id>]
//   --write : lib/consultation/samples/static-*.json 을 갱신한다. 없으면 현재 표본과 같은지만 확인한다(다르면 exit 1).
import './lib/mock-network-guard.cjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STATIC_VOICE_FAMILIES } from './lib/static-voice-families.mjs';

const root = new URL('../', import.meta.url);
export const samplePath = (id) => `lib/consultation/samples/static-${id}.json`;
export const STATIC_VOICE_IDS = Object.keys(STATIC_VOICE_FAMILIES);
const NOTE = '가상 입력으로 실제 렌더러를 돌려 만든 표본이다(실고객 결과 아님, LLM 없음).';

/** 실제 렌더러를 돌려 표본 파일 본문을 만든다. */
export async function renderStaticVoiceSample(id) {
  const family = STATIC_VOICE_FAMILIES[id];
  if (!family) throw new Error(`unknown static voice family ${id}`);
  const sample = { schema: 'consultation-voice-sample-v1', id: `static-${id}`, note: NOTE, narrator: family.narrator, ...(await family.render()) };
  return `${JSON.stringify(sample, null, 2)}\n`;
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
  if (only && !STATIC_VOICE_FAMILIES[only]) throw new Error(`unknown static voice family ${only}`);
  let stale = 0;
  for (const id of only ? [only] : STATIC_VOICE_IDS) {
    const body = await renderStaticVoiceSample(id);
    const file = new URL(samplePath(id), root);
    if (args.includes('--write')) { fs.writeFileSync(file, body); continue; }
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== body) { stale += 1; console.error(`[static-voice-samples] stale: ${samplePath(id)}`); }
  }
  if (stale) { process.exitCode = 1; return; }
  console.log(`[static-voice-samples] OK ${args.includes('--write') ? 'wrote' : 'checked'} ${only ? 1 : STATIC_VOICE_IDS.length} sample(s)`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) await main();
