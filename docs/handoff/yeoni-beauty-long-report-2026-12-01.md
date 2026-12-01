---
status: in-progress
updated: 2026-12-01
next: "천연 화장품 모의 결과 검수 후 최신 main과 통합하고 공식 전달 상태를 기록한다."
---

# 연이 뷰티 장문 결과와 가격 조정

## 첫 행동

작업 디렉터리는 `D:/Development/code-destiny/.tmp/worktrees/yeoni-beauty-report-20261201-125307`다. 저장소 지침과 이 문서를 먼저 읽고, `git -c core.fsmonitor=false status --short -b` 및 `git log -2 --oneline`으로 현재 지점을 확인한다. 기존에 승인된 화면 정본은 `D:/Development/code-destiny/.tmp/yeoni-beauty-result-preview-2026-12-01.html`이며 모바일 캡처는 같은 폴더의 `yeoni-beauty-result-mobile-2026-12-01.png`다.

## 지금 상태

- 공유 main 체크아웃은 사용자 소유의 미커밋 변경이 다수 있는 과거 상태다. 격리한 작업트리 `wt/yeoni-beauty-report-20261201-125307`는 원격 main `5eab39d62221b3a61a805e09ad11547aef5cc7fd`에서 시작했다. 이 기준의 [main CI](https://github.com/rei1237/codedestiny/actions/runs/46564875081)는 성공했다.
- 직전 배포에서는 인간형 연이 대표 상담과 서비스 내부 꽃돼지 이미지까지 공개했다. 신규 판매, 생산용 Gemini, 상품 정책의 게시 플래그는 비활성이다. 이전에 승인된 실호출 1회는 이미 소비됐다.
- 결과 생성 정본은 `worker/yeoni-beauty/generation.js`, 주문 후 결과 UI는 `app/dev/yeoni-beauty/BeautyResultPreview.tsx`, 보관함 진입은 `app/records/view/StoredReading.tsx`와 `worker/lib/record-library.js`다.
- 가격 원본은 `lib/lifestyle/yeoni-beauty-contract.mjs`의 `priceKRW`이며 공용 레지스트리가 파생한다. `__tests__/worker/yeoni-beauty-*` 및 `__tests__/ui/yeoni-beauty-flow.test.mjs`가 결제부터 보관함까지 모의 경로를 갖고 있다.

## 승인 상태

- 2026-12-01 사용자 지시. 승인된 표지·결과 디자인과 8개 챕터를 실제 결과에 적용하고, 반복 없이 공백 포함 최소 2만 자, 사주 퍼스널 컬러 및 운을 준비하는 스타일 제안, 피부 느낌별 관리, 이미지가 있는 ‘오늘 거울 앞에서 느낀 것’, 상담사처럼 읽히는 구체적인 문체를 구현한다.
- 추가 사용자 지시. “고급모델에게 시키는게 더 나을 것 같으니까 인수인계해서 진행되도록해주고 모든 변경사항들 운영에 반영되도록해줘” 및 “가격은 그냥 만원으로 내리는게 낫겠고 퍼스널 컬러까지도 추천해주도록 로직을 업데이트해줘”.
- 같은 날 사용자 정정. “이 서비스는 제품 판매가 아니라 천연 레시피를 제공해주는건데 완전 다르게 나오고 있어”. “여러가지 천연 레시피를 설명할 수 있는 이미지도 적절하게 그려줘”. 후속 정정 “레시피는 요리 레시피가 아니라 천연 화장품 만들기 레시피를 제공해줘야지”에 따라 새 결과를 천연 화장품 제조 과정으로 교체했다.
- 이 상품의 신규 단건 가격 10,000원과 코드 운영 승격 1회가 승인됐다. 결제·생성·보관함 검증은 mock이다. 이전 주문 가격과 정책은 거래 증빙을 사용한다. 실결제, 운영 DB 변경, 추가 Gemini 실호출, 미확정 판매 조건·외부 처리·나이 제한의 변경은 범위 밖이다.

## 작업 규칙과 함정

- 전통 사주 테마는 색·분위기·스타일에 사용한다. ‘타고난 피부 타입’은 왜 실제 피부 상태를 사주에서 판정하지 않는지 설명하고, 독자가 직접 선택한 일시적인 당김·번들거림에 따라 안내한다. 피부 느낌은 화면에서만 선택하고 공유·전송·저장하지 않는다.
- 퍼스널 컬러는 톤 확정이나 운 개선 보증 없이 오행에 근거한 스타일 후보와 자연광 비교, 목적별 사용할 색·표현으로 제시한다. 전문가 자격을 암시하지 않고 AI 표시를 유지한다.
- 푸시 전에 `check:pre-push`가 요구하는 생성 미러·사이트맵을 재생성하고, 범위 밖 파일은 포함하지 않는다. 공유 main의 미커밋 작업 때문에 로컬 병합은 금지이며 원격 main으로의 fast-forward가 기존 전달 방식이다.
- 설계 정본과 모의 화면 검증에는 impeccable과 ego-browser 지침을 사용한다. 빌드·배포는 저장소 지침을 따른다.

## 설계

검수한 한국어 장문 본문을 기존 LLM의 검증된 선택 계획과 서버에서 조립한다. 임의 LLM 의료 문구나 생성 토큰에 분량을 의존하지 않는다. 새 결과를 별도 버전으로 저장하고, 원 결제 증빙과 저장본 검증으로 같은 본문을 제공한다. 이전 버전의 읽기와 사주 입력 계약을 보존한다. 기존 식용 추천은 v2 저장본에서만 읽는다. 새 금액은 상품 정본에서만 바꾸고 기존 20,000원 PG 검수 실측은 과거 기록으로 남긴다.

## 단계

- [x] 신규 단건 정본 10,000원, 과거 20,000원 주문 증빙, v1·v2 읽기 호환 확인.
- [x] 모의 결과에서 밀랍 립밤·고형 바디 바에 원문 분량, 도구, 용기, 공정별 삽화와 제한 사항 연결. 고객 공개 전 처방과 보관 기준의 전문가 검수가 남아 있다.
- [x] 실제 오행 산출 5종 × 선호 조합 5종에서 생성·저장·재열람 확인. 8장, 고유 문단 115~117개, 본문 22,381~22,595자. 타 계정 요청 25건 모두 404.
- [x] 무과금 구매·생성·보관함 50개 및 격리 PG 검사 4개 통과. 새 주문·외부 AI·정책 게시 비활성 유지.
- [x] 실제 모의 주문을 360·390·430·1280px에서 검수했다. 보관함 UI는 동일한 모의 저장본으로 목록·상세 응답을 대체해 확인했다. 서버 접근 제어는 별도의 통합 검사에서 확인했다.
- [ ] 커밋·최신 main 통합·공식 운영 전달. 운영 기준 cbce860981과 최신 main 사이에는 별도 검수함 기능이 있어 동반 배포 범위를 확인한다.
## 재개 명령

```powershell
Set-Location -LiteralPath 'D:/Development/code-destiny/.tmp/worktrees/yeoni-beauty-report-20261201-125307'
Get-Content -LiteralPath 'D:/Development/code-destiny/.tmp/worktrees/yeoni-beauty-report-20261201-125307/docs/handoff/yeoni-beauty-long-report-2026-12-01.md'
git -c core.fsmonitor=false log -2 --oneline
git -c core.fsmonitor=false status --short -b
# 시작 기준 5eab39d62221b3a61a805e09ad11547aef5cc7fd에서 분기된 이 작업트리의 변경부터 확인한 뒤 next를 실행한다.
```
