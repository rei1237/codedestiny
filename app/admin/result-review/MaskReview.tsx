import {adminButton} from "../_components/ui";

export type MaskState = {
  maskReview?:"available"|"partial"|"approved"|"held";
  hiddenSentences?:number;
  maskStats?:{
    bodyVisiblePercent:number;
    bodySentences:number;
    hiddenSentences:number;
    maskedSentences:number;
    hiddenTitles:number;
    previousVisiblePercent?:number;
    previousHiddenSentences?:number;
    previousHiddenTitles?:number;
  };
};

const isCount = (value?:number):value is number => typeof value==="number" && Number.isSafeInteger(value) && value>=0;
const isPercent = (value?:number):value is number => typeof value==="number" && Number.isFinite(value) && value>=0 && value<=100;

function PartialSummary({record}:{record:MaskState}) {
  const stats=record.maskStats;
  // Older responses combine withheld title fragments and full sentences.
  // Never infer character percentages from the number of placeholders.
  if (!stats || !isPercent(stats.bodyVisiblePercent) || !isCount(stats.bodySentences) || !stats.bodySentences ||
      !isCount(stats.hiddenSentences) || !isCount(stats.maskedSentences) || !isCount(stats.hiddenTitles) ||
      stats.hiddenSentences+stats.maskedSentences>stats.bodySentences) {
    return isCount(record.hiddenSentences) ? <p>가린 문장 {record.hiddenSentences}개 (제목 포함)</p> : null;
  }
  const current=stats.bodyVisiblePercent.toFixed(1)+"%";
  return <>
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <strong className="text-lg tabular-nums">본문 표시 {current}</strong>
      <span>전체 본문 {stats.bodySentences}문장</span>
    </div>
    <p className="text-[var(--cd-adm-ink-quiet)]">제목을 뺀 본문 글자 수를 기준으로 계산합니다.</p>
    <ul className="grid gap-1 sm:grid-cols-3">
      <li>완전히 가린 문장 <strong>{stats.hiddenSentences}개</strong></li>
      <li>일부만 가린 문장 <strong>{stats.maskedSentences}개</strong></li>
      <li>숨긴 제목 <strong>{stats.hiddenTitles}개</strong></li>
    </ul>
    {isPercent(stats.previousVisiblePercent) && <details className="border-y border-current/15">
      <summary className="min-h-11 cursor-pointer py-3 font-medium">이전 표시와 비교</summary>
      <div className="space-y-1 pb-3 tabular-nums">
        <p>이전 표시 {stats.previousVisiblePercent.toFixed(1)}% · 현재 표시 {current}</p>
        {isCount(stats.previousHiddenSentences) && isCount(stats.previousHiddenTitles) &&
          <p>이전 가림 본문 {stats.previousHiddenSentences}개 · 제목 {stats.previousHiddenTitles}개</p>}
        <p className="text-[var(--cd-adm-ink-quiet)]">같은 원문에 이전과 현재의 가림 기준을 각각 적용했습니다.</p>
      </div>
    </details>}
  </>;
}

export default function MaskReview({record,inspect}:{record:MaskState;inspect:()=>void}) {
  if (!record.maskReview) return null;
  return <aside aria-label="개인정보 보호" className="break-keep space-y-2 rounded-xl border border-current/15 p-4 text-sm leading-relaxed">
    {record.maskReview==="available" ? <>
      <strong>개인정보 보호를 위해 본문을 가렸습니다.</strong>
      <p>한 번 더 검사하면 식별 위험이 남은 문장은 통째로 가리고, 확인된 부분만 보여 드립니다. 고객의 원본은 그대로 유지됩니다.</p>
      <button type="button" className={adminButton("primary")+" min-h-11"} onClick={inspect}>문장별로 다시 검토하기</button>
    </> : record.maskReview==="partial" ? <>
      <p role="status"><strong className="block">2차 자동 검토 완료</strong>본문이 일부 가려져 있어 검수 완료로 처리할 수 없습니다.</p>
      <PartialSummary record={record}/>
    </> : <p role="status">{record.maskReview==="approved" ? "별도 검토에서 승인한 범위만 표시합니다."
        : "개인정보 담당자의 별도 검토가 필요합니다. 상담을 다시 생성하거나 결제를 요청하지 마세요."}</p>}
  </aside>;
}
