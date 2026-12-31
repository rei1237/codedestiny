// 컨셉 상담 근거 조립기. 상품 정의의 engines 와 장 근거를 보고 엔진별 추출기를 골라 부른 뒤 한 묶음으로 만든다.
// 설계: docs/plans/concept-consult/02-framework.md 5절. 추출기와 규칙은 엔진을 고치지 않고 읽기만 한다.
// 🔴 사주 기본 근거는 사주 상품이면 늘 모으고, 나머지 추출기는 장 근거·맛보기가 그 id 를 가리킬 때만 부른다.
//    그래서 사주 한 엔진만 쓰는 처음 상품(홀림 사주)의 근거 묶음과 digest 는 이 조립기를 거쳐도 그대로다.
import { buildSajuAdapter } from "../../guardian-fortune/adapters/saju.js";
import { finalizeConceptEvidence } from "./compose.js";
import { CONCEPT_SAJU_EVIDENCE_FIELDS, collectSajuEvidence } from "./saju.js";
import { CONCEPT_SAJU_DEPTH_FIELDS, buildSajuDepthEvidence } from "./saju-depth.js";
import { CONCEPT_SAJU_LIFE_FIELDS, buildSajuLifeEvidence } from "./saju-life.js";
import { CONCEPT_SAJU_HOME_FIELDS, buildSajuHomeEvidence } from "./saju-home.js";
import { CONCEPT_SAJU_LUCK_PATH_FIELDS, buildSajuLuckPathEvidence } from "./saju-luck-path.js";
import { CONCEPT_SAJU_NOBLE_FIELDS, buildSajuNobleEvidence } from "./saju-noble.js";
import { CONCEPT_SAJU_PAIR_FIELDS, buildSajuPairEvidence } from "./saju-pair.js";
import { CONCEPT_SAJU_PARTNER_FIELDS, buildSajuPartnerEvidence } from "./saju-partner.js";
import {
  CONCEPT_ZIWEI_FIELDS, CONCEPT_ZIWEI_PEOPLE_FIELDS, ZIWEI_PEOPLE_TARGETS,
  CONCEPT_ZIWEI_HOME_FIELDS, ZIWEI_HOME_TARGETS,
  CONCEPT_ZIWEI_CAREER_FIELDS, ZIWEI_CAREER_TARGETS,
  CONCEPT_ZIWEI_TRIAD_FIELDS, buildZiweiEvidence, buildZiweiTriadEvidence, loadZiweiChart,
} from "./ziwei.js";
import { CONCEPT_SUKUYO_PAIR_FIELDS, buildSukuyoPairEvidence, loadSukuyoPair } from "./sukuyo-pair.js";
import { CONCEPT_EGYPT_FIELDS, buildEgyptEvidence } from "./egypt.js";

const fail = (message) => { throw Object.assign(new Error(`concept-evidence: ${message}`), { code: "CONCEPT_EVIDENCE_INVALID" }); };

// 추출기 표. base 는 그 엔진을 쓰는 상품이면 늘 돈다. needs 는 입력에 있어야 하는 칸이다.
const EXTRACTORS = Object.freeze([
  { engine: "saju", name: "saju-base", base: true, fields: CONCEPT_SAJU_EVIDENCE_FIELDS,
    run: async (ctx) => collectSajuEvidence({ input: ctx.input, adapterResult: await ctx.saju("me") }) },
  { engine: "saju", name: "saju-home", fields: CONCEPT_SAJU_HOME_FIELDS,
    run: async (ctx) => {
      const adapter = await ctx.saju("me");
      return { engine: "saju", source: "saju-home", ...buildSajuHomeEvidence({
        pillars: adapter.pillars, timeKnown: Boolean(ctx.input.hasBirthTime) && !adapter.evidence?.includes("saju.birth_time_unknown"),
      }) };
    } },
  { engine: "saju", name: "saju-life", fields: CONCEPT_SAJU_LIFE_FIELDS,
    run: async (ctx) => {
      const adapter = await ctx.saju("me");
      const timeKnown = Boolean(ctx.input.hasBirthTime);
      const meta = adapter.calculationMeta;
      const part = buildSajuLifeEvidence({
        pillars: adapter.pillars, timeKnown, gender: ctx.input.gender, targetDate: ctx.input.targetDate,
        birth: { ...ctx.input, termClock: meta?.termClock, civilYear: meta?.civil?.year },
      });
      return { engine: "saju", source: "saju-life", unknown: [], ...part };
    } },
  { engine: "saju", name: "saju-luck-path", fields: CONCEPT_SAJU_LUCK_PATH_FIELDS,
    run: async (ctx) => {
      const adapter = await ctx.saju("me");
      const meta = adapter.calculationMeta;
      return { engine: "saju", source: "saju-luck-path", unknown: [], ...buildSajuLuckPathEvidence({
        pillars: adapter.pillars, timeKnown: Boolean(ctx.input.hasBirthTime), gender: ctx.input.gender,
        birth: { termClock: meta?.termClock, civilYear: meta?.civil?.year },
      }) };
    } },
  { engine: "saju", name: "saju-pair", needs: "partner", fields: CONCEPT_SAJU_PAIR_FIELDS,
    run: async (ctx) => buildSajuPairEvidence({
      me: await ctx.saju("me"), partner: await ctx.saju("partner"),
      meTimeKnown: Boolean(ctx.input.hasBirthTime), partnerTimeKnown: Boolean(ctx.input.partner.hasBirthTime),
    }) },
  { engine: "saju", name: "saju-partner", needs: "partner", fields: CONCEPT_SAJU_PARTNER_FIELDS,
    run: async (ctx) => ({
      engine: "saju", source: "saju-partner", unknown: [],
      ...buildSajuPartnerEvidence({
        me: await ctx.saju("me"), partner: await ctx.saju("partner"), partnerTimeKnown: Boolean(ctx.input.partner.hasBirthTime),
      }),
    }) },
  { engine: "saju", name: "saju-noble", fields: CONCEPT_SAJU_NOBLE_FIELDS,
    run: async (ctx) => {
      const adapter = await ctx.saju("me");
      return { engine: "saju", source: "saju-noble", timing: [], unknown: [], ...buildSajuNobleEvidence({
        pillars: adapter.pillars, timeKnown: Boolean(ctx.input.hasBirthTime),
      }) };
    } },
  { engine: "saju", name: "saju-depth", fields: CONCEPT_SAJU_DEPTH_FIELDS,
    run: async (ctx) => {
      const adapter = await ctx.saju("me");
      return { engine: "saju", source: "saju-depth", timing: [], unknown: [], ...buildSajuDepthEvidence({
        pillars: adapter.pillars, timeKnown: Boolean(ctx.input.hasBirthTime),
      }) };
    } },
  { engine: "ziwei", name: "ziwei", fields: CONCEPT_ZIWEI_FIELDS,
    run: async (ctx) => {
      const chart = await ctx.ziwei();
      return { engine: "ziwei", source: "ziwei-chart", ...buildZiweiEvidence({ chart, timeKnown: Boolean(ctx.input.hasBirthTime) }) };
    } },
  { engine: "ziwei", name: "ziwei-people", fields: CONCEPT_ZIWEI_PEOPLE_FIELDS,
    run: async (ctx) => {
      const chart = await ctx.ziwei();
      return { engine: "ziwei", source: "ziwei-people", ...buildZiweiEvidence({
        chart, timeKnown: Boolean(ctx.input.hasBirthTime), targets: ZIWEI_PEOPLE_TARGETS,
      }) };
    } },
  { engine: "ziwei", name: "ziwei-home", fields: CONCEPT_ZIWEI_HOME_FIELDS,
    run: async (ctx) => ({
      engine: "ziwei", source: "ziwei-home", ...buildZiweiEvidence({
        chart: await ctx.ziwei(), timeKnown: Boolean(ctx.input.hasBirthTime), targets: ZIWEI_HOME_TARGETS,
      }),
    }) },
  { engine: "ziwei", name: "ziwei-career", fields: CONCEPT_ZIWEI_CAREER_FIELDS,
    run: async (ctx) => ({
      engine: "ziwei", source: "ziwei-career", ...buildZiweiEvidence({
        chart: await ctx.ziwei(), timeKnown: Boolean(ctx.input.hasBirthTime), targets: ZIWEI_CAREER_TARGETS,
      }),
    }) },
  { engine: "ziwei", name: "ziwei-triad", fields: CONCEPT_ZIWEI_TRIAD_FIELDS,
    run: async (ctx) => ({
      engine: "ziwei", source: "ziwei-triad", ...buildZiweiTriadEvidence({ chart: await ctx.ziwei(), timeKnown: Boolean(ctx.input.hasBirthTime) }),
    }) },
  { engine: "sukuyo", name: "sukuyo-pair", needs: "partner", fields: CONCEPT_SUKUYO_PAIR_FIELDS,
    run: async (ctx) => buildSukuyoPairEvidence(await (ctx.loaders.sukuyo || loadSukuyoPair)(ctx.input, { env: ctx.env })) },
  { engine: "egypt", name: "egypt", base: true, fields: CONCEPT_EGYPT_FIELDS,
    run: async (ctx) => buildEgyptEvidence({ input: ctx.input, preview: ctx.preview }) },
]);

// 엔진 → 그 엔진이 낼 수 있는 근거 id. 등록소(CONCEPT_ENGINES)와 같은 엔진 목록을 갖는다(테스트가 맞춘다).
export const CONCEPT_EVIDENCE_FIELDS = Object.freeze(EXTRACTORS.reduce((map, extractor) => {
  map[extractor.engine] = Object.freeze([...(map[extractor.engine] || []), ...extractor.fields]);
  return map;
}, {}));

function context({ input, env, loaders, preview }) {
  const charts = {};
  return {
    input, env, loaders, preview,
    // 한 사람의 명식은 한 번만 계산한다. 상대는 성별이 없어도 된다(네 기둥은 성별과 무관하다).
    saju: (who) => (charts[who] ||= (loaders.saju || buildSajuAdapter)({ ...(who === "me" ? input : input.partner), targetDate: input.targetDate, topic: "daily" })),
    // 전택궁·복덕궁과 천이궁은 같은 한 장의 명반에서 읽는다.
    ziwei: () => input.hasBirthTime ? (charts.ziwei ||= (loaders.ziwei || loadZiweiChart)(input)) : null,
  };
}

function pick(product, ids, input) {
  const engines = new Set(product.engines || []);
  return EXTRACTORS.filter((extractor) => {
    if (!engines.has(extractor.engine)) return false;
    if (!extractor.base && !extractor.fields.some((id) => ids.has(id))) return false;
    if (extractor.needs && !input?.[extractor.needs]) fail(`${extractor.name} 에 필요한 입력(${extractor.needs})이 없다`);
    return true;
  });
}

/**
 * 상품 하나의 근거 묶음을 만든다. 같은 입력이면 같은 묶음이 나온다(현재 시각을 읽지 않는다 — 기준일은 input.targetDate).
 * @param {{ product: object, input: object, rules?: Record<string, Function>, env?: object, loaders?: { saju?: Function, ziwei?: Function, sukuyo?: Function } }} args
 *   loaders 는 테스트 주입용이다(엔진 호출을 바꿔 끼운다).
 */
export async function buildConceptEvidence({ product, input, rules = {}, env = {}, loaders = {} } = {}) {
  if (!product?.id) fail("상품이 없다");
  const ids = new Set([...(product.chapters || []).flatMap((chapter) => chapter?.evidence || []), ...(product.preview?.facts || [])]);
  const ctx = context({ input, env, loaders, preview: false });
  const parts = [];
  for (const extractor of pick(product, ids, input)) parts.push(await extractor.run(ctx));
  return finalizeConceptEvidence({ product, input, parts, rules });
}

/**
 * 맛보기에 보여 줄 근거만 계산한다. 규칙·장 과제를 만들지 않고, 정의의 preview.facts 를 낼 수 있는 추출기만 부른다.
 * 결제 전 단계라 고민·카드처럼 아직 없는 입력은 요구하지 않는다.
 * @returns {Promise<Array<{ id: string, label: string, value: unknown, plain?: string }>>}
 */
export async function buildConceptPreviewFacts({ product, input, env = {}, loaders = {} } = {}) {
  if (!product?.id) fail("상품이 없다");
  const ids = new Set(product.preview?.facts || []);
  if (!ids.size) return [];
  const engines = new Set(product.engines || []);
  const ctx = context({ input, env, loaders, preview: true });
  const facts = [];
  for (const extractor of EXTRACTORS) {
    if (!engines.has(extractor.engine) || !extractor.fields.some((id) => ids.has(id))) continue;
    if (extractor.needs && !input?.[extractor.needs]) continue;
    facts.push(...((await extractor.run(ctx)).facts || []));
  }
  return facts.filter((fact) => ids.has(fact.id)).map(({ id, label, value, plain }) => ({ id, label, value, ...(plain ? { plain } : {}) }));
}
