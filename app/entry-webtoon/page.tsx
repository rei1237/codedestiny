import EntryWebtoon from "../_entry/EntryWebtoon";
import { SERVICE_GUIDE_LABEL } from '@/lib/brand/service-guide-webtoon.mjs';
import { readingComicArtRevision, readingComicPanelSize } from '@/lib/brand/reading-comics.mjs';
import { pageOpenGraph } from '@/lib/seo/page-open-graph';
import { toCanonicalUrl } from '@/lib/seo/siteSeo';

const title = `${SERVICE_GUIDE_LABEL} | 꿀꿀 운세`;
const description = "사주·타로·자미두수 등에서 성격과 일, 돈, 인연을 어떻게 읽는지 웹툰으로 미리 살펴보고 내 질문에 맞는 상담을 골라보세요.";
const canonical = toCanonicalUrl("/entry-webtoon/");
const images = [{ url: '/images/story-comics/guide/1.webp?v=' + readingComicArtRevision, ...readingComicPanelSize, alt: "연이와 영냥이가 궁금한 이야기를 묻는 상담 안내 웹툰 첫 컷" }];
export const metadata = {
  title, description,
  openGraph: { ...pageOpenGraph(canonical), title, description, images },
  twitter: { card: "summary_large_image", title, description, images },
  alternates: { canonical },
};
export default function EntryWebtoonPage() {
  return <main><EntryWebtoon /></main>;
}
