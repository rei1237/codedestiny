"use client";

import { useEffect, useRef } from "react";
import { paymentFailureStageCopy } from "../../_lib/payment-failure-stage";
import "../../../styles/payment-host.css";

type Props = {
  locale: string;
  yeongnyangi: boolean;
  onClose: () => void;
  closeLabel: string;
  titleId?: string;
};

const voice = {
  opening: ["손님께 맞는 방법을 살펴볼게요.", "내가 먼저 꼼꼼히 살펴볼게."],
  choice: ["어떤 방법이 편하세요? 금액을 함께 살펴봐요.", "어떻게 할까? 마지막 금액까지 같이 보자."],
  preparing: ["창이 열리면 결제 금액을 한 번 더 살펴주세요.", "창이 열리면 금액부터 한번 더 보자."],
  checking: ["확인이 끝날 때까지 곁에 있을게요.", "내가 확인할게. 잠시만 기다려 줘."],
  complete: ["이제 손님의 이야기에 귀 기울일게요.", "좋아, 이제 네 이야기를 펼쳐 볼게."],
  saving: ["잠시 숨을 고르며 기다려 주세요.", "조금만 기다려. 마저 정리하고 있어."],
  declined: ["천천히 다시 골라도 괜찮아요.", "괜찮아. 다른 방법을 살펴보자."],
  attention: ["여기서 잠시 멈추고 함께 확인해요.", "잠깐, 먼저 확인할 게 있어."],
} as const;
export type HostStep = keyof typeof voice | "cancelled";

export function paymentHostStep(status: string, stage?: string | null): HostStep {
  if (status === "cancelled" || stage === "cancelled") return "cancelled";
  if (stage === "declined") return "declined";
  if (stage || status === "error" || status === "paymentFailed") return "attention";
  switch (status) {
    case "noEntitlement": case "readyToPay": return "choice";
    case "paymentPreparing": case "paymentWindowOpen": return "preparing";
    case "paymentProcessing": return "checking";
    case "paymentSuccess": return "complete";
    case "hasEntitlement": case "savingUnlock": case "unlockSaving": return "saving";
    default: return "opening";
  }
}

export function PaymentHost({ yeongnyangi, locale, step, compact = false }: Pick<Props, "yeongnyangi" | "locale"> & {
  step: HostStep; compact?: boolean;
}) {
  const ko = locale.startsWith("ko");
  const host = yeongnyangi ? "yeongnyangi" : "yeoni";
  return (
    <div className="cd-pay-host" data-host={host} data-step={step} data-compact={compact || undefined}>
      <div className="cd-pay-art" aria-hidden="true"><span /></div>
      {ko && <div className="cd-pay-voice">
        <span className="cd-pay-name">{yeongnyangi ? "영냥이" : "꽃정원 연이"}</span>
        {step !== "cancelled" && <p>{voice[step][yeongnyangi ? 1 : 0]}</p>}
      </div>}
    </div>
  );
}

export function PaymentCancelledNotice({ locale, yeongnyangi, onClose, closeLabel, titleId }: Props) {
  const action = useRef<HTMLButtonElement>(null);
  const copy = paymentFailureStageCopy("cancelled", locale);
  const korean = locale.startsWith("ko");
  useEffect(() => { action.current?.focus({ preventScroll: true }); }, []);

  return (
    <div className="cd-pay-farewell" data-payment-stage="cancelled" data-host={yeongnyangi ? "yeongnyangi" : "yeoni"}>
      <PaymentHost yeongnyangi={yeongnyangi} locale={locale} step="cancelled" />
      <div role="status">
        <h2 id={titleId}>{copy.title}</h2>
        <p>{korean && yeongnyangi ? "영냥이는 여기서 기다릴게요.\n편할 때 다시 와요." : copy.message}</p>
      </div>
      <button ref={action} type="button" onClick={onClose}>{korean ? copy.action : closeLabel}</button>
    </div>
  );
}
