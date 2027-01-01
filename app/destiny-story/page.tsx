import type { Metadata } from "next";
import { ROBOTS_META } from "../../lib/seo/index-policy.mjs";
import DestinyStoryShelf from "./DestinyStoryShelf";

// 책장 화면 시안. 출시 전까지 색인하지 않고(색인 원장 hidden("/destiny-story")), 사이트맵·홈·메뉴에 올리지 않는다.
export const metadata: Metadata = {
  title: "운명 서사",
  description: "내 명식을 설정으로 삼는 이야기 여섯 편의 책장입니다. 준비 중인 화면입니다.",
  alternates: { canonical: "/destiny-story/" },
  robots: ROBOTS_META.NOINDEX,
};

export default function DestinyStoryPage() {
  return <DestinyStoryShelf />;
}
