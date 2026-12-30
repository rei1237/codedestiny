import { chapterEvidence } from "@/app/yeongnyangi/_lib/chapter-evidence";
import { sajuFacts, timingRows, type TimingRow } from "@/app/yeongnyangi/_lib/reading-visuals";
import { elementOfBranch, elementOfStem, FIVE_ELEMENT_TOKENS, type FiveElement } from "@/lib/five-element-colors";
import type { ChatConsultation } from "../consultation-api";
import { DOMAINS } from "./question-order";
import styles from "./question.module.css";

const HANJA = "甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥";
const HANGUL = "갑을병정무기경신임계자축인묘진사오미신유술해";
const read = (text: string) => [...text].map((letter) => HANGUL[HANJA.indexOf(letter)] || letter).join("");

const ELEMENTS: Record<FiveElement, { name: string; power: string }> = {
  목: { name: "나무", power: "시작하고 뻗어 가는 힘" },
  화: { name: "불", power: "표현하고 드러내는 힘" },
  토: { name: "흙", power: "품고 지키는 힘" },
  금: { name: "쇠", power: "가르고 매듭짓는 힘" },
  수: { name: "물", power: "생각하고 스며드는 힘" },
};
const PILLARS = { 시주: "태어난 시", 일주: "태어난 날", 월주: "태어난 달", 년주: "태어난 해" };

const MEANINGS: Record<string, string> = {
  태양: "타고난 기질", 달: "마음과 감정", 수성: "말과 생각", 금성: "사랑과 취향", 화성: "행동하는 힘", 목성: "넓어지는 복", 토성: "책임과 인내",
  상승점: "처음 보이는 모습", 라그나: "삶을 대하는 태도", "달의 자리": "마음이 편해지는 방식", "나의 본명숙": "타고난 별자리",
  명궁: "나의 중심", 형제궁: "형제와 동료", 부부궁: "연애와 배우자", 자녀궁: "아이와 내가 만든 것", 재백궁: "돈을 벌고 쓰는 방식", 질액궁: "몸과 생활 습관",
  천이궁: "밖에서의 모습", 노복궁: "친구와 주변 사람", 관록궁: "일과 역할", 전택궁: "집과 재산", 복덕궁: "마음의 여유", 부모궁: "부모와 윗사람",
};
const meaningOf = (label: string) => MEANINGS[label.split(" · ").find((part) => MEANINGS[part]) || ""];

const names = (rows: { label: string }[]) => rows.map((row) => ELEMENTS[row.label as FiveElement].name).join(", ");
/** 막대 아래 한 줄. 계산된 값만 읽고, 많고 적음을 좋고 나쁨으로 말하지 않는다. */
function elementNote(rows: { label: string; value: number }[], surface: boolean) {
  const most = Math.max(...rows.map((row) => row.value));
  const top = rows.filter((row) => row.value === most);
  const none = surface ? rows.filter((row) => row.value === 0) : [];
  const lead = top.length > 1
    ? `${names(top)} 기운이 나란히 가장 ${surface ? "많아요" : "커요"}.`
    : `${names(top)} 기운이 가장 ${surface ? "많아요" : "커요"}. ${ELEMENTS[top[0].label as FiveElement].power}이 두드러지는 사주예요.`;
  return none.length ? `${lead} ${names(none)} 기운은 겉에 보이는 글자에는 없어요.` : lead;
}

const day = (value: string) => {
  const [year, month] = value.split("-");
  return month ? `${year}년 ${Number(month)}월` : `${year}년`;
};
/** 지금 지나는 시기만. 같은 구간이 두 번 저장된 자료는 한 번만 그린다. */
const currentTimes = (rows: TimingRow[]) => rows.filter((row, index) => row.now && !row.term
  && rows.findIndex((other) => other.now && other.label === row.label && other.start === row.start) === index);

function Times({ rows }: { rows: TimingRow[] }) {
  const today = new Date();
  const now = today.getFullYear() + today.getMonth() / 12 + (today.getDate() - 1) / 365;
  return <div>
    <h3>지금 지나는 때</h3>
    <ul className={styles.times}>
      {rows.map((row) => {
        const from = row.from as number;
        const to = row.to as number;
        const long = to - from > 1.5;
        const notes = (row.notes || []).filter((note) => note.label !== "해석 근거");
        return <li key={row.id}>
          <p><strong>{read(row.label)}</strong> {long ? `${Math.round(to - from)}년 흐름 가운데 ${Math.floor(now - from) + 1}년째` : "올해의 흐름"}</p>
          {long && <div className={styles.span} aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, ((now - from) / (to - from)) * 100))}%` }} /></div>}
          <p className={styles.ticks}>{long ? <><span>{day(row.start)}</span><span>{day(row.end)}</span></> : <span>{day(row.start)}</span>}</p>
          {notes.length > 0 && <dl>{notes.map((note) => <div key={note.label}><dt>{note.label}</dt><dd>{note.value}</dd></div>)}</dl>}
        </li>;
      })}
    </ul>
  </div>;
}

function Letter({ letter, element, me }: { letter: string; element: FiveElement | null; me?: boolean }) {
  if (!element) return <td>모름</td>;
  return <td className={me ? styles.me : undefined}>
    <span lang="zh-Hant" className={styles.glyph} style={{ background: FIVE_ELEMENT_TOKENS[element].soft }}>{letter}</span>
    <span>{read(letter)} · {ELEMENTS[element].name}</span>
    {me && <strong>나</strong>}
  </td>;
}

/** 답 바로 아래에서 보는 표와 막대. 값은 모두 주문 때 계산해 저장한 자료이고 AI가 쓴 값은 없다. */
export default function QuestionCharts({ row }: { row: ChatConsultation }) {
  const charts = row.charts || [];
  const saju = sajuFacts(charts);
  const basis = charts.flatMap((chart) => chart.basis || []);
  const times = currentTimes(timingRows(charts));
  const answerId = row.manifest?.find((chapter) => chapter.layoutRole === "answer")?.id || "";
  const places = saju ? [] : chapterEvidence(charts, answerId, undefined, { perDomain: 6, core: true });
  const pillars = saju?.pillars.some((pillar) => pillar.ganji) ? saju.pillars : [];
  const elements = saju?.elements.filter((item) => item.label in ELEMENTS) || [];
  const total = Math.max(0, ...elements.map((item) => item.value));
  if (!pillars.length && !total && !basis.length && !times.length && !places.length) return null;

  const tarot = charts[0]?.domain === "tarot";
  const subject = DOMAINS.find((item) => item.id === charts[0]?.domain)?.name || "명식";
  const meanings = places.some((item) => meaningOf(item.label));
  const letters = pillars.map((pillar) => {
    const [stem = "", branch = ""] = [...pillar.ganji];
    return { label: pillar.label, stem, branch, stemElement: elementOfStem(read(stem)), branchElement: elementOfBranch(read(branch)) };
  });
  return (
    <section className={styles.glance} aria-labelledby="yeoni-glance">
      <h2 id="yeoni-glance">{tarot ? "뽑은 카드 한눈에 보기" : `한눈에 보는 내 ${subject}`}</h2>
      {letters.length > 0 && (
        <table className={styles.pillars}>
          <caption>태어난 순간을 여덟 글자로 적은 표예요.</caption>
          <thead><tr>{letters.map((item) => <th key={item.label} scope="col">{PILLARS[item.label]}</th>)}</tr></thead>
          <tbody>
            <tr>{letters.map((item) => <Letter key={item.label} letter={item.stem} element={item.stemElement} me={item.label === "일주"} />)}</tr>
            <tr>{letters.map((item) => <Letter key={item.label} letter={item.branch} element={item.branchElement} />)}</tr>
          </tbody>
        </table>
      )}
      {total > 0 && (
        <div>
          <h3>다섯 기운의 {saju?.surface ? "개수" : "크기"}</h3>
          <ul className={styles.bars}>
            {elements.map((item) => (
              <li key={item.label}>
                <span>{ELEMENTS[item.label as FiveElement].name}</span>
                <span className={styles.bar} aria-hidden="true"><i style={{ width: `${(item.value / total) * 100}%`, background: FIVE_ELEMENT_TOKENS[item.label as FiveElement].color }} /></span>
                <strong>{Math.round(item.value * 10) / 10}{saju?.surface ? "개" : ""}</strong>
              </li>
            ))}
          </ul>
          <p>{elementNote(elements, Boolean(saju?.surface))}</p>
        </div>
      )}
      {basis.length > 0 && (
        <table className={styles.facts}>
          <caption>답에 참고한 근거</caption>
          <thead><tr><th scope="col">이름</th><th scope="col">쉬운 뜻</th></tr></thead>
          <tbody>{basis.map((item) => <tr key={`${item.name}-${item.place || ""}`}><th scope="row">{item.name}{item.place && <small>{item.place}</small>}</th><td>{item.meaning}</td></tr>)}</tbody>
        </table>
      )}
      {places.length > 0 && (
        <table className={styles.facts}>
          <caption>답에 참고한 {tarot ? "카드" : "자리"}</caption>
          <thead><tr><th scope="col">자리</th><th scope="col">{tarot ? "카드" : "내 값"}</th></tr></thead>
          <tbody>{places.map((item) => <tr key={item.label}><th scope="row">{item.label}{meanings && meaningOf(item.label) && <small>{meaningOf(item.label)}</small>}</th><td>{item.value}</td></tr>)}</tbody>
        </table>
      )}
      {times.length > 0 && <Times rows={times} />}
    </section>
  );
}
