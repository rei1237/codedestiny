import { chromium } from 'playwright';
import { documentHtml, fitBriefingPages } from '../../lib/neo-consultation/briefing.mjs';
export { documentHtml, review, propertyQuestion, briefingSections } from '../../lib/neo-consultation/briefing.mjs';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';

const check = (condition, label) => { if (!condition) throw Error('CHECK_' + label); };

export async function renderBriefing(packet, draft, output) {
  const folder = await realpath(dirname(resolve(output)));
  const rel = relative(await realpath(process.cwd()),folder);
  check((isAbsolute(rel) || rel === '..' || /^\.\.[\\/]/.test(rel)) && output.endsWith('.pdf'), 'PRIVATE_FOLDER');
  await writeFile(output, await briefingPdf(packet,draft), { flag:'wx', mode:0o600 });
  console.log(draft.subject + '\n\n' + draft.email);
}

export async function briefingPdf(packet,draft) {
  const portrait = await readFile('public/images/master-profiles/neo-strategy-portrait.webp','base64');
  const html = documentHtml(packet, draft, portrait);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    await page.setContent(html);
    await page.emulateMedia({ media:'print' });
    const ok = await page.evaluate(fitBriefingPages);
    check(ok, 'PAGE_FIT');
    return await page.pdf({ preferCSSPageSize:true, printBackground:true, tagged:true, outline:true });
  } finally { await browser.close(); }
}
