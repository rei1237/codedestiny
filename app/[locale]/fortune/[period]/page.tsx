import Link from "next/link";
import { notFound } from "next/navigation";
import { buildSeoMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/structured-data";
import { buildSignViewModel } from "@/lib/fortune/build-view";
import { FORTUNE_PERIOD_IDS, isFortunePeriodId, type FortunePeriodId } from "@/lib/fortune/periods";
import { getSiblingProfiles } from "@/lib/fortune/sign-profiles";
import { fortuneLocaleSegment as prefix, FORTUNE_COPY, getLocalizedProfile, langBoxText, normalizeFortuneLocale, periodLabel, type FortuneLocale } from "@/lib/fortune/localization";

export const dynamicParams = false;
const LOCALE_PARAMS = ["en", "ja", "zh", "zh-tw"];
function resolveLocale(value: string): FortuneLocale | null { return LOCALE_PARAMS.includes(value) ? normalizeFortuneLocale(value === "zh" ? "zh-CN" : value === "zh-tw" ? "zh-TW" : value) : null; }
const guidanceByPeriod: Record<FortunePeriodId, Record<Exclude<FortuneLocale, "ko">, string>> = {
  today: {
    en: "Waiting for a reply today? Open your star sign or Chinese zodiac animal and read the relationship advice alongside the keyword. If you need an answer to make plans, try “Can we pick a time by five?” A score can help you reflect on your next step, but it cannot tell you how someone else feels.",
    ja: "今日、返事を待つか、もう一度連絡するか迷ったら、星座か生まれ年の十二支を選び、キーワードと恋愛運を読んでみましょう。予定を決めたいときは「夕方までに待ち合わせの時間を決められそう？」と用件を一つに。相手の気持ちは点数だけでは分かりません。",
    "zh-CN": "今天在犹豫要不要再发一条消息？选自己的星座或生肖，看看关键词和感情运。要是你在等对方确认行程，可以直接问“下午五点前能定下见面的时间吗？”评分能提醒你想清楚自己需要什么，却无法替对方说出心意。",
    "zh-TW": "今天還在等回覆，拿不定主意要不要再傳訊息嗎？選擇自己的星座或生肖，看看關鍵字和感情運。若是為了安排行程，不妨問「傍晚前方便敲定見面時間嗎？」分數可以提醒你釐清自己的需要，卻無法說明對方的心意。",
  },
  tomorrow: {
    en: "Heading somewhere unfamiliar tomorrow morning? Choose your sign and check the date on the reading. Use the advice to decide what to prepare tonight. For a 9 a.m. meeting, confirm the entrance and save the route now. Leave the final departure time to tomorrow’s travel updates.",
    ja: "明日の朝、初めての場所へ向かうなら、星座か十二支を選んで日付を確かめ、今夜のうちにできる準備を一つ選びましょう。たとえば朝9時の待ち合わせなら、使う改札を相手と確認しておきます。家を出る時刻は、朝の運行情報を見て調整しましょう。",
    "zh-CN": "明早要去一个陌生的地方？选好星座或生肖，核对明天的日期，再从建议中挑一件今晚能做的事。比如约了早上九点见面，今晚先和对方确认地铁站的出口，存好路线。明早根据实际路况决定几点出门。",
    "zh-TW": "明早要到不熟悉的地方赴約嗎？點選星座或生肖，確認顯示的是明天的日期，再挑一件今晚能先準備的事。假如約在早上九點碰面，今晚可以先確認捷運站的出口、存好路線，明早再依交通狀況決定出門時間。",
  },
  weekly: {
    en: "The weekly score is the rounded average of seven daily scores, Monday through Sunday. Open your sign’s daily table before choosing a day to present a project. If Tuesday and Thursday tie, check when your team can give feedback and leave the following day free for revisions.",
    ja: "今週の点数は、月曜から日曜までの7日分を平均し、四捨五入したものです。企画を提案する日を選ぶなら、星座や十二支ごとの曜日別の表を開いてみましょう。火曜と木曜が同点なら、相手の意見を聞いた翌日に修正の時間を取れるほうが候補になります。",
    "zh-CN": "本周评分取周一到周日七天的平均值，再四舍五入。准备向团队介绍方案时，点开星座或生肖，先看每天的分数。如果周二和周四同分，看看哪天同事能到场提意见，第二天又能留出时间修改方案。",
    "zh-TW": "本週分數是週一到週日七天的平均值，經過四捨五入。想安排提案時間，可以點選星座或生肖，查看每日分數表。若週二和週四同分，先看看哪天夥伴能到場提供意見，隔天又有空檔修改內容。",
  },
  monthly: {
    en: "This month’s reading uses a reference date, so it won’t tell you how every day will go. Open your sign to find the new and full moon dates. For a new reading habit, try ten minutes a day from the earlier date. On the later date, count how many days you read and adjust the pace.",
    ja: "今月の運勢は基準日の情報から読んでいます。毎日の点数を平均したものではありません。星座か十二支を選ぶと、新月と満月の日付を確認できます。読書を習慣にしたいなら、先に来る日から一日10分だけ読んで、次の節目に何日続いたか振り返ってみましょう。",
    "zh-CN": "本月运势以基准日的信息为依据，不能当作整个月每日评分的平均值。点开星座或生肖，看看本月新月和满月的日期。想养成阅读习惯，可以从较早的那个日期开始每天读十分钟，到下一个日期再回顾实际读了几天，决定是否调整时长。",
    "zh-TW": "本月運勢採用基準日的資料，並非整個月每日分數的平均值。點選星座或生肖，就能查看本月的新月與滿月日期。若想培養閱讀習慣，可以從較早的那一天起每天讀十分鐘，到下一個日期再看看自己讀了幾天，決定是否調整時間。",
  },
};

function periodPageTitle(label: string, locale: FortuneLocale): string {
  if (locale === "ja") return `${label}の星座・十二支運勢 | 꿀꿀 운세`;
  if (locale === "zh-CN") return `${label}星座与生肖运势 | 꿀꿀 운세`;
  if (locale === "zh-TW") return `${label}星座與生肖運勢 | 꿀꿀 운세`;
  return `${label} Zodiac & Chinese Zodiac Fortune | 꿀꿀 운세`;
}
function periodDescription(label: string, locale: FortuneLocale): string {
  if (locale === "ja") return `${label}の${FORTUNE_COPY[locale].fortune}。12星座と12生肖それぞれの総合運・恋愛運・金運・健康運・仕事運を比較できます。日柱・月柱・節気・月の位置から導いた計算根拠もあわせて確認できます。`;
  if (locale === "zh-CN") return `${label}${FORTUNE_COPY[locale].fortune}，可比较12星座与12生肖各自的综合运、感情运、财运、健康运和事业运，并同时查看根据日柱、月柱、节气与月亮位置计算出的参考依据。`;
  if (locale === "zh-TW") return `${label}${FORTUNE_COPY[locale].fortune}，可比較12星座與12生肖各自的綜合運、感情運、財運、健康運和事業運，並同時查看根據日柱、月柱、節氣與月亮位置計算出的參考依據。`;
  return `${label} ${FORTUNE_COPY[locale].fortune}: compare overall, love, money, health and work guidance for all 12 zodiac and 12 Chinese zodiac signs, with calculated day and month pillars, solar terms and lunar position.`;
}

export function generateStaticParams() { return LOCALE_PARAMS.flatMap((locale) => FORTUNE_PERIOD_IDS.map((period) => ({ locale, period }))); }

export async function generateMetadata({ params }: { params: Promise<{ locale: string; period: string }> }) {
  const { locale: localeParam, period } = await params;
  const locale = resolveLocale(localeParam);
  if (!locale || !isFortunePeriodId(period)) return {};
  const label = periodLabel(period, locale);
  const base = `/fortune/${period}`;
  return buildSeoMetadata({ path: `/${prefix(locale)}${base}`, title: periodPageTitle(label, locale), description: periodDescription(label, locale), keywords: [label, FORTUNE_COPY[locale].zodiac, FORTUNE_COPY[locale].animal, FORTUNE_COPY[locale].fortune], locale, hreflang: { ko: base, "x-default": base, en: `/en${base}`, ja: `/ja${base}`, "zh-CN": `/zh${base}`, "zh-TW": `/zh-tw${base}` } });
}

export default async function LocalizedFortunePeriodPage({ params }: { params: Promise<{ locale: string; period: string }> }) {
  const { locale: localeParam, period: periodParam } = await params;
  const locale = resolveLocale(localeParam);
  if (!locale || !isFortunePeriodId(periodParam)) notFound();
  const period = periodParam as FortunePeriodId;
  const base = `/${prefix(locale)}/fortune`;
  const models = [...getSiblingProfiles("zodiac"), ...getSiblingProfiles("animal")].map((profile) => ({ source: profile, translated: getLocalizedProfile(profile, locale), vm: buildSignViewModel(profile, period) })).filter((row) => row.vm);
  const label = periodLabel(period, locale);
  const title = periodPageTitle(label, locale);
  const description = periodDescription(label, locale);
  const guidance = guidanceByPeriod[period][locale === "ko" ? "en" : locale];
  return <>
    <main className="cd-yeoni-surface min-h-screen bg-[linear-gradient(180deg,#fffaf7_0%,#fff3f8_44%,#fffaf7_100%)] pb-24 text-[#3c1830] dark:bg-[linear-gradient(165deg,#3a0e28_0%,#2e0a20_55%,#24081a_100%)] dark:text-[#fff1f7]">
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 sm:pt-12">
        <nav aria-label="Breadcrumb" className="text-xs text-[#70445c]"><Link href={`/${prefix(locale)}/`}>{FORTUNE_COPY[locale].home}</Link> <span aria-hidden="true">›</span> <Link href={`/${prefix(locale)}/today`}>{FORTUNE_COPY[locale].today}</Link> <span aria-hidden="true">›</span> {label}</nav>
        <h1 className="mt-6 text-3xl font-black">{label} {FORTUNE_COPY[locale].fortune}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#70445c]">{guidance}</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {models.map(({ source, translated, vm }) => <li key={source.id}><Link href={`${base}/${period}/${source.id}`} className="block rounded-2xl border border-[#f4bed1]/70 bg-white/85 p-4 dark:bg-[#2e0a20]/60"><span className="font-extrabold">{translated.symbol} {translated.nameKo}</span><span className="float-right font-bold text-[#b31955]">{vm!.score.overall}/10</span><span className="mt-1 block text-xs text-[#70445c]">{translated.rangeLabel}</span><span className="mt-2 block text-xs font-bold text-[#b31955]">{langBoxText(vm!.entry.keyword, locale)}</span></Link></li>)}
        </ul>
      </div>
    </main>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildCollectionPageJsonLd({ title, description, path: `${base}/${period}` })) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd([{ name: FORTUNE_COPY[locale].home, path: `/${prefix(locale)}/` }, { name: FORTUNE_COPY[locale].today, path: `/${prefix(locale)}/today` }, { name: label, path: `${base}/${period}` }])) }} />
  </>;
}
