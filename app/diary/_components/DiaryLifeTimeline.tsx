"use client";

import { useEffect, useState } from "react";
import { lifeCalibrationApi, type Timeline } from "@/app/_lib/life-calibration-client";
import { lifeCalibrationInputEnabled } from "@/lib/life-calibration/flags.mjs";
import { readDestinyProfileAccountId } from "@/app/_lib/profile-card-storage";
import { useTPick } from "@/lib/i18n/useT";
import { LIFE_COPY_KO, type LifeCopyKey } from "@/app/profile/life/life-copy";
import styles from "../_styles/diary.module.css";

export default function DiaryLifeTimeline() {
  const [enabled, setEnabled] = useState(false);
  const [result, setResult] = useState<Timeline | null>(null);
  const [failed, setFailed] = useState(false);
  const pick = useTPick("lifeCalibration", "ko");
  const t = (key: LifeCopyKey) => pick("lifeCalibration." + key, LIFE_COPY_KO[key]) || LIFE_COPY_KO[key];

  useEffect(() => {
    if (!lifeCalibrationInputEnabled({ search: location.search })) return;
    let version = 0;
    async function reload() {
      const id = ++version;
      const owner = readDestinyProfileAccountId();
      setResult(null);
      setFailed(false);
      setEnabled(Boolean(owner));
      if (!owner) return;
      const response = await lifeCalibrationApi.timeline();
      if (id !== version || owner !== readDestinyProfileAccountId()) return;
      if (response.ok) setResult(response.data);
      else if ([401, 403, 404].includes(response.status)) setEnabled(false);
      else setFailed(true);
    }
    void reload();
    window.addEventListener("cd:auth-changed", reload);
    window.addEventListener("storage", reload);
    window.addEventListener("pageshow", reload);
    document.addEventListener("destinyProfileChanged", reload);
    return () => {
      version++;
      window.removeEventListener("cd:auth-changed", reload);
      window.removeEventListener("storage", reload);
      window.removeEventListener("pageshow", reload);
      document.removeEventListener("destinyProfileChanged", reload);
    };
  }, []);

  if (!enabled || (!result && !failed)) return null;
  const query = new URLSearchParams({ profileId: result?.profileId || "", monthly: "1" });
  if (process.env.NODE_ENV === "development" && location.search.includes("lcPreview=1")) query.set("lcPreview", "1");
  return <section className={styles.card}>
    <h2 className={styles.cardTitle}>{t("timelineTitle")}</h2>
    {failed ? <p role="status">{t("errorTitle")}</p> : <>
      <ul>{result?.events.map(e => <li key={[e.year, e.month, e.domain].join("-")}>
        {[e.year, e.month].filter(Boolean).join(" · ")} · {e.domain ? t(("domain_" + e.domain) as LifeCopyKey) + " · " : ""}
        {t(({ good: "outcomeGood", bad: "outcomeBad", mixed: "outcomeMixed", ordinary: "outcomeOrdinary", unsure: "outcomeUnsure" } as Record<string, LifeCopyKey>)[e.outcome])}
      </li>)}</ul>
      <a className={styles.chip} href={"/profile/life/?" + query}>{t("monthlyCheckin")}</a>
    </>}
  </section>;
}
