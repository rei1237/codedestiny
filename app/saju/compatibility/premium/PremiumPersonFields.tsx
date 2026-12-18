"use client";

import { useState } from "react";
import DestinyIcon from "@/app/components/icons/DestinyIcon";
import BirthTimeInput from "@/app/components/BirthTimeInput";
import { birthDateTextInputProps } from "@/lib/birthDateInputProps";
import type { PremiumPerson } from "./_lib/premium-delivery";
import styles from "./premium.module.css";

export default function PersonFields({ legend, person, onChange }: { legend: string; person: PremiumPerson; onChange: (next: PremiumPerson) => void }) {
  const [invalidDate, setInvalidDate] = useState(false);
  const set = <K extends keyof PremiumPerson>(key: K, value: PremiumPerson[K]) => onChange({ ...person, [key]: value });
  return (
    <div className={styles.sheet}>
      <fieldset className={styles.person}>
        <legend><span><DestinyIcon name="heart" variant="soft" size={18} />{legend}</span></legend>
        <div className={styles.row}>
          <label className={styles.field}>
            생년월일
            <input {...birthDateTextInputProps(person.birthDate, (next) => set("birthDate", next), setInvalidDate)} placeholder="생일 8자리" required />
          </label>
          <label className={styles.field}>
            양력·음력
            <select value={person.calendarType} onChange={(event) => set("calendarType", event.target.value === "lunar" ? "lunar" : "solar")}>
              <option value="solar">양력</option>
              <option value="lunar">음력</option>
            </select>
          </label>
        </div>
        {invalidDate ? <p className={styles.error} role="alert">생년월일 여덟 자리를 확인해 주세요.</p> : null}
        {person.calendarType === "lunar" ? (
          <label className={styles.check}>
            <input type="checkbox" checked={person.isLeapMonth} onChange={(event) => set("isLeapMonth", event.target.checked)} />
            윤달에 태어났어요
          </label>
        ) : null}
        <div className={styles.row}>
          <label className={styles.field}>
            태어난 시간
            <BirthTimeInput value={person.birthTime} disabled={person.birthTimeUnknown} onChange={(event) => set("birthTime", event.target.value)} />
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={person.birthTimeUnknown} onChange={(event) => onChange({ ...person, birthTimeUnknown: event.target.checked, birthTime: event.target.checked ? "" : person.birthTime })} />
            시간 모름
          </label>
        </div>
        <div className={styles.row}>
          <fieldset className={styles.gender}>
            <legend>성별</legend>
            {(["female", "male"] as const).map((value) => (
              <label key={value} className={styles.choice}>
                <input type="radio" name={`${legend}-gender`} value={value} checked={person.gender === value} onChange={() => set("gender", value)} required />
                {value === "female" ? "여성" : "남성"}
              </label>
            ))}
          </fieldset>
          <label className={styles.field}>
            <span>이름 <span className={styles.optional}>(선택)</span></span>
            <input type="text" maxLength={20} placeholder="애칭 가능" value={person.name} onChange={(event) => set("name", event.target.value)} autoComplete="off" />
          </label>
        </div>
      </fieldset>
    </div>
  );
}
