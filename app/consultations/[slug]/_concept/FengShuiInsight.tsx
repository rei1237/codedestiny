import type { ReactNode } from "react";
import { ELEMENT_GUIDE } from "@/lib/saju/remedy/methods.mjs";
import type { ConceptResult } from "./concept-api";
import styles from "./feng-shui.module.css";

// 결제 당시 저장된 근거만 보여 준다. 새로 계산하거나 원문에서 개인 정보를 추정하지 않는다.
type Facts = ConceptResult["homeFacts"];
const colors: Record<string, string[]> = {
  목: ["#e8decb", "#276f69", "#b6c4ab"],
  화: ["#fff1d9", "#984e3f", "#efbf9c"],
  토: ["#ddc6a4", "#b78b56", "#eed7af"],
  금: ["#dbdcdc", "#fffdf5", "#efe8d6"],
  수: ["#edeae3", "#213654", "#96a9b5"],
};

function Inset({ label, children }: { label: string; children: ReactNode }) {
  return <aside className={styles.inset}><div className={styles.legend}>{label}</div>{children}</aside>;
}

export function FengShuiInsight({ id, facts }: { id: string; facts: Facts }) {
  if (!facts?.length) return null;
  const fact = (key: string) => facts.find(row => row?.id === key);
  function value(key: string, field: string) {
    const obj = fact(key)?.value;
    const part = obj && typeof obj === "object" ? obj[field] : null;
    return typeof part === "string" ? part : "";
  }
  const label = (key: string) => fact(key)?.label || "";
  const focus = value("homeBalance", "focus");
  if (id === "temperament") {
    // 이전 저장본에는 오행 개수가 없는 경우도 있다. 다섯 값이 모두 확인될 때만 표시한다.
    const summary = fact("elementBalance")?.value;
    if (typeof summary !== "string") return null;
    const counts = new Map(Array.from(summary.matchAll(/([목화토금수])\s+(\d+)/gu), m => [m[1], m[2]]));
    if (counts.size !== 5) return null;
    return <Inset label={label("elementBalance")}>
      <div className={styles.elements}>
        {Object.values(ELEMENT_GUIDE).map(({ el, han }) => (
          <div key={el}><i aria-hidden="true" style={{ backgroundColor: colors[el][1], color: el === "금" || el === "토" ? "#3c3024" : "white" }}>{han}</i>
            <span>{el} <b>{counts.get(el)}</b></span>
          </div>
        ))}
      </div>
    </Inset>;
  }
  if (id === "color") {
    const names = ["base", "accent", "softer"].map(key => value("homePalette", key));
    if (!Object.hasOwn(colors, focus) || names.some(name => !name)) return null;
    return <Inset label={label("homePalette")}>
      <div className={styles.swatches}>{names.map((name, i) => (
        <div key={name}><i style={{ backgroundColor: colors[focus][i] }} />{name}</div>
      ))}</div>
    </Inset>;
  }
  if (id === "direction") {
    const place = value("homeDirection", "place");
    const angle = [ELEMENT_GUIDE.water, ELEMENT_GUIDE.wood, ELEMENT_GUIDE.fire, ELEMENT_GUIDE.metal].findIndex(item => item.direction === place);
    if (!place || (angle < 0 && place !== ELEMENT_GUIDE.earth.direction)) return null;
    return <Inset label={label("homeDirection")}>
      <div className={styles.bearing}>
        <svg aria-hidden="true" width="70" height="70" viewBox="0 0 80 80" fill="none">
          <g stroke="currentColor"><circle cx="40" cy="40" r="37"/><circle cx="40" cy="40" r="31" strokeDasharray="1 4.41"/>
            <path d="M40 2V14M40 66V78M2 40H14M66 40H78"/></g>
          {angle < 0 ? <circle cx="40" cy="40" r="13" stroke="currentColor"/> :
            <g transform={`rotate(${angle * 90} 40 40)`}><path fill="currentColor" d="M40 10L47 40H33Z"/><path stroke="currentColor" d="M33 40H47L40 70Z"/></g>}
          <circle cx="40" cy="40" r="4" fill="currentColor"/>
        </svg>
        <strong>{place}</strong>
      </div>
    </Inset>;
  }
  if (id === "home-stars") {
    const stars = ["ziweiHomeStars", "ziweiRestStars"].map(key => {
      const row = fact(key);
      const main = row?.detail?.main;
      const names = Array.isArray(main) ? main.map(star => star?.name).filter(Boolean) : [];
      return names?.length ? <div key={key}><dt>{row?.label}</dt><dd>{names.join(" · ")}</dd></div> : null;
    });
    return stars.every(Boolean) ? <dl className={styles.stars}>{stars}</dl> : null;
  }
  const pairs: Record<string, [string, ...string[]]> = {
    balance: ["homeBalance", "focus", "cue"],
    "entry-air": ["homeRoutine", "entrance", "air"],
    "living-sleep": ["homeBalance", "habit"],
    items: ["homeItems", "item", "spot"],
    region: ["homeRegion", "first", "second"],
    pet: ["homePet", "example", "fit"],
    protection: ["homeRoutine", "protection"],
    practice: ["homeRoutine", "today", "check"],
  };
  if (!Object.hasOwn(pairs, id)) return null;
  const [key, ...fields] = pairs[id];
  const lines = fields.map(field => value(key, field));
  return lines.every(Boolean) ? <Inset label={label(id === "living-sleep" ? "homeRoutine" : key)}>
    {lines.map(line => <div key={line} className={styles.point}>{line}</div>)}
  </Inset> : null;
}
