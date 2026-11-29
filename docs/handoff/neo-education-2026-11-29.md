---
status: in-progress
updated: 2026-11-29
next: 아래 분담에 따라 2~6단계를 병렬 구현하고 root가 UI·에셋·공통 연결 및 검증을 완료한다.
---

# 네오의 별빛 진로 지도 연속 구현

## 첫 행동

`docs/neo-education/IMPLEMENTATION_STATUS.md`, `SYSTEM_ANALYSIS.md`, `DATA_PRIVACY_SPEC.md`를 읽고 지정된 파일 범위에서 이어간다. 루트 체크아웃은 낡고 다른 작업으로 dirty다. 이 작업은 아래 워크트리에서 계속한다. 이미 팀용 격리를 했으므로 팀원이 새 워크트리를 만들거나 main으로 돌아가지 않는다. 팀원의 git commit/push는 root와 조율한다.

## 지금 상태

- 작업 디렉터리: `D:\Development\code-destiny\.worktrees\neo-education-20261129-210233`
- 브랜치: `wt/neo-education-20261129-210233`
- 마지막 코드 커밋: `b61c9ac01e` (기본 상품/컨텍스트/스키마/7개 테스트), 아직 push 전
- 기반: `036a7d4073221650a5b485678860253e4abb61c5`; origin/main은 `7fb6022655942d1d1c3aaac2238eb9011577474b`로 전진했으며 차이는 타 작업의 뷰티 문서뿐.
- 원래 main은 `41f4d00269`, origin과 5개 로컬/534개 원격 커밋으로 갈라지고 많은 타 작업 미커밋이 있다. reset/stash/강제 병합 금지. 검증된 워크트리에서 원격 main으로 정상 fast-forward 전달하는 방향, 원래 checkout 보존.
- 실행 중 검증: exec session 53946, `.tmp/neo-verification.log`. 기존 check:fast를 사이트맵 중단점부터 재개한 동일 plan. typecheck 통과, test:node 진행. 초기 sandbox에서 localhost EACCES; 권한 조정 후 paid-gate 78/78·lint 통과. 해당 테스트/외부 통신 가드 유지.

## 승인 상태

2026-11-29 사용자가 전체 서비스 및 단계 1~6 구현을 누적 요청했다. 축소/대체가 아니다. 실 LLM·실결제·운영 DB 쓰기·운영 환급·운영 배포는 승인하지 않았다. 신규 판매는 계속 비활성화한다. 공통 권한·기존 상품·무료 기능 보존.

- **가격 30,000원**: 4단계 원문 “이 기능은 3만원으로 책정한다.” 초기 미정 설정을 갱신할 것. 이용권/월정석 적용은 기존 정책 정본과 금액으로 결정.
- **동의**: 성인 구매자와 자녀 별개 정보주체. 미14 법정대리인 동의+확인, 14~18 미성년자 별도 근거, 성인 자녀 본인 동의 등. 부모 결제/체크박스만으로 모두 동의 취급 금지. 미확인 시 개인화/결제 전 제한, 일반 무료 예시 제공.
- **프로필/질문**: 기존 ProfileCard 재사용, 다자녀 결과 분리, 별명 기본. 6학령(미취학/초저/초고/중/고/진학·전환). 세 화면(프로필/관심·학습/부모질문), 선택형 1~2분, skip/unknown. 부모 관찰·아이 표현·부모 기대 구별. 실명/학교/연락처/성적표/사진/건강/소득 수집 금지. LLM 원 생년월일/식별자 전송 금지.
- **명리/큐레이션**: 관인상생·살인상생·식신제살·상관패인·식상생재·재생관·재극인·인성과 식상·비겁과 식상·강약/용희신을 기존 근거가 지지하는 범위에서 후보로 분석. 18분야 광범위 카탈로그; 5개 이상 서로 다른 후보 단 근거 부족하면 억지 추천 금지. 각 후보 이유/과목·전공/업무/연습/연령활동/대안/공식출처. 사주 점수·소득·합격확률 금지. 3~5년 성장 테마와 로드맵.
- **리포트 8장**: 아이의 타고난 별빛/배움의 방식/재능의 발견/미래의 지도/성장의 계절/부모라는 길잡이/성장 로드맵/네오의 편지. schemaVersion, masterIntroduction, birthChartSummary, traditionalInterpretations, learningApproaches, interestExploration, careerCandidates, majorReferences, annualFortuneThemes, parentingGuide, growthRoadmap, letterFromNeo, limitations, sourceReferences. 구조+근거+개인정보+의미 검증 후 저장, 제한 재생성. 전통/아이 관심·관찰/일반 교육정보와 AI 생성 표시.
- **이미지/UI**: 별빛 비추는 고풍스러운 도서관. palette #111A35 #263456 #B29BCC #E3C58A #F4EFE5 신규 상품에만. 인간형 네오 승인 원본 `D:\CodeDestiny-Build\네오 인간 프로필1.png` 실제 view_image 확인 완료(은백색 곱슬머리, 푸른눈, 은백 외투/검정 하이넥·하네스, 금속 목걸이·귀걸이). 내장 imagegen로 원본 엄격 참조 4:5 카드/16:9 히어로/모바일 생성/책표지/장식 요청. 실제 자녀 사진 금지, 이미지에 텍스트 금지. WebP/AVIF, 반응형, 정적 fallback, reduced-motion, 자동 소리 금지.
- **연결**: 대표 카드 제목/설명/CTA 사용자 지정. 상세 가격·예시·8장. 생성 서버 실제 단계만(가짜 %/ETA 금지). 전자책 결과/진로 비교/타임라인/PDF 공통 기능 재사용.
- **제공**: 주문/PG 확인/queued/generating/validating/persisted/available/viewed/failed/refund 분리. 브라우저 종료에도 큐 지속. owner·상품·금액·통화·원증빙 검증. 멱등 차감/큐lease/늦은 응답 fence. timeout/schema/storage 오류 구분, 자동+수동 제한 retry 무차감, 완료는 원문. 결과 접근 가능 전 취소 기본, 시작≠환급불가. 원 결제/이용권/월정석 멱등 복원. /records/·구매내역·상품화면 열람, 별명+날짜. 판매중단과 기존권리 분리. 동의철회·삭제는 데이터 처리 중단+거래 처리. PII 없는 지표.

## 작업 규칙과 함정

- 신규 골격 파일만 있음. 아직 live route/주문/동의발급/LLM 연결 없으므로 동작 완료로 포장 금지.
- 기존 영냥이 `service.ts`와 payment-intent는 `yeongnyangi-*`, `yn-<hash>`, 생선 manifest 전제가 강하다. 위장 호출 금지. 독립 큐 메시지/상태 저장 선례 `worker/yeoni-beauty/work.js`, billing/refund/generation과 공통 PG·ledger를 재사용.
- 승인 격국: `projectApprovedGyeokguk`는 single coreYongshin=null, heesin/gisin 미평가, 일부 특수격 미평가. 모든 구조를 구현된 것처럼 쓰지 말 것.
- 기존 User.guardianConsent는 가입자 자신 대상/레거시이며 자녀 분석 동의가 아님. 부모의 기존 프로필 소유권도 자녀 동의의 증거가 아님.
- `npm run check:fast -- --plan` / 실행. critical 자동 계획에 전체 test 포함; 임의 중복 반복 금지. 루프 poll CI 금지; push 전/마지막 한 번 상태 확인. 루트 main dirty 보존.
- 스크래치는 `.tmp/`; 최종 자기 파일/워크트리 정리. .env/lock/wrangler 구조 수정 금지.
- UI skill impeccable 읽었고 context 실행 완료. 현재 구체적 사용자 디자인(세 화면·도서관·8장)을 그대로 구현해 별도 컨셉 승인 요구하지 않음. craft-floor와 design-canon 읽음. visual-checker 검수 하위 에이전트 지침 존재. 원본 도큐먼트 stale는 무관하게 고치지 않음.

## 설계/분담

root가 공유 파일 변경·UI·아트·routes dispatch·기존 registry/queue/record/cleanup wiring·최종 커밋/전달을 소유한다. 아래 분담은 장기 컨텍스트의 인수인계를 통한 병렬 작업이며 서로 파일을 덮지 않는다.

1. privacy 담당: `lib/neo-education/intake.mjs`, `worker/neo-education/privacy*.js`, `worker/neo-education/intake*.js`, 전용 tests 및 문서. 기존 ProfileCard 재사용·subject 참조/별명·6학령 질문 enum·동의/연령 fail-closed·개인화 준비 API. 클라이언트 검증 boolean 신뢰 금지. root/fulfillment에 확정 함수 계약 전달.
2. curation 담당: `lib/neo-education/catalog.mjs`, `curation.mjs`, `report.mjs`, `worker/neo-education/generation.ts` 및 전용 tests/docs. 공식 커리어넷 검토, 명리 후보/시기테마, 8장 결과 계약·LLM 프롬프트/검증/제한 repair, 기존 provider 재사용. 초기 contract.mjs/context.ts/product.mjs 수정은 root와 합의.
3. fulfillment 담당: `worker/neo-education/models.js`, `billing.js`, `work.js`, `refund.js`, `routes.js`, 전용 tests/docs. 기존 beauty 독립상품 패턴 재사용, 공통 PG/ledger, DB atomic/queue/recovery/retry/refund/library entry 데이터/metrics. 공유 dispatcher 수정하지 말고 root에 연결 함수와 코드 위치 전달.

상호 의존 함수 계약은 작업 시작 시 root와 메시지로 합의. 개인정보/소유권 검증을 mock 기본 동작으로 대체하지 않는다. 판매는 비활성 상태. 데이터 처리 근거/검증 제공자 부재는 미확인 상태로 차단하고 무료 예시 허용.

## 확인한 공식 자료

- 개인정보보호법 22조의2: https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=02&joNo=0022&lsiSeq=283839&urlMode=lsScJoRltInfoR (2026-11-29 확인). 동의 필요시 미14 법정대리인 동의+확인. 14이상/성인별 처리 근거 별도.
- 커리어넷 현행 직업백과: https://www.career.go.kr/cnet/front/openapi/jobCenter.do, jobs.json API에 승인 인증키 필요.
- 학과: https://www.career.go.kr/cnet/front/openapi/openApiMajorCenter.do, getOpenApi svcCode MAJOR.
- 구 직업정보 openApiJobCenter.do는 2023년8월까지만 제공 명시. 사용 금지.
- 이용절차/인증키 관리자 승인 확인했으나 상업활용·출처표시 조건 아직 추가 확인 필요. 인증키/허가 없으므로 기본 공식 페이지 링크 방식, 무단 API 호출/본문 대량복사 금지.

## 단계

- [x] 기본 골격 커밋 b61c9ac01e
- [ ] 현재 공통 검사 결과 기록/문제 해결
- [ ] 개인정보·선택형 입력 시스템
- [ ] 명리 상호작용·진로 카탈로그·8장 생성
- [ ] 서버 결제·생성·복구·환급
- [ ] 전용 이미지/소개·입력·상태·전자책 UI
- [ ] 공통 진입/보관함/구매내역 연결
- [ ] 의미·동의·경합·모바일·회귀 검수
- [ ] 운영 판매 off 유지, commit/prepush/push/main CI 확인, 자기 작업 정리
