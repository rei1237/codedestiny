// 인증 퍼널(로그인·가입·가입 마무리) 공용 입력 클래스.
//
// app/feedback/_lib/styles.ts 와 같은 규약이다 — CSS Module 없이 Tailwind 만 쓰고,
// 색은 ./auth-space.css 의 --auth-* 변수로 읽는다(2026-12-07 Phase 5 톤). 기본값은 DESIGN.md 의 neo 토큰 실제 값
// (neo-bg #0a0818 · neo-text #f4eeff · neo-accent #c4b5fd)이고, 영냥이로 돌아가는 경우만 밤 토큰으로 바뀐다.
// 🔴 이 클래스는 data-auth-space 조상(AuthShell 의 <main>) 안에서만 쓴다 — 바깥에서는 변수가 비어 색이 사라진다.
//
// 🔴 이 화면들은 dark: 병행이 아니라 **다크 단일 커밋**이다(AuthShell 이 [color-scheme:dark] 로
// 고정한다). 그래서 여기에는 dark: 짝을 두지 않는다 — 반쪽 오버라이드가 생길 여지 자체를 없앤다.

// text-base = 16px. iOS 가 폼 포커스 시 확대하는 것을 막는 유일한 조건이다.
// 상태 전부 구현: default · hover · focus-visible · disabled.
export const AUTH_INPUT =
  "min-h-12 w-full rounded-xl border border-[color:var(--auth-input-line)] bg-[color:var(--auth-input-bg)] px-3 text-base text-[color:var(--auth-input-text)] outline-none transition-colors placeholder:text-[color:var(--auth-placeholder)] hover:border-[color:var(--auth-input-line-hover)] focus-visible:border-[color:var(--auth-input-focus)] focus-visible:ring-2 focus-visible:ring-[color:var(--auth-input-ring)] disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:transition-none";

export const AUTH_LABEL = "mb-1.5 block text-sm font-bold text-[color:var(--auth-label)]";
