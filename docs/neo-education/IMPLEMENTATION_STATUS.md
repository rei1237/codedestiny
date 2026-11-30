---
status: done
updated: 2026-11-30
next: 신규 판매 조건 정본은 LAUNCH_READINESS.md. 계약·동의 발급·운영 검수 및 승인 전까지 신규 판매를 비활성 유지한다.
---

## 2026-11-30 신규 판매 준비 후속

사용자는 본인/법정대리 확인 수단 또는 AI 처리 계약 자료가 없다고 답했다. 실제 증빙 없이 활성화하지 않는다. 가격30,000원과 기존 이용권·월정석·단건 결제 정책을 유지한다.

- 구현 커밋 `cea7541e1a`: 정책 시행일/검토일·증빙 버전 확인, 운영 조건별 판매 준비 상태, 기존 관리자 조회·오프라인 진단, 완료 주문의 입력 최소화와 readBasis 재열람/삭제 보존.
- 후속 `765c762a7a`: 구매 당시 정책/운영 버전과 같은 주문에만 입력 최소화를 적용. 기간 변경의 과거 구매 소급 적용 방지.
- 변경 목록·설정·외부 결정/실검증 구분·롤백 주의점: [LAUNCH_READINESS.md](LAUNCH_READINESS.md). 과거 DATA_PRIVACY_SPEC의 “환급 API 없음”을 실제 주문/환급 구현 상태로 정정했다.
- targeted Node15/15, 네오 주문/결제 모의 Jest30/30 통과. 보관 버전 추가 검사4/4 통과. `node scripts/neo-education-readiness.mjs --require-ready`는 예상대로 exit1(미승인 판매 차단).
- `npm run check:fast -- --plan`: critical. 최초 실행은 공통 인증/결제78가드·lint 통과 후 sitemap lastmod 의존 서명 드리프트로 중단. 공식 `npm run sitemap:generate`로 URL1118개를 유지하며 서명/수정일을 갱신했다. 최신 main 기준 `check:fast -- --base=4caaa6ec8dd248e2b840258cf6cc121dd07327fe` 재실행 exit0: 결제78가드·lint·typecheck·Node6198/6198·정책 회귀·Worker dry-run build·Jest525스위트9197테스트 통과, 기존1skip 유지. 실서비스 확인을 대신하는 결과가 아니다.
- 원격 main `4caaa6ec8dd248e2b840258cf6cc121dd07327fe` [CI 성공](https://github.com/rei1237/codedestiny/actions/runs/46359034456) 확인 후 문서 변경4개를 충돌 없이 통합했다.
- 이번 작업의 실 PG·실 LLM·운영 DB 접근·운영 배포·판매 활성화는 미실시. UI/공개 URL/SEO 화면 변경 없음.

# 네오의 별빛 진로 지도 구현 상태

## 최종 검증 및 전달 기준 (2026-11-30)

최종 push 직전 원격에 추가된 f32c9b5542는 동일 뷰티 fixture 지문2줄만 변경했다. f12801db95에서 이를 보존하고 네오 지문1개를 중복 없이 통합했다. 런타임 소스 변경은 없다. 설정5/5 및 최종 미전달16커밋 Gitleaks 탐지0으로 재검증했다. 기준 CI 성공은 아래 fd40be6b2e이며 후속 지문 커밋의 CI와 최종 전달 CI는 별도 실행이다.

- 최신 기준 main fd40be6b2e의 [필수 CI](https://github.com/rei1237/codedestiny/actions/runs/46327154985)와 [AI Locale Gate](https://github.com/rei1237/codedestiny/actions/runs/46327155010) success 확인. 원래 Toss 용량 실패와 후속 렌더/로케일 가드 실패를 복구했다.
- `npm run check:fast -- --base=88ce8c8c7ed7f220d81c5630732901cb96edb4c2 --committed-head` exit0: Node6182/6182, Jest525 suites9196 tests 통과/기존skip1, 결제78검사·lint·typecheck·정책·Worker dry-run 통과. 후속 메타데이터/fixture 변경은 로케일14불변식·목록71파일·토템 실렌더·큐 분리29/29로 검증했다.
- `npm test --prefix apps/toss`:1813/1813,skip0. `npm run build --prefix apps/toss`:AIT85655188/expanded98845731 bytes, 한도100000000 유지. Windows 경로 경고2044는 남고 디바이스 검증은 미실행.
- `npm run check:pre-push` 통과. 최종 문서 커밋 후 전달 직전 재확인한다. 최종 push CI는 이 기준 main의 성공과 별개로 상태/URL을 보고한다.
- Secret Scan의 원격 뷰티1건/네오 이력1건은 원 커밋에서 공개 합성 웹훅 fixture로 확인했다. .gitleaksignore의 정확한 지문2개만 추가, 검사 규칙 유지. 설정5/5 및 미전달13커밋 Gitleaks8.24.2 탐지0. 중복 로컬 전체 이력 스캔은 Windows 읽기 지연으로 중단했고 전체 통과로 보고하지 않는다. 최종 원격 Secret Scan 결과는 별도 확인 대상이다.
- 판매false·fulfillmentReadyfalse·정책허용false·기존구매열람true 실행 확인. 가격30000KRW, 동의/보관 계약 활성화 조건 유지. 운영 배포/실PG·LLM·DB·큐 생성 없음. Toss 작업 worktree 제거 완료; 최종 전달 확인 후 네오 worktree도 공유 junction을 안전하게 해제해 정리한다.

## 2026-11-30 후속 main 통합 기록

- 첫 통합 critical 최종 exit0: Node 6118/6118, Jest 517 suites·9009 tests 통과/기존 skip1, 결제 78검사·lint·typecheck·정책·Worker dry-run 통과. 아래 초기 실패 기록은 수정 과정의 이력이다.
- 이후 main `88ce8c8c7e`의 공통 유료 전달 변경을 병합했다. 결제 확인의 네오 큐 적재와 GGUL 적재, 탈퇴의 네오 개인정보 중단·정산과 GGUL 입력 삭제를 함께 보존했다. 운영 큐 설정 변경은 들어온 main의 변경이며 이 작업에서 큐 생성·배포를 실행한 것이 아니다.
- 위 main의 동물 토템 렌더 fixture는 신규 사전 입력 저장 API를 모의하지 않아 실패했다. 동일 오류를 재현하고 수정 후 렌더 및 기존 결제 사전 저장 테스트 4/4를 확인했다. 동시에 전달된 원격 `1f84f839e9`의 더 넓은 저장 실패 검증을 최종 정본으로 보존한다.
- AI Locale Gate의 뷰티 생성기 트리거 누락을 재현하여 뷰티/네오 디렉터리를 등록했다. 14개 불변식 통과. CI 복구 커밋 `33fb3b3e30`을 먼저 main에 전달했다. pre-push는 exit0이지만 해당 후속 실행의 종료 확인은 push 직후였으므로 순서를 준수했다고 주장하지 않는다. 네오 최종 전달은 종료 확인 후 실행한다.
- main88 통합 실제 Toss 빌드 exit0: AIT 85655188 bytes, expanded 98845731 bytes, source2045, limit100000000. 기존 Windows 경로 경고2044는 그대로이며 Linux CI·디바이스 검증과 구분한다.
- main88 포함 critical 검사: Node6182/6182 통과, 남은 정책·Jest 진행 중. 앞선9009개 통과 수치를 이 새 트리의 완료 결과로 대신하지 않는다. 최신 Toss1813/1813,skip0 통과.
- 새 공통 GGUL 큐를 실제 모듈에 연결한 mock 환경에서 네오 전용 큐만 사용함을 검증했다. 결제 확인·중복 서명 웹훅·판매중단·기존 열람을 포함한 fulfillment29/29 통과.
- 호출 목록 차이는 큐 관리 스크립트의 REST 주소1곳으로, 검토 후 fd40be6b2e로 기록했다. 모델 호출이나 큐 생성은 하지 않았다. 최종 네오 트리의 로케일14불변식·목록71files182근거·동물 토템 렌더 통과. Toss 복구 worktree/브랜치 제거 완료, 공유 설치본 보존.

## 범위와 출시 상태

사용자 1~8단계 누적 요청을 실제 코드로 구현했다. 식별자 neo-education-career, 인간형 네오, **30,000 KRW**(4단계 사용자 지정). 가격/보관 설정은 lib/neo-education/product.mjs에 집중한다. 신규 판매 false, fulfillmentReady false, 부속정책 draft/effectiveAt:null. 공개 소개/일반 예시는 열되 새 개인화 구매는 차단한다. 기존 구매 열람·복구·취소·환급은 판매 설정과 분리한다.

운영 배포·실결제·운영 DB 쓰기·실 LLM 테스트·운영 환급은 실행하지 않았다. 동의 확인 제공자·국외 이전 계약·보관기간을 임의로 승인하지 않는다. 법적 문제가 완전히 해결되었다고 선언하지 않는다.

## 단계별 실제 구현

| 단계 | 구현 파일과 결과 | 근거·한계 |
|---|---|---|
| 1 엔진/상품 | worker/neo-education/context.ts, lib/neo-education/product.mjs, paid registry | calculateScreenSaju/projectApprovedGyeokguk 재사용. 미평가 용희신·특수격 보존. 실제 목록 SYSTEM_ANALYSIS.md |
| 2 입력/개인정보 | intake.mjs, worker intake*/privacy*, ProfileCard·삭제·탈퇴 연결 | 6학령/선택형/skip/부모관찰·아이표현·부모질문 구별. 확인 인프라 부재로 새 자녀 생일 저장 차단 |
| 3 큐레이션 | catalog.mjs, curation.mjs | 18분야·5개 서로 다른 후보, 관심연결/일반탐색 분리. 구조는 근거+미확정 조건 후보. API 승인 미확인으로 공식 링크만 |
| 4 생성 | report.mjs, sample.mjs, worker generation.ts | 8장 v2/catalogVersion/근거ID/basis/독립 의미검토. 최대2생성/4provider호출. 예시는 유료 저장검증 불가 |
| 5 UI/이미지 | app/neo-education/, public/images/neo-education/, 메인 picker/AppChrome | 원본 참조 5용도 아트/WebP11개/3단계입력/실제상태/전자책/공통PDF. ASSETS.md·QA_VISUAL.md |
| 6 결제/제공 | worker models/billing/work/refund/routes/operations, checkout.ts, 공통payments/queue/records/admin | 서버 원견적·주체/동의 고정·원PG/원장·CAS/lease·무차감재시도·원수단환급. 13시나리오 FULFILLMENT.md |
| 7 정책 | policy.mjs, /neo-education/policy/, 기존약관/개인정보 준비안내 | 국가법령정보센터 현행법 검토, before/after·불소급·미시행 초안. POLICY_REVIEW.md |
| 8 QA/준비 | 전용 node/Jest·실제 로컬 모의 브라우저·check:fast | 실PG/실LLM/운영DB와 구분. 활성화 조건 아래 참조 |

## 서버 제공과 개인정보 경계

주문/입력을 서버에 먼저 저장하고 opaque orderId만 복귀 URL에 사용한다. 구매자·자녀 subject/receipt·입력/상품/정책버전·금액/통화/수단·bindingDigest 고정. PG 성공 이벤트만으로 권한 부여하지 않는다. 공통 서버 확인/서명 웹훅·구매권한·원장 증빙을 사용한다. 일반 차감 API를 통한 네오 우회는 차단한다.

awaiting_payment → funding_pending → queued → generating → validating → persisted → completed(delivery.available). firstViewedAt 별도. 저장한 결과는 재생성하지 않는다. 최대3 작업시도, 10분 lease/token/CAS로 늦은 결과 거부. 큐 유실·정지 lease·저장 후 응답유실은 cron/원문으로 복구한다. 결과 접근 가능 전 취소가 기본이며 생성 시작이 자동 환급불가 시점은 아니다. 원 PG·이용권·월정석 복원은 멱등 처리한다.

통합 보관함/구매내역/상세에서 별명·생성일로 구분한다. 조회·재시도·취소 owner 검사, noindex/nofollow/noarchive, API private/no-store. analytics 시작/event 경계에서 본 상품 수집 차단. 공개 결과공유 없음. PDF는 계정/생일/별명을 표지·파일명에 넣지 않고 AI 고지·한계·출처 유지.

생일은 내부 엔진에서 계산한다. 외부 LLM에는 계산 근거와 학령/선택 관찰만 전달한다. 명식이 완전 익명이라는 주장은 하지 않는다. 출생시간 불확실 시 시주/시기 확정정보를 만들지 않는다. 부모 결제·프로필 소유·User.guardianConsent를 자녀 동의로 대체하지 않는다. 동의 receipt/대상/버전/만료/fence를 생성·저장·열람에서 재확인한다.

철회/프로필 삭제는 해당 자녀 입력·결과·검증원생일을 삭제하고 다른 자녀는 보존한다. 탈퇴는 자녀 원문처리를 먼저 중단/삭제한다. 환급 원장의 최소 소유참조를 잃지 않도록 미결 정산은 ACCOUNT_SETTLEMENT_PENDING으로 정확히 안내하고 정산 후 탈퇴한다. 보류가 자녀 원문을 보존할 근거가 되지는 않는다.

## 검증

- 큐레이션9/9, 개인정보/삭제24/24, mock API4/4, checkout9/9 통과.
- 전용 결제/경계/PG의도 Jest3 suites/41 tests, 기존 탈퇴/프로필43/43 통과.
- 기본 엔진/가격/시간불확실/근거7개는 최종 전체 node에 포함.
- check:fast critical 결제78검사 중76통과, profile 삭제 guard/freeze drift2개를 수정 후 각각 통과(profile22/22). 이미 통과한 검사를 반복하지 않고 동일 plan 중단점부터 재개.
- changed/full lint·sitemap drift·typecheck 통과. 최종 보관함/analytics 수정 후 targeted lint·typecheck도 통과.
- 전체 Node 초기 6106 중6092 통과/14실패. 신규카드 실제 번역누락11건과 기존4카드 selector2건 수정 후 3suite 13/13; 보관함 표시등록 수정 후 해당 suite 7/7. 실패를 숨기거나 전체를 재실행했다고 보고하지 않는다.
- analytics 개인정보 신규5/5·기존 consent/purchase/naver57/57·verify:analytics-events 통과. 큐 적재 전/flush 시점과 지연태그 주입에서 전용·legacy 자녀결과 경로 제외.
- 전체 Jest 초기 결과: 509 suites 통과/7실패/1skip, 8930 tests 통과/61실패/1skip. 실패 묶음은 일반판매 fixture 5개 suite, 후기분류1, 전달분류1이었다. fixture에서 신규판매off 상품이 선택되지 않게 했으며 테스트가 검증하는 결제·인증 조건은 완화하지 않았다.
- 수정 후 AppStore126/126, prepare-compat20/20, staging/error-exposure/prepare-conflict/legacy-pricing/paypal44/44, 후기16/16, 전달목록6/6 통과. 잠재적으로 같은 fixture를 사용하던 error-exposure/legacy-pricing도 포함했다. 모든 실패 묶음을 재검증했지만 전체 Jest를 다시 돌려 exit0을 받은 것으로 보고하지 않는다. skip1은 미실행이다.
- Worker dry-run 빌드 및 critical 계획의 정책/인증/결제/복구/entry-encoding 검사 통과. 마지막 앱 결제·후기 변경 후 Worker 빌드와 해당 파일 lint도 통과. 실배포 아님.
- `npm run check:pre-push` 커밋 트리 검사 통과: 홈64개 정합, 생성미러, sitemap, llms, SEO registry, 저장소 위생. 최종 문서 커밋 뒤 동일 전달 게이트를 다시 확인한다.
- 실제 localhost mock: desktop1920/1440·mobile390 시각판독,360px overflow없음/summary 키보드 Enter 열고닫기. 메인 신규1/기존대표4/href 확인. 입력3단계/미확인차단/자녀2별명·날짜/저장예시/failed→retry queued→cancelled 확인. 실제 결제/동의검증이 아니다.

## 활성화 전 필요한 운영 확인

1. 법정대리인·14세 이상·성인 자녀별 처리 근거, 확인 제공자·증빙 발급, 성인 구매자 확인.
2. 실제 AI 업체·국가·학습 이용·재위탁·보관 계약, 국외 이전 근거. 기존 provider 설정만으로 허용을 추정하지 않는다.
3. 입력/동의/결과 보관기간·삭제주기·거래증빙 최소보존 확정. 현재 미정값은 null.
4. 현행 아동수집 제한 약관과 신규범위 조정, 사전공지/시행일/필수고지 검토. 초안 자동시행/기존구매 불리한 소급 금지.
5. 법정 환급 기한 프로세스와 경보 담당자. 지표30/60분은 운영적체 기준으로 법정기한 아님.
6. 승인 환경에서 실제 provider 품질·PG sandbox·DB transaction/index/queue/cron·환급 검증. mock 통과를 실결제 검증으로 대신하지 않는다.
7. 별도 배포 승인 후 fulfillmentReady·정책 activation·보관설정·newSalesEnabled 검토. 기존 가격/혜택은 불변.

## 환경·롤백

새 유료 API 키 없음. 기존 Mongo transaction, YEONGNYANGI_QUEUE, 공통PG/provider 설정 재사용. 새 index 선언은 있지만 운영 생성 확인은 하지 않았다. /api/admin/neo-education/operations는 기존 관리자 인증 뒤 개인정보 없는 집계만 제공한다. 평균은 실제 관측 생성시간, 중복은 현재paid PG 행 범위이며 원장 전체 교차검증은 unavailable 표시.

필수 환경은 기존 설정 정본을 사용한다. `YEONGNYANGI_QUEUE` 바인딩/기존 consumer·cron, `MONGO_URI`와 DB명 설정(`MONGO_DB_NAME`/기존 허용 alias), 공통 PG 서버 검증·웹훅 설정이 필요하다. 실제 생성기는 영냥이 `CodeDestinyProvider`의 `GEMINIF_API_KEY`를 재사용하며 `LLM_DRY_RUN=true`이면 실생성을 거부한다. 새 `NEO_*` secret이나 가격 env를 만들지 않았다. 가격·보관·준비상태는 product.mjs, 처리근거 검토는 policy.mjs를 함께 검토한다. 값이나 비밀키를 이 문서에 복사하지 않는다.

문제 발생 시 먼저 신규판매만 중단한다. 구매 건이 있는 동안 order/read/retry/cancel/refund/queue/cron/record handler·정책/카탈로그 구버전 유지. 구매데이터/큐/collection 삭제 rollback 금지. 운영 배포는 별도 지시가 필요하다.

실제 변경파일 목록은 git commit과 각 상세문서에 기록한다. 타 세션 변경이 있는 원래 main을 보존한 격리 worktree에서 수행하며 원래 main reset/stash 금지.

## 2026-11-29 원격 전달 보류 기록 (원인 복구됨)

2026-11-29 확인한 원격 main `f84d74f960c728c80791ea0a46fced2b359f47bd`는 [기존 CI](https://github.com/rei1237/codedestiny/actions/runs/46263478647)가 실패했다. Toss miniapp expanded bundle 110116205 bytes가 한도100000000을 초과했다. 이번 네오 커밋은 아직 원격에 없으므로 이 실패의 원인으로 보지 않는다. 저장소 규칙에 따라 빨간 main 위에 push를 추가하지 않는다. 로컬 검증/커밋은 진행하며 전달 전 기존 실패 해결과 최신 main 통합이 필요하다. 운영 배포와 별개의 전달 보류다.

로컬 구현 커밋: `a554a0f036` (입력/정책/생성/결제/UI), `abad81a075` (앱 결제·공개후기 제외 및 회귀), `495fe99444` (유료 생성/복구 점검 등록). 구현은 보존하고 아직 전달되지 않은 worktree를 강제로 지우지 않는다. 로컬 mock 서버·브라우저는 종료했다. 재개 정본: `docs/handoff/neo-education-2026-11-29.md`.

## 2026-11-30 CI 복구와 통합 검증

Toss 반응 atlas8개의 중복 패키징 원인을 수정한 `a2911e0b2c`가 main에 전달됐다. 한도100000000 유지, 로컬 expanded110121497→98686048, AIT85500932. 원본 URL·프레임·정적 폴백 유지, offline 모드는 원본 로컬 경로 유지. Toss1811/1811 통과. 이후 최신 main `29c6779a4d`의 [전체 CI](https://github.com/rei1237/codedestiny/actions/runs/46321009450)가 통과해 전달 차단이 해소됐다. 후속 문서 변경까지 `9b20e0675e`를 네오에 통합했다.

홈 카드/가격 registry의 충돌은 두 상품을 모두 보존했고, 주문의 자녀 연결과 뷰티의 새 결제 조건을 함께 확인했다. 최신 공개 후기 변경의 개인정보 경계도 보존했다. 정본 홈·미러·사이트맵 생성 완료. 통합 targeted Node58/58 및 Jest7 suites102/102 통과. 전체 통합 critical 및 Toss 패키지 빌드는 진행 중이며 결과를 별도로 기록한다. 최초 커밋 범위 공백 검사는 파일 끝 빈줄14개를 제거한 뒤 재개했다. 동작 변경은 없다.

Toss 복구 worktree의 전체 critical은 Node6053/6053, Jest8950통과/1skip 및 정책·lint·typecheck·Worker build 통과. 초기 복구 CI에서 발견된 숙요 화면 가드의 애니메이션 제거 경합도 로컬 재현 후 수정했다. 같은 브라우저 실행에서 이미지 상태·투명 배경 스냅샷을 반환하며 시각 조건은 그대로다. 4너비/27숙/25글/오류0 확인.

운영 배포·실결제·실LLM·운영DB 쓰기를 실행하지 않았다. 신규 판매 false, fulfillmentReady false, 정책 draft/시행일null, 보관기간 미정은 유지한다. 다른 세션의 원래 main 변경과 배포 기록은 이 작업에서 변경하지 않는다.

통합 Toss 패키지 검증도 완료: `npm run build --prefix apps/toss` exit0, AIT85654877 bytes / expanded98845278 bytes / source2045, 한도100000000 유지. 기존 Windows 경로 경고2044개는 디바이스 실검증이나 Linux 제출 결과로 대체해 보고하지 않는다.

최종 critical에서 공통 LLM 전달 계약과 그 파일의 결제 CI 트리거 누락을 발견해 각각 등록했다(`4796e10bae`, `80d83969b9`). 등록 후 계약 가드/10개 근거 삭제 변이와 Jest76/76, trigger self-test34/34 통과. 기존 재시도/환급 정책이나 알려진 gap 목록은 바꾸지 않았다. 세부는 FULFILLMENT.md. 전체 계획은 수정 후 계속 검증 중이다.
