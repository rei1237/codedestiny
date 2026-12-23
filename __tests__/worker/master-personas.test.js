/** @jest-environment node */
// 마스터 결(master-persona-v1, MASTER_PERSONA_V1_<MASTER>) — 꺼지면 바이트 동일, 켜지면 블록·공통 안전 규칙 유지, 마지막 시도·오버라이드·실패는 옛 프롬프트.
// 🔴 LLM 을 부르지 않는다(CMS 는 모킹, 나머지는 순수 함수).
import { jest } from "@jest/globals";

let cmsOverride = "";
const cmsPromptText = jest.fn(async (_env, key, fallback) => (key.startsWith("expert-persona-") && cmsOverride ? cmsOverride : fallback));
jest.unstable_mockModule("../../worker/lib/cms-prompts.js", () => ({ cmsPromptText, cmsPromptModelConfig: async () => ({}) }));

let personas, master;

beforeAll(async () => {
  personas = await import("../../worker/lib/expert-character-personas.js");
  master = await import("../../lib/brand/master-personas.mjs");
});

beforeEach(() => { cmsOverride = ""; });

const KEY_MASTER = { yun: "yun", yunVedic: "yun", yunLifeBook: "yun", musung: "musung", hanbi: "hanbi", hanbiLove: "hanbi", yeoni: "yeoni", yeoniLove: "yeoni" };
const ALL_KEYS = [...Object.keys(KEY_MASTER), "neoNewYear"];
const BASE = "당신은 30년 경력의 사주 명리학자입니다.\n[계산 사실]\n일간 丙火";
const allOn = Object.fromEntries(["NEO", "YEONI", "HANBI", "YUN", "MUSUNG"].map((name) => [`MASTER_PERSONA_V1_${name}`, "true"]));
// 옛 조립식 그대로(답변 계약 꺼짐): base + 빈 줄 + 기본 페르소나.
const legacy = (key, base = BASE) => `${base}\n\n${personas.getDefaultExpertPersona(key)}`;

test("플래그가 없거나 'true' 가 아니면 모든 페르소나 키가 바이트 동일하다", async () => {
  const offEnvs = [{}, undefined, { MASTER_PERSONA_V1_YEONI: "false", MASTER_PERSONA_V1_HANBI: "1", MASTER_PERSONA_V1_YUN: "TRUE", MASTER_PERSONA_V1_MUSUNG: "" }];
  for (const key of ALL_KEYS) {
    for (const env of offEnvs) expect(await personas.appendExpertPersona(env, key, BASE)).toBe(legacy(key));
    // 다른 마스터만 켜져 있으면 이 키는 그대로다.
    const others = Object.fromEntries(Object.entries(allOn).filter(([flag]) => flag !== master.masterPersonaFlag(KEY_MASTER[key] || "neo")));
    expect(await personas.appendExpertPersona(others, key, BASE)).toBe(legacy(key));
  }
  // 신년운세 네오는 해라체 고정이라 네오 플래그를 켜도 그대로다.
  expect(await personas.appendExpertPersona(allOn, "neoNewYear", BASE)).toBe(legacy("neoNewYear"));
});

test("켜면 그 마스터의 블록이 페르소나 뒤에 붙고, 공통 규칙·기존 페르소나 줄은 남는다", async () => {
  for (const [key, id] of Object.entries(KEY_MASTER)) {
    const env = { [master.masterPersonaFlag(id)]: "true" };
    const prompt = await personas.appendExpertPersona(env, key, BASE);
    const block = master.masterPersonaBlock(id);
    expect(prompt.endsWith(`\n\n${block}`)).toBe(true);
    expect(prompt).toContain(`[마스터 결 — ${master.MASTER_PERSONAS[id].name} · master-persona-v1]`);
    expect(prompt).toMatch(/최소 안전선 넷·성향 먼저 공감·결과 면책 금지·실천 표/);
    expect(prompt).not.toContain("30년 경력");
    // 분위기 줄만 바뀌고, 근거 문장과 나머지 페르소나 줄(형식 우선·말투·금지)은 그대로 남는다.
    const defaults = personas.getDefaultExpertPersona(key).split("\n");
    const presence = defaults.find((line) => line.startsWith("- 분위기: "));
    for (const line of defaults.filter((row) => row !== presence)) expect(prompt).toContain(line);
    expect(prompt).not.toContain(presence);
    expect(prompt).toContain(presence.match(/신비로움은 [^.]*나옵니다\./)[0]);
    expect(prompt).toContain(master.MASTER_PERSONAS[id].scene);
  }
});

test("켜져 있어도 답변 계약(질문 직답)은 마스터 결 뒤에 그대로 붙는다", async () => {
  const env = { MASTER_PERSONA_V1_YEONI: "true", CONSULTATION_ANSWER_VOICE_V1: "true" };
  const prompt = await personas.appendExpertPersona(env, "yeoniLove", BASE);
  expect(prompt.indexOf("[마스터 결 — 연이")).toBeGreaterThan(0);
  expect(prompt.indexOf("[질문 직답 상담 계약")).toBeGreaterThan(prompt.indexOf("[마스터 결 — 연이"));
});

test("마지막 시도·CMS 오버라이드·비한국어·실패는 옛 프롬프트를 쓴다", async () => {
  expect(await personas.appendExpertPersona(allOn, "hanbiLove", BASE, { finalAttempt: true })).toBe(legacy("hanbiLove"));
  expect(await personas.appendExpertPersona(allOn, "musung", BASE, { locale: "en" })).toBe(`${BASE}\n\n${personas.MUSUNG_PERSONA_EN}`);
  cmsOverride = "[관리자 페르소나]";
  expect(await personas.appendExpertPersona(allOn, "yun", BASE)).toBe(`${BASE}\n\n[관리자 페르소나]`);
  cmsOverride = "";
  const exploding = new Proxy({}, { get() { throw new Error("env 읽기 실패"); } });
  expect(master.masterPersonaTail(exploding, "yeoni")).toBe("");
  const input = { base: BASE, persona: personas.getDefaultExpertPersona("yeoni") };
  const kept = personas.applyMasterPersona(exploding, "yeoni", input);
  expect(kept.base).toBe(input.base);
  expect(kept.persona).toBe(input.persona);
});

test("단일 시스템 프롬프트 경로(사주 궁합 프리미엄·초융합 꼬리)도 꺼지면 그대로다", () => {
  const prompt = "당신은 30년 경력의 사주 명리학자이자 관계 상담사입니다.";
  expect(master.withMasterPersona({}, "yeoni", prompt)).toBe(prompt);
  expect(master.withMasterPersona(allOn, "yeoni", prompt, { finalAttempt: true })).toBe(prompt);
  expect(master.withMasterPersona(allOn, "yeongnyangi", prompt)).toBe(prompt);
  const on = master.withMasterPersona({ MASTER_PERSONA_V1_YEONI: "true" }, "yeoni", prompt);
  expect(on).toBe(`당신은 사주 명리학자이자 관계 상담사입니다.\n\n${master.masterPersonaBlock("yeoni")}`);
  for (const id of Object.keys(master.MASTER_PERSONAS)) {
    expect(master.masterPersonaTail({}, id)).toBe("");
    expect(master.masterPersonaTail(allOn, id, { locale: "ja" })).toBe("");
    expect(master.masterPersonaTail(allOn, id)).toBe(`\n\n${master.masterPersonaBlock(id)}`);
  }
});

test("블록은 600자 이하이고, 마스터별 금지어·무성의 미성년자 규칙을 지킨다", () => {
  for (const id of Object.keys(master.MASTER_PERSONAS)) {
    const block = master.masterPersonaBlock(id);
    expect(block.length).toBeLessThanOrEqual(600);
    expect(block).not.toMatch(/30년 경력|단정하지 않습니다|참고 자료일 뿐|재미로 보는/);
  }
  const lore = (codes) => codes.filter((code) => code.startsWith("lore") || code.startsWith("intimacy"));
  expect(lore(personas.musungRegisterDrift(master.masterPersonaBlock("musung")))).toEqual([]);
  expect(lore(personas.hanbiRegisterDrift(master.masterPersonaBlock("hanbi")))).toEqual([]);
  expect(lore(personas.yunRegisterDrift(master.masterPersonaBlock("yun")))).toEqual([]);
  expect(lore(personas.yeoniRegisterDrift(master.masterPersonaBlock("yeoni")))).toEqual([]);
  expect(master.masterPersonaBlock("musung")).toMatch(/미성년자.*연애·스킨십·외모 평가·애칭·아첨을 쓰지 않습니다/);
  expect(master.masterPersonaBlock("neo")).toMatch(/합니다체 존댓말/);
  expect(master.masterPersonaBlock("neo")).toMatch(/마지막 한 문장만.*츤데레/);
  expect(master.masterPersonaBlock("neo")).not.toMatch(/해라체|'너'/);
});
