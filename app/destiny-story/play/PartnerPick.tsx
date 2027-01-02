"use client";

import { useEffect, useState } from "react";
import Button from "@/app/components/ds/Button/Button";
import { authFetch } from "@/app/_lib/auth-client";
import { fillCopy } from "../shelf-copy";
import { PARTNER_COPY_KO } from "./play-copy.mjs";
import styles from "./play.module.css";

// 응답 모양의 정본은 lib/destiny-story/engine/partner.mjs 의 storyPartnerCard 다.
export type Bond = { key: string; value: number };
export type Partner = { id: string; name: string; type: string; line: string; art: string; face?: { x: number; y: number; w: number; h: number }; bonds: Bond[]; total: number };
type Props = { profileId: string; packKey: string; starting: boolean; onStart: (partnerId: string) => void; onBack: () => void };
type Gender = "" | "M" | "F";

const copy: Record<string, string> = PARTNER_COPY_KO;
const GENDERS: Gender[] = ["", "F", "M"];
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
// 캐릭터 시트 전체 그림에서 얼굴 컷만 보이도록 창 안에서 그림을 키우고 옮긴다.
const faceStyle = (face: Partner["face"]) => {
  const { x, y, w, h } = face || { x: 0.06, y: 0.015, w: 0.22, h: 0.293 };
  return { width: `${100 / w}%`, left: `${-(x / w) * 100}%`, top: `${-(y / h) * 100}%` };
};
export const isPartner = (value: unknown): value is Partner => {
  const partner = value as Partner | null;
  return Boolean(partner && typeof partner.id === "string" && typeof partner.name === "string" && Array.isArray(partner.bonds));
};

/** 타고난 합 네 갈래. 계산값이라 이야기 속 선택으로 바뀌지 않는다. */
export function BondList({ bonds, name }: { bonds: Bond[]; name: string }) {
  return (
    <ul className={styles.bonds} aria-label={fillCopy(copy.bondsAria, { name })}>
      {bonds.map((bond) => {
        const value = clamp(bond.value);
        const label = copy[`bond.${bond.key}`] || bond.key;
        return (
          <li key={bond.key} className={styles.bond}>
            <span className={styles.bondName}>{label}</span>
            <span className={styles.meter} role="img" aria-label={fillCopy(copy.bondAria, { label, value: String(value) })}>
              <span className={styles.base} style={{ width: `${value}%` }} />
            </span>
            <span className={styles.statValue} aria-hidden="true">{value}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** 상대 고르기. 내 명식과 타고난 합이 높은 세 사람을 보여 주고, 독자가 한 사람을 고른다. */
export default function PartnerPick({ profileId, packKey, starting, onStart, onBack }: Props) {
  const [gender, setGender] = useState<Gender>("");
  const [partners, setPartners] = useState<Partner[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState("");

  useEffect(() => {
    let cancelled = false;
    setPartners(null);
    setFailed(false);
    const query = new URLSearchParams({ profileId, packKey });
    if (gender) query.set("gender", gender);
    void authFetch(`/api/destiny-story/sessions/partners?${query}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        const list: Partner[] = response.ok && Array.isArray(data?.partners) ? data.partners.filter(isPartner) : [];
        if (!list.length) { setFailed(true); return; }
        setPartners(list);
        setPicked((current) => (list.some((partner) => partner.id === current) ? current : list[0].id));
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [profileId, packKey, gender]);

  return (
    <section className={styles.consult} aria-labelledby="destiny-partner-title" data-play="partner-room">
      <header>
        <p className={styles.kicker}>{copy.kicker}</p>
        <h1 className={styles.consultTitle} id="destiny-partner-title">{copy.title}</h1>
      </header>
      <p className={styles.sub}>{copy.lead}</p>

      <fieldset className={styles.segment} disabled={starting}>
        <legend className={styles.srOnly}>{copy.genderLabel}</legend>
        {GENDERS.map((value) => (
          <label key={value || "all"} className={styles.segmentItem} data-on={gender === value || undefined}>
            <input type="radio" name="destiny-partner-gender" value={value} checked={gender === value} onChange={() => setGender(value)} />
            {copy[`gender.${value || "all"}`]}
          </label>
        ))}
      </fieldset>

      {failed ? <p className={styles.alert} role="alert">{copy.error}</p> : null}
      {!partners && !failed ? <p className={styles.sub} role="status">{copy.loading}</p> : null}
      {partners ? (
        <fieldset className={styles.partners} disabled={starting} data-play="partners">
          <legend className={styles.srOnly}>{copy.title}</legend>
          {partners.map((partner) => (
            <label key={partner.id} className={styles.partner} data-on={picked === partner.id || undefined} data-partner={partner.id}>
              <input
                className={styles.srOnly} type="radio" name="destiny-partner" value={partner.id}
                checked={picked === partner.id} onChange={() => setPicked(partner.id)}
              />
              {/* eslint-disable-next-line @next/next/no-img-element -- 기존 캐릭터 원본 그림을 그대로 쓴다(변형 금지). 설정 시트에서 얼굴 구역만 창으로 보여 준다. */}
              <span className={styles.partnerArt} style={{ aspectRatio: "1" }}>
                <img src={encodeURI(partner.art)} alt="" decoding="async" style={faceStyle(partner.face)} />
              </span>
              <span className={styles.partnerText}>
                <span className={styles.partnerName}>{partner.name}</span>
                <span className={styles.partnerType}>{partner.type}</span>
                <span className={styles.partnerLine}>{partner.line}</span>
              </span>
              <span className={styles.partnerBonds}>
                <span className={styles.bondTotal}>{fillCopy(copy.total, { n: String(clamp(partner.total)) })}</span>
                <BondList bonds={partner.bonds} name={partner.name} />
              </span>
            </label>
          ))}
        </fieldset>
      ) : null}
      <p className={styles.sub}>{copy.note}</p>

      <div className={styles.consultActions}>
        <Button tier="primary" size="lg" block loading={starting} disabled={!partners || !picked} onClick={() => onStart(picked)} data-play="partner-start">
          {copy.begin}
        </Button>
        {starting ? <p className={styles.sub} role="status">{copy.beginNote}</p> : (
          <button type="button" className={styles.textButton} onClick={onBack} data-play="partner-back">{copy.back}</button>
        )}
      </div>
    </section>
  );
}
