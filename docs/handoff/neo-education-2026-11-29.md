---
status: done
updated: 2026-11-30
next: 구현·통합 검증 완료. 운영 배포 및 신규 판매는 별도 승인과 IMPLEMENTATION_STATUS.md의 활성화 조건 충족 전까지 비활성 유지한다.
---

# 네오의 별빛 진로 지도 · 구현 및 전달 기록

## 완료 기준 기록 — 이전 진행 중 기록보다 우선

- 기준 main `fd40be6b2e157b6434f8f821b22e354a8e0795c9`의 필수 CI **success**: https://github.com/rei1237/codedestiny/actions/runs/46327154985 . AI Locale Gate도 success: https://github.com/rei1237/codedestiny/actions/runs/46327155010 . 이 복구를 확인한 후 네오 최종 전달을 진행한다.
- main88 통합 critical session30068 최종 **exit0**: Node6182/6182, Jest525 suites9196 tests 통과/기존skip1(741.543초), 결제78검사·lint·typecheck·정책·Worker dry-run 통과. 후속 CI fixture/목록/트리거와 큐 경계29/29도 별도 확인했다. Toss1813/1813, AIT85655188/expanded98845731 bytes.
- 최종 코드 `4ddaa61f35`: 원격 Secret Scan의 뷰티 이력1건과 네오 미전달 이력1건은 같은 공개 합성 웹훅 fixture임을 원 커밋에서 확인했다. 정확한 지문2개만 기존 .gitleaksignore에 등록했다. 기본/추가 탐지 규칙은 변경하지 않았다. 설정검사5/5, Gitleaks8.24.2의 미전달13커밋 범위 탐지0. Windows 전체 이력 스캔은 장시간 읽기 때문에 **중단**했으며 통과로 보고하지 않는다. 전체 이력의 최종 검증은 push 후 Secret Scan이 담당한다.
- 커밋트리 pre-push 통과. 이 문서를 닫는 최종 문서 커밋 뒤에도 pre-push 종료를 확인하고 정상 push한다. force push·배포 dispatch·새 판매 활성화 없음. 최종 push CI가 진행 중이면 저장소 규칙대로 그 상태와 URL을 보고한다.
- Toss 작업 worktree/브랜치 제거 완료. 네오 worktree는 원격 포함·clean 확인 후 중첩 junction 자체를 해제하고 원래 checkout에서 공통 제거기로 배수한다. 원래 main의 다른 세션 변경은 보존한다. 실제 제거 확인은 최종 전달 보고에 남긴다.

## 최신 전달 상태 (앞선 실행 중 기록보다 우선)

- 네오 HEAD `bec75a845d9b424fc74434ff8dfb114dc137c370`. main88의 결제·탈퇴 충돌을 양쪽 보존한 `b018e90d45`, 공통 큐가 켜져도 네오 큐만 사용하는 회귀 `c4d18e2780` 포함. 해당 fulfillment 29/29 통과.
- 기존 통합 critical session78134는 exit0: Node6118/6118, Jest517 suites9009통과/1skip. 이후 main88 소스를 합친 별도 critical session30068은 Node6182/6182 통과, 남은 정책·Jest 진행 중. `.tmp/neo-main88-check.log`.
- 최신 Toss build exit0: AIT85655188, expanded98845731, source2045, limit100000000. 최신 Toss test1813/1813,skip0. Windows 경로 경고2044. 실배포/디바이스 검증 아님.
- main 후속 실패: 동물 토템 사전저장 fixture를 재현·수정했으나 동시 원격 `1f84f839e9`의 실패 차단 검사까지 있는 버전을 보존했다. 로케일 trigger33fb3b3e30 및 관리 REST 목록fd40be6b2e를 main에 별도 전달하고 네오에도 통합했다. 마지막 원격은fd40be6b2e (전달 전 fetch/CI 재확인).
- 최종 네오 소스의 AI locale14불변식·호출 목록71files182근거·동물 토템 렌더 통과. 기존 토템 결제4/4·로케일 browser/provider12언어 mock 통과.
- Toss 복구 worktree와 wt 브랜치는 공통 제거기로 제거 완료, 공유 modules 보존 확인. 남은 것은 네오 worktree뿐이다. 중첩 apps/toss/node_modules junction 자체를 먼저 해제하고 원래 root에서 공통 제거한다.
- 원래 main의 타 작업 미커밋/5개 로컬 커밋은 보존. 이 작업은 push만 수행하며 배포 dispatch·큐 생성·실 PG/LLM/DB는 실행하지 않는다. 신규판매false·fulfillmentReadyfalse·정책불허·기존구매열람true 실행 확인.

## 2026-11-30 재개 정본 — 아래 이전 기록보다 우선

- 사용자 추가 승인: Toss 용량 CI 원인 수정·복구, 이후 네오 최신 main 통합·검증·푸시·worktree 정리. 운영 배포/신규 판매 off 유지.
- CI 복구 확인: `29c6779a4ddabb2a59689cfad71e151731240942`의 https://github.com/rei1237/codedestiny/actions/runs/46321009450 전체 성공(critical/Toss 포함). 후속 문서 `01124de4db5570491454e0b7c2b0d0151a954477`도 https://github.com/rei1237/codedestiny/actions/runs/46321579657 성공. 그 뒤 뷰티 문서만 추가된 `9b20e0675e1af414aff80509000dfda8b0c22943`까지 통합했다.
- 현재 네오 코드 HEAD `80d83969b9805f608d4ba6de01fba144ddb6e36d` (원격 미전달). `e193c56b31` 최신 main merge, `9557abdfb6` CI 가드 추가 merge, `f832785f46` 파일 끝 공백만 제거, `4796e10bae` 공통 전달 계약 등록, `80d83969b9` 결제 CI 트리거 등록.
- 충돌: 홈 picker/가격 registry의 양쪽 import·네오 카드/기존 뷰티 판매 조건을 보존했다. 주문 자동 병합은 양쪽 검증/returnPath를 확인했다. 사이트맵은 최신 원장을 기준으로 정본 생성기를 돌려 해결했다. 공개 후기의 네오 제외도 유지했다.
- 통합 targeted: Node58/58, Jest7 suites102/102 통과. 네오 명리/입력/동의/삭제/analytics, 결제/자녀 고정/복구, 기존 뷰티 checkout, 공개 후기 경계를 포함한다.
- Toss 작업 `a2911e0b2c`는 이미 main에 전달됨. 초기 CI의 숙요 화면 검사 경합은 `414d8128da`로 별도 수정하여 네오에 포함했다. 실제 화면·애니메이션은 그대로, DOM에서 제거된 장식 이미지 노드를 다시 읽지 않도록 검증 스냅샷을 원자적으로 얻는다. 로컬 동일 실패 재현 후 4너비·27숙·25글 브라우저 검사 통과.
- Toss worktree 공식 critical 완료: Node6053/6053, Jest513 suites8950 tests 통과/기존skip1, 결제78검사·lint·typecheck·정책·Worker dry-run 통과. 세부는 Toss handoff.
- 현재 네오 공식 검사: `npm run check:fast -- --base=9b20e0675e1af414aff80509000dfda8b0c22943 --committed-head`, **exec session78134**, `.tmp/neo-final-check.log`. 이전 session81756/12015는 각각 공통 LLM 전달 계약 누락/결제 CI paths 누락을 잡아 종료됐다. 별도 수정 후 동일 계획 실행 중이다. 제품 결제/생성 정책은 변경하지 않았다.
- 공통 전달 계약은 네오의 실제 bounded retry/cancel/cron·공용 환급3경로를 등록했다. 기존7일 정책·known gap으로 위장하지 않고 근거10개 삭제 변이를 모두 거부한다. 가드 통과, Jest2 suites76/76, 경로 트리거 self-test34/34 통과. 상세 FULFILLMENT.md.
- 통합 Toss `npm run build --prefix apps/toss` **exit0**: AIT85654877 bytes, expanded98845278 bytes, source2045, limit100000000. Windows 경로 경고2044개는 기존대로이며 디바이스/실배포 검증 아님. session49559 종료.
- 정리: Toss worktree를 먼저 제거하고 네오를 나중에 제거한다. **두 worktree 모두 `apps/toss/node_modules` junction을 root 설치본으로 만들었다.** 공통 제거기는 중첩 junction을 처리하지 않으므로 정확한 절대경로·LinkType 확인 후 junction 자체만 먼저 해제한다. root node_modules는 공통 제거기가 처리한다. `.tmp`/숙요 검사 `.impeccable/basic-fortune/house`도 자기 산출물이다.
- 원래 main checkout의 타 세션 dirty 변경은 보존한다. 다른 세션의 배포 기록이 main 문서에 있어도 이 작업은 배포를 실행하지 않으며, 네오 판매 false/fulfillmentReady false/정책 draft를 유지한다.

## 이전 구현 기록 (2026-11-29)

## 첫 행동

`docs/neo-education/IMPLEMENTATION_STATUS.md`와 이 문서를 읽는다. 아래 격리 worktree에서 진행한다. 원래 main은 타 세션 dirty·diverged 상태이므로 reset/stash/checkout하지 않는다. 최신 원격 CI가 실패하면 그 위에 새 push를 쌓지 않는 저장소 규칙을 따른다.

## 지금 상태

- 작업 디렉터리: `D:\Development\code-destiny\.worktrees\neo-education-20261129-210233`
- 브랜치: `wt/neo-education-20261129-210233`
- 마지막 코드 커밋: `495fe99444` (생성·복구 점검 등록). 구현 `a554a0f036`, 결제/후기/회귀 보완 `abad81a075`. 문서 정리 커밋이 뒤따른다. 모두 미전달.
- 기반: `036a7d4073221650a5b485678860253e4abb61c5`
- 2026-11-29 확인 origin/main: `f84d74f960c728c80791ea0a46fced2b359f47bd`
- 위 원격 커밋의 CI 실패: https://github.com/rei1237/codedestiny/actions/runs/46263478647
- 실패 단계: Critical checks / Verify Toss miniapp and offline platform contracts. expanded bundle 110116205 bytes > 100000000. 이번 미전달 네오 변경과 무관한 기존 main 실패. 범위 밖 수선·게이트 완화·강제 push 하지 않는다.
- 원격 뷰티 작업은 아직 이 worktree에 통합하지 않았다. main이 회복되면 picker/worker payments orders/paid registry/사이트맵 변경을 양쪽 보존해 통합하고 정본 생성기를 돌린다.

## 승인 상태

2026-11-29 사용자 단계1~8 누적 구현 요청. 가격 원문: “이 기능은 3만원으로 책정한다.” 가격 30000KRW를 중앙 설정에 반영했다. 기존 이용권·월정석·단건 결제 정책 유지. 원본 참조 imagegen으로 5용도 그림 제작 완료.

운영 배포, 실 LLM, 실결제, 운영 DB 쓰기, 운영 환급은 승인되지 않았고 실행하지 않았다. 판매는 false, fulfillmentReady false, 부속정책 draft/effectiveAt null. 법정대리인/본인 확인 발급자·AI 계약/국가/학습 이용·보관기간·약관 공지 미확인을 임의 승인하지 않는다. 기존 구매 열람/복구/환급은 판매 off와 독립한다.

## 작업 규칙과 함정

- 공통 PG/원장/provider/YEONGNYANGI_QUEUE 재사용. neo 주문·lease/CAS·동의 fence는 독립 collection/route. 영냥이 requestId로 위장하지 않는다.
- 출생시간 미확인 시 시주·대운/세운 시기 사실을 만들지 않는다. 기존 승인 격국의 coreYongshin null·희신/기신 미평가를 유지한다.
- 부모 결제/프로필소유/User.guardianConsent/체크박스는 자녀 동의 증거가 아니다. 새 생일 저장/개인화 구매 fail-closed.
- 기존 결과는 저장·접근 가능 뒤 완료. 생성 시작=환급 불가 아님. 원 PG/월정석/이용권 증빙으로 멱등 취소·복원. 탈퇴 전 미결정산은 child 원문부터 지우고 최소 거래 owner만 보존한다.
- 전체 Node 초기6106 중6092pass/14fail. 신규 카드 다국어11/broadselector2 수정후 관련3suite13/13; 보관함 displayregistry수정후7/7. analytics추가5/5·기존57/57통과.
- 전체 Jest509suites통과/7실패/1skip,8930tests통과/61실패/1skip. 실패는 판매off제품을 일반판매fixture로 선택한5suite/후기분류1/전달분류1. 수정후 AppStore126/126,prepare20/20,관련5suite44/44,후기16/16,전달6/6. 실패전부재검증했고 전체를 재실행했다고 주장하지 않는다.
- official check:fast critical은 같은계획/mocknetworkguard로 중단점재개. 나머지 정책/인증/결제/복구/Worker빌드/encoding통과. 최초paid76/78실패2(freeze/profileguard)도 각각수정후통과. 마지막Worker변경후dry-runbuild/lint통과,최종TS변경후typecheck통과.
- 커밋트리 check:pre-push 통과. 원격통합후 다시필요. 상세 명령·실측은 IMPLEMENTATION_STATUS.md·FULFILLMENT.md·QA_VISUAL.md. 임시원시로그/캡처는 작업정리시삭제하므로 그 경로를 재개근거로 삼지 않는다.
- 새 외부 API/결제 검증은 mock. 사주+관심 데이터는 완전 익명이라고 주장하지 않는다.
- browser33 finish, 로컬 mock dev56096 종료/24518·24519 listen없음 확인. 임시자료 .tmp 정리. unpushed commit이 있는 worktree를 강제 삭제하지 않는다.

## 설계

`SYSTEM_ANALYSIS.md`: 실제 엔진/함수/재사용 범위. `DATA_PRIVACY_SPEC.md`, `POLICY_REVIEW.md`: 실제 처리와 남은 승인. `CURATION_AND_REPORT.md`:18분야/근거/8장스키마. `FULFILLMENT.md`:13경합/실패 시나리오. `ASSETS.md`:승인원본/생성본/WebP11개. `QA_VISUAL.md`:실제 desktop/mobile검수. 설정과 정책 정본은 lib/neo-education/product.mjs/policy.mjs.

- 입력3화면/6학령/부모관찰·아이표현·부모관심 분리. 다자녀 subject/receipt 고정.
- 구조·명식 digest·근거ID·승인 catalog/source·PII·독립 의미검증 후 저장. 예시는 isExample true로 유료저장불가.
- 기록은 /records/ 및 구매내역에서 전용리더 /neo-education/?orderId= 로 재열람. owner 재검사. 결과 analytics제외.
- 기존 약관·방침 효력일 유지, 신규 부속초안 링크만 추가. 동의발급기 미구현은 판매활성화조건.

## 단계

- [x] 기존 엔진/결제/프로필/캐릭터 분석 및 기본골격
- [x] 개인정보·선택형 입력, 철회/삭제/탈퇴정산 연결
- [x] 명리 구조·카탈로그·리포트 검증·생성 연결
- [x] 서버 결제·큐·복구·재시도·환급·통합 보관함
- [x] 승인 원본 기반 이미지·프리미엄 입력/결과/UI
- [x] 현행 법령 검토·미시행 부속정책·출시 차단조건
- [x] 실제 mock browser:1440/390 화면,360 키보드/overflow,다자녀,실패재시도/취소
- [x] 로컬 critical 검사/실패 targeted 재검증 및 결과기록 (기존 skip1 제외)
- [x] 검증변경 commit·커밋트리 pre-push
- [ ] 기존 main CI 복구 확인 후 최신 main통합·FFpush·CI1회확인
- [ ] 전달후 handoff done 및 자기 worktree 배수

## 바로 재개할 순서

1. 이 worktree에서 `git status --short`, `git fetch origin`, `gh run list --workflow pr-ci.yml --branch main -L 1 --json status,conclusion,headSha,url`로 1회 확인한다. 같은 실패를 폴링하지 않는다. 미복구라면 코드 변경 없이 기존 원인과 보존 상태를 알린다.
2. main이 정상일 때 `git merge --no-edit origin/main`으로 타 작업을 보존해 통합한다. 뷰티 변경과 충돌할 가능성이 있는 picker/결제orders/paid registry는 양쪽 의도를 유지한다. root main은 건드리지 않는다.
3. 관련 변경 검사와 정본 build-home-funnel/sync/sitemap을 필요한 범위에서 수행하고 commit한다. `npm run check:pre-push` 통과 후 `git push origin HEAD:main` (force금지). push는 배포가 아니다.
4. 최종 CI를1회 확인해 결과/진행중 URL을 보고한다. 자기 문서done처리 후 다른 checkout에서 `npm run worktree:remove -- D:\Development\code-destiny\.worktrees\neo-education-20261129-210233`로 정션을 안전하게 제거하고 배수한다. 원격에 없는 커밋이 있으면 강제 제거하지 않는다.
