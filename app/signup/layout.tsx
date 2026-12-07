import type { Metadata } from "next";
import { ROBOTS_META } from "../../lib/seo/index-policy.mjs";
import { AUTH_SPACE_BOOT_SCRIPT } from "../components/auth/auth-space";

const SIGNUP_LAYOUT_TEXT_TRANSLATIONS = {
  ko: {
    title: "회원가입",
    description: "꿀꿀운세 회원가입을 위한 비공개 페이지입니다.",
  },
  en: {
    title: "Sign Up",
    description: "Private page for creating a 꿀꿀운세 account.",
  },
  ja: {
    title: "新規登録",
    description: "꿀꿀운세会員登録用の非公開ページです。",
  },
} as const;

const signupLayoutCopy = SIGNUP_LAYOUT_TEXT_TRANSLATIONS.ko;

export const metadata: Metadata = {
  title: signupLayoutCopy.title,
  description: signupLayoutCopy.description,
  alternates: {
    canonical: "/signup/",
  },
  robots: ROBOTS_META.NOINDEX,
};

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 첫 페인트 전에 복귀 경로로 표면(네오 다크 | 영냥이 밤)을 정해, 스켈레톤부터 같은 표면을 입힌다(깜빡임 방지).
  // 새 신호 없이 next·returnTo 만 읽는다 — app/components/auth/auth-space.ts.
  return <><script dangerouslySetInnerHTML={{ __html: AUTH_SPACE_BOOT_SCRIPT }} />{children}</>;
}
