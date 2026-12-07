// 로그인·가입 화면이 어느 공간의 표면을 입을지 고른다(2026-12-07 Phase 5 톤, 보정 13).
//
// 🔴 새 신호(쿼리·쿠키·저장값)를 만들지 않는다. 이미 있는 복귀 경로(returnTo·next·redirect)를
// resolveAuthReturnPath 로 읽어, 그 경로가 영냥이(/yeongnyangi/) 아래면 영냥이 밤 표면, 그 밖은 지금의 네오 다크다.
// 색 값은 ./auth-space.css 가 갖는다. 화면은 data-auth-space 속성만 단다.
import { resolveAuthReturnPath } from "../../_lib/auth-return";

export type AuthSpace = "neo" | "yeongnyangi";

const YEONGNYANGI_PATH = /^\/yeongnyangi(?:[/?#]|$)/;

export function resolveAuthSpace(search: string): AuthSpace {
  return YEONGNYANGI_PATH.test(resolveAuthReturnPath(new URLSearchParams(search))) ? "yeongnyangi" : "neo";
}

// 로딩 스켈레톤(LoginRouteClient·SignupRouteClient)은 정적 HTML 이라 경로를 모른다. 그래서 첫 페인트 전에
// 이 스크립트가 같은 판정을 html[data-auth-space] 에 적고, 스켈레톤(data-auth-space="boot")이 그 값을 따른다.
// 없으면 영냥이에서 온 사람이 보라 스켈레톤을 본 뒤 밤 화면으로 바뀌는 깜빡임이 난다.
// 🔴 판정은 resolveAuthSpace(→ app/_lib/auth-return.js)와 같아야 한다 — __tests__/ui/auth-space.test.mjs 가 대조한다.
export const AUTH_SPACE_BOOT_SCRIPT = `(function(){try{var q=new URLSearchParams(location.search),k=["returnTo","next","redirect"],b="https://code-destiny.invalid",p="/";for(var i=0;i<k.length;i++){var r=String(q.get(k[i])||"").trim();if(!r||r.length>1200||r.charAt(0)!=="/"||r.charAt(1)==="/"||r.indexOf("\\\\")>=0||/[\\u0000-\\u001f\\u007f]/.test(r))continue;try{var u=new URL(r,b);if(u.origin!==b)continue;var n=u.pathname+u.search+u.hash;if(/^\\/(?:login|signup|auth\\/)/.test(n))continue;p=n;break}catch(e){}}if(/^\\/yeongnyangi(?:[/?#]|$)/.test(p))document.documentElement.setAttribute("data-auth-space","yeongnyangi");else document.documentElement.removeAttribute("data-auth-space")}catch(e){}})();`;
