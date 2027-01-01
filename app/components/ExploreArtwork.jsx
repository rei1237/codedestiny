"use client";

import variants from './explore-images.json';
import largeCards from './explore-images-large.json';
import { versionedArtwork } from '@/js/core/popular-services.mjs';

const mascot = '/images/home/illustrated/yeoni-joy-160.webp';

// A cached HTML page may temporarily be ahead of its image deployment.
// Retry the existing illustration before using a small shared character.
export default function ExploreArtwork({ src, ...props }) {
  const preferred = versionedArtwork(variants[src] || src || mascot);
  // 검색 목록의 52~72px 칸은 작은 파일 하나로 충분하다. 가로 카드만 2배 원화를 쓴다.
  const large = Number(props.width) >= 320 && versionedArtwork(largeCards[src] || (src?.startsWith('/images/explore/cards/') && src.replace('-320.webp', '-640.webp')));
  function recover(img) {
    if (large && img.hasAttribute('srcset')) {
      img.removeAttribute('srcset');
      img.src = preferred;
      return;
    }
    const current = img.getAttribute('src');
    if (current === mascot) {
      img.hidden = true;
      return;
    }
    img.removeAttribute('srcset');
    img.src = current === preferred && src && src !== preferred ? src : mascot;
  }
  return <img {...props} key={preferred} src={preferred} alt=""
    srcSet={large ? `${preferred} 1x, ${large} 2x` : undefined}
    ref={img => { if (img?.complete && !img.naturalWidth) recover(img); }}
    onError={event => recover(event.currentTarget)}
    onLoad={event => { event.currentTarget.hidden = false; }}/>;
}
