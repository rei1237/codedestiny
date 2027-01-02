// 운명 서사 — 턴 루프(시작·한 턴 진행·화면용 보기). 설계: docs/context/destiny-story.md 13장.
// 저장(store)과 서사 생성(generate)은 인자로 받는다. 라우트가 실제 구현을 넣고, 테스트는 가짜를 넣는다.
// 순서: 입력 확인 → 턴 예약(revision 조건 + 임대) → 생성(최대 2회) → 규칙 엔진 적용 → 조건부 저장. 실패하면 예약을 풀어 다시 보낼 수 있다.
import { createStoryState, applyStoryTurn, storyPosition, totalTurns, resolveStoryEnding, storyActNotes } from "../../lib/destiny-story/engine/play.mjs";
import { normalizeTurnOutput, clipUserMessage } from "../../lib/destiny-story/engine/turn-output.mjs";
import { buildStoryTurnPrompt } from "../../lib/destiny-story/engine/turn-prompt.mjs";
import { DESTINY_STORY_WORKS } from "../../lib/destiny-story/catalog.mjs";
import { getStoryPack } from "../../lib/destiny-story/packs/index.mjs";
import { storyCast, storyPartnerCard } from "../../lib/destiny-story/engine/partner.mjs";

export const STORY_PLAY_LIMITS = Object.freeze({ leaseMs: 90_000, generateAttempts: 2, sessionsPerUser: 20 });

export class StoryPlayError extends Error {
  constructor(status, code, extra = {}) {
    super(`destiny story play: ${code}`);
    this.name = "StoryPlayError";
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const workOf = (packKey) => DESTINY_STORY_WORKS.find((work) => work.key === packKey);

/** 저장용 팔자 요약. 결정론 해설에서 이야기에 쓸 문장만 옮긴다(명식 원자료는 저장하지 않는다). */
export const briefFromReading = (reading) => ({
  nature: reading.nature.text,
  grow: reading.grow.text,
  growStat: reading.grow.stat.key,
  mend: reading.mend?.text || null,
  help: reading.mend?.help || null,
});

/** 화면에 내보내는 모양. 선택지의 판정과 작가 지시는 내보내지 않는다. */
export function storySessionView(session) {
  const pack = getStoryPack(session.packKey);
  const work = workOf(session.packKey);
  const position = storyPosition(session.state, pack);
  const act = position.act || pack.acts.at(-1);
  const lastScene = session.scenes.at(-1);
  const brief = session.brief || {};
  const art = pack.art || {};
  // 장면 삽화는 직전에 보인 그림과 다를 때만 싣는다. 막의 첫 장면은 막 카드 그림이 대신한다.
  let shown = null;
  const artOf = (scene, index) => {
    if (index === 0 || scene.act !== session.scenes[index - 1].act) {
      shown = pack.acts.find((item) => item.key === scene.act)?.scene || null;
      return null;
    }
    const src = art[scene.tag]?.src || null;
    if (!src || src === shown) return null;
    shown = src;
    return src;
  };
  return {
    sessionId: session.sessionId,
    packKey: session.packKey,
    title: work.title,
    guide: work.guide.name,
    // 상대 인물이 있는 작품만: 고른 상대와 타고난 합(계산값, 이야기 내내 바뀌지 않는다).
    partner: storyPartnerCard(pack, brief.partner),
    goal: pack.goal,
    revision: session.revision,
    status: session.status,
    position: { actIndex: Math.min(position.actIndex, pack.acts.length - 1), actTitle: act.title, scene: act.scene, turn: session.state.turn, totalTurns: totalTurns(pack), turnsLeft: position.turnsLeft },
    stats: Object.keys(session.state.base).map((key) => ({ key, base: session.state.base[key], now: session.state.stats[key], growth: key === session.state.growthStat })),
    // 막 목록은 화면이 로그 안에 막 전환 카드(제목·삽화)를 세우는 데 쓴다.
    acts: pack.acts.map((item) => ({ key: item.key, title: item.title, scene: item.scene })),
    // read 는 이미 지나간 턴을 어떤 힘·어떤 태도로 읽었는지다(근거 보기). 아직 고르지 않은 선택지의 판정은 내보내지 않는다.
    scenes: session.scenes.map((scene, index) => ({
      turn: scene.turn, act: scene.act || null, userText: scene.userText || null, narration: scene.narration, art: artOf(scene, index),
      read: scene.judgment ? { stat: scene.judgment.stat, how: scene.judgment.stance } : null,
    })),
    choices: session.status === "active" && lastScene ? lastScene.choices.map((choice) => ({ label: choice.label })) : [],
    // 막 끝 해설 카드의 재료: 끝난 막마다의 집계와, 이야기를 시작할 때 저장한 결정론 해설 문장(영냥이가 읽어 주는 장점·살펴볼 점·도움 행동).
    notes: storyActNotes(session.state, pack),
    reading: { grow: brief.grow || null, growStat: brief.growStat || null, mend: brief.mend || null, help: brief.help || null },
    // 엔딩의 작가 지시는 내보내지 않는다(제목·그림·점수·갈래만).
    ending: session.ending ? {
      ending: { key: session.ending.ending.key, title: session.ending.ending.title },
      art: pack.endings.find((item) => item.key === session.ending.ending.key)?.art || null,
      score: session.ending.score, routes: session.ending.routes,
    } : null,
  };
}

/** 이어 보기 목록의 한 줄. 본문·능력치·판정은 싣지 않는다. 팩이 사라진 이야기는 목록에서 뺀다(null). */
export function storySessionSummary(session) {
  const pack = getStoryPack(session.packKey);
  const work = workOf(session.packKey);
  if (!pack || !work) return null;
  const position = storyPosition(session.state, pack);
  const actIndex = Math.min(position.actIndex, pack.acts.length - 1);
  return {
    sessionId: session.sessionId,
    packKey: session.packKey,
    title: work.title,
    status: session.status,
    actIndex,
    actTitle: pack.acts[actIndex].title,
    turn: session.state.turn,
    totalTurns: totalTurns(pack),
    updatedAt: session.updatedAt ? new Date(session.updatedAt).toISOString() : null,
    ending: session.ending ? { title: session.ending.ending.title, total: session.ending.score.total } : null,
  };
}

async function generateScene({ generate, prompt, state, pickedChoice, lastTurn }) {
  let failure = "STORY_GENERATION_FAILED";
  for (let attempt = 1; attempt <= STORY_PLAY_LIMITS.generateAttempts; attempt += 1) {
    const result = await generate(prompt, { attempt });
    if (!result?.ok) { failure = "STORY_GENERATION_FAILED"; continue; }
    const output = normalizeTurnOutput(result.raw, state, { pickedChoice, lastTurn, sceneTags: prompt.sceneTags });
    if (output.ok) return output;
    failure = "STORY_GENERATION_EMPTY";
  }
  throw new StoryPlayError(503, failure, { retryable: true });
}

export async function startStory({ userId, profileId, packKey, profile, reading, partner = null, statNames, store, generate, newId }) {
  const pack = getStoryPack(packKey);
  if (!pack) throw new StoryPlayError(404, "STORY_PACK_NOT_FOUND");
  if ((await store.countByUser(userId)) >= STORY_PLAY_LIMITS.sessionsPerUser) throw new StoryPlayError(429, "STORY_SESSION_LIMIT");
  // 상대 인물이 있는 작품은 상대를 고른 뒤에만 시작한다. partner 는 storyPartnerBond 의 결과({ id, name, bonds, total })다.
  if (storyCast(pack) && !storyPartnerCard(pack, partner)) throw new StoryPlayError(400, "STORY_PARTNER_REQUIRED");
  const state = createStoryState(profile, pack);
  const brief = { ...briefFromReading(reading), ...(storyCast(pack) ? { partner: { id: partner.id, name: partner.name, bonds: partner.bonds, total: partner.total } } : {}) };
  const prompt = buildStoryTurnPrompt({ pack, work: workOf(packKey), state, brief, statNames, scenes: [] });
  const output = await generateScene({ generate, prompt, state, pickedChoice: null, lastTurn: false });
  const session = await store.create({
    sessionId: newId(), userId, profileId, packKey, packVersion: pack.version, status: "active", revision: 0, state, brief,
    scenes: [{ turn: 0, act: pack.acts[0].key, userText: null, picked: false, judgment: null, narration: output.narration, tag: output.scene, choices: output.choices }],
    ending: null,
  });
  return storySessionView(session);
}

export async function playStoryTurn({ session, input, statNames, store, generate, now = () => new Date() }) {
  const requestId = typeof input?.requestId === "string" ? input.requestId.trim() : "";
  if (requestId.length < 8 || requestId.length > 80) throw new StoryPlayError(400, "REQUEST_ID_REQUIRED");
  // 같은 요청을 다시 보내면(응답을 못 받은 재시도) 저장된 결과를 그대로 돌려준다.
  if (session.lastRequestId === requestId) return storySessionView(session);
  if (session.status !== "active") throw new StoryPlayError(409, "STORY_ENDED", { view: storySessionView(session) });
  if (input.revision !== session.revision) throw new StoryPlayError(409, "STALE_REVISION", { view: storySessionView(session) });
  const pack = getStoryPack(session.packKey);
  if (!pack || pack.version !== session.packVersion) throw new StoryPlayError(409, "STORY_PACK_CHANGED");

  const offered = session.scenes.at(-1)?.choices || [];
  const pickedChoice = Number.isInteger(input.choiceIndex) ? offered[input.choiceIndex] || null : null;
  const userMessage = pickedChoice ? null : clipUserMessage(input.text);
  if (!pickedChoice && !userMessage) throw new StoryPlayError(400, "EMPTY_INPUT");

  const at = now();
  const reserved = await store.reserve({ sessionId: session.sessionId, userId: session.userId, revision: session.revision, requestId, now: at, leaseUntil: new Date(at.getTime() + STORY_PLAY_LIMITS.leaseMs) });
  if (!reserved) throw new StoryPlayError(409, "TURN_IN_PROGRESS", { retryable: true });

  try {
    const state = session.state;
    const position = storyPosition(state, pack);
    const lastTurn = state.turn + 1 >= totalTurns(pack);
    const prompt = buildStoryTurnPrompt({ pack, work: workOf(session.packKey), state, brief: session.brief, statNames, scenes: session.scenes, userMessage, pickedChoice });
    const output = await generateScene({ generate, prompt, state, pickedChoice, lastTurn });
    const nextState = applyStoryTurn(state, pack, output.judgment);
    const ending = nextState.ended ? resolveStoryEnding(nextState, pack) : null;
    const scene = { turn: nextState.turn, act: position.act.key, userText: pickedChoice ? pickedChoice.label : userMessage, picked: Boolean(pickedChoice), judgment: output.judgment, narration: output.narration, tag: output.scene, choices: output.choices };
    const saved = await store.finish({ sessionId: session.sessionId, userId: session.userId, revision: session.revision, requestId, state: nextState, scene, status: nextState.ended ? "ended" : "active", ending });
    if (!saved) throw new StoryPlayError(409, "TURN_IN_PROGRESS", { retryable: true });
    return storySessionView(saved);
  } catch (error) {
    await store.release({ sessionId: session.sessionId, userId: session.userId, requestId }).catch(() => {});
    throw error;
  }
}

/** 스테이징 mock 응답용 장면. 실제 생성기와 같은 계약을 지킨다. 상대 인물이 있는 작품은 그 이름으로 쓴다. */
const mockLine = (prompt) => {
  if (prompt.partnerName) return prompt.opening ? `멈춘 축제의 입구에서 ${prompt.guideName}의 목소리가 들리고, 저만치 ${prompt.partnerName}의 모습이 보인다.` : `당신이 보낸 말에 ${prompt.partnerName}의 눈길이 이쪽으로 향한다.`;
  return prompt.opening ? "문이 열리고 영냥이가 고개를 든다." : "당신이 보낸 말에 수호령이 귀를 세운다.";
};
export const mockTurnRaw = (prompt) => ({
  judgment: { stat: "insight", stance: "practice", intensity: 2 },
  narration: `[mock] ${mockLine(prompt)} 다음 결정을 기다린다.`,
  // 그림 키는 두 턴마다 다음 것으로 넘겨, mock 에서도 장면 삽화가 바뀌는 화면을 볼 수 있게 한다.
  ...(prompt.sceneTags?.length ? { scene: prompt.sceneTags[Math.floor((prompt.turn || 0) / 2) % prompt.sceneTags.length] } : {}),
  choices: prompt.last ? [] : [
    { label: "먼저 말을 건다", stat: "expression", stance: "practice", intensity: 2 },
    { label: "조용히 지켜본다", stat: "insight", stance: "lean", intensity: 1 },
    { label: "다음으로 미룬다", stat: "momentum", stance: "avoid", intensity: 1 },
  ],
});
