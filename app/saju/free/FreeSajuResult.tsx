"use client";

// 무료 만세력 결과(2026-12-27 승인 순서): 입력 줄 → 한 줄 결론 → 원국표 → 오행 막대 → 신살 → 올해 한 문장 → 다음 상품 하나.
// 계산은 하지 않는다. computeFreeSaju 가 준 값과 같은 정본의 십성 규칙(tenGodOf)만 읽는다.
import { useState } from "react";
import MoonReadingSize from "@/app/components/MoonReadingSize";
import Link from "next/link";
import { useGuidedT } from "@/app/components/guided-flow/useGuidedT";
import { readDateAnswer, sijinForValue, splitBirthDate } from "@/app/components/guided-flow/birth/birth-steps";
import { useLocale } from "@/lib/i18n/useT";
import { TEN_GOD_MEANINGS, tenGodsIn } from "@/lib/saju/plain-terms.mjs";
import { getCatalogItem } from "@/lib/catalog/product-catalog.mjs";
import {
  BRANCHES, ELEMENTS, STEMS, branchElement, stemElement, tenGodOf,
  type EarthlyBranch, type FreeSajuReading, type FreeSajuShinsalItem, type HeavenlyStem, type TenGod,
} from "@/lib/free-saju/compute";
import { ELEMENT_LABEL, WEAPON_BY_DAY_STEM, YEAR_KEYWORD_BY_TEN_GOD, elementBalanceLine } from "@/lib/free-saju/copy";
import FreeSajuShinsal from "./FreeSajuShinsal";
import "@/styles/fonts-serif.css";
import styles from "./free-saju-result.module.css";

const STEM_KO = "갑을병정무기경신임계";
const BRANCH_KO = "자축인묘진사오미신유술해";
/** 지지의 본기(가장 주된 천간). 순서는 BRANCHES 와 같다. */
const BRANCH_MAIN_STEM = "癸己甲乙戊丙丁己庚辛戊壬";
const TEN_GOD_HANJA: Record<TenGod, string> = {
  비견: "比肩", 겁재: "劫財", 식신: "食神", 상관: "傷官", 편재: "偏財", 정재: "正財", 편관: "偏官", 정관: "正官", 편인: "偏印", 정인: "正印",
};
const PILLARS = [["hour", "Hour"], ["day", "Day"], ["month", "Month"], ["year", "Year"]] as const;
const ROW_LABEL = { top: "rowTopRelation", stem: "rowTop", branch: "rowBottom", bottom: "rowBottomRelation" } as const;
const NEXT_ART = "/images/service-introductions/saju-sibyl-card";
const artSet = (ext: string) => [480, 768, 1120, 1536].map((width) => `${NEXT_ART}-${width}.${ext} ${width}w`).join(", ");

/** 서울 달력의 해. 12월에는 곧 시작할 다음 해를 권한다. */
function planYear(now: Date): number {
  const [year, month] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit" }).format(now).split("-").map(Number);
  return month === 12 ? year + 1 : year;
}

type Props = {
  reading: FreeSajuReading;
  answers: Record<string, unknown>;
  temperament: { label: string; paragraph: string } | null;
  onEdit: (step: "date" | "time") => void;
  onRestart: () => void;
};

export default function FreeSajuResult({ reading, answers, temperament, onEdit, onRestart }: Props) {
  const t = useGuidedT();
  const ko = useLocale() === "ko";
  const dayStem = reading.pillars.day[0] as HeavenlyStem;
  const weapon = WEAPON_BY_DAY_STEM[dayStem];
  const yearLine = YEAR_KEYWORD_BY_TEN_GOD[reading.yearTenGod];
  const tenGod = (stem: HeavenlyStem) => (ko ? tenGodOf(dayStem, stem) : TEN_GOD_HANJA[tenGodOf(dayStem, stem)]);

  const { date, calendar } = readDateAnswer(answers.date);
  const parts = splitBirthDate(date);
  const time = String(answers.time || "");
  const sijin = sijinForValue(time);
  const timeText = sijin ? `${t(`birth.sijin.${sijin.key}`)} (${sijin.from}~${sijin.to})`
    : /^\d{2}:\d{2}$/.test(time) ? time : t("freeSaju.timeUnknownLine");
  const dateText = `${t("birth.dateFormat", { y: Number(parts.year), m: Number(parts.month), d: Number(parts.day) })} · ${t(`birth.${calendar || "solar"}`)}`;

  const columns = PILLARS.map(([id, key]) => {
    const pillar = reading.pillars[id];
    if (!pillar) return { id, key, cell: null };
    const stem = pillar[0] as HeavenlyStem;
    const branch = pillar[1] as EarthlyBranch;
    return { id, key, cell: {
      stem, branch, stemElement: stemElement(stem), branchElement: branchElement(branch),
      stemKo: STEM_KO[STEMS.indexOf(stem)], branchKo: BRANCH_KO[BRANCHES.indexOf(branch)],
      top: id === "day" ? t("freeSaju.me") : tenGod(stem),
      bottom: tenGod(BRANCH_MAIN_STEM[BRANCHES.indexOf(branch)] as HeavenlyStem),
    } };
  });
  const tenGods = ko ? tenGodsIn(columns.map(({ cell }) => cell ? `${cell.top} ${cell.bottom}` : "").join(" ")) : [];
  const total = ELEMENTS.reduce((sum, key) => sum + reading.elements[key], 0) || 1;
  const shinsal = reading.shinsal || [];
  const readings = ko && reading.shinsalReading?.items.length ? reading.shinsalReading : null;
  const [openShinsal, setOpenShinsal] = useState<string | null>(null);
  // 원국표에는 지금 펼친 신살의 근거 글자를 표시한다. 펼친 것이 없으면 대표 신살이다.
  const marked = readings ? readings.items.find((item) => item.id === openShinsal) || readings.items[0] : null;
  const groups: [string, FreeSajuShinsalItem[]][] = [
    ["shinsalHelp", shinsal.filter((item) => item.category !== "hyung")],
    ["shinsalCare", shinsal.filter((item) => item.category === "hyung")],
  ];
  const year = planYear(new Date());
  const price = getCatalogItem("sibyl-dominator")?.price;
  const elementName = (key: (typeof ELEMENTS)[number]) => t(`freeSaju.${key}`);
  const character = (hanja: string, reads: string, element: (typeof ELEMENTS)[number]) => <span className={styles.char} data-element={element}>
    <b lang="zh-Hant">{hanja}</b>
    <small>{ko ? `${reads} · ${elementName(element)}` : elementName(element)}</small>
  </span>;

  return <div className={styles.result} data-moon-theme={ko ? "paper" : undefined}>
    <section className={styles.input} aria-label={t("freeSaju.editLabel")}>
      <p><span>{dateText}</span><button type="button" onClick={() => onEdit("date")}>{t("freeSaju.editDate")}</button></p>
      <p><span>{timeText}</span><button type="button" onClick={() => onEdit("time")}>{t("freeSaju.editTime")}</button></p>
      <small>{t("birth.localNote")}</small>
      {ko && <MoonReadingSize />}
    </section>

    <section className={styles.lead} aria-live="polite">
      <p className={styles.eyebrow}>{t("freeSaju.dayMasterLine", { name: ko && weapon ? weapon.symbol : `${dayStem} · ${elementName(stemElement(dayStem))}` })}</p>
      {ko && weapon ? <>
        <h3 className={styles.conclusion}>{weapon.title}</h3>
        <p>{weapon.line}</p>
      </> : null}
      {temperament ? <p data-free-saju-temperament><b>{temperament.label}</b><br />{temperament.paragraph}</p> : null}
    </section>

    <section>
      <h3>{t("freeSaju.chartTitle")}</h3>
      <table className={styles.chart}>
        <thead><tr>
          <td />
          {columns.map(({ id, key }) => <th key={id} scope="col" data-day={id === "day" || undefined}>{t(`freeSaju.pillar${key}`)}</th>)}
        </tr></thead>
        <tbody>
          {(["top", "stem", "branch", "bottom"] as const).map((row) => <tr key={row}>
            <th scope="row">{t(`freeSaju.${ROW_LABEL[row]}`)}</th>
            {columns.map(({ id, cell }) => {
              if (!cell) return <td key={id} className={styles.unknown}>{row === "stem" || row === "branch" ? <b aria-hidden="true">?</b> : t("freeSaju.hourUnknown")}</td>;
              return <td key={id} data-day={id === "day" || undefined} data-hit={marked?.cells.includes(`${id}:${row}`) || undefined}>
                {row === "stem" ? character(cell.stem, cell.stemKo, cell.stemElement)
                  : row === "branch" ? character(cell.branch, cell.branchKo, cell.branchElement) : cell[row]}
              </td>;
            })}
          </tr>)}
        </tbody>
      </table>
      {marked ? <p className={styles.marked} aria-live="polite">테두리를 두른 글자가 {marked.name}의 근거예요.</p> : null}
      {reading.pillars.hour ? null : <p className={styles.quiet}>{t("freeSaju.guideTimeBody")}</p>}
      <p className={styles.quiet}>{t("freeSaju.chartHint")}</p>
      {tenGods.length ? <dl className={styles.meanings} data-free-saju-ten-gods>
        {tenGods.map((name) => <div key={name}><dt>{name}</dt><dd>{TEN_GOD_MEANINGS[name as keyof typeof TEN_GOD_MEANINGS]}</dd></div>)}
      </dl> : null}
    </section>

    <section>
      <h3>{t("freeSaju.elementsTitle")}</h3>
      <ul className={styles.bars}>
        {ELEMENTS.map((key) => <li key={key} data-element={key}>
          <span>{elementName(key)} <span lang="zh-Hant">{ko ? ELEMENT_LABEL[key].hanja : ""}</span></span>
          <i aria-hidden="true"><i style={{ inlineSize: `${(reading.elements[key] / total) * 100}%` }} /></i>
          <span>{t("freeSaju.elementCount", { count: reading.elements[key] })}</span>
        </li>)}
      </ul>
      {ko ? <p>{elementBalanceLine(reading.elements)}</p> : null}
    </section>

    {readings ? <section>
      <h3>{t("freeSaju.shinsalTitle", { count: readings.items.length })}</h3>
      <p className={styles.quiet}>{t("freeSaju.shinsalHint")}</p>
      <FreeSajuShinsal pillars={reading.pillars} readings={readings} openId={openShinsal} onOpen={setOpenShinsal} />
    </section> : shinsal.length ? <section>
      <h3>{t("freeSaju.shinsalTitle", { count: shinsal.length })}</h3>
      <p className={styles.quiet}>{t("freeSaju.shinsalHint")}</p>
      {groups.map(([key, items]) => items.length ? <div key={key} className={styles.names}>
        <h4>{t(`freeSaju.${key}`)}</h4>
        <ul>{items.map((item) => <li key={item.id}><b>{item.name}</b><span>{item.places.join(" · ").replace(/\s*·\s*/g, " · ")}</span></li>)}</ul>
      </div> : null)}
    </section> : null}

    {ko && yearLine ? <section>
      <h3>{t("freeSaju.yearTitle")}</h3>
      <p><b>{yearLine.title}</b><br />{yearLine.line}</p>
    </section> : null}

    <section className={styles.next}>
      <picture>
        <source type="image/avif" srcSet={artSet("avif")} sizes="(max-width: 680px) 94vw, 600px" />
        <img src={`${NEXT_ART}-768.webp`} srcSet={artSet("webp")} sizes="(max-width: 680px) 94vw, 600px" alt="" width={1536} height={1024} loading="lazy" decoding="async" />
      </picture>
      <div>
        <p className={styles.eyebrow}>{t("freeSaju.nextEyebrow")}</p>
        <h3>{t("freeSaju.nextTitle", { year })}</h3>
        <p>{t("freeSaju.nextBody")}</p>
        {price ? <p className={styles.quiet}>{t("freeSaju.nextPrice", { price: price.toLocaleString("ko-KR") })}</p> : null}
        <Link className={styles.cta} href="/saju/sibyl/" prefetch={false}>{t("freeSaju.nextCta")}</Link>
      </div>
    </section>

    <button type="button" className="cd-btn cd-btn--secondary" onClick={onRestart}>{t("freeSaju.restart")}</button>
  </div>;
}
