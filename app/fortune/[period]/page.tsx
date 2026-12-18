/**
 * /fortune/{today|tomorrow|weekly|monthly} — 24종 인덱스 허브 4개.
 *
 * 이 허브가 없으면 상세 96개가 다시 고아가 된다. 2026-04 에 sitemap 에서 빠지고 사이트
 * 어디에서도 링크되지 않게 된 것이 색인 이탈의 직접 원인이었다.
 */
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { localeSiblings } from "@/lib/seo/hreflang.mjs";
import { buildSeoMetadata } from "@/lib/seo";
import { siteSeo } from "@/lib/seo/siteSeo";
import { fortuneHubCopy } from "@/lib/i18n/fortune-hub-copy.mjs";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
} from "@/lib/structured-data";
import { resolvePeriodDate } from "@/lib/fortune/daily-data";
import { buildSignViewModel } from "@/lib/fortune/build-view";
import {
  FORTUNE_PERIOD_IDS,
  PERIOD_LABEL,
  PERIOD_TITLE,
  isDailyPeriod,
  isFortunePeriodId,
  type FortunePeriodId,
} from "@/lib/fortune/periods";
import { getSiblingProfiles, type SignProfile } from "@/lib/fortune/sign-profiles";
import { FusionCrossSell } from "@/app/components/FusionCrossSell";
import YeoniPortrait from "./YeoniPortrait";
import { getPeriodReading } from "@/lib/fortune/period-readings";
import tomorrowStyles from "./tomorrow.module.css";
import todayStyles from "./today-signs.module.css";
import { sceneArt, sceneTitles } from "@/lib/fortune/today-scenes";

export const dynamicParams = false;

const CARD = "rounded-2xl border border-[#f4bed1]/70 bg-white/85 dark:border-[rgba(244,190,209,0.30)] dark:bg-[#2e0a20]/60";
const MUTED = "text-[#70445c] dark:text-[rgba(255,214,232,0.86)]";
const ACCENT = "text-[#b31955] dark:text-[rgba(255,196,222,0.96)]";

export function generateStaticParams() {
  return FORTUNE_PERIOD_IDS.map((period) => ({ period }));
}

/** 허브는 24종을 모두 계산한다 — 카드에 그날의 총운을 함께 보여주기 위해서다. */
function resolveHub(periodParam: string) {
  if (!isFortunePeriodId(periodParam)) return null;
  const zodiacs = getSiblingProfiles("zodiac");
  const animals = getSiblingProfiles("animal");
  const models = [...zodiacs, ...animals]
    .map((profile) => buildSignViewModel(profile, periodParam))
    .filter(Boolean);
  if (models.length === 0) return null;
  return { period: periodParam, models: models as NonNullable<typeof models[number]>[] };
}

function seoText(periodParam: string) {
  const hub = resolveHub(periodParam);
  if (!hub) return null;
  const sample = hub.models[0];
  const title = PERIOD_TITLE[hub.period];
  return {
    hub,
    path: `/fortune/${hub.period}`,
    // 상세 페이지와 같은 규약 — 브랜드 접미사 없이 약 28자. "별자리 12종·띠 12종" 은
    // 검색어가 아니라 설명이므로 제목에서 빼고 description·H1 에 남긴다.
    title: hub.period === "tomorrow"
      ? fortuneHubCopy.ko.tomorrowQuestionTitle.replace("{date}", sample.titleDateLabel)
      : `${title} 운세 ${sample.titleDateLabel} | 무료 별자리·띠별 운세`,
    // 🔴 주간만 문장 구조가 다르다. 다른 세 기간은 `일진 甲戌`·`월건 丙申` 처럼 값 하나가
    //    산출 근거지만, 주간의 facts[0] 은 `기간 2026-08-24 ~ 2026-08-30` 이라 바로 앞
    //    rangeLabel 의 재진술이다. 그 28폭 때문에 설명이 SERP 한계(160)를 넘겨 `…` 로
    //    잘려 나갔다(2026-08-28 out/ 실측: 폭 157 에서 절단). 색인에서 빠져 있던 동안에는
    //    폭 검사 대상이 아니라 드러나지 않았다. 날짜는 압축형을 쓰고, 근거는 실제로 계산에
    //    쓰는 7일치 일진 배치를 적는다 — 달을 넘는 주 최악 폭 151(2026~2030 전 주 실측).
    description:
      hub.period === "weekly"
        ? `${siteSeo.brandName}에서 보는 ${sample.titleDateLabel} 별자리 12종·띠 12종의 ${title} 운세. ` +
          `요일별 일진 배치로 계산한 총운·애정운·재물운·건강운·직장운을 무료로 제공합니다.`
        : `${siteSeo.brandName}에서 보는 ${sample.rangeLabel} 별자리 12종·띠 12종의 ${title} 운세. ` +
          `${sample.facts[0]?.label} ${sample.facts[0]?.value} 기준으로 계산했고 ` +
          `총운·애정운·재물운·건강운·직장운을 무료로 제공합니다.`,
    keywords: [
      `${title} 운세`,
      "별자리 운세",
      "띠별 운세",
      "무료 운세",
      "오늘의 운세",
      "일일 운세",
    ],
  };
}

export function generateMetadata({ params }: { params: { period: string } }) {
  const seo = seoText(params.period);
  if (!seo) return {};
  return buildSeoMetadata({
    path: seo.path,
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    hreflang: localeSiblings(seo.path),
  });
}

function SignCard({ vm, period }: { vm: ReturnType<typeof buildSignViewModel>; period: FortunePeriodId }) {
  if (!vm) return null;
  const profile: SignProfile = vm.profile;
  return (
    <li>
      <Link
        href={`/fortune/${period}/${profile.id}/`}
        className={`flex h-full flex-col p-4 transition-colors hover:border-[#b31955]/45 ${CARD} ${period === "today" ? todayStyles.preview : ""}`}
      >
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="text-lg">{profile.symbol}</span>
          <span className="text-sm font-extrabold">{profile.nameKo}</span>
          <span className={`ml-auto text-sm font-bold tabular-nums ${ACCENT}`}>
            {vm.score.overall}<span className={`text-xs ${MUTED}`}>/10</span>
          </span>
        </span>
        <span className={`mt-1 block text-[11px] ${MUTED}`}>{profile.rangeLabel}</span>
        <span className={`mt-2 block text-xs font-bold ${ACCENT}`}>{period === "tomorrow" ? fortuneHubCopy.ko.preparation : vm.entry.keyword.kr}</span>
        <span className={`mt-1 block break-keep text-xs leading-6 ${MUTED}`}>
          {period === "tomorrow" ? getPeriodReading(profile.id, period, profile.reading) : vm.entry.sections.overall.kr}
        </span>
      </Link>
    </li>
  );
}

export default function FortunePeriodHubPage({ params }: { params: { period: string } }) {
  const seo = seoText(params.period);
  if (!seo) notFound();

  const { hub } = seo;
  const period = hub.period;
  const label = PERIOD_LABEL[period];
  const copy = fortuneHubCopy.ko;
  const sample = hub.models[0];
  const zodiacModels = hub.models.filter((m) => m.profile.kind === "zodiac");
  const animalModels = hub.models.filter((m) => m.profile.kind === "animal");
  const otherPeriods = FORTUNE_PERIOD_IDS.filter((p) => p !== period);
  // 질문형 롱테일("띠별 운세는 무엇을 기준으로 정하나요")에 답하는 본문 섹션. 답은 이 페이지가 실제로 쓰는
  // 기준 값(sample.facts)과 위 두 섹션의 설명을 그대로 옮긴 것이다 — 새 주장을 만들지 않는다.
  // FAQPage JSON-LD 는 내지 않는다: 같은 문답이 4개 기간 허브에 반복되면 sign 페이지에서 겪은
  // "구조화 데이터 4벌 동일" 문제(lib/fortune/period-faqs.ts 머리말)가 재현된다.
  const hubFaqs = [
    {
      question: `${label} 별자리·띠별 운세는 무엇을 기준으로 정하나요?`,
      answer:
        `${sample.rangeLabel} 구간을 ${sample.facts.map((fact) => `${fact.label} ${fact.value}`).join(", ")} 기준으로 계산합니다. ` +
        `이 값을 각 별자리·띠의 기질에 대입해 총운·애정운·재물운·건강운·직장운으로 나누므로, 같은 ${label}이면 누가 언제 열어도 결과가 같습니다.`,
    },
    {
      question: "별자리 운세와 띠별 운세는 무엇이 다른가요?",
      answer:
        "별자리는 태양이 지나는 황도 12궁을 기준으로 생일에서, 띠는 태어난 해의 지지에서 정해집니다. " +
        "그래서 두 운세는 서로 다른 계산이고, 이 페이지에는 별자리 12종과 띠 12종이 따로 담겨 있습니다.",
    },
    {
      question: "1~2월 초에 태어났는데 내 띠는 어떻게 확인하나요?",
      answer:
        "띠가 바뀌는 기준은 양력 1월 1일이 아니라 절기상 입춘입니다. 입춘 전에 태어났다면 전년도 띠일 수 있으니 만세력으로 생년월일시를 확인해 보세요.",
    },
  ];

  // 🔴 CollectionPage 는 WebPage 와 같은 @id(#webpage)를 쓴다. 둘 다 내면 한 노드가 @type 둘로 갈라진다(2026-10-29 감사 S1).
  //    허브는 날마다 다시 계산되므로 발행일을 dateModified 로 단다(S12).
  const collectionJsonLd = {
    ...buildCollectionPageJsonLd({ title: seo.title, description: seo.description, path: seo.path }),
    dateModified: `${resolvePeriodDate("today")}T00:00:00+09:00`,
  };
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: seo.title,
    numberOfItems: hub.models.length,
    itemListElement: hub.models.map((m, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `${m.profile.nameKo} ${PERIOD_TITLE[period]} 운세`,
      url: `${siteSeo.siteUrl}/fortune/${period}/${m.profile.id}/`,
    })),
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "홈", path: "/" },
    { name: "오늘의 운세", path: "/today" },
    { name: `${label} 운세`, path: seo.path },
  ]);
  const breadcrumb = (
    <nav aria-label="위치" className={`flex flex-wrap items-center gap-1.5 text-xs ${MUTED}`}>
      <Link href="/" className="inline-flex min-h-11 min-w-11 items-center justify-center hover:underline" data-cd-trans="home.nav.home">홈</Link>
      <span aria-hidden="true">›</span>
      <Link href="/today/" className="inline-flex min-h-11 items-center hover:underline">오늘의 운세</Link>
      <span aria-hidden="true">›</span>
      <span className={ACCENT}>{period === "today" ? "별자리·띠별 운세" : `${label} 운세`}</span>
    </nav>
  );

  return (
    <>
      <main className="cd-yeoni-surface min-h-screen bg-[linear-gradient(180deg,#fffaf7_0%,#fff3f8_44%,#fffaf7_100%)] pb-24 text-[#3c1830] dark:bg-[linear-gradient(165deg,#3a0e28_0%,#2e0a20_55%,#24081a_100%)] dark:text-[#fff1f7]">
        <div className={`mx-auto max-w-5xl px-4 pt-8 sm:px-6 sm:pt-12 ${period === "today" ? todayStyles.hub : ""}`}>
          {period === "today" ? (
            <div className={todayStyles.night}>
              {breadcrumb}
              <header className={todayStyles.intro}>
                <h1>별자리와 띠로 보는 <span>오늘의 운세</span></h1>
                <time dateTime={sample.dateKey}>{sample.rangeLabel}</time>
                <div className={todayStyles.shortcuts}>
                  <a href="#choose-zodiac">별자리로 찾기</a>
                  <a href="#choose-animal">띠로 찾기</a>
                </div>
              </header>
              <nav aria-labelledby="choose-sign-heading" className={todayStyles.spread}>
                <h2 id="choose-sign-heading" className="sr-only">{copy.chooseSign}</h2>
                {([
                  { kind: "zodiac", title: "별자리 운세", hint: copy.chooseZodiac, models: zodiacModels },
                  { kind: "animal", title: "띠별 운세", hint: copy.chooseAnimal, models: animalModels },
                ] as const).map(({ kind, title, hint, models }) => (
                  <section key={kind} id={`choose-${kind}`} className={todayStyles[kind]}>
                    <header>
                      <Image unoptimized src={sceneArt(kind)} alt={sceneTitles[kind][0]} width={768} height={512} priority={kind === "zodiac"} />
                      <div><h3>{title}</h3><p>{hint}</p></div>
                    </header>
                    <ul>
                      {models.map(({ profile }) => (
                        <li key={profile.id}>
                          <Link href={`/fortune/today/${profile.id}/`} data-cd-cross-sell="/fortune/today/" data-cd-cta-placement="primary" data-cd-target-service="zodiac">
                            <strong>{profile.nameKo}</strong>
                            <span>{profile.rangeLabel}</span>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </nav>
            </div>
          ) : (
            <>
              {breadcrumb}
              {period === "tomorrow" ? (
                <header className={tomorrowStyles.hero}>
                  <h1>{copy.tomorrowHeading}</h1>
                  <p className={tomorrowStyles.date}>{sample.rangeLabel}</p>
                  <p className={tomorrowStyles.lead}>{copy.tomorrowLead}</p>
                  <p className={tomorrowStyles.intro}>{copy.tomorrowIntro}</p>
                </header>
              ) : (
              <header className="mt-6 flex items-start gap-4 sm:gap-6">
                <div className="min-w-0 flex-1">
                  <p className={`text-xs font-bold tracking-wider ${ACCENT}`}>{sample.rangeLabel}</p>
                  <h1 className="mt-3 break-keep text-3xl font-black leading-tight sm:text-4xl">
                    {`${label} 운세`}
                  </h1>
                  <p className={`mt-3 max-w-2xl break-keep text-sm leading-7 ${MUTED}`}>
                    {siteSeo.brandName}에서 보는 {label} 운세입니다. 별자리 12종과 띠 12종을 한자리에 모았습니다.{" "}
                    {isDailyPeriod(hub.period)
                      ? "날짜가 바뀌면 그날의 일일 운세로 자동 갱신됩니다."
                      : "기간이 바뀌면 그 구간을 기준으로 다시 계산됩니다."}{" "}
                    일진·월건·절기와 달의 위치를 실제로 계산한 값을 각 기질에 대입해 총운·애정운·재물운·건강운·직장운으로
                    나누고, 점수가 어떤 값에서 나왔는지 근거를 함께 공개합니다. 로그인 없이 무료입니다.
                  </p>
                </div>
                <YeoniPortrait mood="greet" size={104} priority className="mt-1 hidden sm:block" />
              </header>
              )}
            </>
          )}
          {period === "today" && (
            <section aria-labelledby="today-reading-choice" className={tomorrowStyles.guide}>
              <h2 id="today-reading-choice">생년월일 없이 볼까요, 내 출생정보로 볼까요?</h2>
              <p>이 페이지에서는 생년월일 입력이나 로그인 없이 별자리 12종·띠 12종의 오늘 운세를 골라 볼 수 있어요.
                같은 분류를 고르면 같은 결과를 보므로 개인의 전체 사주를 풀이한 결과와는 달라요.</p>
              <p>별자리는 생일로, 띠는 태어난 해로 골라요. 별자리 경계일이나 입춘 무렵 출생이라면
                날짜만으로 분류를 확정하기보다 출생정보와 계산 기준을 먼저 확인해 주세요.
                각 상세 페이지에서는 총운과 분야별 흐름, 계산 근거를 함께 읽을 수 있어요.</p>
              <div className={tomorrowStyles.jumpLinks}>
                <Link href="/today/" data-cd-cross-sell="/fortune/today/" data-cd-cta-placement="related" data-cd-target-service="zodiac">생년월일 기반 오늘의 운세 살펴보기</Link>
                <Link href="/manse/" data-cd-cross-sell="/fortune/today/" data-cd-cta-placement="related" data-cd-target-service="manse">무료 만세력으로 내 명식 확인하기</Link>
              </div>
              <p>일반 운세와 개인 질문을 반영한 유료 상담은 별개예요. 먼저 무료 결과의 제공 범위를 확인하고 선택해 주세요.</p>
            </section>
          )}
          {period !== "today" && (
            <nav aria-labelledby="choose-sign-heading" className={tomorrowStyles.selector}>
              <h2 id="choose-sign-heading">{copy.chooseSign}</h2>
              {[{ heading: copy.chooseAnimal, models: animalModels }, { heading: copy.chooseZodiac, models: zodiacModels }].map((group) => (
                <div key={group.heading}>
                  <h3>{group.heading}</h3>
                  <ul className={tomorrowStyles.links}>
                    {group.models.map((model) => (
                      <li key={model.profile.id}>
                        <Link href={`/fortune/${period}/${model.profile.id}/`} data-cd-cross-sell={`/fortune/${period}/`} data-cd-cta-placement="primary" data-cd-target-service="zodiac">{model.profile.nameKo}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          )}

          {period === "tomorrow" && <section aria-labelledby="tomorrow-systems" className={tomorrowStyles.guide}>
            <h2 id="tomorrow-systems">{copy.systemsHeading}</h2>
            <p>{copy.systemsLead}</p>
            <ol>{copy.systems.map(system => <li key={system.key}>
              <h3>{system.title}</h3><p>{system.body}</p>
              <Link href={'/today/?period=tomorrow&tab=' + system.key} className="inline-flex min-h-12 items-center font-bold underline underline-offset-4">{system.title.split(' · ')[1]} {copy.openSystem}</Link>
            </li>)}</ol>
          </section>}

          <section aria-labelledby="facts-heading" className={`mt-8 p-5 ${CARD}`}>
            <h2 id="facts-heading" className={`break-keep text-sm font-extrabold ${ACCENT}`}>
              {label}의 기준 값
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
              {sample.facts.map((fact) => (
                <div key={fact.label}>
                  <dt className={`text-xs ${MUTED}`}>{fact.label}</dt>
                  <dd className="mt-0.5 break-keep font-bold">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <p className={`mt-4 break-keep text-sm leading-7 ${MUTED}`}>
              같은 기간이면 누가 언제 열어도 결과가 같습니다. 아래 24종의 점수는 이 기준 값과 각 별자리·띠의 관계를
              계산한 결과라 서로 다릅니다.
            </p>
          </section>

          <section aria-labelledby="zodiac-heading" className="mt-12">
            <h2 id="zodiac-heading" className="break-keep text-lg font-extrabold">
              별자리 {label} 운세 12종
            </h2>
            <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>
              태양이 지나는 황도 12궁을 기준으로 합니다. 생일이 궁의 경계일이라면 태어난 시각까지 넣어야 정확합니다.
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {zodiacModels.map((m) => (
                <SignCard key={m.profile.id} vm={m} period={period} />
              ))}
            </ul>
          </section>

          <section aria-labelledby="animal-heading" className="mt-12">
            <h2 id="animal-heading" className="break-keep text-lg font-extrabold">
              띠별 {label} 운세 12종
            </h2>
            <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>
              태어난 해의 지지를 기준으로 합니다. 띠가 바뀌는 기준은 양력 1월 1일이 아니라 절기상 입춘이므로,
              1~2월 초 출생이라면 만세력으로 확인해 보세요.
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {animalModels.map((m) => (
                <SignCard key={m.profile.id} vm={m} period={period} />
              ))}
            </ul>
          </section>

          {period === "monthly" && (
            <section aria-labelledby="saju-monthly-heading" className="mt-12">
              <h2 id="saju-monthly-heading" className="break-keep text-lg font-extrabold">
                일간별 월간 사주를 읽는 방법
              </h2>
              <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>
                일간은 태어난 날의 천간을 뜻합니다. 먼저 만세력에서 나의 일간을 확인한 뒤,
                월건과 어떤 관계를 맺는지 읽어보세요. 아래 2026년 9월 해설은 읽는 방법을 보여주는 지난달 자료입니다.
              </p>
              <Link href="/manse/" data-cd-cross-sell={`/fortune/${period}/`} data-cd-cta-placement="related" data-cd-target-service="manse" className="inline-flex min-h-12 items-center font-bold underline underline-offset-4">만세력에서 내 일간 확인하기</Link>
              <Link href="/saju/monthly/2026-09/" className={`mt-4 block p-5 transition-colors hover:border-[#b31955]/45 ${CARD}`}>
                <span className={`text-sm font-extrabold ${ACCENT}`}>2026년 9월 일간별 운세 보기 →</span>
                <span className={`mt-1 block break-keep text-xs leading-6 ${MUTED}`}>
                  정유월(丁酉月)의 절기 흐름과 일간·월간 십성 관계, 일간별 재물운·연애운·직업운·건강운을 살펴봅니다.
                </span>
              </Link>
            </section>
          )}

          {period === "tomorrow" && (
            <details className={tomorrowStyles.guide}>
              <summary>{copy.readingGuide}</summary>
              <ol>{copy.readingSteps.map((step) => (
                <li key={step.title}><h3>{step.title}</h3><p>{step.body}</p></li>
              ))}</ol>
            </details>
          )}

          <section aria-labelledby="personal-reading-heading" className={tomorrowStyles.guide}>
            <h2 id="personal-reading-heading">내 출생정보로 더 자세히 보고 싶다면</h2>
            <p>이 페이지는 같은 띠·별자리에 공통으로 적용하는 {label} 운세입니다. 나의 오행과 기질을
              알고 싶다면 생년월일로 사주 명식을 확인하고, 구체적인 고민은 영냥이 상담에서 이어갈 수 있어요.</p>
            <div className={tomorrowStyles.jumpLinks}>
              <Link href="/saju/" data-cd-cross-sell={`/fortune/${period}/`} data-cd-cta-placement="next_step" data-cd-target-service="saju">생년월일로 사주 보기</Link>
              <Link href="/yeongnyangi/" data-cd-cross-sell={`/fortune/${period}/`} data-cd-cta-placement="next_step" data-cd-target-service="yeongnyangi">영냥이 상담 범위 확인하기</Link>
            </div>
            <p>사주 기본 결과와 개인 질문을 반영하는 별도 유료 상담은 제공 범위가 다릅니다.</p>
          </section>

          <section aria-labelledby="faq-heading" className="mt-12">
            <h2 id="faq-heading" className="break-keep text-lg font-extrabold">
              {label} 운세, 자주 묻는 질문
            </h2>
            <div className="mt-4 grid gap-3">
              {hubFaqs.map((faq) => (
                <div key={faq.question} className={`p-5 ${CARD}`}>
                  <h3 className={`break-keep text-sm font-extrabold ${ACCENT}`}>{faq.question}</h3>
                  <p className={`mt-2 break-keep text-sm leading-7 ${MUTED}`}>{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="next-heading" className="mt-12">
            <h2 id="next-heading" className="break-keep text-lg font-extrabold">이어서 보기</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {otherPeriods.map((p) => (
                <Link
                  key={p}
                  href={`/fortune/${p}/`}
                  className={`p-5 transition-colors hover:border-[#b31955]/45 ${CARD}`}
                >
                  <span className={`text-sm font-extrabold ${ACCENT}`}>{PERIOD_LABEL[p]} 운세</span>
                  <span className={`mt-1 block break-keep text-xs leading-6 ${MUTED}`}>
                    {p === "weekly"
                      ? "7일의 일진 흐름과 좋은 날·조심할 날."
                      : p === "monthly"
                        ? "월건과 절기 구간, 이달의 삭과 보름."
                        : "하루 단위의 일진과 달의 자리."}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <FusionCrossSell fromPath={`/fortune/${period}`} tone="yeoni" />

          <p className={`mt-12 break-keep text-xs leading-6 ${MUTED}`}>
            운세는 참고 자료이며 의료·법률·투자 판단을 대신하지 않습니다. 계산 근거인 일진·월건·절기·달의 위치는
            각 페이지에 그대로 표시하고 있습니다.
          </p>
        </div>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
    </>
  );
}
