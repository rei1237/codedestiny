# 신규 상품 부속정책 검토 · 2026-11-29

상태: **미시행 초안, 신규 수집·개인화·판매 차단 유지**. 공식 법령과 저장소 정책의 구현 검토이며 법률 검토의 완료·적법성 인증을 의미하지 않는다. 정본은 `lib/neo-education/policy.mjs`; 부속정책 버전은 `neo-education-supplement-2026-11-29-draft1`, 시행일은 `null`이다. 적용 대상은 `neo-education-career` 하나다. 기존 이용권·월정석·단건 결제 정책이나 기존 구매에 소급 적용하지 않는다.

## 공식 법령 대조

2026-11-29에 국가법령정보센터의 **현재 시행본**을 확인했다. AI기본법의 2027-04-21 시행 예정 개정본은 현행 근거로 사용하지 않았다.

| 근거 | 확인 내용 | 신규 상품에 적용한 판단 |
|---|---|---|
| [개인정보 보호법 22조의2](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029331669), 2026-09-11 시행 | 동의가 필요한 만 14세 미만 정보 처리에는 법정대리인 동의와 확인, 아동이 이해할 수 있는 고지가 필요하다. | 구매자의 체크박스나 ProfileCard 소유권으로 대체하지 않는다. 법정대리 확인 기록 없는 개인화를 막는다. |
| [개인정보 보호법 28조의8](https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1020398611), 2026-09-11 시행 | 국외 이전에는 법에서 정한 근거가 필요하다. 별도 동의 시 이전 항목, 국가·시기·방법, 수령자·연락처, 목적·기간, 거부 절차·효과를 사전 고지한다. 계약 이행상 위탁·보관 등 다른 근거의 적용 요건도 구분한다. | 부모와 회사의 계약이 자녀 정보의 모든 국외 이전을 포괄한다고 가정하지 않는다. 실제 계약·이전 범위 확인 전 차단한다. 명식을 만들었다는 이유로 익명정보로 간주하지 않는다. |
| [민법 4조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029560047), [5조](https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1026990807), 2026-03-17 시행 | 성년은 19세이며 미성년자의 법률행위에는 동의·취소 관련 규정과 예외가 있다. | 상품 구매자를 확인된 성인으로 제한하는 운영 설계. 14세 이상 회원가입 확인은 성인 구매자 확인이 아니다. 자녀 정보 동의와 구매계약 능력을 별개로 다룬다. |
| [AI기본법 2조·33조 현행본](https://www.law.go.kr/LSW/lsInfoR.do?ancYnChk=0&chrClsCd=010202&efYd=20260721&lsiSeq=282791), 2026-07-21 시행 | 고영향 AI 정의에는 교육 영역 학생 평가 등이 포함되며 사전 해당성 검토가 필요하다. | 문화·일반 탐색 콘텐츠로 한정하고 지능·학생평가·선발·합격 판단을 금지한다. 문구만으로 고영향 해당성 검토가 끝났다고 보지 않는다. 실제 기능·사용처를 확인한 검토 기록이 판매 선행 조건이다. |
| [AI기본법 31조](https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1031810723), 2026-07-21 시행 | 해당 AI 기반 서비스의 사전 고지와 생성형 AI 결과 표시, 실제와 구별하기 어려운 생성 매체에 대한 표시를 정한다. | 상품·신청 전 AI 사용 고지, 결과·PDF AI 생성 표시, 네오 이미지가 AI 제작 일러스트임을 알리는 UI에 같은 문구 정본을 사용한다. |
| [전자상거래법 17·18조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1031805833), 2026-07-21 시행 | 통상 7일 기산 규칙과 예외, 디지털콘텐츠 제공 개시·미제공 가분 부분, 사전 표시·시험사용 등 요건을 구분한다. 표시·계약 불일치에는 공급일부터 3개월, 인지일부터 30일 규칙이 적용된다. 적법한 철회에 따른 환급 기한은 해당 법정 기산일에서 3영업일이다. | 서버 생성 시작 자체를 제공 완료나 철회 자동 제한으로 만들지 않는다. 결과 접근 가능 전 취소를 제공하고 이후 정당한 청약철회·오류·미제공·불이행 권리를 보존한다. 내부 확인 지연으로 법정 기산점을 임의로 늦추지 않는다. |
| [표시광고법 3조](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029943743), 2025-01-21 시행 | 소비자를 오인시키는 부당한 표시·광고를 제한한다. | 성적·합격·수익·진로 적합도 보장, 과학적 진단처럼 보이는 사주 점수, 공인기관 추천을 가장하는 표현을 쓰지 않는다. 가격과 실제 제공 상태를 명확히 표시한다. |

## 기존 정책과 코드에서 확인한 차이

| 실제 정본 | 확인한 내용 | 이번 변경과 남은 일 |
|---|---|---|
| `app/terms-of-service/TermsContent.jsx` 시행 2026-11-05, §5 | 만 14세 미만 회원가입·서비스 이용을 허용하지 않는다. | 원조항 유지. 성인 구매자와 아동 정보주체 구분 및 자녀 정보 처리 근거를 다룬 **신규상품 예외 개정안** 검토 전 판매 차단. |
| 같은 파일 §9~11 | 오락·참고 정보의 한계, 불가항력, 책임 제한. | 신규 부속 초안에 오류 가능성과 전문 상담 한계, 법정 책임 배제 불가를 명시. AI라는 이유로 전면 면책하지 않는다. |
| 같은 파일 §12 및 `lib/legal/refund-policy-rows.js` | 결제 확인 즉시 제공, 생성·PDF 등 제공 시작 시 철회 제한 가능 문구. 7일·3개월/30일·3영업일 안내. | 신규 상품은 queued/generating/available/viewed를 구분하므로 별도 제공시점·철회 안내 필요. 공통 정책을 소급 개정하거나 생성 시작으로 취소 버튼을 닫지 않는다. |
| `app/privacy-policy/PrivacyPolicyContent.jsx` 시행 2026-11-28, §8 | 아동 대상으로 하지 않으며 14세 미만 정보 수집 확인 시 삭제 안내. | 원조항 유지. 현행 방침이 자녀 분석을 허용한다는 표시는 하지 않는다. 부속 초안 링크와 신규 수집·판매 미개시 안내만 추가했다. |
| 같은 파일 §5~7 | Google LLC Gemini, Cloudflare Workers AI 및 호스팅, MongoDB 등 국외 처리 고지, 목적·위탁 종료까지 보관 등 일반 문구, 열람·철회·삭제 경로. | 업체 이름이 기존 정책에 있다는 사실만으로 이 상품의 미성년 데이터 계약·국가·학습 이용·정확한 기간이 확인된 것은 아니다. 상품별 실계약 대조 필요. |
| `worker/payments/policy-versions.js` | 주문 당시 게시 버전과 사용자가 보낸 환급 체크 여부 기록은 구별된다. | 기존 버전 필드는 자녀 동의 증빙이 아니다. 신규 주문에 상품 부속정책 버전·자녀 receipt revision을 별도 보존할 것. |

실제 정책 페이지에는 `판매 준비 중`, `미시행 초안`, `기존 조건 변경 없음` 문단과 `/neo-education/policy/` 링크만 추가했다. 시행일·가입동의 버전·공통 환급 기간은 변경하지 않았다. 이는 계약조건 변경 공고나 동의 발급이 아니다.

## 시행 전 개정안 비교 — 아직 적용하지 않음

| 조항 | 현재 요지 | 검토할 개정안 요지 |
|---|---|---|
| 약관 §5 | 14세 미만 서비스 이용 금지 | 직접 가입·이용 제한은 유지하되, 성인 구매자가 이용하는 해당 상품에서 별도 정보주체인 자녀 정보를 처리하는 조건·연령별 근거·법정대리 확인을 명시한다. 확인 인프라가 없으면 허용하지 않는다. |
| 약관 §12 | 모든 유료 서비스 결제 확인 즉시 제공; 생성 시작 후 제한 가능 | 이 상품은 결제 검증→생성→검증·저장→접근 가능이 별개다. 접근 가능 전 취소, 이후 법정 예외·미제공·불이행 권리를 명시한다. 일반 상품의 기존 제공 구조는 유지한다. |
| 개인정보 §2·§8 | 일반 운세 입력, 아동 대상 아님·확인시 삭제 | 이 상품의 성인 구매자·자녀 구분, 최소수집 항목, 6학령 선택항목의 선택성, 연령별 동의 근거, 원본정보를 제외한 AI 전송 항목을 별도 표에 추가한다. |
| 개인정보 §5·§6 | 업체별 일반 이전·보관 고지 | 계약으로 확인한 실제 처리국가, 수탁/재수탁 범위, 학습 이용, 연락처, 전송 시점·방법, 업체별 및 서비스별 보관기간·삭제 예외를 구체화한다. 미확인 값을 채워 넣지 않는다. |
| 정책 변경 안내 | 공통 변경·시행 안내 | 발효일, 고지 및 필요한 새 동의, 기존 구매 버전과 비소급 원칙을 함께 확정한다. 소급 면책·철회권 축소를 하지 않는다. |

## 판매 전 확인이 남은 실제 계약 정보

`neoEducationPolicyActivation()`은 초안 상태와 아래 모든 미확인 항목을 차단 사유로 반환한다. 브라우저가 `approved: true`를 보내거나 환경 플래그 하나를 켜도 이 함수를 바꾸지 못한다.

- 자녀별 동의 근거를 발급·검증할 실제 제공자, 법정대리 확인 방식, 14~18세 및 성인 자녀 본인 동의 방식. 발급 공개 API는 없음.
- Google/Cloudflare 등 실제 상품 경로의 계약 법인·처리국가·재수탁자·연락처·데이터 사용 목적. 기존 provider 코드 존재와 계약 승인을 구분한다.
- 프롬프트·출력의 모델 학습/서비스 개선 이용 여부, 유료/무료 계정 조건 차이, 안전성 로그·캐시·보존일, 삭제 요청 이행 증빙. “학습에 사용하지 않음”을 아직 약속하지 않는다.
- 국외 이전의 구체적인 적용 근거와 필요한 고지·동의, 계약 변경 시 재고지·동의 절차.
- 입력과 동의 증빙 보관기간, 구매 원문 보존, 적법한 삭제·철회 시 삭제 범위와 거래 증빙 분리, 백업·공유·캐시 처리. `null`은 무기한 동의가 아님.
- 실제 AI 고영향 해당성, 선발·평가 도구로 오용되지 않는 기능·고지 검토.
- 결과 제공·취소·환급 고지, 법정 기산점·처리 기한을 운영자가 지키는 절차, 테스트를 넘은 운영 환급·삭제 점검.

## 개인정보 구현 계약

`lib/neo-education/intake.mjs`는 6학령/6선택질문과 skip·unknown을 공유한다. `parentObservations`, `childExpressions`, `parentConcerns`를 분리하며 LLM에는 허용 enum만 투영한다. 다자녀는 `ProfileCard.profileId → NeoEducationSubject.subjectId` 불변 매핑과 별명으로 분리한다. 기존 이름은 목록에 보내지 않는다.

`privacy-models.js`는 subject, verification, consent 별도 저장 모델이다. `User.guardianConsent`는 읽지 않는다. 증빙 발급 인프라가 없으면 검증 레코드도 자동 생성하지 않는다. 확인 날짜·만료·소유자·자녀·버전·범위·연령대·원증빙 참조가 모두 맞아야 처리한다. 자녀 연령은 검증된 양력 생일과 한국 날짜로 계산하며 ProfileCard 음력 생일을 법적 연령으로 사용하지 않는다. 프로필 내용 변경은 fingerprint 불일치로 새 준비를 막는다.

`privacy-db.js`는 기존 `withPaymentDb` 어댑터를 재사용한다. 주문 변경과 같은 transaction 안에서 receipt `processingFence` CAS 쓰기를 수행해야 철회와 write conflict로 경합을 막을 수 있다. HTTP 준비 응답은 `serializeNeoEducationPreparation`만 사용한다.

철회는 receipt를 먼저 `revoked`로 바꾸고 revision을 증가시킨다. 늦은 생성 응답·재큐잉은 같은 receipt 검사로 막는다. 주문 중단·환급·삭제 후속 처리 실패 시에도 철회는 유지되며 `cleanupState: pending`이 남는다. 완료 콜백의 `{more:false}`가 명시돼야 cleanup 완료로 기록한다. `privacy-cleanup.js`의 `recoverNeoEducationPrivacy`는 한 번에 pending receipt 6개를 찾아 주문 정리를 이어가며 실패·부분 완료는 pending을 유지한다. root가 공통 cron에 export를 연결한다.

### 프로필 삭제·회원 탈퇴의 실제 연결

- `worker/routes/profile.js`는 `deleteNeoEducationProfileWithConsent`로 동일 transaction에서 자녀 receipt를 무효화하고 검증 원생일/확인증빙·별명, 해당 자녀 주문 input/result/lease를 제거한 뒤 ProfileCard를 삭제한다. 자녀 B는 자녀 A 삭제에 포함되지 않는다. 실패 시 전체 transaction이 rollback되어 카드와 동의가 갈라지지 않는다.
- `worker/routes/auth.js`는 인증·비밀번호·명시적 탈퇴 확인을 통과한 뒤 `prepareNeoEducationAccountWithdrawal`를 부른다. 자녀 데이터 처리중단·원문/프로필 삭제는 정산보다 먼저 수행한다. 기존 `payments.userId` 익명화와 PointHistory 삭제가 네오 환급 원증빙을 없애지 않도록 미결 주문·PG 확인·환급 및 pending cleanup이 남아 있으면 `ACCOUNT_SETTLEMENT_PENDING`(409), 구매내역·`/contact/` 안내를 반환한다. 이 시점에는 계정이 아직 탈퇴 완료된 것이 아니며 세션·결제 증빙을 보존한다.
- 원 PG 결제 확인 중인 행과 공통 `revivableClosedOrderFilter()`의 만료/클라이언트 추정 취소 행도 미결로 본다. 로컬 취소를 PG 취소 증빙으로 오인하지 않는다. 다른 상품의 미결 처리 규칙은 바꾸지 않는다.
- 정산 후 재요청 시 `completeNeoEducationAccountWithdrawal`가 **User 익명화와 같은 transaction**에서 미결 상태를 다시 확인하고 subject/ProfileCard를 정리한다. 네오 거래 정리 완료 전에는 원장 소유 참조를 임의 사본으로 바꾸거나 삭제하지 않는다. 자동 환급이 불가능한 건은 운영 수동 검토가 필요하며 고객에게 정산 상태·문의 경로를 제공한다.
- 삭제에 남는 receipt/subject tombstone은 늦은 큐 작업을 막는 owner/subject/receipt 참조와 상태·revision이며, 검증 원생일과 provider 증빙 참조는 삭제한다. 입력·결과를 법정 거래 증빙처럼 통째로 보존하지 않는다.

API: `GET /api/neo-education/intake/profiles`는 별명·프로필 참조·권한 상태만 반환한다. `POST .../profiles`는 확인된 기존 subject 별명 변경만 지원하고 신규 생일 입력 저장은 허용하지 않는다. `POST .../prepare`는 최소 입력·동의·보관정책을 확인한다. `POST .../consent/revoke`는 자기 소유 receipt만 처리한다. 모두 인증·비공개 캐시·noindex 경계다.

## 검증

외부 네트워크·운영 DB·실 LLM·실결제는 사용하지 않는다. `node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/saju/neo-education-privacy.test.mjs`에서 연령 경계, 잘못된 자녀/소유자/범위/만료/확인란, 철회와 늦은 쓰기, 원정보 응답 누출, 정책 미시행 차단을 확인한다. 실제 동의 발급·신원확인·국외이전 계약·운영 삭제와 환급은 미검증이다. 전체 check:fast와 UI 시각 검수는 root가 통합 단계에서 실행한다.

실행 결과: **16개 통과, 실패 0**. `node --check worker/neo-education/intake-routes.js`, `node --check worker/neo-education/privacy-db.js` 통과. `git diff --check` 공백 오류 없음(워크트리 fsmonitor 경고와 타 파일 CRLF 알림은 별도). 개별 팀원은 공유 체크아웃 commit/push를 하지 않고 root가 검증된 단위로 전달한다.

삭제 통합 후 추가 검증: 개인정보 테스트와 `__tests__/saju/neo-education-privacy-cleanup.test.mjs`를 함께 실행하여 **24/24 통과**. `npm run test:jest -- --runInBand __tests__/worker/auth.withdraw.test.js __tests__/worker/profile-moonstone-roundtrip.test.js`는 **2 suites / 43 tests 통과**. 프로필 삭제 실패 rollback, 형제 분리, 탈퇴 미결 정산의 원문 삭제·원증빙 보존, 최종 익명화 재검사, pending PG 및 만료된 주문의 늦은 확인, cleanup 부분 실패 재처리를 mock으로 확인했다. 실제 운영 삭제·PG 환급은 실행하지 않았다.
