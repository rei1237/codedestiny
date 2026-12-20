"use client";

import variants from './explore-images.json';

const mascot = '/images/home/illustrated/yeoni-joy-160.webp';

// A cached HTML page may temporarily be ahead of its image deployment.
// Retry the existing illustration before using a small shared character.
export default function ExploreArtwork({ src, ...props }) {
  const preferred = variants[src] || src || mascot;
  function recover(img) {
    const current = img.getAttribute('src');
    if (current === mascot) {
      img.hidden = true;
      return;
    }
    img.removeAttribute('srcset');
    img.src = current === preferred && src && src !== preferred ? src : mascot;
  }
  return <img {...props} key={preferred} src={preferred} alt=""
    ref={img => { if (img?.complete && !img.naturalWidth) recover(img); }}
    onError={event => recover(event.currentTarget)}
    onLoad={event => { event.currentTarget.hidden = false; }}/>;
}
