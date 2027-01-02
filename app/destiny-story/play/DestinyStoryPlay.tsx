"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, KeyboardEvent } from "react";
import Button from "@/app/components/ds/Button/Button";
import ProfilePicker from "@/app/yeongnyangi/_components/ProfilePicker";
import { useProfiles, profileKey } from "@/app/yeongnyangi/_lib/use-profiles";
import { authFetch } from "@/app/_lib/auth-client";
import { DESTINY_STORY_WORKS } from "@/lib/destiny-story/catalog.mjs";
import { READING_COPY_KO } from "../reading-copy.mjs";
import { fillCopy } from "../shelf-copy";
import { CONSULT_COPY_KO, PARTNER_COPY_KO, PLAY_CAST_PACK_KEYS, PLAY_COPY_KO, PLAY_PACK_KEY, PLAY_PACK_KEYS, PLAY_TEXT_MAX } from "./play-copy.mjs";
import PartnerPick, { BondList, type Partner } from "./PartnerPick";
import StatConsult, { isConsult, type Consult } from "./StatConsult";
import styles from "./play.module.css";

// 응답 모양의 정본은 worker/destiny-story/play.js 의 storySessionView 다.
type Stat = { key: string; base: number; now: number; growth: boolean };
type Scene = { turn: number; act?: string | null; userText: string | null; narration: string; art?: string | null; read?: { stat: string; how: string } | null };
// 끝난 막마다의 집계(막 끝 해설 카드). grew 는 장점을, filled 는 채울 힘을 직접 써 본 횟수다.
type Note = { act: string; stat: string; how: string; grew: number; filled: number | null };
type Reading = { grow: string | null; growStat: string | null; mend: string | null; help: string | null };
type Act = { key: string; title: string; scene: string };
type Part = "strength" | "balance" | "steadiness";
type Ending = {
  ending: { key: string; title: string };
  art?: string | null;
  score: { total: number; parts: Record<Part, number>; max: Record<Part, number>; grade: string };
};
type Session = {
  sessionId: string;
  title: string;
  goal: string;
  partner?: Partner | null;
  revision: number;
  status: "active" | "ended";
  position: { actIndex: number; actTitle: string; scene: string; turn: number; totalTurns: number; turnsLeft: number };
  stats: Stat[];
  acts?: Act[];
  scenes: Scene[];
  notes?: Note[];
  reading?: Reading;
  choices: { label: string }[];
  ending: Ending | null;
};
// 한 번의 전송 의도. 실패 뒤 다시 보낼 때 requestId 를 그대로 써야 서버가 같은 턴으로 알아본다.
type Intent = { requestId: string; revision: number; label: string; choiceIndex?: number; text?: string };
type NoticeKey = "start" | "retry" | "busy" | "stale" | "empty" | "limit" | "birth" | "profile" | "notFound" | "load" | "packChanged" | "partner";

// 이어 보기 목록의 한 줄(서버 storySessionSummary).
type Summary = { sessionId: string; title: string; status: "active" | "ended"; actIndex: number; actTitle: string; turn: number; totalTurns: number; updatedAt: string | null; ending: { title: string; total: number } | null };
const RESUME_SHOWN = 3;

const copy: Record<string, string> = PLAY_COPY_KO;
const consultCopy: Record<string, string> = CONSULT_COPY_KO;
const readingCopy: Record<string, string> = READING_COPY_KO;
const PARTS: Part[] = ["strength", "balance", "steadiness"];
const FRESH_LINES = 8;
const TOAST_MS = 2800;
// 본문 한 줄을 지문과 대사로 나눈다. 대사는 따옴표로 감싼 줄이고, 앞에 `이름:` 이 붙으면 화자로 읽는다.
const SAY = /^(?:([^\s"“”「」｢｣:：┃|]{1,12})\s*[:：┃|]\s*)?(["“「｢].+["”」｣])$/;
type Line = { say: boolean; speaker: string; text: string };
const readLines = (narration: string): Line[] => narration.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => {
  const match = SAY.exec(line);
  return match ? { say: true, speaker: match[1] || "", text: match[2] } : { say: false, speaker: "", text: line };
});
const PATH = "/destiny-story/play/";
const API = "/api/destiny-story/sessions";
const partnerCopy: Record<string, string> = PARTNER_COPY_KO;
const statName = (key: string) => readingCopy[`stat.${key}`] || key;
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
const isSession = (value: unknown): value is Session => {
  const session = value as Session | null;
  return Boolean(session && typeof session.sessionId === "string" && session.position && Array.isArray(session.scenes) && Array.isArray(session.stats) && Array.isArray(session.choices));
};
const isSummary = (value: unknown): value is Summary => {
  const row = value as Summary | null;
  return Boolean(row && typeof row.sessionId === "string" && typeof row.title === "string" && typeof row.actTitle === "string");
};
const dayLabel = (iso: string | null) => {
  const date = iso ? new Date(iso) : null;
  return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" }).format(date) : "";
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

/** 엔딩 점수. 총점은 0 에서 세어 올라가고 부문 막대는 왼쪽에서 자란다(움직임 줄이기 설정이면 바로 보인다). */
function EndingScore({ ending }: { ending: Ending }) {
  const total = clamp(ending.score.total);
  const [count, setCount] = useState(0);
  useEffect(() => {
    const duration = prefersReducedMotion() ? 0 : 900;
    const from = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = duration ? Math.min(1, (now - from) / duration) : 1;
      setCount(Math.round(total * (1 - (1 - progress) ** 4)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [total]);
  return (
    <div className={styles.score}>
      <h3 className={styles.blockTitle}>{readingCopy["score.title"]}</h3>
      <p className={styles.total} aria-label={fillCopy(copy.totalAria, { total: String(total) })}>
        <span className={styles.totalValue} data-play="total" data-total={total}>{count}</span>
        <span className={styles.totalUnit} aria-hidden="true">{copy.totalUnit}</span>
      </p>
      <p className={styles.grade} data-play="grade">{readingCopy[ending.score.grade] || ""}</p>
      <ul className={styles.stats}>
        {PARTS.map((part, index) => {
          const max = Math.max(1, Math.round(ending.score.max?.[part] || 0));
          const value = Math.max(0, Math.min(max, Math.round(ending.score.parts?.[part] || 0)));
          const name = readingCopy[`score.${part}`];
          return (
            <li key={part} className={styles.stat} data-play="part">
              <span className={styles.statName}>{name}</span>
              <span className={styles.statValue} aria-hidden="true">{fillCopy(copy.partValue, { value: String(value), max: String(max) })}</span>
              <span className={styles.bar} role="img" aria-label={fillCopy(copy.partAria, { part: name, value: String(value), max: String(max) })}>
                <span className={`${styles.gain} ${styles.grow}`} style={{ width: `${(value / max) * 100}%`, animationDelay: `${300 + index * 140}ms` }} />
              </span>
            </li>
          );
        })}
      </ul>
      <p className={styles.sub}>{readingCopy["score.note"]}</p>
    </div>
  );
}

/** 운명 서사 개발용 플레이 화면. 서버 스위치가 꺼져 있으면(404) "준비 중" 한 줄만 그린다. */
export default function DestinyStoryPlay() {
  const state = useProfiles({ forceFreshOnMount: true, skipBillingSync: true });
  // null = 아직 모름, false = 서버 스위치 꺼짐, true = 열려 있음
  const [available, setAvailable] = useState<boolean | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [starting, setStarting] = useState(false);
  // 이야기 시작 전 능력치 상담. 프로필을 바꾸면 닫는다.
  const [consult, setConsult] = useState<Consult | null>(null);
  const [consulting, setConsulting] = useState(false);
  // 읽을 작품은 주소의 ?pack= 으로 정한다(없거나 모르는 값이면 기본 작품). 상대 인물이 있는 작품은 시작 전에 상대를 고른다.
  const [packKey, setPackKey] = useState<string>(PLAY_PACK_KEY);
  const [picking, setPicking] = useState(false);
  const work = DESTINY_STORY_WORKS.find((item) => item.key === packKey);
  const needsPartner = PLAY_CAST_PACK_KEYS.includes(packKey);
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("pack") || "";
    if (PLAY_PACK_KEYS.includes(asked)) setPackKey(asked);
  }, []);
  const [pending, setPending] = useState<Intent | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<NoticeKey | null>(null);
  const [draft, setDraft] = useState("");
  const [live, setLive] = useState("");
  const [loginUrl, setLoginUrl] = useState(`/login/?next=${encodeURIComponent(PATH)}&returnTo=${encodeURIComponent(PATH)}`);
  const sessionRef = useRef<Session | null>(null);
  const busy = useRef(false);
  const latestRef = useRef<HTMLLIElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const shown = useRef<{ id: string; count: number; act: number; stats: Record<string, number> }>({ id: "", count: 0, act: 0, stats: {} });
  // 방금 도착한 장면만 문단이 차례로 나타난다. 이어 읽기로 한꺼번에 그린 장면은 움직이지 않는다.
  const [freshTurn, setFreshTurn] = useState<number | null>(null);
  const [toasts, setToasts] = useState<string[]>([]);
  const [statsOpen, setStatsOpen] = useState(false);
  const [siteTop, setSiteTop] = useState(0);
  const [resume, setResume] = useState<Summary[]>([]);
  const [opening, setOpening] = useState("");

  // 사이트 머리글이 화면 위에 붙어 있으면 그 높이만큼 내려서 붙는다.
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("body header");
    if (!header) return;
    const measure = () => {
      const pinned = ["sticky", "fixed"].includes(getComputedStyle(header).position);
      setSiteTop(pinned ? Math.round(header.getBoundingClientRect().height) : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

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
      STORY_SESSION_LIMIT: "limit", BIRTH_INFO_INCOMPLETE: "birth", PROFILE_NOT_FOUND: "profile", STORY_PACK_CHANGED: "packChanged", STORY_PARTNER_REQUIRED: "partner",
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

  // 이어 읽을 이야기 목록. 시작 화면에서만 묻는다(목록을 못 받아도 새 이야기는 시작할 수 있다).
  useEffect(() => {
    if (available !== true || guest || state.loading || session) return undefined;
    let cancelled = false;
    void authFetch(API, { cache: "no-store" }, { retryOn401: false })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => { if (!cancelled && Array.isArray(data?.sessions)) setResume(data.sessions.filter(isSummary)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [available, guest, state.loading, session]);

  const openSession = async (sessionId: string) => {
    if (busy.current) return;
    busy.current = true;
    setOpening(sessionId);
    setNotice(null);
    setLive(copy.resumeOpening);
    try {
      const response = await authFetch(API + "/" + encodeURIComponent(sessionId), { cache: "no-store" });
      if ((await settle(response, "load")) === "updated") {
        setUrlSession(sessionId);
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    } catch { setNotice("load"); } finally { busy.current = false; setOpening(""); }
  };
  const resumeRow = (row: Summary) => (
    <li key={row.sessionId}>
      <button type="button" className={styles.resumeRow} disabled={Boolean(opening) || starting || consulting} aria-busy={opening === row.sessionId} onClick={() => void openSession(row.sessionId)} data-play="resume-row">
        <span className={styles.resumeName}>{row.title}</span>
        <span className={styles.resumeWhere}>
          {row.status === "ended" && row.ending
            ? fillCopy(copy.resumeEnded, { ending: row.ending.title, score: String(clamp(row.ending.total)) })
            : fillCopy(copy.resumeActive, { n: String(row.actIndex + 1), title: row.actTitle })}
        </span>
        <span className={styles.resumeMeta}>{fillCopy(copy.resumeMeta, { turn: String(row.turn), total: String(row.totalTurns), date: dayLabel(row.updatedAt) })}</span>
      </button>
    </li>
  );

  // 새 장면이 오면 그 장면 머리로 옮긴다. 이어 읽기로 처음 그릴 때는 움직임 없이 옮긴다.
  useEffect(() => {
    const count = session?.scenes.length || 0;
    const previous = shown.current;
    const stats: Record<string, number> = {};
    for (const stat of session?.stats || []) stats[stat.key] = clamp(stat.now);
    shown.current = { id: session?.sessionId || "", count, act: session?.position.actIndex || 0, stats };
    if (!session || count < 2 || (previous.id === session.sessionId && previous.count >= count)) return undefined;
    const grew = previous.id === session.sessionId;
    latestRef.current?.scrollIntoView({ block: "start", behavior: grew && !prefersReducedMotion() ? "smooth" : "auto" });
    if (!grew) return undefined;
    // 이번 턴에 자란 힘과 새로 열린 막을 잠깐 띄운다.
    const notes = session.stats
      .filter((stat) => clamp(stat.now) > (previous.stats[stat.key] ?? clamp(stat.now)))
      .map((stat) => fillCopy(copy.gain, { stat: statName(stat.key), n: String(clamp(stat.now) - previous.stats[stat.key]) }));
    if (session.status === "active" && session.position.actIndex > previous.act) {
      notes.unshift(fillCopy(copy.actOpen, { n: String(session.position.actIndex + 1), title: session.position.actTitle }));
    }
    setFreshTurn(session.scenes[count - 1].turn);
    setToasts(notes);
    setLive([session.status === "ended" ? copy.endedLive : copy.arrived, ...notes].join(" "));
    if (!notes.length) return undefined;
    const timer = window.setTimeout(() => setToasts([]), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [session]);

  // 입력 줄은 한 줄로 시작해 쓴 만큼 자란다.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 132)}px`;
  }, [draft]);

  useEffect(() => { setConsult(null); setPicking(false); }, [profileId]);

  const openConsult = async () => {
    if (busy.current || !profileId) return;
    busy.current = true;
    setConsulting(true);
    setNotice(null);
    setLive(consultCopy.loading);
    try {
      const response = await authFetch(`${API}/consult?profileId=${encodeURIComponent(profileId)}`, { cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.ok && isConsult(data.consult)) {
        setConsult(data.consult);
        setLive(consultCopy.title);
        window.scrollTo({ top: 0, behavior: "auto" });
      } else if (response.status === 401) { setNeedLogin(true); setNotice("load"); }
      else if (response.status === 404 && !data?.code) setAvailable(false);
      else setNotice(data?.code === "BIRTH_INFO_INCOMPLETE" ? "birth" : data?.code === "PROFILE_NOT_FOUND" ? "profile" : "load");
    } catch { setNotice("load"); } finally { busy.current = false; setConsulting(false); }
  };

  const start = async (partnerId = "") => {
    if (busy.current || !profileId) return;
    if (needsPartner && !partnerId) { setNotice(null); setPicking(true); window.scrollTo({ top: 0, behavior: "auto" }); return; }
    busy.current = true;
    setStarting(true);
    setNotice(null);
    setPending(null);
    setDraft("");
    setLive(copy.starting);
    try {
      const response = await authFetch(API, {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ profileId, packKey, ...(partnerId ? { partnerId } : {}) }),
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
    setToasts([]);
    // 보낸 말은 바로 말풍선으로 옮기고 입력 줄은 비운다. 다시 보낼 수 없는 실패면 쓴 말을 돌려놓는다.
    if (intent.text !== undefined) setDraft("");
    const { requestId, revision, choiceIndex, text } = intent;
    try {
      const response = await authFetch(`${API}/${encodeURIComponent(current.sessionId)}/turns`, {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify(text === undefined ? { requestId, revision, choiceIndex } : { requestId, revision, text }),
      });
      const outcome = await settle(response, "retry");
      // 화면이 새 장면으로 바뀌었거나 다시 보내도 같은 실패면 이 전송 의도는 끝난 것이다. 그 밖에는 남겨 두고 "다시 보내기"를 보여 준다.
      if (outcome !== "retryable") setPending(null);
      if (outcome === "failed" && text !== undefined) setDraft(text);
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
  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter 는 보내기, Shift+Enter 는 줄바꿈. 한글 조합 중의 Enter 는 글자를 확정하는 것이라 보내지 않는다.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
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
  const acts = session?.acts || [];
  const actCard = (key: string | null | undefined) => {
    const index = acts.findIndex((item) => item.key === key);
    if (index < 0) return null;
    const item = acts[index];
    return (
      <li className={styles.actCard} data-play="act-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- 서버가 준 장면 그림 경로를 그대로 쓴다(기존 webp 원본, 변형 금지). 비율을 CSS 로 고정해 밀림이 없다. */}
        <img className={styles.sceneArt} src={item.scene} width={960} height={640} alt="" decoding="async" loading={index ? "lazy" : undefined} />
        <p className={styles.actNo}>{fillCopy(copy.actNo, { n: String(index + 1) })}</p>
        <h2 className={styles.actTitle}>{item.title}</h2>
      </li>
    );
  };
  // 막이 끝난 자리에 영냥이의 해설 카드를 세운다: 그 막의 태도 → 키우면 좋은 장점 → 살펴볼 점과 도움 행동 → 맺음말.
  const notes = session?.notes || [];
  const reading = session?.reading;
  const growthKey = session?.stats.find((stat) => stat.growth)?.key;
  const noteCard = (key: string | null | undefined) => {
    const index = acts.findIndex((item) => item.key === key);
    const note = notes.find((item) => item.act === key);
    if (index < 0 || !note || !copy[`note.${note.how}`]) return null;
    // 팔자 해설 전문은 첫 해설 카드에서 한 번만 읽힌다. 그 뒤 카드는 이번 막의 기록과 도움 행동만 남겨 같은 글이 막마다 되풀이되지 않게 한다.
    const full = notes[0]?.act === key;
    return (
      <li className={styles.actNote} data-play="act-note">
        <div className={styles.consultHead}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 기존 표정 배지 원본을 그대로 쓴다(영냥이 원본 변형 금지). */}
          <img className={styles.consultPortrait} src="/assets/yeongnyangi/expressions/calm.webp" width={128} height={128} alt="" decoding="async" loading="lazy" />
          <div>
            <p className={styles.noteBy}>{copy.noteGuide}</p>
            <h3 className={styles.noteTitle}>{fillCopy(copy.noteTitle, { n: String(index + 1) })}</h3>
          </div>
        </div>
        <p className={styles.noteLead}>{fillCopy(copy[`note.${note.how}`], { stat: statName(note.stat) })}</p>
        {reading?.grow ? (
          <div className={styles.sheetBlock}>
            <p className={styles.sheetLabel}>
              {reading.growStat ? fillCopy(copy.noteGrowLabel, { label: readingCopy.growLabel, stat: statName(reading.growStat) }) : readingCopy.growLabel}
            </p>
            {full ? <p>{reading.grow}</p> : null}
            <p className={styles.noteCount}>{note.grew > 0 ? fillCopy(copy.noteGrew, { n: String(note.grew) }) : copy.noteGrewNone}</p>
          </div>
        ) : null}
        {reading?.mend && reading.help ? (
          <div className={styles.sheetBlock}>
            {full ? <p className={styles.sheetLabel}>{readingCopy.mendLabel}</p> : null}
            {full ? <p>{reading.mend}</p> : null}
            <p className={styles.sheetLabel}>{readingCopy.helpLabel}</p>
            <p>{reading.help}</p>
            {growthKey && note.filled ? (
              <p className={styles.noteCount}>{fillCopy(copy.noteFilled, { stat: statName(growthKey), n: String(note.filled) })}</p>
            ) : null}
          </div>
        ) : null}
        <p className={styles.motto}>{readingCopy["attitude.motto"]}</p>
      </li>
    );
  };
  const lastSceneAct = session?.scenes.length ? session.scenes[session.scenes.length - 1].act : null;
  // 마지막 장면의 막이 이미 끝났으면(다음 막 카드나 엔딩 앞) 그 막의 해설 카드를 장면 목록 끝에 세운다.
  const closingNote = noteCard(lastSceneAct);
  // 마지막 장면이 앞 막의 끝이고 다음 턴부터 새 막이면, 선택지 앞에 새 막 카드를 먼저 세운다.
  const currentAct = position ? acts[position.actIndex] : undefined;
  const nextAct = session?.status === "active" && currentAct && session.scenes.length && currentAct.key !== session.scenes[session.scenes.length - 1].act
    ? actCard(currentAct.key) : null;

  return (
    <main className={styles.page} lang="ko" data-cd-no-trans data-cd-theme="night" data-destiny-story="play" data-status={session?.status || "idle"}>
      <p className={styles.srOnly} role="status" aria-live="polite">{live}</p>

      {available === false ? (
        <p className={styles.note} data-play="unavailable">{copy.unavailable}</p>
      ) : available === null && !session ? (
        <p className={styles.note} role="status">{copy.checking}</p>
      ) : !session && picking && !guest && profileId ? (
        <div className={styles.column}>
          {notice ? <p className={styles.alert} role="alert">{copy[`error.${notice}`]}</p> : null}
          <PartnerPick profileId={profileId} packKey={packKey} starting={starting} onStart={(partnerId) => void start(partnerId)} onBack={() => setPicking(false)} />
        </div>
      ) : !session && consult && !guest ? (
        <div className={styles.column}>
          {notice ? <p className={styles.alert} role="alert">{copy[`error.${notice}`]}</p> : null}
          <StatConsult consult={consult} starting={starting} onStart={() => void start()} onBack={() => setConsult(null)} />
        </div>
      ) : !session ? (
        <section className={styles.column} aria-labelledby="destiny-play-title">
          {work?.cover ? (
            <div className={styles.cover} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element -- 책장 표지와 같은 기존 원본 그림을 그대로 쓴다(변형 금지). */}
              <img className={styles.coverBack} src={work.cover.backdrop || work.cover.src} alt="" style={{ objectPosition: work.cover.backdrop ? work.cover.backdropPosition : work.cover.position }} decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element -- 위와 같다. */}
              {work.cover.backdrop ? <img className={styles.coverHero} src={work.cover.src} alt="" decoding="async" /> : null}
            </div>
          ) : null}
          <header className={styles.head}>
            <p className={styles.kicker}>{copy.kicker}</p>
            <h1 className={styles.title} id="destiny-play-title">{title}</h1>
            <p className={styles.lead}>{work?.synopsis}</p>
            <p className={styles.sub}>{copy.intro}</p>
          </header>
          {notice && guest ? <p className={styles.alert} role="alert">{copy[`error.${notice}`]}</p> : null}
          {!guest && resume.length ? (
            <section className={styles.resume} aria-labelledby="destiny-play-resume" data-play="resume">
              <h2 className={styles.resumeTitle} id="destiny-play-resume">{copy.resumeTitle}</h2>
              <ul className={styles.resumeList}>{resume.slice(0, RESUME_SHOWN).map(resumeRow)}</ul>
              {resume.length > RESUME_SHOWN ? (
                <details className={styles.resumeMore}>
                  <summary>{fillCopy(copy.resumeMore, { n: String(resume.length - RESUME_SHOWN) })}</summary>
                  <ul className={styles.resumeList}>{resume.slice(RESUME_SHOWN).map(resumeRow)}</ul>
                </details>
              ) : null}
            </section>
          ) : null}
          {guest ? (
            <div className={styles.startBox}>
              <p className={styles.sub}>{copy.loginNote}</p>
              <Button tier="primary" size="lg" block href={loginUrl}>{copy.loginCta}</Button>
            </div>
          ) : (
            <div className={styles.startBox}>
              <ProfilePicker state={state} locale="ko" onLogin={login} />
              {!ready && !state.loading ? <p className={styles.sub}>{copy.pickProfile}</p> : null}
              <p className={styles.sub}>{consultCopy.ctaNote}</p>
              {notice ? <p className={styles.alert} role="alert">{copy[`error.${notice}`]}</p> : null}
              <Button tier="primary" size="lg" block loading={consulting} disabled={!ready || starting} onClick={() => void openConsult()} data-play="consult">{consultCopy.cta}</Button>
              {starting ? <p className={styles.sub} role="status">{copy.starting}</p> : (
                <button type="button" className={styles.textButton} disabled={!ready || consulting} onClick={() => void start()} data-play="start">{consultCopy.skip}</button>
              )}
            </div>
          )}
        </section>
      ) : (
        <article className={styles.room} style={{ "--dsp-top": `${siteTop}px` } as CSSProperties} aria-labelledby="destiny-play-title">
          {position ? (
            <header className={styles.topbar}>
              <div className={styles.barRow}>
                <div className={styles.barText}>
                  <p className={styles.barWork}>{title}</p>
                  <h1 className={styles.barAct} id="destiny-play-title">
                    {fillCopy(copy.actOpen, { n: String(position.actIndex + 1), title: position.actTitle })}
                  </h1>
                </div>
                {session.status === "active" ? (
                  <span className={styles.turns} data-play="turns-left" data-last={position.turnsLeft <= 1 || undefined}>
                    {position.turnsLeft <= 1 ? copy.lastTurn : fillCopy(copy.turnsLeft, { n: String(position.turnsLeft) })}
                  </span>
                ) : null}
                <button
                  type="button" className={styles.statsToggle} aria-expanded={statsOpen} aria-controls="destiny-play-stats"
                  onClick={() => setStatsOpen((open) => !open)} data-play="stats-toggle"
                >
                  {copy.statsLabel}
                </button>
              </div>
              {session.status === "active" ? (
                <span
                  className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={position.totalTurns} aria-valuenow={position.turn}
                  aria-label={fillCopy(copy.progressAria, { total: String(position.totalTurns), turn: String(position.turn) })}
                >
                  <span className={styles.trackFill} style={{ transform: `scaleX(${clamp((position.turn / Math.max(1, position.totalTurns)) * 100) / 100})` }} />
                </span>
              ) : null}
              <div className={styles.statsPanel} id="destiny-play-stats" hidden={!statsOpen} data-play="stats">
                <p className={styles.goal} data-play="goal"><span className={styles.goalLabel}>{copy.goalLabel}</span>{session.goal}</p>
                {session.partner ? (
                  <div className={styles.partnerPanel} data-play="partner">
                    <p className={styles.goalLabel}>{partnerCopy.panelLabel}</p>
                    <p className={styles.partnerHead}>
                      <span className={styles.partnerName}>{session.partner.name}</span>
                      <span className={styles.partnerType}>{session.partner.type}</span>
                      <span className={styles.bondTotal}>{fillCopy(partnerCopy.total, { n: String(clamp(session.partner.total)) })}</span>
                    </p>
                    <BondList bonds={session.partner.bonds} name={session.partner.name} />
                    <p className={styles.sub}>{partnerCopy.panelHint}</p>
                  </div>
                ) : null}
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
                          className={styles.meter} role="img"
                          aria-label={delta ? fillCopy(copy.statAria, { stat: name, value: String(now), delta: String(delta) }) : fillCopy(copy.statAriaSame, { stat: name, value: String(now) })}
                        >
                          <span className={styles.base} style={{ width: `${Math.min(base, now)}%` }} />
                          {delta > 0 ? <span className={styles.gain} style={{ width: `${delta}%` }} /> : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              {toasts.length ? (
                <ul className={styles.toasts} aria-hidden="true" data-play="toasts">
                  {toasts.map((text, index) => <li key={text} className={styles.toast} style={{ animationDelay: `${index * 90}ms` }}>{text}</li>)}
                </ul>
              ) : null}
            </header>
          ) : null}

          <div className={styles.log}>
            <ol className={styles.scenes} aria-label={copy.scenesLabel}>
              {session.scenes.map((scene, index) => {
                const latest = index === session.scenes.length - 1;
                const fresh = scene.turn === freshTurn;
                // 막이 바뀌는 첫 장면 앞에 막 카드(번호·제목·삽화)를 세운다.
                const actChanged = index > 0 && scene.act !== session.scenes[index - 1].act;
                const opened = index === 0 || actChanged ? actCard(scene.act) : null;
                return (
                  <Fragment key={scene.turn}>
                  {actChanged ? noteCard(session.scenes[index - 1].act) : null}
                  {opened}
                  <li
                    ref={latest ? latestRef : undefined} className={styles.scene}
                    data-latest={latest || undefined} data-fresh={fresh || undefined} data-play="scene"
                    onClick={fresh ? () => setFreshTurn(null) : undefined}
                  >
                    {scene.userText ? (
                      <p className={styles.bubble}><span className={styles.srOnly}>{copy.youSaid}: </span>{scene.userText}</p>
                    ) : null}
                    {scene.art ? (
                      // eslint-disable-next-line @next/next/no-img-element -- 서버가 고른 장면 그림 경로를 그대로 쓴다(기존 webp 원본, 변형 금지). 비율을 CSS 로 고정해 밀림이 없다.
                      <img className={`${styles.sceneArt} ${styles.sceneCut}`} src={scene.art} width={960} height={640} alt="" decoding="async" loading="lazy" data-play="scene-art" />
                    ) : null}
                    {readLines(scene.narration).map((line, lineIndex) => (
                      <p
                        key={lineIndex} className={line.say ? styles.say : styles.narration}
                        style={fresh ? { animationDelay: `${Math.min(lineIndex, FRESH_LINES) * 260}ms` } : undefined}
                      >
                        {line.speaker ? <span className={styles.speaker}>{line.speaker}</span> : null}
                        {line.text}
                      </p>
                    ))}
                    {scene.read && copy[`read.${scene.read.how}`] ? (
                      <details className={styles.read} data-play="read" onClick={(event) => event.stopPropagation()}>
                        <summary>{copy.readLabel}</summary>
                        <p>
                          {fillCopy(copy.read, { stat: statName(scene.read.stat), how: copy[`read.${scene.read.how}`] })}{" "}
                          {scene.read.how === "practice" ? copy.readGrow : copy.readKeep}
                        </p>
                      </details>
                    ) : null}
                  </li>
                  </Fragment>
                );
              })}
              {closingNote}
              {nextAct}
              {pending ? (
                <li className={styles.scene} data-latest data-play="pending">
                  <p className={`${styles.bubble} ${styles.sent}`}><span className={styles.srOnly}>{copy.youSaid}: </span>{pending.label}</p>
                  {sending ? (
                    <p className={styles.writing} data-play="writing">
                      <span className={styles.srOnly}>{copy.sending}</span>
                      <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
                    </p>
                  ) : null}
                </li>
              ) : null}
            </ol>

            {notice ? <p className={styles.alert} role="alert" data-play="notice">{copy[`error.${notice}`]}</p> : null}
            {notice === "packChanged" ? (
              <Button tier="primary" size="lg" block loading={starting} onClick={restart} data-play="restart">{copy.restart}</Button>
            ) : pending && !sending ? (
              <Button tier="primary" size="lg" block onClick={() => void send(pending)} data-play="retry">{copy.retry}</Button>
            ) : null}

            {session.status === "active" && !pending ? (
              <ul className={styles.choices} aria-label={copy.choicesLabel}>
                {session.choices.map((choice, index) => (
                  <li key={`${session.revision}-${index}`} style={{ animationDelay: `${(freshTurn === null ? 0 : 500) + index * 70}ms` }}>
                    <button type="button" className={styles.choice} disabled={locked} onClick={() => choose(index, choice.label)} data-play="choice">{choice.label}</button>
                  </li>
                ))}
              </ul>
            ) : null}

            {ending ? (
              <section className={styles.ending} aria-labelledby="destiny-play-ending" data-play="ending">
                <p className={styles.kicker}>{copy.endingLabel}</p>
                <h2 className={styles.endingTitle} id="destiny-play-ending">{ending.ending.title}</h2>
                {ending.art ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 엔딩마다 정해 둔 기존 그림 원본을 그대로 쓴다.
                  <img className={styles.sceneArt} src={ending.art} width={960} height={640} alt="" decoding="async" loading="lazy" data-play="ending-art" />
                ) : null}
                <EndingScore ending={ending} />
                <Button tier="primary" size="lg" block loading={starting} onClick={restart} data-play="restart">{copy.restart}</Button>
              </section>
            ) : null}
          </div>

          {session.status === "active" ? (
            <form className={styles.composer} onSubmit={submit}>
              <label className={styles.srOnly} htmlFor="destiny-play-text">{copy.writeLabel}</label>
              <textarea
                ref={inputRef} id="destiny-play-text" className={styles.textarea} rows={1} maxLength={PLAY_TEXT_MAX} value={draft} disabled={locked}
                placeholder={copy.writePlaceholder} enterKeyHint="send" onKeyDown={onKey}
                onChange={(event) => setDraft(event.target.value.slice(0, PLAY_TEXT_MAX))}
              />
              {draft.length >= PLAY_TEXT_MAX * 0.8 ? (
                <span className={styles.count} role="status">{fillCopy(copy.counter, { n: String(draft.length), max: String(PLAY_TEXT_MAX) })}</span>
              ) : null}
              <button type="submit" className={styles.sendButton} disabled={locked || !draft.trim()} aria-label={copy.send} data-play="send">
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 19V5m0 0l-6 6m6-6l6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </form>
          ) : null}
        </article>
      )}
    </main>
  );
}
