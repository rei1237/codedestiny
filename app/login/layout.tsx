import type { Metadata } from "next";
import { ROBOTS_META } from "../../lib/seo/index-policy.mjs";
import { AUTH_SPACE_BOOT_SCRIPT } from "../components/auth/auth-space";

const LOGIN_LAYOUT_TEXT_TRANSLATIONS = {
  ko: {
    title: "로그인",
    description: "꿀꿀운세 회원 로그인을 위한 비공개 페이지입니다.",
  },
  en: {
    title: "Log In",
    description: "Private page for 꿀꿀운세 member login.",
  },
  ja: {
    title: "ログイン",
    description: "꿀꿀운세会員ログイン用の非公開ページです。",
  },
} as const;

const loginLayoutCopy = LOGIN_LAYOUT_TEXT_TRANSLATIONS.ko;

export const metadata: Metadata = {
  title: loginLayoutCopy.title,
  description: loginLayoutCopy.description,
  alternates: {
    canonical: "/login/",
  },
  robots: ROBOTS_META.NOINDEX,
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 첫 페인트 전에 복귀 경로로 표면(네오 다크 | 영냥이 밤)을 정해, 스켈레톤부터 같은 표면을 입힌다(깜빡임 방지).
  // 새 신호 없이 next·returnTo 만 읽는다 — app/components/auth/auth-space.ts.
  return <><script dangerouslySetInnerHTML={{ __html: AUTH_SPACE_BOOT_SCRIPT }} />{children}</>;
}
