// Use the checkout's own catalog so the mock can't advertise a closed tier.
import { build } from 'esbuild';

let catalog;
export function mockQuestionProducts() {
  return catalog ??= build({
    stdin: {
      resolveDir: process.cwd(), loader: 'ts',
      contents: `
        import { oneQuestionProducts, products } from './worker/yeongnyangi/payments/catalog';
        import { ONE_QUESTION_PLANS } from './worker/yeongnyangi/fortune/ask/one-question';
        export const regular = products.map(p => ({ ...p, available: true }));
        export const short = oneQuestionProducts().map(p => ({
          id: p.id, domain: p.domain, plan: p.questionPlan, name: p.name,
          priceKRW: p.priceKRW, chapters: p.chapterCount,
          followups: ONE_QUESTION_PLANS[p.questionPlan].followups, available: true,
        }));
      `,
    },
    bundle: true, write: false, platform: 'node', format: 'esm',
  }).then(async ({ outputFiles }) => {
    const module = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
    return module;
  });
}
