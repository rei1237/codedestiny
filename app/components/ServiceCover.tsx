import { serviceArtwork } from "@/js/core/popular-services.mjs";

type CoverId = "tarot-mindscan" | "nakshatra-ai" | "saju-sibyl" | "naming-ai" | "heukwol";

/** 소개 화면에서만 쓰는 가로 표지. 그림은 홈과 같은 원본에서 읽는다. */
export default function ServiceCover({ id, alt = "" }: { id: CoverId; alt?: string }) {
  const art = serviceArtwork(id);
  if (!art) return null;
  // eslint-disable-next-line @next/next/no-img-element -- 공용 표지에 있는 해상도별 WebP를 쓴다.
  return <img src={art.src} srcSet={art.srcSet} alt={alt} width={1536} height={1024}
    sizes="(max-width: 720px) 94vw, 680px" loading="eager" decoding="async" fetchPriority="high"
    data-cd-image={id === "heukwol" ? "episode.heukwol.cover" : undefined}
    style={{ display:"block", width:"100%", height:"auto", aspectRatio:"3 / 2" }} />;
}
