import EntryWebtoon from "../_entry/EntryWebtoon";
import { SERVICE_GUIDE_LABEL } from '@/lib/brand/service-guide-webtoon.mjs';
import { pageOpenGraph } from '@/lib/seo/page-open-graph';
import { toCanonicalUrl } from '@/lib/seo/siteSeo';

const title = `${SERVICE_GUIDE_LABEL} | 꿀꿀 운세`;
const description = "사주·타로부터 대표 상담과 전문가 상담까지, 연이와 네오의 이야기로 알아보세요. 서비스별 해석 방식과 이용 순서를 살피고 내 고민에 맞는 상담을 골라보세요.";
const canonical = toCanonicalUrl("/entry-webtoon/");
const images = [{ url: "/images/entry-webtoon/imagine-desk-720.webp", width: 720, height: 480, alt: "사직서와 통장이 나란히 놓인 상담 이야기 속 책상" }];
export const metadata = {
  title, description,
  openGraph: { ...pageOpenGraph(canonical), title, description, images },
  twitter: { card: "summary_large_image", title, description, images },
  alternates: { canonical },
};
export default function EntryWebtoonPage() {
  return <main><EntryWebtoon /></main>;
}
