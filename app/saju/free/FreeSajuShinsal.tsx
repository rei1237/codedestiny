"use client";

// 무료 만세력 신살 풀이(한국어). 문장과 순서는 readFreeSajuShinsal 이 정하고 여기서는 보여 주기만 한다.
// FREE_SAJU_SHINSAL_READING_ENABLED 가 켜져 reading.shinsalReading 이 있을 때만 그린다.
import { useId } from "react";
import type { NatalPillars } from "@/lib/free-saju/compute";
import type { ShinsalReading, ShinsalReadings } from "@/lib/free-saju/shinsal-reading";
import styles from "./free-saju-result.module.css";

const COLUMNS = [["hour", "시"], ["day", "일"], ["month", "월"], ["year", "년"]] as const;

/** 한자와 괄호 속 읽기, 뒤에 붙는 조사가 줄 끝에서 갈라지지 않게 묶는다. 글자는 바꾸지 않는다. */
function keep(text: string) {
  return text.split(/([가-힣]*[\u4e00-\u9fff]*\([가-힣\u4e00-\u9fff]+\)[가-힣]*[.,]?)/).map((part, i) => (i % 2 ? <span key={i} className={styles.keep}>{part}</span> : part));
}

/** 원국표가 화면 밖에 있어도 근거 글자를 볼 수 있는 작은 표. 같은 내용을 "어디에 있나"가 글로 읽어 준다. */
function Strip({ pillars, cells }: { pillars: NatalPillars; cells: string[] }) {
  return <div className={styles.strip} aria-hidden="true">
    {COLUMNS.map(([id, label]) => <span key={id}>
      <small>{label}</small>
      {(["stem", "branch"] as const).map((position, i) => <b key={position} data-hit={cells.includes(`${id}:${position}`) || undefined}>{pillars[id]?.[i] || "?"}</b>)}
    </span>)}
  </div>;
}

function Answers({ item, pillars }: { item: ShinsalReading; pillars: NatalPillars }) {
  return <>
    <Strip pillars={pillars} cells={item.cells} />
    <dl className={styles.answers}>
      <div><dt>어디에 있나</dt><dd>{keep(item.where)}</dd>{item.pillarMeaning ? <dd>{keep(item.pillarMeaning)}</dd> : null}</div>
      <div><dt>왜 붙었나</dt><dd>{keep(item.why)}</dd></div>
      <div data-mine><dt>내 사주에서는</dt>{item.modifiers.map((line) => <dd key={line.text}>{keep(line.text)}</dd>)}</div>
      <div><dt>힘이 되게 쓰려면</dt><dd>{item.useIt}</dd></div>
      <div><dt>이럴 때 조심</dt><dd>{item.watchOut}</dd></div>
    </dl>
  </>;
}

type Props = { pillars: NatalPillars; readings: ShinsalReadings; openId: string | null; onOpen: (id: string | null) => void };

export default function FreeSajuShinsal({ pillars, readings, openId, onOpen }: Props) {
  const uid = useId();
  const [first, ...rest] = readings.items;
  return <>
    <article className={styles.top}>
      <p className={styles.eyebrow}>{rest.length ? `${readings.items.length}가지 중 가장 뚜렷한 이름` : "내 사주에서 가장 뚜렷한 이름"}</p>
      <h4>{first.name}</h4>
      <p>{first.oneLiner}</p>
      <Answers item={first} pillars={pillars} />
    </article>
    {rest.length ? <div className={styles.rest}>
      <h4>나머지 이름</h4>
      <p className={styles.quiet}>누르면 풀이와 근거가 된 글자를 볼 수 있어요.</p>
      <ul>{rest.map((item) => {
        const open = openId === item.id;
        return <li key={item.id} data-open={open || undefined}>
          <button type="button" aria-expanded={open} aria-controls={`${uid}-${item.id}`} onClick={() => onOpen(open ? null : item.id)}>
            <b>{item.name}</b><span>{item.oneLiner}</span><small>{keep(item.where)}</small>
          </button>
          <div id={`${uid}-${item.id}`} hidden={!open}>{open ? <Answers item={item} pillars={pillars} /> : null}</div>
        </li>;
      })}</ul>
    </div> : null}
    {pillars.hour ? null : <p className={styles.quiet}>태어난 시간을 알면 시주의 신살까지 볼 수 있어요.</p>}
    <details className={styles.twelve}>
      <summary>12신살 따로 보기</summary>
      <p className={styles.quiet}>12신살은 기준에 따라 이름이 달라져요. 두 기준을 섞지 않고 따로 적었어요.</p>
      {([["태어난 해(년지) 기준", readings.twelve.year], ["태어난 날(일지) 기준", readings.twelve.day]] as const).map(([title, rows]) => <div key={title}>
        <h4>{title}</h4>
        <ul>{rows.map((row) => <li key={row.pillar}><b>{row.name}</b><small>{row.place}</small><span>{row.meaning}</span></li>)}</ul>
      </div>)}
    </details>
  </>;
}
