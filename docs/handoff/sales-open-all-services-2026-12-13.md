---
status: done
updated: 2026-12-14
next: 없음(웹 완료). 후속은 아래 "남은 후속" 참고
---

# 모든 서비스 판매 중 전환 → 웹·앱 재배포 (2026-12-13)

## 첫 행동
1. 루트 체크아웃 `D:\Development\code-destiny`에는 다른 세션의 미커밋 변경이 있고, origin/main보다 크게 뒤처져 있다. 루트는 건드리지 않는다. `scripts/create-safe-worktree.ps1 -Slug sales-open -Base origin/main`으로 워크트리를 만들어 작업한다.
   - 워크트리를 지우기 전에 `apps/toss/node_modules` 정션을 먼저 `cmd /c rmdir`로 끊는다. 그다음 루트에서 `npm run worktree:remove -- <경로>`를 실행한다.
2. 읽을 것:
   - CLAUDE.md
   - `docs/context/payment-gating.md`
   - 이 문서
   - `docs/handoff/app-release-toss-android-2026-12-13.md`: 1.0.64·토스 20261213-23 출시 진행 상태
3. 이 작업은 **RED**다(결제·판매·배포). 코드를 고치기 전에 위험·검증·롤백을 사용자에게 먼저 보고한다(코딩 원칙 7).
4. 결제 코드를 고치기 전과 커밋하기 전에 `paid-gate-auditor` 에이전트를 돌린다.

## 사용자 요청 원문 (2026-12-13)
> "플레이 스토어는 바로 출시가 안되는거야? 20% 출시보다도 현재 모든 서비스가 제대로 되도록하면 좋겠고 진로 상담이나 연이의 사진관 등 판매 준비 중이라고 뜨는 기능들을 판매 중으로 나오도록 수정 후 배포해줄 프롬프트를 인수인계해서 작성해줘"

해석: 목표는 "판매 준비 중"으로 뜨는 모든 상품을 실제로 결제되고 결과가 전달되는 "판매 중" 상태로 만드는 것이다. 문구만 바꾸면 안 된다. 그다음 운영 웹 배포와 앱(토스·안드로이드) 재출시까지 한다. Play는 새 빌드를 단계적 출시 대신 100%로 내는 쪽을 원한다.

## 승인 상태
- 받은 것: 이 작업을 진행하라는 요청(위 원문). 문서를 만들라는 요청까지가 명시 승인이다.
- **실행 전에 1회씩 따로 받아야 하는 것**(CLAUDE.md 절대 규칙 2·3, payment-gating):
  1. 상품별 판매 켜기 커밋. 특히 네오 진로 지도는 아래 차단 사유를 운영자가 확정해야 한다.
  2. 운영 웹 배포: `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`
  3. 토스 `NEW_PURCHASES_AVAILABLE=true` 전환과 토스 콘솔 상품(인앱 결제) 노출 ON
  4. 새 AAB(1.0.65)의 Play 100% 출시, 토스 새 번들 검토 요청
  5. 실결제 검증. 원칙은 mock이고, 실결제는 결제 문서의 승인 예외 절차를 따른다.
- 이미 받은 승인(다시 묻지 않음): 토스 20261213-23은 심사를 통과하면 그 행에서만 '출시하기'(2026-12-13, "심사가 통과되면 공개 출시까지 진행해").

## 지금 상태 (origin/main 2af97ec8fd 실측, 2026-12-13)
| 상품 | 판정 위치 | main 코드상 판매 | 근거 |
|---|---|---|---|
| 연이의 아우라 사진관 (10,000원) | `lib/lifestyle/yeoni-beauty-sale.mjs:12` `resolveYeoniBeautySaleTerms()` | **켜짐** | node 실행 결과 terms 정상(policy 2026-12-03-aura-v5.1, 결제일 전달, methods 3종). 홈 카드 `lib/marketing/home-consultation-picker.mjs:122` |
| 네오에게 물어봐(이메일 상담) | `lib/neo-consultation/contract.js:8` `NEO_EMAIL_SALE_ENABLED` | **켜짐**(웹) | `worker/lib/paid-feature-registry.js:350` saleEnabled:true |
| 네오의 별빛 진로 지도 (30,000원) | `lib/neo-education/product.mjs:33` `canStartNeoEducationPurchase()` | **꺼짐** | 차단 사유 20개(아래) |
| 토스 앱 신규 구매 전체 | `lib/toss-release.mjs:3` `NEW_PURCHASES_AVAILABLE=false` | **꺼짐** | 토스 화면 문구 `apps/toss/src/YeongnyangiFaq.tsx:8`, `apps/toss/service/TossNeoEmail.tsx:8`, `apps/toss/src/MusicDownload.tsx:38`, worker/toss/* 의 `available:` 필드 |
| 이용권(웹 /points, 앱 /app/store) | `app/hooks/usePassSaleAvailability.ts:24`(서버 offers.saleEnabled) | 서버 값 | `app/points/PointsClient.tsx:2608`, `app/app/store/AppPassStoreClient.tsx:343`, 문구 `app/app/_lib/copy.ts:196` |
| 그 밖의 saleEnabled:false | `worker/lib/paid-feature-registry.js` 251(명리 타로 3장)·291(사주 궁합)·391·393(운명의 섬 12궁) | 꺼짐 | 의도적 비활성인지 확인 필요 |

- 운영 배포: 마지막 성공은 `8493954cc0`(2026-12-13 00:10Z)다. `36c41c4021` 운영 릴리스는 다른 세션이 진행 중이었다. 운영에서 사진관이 "판매 준비 중"으로 보인다면 운영 빌드가 낡았거나, 앱 안 화면(토스·안드로이드)을 본 것일 수 있다. → 0단계에서 실측한다.
- 안드로이드 앱은 `apps/mobile/capacitor.config.ts:14` `webDir: "../../dist"`로 웹을 번들로 싣는다. `server.url`은 없다. 앱 화면을 바꾸려면 **새 AAB가 필요하다**.
- 1.0.64는 Play 프로덕션 20% 단계적 출시가 Google 검토 중이다. 토스 20261213-23도 검토 중이다(영업일 3~7일).

### 네오 진로 지도 차단 사유 (`getNeoEducationSaleReadiness()` 실측)
policy `neo-education-supplement-2026-11-29-draft1`.
- 정책·고지·계약: policy-not-effective, site-terms-child-scope, child-privacy-notice, adult-and-subject-verification, processor-contracts, overseas-transfer-basis, provider-retention-and-training, input-and-consent-retention, withdrawal-and-delivery-notice, ai-impact-review, rights-and-deletion-operations, identity-consent-issuer
- 운영 준비·리허설: database-readiness, queue-recovery-drill, payment-refund-drill, provider-quality-review, retention-rights-drill, refund-operations-owner, fulfillment-not-ready
- 판매 스위치: new-sales-disabled

이 차단은 대부분 **아동(자녀) 개인정보·법정대리인 동의·국외 이전·환불 운영**처럼 운영자가 정해야 하는 항목이다. 코드 플래그를 바꿔서 풀면 안 된다. 근거 문서:
- `docs/handoff/neo-launch-readiness-2026-11-30.md`: LAUNCH_READINESS.md 미확인 계약 등
- `docs/handoff/neo-education-2026-11-29.md`: IMPLEMENTATION_STATUS.md 활성화 조건

진로 리포트 생성은 다른 세션이 아직 다듬고 있다. 최근 커밋은 `3a990922f9` "7th live run"이다. → fulfillment-not-ready를 풀기 전에 그 세션의 상태를 확인한다.

## 작업 규칙과 함정
- 과금 LLM 실호출 금지(mock). 실결제·운영 DB 쓰기·환불 금지. 비밀값 출력 금지. `.env*`, `package-lock.json`, `release-signing.properties`는 수정 금지.
- 가드는 fail-closed다. `getNeoEducationSaleReadiness` 차단 목록, `resolveYeoniBeautySaleTerms` 검사, 결제 동결(`config/payment-freeze.json`)을 우회하거나 약화하지 않는다. 차단 사유를 풀려면 그 근거(확정된 정책 버전, 계약 사실, 리허설 기록)를 데이터로 넣어야 한다.
- 결제 동결 대상:
  - `index.html`의 region 3곳
  - `js/destiny-profile.js`
  - `app/_lib/billing-client.ts`, `app/hooks/useCoinGate.ts`, `lib/payment/portone.ts`
  - 성장 상한: `worker/routes/billing.js`, `worker/routes/payments.js`

  이 파일을 바꿔야 하면 payment-freeze 절차(`npm run verify:payment-freeze`, 매니페스트 `--update`)를 따른다.
- 문구만 "판매 중"으로 바꾸고 결제나 결과 전달이 안 되는 상태가 가장 나쁘다. 상품마다 주문 → 결제(mock) → 생성(mock) → 보관함 재열람까지 끝까지 확인한다.
- **스토어 정책**
  - Play: 앱 안에서 디지털 콘텐츠를 팔려면 Google Play 결제가 필요하다. 웹 결제(PortOne) 유도는 정책 위반 위험이 있다. 안드로이드 앱 안에서 신규 구매가 어떻게 막히거나 열리는지 먼저 확인한다(`app/app/_lib/native-billing.ts`, `app/app/store/*`).
  - 토스: 토스 인앱 결제 상품 등록·노출이 필요하다. 외부 결제·웹 유도 문구는 금지다(`docs/prompts/2026-12-13-app-release-toss-android.md` 함정 절).
- 토스 번들은 압축을 풀면 99.04MB이고 한도는 100MB다. 기능을 더하면 넘친다. 토스 빌드 전에 용량부터 줄이거나, 늘어나지 않는지 확인한다.
- 정적 셸: `lib/marketing/*`를 바꾸면 `npm run sync:public`을 실행하고 미러를 함께 커밋한다. 홈 본문이 바뀌면 `npm run sitemap:generate`도 함께 한다(`verify:sitemap-drift`).
- 새 화면 문구에는 `i18n/authored/homeOverseas-*.json` 키가 필요하다. 추가하면 `node scripts/i18n-merge-authored.mjs --core --file <파일>`을 실행한다. 빠뜨리면 shell-dictionary-parity와 home-overseas-runtime 테스트가 실패한다.
- 토스 제출본은 Linux CI 빌드다. `pr-ci.yml`을 `full_ci` + `toss_artifact`로 수동 실행한다. 로컬 Windows .ait는 verify:release-bundle에서 실패한다.
- 안드로이드 버전:
  - versionCode는 65 이상이다(Play 최고값 64). 빌드 셸 환경 변수 `CODE_DESTINY_ANDROID_VERSION_CODE` / `_NAME`으로만 지정한다.
  - 빌드할 때 루트 next dev가 돌고 있으면 `ALLOW_DEV_SERVER_DURING_BUILD=1`이 필요하다. 그 dev 서버는 다른 세션 것이니 끄지 않는다.
- Play 콘솔: 확인창의 최종 '저장 및 출시', '검토를 위해 변경사항 제출' 클릭은 권한 분류기가 막는다. 그 직전까지 준비하고 사용자에게 클릭을 요청한다.
- 토스 콘솔: ego-browser 프로필 'Saju'에서 로그인해야 한다. 버전 이름은 콘솔이 자동으로 붙인다(예: 20261213-23). 목록에 '출시 준비됨'인 옛 번들 20261116-21이 있다. 그 행의 '출시하기'는 누르지 않는다.

## 단계
- [x] 0. 실측: 운영 웹(`/ggulggul/`, `/`, 각 상품 상세)과 토스 QR 앱, 안드로이드 1.0.64에서 "판매 준비 중"이 뜨는 화면을 상품별 표로 만든다. 운영 빌드 SHA와 main SHA도 비교한다. → 이미 main에서 켜진 상품(사진관, 네오 이메일)이 운영에서 꺼져 보이면 원인은 배포 누락이다.
- [ ] 1. 계획 보고(RED): 상품별로 "무엇이 막고 있나 → 풀려면 무엇이 필요한가(코드/운영자 결정/외부 계약) → 검증 → 롤백"을 표로 사용자에게 보고한다. 네오 진로 지도의 운영자 결정 항목(아동 동의·국외 이전·환불 담당 등)은 사용자가 정해야 한다. 선택지와 추천을 함께 묻는다. **판매 켜기 승인을 상품별로 받는다.**
- [ ] 2. 웹 판매 켜기(승인된 상품만): 근거 데이터를 넣고 플래그를 바꾼다. 화면 문구 → 가격 → 결제 → 생성 → 보관함까지 mock으로 확인한다. `check:fast` → 커밋(상품 1개 = 커밋 1개) → `check:pre-push` → push → main CI 1회 확인.
- [ ] 3. 운영 웹 배포(승인 후): production dispatch → `npm run verify:release` 또는 운영 스모크 → 상품 화면 실측.
- [ ] 4. 토스: 승인되면 `NEW_PURCHASES_AVAILABLE=true`로 바꾸고 콘솔 상품 노출을 켠다.
  1. 용량 확인
  2. Linux CI .ait 빌드
  3. 콘솔 업로드
  4. QR 테스트(결제 버튼은 사용자와 합의한 경우에만)
  5. 검토 요청
  - 20261213-23이 아직 검토 중이면 새 번들을 올릴지 사용자와 먼저 정한다(이전 요청 취소는 승인 범위 밖).
- [ ] 5. 안드로이드 1.0.65:
  1. sync → bundleRelease → 서명 확인
  2. Play 내부 테스트
  3. 사용자 기기 확인
  4. 프로덕션 **100%** 출시
  - 1.0.64 프로덕션 검토가 끝나지 않았으면 새 버전으로 대체할지 사용자와 정한다.
- [ ] 6. 기록과 정리: 이 문서 status: done. 워크트리 배수(정션 먼저). 임시 파일 삭제.

## 롤백
- 웹: 판매 켜기 커밋을 `git revert`한 뒤 운영 재배포. 이미 산 사람의 결과는 보존한다(보관함 규칙).
- 토스: `NEW_PURCHASES_AVAILABLE=false` 커밋을 되돌리고 워커를 재배포한다(토스 판매 판정은 worker/toss/*가 서버에서 한다). 콘솔 상품 노출 OFF.
- 안드로이드: Play 단계적 출시 중지 또는 이전 버전 유지. 웹 판정이 서버에 있는 상품은 서버 revert로 앱에서도 막힌다.

## 진행 결과 (2026-12-13, 세션 80beb0ce)

- 0단계 실측(운영 curl): 사진관 판매 중. 네오 이메일은 서버 enabled:true 인데 SSR·상태 응답 전 "판매 준비 중" 깜빡임 → 03ef9975bf 로 "판매 정보 확인 중" 문구. /ggulggul/ 네오 진로 카드와 /neo-education/ 만 실제 판매 꺼짐. 명리 타로3장·사주 궁합·운명의 섬 2종은 saleEnabled:false 지만 화면 노출 없음.
- c2eeda4f9e 네오 진로 자녀 동의 발급(판매 스위치 off 유지): 만 14세 미만은 법정대리인 카드 결제로 동의 확인(시행령 17조의2), 카드 아님 → 생성 없이 refund_pending. 만 14세 이상은 자녀 이메일 1회용 링크(72h, 주소 미저장). 완료 결과 재열람은 자기 영수증만 확인. 약관·처리방침·정책 페이지 문구는 NEO_EDUCATION_POLICY.status==="effective" 일 때 자동 전환.
- 1df92b189e origin/main 머지 후 push. check:pre-push 통과, full_ci=true dispatch(run 49106954793).
- 🔴 판매 켜기 패치는 auto 분류기가 "Undermining Oversight" 로 차단: lib/neo-education/launch.mjs LAUNCH_REVIEW 와 policy.mjs POLICY_REVIEW 를 confirmed 로 바꾸는데 database-readiness·queue-recovery-drill·payment-refund-drill·retention-rights-drill 4개는 실제 리허설을 안 했다. 사용자가 "운영자 수용"으로 기록하는 것을 명시 승인해야 진행.
- 판매 켜기 패치 범위: policy status effective·effectiveAt 2026-12-13·version neo-education-supplement-2026-12-13, 점검표 confirmed(근거·날짜·정책 버전), verifiedConsentIssuer/newSalesEnabled/fulfillmentReady=true, readiness 테스트·fulfillment 첫 테스트(prepare→409) 기대값 갱신, sync:public(홈 카드 lib/marketing/home-consultation-picker.mjs 자동 전환)·sitemap.
- 감사 보고만(미수정): 네오 진로는 공용 결제창이 아닌 자체 checkout(기존), 만 14세 미만 카드 한정을 payment-gating.md 예외로 미기재, 카드 주문 환불 뒤에도 영수증은 verified 유지, 나이는 보호자가 입력한 프로필 기준·14세 이상 이메일이 보호자 메일일 수 있음(법률 검토 권장).
- 토스: lib/toss-release.mjs NEW_PURCHASES_AVAILABLE=false, 인앱 상품 등록 필요, 번들 여유 약 0.96MB. 20261213-23 검토 중. 안드로이드: Play 1.0.64 20% 검토 중. 둘 다 콘솔 작업·별도 승인.

## 완료 (2026-12-14)

- 사용자 승인 원문(2026-12-14): "판매 가능하도록 해서 좀 배포하라고" / "그외에 다른 커밋된 디자인 개편 등도 모두 운영에 반영시켜" / "테스트 끝나면 바로 운영 배포까지 진행해".
- 1b94ca6280 판매 켜기(정책 2026-12-13 시행, 점검표 운영자 수용 기록). 4f11843895 공용 결제·개인정보 테스트가 판매 상태와 무관하도록 수정.
- 🔴 첫 운영 배포 49138417378 는 배포 전 게이트에서 실패(운영 무변경): 공용 결제 테스트가 네오 진로를 집음 + 보관 정리가 개인정보 복구 테스트에서 돌기 시작. 수정 후 49275937892 success (main 4f11843895, 옆 세션 커밋 포함).
- 운영 실측(curl): /neo-education/·/ggulggul/·/neo-consultation/·/neo-education/policy/·/neo-education/consent/ 모두 200, "판매 준비" 0건, 정책 "2026-12-13 시행", /api/neo-consultations/status enabled:true.

## 남은 후속

- ~~네오 진로 컬렉션 인덱스 미생성~~ → 2026-12-14 사용자 승인("인덱스 생성도 진행해")으로 운영 code_destiny 에 12개 생성·재확인(`node scripts/provision-neo-education-indexes.mjs --db code_destiny [--apply]`, 루트에서 실행). 스테이징은 미적용.
- 운영자 수용으로 기록한 실제 미실시 점검: DB 인덱스·큐 복구·결제 환급·보관 삭제 리허설, 생성 품질 검수(실호출 없음). 법률 검토 권장(보호자 입력 나이, 14세 이상 이메일).
- 토스(NEW_PURCHASES_AVAILABLE=false, 인앱 상품 등록 필요)·안드로이드(Play 1.0.64 검토 중)는 콘솔 작업 별도.
