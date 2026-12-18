import type { CSSProperties } from "react";
import {
  ZIWEI_BIRTH_TIME_BLOCK_DETAIL,
  ZIWEI_BIRTH_TIME_STATEMENT,
  ZIWEI_CHART_TIME_UNKNOWN_DETAIL,
  ZIWEI_TIME_FREE_ALTERNATIVES,
} from "@/lib/ziwei/birth-time-requirement.mjs";

type Tone = "dark" | "light";

const PALETTE: Record<Tone, { text: string; muted: string; border: string; background: string; link: string; strong: string }> = {
  dark: { text: "#efe8ff", muted: "#d8cdee", border: "rgba(245,217,145,.45)", background: "rgba(245,217,145,.10)", link: "#f5d991", strong: "#fff4d6" },
  light: { text: "#2b2440", muted: "#4f4766", border: "#d9c9a3", background: "#fbf6ea", link: "#6b3fb5", strong: "#1f1830" },
};

function boxStyle(tone: Tone): CSSProperties {
  const color = PALETTE[tone];
  return { border: `1px solid ${color.border}`, background: color.background, color: color.text, borderRadius: 10, padding: "12px 14px", lineHeight: 1.6, fontSize: 14, wordBreak: "keep-all", overflowWrap: "anywhere" };
}

/** 시간 칸 근처와 새 자미 결과 첫머리에 싣는 한 줄 안내. */
export function ZiweiBirthTimeStatement({ tone = "dark", className }: { tone?: Tone; className?: string }) {
  return (
    <p className={className} role="note" data-ziwei-birth-time-statement="" style={{ ...boxStyle(tone), ...(className ? {} : { margin: 0 }) }}>
      {ZIWEI_BIRTH_TIME_STATEMENT}
    </p>
  );
}

/** "출생시간 모름"을 고른 사람에게 진행할 수 없는 이유와 시간 없이 볼 수 있는 상담을 보인다.
 *  variant="chart"는 무료 명반 자리에 정오 명반 대신 싣는 안내다(2026-12-19). */
export function ZiweiBirthTimeRequired({ tone = "dark", className, onUnknownCleared, variant = "consultation" }: { tone?: Tone; className?: string; onUnknownCleared?: () => void; variant?: "consultation" | "chart" }) {
  const color = PALETTE[tone];
  const chart = variant === "chart";
  return (
    <div className={className} role={chart ? "note" : "alert"} {...(chart ? { "data-ziwei-chart-time-unknown": "" } : { "data-ziwei-birth-time-required": "" })} style={{ ...boxStyle(tone), display: "grid", gap: 8 }}>
      <strong style={{ color: color.strong, fontSize: 15 }}>{ZIWEI_BIRTH_TIME_STATEMENT}</strong>
      <span style={{ color: color.muted }}>{chart ? ZIWEI_CHART_TIME_UNKNOWN_DETAIL : ZIWEI_BIRTH_TIME_BLOCK_DETAIL}</span>
      <span style={{ color: color.muted }}>태어난 시간 없이도 볼 수 있는 상담</span>
      <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
        {ZIWEI_TIME_FREE_ALTERNATIVES.map((item) => (
          <li key={item.id}>
            <a href={item.href} style={{ color: color.link, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>{item.label}</a>
            <span style={{ color: color.muted }}> · {item.note}</span>
          </li>
        ))}
      </ul>
      {onUnknownCleared ? (
        <button type="button" onClick={onUnknownCleared} style={{ justifySelf: "start", minHeight: 44, padding: "0 14px", borderRadius: 8, border: `1px solid ${color.border}`, background: "transparent", color: color.link, fontWeight: 700, cursor: "pointer" }}>
          태어난 시간 입력하기
        </button>
      ) : null}
    </div>
  );
}
