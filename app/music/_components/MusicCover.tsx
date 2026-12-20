"use client";

import { useState, type ImgHTMLAttributes } from "react";
import { buildCoverSrc } from "../_lib/musicFormat";

type ImageProps = Pick<ImgHTMLAttributes<HTMLImageElement>, "className" | "width" | "height" | "loading" | "fetchPriority"> & {
  alt: string;
};
type Props = ImageProps & { coverUrl: string; localCover?: string; resizeWidth?: number };
const musicIllustration = "/feature-details/assets/music-320.webp";

export function MusicCover({ coverUrl, localCover, resizeWidth, ...props }: Props) {
  const sources = coverUrl ? Array.from(new Set([
    buildCoverSrc(coverUrl, resizeWidth),
    coverUrl,
    localCover?.startsWith("/music-covers/") ? localCover : "",
    musicIllustration,
  ].filter(Boolean))) : [];
  return <CoverAttempt key={sources.join("|")} sources={sources} {...props} />;
}

function CoverAttempt({ sources, alt, ...props }: ImageProps & { sources: string[] }) {
  const [index, setIndex] = useState(0);
  const src = sources[index];
  if (!src) return <span className={props.className} data-empty="true" aria-hidden="true">🌙</span>;

  // 서버 HTML의 이미지가 React 연결 전에 실패해도 다음 후보로 넘어간다.
  const retry = () => setIndex(index + 1);
  return (
    <img
      key={src}
      {...props}
      alt={src === musicIllustration ? "" : alt}
      src={src}
      decoding="async"
      ref={(image) => { if (image?.complete && image.naturalWidth === 0) retry(); }}
      onError={retry}
    />
  );
}
