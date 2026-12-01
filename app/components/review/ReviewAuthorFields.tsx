"use client";
import { useId } from "react";
import { REVIEW_AUTHOR_CONSENT_VERSION, reviewDayPillarLabel } from "@/js/review-public-contract.mjs";
export type ReviewAuthorPreview = { available: boolean; maskedEmail: string; profiles: { profileId: string; label: string; dayPillar: string }[] };
export const EMPTY_AUTHOR_PREVIEW: ReviewAuthorPreview = { available: false, maskedEmail: "", profiles: [] };
export function reviewAuthorPayload(consent: boolean, preview: ReviewAuthorPreview, profileId: string) {
  return consent && preview.available ? { authorConsentVersion: REVIEW_AUTHOR_CONSENT_VERSION, authorProfileId: profileId } : {};
}
export default function ReviewAuthorFields({ preview, profileId, onProfileChange, checked, onChange, disabled = false }: {
  preview: ReviewAuthorPreview; profileId: string; onProfileChange: (id: string) => void;
  checked: boolean; onChange: (value: boolean) => void; disabled?: boolean;
}) {
  const id = useId();
  const selected = preview.profiles.find((profile) => profile.profileId === profileId);
  const pillar = selected ? reviewDayPillarLabel(selected.dayPillar) : "";
  return <fieldset className="cd-review-author">
    <legend>후기 공개 설정</legend>
    {preview.available && preview.profiles.length > 0 && <label className="cd-review-author__profile" htmlFor={id}>함께 표시할 본인 일주 <span>(선택)</span>
      <select id={id} value={profileId} onChange={(event) => onProfileChange(event.target.value)} disabled={disabled}>
        <option value="">일주 표시 안 함</option>
        {preview.profiles.map((profile) => <option key={profile.profileId} value={profile.profileId} disabled={!profile.dayPillar}>{profile.label} · {reviewDayPillarLabel(profile.dayPillar) || "일주 확인 불가"}</option>)}
      </select><small>가족·지인의 프로필이 아닌, 본인의 프로필을 선택해 주세요.</small>
    </label>}
    <div className="cd-review-author__preview" aria-live="polite"><span>공개될 작성자</span><strong>{preview.maskedEmail || "익명의 운세손님"}</strong>{pillar && <span className="cd-review-pillar">{pillar}</span>}</div>
    <label className="cd-review-consent"><input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} /><span>위 작성자 정보와 후기를 공개하는 데 동의해요 <small>(선택)</small></span></label>
    <p className="cd-review-preview">이메일 아이디 앞부분 최대 두 글자와 @ 뒤 도메인이 표시돼요. 선택한 일주와 별점·태그·글이 관리자 승인 후 공개돼요. 이름·연락처·생년월일은 글에 쓰지 마세요.</p>
    {!preview.available && <p className="cd-review-preview">작성자 정보를 확인하지 못했어요. 공개에 동의하면 익명으로 표시돼요.</p>}
  </fieldset>;
}
