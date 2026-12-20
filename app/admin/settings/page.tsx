"use client";

import {useAdminSession} from "../_components/AdminSession";
import {redirectToAdminLogin} from "../_lib/admin-api";
import {useAdminUiMode} from "../_hq/ui-mode";
import {adminButton} from "../_components/ui";

const grants = {
  "admin.access":"관리자 홈", "orders.read":"구매 내역 조회", "content.read":"콘텐츠 조회",
  "content.edit":"화면 편집", "content.publish":"콘텐츠 발행", "content.rollback":"이전 버전 복원",
  "results.read":"상담 결과 열람", "results.review":"검수 및 메모", "results.recover":"복구 및 고객 안내", "audit.read":"운영 활동 조회",
};

export default function SettingsPage() {
  const session = useAdminSession();
  const {serverDisabled,localClassic,setLocalClassic} = useAdminUiMode();
  return <main className="cd-review mx-auto max-w-3xl space-y-5 p-4 md:p-7">
    <h1 className="text-2xl font-semibold">관리자 설정</h1>
    <section className="cd-adm-card space-y-4 rounded-xl p-5">
      <h2 className="text-lg font-semibold">현재 로그인 권한</h2>
      <p className="text-sm">새 권한이 보이지 않으면 관리자 계정으로 다시 로그인해 주세요.</p>
      <dl className="divide-y divide-white/10">
        {Object.entries(grants).map(([key,label]) => <div key={key} className="flex justify-between gap-2 py-3">
          <dt>{label}</dt><dd>{session?.permissions.includes(key) ? "허용" : "권한 없음"}</dd>
        </div>)}
      </dl>
      <button onClick={redirectToAdminLogin} className={adminButton()}>다시 로그인</button>
    </section>
    <section className="cd-adm-card space-y-3 rounded-xl p-5">
      <h2 className="text-lg font-semibold">이 브라우저의 메뉴</h2>
      {serverDisabled ? <p>서버 설정에 따라 이전 메뉴를 사용합니다.</p> :
        <button className={adminButton()} onClick={()=>setLocalClassic(!localClassic)}>
          {localClassic ? "운영 대시보드 사용하기" : "이전 관리자 메뉴 사용하기"}
        </button>}
    </section>
  </main>;
}
