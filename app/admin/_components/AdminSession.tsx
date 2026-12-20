"use client";

import { createContext, useContext, useState } from "react";
import { AdminApiError, adminFetchResponse, clearAdminToken, redirectToAdminLogin } from "../_lib/admin-api";
import { adminButton } from "./ui";

export type Session = { ok: true; userId: string | null; permissions: string[] };
export const AdminSessionContext = createContext<Session | null>(null);
export const useAdminSession = () => useContext(AdminSessionContext);

// Keep 401, 403 and infrastructure failures distinct. Never retry an operator action automatically.
export async function operatorRequest<T>(path: string, signal?: AbortSignal, body?: unknown): Promise<T> {
  const response = await adminFetchResponse(path, {
    method: body === undefined ? "GET" : "POST", body, signal, retry: false,
  });
  if (!response.ok) throw new AdminApiError("관리자 요청 실패", response.status);
  try {
    return await response.json() as T;
  } catch {
    throw new AdminApiError("응답 형식 오류", 502);
  }
}

export function statusOf(error: unknown) {
  return error instanceof AdminApiError ? error.status : 0;
}

export function AdminRequestError({ status, retry, review = false, mutation = false }: {
  status: number; retry: () => void; review?: boolean; mutation?: boolean;
}) {
  const [copy, setCopy] = useState("");
  const messages: Record<number, string> = {
    0: "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    400: "입력한 내용을 다시 확인해 주세요.",
    401: "로그인 시간이 만료되었습니다. 다시 로그인해 주세요.",
    403: review && !mutation ? "현재 계정에는 상담 결과를 열람할 권한이 없습니다." : "현재 계정에는 이 작업을 할 권한이 없습니다.",
    404: review ? "요청한 상담 결과를 찾을 수 없습니다." : "요청한 화면을 찾을 수 없습니다.",
    409: "처리 상태가 변경되었습니다. 최신 상태를 확인해 주세요.",
    429: "요청이 많습니다. 잠시 후 다시 시도해 주세요.",
  };
  function signIn() {
    if (!review) return redirectToAdminLogin();
    // Never forward an order, result identifier or search term in the login URL.
    clearAdminToken();
    const page = "/admin/result-review/";
    const next = location.pathname.replace(/\/$/,"") === page+"recovery"
      ? page+"recovery/" : page+(new URLSearchParams(location.search).get("view")==="saved" ? "?view=saved" : "");
    location.assign("/admin/login/?next="+encodeURIComponent(next));
  }
  async function copyInfo() {
    try {
      await navigator.clipboard.writeText(JSON.stringify({
        screen: review ? "result-review" : "admin", status, time: new Date().toISOString(),
      }));
      setCopy("오류 정보를 복사했습니다.");
    } catch { setCopy("복사할 수 없습니다. 오류 번호를 확인해 주세요."); }
  }
  return <section role="alert" className="cd-adm-card space-y-3 rounded-xl p-5">
    <p className="font-semibold">{messages[status] || (mutation ? "처리 결과를 확인하지 못했습니다." : "결과를 불러오는 중 문제가 발생했습니다.")}</p>
    {status === 403 && <p>이전 로그인 정보가 남아 있다면 관리자 계정으로 다시 로그인해 주세요.</p>}
    {mutation && <p>중복 처리를 막으려면 먼저 처리 이력을 확인해 주세요.</p>}
    <div className="flex flex-wrap gap-2">
      {[401,403].includes(status) && <button className={adminButton("primary")} onClick={signIn}>다시 로그인</button>}
      <button className={adminButton()} onClick={retry}>{mutation ? "상태 다시 확인" : "다시 시도"}</button>
      <button className={adminButton()} onClick={()=>location.assign("/admin/")}>관리자 홈으로 이동</button>
      <button className={adminButton()} onClick={copyInfo}>오류 정보 복사</button>
    </div>
    <p role="status" className="text-sm">{status ? "오류 번호 " + status : "연결 오류"} {copy}</p>
  </section>;
}
