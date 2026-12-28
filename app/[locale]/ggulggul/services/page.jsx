import ExplorePage from '@/app/components/explore/ExplorePage';
import { PUBLIC_LOCALES, localeUrlSegment } from '@/lib/i18n/locales';
import { pageOpenGraph } from '@/lib/seo/page-open-graph';
import en from '@/public/i18n/en/explore.json';
import enConcept from '@/public/i18n/en/concept.json';
import ja from '@/public/i18n/ja/explore.json';
import jaConcept from '@/public/i18n/ja/concept.json';
import zhCn from '@/public/i18n/zh-cn/explore.json';
import zhCnConcept from '@/public/i18n/zh-cn/concept.json';
import zhTw from '@/public/i18n/zh-tw/explore.json';
import zhTwConcept from '@/public/i18n/zh-tw/concept.json';
import { resolveLocale } from '../../_lib';

const PAGES = {
  en:{ runtime:'en', copy:en.explore, concept:enConcept },
  ja:{ runtime:'ja', copy:ja.explore, concept:jaConcept },
  zh:{ runtime:'zh-CN', copy:zhCn.explore, concept:zhCnConcept },
  'zh-TW':{ runtime:'zh-TW', copy:zhTw.explore, concept:zhTwConcept },
};

export const dynamicParams = false;
export function generateStaticParams() {
  return PUBLIC_LOCALES.map(locale => ({ locale:localeUrlSegment(locale) }));
}

// 원어민 검수 전이라 검색에는 내보내지 않는다.
export async function generateMetadata({ params }) {
  const locale = resolveLocale((await params).locale);
  const { title, description } = PAGES[locale].copy.meta;
  const url = `https://code-destiny.com/${localeUrlSegment(locale)}/ggulggul/services/`;
  return { title, description, alternates:{ canonical:url }, robots:{ index:false, follow:true }, openGraph:{ ...pageOpenGraph(url), title, description } };
}

export default async function LocaleServicesPage({ params }) {
  const locale = resolveLocale((await params).locale);
  const { runtime, copy, concept } = PAGES[locale];
  return <ExplorePage locale={locale} runtime={runtime} copy={copy} conceptCopy={concept} />;
}
