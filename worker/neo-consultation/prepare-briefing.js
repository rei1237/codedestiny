// Only called from the authenticated Neo admin workflow. No model or mail I/O.
import * as engine from './briefing-engine.js';
import { prepareWithEngine } from './briefing-core.js';

export async function prepare(order, asOf) {
  return prepareWithEngine(order,asOf,()=>engine);
}
