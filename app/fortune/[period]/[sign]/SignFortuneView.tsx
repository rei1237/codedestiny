import { FORTUNE_EDITORIAL_DISCLOSURE } from "@/lib/fortune/editorial-disclosure";
import { brandCopy } from '@/lib/seo/brand-copy.mjs';
/**
 * 별자리·띠 운세 본문 — 기간 4종 공용. 서버 컴포넌트.
 *
 * 🔴 "use client" 를 붙이지 말 것. scripts/verify-adsense-readiness.mjs 는 서버 렌더 텍스트만
 *    세고 기준 미달이면 배포를 실패시킨다(이 라우트는 광고 게재 대상이라 1200자).
 *    구 fortune/*.html 이 색인에서 사라진 원인이 정확히 "본문을 브라우저에서 그렸다"였다.
 *
 * 팔레트는 같은 라우트 네임스페이스의 정본인 app/fortune/prompt-hub/page.tsx 를 따른다 —
 * 연이 크림(밝게) / 연이 딥 플럼(dark:), 강조는 로즈 하나, 골드는 테두리·글로우 보조.
 * DESIGN.md 의 One Accent Rule · Glow-Not-Shadow · Hue-Stays Rule 을 지킨다.
 */
import Link from "next/link";
import { founder } from "@/lib/brand/founder";
import { formatFortuneEvidence, resolveFortuneMarked } from "@/lib/fortune/localized-evidence";
import type { LangBox } from "@/lib/fortune/daily-data";
import { FusionCrossSell } from "@/app/components/FusionCrossSell";
import type { SignViewModel } from "@/lib/fortune/build-view";
import { PERIOD_LABEL, PERIOD_TITLE, type FortunePeriodId } from "@/lib/fortune/periods";
import { getSignProfile, getSiblingProfiles, type SignProfile } from "@/lib/fortune/sign-profiles";
import { getPeriodReading } from "@/lib/fortune/period-readings";
import { koreanDailyText } from "@/lib/fortune/daily-copy";
import { buildPeriodFaqs } from "@/lib/fortune/period-faqs";
import { markerAttrs } from "@/lib/fortune/i18n-marker";
import { fortuneLocaleSegment, FORTUNE_COPY, getLocalizedPeriodReading, langBoxText, getLocalizedProfile, periodLabel as localizedPeriodLabel, sajuInsightText, type FortuneLocale } from "@/lib/fortune/localization";
import YeoniPortrait, { moodForScore } from "../YeoniPortrait";
import FortuneScroll from "@/components/fortune/scroll/FortuneScroll";
import DailyStory from "@/components/fortune/scroll/DailyStory";
import DailyConsultations from "@/components/fortune/scroll/DailyConsultations";
import todayStyles from "../today-signs.module.css";
import ScrollActions from "@/components/fortune/scroll/ScrollActions";
import { practiceFor, swatchFor } from "@/lib/fortune/scroll-lucky.mjs";
import { yeoniScrollSay } from "@/lib/fortune/yeoni-scroll-say.mjs";
import { tomorrowReadingCopy } from "@/lib/i18n/fortune-hub-copy.mjs";
import { TOMORROW_PREPARATION_DETAILS } from "@/lib/i18n/search-reading-paths.mjs";
import tomorrowStyles from "../tomorrow.module.css";
import DailyFortuneWebtoon from "../DailyFortuneWebtoon";
import { TOMORROW_DISCLOSURE_KO, tomorrowAdviceIntroKo, tomorrowCompatibilityIntroKo, tomorrowPersonalCopyKo, tomorrowPreparationMarker, tomorrowRelationPreparation } from "@/lib/fortune/tomorrow-sign-copy";
import { BIRTH_YEAR_LINE_LABEL, birthYearLines } from "@/lib/fortune/birth-year-line.mjs";

const SCORE_AXES = [
  { key: "love", label: "애정운", section: "love" },
  { key: "money", label: "재물운", section: "money" },
  { key: "health", label: "건강운", section: "health" },
  { key: "work", label: "직장운", section: "work" },
] as const;
function axisLabel(key: string, locale: FortuneLocale) {
  const normalized = ({ "애정운": "love", "재물운": "money", "건강운": "health", "직장운": "work" } as Record<string, string>)[key] || key;
  if (locale === "ko") return ({ love: "애정운", money: "재물운", health: "건강운", work: "직장운" } as Record<string, string>)[normalized] || key;
  return (FORTUNE_COPY[locale] as Record<string, string>)[normalized] || formatFortuneEvidence(key, locale);
}

const CARD = "rounded-2xl border border-[#f4bed1]/70 bg-white/85 dark:border-[rgba(244,190,209,0.30)] dark:bg-[#2e0a20]/60";
const TEXT = "text-[#3c1830] dark:text-[#fff1f7]";
const MUTED = "text-[#70445c] dark:text-[rgba(255,214,232,0.86)]";
const ACCENT = "text-[#b31955] dark:text-[rgba(255,196,222,0.96)]";

function ScoreBar({ label, score }: { label: string; score: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`w-14 shrink-0 text-xs font-bold ${MUTED}`}>{label}</span>
      <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#f4bed1]/45 dark:bg-white/10">
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-[#b31955] dark:bg-[rgba(255,196,222,0.9)]"
          style={{ width: `${Math.max(0, Math.min(100, score * 10))}%` }}
        />
      </span>
      <span className={`w-10 shrink-0 text-right text-xs font-bold tabular-nums ${ACCENT}`}>{score}/10</span>
    </div>
  );
}

function SignLinkGrid({ profiles, period, currentId, heading, locale = "ko" }: {
  profiles: SignProfile[];
  period: FortunePeriodId;
  currentId: string;
  heading: string;
  locale?: FortuneLocale;
}) {
  const prefix = locale === "ko" ? "" : `/${fortuneLocaleSegment(locale)}`;
  return (
    <>
      <h3 className={`mt-8 break-keep text-sm font-extrabold ${ACCENT}`}>{heading}</h3>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {profiles.map((item) => {
          const isCurrent = item.id === currentId;
          return (
            <li key={item.id}>
              <Link
                href={`${prefix}/fortune/${period}/${item.id}/`}
                aria-current={isCurrent ? "page" : undefined}
                className={`flex min-h-[44px] items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold transition-colors ${
                  isCurrent
                    ? "border-[#b31955]/50 bg-[#b31955]/10 text-[#b31955] dark:border-[rgba(255,196,222,0.5)] dark:bg-white/10 dark:text-[rgba(255,196,222,0.96)]"
                    : `border-[#f4bed1]/70 bg-white/70 ${MUTED} hover:border-[#b31955]/40 hover:text-[#b31955] dark:border-[rgba(244,190,209,0.28)] dark:bg-[#2e0a20]/50 dark:hover:text-[rgba(255,196,222,0.96)]`
                }`}
              >
                <span aria-hidden="true">{item.symbol}</span>
                <span className="break-keep">{item.nameKo}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function localizeViewModel(source: SignViewModel, locale: FortuneLocale): SignViewModel {
  if (locale === "ko") return source;
  const profile = getLocalizedProfile(source.profile, locale);
  const box = (value: LangBox) => ({ ...value, kr: langBoxText(value, locale) });
  const entry = {
    ...source.entry,
    keyword: box(source.entry.keyword),
    sections: Object.fromEntries(Object.entries(source.entry.sections).map(([key, value]) => [key, box(value)])),
    planet_message: source.entry.planet_message ? box(source.entry.planet_message) : undefined,
    saju_insight: sajuInsightText(source.profile.id, source.entry.saju_insight, locale),
    lucky: { ...source.entry.lucky, color_kr: (source.entry.lucky as unknown as Record<string, string>)[`color_${locale === "ja" ? "ja" : locale === "zh-CN" ? "zh" : locale === "zh-TW" ? "zh_tw" : "en"}`] || source.entry.lucky.color_en || "" },
  } as SignViewModel["entry"];
  const evidence = (row: SignViewModel["facts"][number]) => ({ ...row, label: formatFortuneEvidence(row.label, locale), value: resolveFortuneMarked(row.valueI18n, row.value, locale) });
  const narrative = resolveFortuneMarked(source.narrativeI18n, source.narrative, locale);
  const weekDays = source.weekDays?.map((day) => ({ ...day, weekdayKo: new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(day.ymd + "T12:00:00Z")), badge: ({ trine: ["Harmony", "合", "合", "合"], clash: ["Clash", "冲", "冲", "沖"], same: ["Same", "比和", "比和", "比和"], neutral: ["Neutral", "中立", "中性", "中性"] }[day.kind])[(["en", "ja", "zh-CN", "zh-TW"] as string[]).indexOf(locale)] }));
  return { ...source, profile, entry, facts: source.facts.map(evidence), highlights: source.highlights?.map(evidence), basis: source.basis.map(row => ({ ...row, label: formatFortuneEvidence(row.label, locale), value: formatFortuneEvidence(row.value, locale) })), rangeLabel: formatFortuneEvidence(source.rangeLabel, locale), weekDays, narrative, relation: source.relation ? { ...source.relation, badge: resolveFortuneMarked(source.relation.badgeI18n, source.relation.badge, locale), detail: resolveFortuneMarked(source.relation.detailI18n, source.relation.detail, locale) } : null };

}

export default function SignFortuneView({ vm: sourceVm, locale = "ko" }: { vm: SignViewModel; locale?: FortuneLocale }) {
  const vm = localizeViewModel(sourceVm, locale);
  const { profile, entry, period, score } = vm;
  const dailyText = (text: string) => locale === "ko" ? koreanDailyText(text, period) : text;
  const copy = FORTUNE_COPY[locale];
  const tomorrowCopy = tomorrowReadingCopy[locale];
  const preparationDetails = locale === "ko" && period === "tomorrow"
    ? TOMORROW_PREPARATION_DETAILS.ko[vm.profile.id as keyof typeof TOMORROW_PREPARATION_DETAILS.ko]
    : undefined;
  const preparationReading = getLocalizedPeriodReading(profile, period, locale, getPeriodReading(profile.id, period, profile.reading));
  const currentPeriodLabel = localizedPeriodLabel(period, locale);
  const kindLabel = profile.kind === "zodiac" ? copy.zodiac : copy.animal;
  const siblings = getSiblingProfiles(profile.kind).map((item) => getLocalizedProfile(item, locale));
  const others = getSiblingProfiles(profile.kind === "zodiac" ? "animal" : "zodiac").map((item) => getLocalizedProfile(item, locale));
  const compatible = profile.bestWith.map(getSignProfile).filter(Boolean).map((item) => getLocalizedProfile(item!, locale)) as SignProfile[];
  const tricky = profile.challengeWith.map(getSignProfile).filter(Boolean).map((item) => getLocalizedProfile(item!, locale)) as SignProfile[];
  const prefix = locale === "ko" ? "" : `/${fortuneLocaleSegment(locale)}`;
  const otherPeriods = (["today", "tomorrow", "weekly", "monthly"] as FortunePeriodId[]).filter((p) => p !== period);
  const koTomorrow = locale === "ko" && period === "tomorrow";
  const koToday = locale === "ko" && period === "today";
  const tomorrowPersonal = koTomorrow ? tomorrowPersonalCopyKo(profile.nameKo, kindLabel) : null;
  const relationPreparation = koTomorrow ? tomorrowRelationPreparation(profile, vm.relation) : null;
  const yearLines = locale === "ko" && profile.kind === "animal" && sourceVm.sky
    ? birthYearLines({ rangeLabel: profile.rangeLabel, ilchin: sourceVm.sky.ilchin, dateKey: vm.dateKey })
    : [];

  return (
    <main
      className={`cd-yeoni-surface min-h-screen bg-[linear-gradient(180deg,#fffaf7_0%,#fff3f8_44%,#fffaf7_100%)] pb-24 ${TEXT} dark:bg-[linear-gradient(165deg,#3a0e28_0%,#2e0a20_55%,#24081a_100%)]`}
    >
      <div className={`mx-auto max-w-3xl px-4 pt-8 sm:px-6 sm:pt-12 ${koToday ? todayStyles.detail : ""}`}>
        <nav aria-label="위치" className={`flex flex-wrap items-center gap-1.5 text-xs ${MUTED}`}>
          <Link href={`${prefix || ""}/`} className="hover:underline" data-cd-trans="home.nav.home">{copy.home}</Link>
          <span aria-hidden="true">›</span>
          <Link href={`${prefix}/today/`} className="hover:underline">{copy.today}</Link>
          <span aria-hidden="true">›</span>
          <Link href={`${prefix}/fortune/${period}/`} className="hover:underline">{`${currentPeriodLabel} ${kindLabel} ${copy.fortune}`}</Link>
          <span aria-hidden="true">›</span>
          <span className={ACCENT}>{profile.nameKo}</span>
        </nav>

        {/* 히어로 — 연이가 브랜드를 든다 */}
        <header className="mt-6 flex items-start gap-4 sm:gap-6">
          <div className="min-w-0 flex-1">
            <time dateTime={vm.dateKey.length === 7 ? `${vm.dateKey}-01` : vm.dateKey} data-cd-fortune-range-marker className={`text-xs font-bold tracking-wider ${ACCENT}`}>{vm.rangeLabel}</time>
            <h1 className="mt-3 break-keep text-3xl font-black leading-tight sm:text-4xl">
              <span aria-hidden="true" className="mr-2">{profile.symbol}</span>
              {`${profile.nameKo} ${locale === "ko" ? PERIOD_TITLE[period] : currentPeriodLabel} ${copy.fortune}`}
            </h1>
            <p className={`mt-3 break-keep text-sm leading-7 ${MUTED}`}>
              {`${locale === "ko" && profile.aliasKo ? `${profile.nameKo}(${profile.aliasKo}) · ` : ""}${profile.rangeLabel} · ${profile.element} · ${profile.ruler}`}
            </p>
            {locale === "ko" ? (
              <p className={`mt-2 break-keep text-xs leading-6 ${MUTED}`}>
                {founder.credential} · <Link href="/about/#author" className="underline underline-offset-2">제작자 소개</Link> · <Link href="/methodology/" className="underline underline-offset-2">계산 기준</Link>
              </p>
            ) : null}
          </div>
          {!koToday && <YeoniPortrait mood={moodForScore(score.overall)} size={104} priority className="mt-1" />}
        </header>

        {yearLines.length > 0 && (period === "today" || period === "tomorrow") && (
          <nav aria-label="띠별 운세 바로가기" className={tomorrowStyles.jumpLinks}>
            <a href="#birth-year-heading">출생연도별 풀이</a>
            <Link href={`/fortune/${period === "today" ? "tomorrow" : "today"}/${profile.id}/`}>
              {profile.nameKo} {period === "today" ? "내일" : "오늘"} 운세
            </Link>
          </nav>
        )}

        {period !== "tomorrow" && !koToday && (
        <p className={`mt-5 break-keep text-sm leading-7 ${MUTED}`}>{FORTUNE_EDITORIAL_DISCLOSURE[locale]}</p>
        )}

        {period === "tomorrow" && (
          <section lang={locale} data-cd-no-trans={locale === "ko" ? "" : undefined} aria-labelledby="preparation-heading" className={tomorrowStyles.preparation}>
            <h2 id="preparation-heading">{tomorrowCopy.heading}</h2>
            <p>{preparationReading}</p>
            <p className={tomorrowStyles.note}>{tomorrowCopy.note}</p>
            <nav className={tomorrowStyles.jumpLinks}>
              <a href="#score-heading">{tomorrowCopy.scores}</a>
              <a href="#facts-heading">{tomorrowCopy.evidence}</a>
              <a href="#lucky-heading">{tomorrowCopy.points}</a>
            </nav>
          </section>
        )}

        {period === "tomorrow" && (
        <p className={`mt-5 break-keep text-sm leading-7 ${MUTED}`}>{koTomorrow ? TOMORROW_DISCLOSURE_KO : FORTUNE_EDITORIAL_DISCLOSURE[locale]}</p>
        )}

        {koToday && (
          <section aria-label={`${profile.nameKo} 오늘의 이야기`} className="mt-6">
            <DailyStory
              id="fortune-scroll"
              system={profile.kind}
              label={profile.nameKo}
              date={vm.dateKey}
              title={entry.keyword.kr}
              score={score.overall}
              summary={dailyText(entry.sections.overall.kr)}
              lucky={{ colorKr: entry.lucky.color_kr, swatch: swatchFor(entry.lucky.color_kr), number: entry.lucky.number }}
              practice={practiceFor({ dateKey: vm.dateKey, key: profile.id })}
              href={`/fortune/today/${profile.id}/`}
              detailHref="#score-heading"
            />
            <p className={`mt-5 break-keep text-sm leading-7 ${MUTED}`}>{FORTUNE_EDITORIAL_DISCLOSURE.ko}</p>
          </section>
        )}
        {koTomorrow && (
          <section aria-label="공유용 운세 두루마리" className="mt-8">
            <FortuneScroll
              id="fortune-scroll"
              when="내일"
              eyebrow={`${vm.rangeLabel} · ${profile.nameKo}`}
              title={`내일의 키워드 · ${entry.keyword.kr}`}
              scoreLabel={`총운 ${score.overall}/10`}
              summary={dailyText(entry.sections.overall.kr)}
              lucky={{ colorKr: entry.lucky.color_kr, swatch: swatchFor(entry.lucky.color_kr), number: entry.lucky.number }}
              practice={practiceFor({ dateKey: vm.dateKey, key: profile.id })}
              say={{ ...yeoniScrollSay({ dateKey: vm.dateKey, key: profile.id, tomorrow: true, score: score.overall }), mood: moodForScore(score.overall) }}
            />
            <ScrollActions
              targetId="fortune-scroll"
              fileName={`${profile.id}-${period}-fortune`}
              shareTitle={`${profile.nameKo} ${PERIOD_TITLE[period]}`}
              shareText={`꿀꿀 운세에서 본 ${profile.nameKo} ${PERIOD_TITLE[period]}예요.`}
              detailHref="#score-heading"
            />
          </section>
        )}

        {/* 오늘·내일 운세 웹툰 — 그날 계산값으로 말풍선을 채운 7컷(한국어 화면만) */}
        {locale === "ko" && (period === "today" || period === "tomorrow") && sourceVm.sky && (
          <DailyFortuneWebtoon
            period={period}
            dateKey={sourceVm.dateKey}
            profile={sourceVm.profile}
            entry={sourceVm.entry}
            score={sourceVm.score}
            basis={sourceVm.basis}
            relation={sourceVm.relation}
            sky={sourceVm.sky}
          />
        )}

        {/* 기간별 기준 값 — 매 기간 실제로 다른 값이다 */}
        <section className={`mt-8 p-5 ${CARD}`}>
          <details><summary id="facts-heading" className={`min-h-11 cursor-pointer break-keep text-sm font-extrabold ${ACCENT}`}>
            {`${currentPeriodLabel} · ${copy.facts}`}
          </summary>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
            {vm.facts.map((fact) => (
              <div key={fact.label}>
                <dt className={`text-xs ${MUTED}`}>{fact.label}</dt>
                <dd {...markerAttrs(fact.valueI18n)} className="mt-0.5 break-keep font-bold">{fact.value}</dd>
              </div>
            ))}
          </dl></details>
          <p {...markerAttrs(vm.narrativeI18n)} className={`mt-4 break-keep text-sm leading-7 ${MUTED}`}>{vm.narrative}</p>
        </section>

        {vm.relation && (
          <section aria-labelledby="relation-heading" className="mt-4 rounded-2xl border border-[#ead089]/60 bg-[#fff8dc]/50 p-5 dark:border-[#ead089]/25 dark:bg-[#ead089]/[0.06]">
            <h2 id="relation-heading" className={`break-keep text-sm font-extrabold ${ACCENT}`}>
            {`${profile.nameKo} · ${currentPeriodLabel} ${copy.relationship}`}
            </h2>
            <p
              {...markerAttrs(vm.relation.badgeI18n)}
              className="mt-2 inline-block rounded-full border border-[#b31955]/35 px-3 py-1 text-xs font-bold text-[#b31955] dark:border-[rgba(255,196,222,0.4)] dark:text-[rgba(255,196,222,0.96)]"
            >
              {vm.relation.badge}
            </p>
            <p {...markerAttrs(vm.relation.detailI18n)} className="mt-3 break-keep text-sm leading-7">{vm.relation.detail}</p>
            {relationPreparation && (
              <p lang="ko" data-cd-no-trans className={`mt-3 break-keep text-sm leading-7 ${MUTED}`}>
                <strong className={ACCENT}>{tomorrowPreparationMarker(vm.dateKey)}</strong>{" "}{relationPreparation}
              </p>
            )}
          </section>
        )}

        {yearLines.length > 0 && (
          <section lang="ko" data-cd-no-trans aria-labelledby="birth-year-heading" className={`mt-4 p-5 ${CARD}`}>
            <h2 id="birth-year-heading" className="scroll-mt-24 break-keep text-lg font-extrabold">
              {`${profile.nameKo} ${currentPeriodLabel} 운세, 출생연도별 한 줄 풀이`}
            </h2>
            <p className={`mt-1 break-keep text-xs leading-6 ${MUTED}`}>
              {`${BIRTH_YEAR_LINE_LABEL} · 일진 ${sourceVm.sky?.ilchin ?? ""}`}
            </p>
            <ul className="mt-3 space-y-2">
              {yearLines.map((line) => (
                <li key={line.year} className="break-keep text-sm leading-7">
                  <strong className={ACCENT}>{`${line.year}년생(${line.pillarKo}) · ${line.tenGod}`}</strong>{` — ${line.text}`}
                </li>
              ))}
            </ul>
            <p className={`mt-3 break-keep text-xs leading-6 ${MUTED}`}>
              1월부터 입춘 전에 태어났다면 앞 해의 띠로 봅니다.{" "}
              <Link href="/fortune/tti-age/" className={`font-bold underline ${ACCENT}`}>띠 나이표에서 확인하기</Link>
            </p>
          </section>
        )}

        {/* 점수 + 산출 근거 */}
        <section aria-labelledby="score-heading" className="mt-8">
          <h2 id="score-heading" className="break-keep text-lg font-extrabold">
            {`${currentPeriodLabel} ${copy.score}`}
          </h2>
          <div className={`mt-4 p-5 ${CARD}`}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[#b31955]/10 px-3 py-1 text-xs font-bold text-[#b31955] dark:bg-white/10 dark:text-[rgba(255,196,222,0.96)]">
                {entry.keyword.kr}
              </span>
              <span className={`text-2xl font-black tabular-nums ${ACCENT}`}>
                {score.overall}
                <span className={`text-sm font-bold ${MUTED}`}>/10</span>
              </span>
            </div>
            <div className="mt-5 space-y-2.5">
              {SCORE_AXES.map((axis) => (
                <ScoreBar key={axis.key} label={axisLabel(axis.key, locale)} score={score[axis.key]} />
              ))}
            </div>

            <details>
            <summary className={`mt-6 min-h-11 cursor-pointer break-keep text-xs font-extrabold ${ACCENT}`}>{copy.basis}</summary>
            <ul className="mt-2 space-y-1.5">
              {vm.basis.map((axis) => (
                <li key={axis.label} className={`flex flex-wrap items-baseline gap-x-2 break-keep text-xs leading-6 ${MUTED}`}>
                  <span className="font-bold">{axisLabel(axis.label, locale)}</span>
                  <span>{axis.value}</span>
                  <span className={`font-bold tabular-nums ${axis.delta > 0 ? "text-[#0f766e] dark:text-emerald-300" : axis.delta < 0 ? "text-[#b31955] dark:text-rose-300" : ""}`}>
                    {axis.delta > 0 ? `+${axis.delta}` : axis.delta}
                  </span>
                </li>
              ))}
            </ul>
            </details>
          </div>
        </section>

        {preparationDetails && <section lang="ko" data-cd-no-trans aria-labelledby="tomorrow-practice-heading" className={tomorrowStyles.guide}>
          <h2 id="tomorrow-practice-heading">{preparationDetails.heading}</h2>
          {preparationDetails.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <nav className={tomorrowStyles.jumpLinks}>
            <a href="#facts-heading">{tomorrowCopy.evidence}</a>
            <a href="#score-heading">{tomorrowCopy.scores}</a>
          </nav>
        </section>}

        {locale === "ko" && <section aria-labelledby="personal-reading-heading" className={tomorrowStyles.guide}>
          {tomorrowPersonal ? (<>
          <h2 id="personal-reading-heading">{tomorrowPersonal.heading}</h2>
          <p>{tomorrowPersonal.body}</p>
          </>) : (<>
          <h2 id="personal-reading-heading">같은 {profile.nameKo}라도 나는 어떤 흐름일까요?</h2>
          <p>위 내용은 같은 {kindLabel}에 공통으로 적용하는 {currentPeriodLabel} 운세예요.
            개인의 오행과 기질은 생년월일로 사주 명식을 세워 확인할 수 있어요.
            실제 고민을 묻고 싶다면 별도 유료 영냥이 상담의 범위를 살펴보세요.</p>
          </>)}
          <div className={tomorrowStyles.jumpLinks}>
            <Link href="/saju/" data-cd-cross-sell={`/fortune/${period}/${profile.id}/`} data-cd-cta-placement="next_step" data-cd-target-service="saju">나의 사주 기본 결과 보기</Link>
            <Link href="/yeongnyangi/" data-cd-cross-sell={`/fortune/${period}/${profile.id}/`} data-cd-cta-placement="next_step" data-cd-target-service="yeongnyangi">영냥이에게 질문하는 방법</Link>
          </div>
        </section>}

        {/* 주간 전용 — 요일별 지도 */}
        {vm.weekDays && (
          <section aria-labelledby="week-heading" className="mt-8">
            <h2 id="week-heading" className="break-keep text-lg font-extrabold">{locale === "ko" ? "요일별 흐름" : locale === "ja" ? "曜日ごとの流れ" : locale === "en" ? "Flow by day" : "每日走势"}</h2>
            <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>
              {locale === "ko"
                ? `같은 주라도 띠와 별자리마다 이 배치가 전부 다릅니다. 일진의 지지가 이 ${kindLabel}와 어떤 관계를 맺는지로 판정합니다.`
                : locale === "en"
                  ? "The map differs for every Chinese zodiac animal and Western zodiac sign, even within the same week. It is calculated from how each day's earthly branch relates to this sign."
                  : locale === "ja"
                    ? "同じ週でも、干支と星座ごとに並びは異なります。各日の日支がこの星座・干支とどのような関係を結ぶかで判定します。"
                    : locale === "zh-CN"
                      ? "即使在同一周，不同生肖与星座的排列也各不相同。判断依据是每天的日支与当前生肖或星座形成的关系。"
                      : "即使在同一週，不同生肖與星座的排列也各不相同。判斷依據是每天的日支與目前生肖或星座形成的關係。"}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className={`w-full min-w-[30rem] border-collapse text-sm ${CARD}`}>
                <caption className="sr-only">{locale === "ko" ? `${vm.rangeLabel} 요일별 일진과 총운` : locale === "en" ? `${vm.rangeLabel}, daily pillars and overall scores` : locale === "ja" ? `${vm.rangeLabel}、曜日別の日柱と総合運` : locale === "zh-CN" ? `${vm.rangeLabel}，每日柱与综合运` : `${vm.rangeLabel}，每日日柱與綜合運`}</caption>
                <thead>
                  <tr className={`text-xs ${MUTED}`}>
                    <th scope="col" className="px-4 py-3 text-left font-bold">{locale === "en" ? "Date" : locale === "ja" ? "日付" : locale === "ko" ? "날짜" : "日期"}</th>
                    <th scope="col" className="px-4 py-3 text-left font-bold">{locale === "en" ? "Day" : locale === "ja" ? "曜日" : locale === "ko" ? "요일" : "星期"}</th>
                    <th scope="col" className="px-4 py-3 text-left font-bold">{locale === "en" ? "Pillar" : locale === "ja" ? "日柱" : locale === "ko" ? "일진" : "日柱"}</th>
                    <th scope="col" className="px-4 py-3 text-left font-bold">{copy.relationship}</th>
                    <th scope="col" className="px-4 py-3 text-right font-bold">{copy.overall}</th>
                  </tr>
                </thead>
                <tbody>
                  {vm.weekDays.map((day) => (
                    <tr key={day.ymd} className="border-t border-[#f4bed1]/50 dark:border-[rgba(244,190,209,0.2)]">
                      <td className="px-4 py-3 tabular-nums">{day.ymd.slice(5)}</td>
                      <td className="px-4 py-3">{day.weekdayKo}</td>
                      <td className="px-4 py-3 font-bold">{day.ganji}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          day.kind === "clash"
                            ? "bg-[#b31955]/12 text-[#b31955] dark:bg-rose-400/15 dark:text-rose-200"
                            : day.kind === "neutral"
                              ? `bg-black/[0.04] ${MUTED} dark:bg-white/5`
                              : "bg-[#0f766e]/10 text-[#0f766e] dark:bg-emerald-400/15 dark:text-emerald-200"
                        }`}>
                          {day.badge}
                        </span>
                      </td>
                      <td className={`px-4 py-3 text-right font-bold tabular-nums ${ACCENT}`}>{day.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {vm.highlights && (
          <section aria-labelledby="highlight-heading" className="mt-8">
            <h2 id="highlight-heading" className="break-keep text-lg font-extrabold">
            {`${currentPeriodLabel} · ${copy.highlights}`}
            </h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {vm.highlights.map((row) => (
                <div key={row.label} className={`p-5 ${CARD}`}>
                  <dt className={`text-xs font-extrabold ${ACCENT}`}>{row.label}</dt>
                  <dd {...markerAttrs(row.valueI18n)} className="mt-1.5 break-keep text-sm leading-7">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* 기준일 원고 — 상시 성향과 구분해 분야별로 읽는다 */}
        <section aria-labelledby="tone-heading" className="mt-12">
          <h2 id="tone-heading" className="break-keep text-lg font-extrabold">
            {locale === "ko" ? `${currentPeriodLabel} · 분야별 조언` : `${profile.nameKo} · ${copy.profile}`}
          </h2>
          <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>
            {koTomorrow ? tomorrowAdviceIntroKo() : locale === "ko" ? `아래는 기준일의 분야별 원고예요. 위의 점수·관계와 함께 읽고, 지금의 상황에 맞는 조언을 골라보세요.` : locale === "en" ? "These are enduring tendencies. The scores and relationships above change with the date; this section describes their background." : locale === "ja" ? "ここでは日付に左右されない基本的な傾向を紹介します。上のスコアや関係は日々変化しますが、この部分はその土台です。" : locale === "zh-CN" ? "以下是不随日期改变的基本倾向。上方评分和关系随日期变化，这一部分说明其基础。" : "以下是不隨日期改變的基本傾向。上方評分和關係隨日期變化，這一部分說明其基礎。"}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {SCORE_AXES.map((axis) => (
              <article key={axis.key} className={`p-5 ${CARD}`}>
                <h3 className={`text-sm font-extrabold ${ACCENT}`}>{axisLabel(axis.key, locale)}</h3>
                <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>{dailyText(entry.sections[axis.section].kr)}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 행운 포인트 + 연이 서명 */}
        <section aria-labelledby="lucky-heading" className={`mt-8 p-5 ${CARD}`}>
          <h2 id="lucky-heading" className="break-keep text-lg font-extrabold">{`${currentPeriodLabel} · ${copy.lucky}`}</h2>
          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <dt className={`text-xs ${MUTED}`}>{copy.luckyColor}</dt>
              <dd className={`mt-0.5 font-bold ${ACCENT}`}>{entry.lucky.color_kr}</dd>
            </div>
            <div>
              <dt className={`text-xs ${MUTED}`}>{copy.luckyNumber}</dt>
              <dd className={`mt-0.5 font-bold tabular-nums ${ACCENT}`}>{entry.lucky.number}</dd>
            </div>
            <div>
              <dt className={`text-xs ${MUTED}`}>{copy.keyword}</dt>
              <dd className={`mt-0.5 font-bold ${ACCENT}`}>{entry.keyword.kr}</dd>
            </div>
          </dl>
          <div className="mt-5 flex items-end gap-3">
            <YeoniPortrait mood="cheer" size={64} />
            <div className="min-w-0 flex-1">
              <p className="break-keep text-sm leading-7">{dailyText(entry.sections.advice.kr)}</p>
              <p className={`mt-2 text-xs font-bold ${ACCENT}`}>{locale === "ko" ? "— 연이" : "— Yeoni"}</p>
            </div>
          </div>
          {entry.planet_message?.kr && (
            <p className={`mt-3 break-keep text-sm leading-7 ${MUTED}`}>{dailyText(entry.planet_message.kr)}</p>
          )}
          {entry.saju_insight && !koTomorrow && (
            <p className={`mt-3 break-keep text-sm leading-7 ${MUTED}`}>{dailyText(entry.saju_insight)}</p>
          )}
        </section>

        {/* 상시 해설 */}
        <section aria-labelledby="profile-heading" className="mt-12">
          <h2 id="profile-heading" className="break-keep text-lg font-extrabold">
            {`${profile.nameKo} · ${copy.profile}`}
          </h2>
          {!koTomorrow && <p className={`mt-3 break-keep text-sm leading-7 ${MUTED}`}>{profile.essence}</p>}

          {locale === "ko" && period === "tomorrow" ? (
            <p className={`mt-3 break-keep text-sm leading-7 ${MUTED}`}>
              날짜와 무관한 강점·주의점·생활 습관은 한곳에 모아두었어요. 내일의 준비와 구분해서 살펴보세요.{" "}
              <Link className="underline underline-offset-4" href={`/fortune/today/${profile.id}/#profile-heading`}>
                {profile.nameKo} 기본 성향 이어 읽기
              </Link>
              {" · "}<Link className="underline underline-offset-4" href={`/fortune/today/${profile.id}/#faq-heading`}>기본 해석 자주 묻는 질문</Link>
            </p>
          ) : (<>
          <h3 className={`mt-6 break-keep text-sm font-extrabold ${ACCENT}`}>{copy.strength}</h3>
          <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>{profile.strength}</p>

          <h3 className={`mt-5 break-keep text-sm font-extrabold ${ACCENT}`}>{copy.caution}</h3>
          <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>{profile.caution}</p>

          <h3 className={`mt-5 break-keep text-sm font-extrabold ${ACCENT}`}>{copy.habit}</h3>
          <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>{profile.luckyHabit}</p>

          {period !== "tomorrow" && (<details>
          <summary className={`mt-5 min-h-11 cursor-pointer break-keep text-sm font-extrabold ${ACCENT}`}>{copy.reading}</summary>
          <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>
            {preparationReading}
          </p>
          </details>)}
          </>)}
        </section>

        {/* 궁합 */}
        <section aria-labelledby="compat-heading" className="mt-12">
          <h2 id="compat-heading" className="break-keep text-lg font-extrabold">
            {`${profile.nameKo} · ${copy.compatible}`}
          </h2>
          <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>
            {koTomorrow ? tomorrowCompatibilityIntroKo(profile.kind) : profile.kind === "zodiac"
              ? locale === "ko" ? brandCopy('zodiacComparison') : locale === "en" ? "This comparison uses elemental trines and opposite signs." : locale === "ja" ? "同じ元素のトラインと向かい合う宮を基準に見ます。" : locale === "zh-CN" ? "以同元素三分相和对宫关系作为参考。" : "以同元素三分相與對宮關係作為參考。"
              : locale === "ko" ? brandCopy('animalComparison') : locale === "en" ? "This comparison uses the three-harmony and clash relationships of the zodiac." : locale === "ja" ? "十二支の三合と冲を基準に見ます。" : locale === "zh-CN" ? "以十二生肖的三合与相冲关系作为参考。" : "以十二生肖的三合與相沖關係作為參考。"}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#0f766e]/25 bg-[#0f766e]/[0.05] p-5 dark:border-emerald-300/25 dark:bg-emerald-400/[0.07]">
              <h3 className="text-sm font-extrabold text-[#0f766e] dark:text-emerald-200">{copy.compatible}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {compatible.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`${prefix}/fortune/${period}/${item.id}/`}
                      className="inline-flex min-h-11 items-center rounded-full border border-[#0f766e]/30 px-3 text-xs font-bold text-[#0f766e] hover:bg-[#0f766e]/10 dark:border-emerald-300/30 dark:text-emerald-100"
                    >
                      {item.symbol} {item.nameKo}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-[#b31955]/25 bg-[#b31955]/[0.05] p-5 dark:border-rose-300/25 dark:bg-rose-400/[0.07]">
              <h3 className="text-sm font-extrabold text-[#b31955] dark:text-rose-200">{copy.tricky}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {tricky.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`${prefix}/fortune/${period}/${item.id}/`}
                      className="inline-flex min-h-11 items-center rounded-full border border-[#b31955]/30 px-3 text-xs font-bold text-[#b31955] hover:bg-[#b31955]/10 dark:border-rose-300/30 dark:text-rose-100"
                    >
                      {item.symbol} {item.nameKo}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-heading" className="mt-12">
          <h2 id="faq-heading" className="break-keep text-lg font-extrabold">{locale === "ko" ? "자주 묻는 질문" : locale === "en" ? "Frequently asked questions" : locale === "ja" ? "よくある質問" : "常见问题"}</h2>
          <div className="mt-4 space-y-3">
            {buildPeriodFaqs(profile, period, locale).map((faq) => (
              <details key={faq.question} className={`px-5 py-4 ${CARD}`}>
                <summary className="cursor-pointer list-none break-keep text-sm font-bold marker:content-none">
                  {faq.question}
                </summary>
                <p className={`mt-3 break-keep text-sm leading-7 ${MUTED}`}>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 기간 전환 + 전체 목록 */}
        <nav aria-labelledby="more-heading" className="mt-12">
          <h2 id="more-heading" className="break-keep text-lg font-extrabold">
            {locale === "en" ? `Other ${kindLabel} readings` : locale === "ja" ? `他の期間の${kindLabel}運勢` : locale === "ko" ? `다른 기간과 다른 ${kindLabel}` : `其他期間的${kindLabel}運勢`}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {otherPeriods.map((p) => (
              <li key={p}>
                <Link
                  href={`${prefix}/fortune/${p}/${profile.id}/`}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[#b31955]/35 bg-[#b31955]/[0.06] px-5 text-sm font-bold text-[#b31955] hover:bg-[#b31955]/12 dark:border-[rgba(255,196,222,0.35)] dark:bg-white/[0.06] dark:text-[rgba(255,196,222,0.96)]"
                >
                  {`${profile.nameKo} ${localizedPeriodLabel(p, locale)} ${copy.fortune} →`}
                </Link>
              </li>
            ))}
          </ul>

          <SignLinkGrid
            profiles={siblings}
            period={period}
            currentId={profile.id}
            heading={profile.kind === "zodiac" ? `${copy.zodiac} 12` : `${copy.animal} 12`}
            locale={locale}
          />
          <SignLinkGrid
            profiles={others}
            period={period}
            currentId=""
            heading={profile.kind === "zodiac" ? `${copy.animal} 12` : `${copy.zodiac} 12`}
            locale={locale}
          />
        </nav>

        {/* 더 깊이 */}
        <nav aria-labelledby="deeper-heading" className="mt-12">
          <h2 id="deeper-heading" className="break-keep text-lg font-extrabold">{locale === "ko" ? "하루 너머를 보고 싶다면" : locale === "en" ? "Go beyond today" : locale === "ja" ? "今日の先を読む" : "看看今日之外"}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Link href={`${prefix}/today/`} className={`p-5 transition-colors hover:border-[#b31955]/40 ${CARD}`}>
              <span className="text-sm font-extrabold">{copy.today}</span>
              <span className={`mt-1 block break-keep text-xs leading-6 ${MUTED}`}>
                {locale === "en" ? "Read five systems in one place." : locale === "ja" ? "五つの占術を一か所で読み解きます。" : locale === "ko" ? "사주·숙요·베다·점성술·자미두수 다섯 체계를 한자리에서." : "在同一处查看五种体系。"}
              </span>
            </Link>
            <Link href={`${prefix}/saju/`} className={`p-5 transition-colors hover:border-[#b31955]/40 ${CARD}`}>
              <span className="text-sm font-extrabold">{locale === "en" ? "Saju reading" : locale === "ja" ? "四柱推命リーディング" : locale === "ko" ? "사주 풀이" : "四柱推命解读"}</span>
              <span className={`mt-1 block break-keep text-xs leading-6 ${MUTED}`}>
                {locale === "en" ? "A personal chart from your birth details." : locale === "ja" ? "生年月日と時間から見る自分の命式。" : locale === "ko" ? "태어난 연·월·일·시로 보는 나만의 명식." : "根据出生年月日时查看自己的命盘。"}
              </span>
            </Link>
            <Link href={`${prefix}/tarot/`} className={`p-5 transition-colors hover:border-[#b31955]/40 ${CARD}`}>
              <span className="text-sm font-extrabold">{locale === "en" ? "Tarot reading" : locale === "ja" ? "タロットリーディング" : locale === "ko" ? "타로 리딩" : "塔羅牌解读"}</span>
              <span className={`mt-1 block break-keep text-xs leading-6 ${MUTED}`}>
                {locale === "en" ? "A card-based view of your question." : locale === "ja" ? "今の問いにカードが示す答え。" : locale === "ko" ? "지금 이 질문에 대한 카드의 답." : "看看牌面对当下问题的回答。"}
              </span>
            </Link>
          </div>
        </nav>

        {koToday ? <DailyConsultations system={profile.kind}
          signals={[entry.keyword.kr, dailyText(entry.sections.overall.kr), dailyText(entry.sections.advice.kr)]} /> : locale === "ko" ? (
          <FusionCrossSell fromPath={`/fortune/${period}/${profile.id}`} tone="yeoni" />
        ) : null}

        <p className={`mt-12 break-keep text-xs leading-6 ${MUTED}`}>
          {locale === "ko" ? "기준일과 산출 항목을 확인하고, 실제 상황과 다른 해석은 적용하지 마세요." : locale === "en" ? "Check the reference date and calculation inputs. Set aside interpretations that do not fit your circumstances." : locale === "ja" ? "基準日と計算項目を確認し、実際の状況に合わない解釈は採用しないでください。" : locale === "zh-CN" ? "请核对基准日期和计算项目，不要套用与实际情况不符的解读。" : "請核對基準日期和計算項目，不要套用與實際情況不符的解讀。"}
        </p>
      </div>
    </main>
  );
}
