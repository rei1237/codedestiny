---
status: done
updated: 2026-12-21
next: 완료. 회귀가 의심될 때 배포 검증 문서의 11종 12건 비교표를 기준으로 확인한다.
---

# 타로·자미두수 중심 검수 가림 개선

## 첫 행동

- 실제 작업 디렉터리 `C:/Users/user/.codex/worktrees/admin-cms-release-1220/code-destiny`에서 계속한다. D:/Development/code-destiny 루트는 다른 세션 변경 보호. 기존 격리 checkout은 detached HEAD, git -c core.fsmonitor=false 사용. AGENTS.md, CLAUDE.md와 docs/context/delivery-and-ci.md 확인. git branch --show-current, git status -sb, git fetch origin 후 기준 대조. 이 문서 커밋의 main CI도 확인한다.
- 긴 대화 재독 없이 [직전 실측표](../admin-cms/deployment-verification.md) 첫 절과 [검수 규칙](../admin-cms/result-review-system.md) 참조. 마지막 운영과 문서 기준을 혼동하지 말 것.

## 지금 상태

- 2026-12-21 20시 31분 한국 시간 Pages와 Worker `9f3685cf0231fc9eed19dad0a00ada44e1555e0c` 일치, 자산 273개 확인. [CI](https://github.com/rei1237/codedestiny/actions/runs/50785544324), [공식 배포](https://github.com/rei1237/codedestiny/actions/runs/50785584634) 통과. 운영 읽기 전용 12건 재검사 수치 모두 일치. 재로그인 후 실제 화면에서도 11종 12건 72개 항목이 모두 일치했다. 감사 이력에서 저장 10건과 구매 2건이 동일 표본임을 확인했다. 홈·가격 표기와 행사 조정은 별도 배포했다.
- 변경 전 원격 main 문서 기준 cd04cfcf07af5125f25b75c17869a53178d84791, Pages와 Worker 5b232f4a00ac2835ab51e36a233d6e2c06dfa406 확인. 직전 [공식 배포](https://github.com/rei1237/codedestiny/actions/runs/50762256573) Pages 54ace62d-aa2d-4bfa-b67b-ecbf25e9ed13, Worker c811caf3-d09a-4b57-ab20-ae0c7df4f89f. 이 버전은 마스킹 배포 직전의 기록이다. 후속 배포 시에는 직전 버전을 새로 확인한다.
- 직전 운영 11종 12건 5992구간, 완전 가림 983, 부분 1579, 숨긴 제목 22, 본문 남은 장 170. 타로 61.9% (175구간 중 완전 48, 부분 22), 자미두수 66.4% (394 중 완전 90, 부분 120). 추가 수정의 동일 표본 계산 결과는 5,992구간 중 완전 916, 부분 1,646, 숨긴 제목 22, 본문 남은 장 170. 타로 73.8%, 자미두수 68.5%. 기존 개선은 관계어·질문 중복·호칭 공백·출생 차트. 표본 전체를 전수로 표현하지 말 것.
- 실제 표본 대조 기준은 2026-12-21 UTC 09:11:10~09:12:54 adminauditlogs의 granted, 운영자 있는 result-review + meta.maskReview=partial 10건, result-review/mask-partial 4건 중 휴먼디자인 2건이다. 다른 2건은 사주·신년운세 구매 경로 교차 확인이다. 집계 내부에서만 meta.id 대조. Chrome 로그인 재확인, 만료 시 사용자에게 로그인만 요청. https://code-destiny.com/admin/result-review/?view=saved 최초 검수 시각 이전의 상품별 첫 건 10종, 구매 목록에서 휴먼디자인 열람 가능 2건. 문장별로 다시 검토하기 → 이전 표시와 비교. 자동 번역된 상품명 주의. 화면에서 비율과 건수만 수집. 대상이 바뀌면 동일 표본으로 보고하지 말 것.

## 승인 상태

2026-12-21 사용자 원문

> 아직도 너무 많이 가려지는데? 특히 타로랑 자미두수는 일반 상담 내용까지 가려지는 원인을 더 조사해서 실제 개인정보만 가리고 본문은 최대한 그대로 읽을 수 있게 개선해줘. 11개 서비스 모두 다시 비교하고 운영 배포와 검증까지 마무리해줘.
>
> 토큰 아끼기 위해 새 채팅창에서 진행하도록 인수인계 후 확실하게 개인정보 뺀 나머지 부분은 다 나오도록해줘

기존 사용자 정책 “별도 2차 자동 검토로 의심 문장까지 가리고 안전 판정된 본문만 제공, 불확실한 건은 사람 검토”. 본 작업의 수정·푸시·공식 운영 배포·검증 요청 있음. 이미 배포한 웹툰 등은 재승인 불필요. 추가로 들어온 타 세션 변경은 저장소 다중 세션 배포 규칙대로 검토한다.

## 작업 규칙과 함정

운영 데이터 읽기 전용, 관리자 인증·소유권·감사·보류 유지. 고객 원문·질문·식별자·인증정보를 채팅, 출력, 파일, 캡처에 남기지 않는다. 관리자 검수 UI 이용 시 출력 억제 후 숫자만 추출. 기존 로컬 설정으로 승인된 표본만 메모리에서 검사하고 집계만 출력. 고객 데이터 변경, 수동 승인, 생성, 결제, 발송 금지. 명확한 개인정보는 해당 범위만 가리고 불명확한 사연은 보류. 표시율만으로 안전을 판정하지 않는다.

## 설계

worker/lib/review-reading.js → worker/lib/review-preserve-prose.js의 proseFilter와 재검사를 따라간다. 조기 null 사유와 부분 가림을 분리해 분기별 건수·가린 글자 수를 메모리에서 계측한다. 인용, 일반 조언 속 관계어, 의학·직업 등 주제어, 질문 겹침, 이름 추정, 단문, 한자·외국어 카드명 및 별 이름은 확인할 가설이다. 일반 해설과 실제 개인 진술을 짝지은 합성 실패 테스트를 __tests__/ui/review-reading-ratios.test.mjs에 추가한다. 식별 범위 경계를 확정할 수 있으면 그 부분만 가린 후 남은 절을 독립 재검사하고 원문과 문장부호를 보존한다. 무조건 허용 또는 전체 검사 해제 금지.

## 단계

- [x] 5b232 기준 확인 및 인수인계
- [x] 원인별 통계, 재현, 보호 사례 테스트와 구현, 11종 동일 표본 전후 회귀 검증
- [x] check:fast -- --plan 및 check:fast, 관련 node --test와 브라우저, ESLint, typecheck, test:worker:auth-payments, check:pre-push, 커밋과 일반 푸시 및 main CI
- [x] 공식 Actions 배포, verify:deployed-sha, verify:deployed-assets, 비로그인 차단 및 11종 12건 운영 표본 재검사
- [x] 관리자 재로그인 후 검수함에서 12건 표시 수치 확인
- [x] 최초·직전·수정 수치와 가림 사유를 배포 검증 문서에 기록하고 검수 완료 처리
