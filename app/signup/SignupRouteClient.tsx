"use client";

import dynamic from "next/dynamic";
// 스켈레톤도 같은 표면 토큰을 쓴다. 정적 HTML 이라 공간은 레이아웃 부트 스크립트가 html 에 단 값을 따른다.
import "../components/auth/auth-space.css";

const SignupClient = dynamic(() => import("./SignupClient"), {
  ssr: false,
  loading: () => <SignupShell />,
});

export default function SignupRouteClient() {
  return <SignupClient />;
}

function SignupShell() {
  return (
    <main data-auth-space="boot" className="relative min-h-[100dvh] overflow-x-hidden bg-[color:var(--auth-bg)] px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] text-[color:var(--auth-text)] [color-scheme:dark] sm:px-6" aria-busy="true">
      <div className="relative mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-2.5rem)] w-full max-w-[440px] py-3">
        <section className="my-auto w-full rounded-[24px] border border-[color:var(--auth-card-line)] bg-[color:var(--auth-card)] p-5 shadow-[0_24px_70px_rgba(0,0,0,.38)] sm:p-7">
          <div className="mx-auto h-[52px] w-[52px] rounded-2xl bg-white/10" />
          <div className="mx-auto mt-4 h-8 w-3/5 rounded-2xl bg-white/10" />
          <div className="mx-auto mt-2 h-4 w-11/12 rounded-full bg-white/[0.07]" />
          <div className="my-4 min-h-6" />
          <div className="grid gap-3">
            <div className="h-12 rounded-xl bg-white/10" />
            <div className="h-12 rounded-xl bg-white/10" />
            <div className="h-12 rounded-xl bg-white/10" />
            <div className="mt-2 h-12 rounded-xl bg-white/[0.07]" />
            <div className="h-12 rounded-xl bg-white/[0.07]" />
            <div className="h-12 rounded-xl bg-[color:var(--auth-primary-ghost)]" />
          </div>
        </section>
      </div>
    </main>
  );
}
