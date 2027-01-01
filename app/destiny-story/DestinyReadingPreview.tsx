"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/app/components/ds/Button/Button";
import ProfilePicker from "@/app/yeongnyangi/_components/ProfilePicker";
import { useProfiles, profileKey } from "@/app/yeongnyangi/_lib/use-profiles";
import { authFetch } from "@/app/_lib/auth-client";
import { READING_COPY_KO } from "./reading-copy.mjs";
import { fillCopy } from "./shelf-copy";
import styles from "./reading.module.css";

type Stat = { key: string; base: number; growth: boolean };
type Wind = { year: number; wind: "tailwind" | "crosswind" | "headwind"; sufficient: boolean; headline: string; reasons: string[] };
type Preview = {
  reading: {
    nature: { text: string; evidence: string };
    grow: { text: string; evidence: string; stat: Stat };
    mend: { text: string; help: string; evidence: string; stat: Stat | null } | null;
    wind: Wind | null;
    attitude: { key: string; mottoKey: string };
    dataGaps: string[];
  };
  stats: Stat[];
};
type Problem = "load" | "birth";

const copy: Record<string, string> = READING_COPY_KO;
const NEXT = "/destiny-story/";
const LOGIN_HREF = `/login/?next=${encodeURIComponent(NEXT)}&returnTo=${encodeURIComponent(NEXT)}`;
const login = () => window.location.assign(LOGIN_HREF);
const statName = (key: string) => copy[`stat.${key}`] || key;

function Evidence({ lines }: { lines: string[] }) {
  const shown = lines.filter(Boolean);
  if (!shown.length) return null;
  return (
    <details className={styles.evidence}>
      <summary>{copy.evidenceLabel}</summary>
      {shown.map((line) => <p key={line}>{line}</p>)}
    </details>
  );
}

/** "내 팔자 이야기" 미리보기. 서버 스위치가 꺼져 있으면(404) 아무것도 그리지 않는다. */
export default function DestinyReadingPreview() {
  const state = useProfiles({ forceFreshOnMount: true, skipBillingSync: true });
  // null = 아직 모름(그리지 않음), false = 서버 스위치 꺼짐, true = 열려 있음
  const [available, setAvailable] = useState<boolean | null>(null);
  const [needLogin, setNeedLogin] = useState(false);
  const [loaded, setLoaded] = useState<{ context: number; preview: Preview } | null>(null);
  const [problem, setProblem] = useState<{ context: number; kind: Problem } | null>(null);
  const revision = useRef(0);
  const activeProfile = useRef("");

  const selected = state.profiles.find((profile) => profileKey(profile) === state.profileId);
  const ready = !state.loading && !state.guest && !state.error && Boolean(selected);
  const currentProfile = ready ? JSON.stringify(selected) : "";
  // 이전 프로필의 응답이 새 카드에 붙지 않게 한다(CareerStyleClient 와 같은 방식).
  if (activeProfile.current !== currentProfile) { activeProfile.current = currentProfile; revision.current += 1; }
  const context = revision.current;
  const preview = loaded?.context === context ? loaded.preview : null;
  const failed = problem?.context === context ? problem.kind : null;
  const profileId = ready ? state.profileId : "";

  useEffect(() => {
    if (state.loading) return undefined;
    const version = revision.current;
    let cancelled = false;
    const current = () => !cancelled && version === revision.current;
    // 프로필이 없거나 비로그인이어도 한 번 묻는다: 스위치가 꺼졌는지(404)와 로그인 여부(401)를 서버가 답한다.
    void authFetch(`/api/destiny-story/preview?profileId=${encodeURIComponent(profileId)}`, { cache: "no-store" }, { retryOn401: false })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!current()) return;
        if (response.status === 404 && data?.code !== "PROFILE_NOT_FOUND") { setAvailable(false); return; }
        setAvailable(true);
        setNeedLogin(response.status === 401);
        if (response.ok && data?.ok && data.reading && Array.isArray(data.stats)) { setLoaded({ context: version, preview: data as Preview }); return; }
        if (profileId && response.status !== 401) setProblem({ context: version, kind: response.status === 422 ? "birth" : "load" });
      })
      .catch(() => { if (current() && profileId) setProblem({ context: version, kind: "load" }); });
    return () => { cancelled = true; };
  }, [state.loading, state.guest, profileId, currentProfile]);

  if (!available) return null;
  const guest = state.guest || needLogin;
  const reading = preview?.reading;
  const wind = reading?.wind;

  return (
    <section className={styles.panel} data-cd-theme="night" data-destiny-story="reading" aria-labelledby="destiny-reading-title">
      <header className={styles.guide}>
        {guest ? (
          // eslint-disable-next-line @next/next/no-img-element -- 기존 표정 배지 원본을 그대로 쓴다(영냥이 원본 변형 금지). 로그인 뒤에는 프로필 선택기에 영냥이가 있어 겹치지 않게 뺀다.
          <img className={styles.portrait} src="/assets/yeongnyangi/expressions/calm.webp" width={128} height={128} alt="" loading="lazy" decoding="async" />
        ) : null}
        <div>
          <h2 className={styles.title} id="destiny-reading-title">{copy.title}</h2>
          <p className={styles.guideLine}>{copy.guideLine}</p>
        </div>
      </header>

      {guest ? (
        <Button tier="primary" size="lg" block href={LOGIN_HREF}>{copy.loginCta}</Button>
      ) : (
        <div className={styles.picker}><ProfilePicker state={state} locale="ko" onLogin={login} /></div>
      )}

      {!guest && ready && !preview && !failed ? <p className={styles.note} role="status">{copy.loading}</p> : null}
      {!guest && failed ? <p className={styles.note} role="alert">{failed === "birth" ? copy.birthIncomplete : copy.loadError}</p> : null}

      {!guest && preview && reading ? (
        <div className={styles.reading}>
          <div className={styles.nature}>
            <p className={styles.label}>{copy.natureLabel}</p>
            <p className={styles.natureText}>{reading.nature.text}</p>
          </div>
          {reading.dataGaps.includes("birth-time-unknown") ? <p className={styles.note}>{copy.timeUnknown}</p> : null}

          <article className={styles.card}>
            <h3 className={styles.cardTitle}>{copy.growLabel}</h3>
            <p className={styles.body}>{reading.grow.text}</p>
            <p className={styles.sub}>{fillCopy(copy.growStat, { stat: statName(reading.grow.stat.key) })}</p>
          </article>

          {reading.mend ? (
            <article className={styles.card}>
              <h3 className={styles.cardTitle}>{copy.mendLabel}</h3>
              <p className={styles.body}>{reading.mend.text}</p>
              <div className={styles.help}>
                <h4 className={styles.helpLabel}>{copy.helpLabel}</h4>
                <p className={styles.body}>{reading.mend.help}</p>
              </div>
              {reading.mend.stat ? <p className={styles.sub}>{fillCopy(copy.mendStat, { stat: statName(reading.mend.stat.key) })}</p> : null}
            </article>
          ) : null}

          <section className={styles.block} aria-labelledby="destiny-reading-stats">
            <h3 className={styles.cardTitle} id="destiny-reading-stats">{copy.statsLabel}</h3>
            <ul className={styles.stats}>
              {preview.stats.map((stat) => {
                const value = Math.max(0, Math.min(100, Math.round(stat.base)));
                return (
                  <li key={stat.key} className={styles.stat} data-growth={stat.growth || undefined}>
                    <span className={styles.statName}>
                      {statName(stat.key)}
                      {stat.growth ? <span className={styles.badge}>{copy.growthBadge}</span> : null}
                    </span>
                    <span className={styles.statValue} aria-hidden="true">{value}</span>
                    <span className={styles.bar} role="img" aria-label={fillCopy(copy.statAria, { stat: statName(stat.key), value: String(value) })}>
                      <span className={styles.fill} style={{ width: `${value}%` }} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {wind ? (
            <section className={styles.block} aria-labelledby="destiny-reading-wind">
              <h3 className={styles.cardTitle} id="destiny-reading-wind">{fillCopy(copy.windLabel, { year: String(wind.year) })}</h3>
              <p className={styles.windName}>{copy[`wind.${wind.wind}`]}</p>
              <p className={styles.body}>{wind.headline}</p>
            </section>
          ) : null}

          <Evidence lines={[...new Set([reading.nature.evidence, reading.grow.evidence, reading.mend?.evidence || "", ...(wind?.reasons || [])])]} />

          <div className={styles.closing}>
            <p className={styles.attitude}>{copy[reading.attitude.key]}</p>
            <p className={styles.motto}>{copy[reading.attitude.mottoKey] || copy["attitude.motto"]}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
