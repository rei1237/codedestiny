import type { Metadata } from "next";
import { ROBOTS_META } from "../../../lib/seo/index-policy.mjs";
import { PLAY_COPY_KO } from "./play-copy.mjs";
import DestinyStoryPlay from "./DestinyStoryPlay";

// 개발용 플레이 화면. 색인 원장 hidden("/destiny-story") 아래라 사이트맵·홈·메뉴에 올리지 않는다.
export const metadata: Metadata = {
  title: PLAY_COPY_KO.metaTitle,
  description: PLAY_COPY_KO.metaDescription,
  alternates: { canonical: "/destiny-story/play/" },
  robots: ROBOTS_META.NOINDEX,
};

export default function DestinyStoryPlayPage() {
  return <DestinyStoryPlay />;
}
