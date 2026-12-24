import type { CatalogItem } from '@/lib/catalog/product-catalog';
import details from '@/lib/marketing/feature-visual-details.generated.json';
import samples from '@/lib/marketing/result-samples.json';
import { masterEpisodes } from '@/lib/brand/master-episodes.mjs';
import type { WebtoonCut } from '@/app/components/webtoon/CutReader';

export type ProductGuide = {
  image?: string;
  /** 같은 그림의 큰 판(예: "...-320.webp 320w, ...-960.webp 960w"). 없으면 image 하나만 쓴다. */
  imageSrcSet?: string;
  topics?: string[];
  sample?: { title: string; text: string; action?: string };
  /** 이 상담의 소개 웹툰 중 4~6컷. 서버에서 골라 보내 전체 대본을 클라이언트에 싣지 않는다. */
  episode?: { id: string; title: string; cuts: WebtoonCut[] };
  /** 구매 인증 후기를 불러올 후기 카탈로그 상품 id(worker/lib/review-product-catalog.js). */
  reviewProductId?: string;
  /** 가격 옆에 적는 받는 것(장 수·가격에 포함된 횟수). FLOW_V2_FACTS 에 있는 상품만 가진다. */
  facts?: { chapters?: number; followUps?: number; checkIns?: number };
};

type Detail = {
  featureKey?: string;
  verification?: string;
  cardImage?: string;
  heroVariants?: { src: string; width: number }[];
  contents?: { title: string }[];
  sample?: ProductGuide['sample'];
};

type Episode = { title: string; points: { cut: number }[]; cuts: Pick<WebtoonCut, 'src' | 'w' | 'h' | 'alt' | 'lines'>[] };

// 상품 → 같은 상담의 기존 소개 웹툰(lib/brand/master-episodes.mjs). 웹툰이 없는 상품은 적지 않는다(새 그림을 만들지 않는다).
export const FLOW_V2_EPISODES: Record<string, string> = {
  'new-year-2027': 'new-year', 'tarot-three': 'tea', 'love-now': 'love-secret', 'love-pattern': 'codex',
  'life-golden-map': 'life-book', 'year-caution': 'heukwol', 'six-arts-fusion': 'fusion',
  'neo-direct-strategy': 'neo', 'baby-naming': 'legacy-naming',
};

// 상품 → 후기 카탈로그 상품. 워커의 resolveReviewProductByFeatureKey(item.legacy.productId) 와 같아야 한다
// (__tests__/ui/consultation-detail.test.mjs 가 홈 카탈로그 전체를 대조한다). 워커 모듈을 화면 번들에 싣지 않으려고 값으로 둔다.
export const FLOW_V2_REVIEW_PRODUCTS: Record<string, string> = {
  'new-year-2027': 'new-year', 'saju-reading': 'yeongnyangi', 'saju-question': 'yeongnyangi',
  'tarot-three': 'fortune-tea-house', 'love-now': 'love-coach', 'love-pattern': 'master-love-codex',
  'compatibility': 'love-coach', 'life-golden-map': 'life-book', 'year-caution': 'heukwol',
  'six-arts-fusion': 'fusion-fortune', 'neo-direct-strategy': 'neo-operation-room', 'baby-naming': 'naming',
};

// 가격 옆에 적는 받는 것. 워커 정의로 확인되는 숫자만 값으로 둔다(같은 테스트가 워커 원본·작성된 상세 목차와 대조한다).
// 장 수를 대조할 워커 값이 없거나 어긋나는 상품(인생의 책·네오·신년·타로)은 장 수를 적지 않는다. 분량(글자 수)은 약속하지 않는다.
export const FLOW_V2_FACTS: Record<string, NonNullable<ProductGuide['facts']>> = {
  'love-now': { chapters: 30 }, 'love-pattern': { chapters: 20 },
  'tarot-three': { followUps: 1 }, 'six-arts-fusion': { followUps: 3 }, 'neo-direct-strategy': { checkIns: 2 },
};

/** 미리 볼 컷 번호(1부터). 첫 컷·마지막 컷·받는 것 컷을 두고, 모자라면 가장 긴 빈틈의 가운데를 채운다. */
export function previewCutNumbers(total: number, keyCuts: number[], min = 4, max = 6): number[] {
  if (!Number.isInteger(total) || total < 1) return [];
  const picked = new Set([1, ...keyCuts.filter(n => Number.isInteger(n) && n >= 1 && n <= total), total]);
  const sorted = () => [...picked].sort((a, b) => a - b);
  while (picked.size < Math.min(min, total)) {
    const list = sorted();
    let at = 1;
    for (let i = 2; i < list.length; i++) if (list[i] - list[i - 1] > list[at] - list[at - 1]) at = i;
    if (list[at] - list[at - 1] < 2) break;
    picked.add(Math.floor((list[at - 1] + list[at]) / 2));
  }
  const list = sorted();
  return list.length > max ? [...list.slice(0, max - 1), list[list.length - 1]] : list;
}

function episodePreview(id: string | undefined): ProductGuide['episode'] {
  const episode = id ? (masterEpisodes as Record<string, Episode>)[id] : undefined;
  if (!id || !episode) return undefined;
  const cuts = previewCutNumbers(episode.cuts.length, episode.points.map(point => point.cut)).map(n => {
    const scene = episode.cuts[n - 1];
    return { src: scene.src, w: scene.w, h: scene.h, alt: scene.alt, lines: scene.lines, singleFile: true, widths: [], fallback: scene.w,
      kind: scene.lines.some(line => line.speaker) ? 'dialogue' : 'narration' };
  });
  return { id, title: episode.title, cuts };
}

function srcSetOf(small: string | undefined, variants: { src: string; width: number }[] = []) {
  const width = Number(small?.match(/-(\d+)\.webp$/)?.[1]);
  const rows = [...(small && width ? [{ src: small, width }] : []), ...variants.filter(row => row.src && row.width > (width || 0))];
  return rows.length > 1 ? rows.map(row => `${row.src} ${row.width}w`).join(', ') : undefined;
}

// 공개 예시에서 선택한 상품의 일부만 전달한다. 금액, 권한과 입력은 기존 카탈로그가 맡는다.
export function productGuide(item: CatalogItem): ProductGuide {
  const extras = { episode: episodePreview(FLOW_V2_EPISODES[item.id]), reviewProductId: FLOW_V2_REVIEW_PRODUCTS[item.id],
    facts: FLOW_V2_FACTS[item.id] };
  return Object.fromEntries(Object.entries({ ...baseGuide(item), ...extras }).filter(([, value]) => value !== undefined)) as ProductGuide;
}

function baseGuide(item: CatalogItem): ProductGuide {
  if (item.id === 'year-caution') {
    return { image: '/images/service-introductions/heukwol-320.webp',
      imageSrcSet: '/images/service-introductions/heukwol-320.webp 320w, /images/service-introductions/heukwol-640.webp 640w',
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
    imageSrcSet: srcSetOf(match.cardImage, match.heroVariants),
    // 찻집 안내는 상담 순서다. 타로 세 장·다섯 장의 결과 목차와 구분한다.
    topics: item.id === 'tarot-three' ? undefined : match.contents?.map(entry => entry.title).filter(Boolean),
    sample: match.sample,
  };
}
