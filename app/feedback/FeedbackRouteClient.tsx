"use client";

import dynamic from "next/dynamic";
import { CANVAS } from "./_lib/styles";

function FeedbackShell() {
  return (
    <main aria-busy="true" className={CANVAS + " px-4 py-5 sm:py-9"}>
      <div aria-hidden="true" className="mx-auto flex w-full max-w-4xl flex-col gap-5 motion-safe:animate-pulse sm:gap-6">
        <div className="h-11 w-52 max-w-full rounded-xl bg-[var(--cd-surface-quiet)]" />
        <div className="h-24 w-full rounded-xl bg-[var(--cd-surface-quiet)]" />
        <div className="h-6 w-40 rounded bg-[var(--cd-surface-quiet)]" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="h-[58px] rounded-xl bg-[var(--cd-surface-quiet)]" />
          ))}
        </div>
      </div>
    </main>
  );
}

const FeedbackClient = dynamic(() => import("./FeedbackClient"), {
  ssr: false,
  loading: () => <FeedbackShell />,
});

export default function FeedbackRouteClient() {
  return <FeedbackClient />;
}
