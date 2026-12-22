"use client";

import { useEffect, useState } from "react";

export type BirthPlace = { city: string; country?: string; latitude: number; longitude: number; timezone: string };
type Group = NonNullable<Window["BIRTH_PLACE_GROUPS"]>[number];

/**
 * 점성 상담의 출생지. 초융합·베다와 같은 도시 목록(/js/birth-place-groups.js)을 쓴다.
 * 고르지 않으면 비운 채로 보낸다 — 서울 같은 값을 대신 넣지 않는다.
 */
export default function BirthPlaceSelect({ value, onChange, id, hint }: { id?: string; hint?: string; value?: BirthPlace; onChange: (place?: BirthPlace) => void }) {
  const [groups, setGroups] = useState<Group[]>([]);

  useEffect(() => {
    const apply = () => setGroups(window.BIRTH_PLACE_GROUPS || []);
    if (window.BIRTH_PLACE_GROUPS?.length) { apply(); return; }
    let script = document.querySelector<HTMLScriptElement>('script[src="/js/birth-place-groups.js"]');
    if (!script) {
      script = document.createElement("script");
      script.src = "/js/birth-place-groups.js";
      document.head.appendChild(script);
    }
    script.addEventListener("load", apply, { once: true });
    return () => script.removeEventListener("load", apply);
  }, []);

  const select = (label: string) => {
    const place = groups.flatMap((group) => group.places || []).find((item) => item.label === label);
    onChange(place && { city: place.label, country: place.label.split("·")[0].trim(), latitude: place.lat, longitude: place.lon, timezone: place.tz });
  };

  return <label>태어난 곳 <em>(모르면 비워두세요)</em>
    <select id={id} value={value?.city || ""} onChange={(event) => select(event.target.value)}>
      <option value="">선택 안 함</option>
      {value && !groups.some(group => group.places?.some(place => place.label === value.city)) && <option value={value.city}>{value.city}</option>}
      {groups.map((group) => <optgroup key={group.label} label={group.label}>{group.places?.map((place) => <option key={place.label} value={place.label}>{place.label}</option>)}</optgroup>)}
    </select>
    <em>{hint ?? (value ? "태어난 시각까지 알면 상승궁도 읽어드려요." : "비워두면 태양과 행성의 자리로 읽어드려요.")}</em>
  </label>;
}
