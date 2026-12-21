import type { CatalogItem } from '@/lib/catalog/product-catalog';
import details from '@/lib/marketing/feature-visual-details.generated.json';
import samples from '@/lib/marketing/result-samples.json';
import { masterEpisodes } from '@/lib/brand/master-episodes.mjs';

export type ProductGuide = {
  image?: string;
  topics?: string[];
  sample?: { title: string; text: string; action?: string };
};

type Detail = {
  featureKey?: string;
  verification?: string;
  cardImage?: string;
  contents?: { title: string }[];
  sample?: ProductGuide['sample'];
};

// 공개 예시에서 선택한 상품의 일부만 전달한다. 금액, 권한과 입력은 기존 카탈로그가 맡는다.
export function productGuide(item: CatalogItem): ProductGuide {
  if (item.id === 'year-caution') {
    return { image: '/images/service-introductions/heukwol-320.webp',
      topics: masterEpisodes.heukwol.points.map(({ title }: { title: string }) => title) };
  }
  if (item.id === 'compatibility') {
    // 기본과 고급의 구성은 다르므로 고급판의 목차를 기본판에 노출하지 않는다.
    return { image: '/images/free-list/compatibility-320.webp' };
  }
  if (item.id === 'saju-reading' || item.id === 'saju-question') {
    const example = samples.find(entry => entry.id === 'yn-saju');
    // The readings share an excerpt, but each consultation has its own cover.
    return {
      image: item.id === 'saju-reading'
        ? '/images/home/explore-v1/yn-saju-reading-cover.webp'
        : '/images/home/explore-v1/yn-saju-question-cover.webp',
      sample: example?.excerpts?.length ? { title: '영냥이의 사주 풀이', text: example.excerpts.join(' ') } : undefined };
  }
  const match = (Object.values(details.items) as Detail[]).find(entry =>
    entry.verification === 'verified' && entry.featureKey === item.legacy.productId);
  if (!match) return {};
  return {
    image: match.cardImage,
    // 찻집 안내는 상담 순서다. 타로 세 장·다섯 장의 결과 목차와 구분한다.
    topics: item.id === 'tarot-three' ? undefined : match.contents?.map(entry => entry.title).filter(Boolean),
    sample: match.sample,
  };
}
