# 신규 판매 준비 상태 — 2026-11-30

**신규 판매는 비활성이다.** 가격은 사용자 지정 30,000원이다. 기술 구현과 실제 계약·운영 확인은 구분한다. 사용자는 본인/법정대리 확인 수단과 AI 처리 계약 자료가 없다고 답했다(2026-11-30, “없어”). 이를 일반 가입 동의·체크박스·환경변수 존재로 대체하지 않는다.

## 이번에 마무리한 코드

| 범위 | 구현 파일 | 확인 방법 |
|---|---|---|
| 판매 준비 점검 | `lib/neo-education/launch.mjs`, `product.mjs` | 정책·운영 근거별 미충족 ID, 기존 구매 접근과 신규 판매 분리 |
| 시행일·증빙 검증 | `lib/neo-education/policy.mjs` | 미래/잘못된 시행일, 미래 검토일, 과거 정책 증빙, 빈 근거는 차단 |
| 관리자 조회 | `worker/neo-education/operations.js` | 기존 인증된 `/api/admin/neo-education/operations`에 `saleReadiness` 추가. 개인정보·증빙 문서 본문 미노출 |
| 오프라인 점검 | `scripts/neo-education-readiness.mjs` | `node scripts/neo-education-readiness.mjs`; env/DB/PG/LLM/배포 API를 호출하지 않음 |
| 완료 입력 최소화 | `worker/neo-education/retention.js`, `privacy-cleanup.js`, `models.js` | 기존 privacy cron에서 별도 설정과 정책 승인·기간 확인 후 최대20건 CAS 처리 |
| 재열람·철회 보존 | `generation.ts`, `work.js`, `privacy-cleanup.js` | 원 입력 제거 후 readBasis로 기존 전체 결과 검증 유지. 소유권·동의·원 결제 확인 유지, 철회·삭제 시 readBasis도 제거 |

원 입력 `input` 대신 계산된 명리 근거와 응답한 선택형 관찰 근거의 `readBasis`를 결과와 함께 보호한다. 이는 개인정보이며 익명화가 아니다. 생성 당시 근거를 남겨 원문·진로/학과·출처 위조를 재열람 시에도 검사한다. 기존 원 입력의 프로필/receipt 참조와 snapshot envelope·미응답 선택 필드는 readBasis에 복사하지 않는다. 결과 원문과 거래 증빙은 지우지 않는다.

최소화는 현재 승인된 정책·운영 버전과 같은 구매 스냅샷의 `completed`+`delivery.available`이며 원본 검증에 성공한 주문만 대상으로 한다. 제공일 기준 보관기간을 사용한다. 보관기간을 바꾸면 운영 버전을 올려 이전 구매에 새 기간을 소급하지 않는다. 생성·실패·환급 검토/정산 중 주문, 활성 lease, 기간 미도래·다른 정책/운영 버전 주문은 제외한다. 갱신 실패는 원 입력을 남기고 다음 cron에서 재시도한다. 다른 개인정보 권리 처리로 상태가 바뀌면 CAS가 쓰기를 거절한다. 전체 만료/철회 기록의 자동 파기 기능을 완성했다고 주장하지 않는다.

## 실제 확인·선택이 필요한 조건

| 항목 | 현재 상태 | 필요한 결정/자료와 다음 작업 |
|---|---|---|
| 성인·자녀·법정대리 확인 | **제공자 없음**, receipt 소비/철회 검증만 구현 | 운영자가 적법한 확인·동의 방법 선정. 계약/공식 사양 확보 후 서버 검증·위변조/재사용 방지·발급 UI 연동 및 실환경 확인. 부모 체크박스는 대안이 아님 |
| AI 위탁·국외 이전 | **계약 자료 없음** | 실제 제공업체/하위처리자·국가·처리항목·연락처·기간·학습 이용·삭제 조건 확인, 위탁/이전 근거와 필요한 고지·동의 검토. API 키 유무로 계약 확인을 대신하지 않음 |
| 개인정보 보관기간 | input/consent 기간 **null** | 입력 사본, 결과와 readBasis, 신원 증빙·동의 기록·거래 증빙별 목적/기간/삭제·보존 예외 확정. 동의/검증 증빙 만료 파기는 확정한 보존 예외를 반영한 추가 구현 필요 |
| 시행일·공지·청약철회 안내 | **draft / effectiveAt null** | 실제 가격·제공 시점·재열람·예시·환급 고지 확정, 서비스 약관/처리방침과 일치 확인, 공지와 적용일·기존 구매 적용 범위 결정 |
| DB | 스키마/원자적 로직·mock 테스트 존재 | 승인된 검증 DB에서 실제 unique/조회 인덱스·트랜잭션 지원 확인. 이번 조회용 인덱스는 운영 적용하지 않음. 구매 결과 TTL 금지 |
| Queue/cron | 기존 queue/cron 재사용·mock 검증 | 승인된 환경에서 브라우저 종료, 큐 유실/중복, lease 만료, 저장 후 응답 유실 복구와 입력 정리 실제 실행 검증 |
| PG·복원 | 원 결제 증빙·환급/월정석/이용권 mock 경합 검증 | 승인된 테스트 PG 환경에서 실제 승인/서버 검증/원수단 취소 왕복 확인. 테스트 결제를 운영 실결제 검증으로 보고하지 않음 |
| 생성 품질 | 스키마·근거·의미 검증 구현 및 mock | 처리 계약 확인 후 **별도 승인된 실 LLM 검수**. 학령/생시 미상/관찰 불일치 사례 원문 검수. 실제 과금·쿼터 승인 전 호출 금지 |
| 운영 담당 | 미확인 | 권리 행사·환급 담당자, 접수/영업일 기한 추적·PG 실패 대응·보존 예외 기록. 30/60분 적체 지표는 법정 환급 기한이 아님 |

국가법령정보센터 확인(2026-11-30): [개인정보 보호법 현행 표시](https://www.law.go.kr/lsInfoP.do?ancYnChk=0&lsId=011357)는 시행2026-09-11/법률21445호이며, [전자상거래법 제18조②](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1034118963)는 해당 청약철회의 환급 기준을 3영업일로 정한다. 법적 적용과 실제 업무 절차는 책임자의 검토가 필요하며, 운영 경보를 법정 기한 계산기로 표시하지 않는다. 다른 법률·조문 검토 근거와 미시행 초안은 [POLICY_REVIEW.md](POLICY_REVIEW.md)를 함께 본다.

## 활성화 절차와 설정

1. 위 외부 조건을 먼저 확정하고 제공자 발급 연동·증빙 파기 정책의 남은 구현을 완료한다.
2. `NEO_EDUCATION_POLICY_REVIEW`와 `NEO_EDUCATION_LAUNCH_REVIEW`에 실제 검수 후 `status`, 비밀정보 없는 `evidenceReference`, `reviewedAt`, 동일한 `policyVersion`을 기록한다. 모의 테스트 결과를 실환경 증빙으로 쓰지 않는다.
3. 동의 발급이 실제 연결된 다음에만 `NEO_EDUCATION_CAPABILITIES.verifiedConsentIssuer`를 변경한다. 운영 목록 체크만으로는 발급기 미연결을 통과하지 못한다.
4. 승인된 `inputRetentionDays`, `consentRetentionDays`, 별도 `inputRetentionCleanupEnabled`와 정책 시행일을 설정한다. `fulfillmentReady`와 `newSalesEnabled`는 최종 검증 후 운영 활성화 승인 범위에서만 변경한다.
5. `node scripts/neo-education-readiness.mjs --require-ready`는 미충족 시 exit1이다. 로컬 설정 진단이며 운영 DB·배포 확인을 대신하지 않는다. 신규 환경변수나 비밀키는 이번에 추가하지 않았다.

지금 값: 가격30000, 판매false, fulfillmentReady false, 발급기false, 정책draft, 시행일null, 입력/동의 기간null, 입력 정리false. 미확인 증빙을 모두 true로 일괄 변경하는 방식으로 출시하지 않는다.

## 롤백·기존 구매

판매 중단은 `newSalesEnabled=false`로 신규 구매만 차단한다. 기존 status/result/retry/refund API와 queue/cron은 유지한다. 입력 정리 중단은 `inputRetentionCleanupEnabled=false`로 한다. 이미 최소화한 주문의 readBasis 지원을 제거하는 과거 버전으로 되돌리면 결과 조회가 막히므로 **readBasis 조회·삭제 지원은 유지**한 채 신규 기능만 중단한다. 재생성·재차감이나 원 입력 복원을 롤백으로 삼지 않는다. 현재 운영에는 입력 정리 기능을 배포/실행하지 않았다.

## 검증 기록

- targeted Node: 15/15 통과(정책 날짜·증빙, 입력 정리·경합·재열람, 기존 삭제/철회).
- targeted Jest: 네오 실제 상태 머신+모의 외부 연동 30/30 통과. 기존 구매 소유권·동의 확인 및 재생성 없음 포함.
- check:fast: critical 자동 승격, 최신 main 기준 전체 재실행 exit0. 공통 결제78가드·lint·typecheck·Node6198/6198·정책/Worker build·Jest525스위트9197테스트 통과(기존1skip). 전달 근거는 IMPLEMENTATION_STATUS와 Git 이력을 따른다.
- UI/SEO 공개 화면·URL·가격·본문·robots/색인 정책 변경 없음. 공통 설정의 의존 서명이 바뀌어 필수 생성기로 sitemap-lastmod 원장과 사이트맵 수정일을 갱신했다(URL1118개 동일). 이번 변경의 모바일/데스크톱 신규 시각 검수는 하지 않았으며 관리자 JSON·서버 로직을 변경했다.
- 실결제·실 LLM·운영 DB 읽기/쓰기·운영 배포/신규 판매 활성화는 실행하지 않았다.
