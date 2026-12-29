import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const { JSDOM, VirtualConsole } = require("jsdom");
const ROOT = resolve(import.meta.dirname, "..");
const PUBLIC_ROOT = resolve(ROOT, "public");
const PLAYER_PATH = resolve(PUBLIC_ROOT, "codedestiny-novel.html");
const html = await readFile(PLAYER_PATH, "utf8");

const canonical = JSON.parse(await readFile(resolve(ROOT, "content/novel/episodes.source.json"), "utf8")).episodes;
function originalPoint(episode, position) {
  const id = (episode === 0 ? "prologue" : "ep-" + String(episode).padStart(2, "0")) + ":" + (position + 1);
  for (let ep = 0; ep < canonical.length; ep++) { const bi = canonical[ep].beats.findIndex(b => b.id === id); if (bi >= 0) return [ep, bi]; }
  throw new Error("Original scene was lost: " + id);
}
const episodeIndex = (ep) => originalPoint(ep, 0)[0];
/* originalPoint 는 개편해도 다시 쓰지 않는 구간(프롤로그~EP.06A)의 옛 ID 에만 쓴다. 다시 쓰는 구간을
   겨누는 검사는 아래 함수로 정본에서 지점을 계산한다 — 화 번호를 박아 두면 개편 때 엉뚱한 화를 겨눈다. */
function firstBeatWithBackground(key) {
  for (let ep = 0; ep < canonical.length; ep++) { const bi = canonical[ep].beats.findIndex(b => b.bg === key); if (bi >= 0) return [ep, bi]; }
  throw new Error("no canonical beat uses the background " + key);
}
const canonicalFormMarks = canonical.flatMap((episode, ep) => episode.beats.flatMap((beat, bi) => beat.form ? [{ ep, bi, form: beat.form }] : []));
/* 셸의 formAt() 과 독립된 기대값 — 정본 마커를 처음부터 따라간다(마커 컷 포함, 기본은 사람). */
function expectedForm(ep, bi) {
  let form = "human";
  for (const mark of canonicalFormMarks) { if (mark.ep > ep || (mark.ep === ep && mark.bi > bi)) break; form = mark.form; }
  return form;
}
const wait = (ms) => new Promise((resolveWait) => setTimeout(resolveWait, ms));

async function waitFor(check, label) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (check()) return;
    await wait(25);
  }
  throw new Error(`timed out: ${label}`);
}

/* clampTimers=false 는 타이밍 경합 전용이다 — 나머지 검사는 클램프가 있어야 빨리 끝난다. */
function createPlayerDom({ hash = "", failManifest = false, bookmark = null, endingChoice = null, appRuntime = false, clampTimers = true, mobile = false, staleCache = false } = {}) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(`jsdom: ${error.message}`));
  virtualConsole.on("error", (...args) => errors.push(`console: ${args.join(" ")}`));

  const dom = new JSDOM(html, {
    url: `https://novel.test/codedestiny-novel.html${hash}`,
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      if (mobile) Object.defineProperty(window, "innerWidth", { value: 390 });
      const originalTimeout = window.setTimeout.bind(window);
      if (clampTimers) window.setTimeout = (callback, delay = 0, ...args) => originalTimeout(callback, Math.min(Number(delay) || 0, 20), ...args);
      window.fetch = async (input, options = {}) => {
        const url = new URL(typeof input === "string" ? input : input.url, window.location.href);
        if (staleCache && options.cache === "force-cache") return new Response('{"episodes":[]}', { status: 200 });
        if (failManifest && url.pathname.endsWith("/data/novel/manifest.json")) return new Response("unavailable", { status: 503 });
        try {
          const relativePath = decodeURIComponent(url.pathname).replace(/^\/+/, "");
          return new Response(await readFile(resolve(PUBLIC_ROOT, relativePath)), { status: 200 });
        } catch {
          return new Response("not found", { status: 404 });
        }
      };
      window.Image = class { set src(value) { this._src = value; } get src() { return this._src; } };
      window.HTMLMediaElement.prototype.play = () => Promise.resolve();
      window.HTMLMediaElement.prototype.pause = () => {};
      window.requestAnimationFrame = (callback) => window.setTimeout(() => callback(Date.now()), 0);
      window.cancelAnimationFrame = (id) => window.clearTimeout(id);
      if (bookmark) window.localStorage.setItem("cd_novel_bookmark", JSON.stringify({ ...bookmark, at: Date.now() }));
      if (endingChoice) window.localStorage.setItem("cd.novelEnding.v1", endingChoice);
      // 앱 번들(scripts/build-mobile-app.mjs)이 주입하는 브릿지가 세우는 플래그. 정본은 js/core/app-context.js.
      if (appRuntime) window.__CODE_DESTINY_RUNTIME_TARGET = "mobile-app";
    },
  });
  return { dom, errors };
}

async function verifyLinearEnding() {
  const { dom, errors } = createPlayerDom({ endingChoice: "destiny" });
  try {
    const win = dom.window;
    await waitFor(() => win.__NOVEL_READY === true, "linear manifest");
    assert.ok(!win.EPISODES.some(episode => episode.branch === "destiny"));
    const ep50 = win.EPISODES.findIndex(episode => episode.id === "ep-50");
    await win.ensureEpisodeLoaded(ep50);
    assert.ok(win.EPISODES[ep50].beats.every(beat => !beat.choice));
    win.S.ep = ep50;
    await win.nextEpisode();
    assert.equal(win.EPISODES[win.S.ep].id, "ep-51");
    for (const id of ["ep-51s", "ep-52s", "ep-53s"]) {
      assert.equal(win.EPISODES[win.resolveSavedEpisode({ episodeId: id, rev: 2 })].id, id.slice(0, -1));
    }
    const finalIndex = win.EPISODES.findIndex(episode => episode.id === "ep-53");
    await win.ensureEpisodeLoaded(finalIndex);
    win.endStory(win.EPISODES[finalIndex]);
    assert.equal(win.document.querySelectorAll(".choiceBtn").length, 0);
    assert.equal(win.curBeat.end, true);
    assert.equal(win.localStorage.getItem("cd.novelEnding.v1"), "destiny", "old history is preserved, never used for branching");
    assert.deepEqual(errors, [], "linear reading emitted runtime errors");
  } finally { dom.window.close(); }
}

async function verifyDirectStart() {
  const { dom, errors } = createPlayerDom({ hash: "#play" });
  try {
    const { document } = dom.window;
    await waitFor(() => document.getElementById("dlgBody")?.textContent.trim().length > 0, "direct player dialogue");
    assert.equal(dom.window.S.started, true, "direct player did not start");
    assert.match(dom.window.curBeat?.id ?? "", /^prologue:/, "direct player did not render a prologue beat");
    assert.equal(document.getElementById("player")?.classList.contains("on"), true, "direct player is not visible");
    assert.equal(dom.window.EPISODES.filter((episode) => Array.isArray(episode.beats)).length, 2, "preload must retain current and next episode only");
    assert.deepEqual(errors, [], "direct player emitted runtime errors");
  } finally {
    dom.window.close();
  }
}

async function verifyMainEntry() {
  const { dom, errors } = createPlayerDom();
  try {
    const { document } = dom.window;
    document.getElementById("enterBtn").click();
    await waitFor(() => document.querySelector("#menu button"), "main menu");
    document.querySelector("#menu button").click();
    await waitFor(() => document.getElementById("dlgBody")?.textContent.trim().length > 0, "main-entry dialogue");
    assert.equal(dom.window.S.started, true, "main-entry player did not start");
    assert.match(dom.window.curBeat?.id ?? "", /^prologue:/, "main-entry player did not render a prologue beat");
    assert.deepEqual(errors, [], "main-entry player emitted runtime errors");
  } finally {
    dom.window.close();
  }
}

async function verifyLoadFailureIsVisible() {
  const { dom } = createPlayerDom({ hash: "#play", failManifest: true });
  try {
    const { document } = dom.window;
    await waitFor(() => document.getElementById("dlgBody")?.textContent.includes("대사를 불러오지 못했어요"), "visible load failure");
    assert.equal(document.getElementById("player")?.classList.contains("on"), true, "load failure left the player hidden");
  } finally {
    dom.window.close();
  }
}

async function verifyMainRemainsAvailableOnLoadFailure() {
  const { dom } = createPlayerDom({ failManifest: true });
  try {
    const { document } = dom.window;
    await waitFor(() => dom.window.__NOVEL_READY === false, "failed manifest");
    const enter = document.getElementById("enterBtn");
    assert.equal(enter.disabled, false, "manifest failure disabled the main-screen entry");
    assert.equal(enter.textContent, "메인 화면 보기", "manifest failure did not explain the available fallback");
    enter.click();
    await waitFor(() => !document.getElementById("main").classList.contains("hidden"), "main screen after load failure");
    assert.equal(document.querySelector(".novelWorld")?.getAttribute("href"), "/world/", "world page link is missing");
    document.querySelector("#menu .readPrimary").click();
    await waitFor(() => document.getElementById("toast")?.textContent.includes("연결 상태"), "read retry notice");
    assert.equal(document.getElementById("main").classList.contains("hidden"), false, "failed reading attempt hid the main screen");
    assert.equal(document.getElementById("player").classList.contains("hidden"), true, "failed reading attempt opened an empty player");
    document.querySelector("#menu .readSecondary").click();
    assert.equal(document.getElementById("main").classList.contains("hidden"), false, "empty chapter list hid the main screen");
  } finally {
    dom.window.close();
  }
}

async function verifyVisualCueBindings() {
  const { dom, errors } = createPlayerDom();
  try {
    const { document } = dom.window;
    const visualCues = [
      ["memoryVault", "memory-vault-release-v1.webp"],
      ["clearMoonWater", "clear-moon-waterway-v1.webp"],
      ["cherryMoonPortal", "cherry-moon-portal-promise-v1.webp"],
    ];
    await waitFor(() => dom.window.__NOVEL_READY === true, "novel manifest");
    for (const [background, asset] of visualCues) {
      await dom.window.hydrateTo(...firstBeatWithBackground(background));
      assert.equal(dom.window.S.curBg, background, `${background} was not selected`);
      const visibleAsset = ["bgA", "bgB"].some((id) => document.getElementById(id)?.src.includes(asset));
      assert.equal(visibleAsset, true, `${asset} was not assigned to the background pool`);
    }
    assert.deepEqual(errors, [], "event background binding emitted runtime errors");
  } finally {
    dom.window.close();
  }
}

/* 배경/캐릭터 안정화 회귀 가드(2026-08-28).
   고친 것: ① 점프가 지나온 배경 전환을 전부 다시 재생하던 것 ② 같은 배경인데도 크로스페이드하던 것
   ③ 점프마다 캐릭터 DOM 을 전멸시켰다 다시 만들던 것 ④ 늦게 온 옛 배경 요청이 나중 것을 덮던 것. */
async function verifyBackgroundStability() {
  const { dom, errors } = createPlayerDom();
  try {
    const win = dom.window;
    const { document } = win;
    await waitFor(() => win.__NOVEL_READY === true, "novel manifest");

    const realRestart = win.restartKenburns;
    let swaps = 0;
    const countSwaps = () => {
      swaps = 0;
      win.restartKenburns = (el) => {
        swaps += 1;
        return realRestart(el);
      };
    };
    const stopCounting = () => {
      win.restartKenburns = realRestart;
    };

    // ① 배경이 가장 자주 바뀌는 화의, 인물이 서 있는 마지막 컷으로 점프해도 배경은 딱 한 번만 갈려야 한다.
    const busiest = canonical.map((episode, ep) => {
      const bi = episode.beats.findLastIndex((beat) => ["l", "c", "r"].some((slot) => beat[slot]?.who));
      let changes = 0, shown = null;
      episode.beats.slice(0, bi + 1).forEach((beat) => { if (beat.bg && beat.bg !== shown) { if (shown) changes += 1; shown = beat.bg; } });
      return { ep, bi, changes, moved: shown !== episode.beats[0].bg };
    }).filter((point) => point.bi > 0 && point.moved).sort((a, b) => b.changes - a.changes)[0];
    assert.ok(busiest && busiest.changes >= 2, "no canonical episode changes its background twice before a staged cut");
    await win.hydrateTo(busiest.ep, 0);
    countSwaps();
    await win.hydrateTo(busiest.ep, busiest.bi);
    stopCounting();
    assert.equal(swaps, 1, `hydrateTo replayed ${swaps} background swaps (must be 1)`);

    // ② 같은 지점으로 다시 점프 — 배경은 그대로, 캐릭터 DOM 도 그대로.
    const staged = [];
    for (const slot of ["l", "c", "r"]) {
      const el = document.getElementById(`char_${slot}`);
      if (el) staged.push({ slot, el, who: el.dataset.who });
    }
    assert.ok(staged.length > 0, "no character was staged after the jump");
    countSwaps();
    await win.hydrateTo(busiest.ep, busiest.bi);
    stopCounting();
    assert.equal(swaps, 0, "re-jumping to the same beat swapped the background again");
    for (const { slot, el, who } of staged) {
      const now = document.getElementById(`char_${slot}`);
      assert.equal(now, el, `char_${slot} was recreated on re-jump (character flicker)`);
      assert.equal(now.dataset.who, who, `char_${slot} changed occupant on re-jump`);
    }

    // ③ 프롤로그 끝과 EP.01 첫 비트는 같은 배경(river)이다 — 화가 바뀐다고 다시 갈면 안 된다.
    const prologue = await win.ensureEpisodeLoaded(0);
    await win.hydrateTo(0, prologue.beats.length - 1);
    assert.equal(win.S.curBg, "river", "prologue did not end on the river background");
    countSwaps();
    await win.hydrateTo(...originalPoint(1, 0));
    stopCounting();
    assert.equal(swaps, 0, "episode boundary with an identical background still crossfaded");

    // ④ 두 요청이 겹치면 나중 것이 이긴다. 로드 전에는 보이는 배경을 건드리지 않는다.
    const beforeKey = win.shownBg().dataset.bgKey;
    win.setBg("room", null);
    win.setBg("campus", null);
    assert.equal(win.shownBg().dataset.bgKey, beforeKey, "the visible background was overwritten before its replacement loaded");
    await waitFor(() => win.shownBg().dataset.bgKey !== beforeKey, "background commit");
    const showing = ["bgA", "bgB"].filter((id) => document.getElementById(id).classList.contains("show"));
    assert.deepEqual(showing.length, 1, `${showing.length} background slots are visible (must be 1)`);
    assert.equal(win.shownBg().dataset.bgKey, "campus", "a stale background request overwrote the newer one");

    const campus = win.shownBg();
    campus.dispatchEvent(new win.Event("error"));
    assert.equal(campus.getAttribute("src"), "/images/novel/mobile/campus.webp");
    campus.dispatchEvent(new win.Event("error"));
    assert.equal(campus.getAttribute("src"), win.SVGBG);
    assert.equal(campus.onerror, null, "backup image must not retry indefinitely");
    assert.deepEqual(errors, [], "background stability checks emitted runtime errors");
  } finally {
    dom.window.close();
  }
}

/* 연이의 모습(사람↔꽃돼지) 연속성 회귀 가드(2026-08-29).
   변신 마커는 몇 개 안 되어 form 은 화 경계를 넘어 유지되는 상태다. 그 복원 규칙이 진입
   경로마다 갈리면 "쭉 읽으면 사람인데 목차로 다시 들어가면 꽃돼지"가 된다 — 실제로 났던 버그다.
   두 경로(enterEpisode / hydrateTo)가 같은 답을 내는지를 지점별로 대조한다. */
async function verifyFormContinuity() {
  // ① 컷 0에 저장된 책갈피로 이어읽기 — 변신 마커를 지나지 않는 진입이라 여기가 무너졌었다.
  {
    const { dom, errors } = createPlayerDom({ bookmark: { ep: 5, bi: 0, episodeId: "ep-05", beatId: "ep-05:1" } });
    try {
      const win = dom.window;
      const { document } = win;
      await waitFor(() => win.__NOVEL_READY === true, "novel manifest");
      document.getElementById("enterBtn").click();
      await waitFor(() => document.querySelector("#menu button"), "main menu");
      const resume = document.querySelector("#menu button");
      assert.match(resume.textContent, /이어 읽기/, "the bookmark did not produce a resume entry");
      resume.click();
      await waitFor(() => document.getElementById("dlgBody")?.textContent.trim().length > 0, "resumed dialogue");
      assert.equal(win.S.ep, episodeIndex(5), "resume did not land on the bookmarked episode");
      assert.equal(win.S.bi, 0, "this case must resume at cut 0 — the entry that never replays the marker");
      assert.equal(win.S.form, "pig", "resuming inside the pig arc left Yeon in her human form");
      win.setSlot("l", "yeon", "neutral");
      assert.match(document.getElementById("char_l").className, /\bpigV2\b/, "the staged Yeon sprite is not the v2 individual art");
      assert.deepEqual(errors, [], "resume-at-cut-0 emitted runtime errors");
    } finally {
      dom.window.close();
    }
  }

  // ② ⏮ 로 앞 화로 돌아가기 — 그 화는 로드돼 있지 않다(현재+다음 2개만 유지).
  //    정본에서 화 첫 컷의 모습이 앞 화와 갈리는 마지막 경계를 고른다(마커를 지나 돌아오는 경로).
  {
    const boundaries = canonical.map((_, i) => i).filter((i) => i > 0 && expectedForm(i - 1, 0) !== expectedForm(i, 0));
    assert.ok(boundaries.length > 0, "no canonical episode boundary changes Yeon's form — the backward-skip case has nothing to test");
    const i = boundaries[boundaries.length - 1];
    const { dom, errors } = createPlayerDom();
    try {
      const win = dom.window;
      await waitFor(() => win.__NOVEL_READY === true, "novel manifest");
      await win.hydrateTo(i, 0);
      assert.equal(win.S.form, expectedForm(i, 0), `episode ${i} must start ${expectedForm(i, 0)}`);
      assert.equal(Array.isArray(win.EPISODES[i - 1].beats), false, `episode ${i - 1} must be unloaded for this case to mean anything`);
      const target = canonical[i - 1].beats[0].id;
      win.chapSkip(-1);
      await waitFor(() => win.S.ep === i - 1 && win.curBeat?.id === target, "backward chapter skip");
      assert.equal(win.S.form, expectedForm(i - 1, 0), "backward chapter skip across a form boundary rendered the wrong form");
      assert.deepEqual(errors, [], "backward chapter skip emitted runtime errors");
    } finally {
      dom.window.close();
    }
  }

  // ③ 두 진입 경로가 같은 지점에서 같은 모습을 내야 한다. 지점은 정본 마커마다 그 직전 컷·마커 컷·다음 화 첫 컷.
  {
    const keys = new Set();
    const points = [];
    const add = (ep, bi) => { if (ep < 0 || ep >= canonical.length || bi < 0 || bi >= canonical[ep].beats.length) return; const k = ep + ":" + bi; if (!keys.has(k)) { keys.add(k); points.push([ep, bi]); } };
    add(0, 0);
    for (const mark of canonicalFormMarks) {
      if (mark.bi > 0) add(mark.ep, mark.bi - 1); else if (mark.ep > 0) add(mark.ep - 1, canonical[mark.ep - 1].beats.length - 1);
      add(mark.ep, mark.bi);
      add(mark.ep + 1, 0);
    }
    assert.ok(canonicalFormMarks.length > 0, "the canonical source has no form markers");
    const { dom, errors } = createPlayerDom();
    try {
      const win = dom.window;
      await waitFor(() => win.__NOVEL_READY === true, "novel manifest");
      for (const [ep, bi] of points) {
        const form = expectedForm(ep, bi);
        await win.hydrateTo(ep, bi);
        assert.equal(win.S.form, form, `hydrateTo(${ep},${bi}) must render ${form}`);
        await win.ensureEpisodeLoaded(ep);
        win.S.bi = bi;
        win.enterEpisode(ep, false);
        await waitFor(() => win.curBeat?.id === win.EPISODES[ep].beats[bi].id, `enterEpisode(${ep}) at cut ${bi}`);
        assert.equal(win.S.form, form, `enterEpisode(${ep}) at cut ${bi} must render ${form}`);
      }
      assert.deepEqual(errors, [], "entry-path parity emitted runtime errors");
    } finally {
      dom.window.close();
    }
  }

  // ④ 설정의 "처음부터" — 프롤로그는 로드돼 있지 않고, 모습도 사람으로 되돌아야 한다.
  {
    const pigStarts = canonical.map((_, i) => i).filter((i) => i > 1 && expectedForm(i, 0) === "pig");
    assert.ok(pigStarts.length > 0, "no canonical episode starts in the pig form — the restart case has nothing to test");
    const middle = pigStarts[Math.floor(pigStarts.length / 2)];
    const { dom, errors } = createPlayerDom();
    try {
      const win = dom.window;
      const { document } = win;
      await waitFor(() => win.__NOVEL_READY === true, "novel manifest");
      await win.hydrateTo(middle, 0);
      assert.equal(win.S.form, "pig", `episode ${middle} is inside the pig arc`);
      document.getElementById("setRestart").click();
      await waitFor(() => win.curBeat?.id?.startsWith("prologue:"), "restart from the beginning");
      assert.equal(win.S.form, "human", "restarting from the prologue left Yeon as a pig");
      assert.deepEqual(errors, [], "restart emitted runtime errors");
    } finally {
      dom.window.close();
    }
  }
}
/* 챕터 카드 타이머 회귀 가드(2026-08-29).
   카드 타이머는 두 겹이다 — 1600ms 뒤 카드를 닫고 컷 0을 실행하고, 그 700ms 뒤 hidden 을 건다.
   진입할 때 앞 화의 타이머를 끊지 않으면 ⏭ 연타에서 컷 0(배경·BGM·스테이징)이 두 번 돈다. */
async function verifyChapterCardTimers() {
  const { dom, errors } = createPlayerDom();
  try {
    const win = dom.window;
    const { document } = win;
    await waitFor(() => win.__NOVEL_READY === true, "novel manifest");
    await win.ensureEpisodeLoaded(1);
    await win.ensureEpisodeLoaded(2);
    const realRunBeat = win.runBeat;
    let runs = 0;
    win.runBeat = function (...args) {
      runs += 1;
      return realRunBeat.apply(this, args);
    };
    win.S.bi = 0;
    win.enterEpisode(1, true);
    assert.equal(document.getElementById("chCard").classList.contains("on"), true, "the chapter card did not open");
    win.S.bi = 0;
    win.enterEpisode(2, true); // 카드가 떠 있는 동안 ⏭ — 앞 화의 타이머는 여기서 끊겨야 한다
    await waitFor(() => win.curBeat?.id === canonical[2].beats[0].id, "the newer chapter card ran its first cut");
    await wait(150); // 앞 화의 타이머가 살아 있었다면 이 사이에 컷 0이 한 번 더 돈다
    win.runBeat = realRunBeat;
    assert.equal(runs, 1, `an abandoned chapter card ran cut 0 again (runBeat fired ${runs} times, must be 1)`);
    assert.equal(win.S.ep, 2, "the player did not settle on the newer episode");
    assert.deepEqual(errors, [], "chapter card timers emitted runtime errors");
  } finally {
    dom.window.close();
  }
}
/* 앱 번들 에셋 출처 회귀 가드(2026-08-30).
   앱은 https://localhost 출처라 hostname 만 보면 "로컬"로 판정되고, 그러면 배경·BGM 이 전부
   /codedestinyassets/ 로 향한다. 그 미러는 .gitignore 대상이라 dist 에도 앱 번들에도 없어
   실제로 앱에서 배경과 배경음이 통째로 404 였다. 웹 로컬 개발은 그 미러를 계속 써야 하므로
   두 방향을 함께 못 박는다. */
async function verifyAppRuntimeAssetOrigin() {
  const MIRROR = "/codedestinyassets/";
  const pick = (win) => ({
    bg: win.BG.room,
    bgm: win.TRK.daily,
    war: win.TRK.main,
  });

  // ① 앱 런타임 — 배경·BGM 이 전부 R2 절대 URL 이어야 한다.
  {
    const { dom } = createPlayerDom({ appRuntime: true });
    try {
      const win = dom.window;
      await waitFor(() => win.__NOVEL_READY === true, "novel manifest (app runtime)");
      assert.equal(win.PROD, true, "app runtime was not treated as a remote-asset environment");
      for (const [label, url] of Object.entries(pick(win))) {
        assert.equal(url.startsWith("https://"), true, `app runtime resolved ${label} to a bundle path: ${url}`);
        assert.equal(url.includes(MIRROR), false, `app runtime still points ${label} at the local mirror: ${url}`);
      }
    } finally {
      dom.window.close();
    }
  }

  // ② 웹 로컬 개발 — 미러를 그대로 써야 한다(핫링크 403 회피). 앱 수정이 여기까지 번지면 안 된다.
  {
    const { dom } = createPlayerDom();
    try {
      const win = dom.window;
      await waitFor(() => win.__NOVEL_READY === true, "novel manifest (web dev)");
      assert.equal(win.PROD, false, "a non-app, non-production host was treated as remote");
      for (const [label, url] of Object.entries(pick(win))) {
        assert.equal(url.startsWith(MIRROR), true, `local dev lost the asset mirror for ${label}: ${url}`);
      }
    } finally {
      dom.window.close();
    }
  }
}
/* 타이밍 경합 회귀 가드(2026-09-02). 위 검사들은 setTimeout 을 20ms 로 클램프하므로 120ms(스킵)·
   400ms(스프라이트 프로브) 가 얽히는 이 두 가지를 구조적으로 못 본다 — 여기서만 클램프를 끈다.
   둘 다 실제로 났던 회귀다: 스킵을 타이핑 도중에 켜면 진행 체인이 둘로 갈라져 배속됐고,
   표정을 연속으로 갈면 앞 프로브의 폴백이 이미 지나간 스프라이트로 화면을 되돌렸다(PR #1248). */
async function verifyTimingRaces() {
  // ① 스킵 진행은 한 줄기여야 한다. advance 를 계수 스텁으로 막아 예약된 걸음만 센다.
  {
    const { dom, errors } = createPlayerDom({ clampTimers: false });
    try {
      const win = dom.window;
      await waitFor(() => win.__NOVEL_READY === true, "novel manifest (skip race)");
      win.S.screen = "player";
      win.S.started = true;
      await win.ensureEpisodeLoaded(0);
      win.showDialogue({ s: "n", t: "타이핑이 아직 끝나지 않은 긴 문장 위에서 스킵을 켠다." });
      assert.equal(win.S.typing, true, "the skip race case needs a beat that is still typing");
      let advances = 0;
      win.advance = () => { advances += 1; };
      win.S.skip = true;
      win.doSkipStep();
      await wait(400);
      assert.equal(advances, 1, `toggling skip mid-typing scheduled ${advances} progress chains (must be 1)`);
      assert.deepEqual(errors, [], "the skip race case emitted runtime errors");
    } finally {
      dom.window.close();
    }
  }

  // ② 늦게 도착한 스프라이트 프로브가 더 새 표정을 덮어쓰면 안 된다.
  {
    const { dom, errors } = createPlayerDom({ clampTimers: false });
    try {
      const win = dom.window;
      const { document } = win;
      await waitFor(() => win.__NOVEL_READY === true, "novel manifest (sprite race)");
      const el = document.createElement("img");
      el.className = "char c";
      el.classList.add("show");
      el.src = "https://novel.test/sprite-old.png";
      el.dataset.spriteUrl = el.src;
      document.getElementById("charLayer").appendChild(el);
      const first = "https://novel.test/sprite-first.png";
      const second = "https://novel.test/sprite-second.png";
      win.setCharImg(el, first);
      await wait(100);
      win.setCharImg(el, second);
      await wait(360); // 첫 프로브의 400ms 폴백이 막 지난 자리 — 둘째 폴백은 아직 안 왔다.
      assert.notEqual(el.src, first, "a stale sprite probe reverted the character to the previous expression");
      await wait(200);
      assert.equal(el.src, second, "the newest expression never reached the character element");
      assert.deepEqual(errors, [], "the sprite race case emitted runtime errors");
    } finally {
      dom.window.close();
    }
  }
}
async function verifyMobileRendering() {
  const { dom, errors } = createPlayerDom({ clampTimers: false });
  try {
    const win = dom.window;
    await waitFor(() => win.__NOVEL_READY === true, "mobile rendering manifest");
    await win.ensureEpisodeLoaded(0);
    win.S.screen = "player";
    win.S.reduce = true;
    for (const fx of ["hands", "metal", "water", "suck", "thread", "flash", "shake"]) {
      win.runFx(fx);
      assert.equal(win.fxLayer.dataset.still, fx, `reduced motion must mark ${fx} as a still cue`);
      assert.equal(win.document.getElementById("player").classList.contains("shakeScreen"), false, "reduced motion must not shake the screen");
      assert.equal(win.fxLayer.childElementCount, 0, "reduced motion must not construct animated effects");
      assert.equal(win._fxTimers.length, 0, "reduced motion must not queue effect timers");
    }
    win.S.reduce = false;
    // flash·shake 는 빌드가 허용하는 fx 인데 셸이 그리지 않던 것이다(2026-10-02).
    win.runFx("flash");
    assert.ok(win.fxLayer.childElementCount > 0, "flash did not draw an overlay");
    win.runFx("shake");
    assert.ok(win.document.getElementById("player").classList.contains("shakeScreen"), "shake did not shake the screen");
    win.clearSceneEffects();
    win.runFx("metal");
    assert.ok(win.fxLayer.childElementCount > 0);
    win.clearSceneEffects();
    await wait(600);
    assert.equal(win.fxLayer.childElementCount, 0, "an old effect reappeared after cancellation");
    assert.equal(win._fxTimers.length, 0);
    assert.equal(win.document.getElementById("player").classList.contains("shakeScreen"), false);
    win.showDialogue({ s: "n", t: "검은 호랑이가 발끝을 감추었다. 이름은 쉽게 주는 것이 아니었다." });
    const node = win.dlgBody.firstChild;
    await wait(100);
    assert.equal(win.dlgBody.firstChild, node, "typing replaced the text node");
    assert.equal(win.dlgBody.childNodes.length, 1, "typing must not allocate a caret DOM each tick");
    win.finishType();
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
}
async function verifyExpandedBookmarks() {
  /* 옛 범위는 content/novel/legacy-ranges.v1.json 에 얼어 있다. 다시 쓴 화(rev≥2)로 옮겨 가는 옛 책갈피는
     엉뚱한 대사 대신 그 화 처음에서 열린다. rev 가 같은 유지 구간 책갈피는 정확히 이어진다. */
  const legacy = [{ ep: 41, bi: 160 }, { ep: 41, bi: 160, episodeId: "ep-41", beatId: "ep-41:161" }];
  for (const bookmark of legacy) {
    const { dom, errors } = createPlayerDom({ bookmark });
    try {
      const win = dom.window;
      await waitFor(() => win.__NOVEL_READY, "expanded bookmark manifest");
      const ep = win.resolveSavedEpisode(win.S.save);
      await win.ensureEpisodeLoaded(ep);
      const bi = win.resolveSavedBeat(ep, win.S.save);
      assert.equal(win.EPISODES[ep].id, "ep-41a", "legacy bookmark did not migrate to the continuation");
      if ((win.EPISODES[ep].rev || 1) === 1) assert.equal(win.EPISODES[ep].beats[bi].id, "ep-41:161", "legacy bookmark changed the story sentence");
      else assert.equal(bi, 0, "a legacy bookmark into a rewritten episode must open at its first cut");
      await win.hydrateTo(ep, bi);
      assert.equal(win.curBeat.id, win.EPISODES[ep].beats[bi].id);
      assert.deepEqual(errors, []);
    } finally { dom.window.close(); }
  }
  const cases = [
    [{ ep: 3, bi: 50, episodeId: "ep-03", beatId: "ep-03:51", rev: 1 }, "ep-03", "ep-03:51", "a same-rev bookmark in the kept zone did not resume exactly"],
    [{ ep: 3, bi: 50, episodeId: "ep-03", beatId: "ep-03:51", rev: 2 }, "ep-03", 0, "a bookmark from another revision must open the episode at its first cut"],
    [{ ep: 41, bi: 160, episodeId: "ep-41", beatId: "ep-41:161", rev: 1 }, "ep-41", null, "a bookmark that carries rev must not be moved by the frozen legacy ranges"],
  ];
  for (const [bookmark, episodeId, expected, why] of cases) {
    const { dom, errors } = createPlayerDom({ bookmark });
    try {
      const win = dom.window;
      await waitFor(() => win.__NOVEL_READY, "rev bookmark manifest");
      const ep = win.resolveSavedEpisode(win.S.save);
      assert.equal(win.EPISODES[ep].id, episodeId, why);
      await win.ensureEpisodeLoaded(ep);
      const bi = win.resolveSavedBeat(ep, win.S.save);
      if (typeof expected === "string") assert.equal(win.EPISODES[ep].beats[bi].id, expected, why);
      else if (expected === 0) assert.equal(bi, 0, why);
      assert.deepEqual(errors, []);
    } finally { dom.window.close(); }
  }
  // 저장할 때 화의 rev 를 함께 적는다 — 다음 개편 때 이 책갈피를 판정할 근거다.
  {
    const { dom, errors } = createPlayerDom();
    try {
      const win = dom.window;
      await waitFor(() => win.__NOVEL_READY, "save manifest");
      await win.hydrateTo(...originalPoint(3, 50));
      win.saveBookmark(win.S.ep, win.S.bi);
      assert.equal(win.S.save.rev, win.EPISODES[win.S.ep].rev || 1, "saveBookmark did not record the episode revision");
      assert.equal(win.S.save.beatId, "ep-03:51");
      assert.deepEqual(errors, []);
    } finally { dom.window.close(); }
  }
}
/* 무음 none(2026-10-02): 충격 직후·고백 직전의 정적. 음악 토글·탭 복귀가 이전 곡을 되살리면 정적이 깨진다. */
async function verifySilentTrack() {
  const { dom, errors } = createPlayerDom();
  try {
    const win = dom.window;
    await waitFor(() => win.__NOVEL_READY === true, "silent track manifest");
    let plays = 0;
    win.HTMLMediaElement.prototype.play = () => { plays += 1; return Promise.resolve(); };
    win.S.screen = "player";
    win.S.bgmOn = true;
    win.playTrack("daily");
    await wait(700);
    assert.ok(plays > 0, "a normal track did not start");
    win.playTrack("none");
    assert.equal(win.S.bgmKey, "none", "the silent key was not recorded");
    await wait(700);
    plays = 0;
    win.setBgm(false);
    win.setBgm(true);
    win.document.dispatchEvent(new win.Event("visibilitychange"));
    await wait(100);
    assert.equal(plays, 0, "music toggle or tab return revived the track after none");
    // 리플레이(hydrateTo)도 지나온 마지막 곡이 none 이면 정적으로 끝나야 한다.
    win._hydrating = true;
    win.playTrack("daily");
    win.playTrack("none");
    assert.equal(win._hBgm, "none", "hydration did not keep none as the final track");
    win._hydrating = false;
    win.playTrack("daily");
    // 페이드 뒤 재생 시점은 부하에 따라 늦는다 — 고정 대기 대신 최대 5초까지 기다린다.
    for (let t = 0; t < 200 && plays === 0; t += 1) await wait(25);
    assert.ok(plays > 0, "a real track after none did not start again");
    assert.deepEqual(errors, [], "silent track emitted runtime errors");
  } finally { dom.window.close(); }
}
/* 효과음은 음악이 켜져 있고, 스킵·리플레이·숨은 탭이 아니고, 소리 컨텍스트가 깨어 있을 때만 난다. */
async function verifySoundEffects() {
  const { dom, errors } = createPlayerDom();
  try {
    const win = dom.window;
    await waitFor(() => win.__NOVEL_READY === true, "sound effect manifest");
    let starts = 0;
    const node = () => ({ connect() {}, start() { starts += 1; }, stop() {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } });
    class StubContext {
      constructor() { this.state = "suspended"; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; }
      resume() { this.state = "running"; return Promise.resolve(); }
      suspend() { this.state = "suspended"; return Promise.resolve(); }
      createGain() { return node(); }
      createOscillator() { return node(); }
      createBufferSource() { return node(); }
      createBiquadFilter() { return node(); }
      createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
    }
    win.AudioContext = StubContext;
    Object.defineProperty(win.document, "hidden", { configurable: true, get: () => false });
    win.S.screen = "player";
    win.S.skip = false;
    win.S.bgmOn = true;
    win.playSfx("thud");
    assert.equal(starts, 0, "a sound played before a user gesture woke the context");
    win.sfxWake();
    await wait(0);
    win.playSfx("thud");
    assert.equal(starts, 1, "a woken context did not play the sound");
    win.playSfx("whoosh");
    assert.equal(starts, 2, "the noise sound did not play");
    starts = 0;
    win.playSfx("heartbeat");
    assert.equal(starts, 2, "a repeated sound did not play every hit");
    starts = 0;
    win.playSfx("none");
    win.S.skip = true;
    win.playSfx("thud");
    win.S.skip = false;
    win._hydrating = true;
    win.playSfx("thud");
    win._hydrating = false;
    Object.defineProperty(win.document, "hidden", { configurable: true, get: () => true });
    win.playSfx("thud");
    Object.defineProperty(win.document, "hidden", { configurable: true, get: () => false });
    win.setBgm(false);
    assert.equal(win._sfxCtx.state, "suspended", "muting music did not silence the sound context");
    win.playSfx("thud");
    assert.equal(starts, 0, "a sound played while muted, skipping, replaying, hidden or set to none");
    // 이어보기·불러오기 리플레이는 지나온 효과음을 몰아서 내지 않는다.
    win.setBgm(true);
    await wait(0);
    const ep = canonical.findIndex(episode => episode.beats.some(beat => win.FX_SFX[beat.fx]));
    const bi = canonical[ep].beats.findIndex(beat => win.FX_SFX[beat.fx]);
    await win.hydrateTo(ep, bi + 1);
    assert.equal(starts, 0, "bookmark replay played the sounds of the beats it passed");
    await win.hydrateTo(ep, bi);
    assert.equal(starts, 0, "bookmark replay played the landing beat's sound");
    win.S.bi = bi;
    win.runBeat();
    assert.equal(starts > 0, true, "a beat with a default-sound fx stayed silent during normal play");
    assert.deepEqual(errors, [], "sound effects emitted runtime errors");
  } finally { dom.window.close(); }
}
async function verifyMobileAssetsAndCache() {
  const { dom, errors } = createPlayerDom({ mobile: true, staleCache: true });
  try {
    const win = dom.window;
    await waitFor(() => win.__NOVEL_READY, "mobile assets manifest");
    assert.equal(win.spriteFor("neo", "neutral", "pig").url, "/images/novel/yeongnyangi/neutral.webp");
    assert.match(win.spriteFor("yeon", "base", "pig").url, /\/mobile\/yeon-/);
    assert.equal(win.spriteFor("tiger", "angry", "pig").url, "/images/novel/hanbi/angry.webp");
    assert.equal(win.bgUrl("rainStop"), "/images/novel/mobile/rainStop.webp");
    win.setBg("campus", null, true);
    const campus = win.shownBg();
    campus.dispatchEvent(new win.Event("error"));
    assert.equal(campus.getAttribute("src"), win.SVGBG, "do not retry the same mobile image");
    for (let ep = 0; ep < 12; ep++) { await win.hydrateTo(ep, 0); }
    assert.ok(win.EPISODES.filter(e => Array.isArray(e.beats)).length <= 4, "episode cache grew past four chapters");
    assert.equal(Object.keys(win.NOVEL_EPISODE_LOADS).length, 0, "settled promises retained chapter data");
    await win.hydrateTo(0, 0);
    assert.equal(win.curBeat.id, "prologue:1", "an evicted chapter could not be reopened");
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
}
async function verifyNeoReturnAndCover() {
  const { dom, errors } = createPlayerDom({ mobile: true });
  const win = dom.window;
  try {
    await waitFor(() => win.__NOVEL_READY, "novel manifest");
    win.document.getElementById("enterBtn").click();
    await waitFor(() => win.document.querySelector("#menu button"), "cover controls");
    assert.deepEqual(Array.from(win.document.querySelectorAll("#serviceMenu a"), a => a.getAttribute("href")), ["/fortune-tea-house", "/master-love-codex", "/neo-operation-room"]);
    assert.equal(win.document.getElementById("mainPig"), null, "extra character shortcut returned");
    const ep = win.EPISODES.findIndex(e => e.id === "ep-27");
    await win.ensureEpisodeLoaded(ep);
    const beats = win.EPISODES[ep].beats;
    const mark = beats.findIndex(b => b.neoForm === "human");
    assert.ok(mark > 0, "Neo needs a staged return event");
    await win.selectNovelScene(ep, mark - 1);
    await waitFor(() => win.S.screen === "player", "chapter picker opened player");
    assert.equal(win.S.neoForm, "lion");
    await win.hydrateTo(ep, mark);
    assert.equal(win.S.neoForm, "human");
    assert.ok(win.document.querySelector('[data-who="neo"].neoh'), "return event did not replace the lion portrait");
    for (const expr of [undefined, "neutral", "soft", "sad", "talk", "serious", "hsmile"]) {
      const sp = win.spriteFor("neo", expr, "human", "human");
      assert.equal(sp.cls, "neoh", `human Neo reverted on ${expr}`);
      assert.match(sp.url, /neo-transparent-s4-f0[1-8]\.webp$/);
    }
    const savedBeat = beats.findIndex(b => b.id === "ep-27:37");
    const save = { episodeId: "ep-27", beatId: "ep-27:37", ep, bi: 36, rev: win.EPISODES[ep].rev || 1, bookmarkVersion: 2 };
    assert.equal(win.resolveSavedBeat(ep, save), savedBeat, "inserted event shifted a stable bookmark");
    for (const id of ["ep-28", "ep-41", "ep-42", "ep-48", "ep-52"]) {
      await win.hydrateTo(win.EPISODES.findIndex(e => e.id === id), 0);
      assert.equal(win.S.neoForm, "human", `direct chapter entry reverted Neo in ${id}`);
    }
    await win.hydrateTo(ep, mark - 1);
    assert.equal(win.S.neoForm, "lion", "rewind did not restore the cat form");
    assert.match(win.spriteFor("neo", "neutral", "human", win.S.neoForm).url, /yeongnyangi\/neutral\.webp$/);
    win.S.bi = mark;win.runBeat();
    assert.equal(win.S.neoForm, "human", "sequential playback did not apply the marker");
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
}
async function verifyAtelierCast() {
  const { dom, errors } = createPlayerDom({ hash: "#play" });
  try {
    const win = dom.window;
    await waitFor(() => win.__NOVEL_READY && win.S.started && win.document.getElementById("dlgBody")?.textContent.trim().length > 0, "atelier player ready");
    for (const key of ["yeoni", "yeoni_pig", "neo", "neo_cat", "luna", "luna_sis", "moka", "yun", "seohanbi", "museong", "raven", "cheongtokki"]) win.atelierReady[key] = true;
    assert.match(win.spriteFor("yeon", "neutral", "human", "lion").url, /atelier\/yeoni\.webp$/);
    assert.match(win.spriteFor("yeon", "neutral", "pig", "lion").url, /atelier\/talking-pig\.webp$/);
    assert.match(win.spriteFor("neo", "neutral", "pig", "lion").url, /atelier\/neo_cat\.webp$/);
    assert.match(win.spriteFor("neo", "neutral", "human", "human").url, /atelier\/neo\.webp$/);
    for (const [who, key] of [["ln","luna"],["lns","luna_sis"],["moka","moka"],["yun","yun"],["pje","seohanbi"],["mu","museong"],["rab","cheongtokki"]]) {
      const sprite = win.spriteFor(who, who === "mu" ? "calm" : "neutral", "pig", "lion");
      assert.ok(sprite.url.endsWith('/atelier/' + key + '.webp'), who + ' keeps its own identity');
      assert.equal(sprite.size, "400% 100%");
    }
    // Even after the music artist Raven has loaded, the judge must keep the authored bird portraits.
    for (const expr of [undefined, "base", "talk", "alt"]) {
      const judge = win.spriteFor("crow", expr, "pig", "lion");
      assert.equal(judge.url, "/images/novel/remaster/crow/" + (expr === "alt" ? "alt" : "base") + ".webp");
      assert.equal(judge.cls, "crow");
    }
    assert.ok(!win.spriteFor("mu", undefined, "pig", "lion").cls.includes("atelier"), "unrevealed Museong stays a shadow");
    assert.ok(!win.spriteFor("lns", "h1", "pig", "lion").cls.includes("atelier"), "healed form stays canonical");
    assert.ok(!win.spriteFor("yeon", "cry", "pig", "lion").cls.includes("atelier"), "authored emotion stays canonical");
    win.S.reduce = false; win.S.skip = false;
    win.setSlot("l", "ln", "neutral");
    const portrait = win.document.getElementById("char_l");
    let frames;
    portrait.animate = value => { frames = value; return {}; };
    win.playAtelierSpeech("ln");
    assert.deepEqual(Array.from(frames, frame => frame.backgroundPosition), ["0% 0%", (100/3) + "% 0%", "0% 0%"], "Luna never uses broken mouth cells");
    frames = null; win.S.reduce = true; win.playAtelierSpeech("ln");
    assert.equal(frames, null, "reduced motion does not animate");
    win.atelierReady.yeoni_pig = false;
    assert.ok(!win.spriteFor("yeon", "talk", "pig", "lion").cls.includes("atelier"), "unavailable atlas keeps original portrait");
    assert.deepEqual(errors, []);
  } finally { dom.window.close(); }
}
async function verifyFestivalLighting() {
  const { dom, errors } = createPlayerDom({ mobile: true });
  const win = dom.window;
  try {
    await waitFor(() => win.__NOVEL_READY === true, "novel manifest");
    win.S.bgmOn = false;
    const light = () => win.document.getElementById("bgLayer").dataset.light;
    const pulses = () => Array.from(win.document.querySelectorAll(".storyPulse"));
    const points = new Map();
    canonical.forEach((episode, ep) => episode.beats.forEach((beat, bi) => points.set(beat.id, [ep, bi])));
    for (const id of [...Object.keys(win.STORY_LIGHT), ...Object.keys(win.STORY_PULSES), ...Object.keys(win.STORY_PROPS)]) {
      assert.ok(points.has(id), `Missing stage cue ${id}`);
    }
    await win.hydrateTo(...points.get("ep-07:114"));
    assert.equal(light(), "ash");
    win.S.bi++;
    win.runBeat();
    assert.equal(light(), "ember");
    assert.equal(pulses().length, 1);
    await win.hydrateTo(...points.get("ep-07:118"));
    assert.equal(light(), "ember");
    assert.equal(pulses().length, 0, "returning to a scene replayed an earlier effect");
    await win.hydrateTo(...points.get("ep-12:91"));
    assert.equal(light(), "sun");
    await win.hydrateTo(...points.get("ep-31:106"));
    assert.equal(light(), undefined);
    assert.deepEqual(pulses().map(p => p.style.animationDelay), ["0ms", "240ms", "480ms", "960ms"]);
    await win.hydrateTo(...points.get("ep-32a:13"));
    assert.equal(pulses().length, 4);
    win.S.reduce = true;
    win.applyReduceMotion();
    await win.hydrateTo(...points.get("ep-32a:25"));
    assert.equal(light(), undefined);
    assert.equal(pulses().length, 1, "reduced motion requires a single still cue");
    const prop = () => win.document.querySelector(".storyProp");
    win.S.reduce = false;
    win.applyReduceMotion();
    await win.hydrateTo(...points.get("ep-09:9"));
    win.finishType();
    assert.equal(prop().textContent.trim(), "47");
    win.S.bi++;
    win.runBeat();
    assert.equal(prop(), null, "the punchline appeared before the judge finished speaking");
    win.finishType();
    assert.equal(prop().textContent.trim(), "48");
    win.S.reduce = true;
    win.applyReduceMotion();
    for (const [id, cue] of Object.entries(win.STORY_PROPS)) {
      await win.hydrateTo(...points.get(id));
      assert.equal(prop()?.dataset.cue, cue, id);
      assert.equal(prop().getAttribute("aria-hidden"), "true");
      assert.equal(win.document.querySelectorAll(".storyProp").length, 1);
    }
    await win.hydrateTo(...points.get("ep-28:48"));
    assert.equal(prop(), null);
    win.S.skip = true;
    await win.hydrateTo(...points.get("ep-09:10"));
    assert.equal(prop(), null, "skip must clear the previous prop");
    win.runBeat();
    assert.equal(pulses().length, 0);
    assert.deepEqual(errors, [], "festival lighting emitted runtime errors");
  } finally { dom.window.close(); }
}

await verifyFestivalLighting();
await verifyAtelierCast();
await verifyNeoReturnAndCover();
await verifyLinearEnding();
await verifyMobileAssetsAndCache();
await verifyExpandedBookmarks();
await verifySilentTrack();
await verifySoundEffects();
await verifyMobileRendering();
await verifyDirectStart();
await verifyMainEntry();
await verifyLoadFailureIsVisible();
await verifyMainRemainsAvailableOnLoadFailure();
await verifyVisualCueBindings();
await verifyBackgroundStability();
await verifyFormContinuity();
await verifyChapterCardTimers();
await verifyAppRuntimeAssetOrigin();
await verifyTimingRaces();
console.log("[novel-player-start] OK: direct start, main entry, visible load failure, event visuals, background stability, Yeon form continuity, chapter card timers, app-runtime asset origin, and timing races verified");
