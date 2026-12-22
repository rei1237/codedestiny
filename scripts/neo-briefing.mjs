// Operator-only. Accept one redacted case via stdin. Never connect to the service or send mail.
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { prepareWithEngine } from '../worker/neo-consultation/briefing-core.js';
import { renderBriefing } from './lib/neo-briefing-pdf.mjs';

async function loadEngine() {
  const { outputFiles } = await build({
    entryPoints:['worker/neo-consultation/briefing-engine.js'],
    platform: 'node', format: 'esm', bundle: true, write: false, logLevel: 'silent',
    // The shared relationship module also exports Western chart helpers. This
    // single-person path never loads their ephemeris packages or WASM.
    external: ['*.wasm'],
    plugins: [{ name: 'exclude-western-ephemeris', setup(b) {
      b.onResolve({filter:/^(sweph-wasm|astronomy-engine)(\/|$)/}, ({path}) =>
        ({external:true, path:import.meta.resolve(path), sideEffects:false}));
    } }],
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
}
let engine;
export function prepare(order, asOf) {
  return prepareWithEngine(order,asOf,()=>engine ??= loadEngine());
}

async function main() {
  const [, , mode, output] = process.argv;
  let raw = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) raw += chunk;
  const { order, asOf, draft } = JSON.parse(raw.replace(/^\uFEFF/, ''));
  const packet = await prepare(order, asOf);
  if (mode === 'prepare') return console.log(JSON.stringify(packet));
  if (mode !== 'render' || !output) throw Error('CHECK_MODE');
  await renderBriefing(packet, draft, output);
  console.log('PDF 검수본 생성 완료 · 발송 전 승인 필요');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(/^(CHECK_[A-Z_]+|INVALID_[A-Z_]+)$/.test(error.message) ? error.message : '브리핑 생성 실패 · 입력 및 실행 환경을 확인하세요.');
    process.exitCode = 1;
  });
}
