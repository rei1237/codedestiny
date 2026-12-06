// 생년월일 텍스트 입력의 공통 props. 화면마다 className·style·라벨이 제각각이라
// 공용 컴포넌트가 아니라 props 헬퍼로 둔다 — 호출부 JSX 구조를 건드리지 않는다.
//
// 🔴 onBlur 정규화가 이 헬퍼의 핵심이다.
//    예전 type="date" 는 미완성 입력을 브라우저가 항상 "" 으로 줬고, 각 화면의 제출 검사는
//    `if (!birthDate)` 하나로 그걸 믿고 있었다. 텍스트로 바꾸면 "1991-0" 같은 값이 그 검사를
//    통과해 유료 AI 호출까지 나간다. 필드를 떠날 때 정규화해 못 읽는 값은 "" 으로 되돌려
//    그 계약을 그대로 유지한다.
import type { ChangeEvent, FocusEvent } from "react";
import { maskBirthDateInput, normalizeBirthDateInput } from "./birthDateInput";

// 못 읽는 날짜를 떠날 때의 안내(단계형 입력 GuidedBirthSteps 의 birth.dateInvalid 와 같은 뜻).
const INVALID_BIRTH_DATE = {
  ko: "날짜를 다시 확인해 주세요. 예: 1990-05-15",
  en: "Check the date again. e.g. 1990-05-15",
  ja: "日付をご確認ください。例：1990-05-15",
  zh: "请再次确认日期。例：1990-05-15",
} as const;

function invalidBirthDateMessage(node: HTMLElement) {
  const lang = (node.closest("[lang]")?.getAttribute("lang") || document.documentElement.lang || "ko").split("-")[0];
  return INVALID_BIRTH_DATE[(lang in INVALID_BIRTH_DATE ? lang : "en") as keyof typeof INVALID_BIRTH_DATE];
}

/**
 * onInvalidChange(선택): 못 읽는 값을 떠나 칸이 비워졌을 때 true, 다시 입력하면 false.
 * 호출부가 칸 아래 안내를 그릴 때 쓴다. 주지 않아도 칸 자체가 aria-invalid 와 제출 시 안내를 가진다.
 */
export function birthDateTextInputProps(value: string, onValue: (next: string) => void, onInvalidChange?: (invalid: boolean) => void) {
  return {
    type: "text" as const,
    inputMode: "numeric" as const,
    maxLength: 10,
    placeholder: "YYYY-MM-DD",
    // 달력 피커를 쓰지 않는 생년월일 입력의 표식. CSS 선택자와 전수 가드가 이걸 본다.
    "data-cd-birth-date": "",
    value: maskBirthDateInput(value),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      if (event.currentTarget.getAttribute("aria-invalid") === "true") {
        event.currentTarget.removeAttribute("aria-invalid");
        event.currentTarget.setCustomValidity("");
        onInvalidChange?.(false);
      }
      onValue(maskBirthDateInput(event.target.value));
    },
    onBlur: (event: FocusEvent<HTMLInputElement>) => {
      const raw = event.target.value;
      const normalized = normalizeBirthDateInput(raw);
      // 못 읽는 값은 지금처럼 "" 으로 비우되(제출 검사 계약), 비운 이유를 칸에 남긴다 — 조용히 사라지지 않게.
      const invalid = Boolean(raw.trim()) && !normalized;
      if (invalid) {
        event.currentTarget.setAttribute("aria-invalid", "true");
        event.currentTarget.setCustomValidity(invalidBirthDateMessage(event.currentTarget));
        onInvalidChange?.(true);
      }
      onValue(normalized);
    },
  };
}
