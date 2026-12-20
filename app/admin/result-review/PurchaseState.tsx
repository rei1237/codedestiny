import {AlertTriangle, CheckCircle2, Clock3, CircleHelp, CircleX} from "lucide-react";
import type {Purchase} from "./review-data";

function statusIcon(label:string) {
  if (/실패|불가|오류/.test(label)) return <CircleX className="text-[var(--cd-adm-err)]"/>;
  if (/누락|주의|지연|필요|일부|미저장/.test(label)) return <AlertTriangle className="text-[var(--cd-adm-warn-ink)]"/>;
  if (/대기|진행| 중|미검수/.test(label)) return <Clock3/>;
  if (/정상|가능|완료/.test(label)) return <CheckCircle2 className="text-[var(--cd-adm-ok)]"/>;
  return <CircleHelp/>;
}

export function PurchaseState({row}:{row:Purchase}) {
  return <dl className="grid min-w-0 grid-cols-2 gap-3 py-3 sm:grid-cols-3 xl:grid-cols-6">
    {Object.entries({"결제":row.payment,"상담 생성":row.generation,"저장":row.storage,"고객 열람 권한":row.access,
      "고객 열람 기록":row.viewed || "열람 여부 미확인","검수":row.review}).map(([label,value]) =>
      <div key={label}>
        <dt className="mb-1 text-xs text-[var(--cd-adm-ink-quiet)]">{label}</dt>
        <dd className="flex items-center gap-1.5 text-sm font-medium [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0">
          <span aria-hidden>{statusIcon(value)}</span>{value || "미확인"}
        </dd>
      </div>)}
  </dl>;
}
