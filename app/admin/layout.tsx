import type { Metadata } from "next";
// 관리자 전용 토큰·공용 부품. app/insights/layout.js 가 insights-hub.css 를 싣는 것과 같은 자리다.
// 🔴 styles/ 에 두지 않는다 — sync:public 이 public/styles/ 로 미러하면서 정적 셸의
//    build-<hash> 캐시 키를 통째로 갱신한다(실측 19개 파일). Next 가 번들하므로 미러는 불필요하다.
import "./admin-yehwa.css";
import "./operations-guild.css";

import AdminShell from "./_components/AdminShell";
import { ROBOTS_META } from "../../lib/seo/index-policy.mjs";

const ADMIN_LAYOUT_TITLE = "Code Destiny Admin";
const ADMIN_LAYOUT_DESCRIPTION = "Private Code Destiny operations dashboard.";

const ADMIN_LAYOUT_METADATA: Metadata = {
  title: ADMIN_LAYOUT_TITLE,
  description: ADMIN_LAYOUT_DESCRIPTION,
  alternates: {
    canonical: "/admin/",
  },
  robots: ROBOTS_META.NOINDEX,
};

export const metadata = ADMIN_LAYOUT_METADATA;

// 로그인 화면을 제외한 관리자 진입은 서버가 확인한 현재 세션을 사용한다.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
