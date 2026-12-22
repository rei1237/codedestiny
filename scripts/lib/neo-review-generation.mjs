import { briefingPdf } from './neo-briefing-pdf.mjs';
import { generateReview as generate } from '../../lib/neo-consultation/generation.mjs';
export { differences } from '../../lib/neo-consultation/generation.mjs';

export function generateReview(input) {
  return generate({render:briefingPdf,...input});
}
