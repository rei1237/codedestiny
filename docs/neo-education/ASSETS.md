# 별빛 도서관 이미지

제작일: 2026-11-29. 내장 imagegen 사용. 새 외부 유료 API·별도 유료 이미지 서비스 호출 없음. 승인 원본 `D:\CodeDestiny-Build\네오 인간 프로필1.png`를 직접 열어 확인한 뒤 인물 이미지 4개 모두 identity reference로 전달했다. 은백색 머리, 푸른 회색 눈, 귀걸이·목걸이, 검정 하이넥/하네스, 은빛 장식의 아이보리 외투를 유지한다. 실제 아동 사진 사용 없음.

| 용도 | 서비스 에셋 (`public/images/neo-education/`) | 원 생성물 | 최적화 |
|---|---|---|---|
| 상세 히어로 16:9 | hero-640/1280/1672.webp | exec-56843990-e3bb-42a8-bf98-9a7987013f06.png | 51/154/219KB |
| 카드 4:5 / 모바일 히어로 | card-320/640.webp | exec-1066acde-bc9b-4bcd-aedc-7515a1c442f0.png | 34/115KB |
| 생성 화면 4:5 | generating-480/800.webp | exec-d39ed9b1-8dc9-4db9-9261-cbb632ad49a9.png | 51/115KB |
| 전자책 표지 4:5 | cover-480/800.webp | exec-0ac4e263-4ff1-4967-9dca-016303e9842f.png | 50/118KB |
| 책·나침반·별자리 장식 | ornament-320/640.webp | exec-f1ba1b65-014e-4b94-bb66-b27afc6c87e6.png | 32/91KB, alpha 보존 |

원 생성 파일은 `C:\Users\user\.codex\generated_images\01a2272e-58bc-7c41-b8ce-c3a4d318854e\`에 남겨 두고, 서비스가 참조하는 최종 WebP는 저장소 안에 저장했다. Sharp quality82/effort5로 크기 조정과 인코딩만 수행했다. 원본 정체성 편집이나 합성은 하지 않았다. 제목은 이미지에 생성하지 않고 HTML로 표시한다. 카드·히어로·생성·표지는 서로 다른 구도로 생성했다.

## 재현 프롬프트

공통: “Use the approved original human-form Neo profile as STRICT identity reference. Preserve exact facial identity, tousled silver-white hair, blue-gray eyes, silver earrings and necklace pendants, black high-neck buckled clothing and harness, ornate ivory-silver coat. Premium Korean fantasy romance manhwa, elegant midnight celestial library, antique bookshelves, brass celestial globe, arched moonlit windows. Navy #111A35 / #263456, lavender #B29BCC, champagne gold #E3C58A, ivory #F4EFE5. Refined linework, detailed fabric, calm intelligent trustworthy expression, restrained branching starlight symbolizing many possible futures. No child, no additional character, no text, no watermark, no fake credentials, no distorted anatomy or extra fingers, no excessive particles.”

- 히어로: landscape16:9. Neo on the right opening a luminous antique book. Large quiet negative space on the left for responsive HTML typography. Safe margins around head/hands/book.
- 카드: portrait4:5. Neo seated at an antique desk looking toward the viewer, gently opening the book. Face and book occupy the upper three quarters, calm dark lower area. Full head and hands inside safe margins.
- 생성: portrait4:5. Wider waist-up composition, Neo thoughtfully writing a branching star map beside an open book. Patient intellectual work. Top quarter dark negative space for status. Not a profile sheet.
- 표지: portrait4:5, flat front-facing antique navy cover with thin gold embossed corners/orbit lines. Lower half oval vignette of Neo holding an open book. Upper40% clean navy for HTML title. No perspective product mockup or text.
- 장식: transparent background, single isolated open ivory book/navy binding, champagne gold compass and subtle branching constellation paths. Horizontal3:2 generous transparent margins. No character/text/numerals/logo. Matching manhwa linework; muted lavender highlights.

## 구현 및 검수

상세 히어로만 eager/high priority. 나머지는 lazy/async, width·height와 반응형 srcset으로 공간을 예약한다. 모바일은 전용 세로 이미지로 전환한다. 오디오/영상/자동 재생 없음. reduced-motion 규칙 유지. 신규 색상은 상품 CSS 모듈 내부에만 적용한다. 공통 카드에는 해당 상품의 4:5 이미지 규칙만 한정한다. 직접 확인한 화면 범위는 `QA_VISUAL.md` 참조. CDN 배포 캐시 상태는 로컬에서 검증하지 않았다.
