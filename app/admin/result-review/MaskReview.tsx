import {adminButton} from "../_components/ui";

export type MaskState = {
  maskReview?:"available"|"partial"|"approved"|"held";
  hiddenSentences?:number;
};

export default function MaskReview({record,inspect}:{record:MaskState;inspect:()=>void}) {
  if (!record.maskReview) return null;
  return <aside aria-label="개인정보 보호" className="space-y-2 rounded-xl border border-current/15 p-4 text-sm leading-relaxed">
    {record.maskReview==="available" ? <>
      <strong>개인정보 보호를 위해 본문을 가렸습니다.</strong>
      <p>한 번 더 검사하면 식별 위험이 남은 문장은 통째로 가리고, 확인된 부분만 보여 드립니다. 고객의 원본은 그대로 유지됩니다.</p>
      <button type="button" className={adminButton("primary")+" min-h-11"} onClick={inspect}>문장별로 다시 검토하기</button>
    </> : <p role="status">{record.maskReview==="partial"
      ? "문장별 검토 완료 · 가린 문장 "+record.hiddenSentences+"개. 일부만 보이는 상태에서는 검수 완료로 처리할 수 없습니다."
      : record.maskReview==="approved" ? "별도 검토에서 승인한 범위만 표시합니다."
        : "개인정보 담당자의 별도 검토가 필요합니다. 상담을 다시 생성하거나 결제를 요청하지 마세요."}</p>}
  </aside>;
}
