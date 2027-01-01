"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Button from "@/app/components/ds/Button/Button";
import ProfilePicker from "@/app/yeongnyangi/_components/ProfilePicker";
import { useProfiles, profileKey } from "@/app/yeongnyangi/_lib/use-profiles";
import { authFetch } from "@/app/_lib/auth-client";
import { DESTINY_STORY_WORKS } from "@/lib/destiny-story/catalog.mjs";
import { READING_COPY_KO } from "../reading-copy.mjs";
import { fillCopy } from "../shelf-copy";
import { PLAY_COPY_KO, PLAY_PACK_KEY, PLAY_TEXT_MAX } from "./play-copy.mjs";
import styles from "./play.module.css";

// 응답 모양의 정본은 worker/destiny-story/play.js 의 storySessionView 다.
type Stat = { key: string; base: number; now: number; growth: boolean };
type Scene = { turn: number; userText: string | null; narration: string };
type Part = "strength" | "balance" | "steadiness";
type Ending = {
  ending: { key: string; title: string };
  score: { total: number; parts: Record<Part, number>; max: Record<Part, number>; grade: string };
};
type Session = {
  sessionId: string;
  title: string;
  goal: string;
  revision: number;
  status: "active" | "ended";
  position: { actIndex: number; actTitle: string; scene: string; turn: number; totalTurns: number; turnsLeft: number };
  stats: Stat[];
  scenes: Scene[];
  choices: { label: string }[];
  ending: Ending | null;
};
// 한 번의 전송 의도. 실패 뒤 다시 보낼 때 requestId 를 그대로 써야 서버가 같은 턴으로 알아본다.
type Intent = { requestId: string; revision: number; label: string; choiceIndex?: number; text?: string };
type NoticeKey = "start" | "retry" | "busy" | "stale" | "empty" | "limit" | "birth" | "profile" | "notFound" | "load";

const copy: Record<string, string> = PLAY_COPY_KO;
const readingCopy: Record<string, string> = READING_COPY_KO;
const PARTS: Part[] = ["strength", "balance", "steadiness"];
const PATH = "/destiny-story/play/";
const API = "/api/destiny-story/sessions";
const work = DESTINY_STORY_WORKS.find((item) => item.key === PLAY_PACK_KEY);
const statName = (key: string) => readingCopy[`stat.${key}`] || key;
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
const isSession = (value: unknown): value is Session => {
  const session = value as Session | null;
  return Boolean(session && typeof session.sessionId === "string" && session.position && Array.isArray(session.scenes) && Array.isArray(session.stats) && Array.isArray(session.choices));
};
const prefersReducedMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const loginHref = () => {
  const next = encodeURIComponent(`${window.location.pathname}${window.location.search}`);
  return `/login/?next=${next}&returnTo=${next}`;
};
const login = () => window.location.assign(loginHref());
const setUrlSession = (sessionId: string) => {
  window.history.replaceState(null, "", sessionId ? `${PATH}?s=${encodeURIComponent(sessionId)}` : PATH);
};

/** 운명 서사 개발용 플레이 화면. 서버 스위치가 꺼져 있으면(404) "준비 중" 한 줄만 그린다. */
export default function DestinyStoryPlay() {
  const state = useProfiles({ forceFreshOnMount: true, skipBillingSync: true });
  // null = 아직 모름, false = 서버 스위치 꺼짐, true = 열려 있음
  const [available, setAvailable] = useState<boolean | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [starting, setStarting] = useState(false);
  const [pending, setPending] = useState<Intent | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<NoticeKey | null>(null);
  const [draft, setDraft] = useState("");
  const [live, setLive] = useState("");
  const [loginUrl, setLoginUrl] = useState(`/login/?next=${encodeURIComponent(PATH)}&returnTo=${encodeURIComponent(PATH)}`);
  const sessionRef = useRef<Session | null>(null);
  const busy = useRef(false);
  const latestRef = useRef<HTMLLIElement | null>(null);
  const shown = useRef({ id: "", count: 0 });

  const selected = state.profiles.find((profile) => profileKey(profile) === state.profileId);
  const ready = !state.loading && !state.guest && !state.error && Boolean(selected);
  const profileId = ready ? state.profileId : "";
  const guest = state.guest || needLogin;

  const show = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  // 응답 하나를 화면 상태로 옮긴다. updated = 화면을 새 이야기 상태로 바꿈, retryable = 같은 요청을 다시 보낼 수 있음.
  const settle = useCallback(async (response: Response, fallback: NoticeKey) => {
    const data = await response.json().catch(() => null);
    const code = String(data?.code || "");
    if (response.ok && data?.ok && isSession(data.session)) { show(data.session); setNotice(null); return "updated"; }
    if (response.status === 401) { setNeedLogin(true); setNotice(fallback); return "retryable"; }
    if (response.status === 404 && !code) { setAvailable(false); show(null); return "failed"; }
    if (response.status === 409 && isSession(data?.view)) {
      show(data.view);
      setNotice(code === "STALE_REVISION" ? "stale" : null);
      return "updated";
    }
    if (code === "STORY_NOT_FOUND") { show(null); setUrlSession(""); setNotice("notFound"); return "failed"; }
    const known: Record<string, NoticeKey> = {
      TURN_IN_PROGRESS: "busy", STORY_GENERATION_FAILED: "retry", STORY_GENERATION_EMPTY: "retry", EMPTY_INPUT: "empty",
      STORY_SESSION_LIMIT: "limit", BIRTH_INFO_INCOMPLETE: "birth", PROFILE_NOT_FOUND: "profile",
    };
    setNotice(known[code] || fallback);
    // 생성 실패(503)·앞선 요청 처리 중(409)·서버 오류는 같은 requestId 로 다시 보낸다. 그 밖의 4xx 는 다시 보내도 같다.
    return response.status >= 500 || code === "TURN_IN_PROGRESS" ? "retryable" : "failed";
  }, [show]);

  // 스위치(404)·로그인(401)을 한 번 묻고, 주소에 ?s= 가 있으면 그 이야기를 이어 읽는다.
  useEffect(() => {
    if (state.loading || sessionRef.current) return undefined;
    let cancelled = false;
    setLoginUrl(loginHref());
    const sessionId = new URLSearchParams(window.location.search).get("s") || "";
    // 이어 읽을 이야기가 없을 때는 없는 이름으로 묻는다: 스위치가 켜져 있으면 STORY_NOT_FOUND, 꺼져 있으면 코드 없는 404 가 온다.
    void authFetch(`${API}/${encodeURIComponent(sessionId || "none")}`, { cache: "no-store" }, { retryOn401: false })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (cancelled || sessionRef.current) return;
        if (response.status === 404 && !data?.code) { setAvailable(false); return; }
        setAvailable(true);
        setNeedLogin(response.status === 401);
        if (response.ok && data?.ok && isSession(data.session)) { show(data.session); return; }
        if (!sessionId || response.status === 401) return;
        setUrlSession("");
        setNotice(data?.code === "STORY_NOT_FOUND" ? "notFound" : "load");
      })
      .catch(() => { if (!cancelled) { setAvailable(true); if (sessionId) setNotice("load"); } });
    return () => { cancelled = true; };
  }, [state.loading, state.guest, show]);

  // 새 장면이 오면 그 장면 머리로 옮긴다. 이어 읽기로 처음 그릴 때는 움직임 없이 옮긴다.
  useEffect(() => {
    const count = session?.scenes.length || 0;
    const previous = shown.current;
    shown.current = { id: session?.sessionId || "", count };
    if (!session || count < 2 || (previous.id === session.sessionId && previous.count >= count)) return;
    const grew = previous.id === session.sessionId;
    latestRef.current?.scrollIntoView({ block: "start", behavior: grew && !prefersReducedMotion() ? "smooth" : "auto" });
    if (grew) setLive(session.status === "ended" ? copy.endedLive : copy.arrived);
  }, [session]);

  const start = async () => {
    if (busy.current || !profileId) return;
    busy.current = true;
    setStarting(true);
    setNotice(null);
    setPending(null);
    setDraft("");
    setLive(copy.starting);
    try {
      const response = await authFetch(API, {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ profileId, packKey: PLAY_PACK_KEY }),
      });
      if ((await settle(response, "start")) === "updated") {
        setUrlSession(sessionRef.current?.sessionId || "");
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    } catch { setNotice("start"); } finally { busy.current = false; setStarting(false); }
  };

  const send = async (intent: Intent) => {
    const current = sessionRef.current;
    if (busy.current || !current) return;
    busy.current = true;
    setPending(intent);
    setSending(true);
    setNotice(null);
    setLive(copy.sending);
    const { requestId, revision, choiceIndex, text } = intent;
    try {
      const response = await authFetch(`${API}/${encodeURIComponent(current.sessionId)}/turns`, {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify(text === undefined ? { requestId, revision, choiceIndex } : { requestId, revision, text }),
      });
      const outcome = await settle(response, "retry");
      // 화면이 새 장면으로 바뀌었거나 다시 보내도 같은 실패면 이 전송 의도는 끝난 것이다. 그 밖에는 남겨 두고 "다시 보내기"를 보여 준다.
      if (outcome !== "retryable") setPending(null);
      if (outcome === "updated" && text !== undefined) setDraft("");
    } catch { setNotice("retry"); } finally { busy.current = false; setSending(false); }
  };

  const choose = (choiceIndex: number, label: string) => {
    if (!session) return;
    void send({ requestId: crypto.randomUUID(), revision: session.revision, label, choiceIndex });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim().slice(0, PLAY_TEXT_MAX);
    if (!session) return;
    if (!text) { setNotice("empty"); return; }
    void send({ requestId: crypto.randomUUID(), revision: session.revision, label: text, text });
  };
  const restart = () => {
    if (profileId) { void start(); return; }
    show(null);
    setUrlSession("");
    setNotice(null);
  };

  const title = session?.title || work?.title || copy.kicker;
  const locked = sending || Boolean(pending);
  const ending = session?.ending || null;
  const position = session?.position;

  return (
    <main className={styles.page} lang="ko" data-cd-no-trans data-cd-theme="night" data-destiny-story="play" data-status={session?.status || "idle"}>
      <p className={styles.srOnly} role="status" aria-live="polite">{live}</p>

      {available === false ? (
        <p className={styles.note} data-play="unavailable">{copy.unavailable}</p>
      ) : available === null && !session ? (
        <p className={styles.note} role="status">{copy.checking}</p>
      ) : !session ? (
        <section className={styles.column} aria-labelledby="destiny-play-title">
          <header className={styles.head}>
            <p className={styles.kicker}>{copy.kicker}</p>
            <h1 className={styles.title} id="destiny-play-title">{title}</h1>
            <p className={styles.lead}>{work?.synopsis}</p>
            <p className={styles.sub}>{copy.intro}</p>
          </header>
          {notice ? <p className={styles.alert} role="alert">{copy[`error.${notice}`]}</p> : null}
          {guest ? (
            <div className={styles.startBox}>
              <p className={styles.sub}>{copy.loginNote}</p>
              <Button tier="primary" size="lg" block href={loginUrl}>{copy.loginCta}</Button>
            </div>
          ) : (
            <div className={styles.startBox}>
              <ProfilePicker state={state} locale="ko" onLogin={login} />
              {!ready && !state.loading ? <p className={styles.sub}>{copy.pickProfile}</p> : null}
              <Button tier="primary" size="lg" block loading={starting} disabled={!ready} onClick={() => void start()} data-play="start">{copy.start}</Button>
              {starting ? <p className={styles.sub} aria-hidden="true">{copy.starting}</p> : null}
            </div>
          )}
        </section>
      ) : (
        <article className={styles.column} aria-labelledby="destiny-play-title">
          {position ? (
            <header className={styles.stage}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 서버가 준 장면 그림 경로를 그대로 쓴다(기존 webp 원본, 변형 금지). 비율을 CSS 로 고정해 밀림이 없다. */}
              <img className={styles.sceneArt} src={position.scene} width={960} height={640} alt={position.actTitle} decoding="async" />
              <div className={styles.stageText}>
                <p className={styles.kicker}>{title}</p>
                <h1 className={styles.actTitle} id="destiny-play-title">{position.actTitle}</h1>
                {session.status === "active" ? (
                  <div className={styles.progress}>
                    <span className={styles.turns} data-play="turns-left">
                      {position.turnsLeft <= 1 ? copy.lastTurn : fillCopy(copy.turnsLeft, { n: String(position.turnsLeft) })}
                    </span>
                    <span
                      className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={position.totalTurns} aria-valuenow={position.turn}
                      aria-label={fillCopy(copy.progressAria, { total: String(position.totalTurns), turn: String(position.turn) })}
                    >
                      <span className={styles.trackFill} style={{ width: `${clamp((position.turn / Math.max(1, position.totalTurns)) * 100)}%` }} />
                    </span>
                  </div>
                ) : null}
              </div>
            </header>
          ) : null}

          <ol className={styles.scenes} aria-label={copy.scenesLabel}>
            {session.scenes.map((scene, index) => {
              const latest = index === session.scenes.length - 1;
              return (
                <li key={scene.turn} ref={latest ? latestRef : undefined} className={styles.scene} data-latest={latest || undefined} data-play="scene">
                  {scene.userText ? (
                    <p className={styles.bubble}><span className={styles.srOnly}>{copy.youSaid}: </span>{scene.userText}</p>
                  ) : null}
                  {scene.narration.split(/\n+/).filter(Boolean).map((line, lineIndex) => <p key={lineIndex} className={styles.narration}>{line}</p>)}
                </li>
              );
            })}
            {pending ? (
              <li className={styles.scene} data-play="pending">
                <p className={styles.bubble}><span className={styles.srOnly}>{copy.youSaid}: </span>{pending.label}</p>
                {sending ? <p className={styles.writing} data-play="writing" aria-hidden="true">{copy.sending}</p> : null}
              </li>
            ) : null}
          </ol>

          {notice ? <p className={styles.alert} role="alert" data-play="notice">{copy[`error.${notice}`]}</p> : null}
          {pending && !sending ? (
            <Button tier="primary" size="lg" block onClick={() => void send(pending)} data-play="retry">{copy.retry}</Button>
          ) : null}

          {session.status === "active" && !pending ? (
            <section className={styles.actions} aria-label={copy.choicesLabel}>
              <ul className={styles.choices}>
                {session.choices.map((choice, index) => (
                  <li key={`${session.revision}-${index}`}>
                    <button type="button" className={styles.choice} disabled={locked} onClick={() => choose(index, choice.label)} data-play="choice">{choice.label}</button>
                  </li>
                ))}
              </ul>
              <form className={styles.write} onSubmit={submit}>
                <label className={styles.writeLabel} htmlFor="destiny-play-text">{copy.writeLabel}</label>
                <textarea
                  id="destiny-play-text" className={styles.textarea} rows={2} maxLength={PLAY_TEXT_MAX} value={draft} disabled={locked}
                  placeholder={copy.writePlaceholder} aria-describedby="destiny-play-count" onChange={(event) => setDraft(event.target.value.slice(0, PLAY_TEXT_MAX))}
                />
                <div className={styles.writeRow}>
                  <span className={styles.count} id="destiny-play-count">{fillCopy(copy.counter, { n: String(draft.length), max: String(PLAY_TEXT_MAX) })}</span>
                  <Button tier="secondary" type="submit" disabled={locked || !draft.trim()} data-play="send">{copy.send}</Button>
                </div>
              </form>
            </section>
          ) : null}

          {ending ? (
            <section className={styles.ending} aria-labelledby="destiny-play-ending" data-play="ending">
              <p className={styles.kicker}>{copy.endingLabel}</p>
              <h2 className={styles.endingTitle} id="destiny-play-ending">{ending.ending.title}</h2>
              <div className={styles.score}>
                <h3 className={styles.blockTitle}>{readingCopy["score.title"]}</h3>
                <p className={styles.total} aria-label={fillCopy(copy.totalAria, { total: String(clamp(ending.score.total)) })}>
                  <span className={styles.totalValue} data-play="total">{clamp(ending.score.total)}</span>
                  <span className={styles.totalUnit} aria-hidden="true">{copy.totalUnit}</span>
                </p>
                <p className={styles.grade} data-play="grade">{readingCopy[ending.score.grade] || ""}</p>
                <ul className={styles.stats}>
                  {PARTS.map((part) => {
                    const max = Math.max(1, Math.round(ending.score.max?.[part] || 0));
                    const value = Math.max(0, Math.min(max, Math.round(ending.score.parts?.[part] || 0)));
                    const name = readingCopy[`score.${part}`];
                    return (
                      <li key={part} className={styles.stat} data-play="part">
                        <span className={styles.statName}>{name}</span>
                        <span className={styles.statValue} aria-hidden="true">{fillCopy(copy.partValue, { value: String(value), max: String(max) })}</span>
                        <span className={styles.bar} role="img" aria-label={fillCopy(copy.partAria, { part: name, value: String(value), max: String(max) })}>
                          <span className={styles.gain} style={{ width: `${(value / max) * 100}%` }} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className={styles.sub}>{readingCopy["score.note"]}</p>
              </div>
              <Button tier="primary" size="lg" block loading={starting} onClick={restart} data-play="restart">{copy.restart}</Button>
            </section>
          ) : null}

          <details className={styles.statsPanel} data-play="stats">
            <summary>{copy.statsLabel}</summary>
            <p className={styles.sub}>{copy.statsHint}</p>
            <ul className={styles.stats}>
              {session.stats.map((stat) => {
                const base = clamp(stat.base);
                const now = clamp(stat.now);
                const delta = now - base;
                const name = statName(stat.key);
                return (
                  <li key={stat.key} className={styles.stat} data-up={delta > 0 || undefined}>
                    <span className={styles.statName}>
                      {name}
                      {stat.growth ? <span className={styles.badge}>{readingCopy.growthBadge}</span> : null}
                    </span>
                    <span className={styles.statValue} aria-hidden="true">
                      {now}{delta > 0 ? <span className={styles.delta}> +{delta}</span> : null}
                    </span>
                    <span
                      className={styles.bar} role="img"
                      aria-label={delta ? fillCopy(copy.statAria, { stat: name, value: String(now), delta: String(delta) }) : fillCopy(copy.statAriaSame, { stat: name, value: String(now) })}
                    >
                      <span className={styles.base} style={{ width: `${Math.min(base, now)}%` }} />
                      {delta > 0 ? <span className={styles.gain} style={{ width: `${delta}%` }} /> : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        </article>
      )}
    </main>
  );
}
