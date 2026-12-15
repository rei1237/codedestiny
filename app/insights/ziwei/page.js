import InsightTopicArchive from "../InsightTopicArchive";
import { ZIWEI_READING_ORDER } from "../ziwei-reading-order";
import { buildSeoMetadata } from "../../../lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "../../../lib/structured-data";

const path = "/insights/ziwei";
const INSIGHTS_ZIWEI_PAGE_TEXT_TRANSLATIONS = {
  ko: {
    title: "자미두수 용어 사전 | 명궁·12궁·14주성·사화",
    description: "자미두수 명반의 명궁과 신궁은 어떻게 다를까요? 재백궁·관록궁·부처궁의 뜻과 14주성, 삼방사정, 사화 읽는 순서를 예시로 알아보세요.",
    keywords: ["자미두수 공부", "자미두수 용어", "명궁 재백궁 관록궁", "12궁 이름"],
    breadcrumbs: ["꿀꿀운세 홈", "운세 인사이트", "자미두수 인사이트"],
    archiveTitle: "자미두수 용어 사전과 명반 읽는 순서",
    intro: "자미두수 명반은 태어난 날짜와 시각을 바탕으로 열두 칸에 별을 배치한 표입니다. 궁은 일이나 관계처럼 살펴볼 주제를, 별은 그 안에서 드러날 수 있는 행동 방식을 가리킵니다.",
  },
  en: {
    title: "Zi Wei Dou Shu Insights Hub · Chart and 12 Palaces Guide | 꿀꿀 운세",
    description: "A dedicated Zi Wei Dou Shu hub focused on natal charts, the 12 palaces, Ming Palace, Wealth Palace, and Career Palace.",
    keywords: ["Zi Wei Dou Shu", "Zi Wei chart", "12 palaces", "Ming Palace", "how to read Zi Wei"],
    breadcrumbs: ["Home", "Fortune Insights", "Zi Wei Insights"],
    archiveTitle: "Zi Wei Dou Shu Insights Hub",
    intro: "A Zi Wei SEO hub that follows the real order of reading charts, 12 palaces, transformations, and compatibility.",
  },
  ja: {
    title: "紫微斗数インサイトハブ · 命盤・十二宮解釈ガイド | 꿀꿀 운세",
    description: "紫微斗数、紫微斗数命盤、十二宮、命宮・財帛宮・官禄宮の解釈を集中的に整理した紫微斗数専用ハブです。",
    keywords: ["紫微斗数", "紫微斗数 命盤", "紫微斗数 十二宮", "命宮", "紫微斗数の見方"],
    breadcrumbs: ["ホーム", "運勢インサイト", "紫微斗数インサイト"],
    archiveTitle: "紫微斗数インサイトハブ",
    intro: "紫微斗数命盤、十二宮、四化、相性解釈を、実際の命盤を読む順序に沿って提供する紫微斗数SEOハブです。",
  },
};
const insightsZiweiPageCopy = INSIGHTS_ZIWEI_PAGE_TEXT_TRANSLATIONS.ko;
const title = insightsZiweiPageCopy.title;
const description = insightsZiweiPageCopy.description;

export const metadata = buildSeoMetadata({
  path,
  title,
  description,
  keywords: insightsZiweiPageCopy.keywords,
});

export default function InsightsZiweiPage() {
  const collectionPage = buildCollectionPageJsonLd({ title, description, path });
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: insightsZiweiPageCopy.breadcrumbs[0], path: "/" },
    { name: insightsZiweiPageCopy.breadcrumbs[1], path: "/insights" },
    { name: insightsZiweiPageCopy.breadcrumbs[2], path },
  ]);

  return (
    <>
      <InsightTopicArchive
        topic="ziwei"
        title={insightsZiweiPageCopy.archiveTitle}
        intro={insightsZiweiPageCopy.intro}
        serviceCtaPath="/ziwei"
        curatedSlugs={ZIWEI_READING_ORDER}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionPage) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
    </>
  );
}
