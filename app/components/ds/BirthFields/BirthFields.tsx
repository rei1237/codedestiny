"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { selectedBirthProfileSeed, type AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import type { DestinyProfileCard } from "@/app/_lib/profile-card-storage";
import { useAiProfileSeed } from "@/app/hooks/useAiProfileSeed";
import { useSavedBirthProfiles } from "@/app/hooks/useSavedBirthProfiles";
import { maskBirthDateInput, normalizeBirthDateInput } from "@/lib/birthDateInput";
import { formatBirthTime, maskBirthTimeInput, normalizeBirthTime } from "@/lib/birthTimeInput";
import { useTPick } from "@/lib/i18n/useT";
import Button from "../Button/Button";
import styles from "./BirthFields.module.css";

/** 생년월일은 항상 보인다. 나머지는 fields 로 고른다. */
export type BirthFieldKey = "name" | "gender" | "calendar" | "time" | "place";

export type BirthFieldsProps = {
  value: AiPrefillSeed;
  onChange: (next: AiPrefillSeed) => void;
  fields?: readonly BirthFieldKey[];
  /** 상대 입력용. 저장 프로필을 읽지도 채우지도 않는다. */
  partner?: boolean;
  /** 항목별 오류 문장. 문장은 호출하는 쪽이 정한다. */
  errors?: Partial<Record<BirthFieldKey | "birthDate", string>>;
  /** 태어난 시간이 꼭 있어야 하는 상품. "몰라요"인 프로필은 완성으로 보지 않고 입력 칸을 펼친다. */
  timeRequired?: boolean;
  /** 시간 칸 바로 아래에 보일 안내. 언제 보일지는 호출하는 쪽이 정한다. */
  timeNote?: ReactNode;
};

const DEFAULT_FIELDS: readonly BirthFieldKey[] = ["name", "gender", "calendar", "time"];
const KO = {
  name: "이름", gender: "성별", female: "여성", male: "남성", birthDate: "생년월일", dateExample: "예: 1994-03-15",
  calendar: "양력·음력", solar: "양력", lunar: "음력", leap: "윤달", time: "태어난 시간", timeExample: "예: 14:30",
  timeUnknown: "모름", timeUnsure: "몰라요", timeInvalid: "00:00부터 23:59 사이로 입력해 주세요.", place: "태어난 곳", change: "바꾸기", other: "다른 사람으로 보기",
  saved: "저장된 프로필", manual: "직접 입력", loading: "저장된 정보를 불러오는 중이에요",
  loadError: "저장된 정보를 불러오지 못했어요. 직접 입력해 주세요.",
};
type Labels = typeof KO;

function useLabels(): Labels {
  const pick = useTPick(undefined, "ko");
  const out = {} as Labels;
  for (const key of Object.keys(KO) as (keyof Labels)[]) out[key] = pick(`ds.birthFields.${key}`, KO[key]) || KO[key];
  return out;
}

const cardId = (card: DestinyProfileCard) => String(card.id || card.profileId || "");

/** 화면에 있는 칸이 모두 찼는가. 하나라도 비면 요약으로 접지 않는다. */
function isComplete(seed: AiPrefillSeed, fields: readonly BirthFieldKey[], timeRequired: boolean): boolean {
  if (!seed.birthDate) return false;
  if (fields.includes("gender") && seed.gender !== "female" && seed.gender !== "male") return false;
  return !fields.includes("time") || Boolean(seed.birthTime) || (!timeRequired && seed.birthTimeUnknown === true);
}

/** 달력 항목을 보이지 않는 화면에서는 음력 프로필을 같은 날의 양력으로 바꿔 채운다(SavedBirthProfilePicker 와 같은 규칙). 못 바꾸면 null. */
async function fitCalendar(seed: AiPrefillSeed, showCalendar: boolean): Promise<AiPrefillSeed | null> {
  if (showCalendar || seed.calendarType !== "lunar") return seed;
  const { lunarToSolar } = await import("@/lib/korean-calendar");
  const [year, month, day] = (seed.birthDate || "").split("-").map(Number);
  const date = lunarToSolar(year, month, day, Boolean(seed.isLeapMonth));
  if (!date) return null;
  return { ...seed, birthDate: [date.year, String(date.month).padStart(2, "0"), String(date.day).padStart(2, "0")].join("-"), calendarType: "solar", isLeapMonth: false };
}

/** 생년월일시 입력 세트. 저장 프로필이 있으면 자동으로 채우고 요약 한 줄로 보여 준다. */
export default function BirthFields({ partner = false, fields = DEFAULT_FIELDS, ...rest }: BirthFieldsProps) {
  return partner ? <BirthInputs fields={fields} {...rest} /> : <SavedBirthFields fields={fields} {...rest} />;
}

type InnerProps = Omit<BirthFieldsProps, "partner" | "fields"> & { fields: readonly BirthFieldKey[] };

function SavedBirthFields({ value, onChange, fields, errors, timeRequired = false, timeNote }: InnerProps) {
  const text = useLabels();
  const { seed } = useAiProfileSeed();
  const { profiles, loading, error } = useSavedBirthProfiles();
  const [mode, setMode] = useState<"auto" | "summary" | "edit">("auto");
  const request = useRef(0);
  const selectId = useId();
  const showCalendar = fields.includes("calendar");
  /* 기본 프로필(useAiProfileSeed 가 돌려주는 현재 카드)이 먼저, 없으면 저장 목록의 첫 번째. */
  const candidate = seed?.birthDate
    ? { ...seed, birthTimeUnknown: seed.birthTimeUnknown === true || !seed.birthTime }
    : profiles[0] ? selectedBirthProfileSeed(profiles[0]) : null;
  const candidateKey = candidate?.birthDate ? JSON.stringify(candidate) : "";
  const untouched = !value.birthDate && !value.name;
  /* 요약만 보이는 동안에는 항목 옆 오류가 가려진다. 오류가 오면 입력 칸을 펼쳐 어느 칸인지 보이게 한다. */
  const hasError = Object.values(errors || {}).some(Boolean);
  const folded = mode === "summary" || (mode === "auto" && !untouched);
  useEffect(() => {
    if (hasError && folded) setMode("edit");
  }, [hasError, folded]);

  const fill = async (next: AiPrefillSeed) => {
    const mine = ++request.current;
    const fitted = await fitCalendar(next, showCalendar).catch(() => null);
    if (mine !== request.current) return;
    if (!fitted) { setMode("edit"); return; }
    onChange(fitted);
    setMode(isComplete(fitted, fields, timeRequired) ? "summary" : "edit");
  };
  const startOver = () => { request.current++; onChange({}); setMode("edit"); };

  useEffect(() => {
    if (mode !== "auto" || !candidateKey || !untouched) return;
    void fill(JSON.parse(candidateKey) as AiPrefillSeed);
    // 후보가 생긴 순간 한 번만 채운다. 사용자가 이미 입력을 시작했으면(untouched=false) 덮어쓰지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateKey, mode, untouched]);

  if (mode === "auto" && untouched && (loading || candidateKey)) {
    return (
      <div className={styles.skeleton} role="status" aria-label={text.loading}>
        <span /><span /><span />
      </div>
    );
  }

  if (folded && isComplete(value, fields, timeRequired) && !hasError) {
    const summary = [
      fields.includes("name") ? value.name : "",
      value.birthDate,
      showCalendar ? (value.calendarType === "lunar" ? text.lunar + (value.isLeapMonth ? ` ${text.leap}` : "") : text.solar) : "",
      fields.includes("time") ? (value.birthTimeUnknown || !value.birthTime ? `${text.time} ${text.timeUnknown}` : value.birthTime) : "",
      fields.includes("place") ? value.city : "",
    ].filter(Boolean).join(" · ");
    return (
      <div className={styles.summary}>
        <p className={styles.summaryText}>{summary}</p>
        <div className={styles.summaryActions}>
          <Button tier="secondary" onClick={() => setMode("edit")}>{text.change}</Button>
          <Button tier="tertiary" onClick={startOver}>{text.other}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.stack}>
      {error && !candidateKey ? <p className={styles.note} role="status">{text.loadError}</p> : null}
      {profiles.length > 1 || (profiles.length === 1 && value.profileId !== cardId(profiles[0])) ? (
        <div className={styles.field}>
          <label className={styles.label} htmlFor={selectId}>{text.saved}</label>
          <select id={selectId} className={styles.control} value={profiles.some((card) => cardId(card) === value.profileId) ? value.profileId : ""}
            onChange={(event) => {
              const card = profiles.find((item) => cardId(item) === event.target.value);
              if (card) void fill(selectedBirthProfileSeed(card));
              else onChange({ ...value, profileId: "" });
            }}>
            <option value="">{text.manual}</option>
            {profiles.map((card) => <option key={cardId(card)} value={cardId(card)}>{[card.name, card.birthDate].filter(Boolean).join(" · ") || text.saved}</option>)}
          </select>
        </div>
      ) : null}
      <BirthInputs value={value} onChange={(next) => { request.current++; if (mode === "auto") setMode("edit"); onChange(next); }} fields={fields} errors={errors} timeNote={timeNote} />
    </div>
  );
}

function BirthInputs({ value, onChange, fields, errors = {}, timeNote }: InnerProps) {
  const text = useLabels();
  const id = useId();
  const [dateText, setDateText] = useState(value.birthDate || "");
  const [timeText, setTimeText] = useState(() => formatBirthTime(value.birthTime || ""));
  const [timeInvalid, setTimeInvalid] = useState(false);
  /* 밖에서 값이 바뀌었을 때만(프로필 채움 등) 칸을 맞춘다. 치는 중인 미완성 글자는 덮어쓰지 않는다. */
  useEffect(() => {
    if ((value.birthDate || "") !== normalizeBirthDateInput(dateText)) setDateText(value.birthDate || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.birthDate]);
  useEffect(() => {
    if ((value.birthTime || "") !== normalizeBirthTime(timeText)) setTimeText(formatBirthTime(value.birthTime || ""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.birthTime]);

  const set = (patch: Partial<AiPrefillSeed>) => onChange({ ...value, ...patch });
  const timeError = errors.time || (timeInvalid ? text.timeInvalid : "");
  const calendar = value.calendarType === "lunar" ? (value.isLeapMonth ? "leap" : "lunar") : "solar";
  const describe = (key: string, message?: string) => (message ? `${id}-${key}-error` : undefined);
  const errorLine = (key: string, message?: string) => (message ? <p className={styles.error} id={`${id}-${key}-error`} role="alert">{message}</p> : null);

  return (
    <div className={styles.stack}>
      {fields.includes("name") ? (
        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${id}-name`}>{text.name}</label>
          <input id={`${id}-name`} className={styles.control} type="text" maxLength={30} autoComplete="nickname" value={value.name || ""}
            aria-invalid={errors.name ? true : undefined} aria-describedby={describe("name", errors.name)} onChange={(event) => set({ name: event.target.value })} />
          {errorLine("name", errors.name)}
        </div>
      ) : null}

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-date`}>{text.birthDate}</label>
        <input id={`${id}-date`} className={styles.control} type="text" inputMode="numeric" autoComplete="bday" maxLength={10} placeholder={text.dateExample} value={dateText}
          aria-invalid={errors.birthDate ? true : undefined} aria-describedby={describe("birthDate", errors.birthDate)}
          onChange={(event) => { const masked = maskBirthDateInput(event.target.value); setDateText(masked); set({ birthDate: normalizeBirthDateInput(masked) }); }} />
        {errorLine("birthDate", errors.birthDate)}
      </div>

      {fields.includes("calendar") ? (
        <fieldset className={styles.group} role="radiogroup" aria-invalid={errors.calendar ? true : undefined} aria-describedby={describe("calendar", errors.calendar)}>
          <legend className={styles.label}>{text.calendar}</legend>
          <div className={styles.choices}>
            {(["solar", "lunar", "leap"] as const).map((option) => (
              <label key={option} className={styles.choice}>
                <input type="radio" name={`${id}-calendar`} checked={calendar === option}
                  onChange={() => set({ calendarType: option === "solar" ? "solar" : "lunar", isLeapMonth: option === "leap" })} />
                {option === "leap" ? `${text.lunar} ${text.leap}` : text[option]}
              </label>
            ))}
          </div>
          {errorLine("calendar", errors.calendar)}
        </fieldset>
      ) : null}

      {fields.includes("time") ? (
        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${id}-time`}>{text.time}</label>
          <div className={styles.timeRow}>
            <input id={`${id}-time`} className={styles.control} type="text" inputMode="numeric" autoComplete="off" maxLength={5}
              placeholder={value.birthTimeUnknown ? undefined : text.timeExample} value={value.birthTimeUnknown ? "" : timeText} disabled={Boolean(value.birthTimeUnknown)}
              aria-invalid={timeError ? true : undefined} aria-describedby={describe("time", timeError)}
              onChange={(event) => { const masked = maskBirthTimeInput(event.target.value); setTimeText(masked); setTimeInvalid(false); set({ birthTime: normalizeBirthTime(masked), birthTimeUnknown: false }); }}
              onBlur={() => { const normalized = normalizeBirthTime(timeText); if (normalized) setTimeText(normalized); else if (timeText) setTimeInvalid(true); }} />
            <label className={styles.choice}>
              <input type="checkbox" checked={Boolean(value.birthTimeUnknown)}
                onChange={(event) => { setTimeInvalid(false); if (event.target.checked) setTimeText(""); set(event.target.checked ? { birthTime: "", birthTimeUnknown: true } : { birthTimeUnknown: false }); }} />
              {text.timeUnsure}
            </label>
          </div>
          {errorLine("time", timeError)}
          {timeNote}
        </div>
      ) : null}

      {fields.includes("gender") ? (
        <fieldset className={styles.group} role="radiogroup" aria-invalid={errors.gender ? true : undefined} aria-describedby={describe("gender", errors.gender)}>
          <legend className={styles.label}>{text.gender}</legend>
          <div className={styles.choices}>
            {(["female", "male"] as const).map((option) => (
              <label key={option} className={styles.choice}>
                <input type="radio" name={`${id}-gender`} checked={value.gender === option} onChange={() => set({ gender: option })} />
                {text[option]}
              </label>
            ))}
          </div>
          {errorLine("gender", errors.gender)}
        </fieldset>
      ) : null}

      {fields.includes("place") ? (
        <div className={styles.field}>
          <label className={styles.label} htmlFor={`${id}-place`}>{text.place}</label>
          {/* 도시 글자를 고치면 저장돼 있던 좌표·시간대는 더 이상 그 도시의 것이 아니므로 비운다. */}
          <input id={`${id}-place`} className={styles.control} type="text" maxLength={60} autoComplete="off" value={value.city || ""}
            aria-invalid={errors.place ? true : undefined} aria-describedby={describe("place", errors.place)}
            onChange={(event) => set({ city: event.target.value, latitude: "", longitude: "", timezone: "" })} />
          {errorLine("place", errors.place)}
        </div>
      ) : null}
    </div>
  );
}
