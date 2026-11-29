# 기존 시스템 분석 · 2026-11-29

전체 저장소 재분석 대신 ARCHITECTURE에서 관련 심볼·호출부를 추적했다. 아래는 파일에 존재하는 구현이다. 전통 해석의 과학적 타당성이나 모든 출생 사례의 명리 전문가 검증을 의미하지 않는다.

| 영역 | 실제 파일·함수 | 데이터와 재사용 판단 |
|---|---|---|
| 한국 만세력·명식 | `lib/korean-calendar/index.js` 공개 export, `natal.js` `calculateNatalSaju`, `resolveNatalInstant`; `core.js` 음양력·절기, `ganji.js` 간지 | `pillars`, `calculationMeta`. 실제 순간의 절입, 지역 평균시와 23시 일자 정책. 새 달력 구현 없이 재사용 |
| 기존 브라우저 엔진 | `js/saju-engine.js` `calcTenGod`; `worker/yeongnyangi/fortune/saju-runtime.mjs` 및 provenance JSON | 화면 런타임과 서버 분석 연결. 생성 파일 직접 수정 금지 |
| 지장간·십성 | `lib/saju/myeongri-tables.js` `ZHI_HIDE_GAN`, `SHI_SHEN`; `worker/lib/life-book-ai-saju.js` `tenGodFor`, `buildHiddenStemDetails`, `calculateLifeBookAiSaju` | `pillarDetails`, `tenGods`, `tenGodsByPillar`. 지장간과 겉 글자의 오행 수를 혼합하지 않음 |
| 월령·통근·오행 강약 | `lib/saju/natal-core/index.mjs` `analyzeNatalCore`; `strength.mjs`, `gyeokguk.mjs` | `monthStructure`, `roots`, `strength`, `counts`. 수량만으로 강약/직업 결정 금지 |
| 격국 | `worker/lib/saju-gyeokguk.js` `natalCoreFromPillarRows`, `buildGyeokgukAnalysis`; `lib/saju/gyeokguk-authority.mjs` `projectApprovedGyeokguk` | `gyeokgukAnalysis.status`, `finalGyeokguk`, `judgmentReason`, 특수격 후보·보류. 신규 상품은 승인 프로필을 명시적으로 사용하며 기존 상품의 플래그를 변경하지 않음 |
| 용희신 | `worker/lib/saju-natal-analysis.js` `buildSajuNatalAnalysis`, `saju-yongshin-policy.js`; 승인 경로 `projectApprovedGyeokguk` | 레거시 억부+조후 해석과 승인 후보 투영을 구별. 승인 경로의 `coreYongshin: null`, `heesin: []`, `gisin: []`는 확정 판정 부재. 새 상품은 이를 미평가로 표시 |
| 조후·억부·통관·종격 | `lib/saju/natal-core/climate.mjs` `analyzeClimate`, `climateV2`; `index.mjs` `tonggwan`, `yongshinBreakdown`, `yongsinMethods`; `special.mjs` | 통관은 후보/보조축이며 최종 판정기가 아님. 종격은 조건·반대기운·시주 불확실성에 따라 후보/보류. 승인 프로필의 양신성상·가화·종세는 `unassessedSpecials` |
| 합충형파해 | `worker/lib/life-book-ai-saju.js` `buildNatalInteractions`, `buildLuckNatalInteractions`; `lib/saju/natal-core/relations.mjs`, `stem-pairs.mjs` | 관계 규칙 산출과 합화의 확정은 다름. 승인 분석의 모든 확장 시기/도충 항목이 완성된 것은 아님 |
| 신살 | `worker/lib/saju-shinsal.js` `buildLoveShinsal`; `lib/saju/sinsal-rules.mjs` | 기존 화면/영냥이에서 사용. 이름처럼 연애 축도 포함하며 학업 전용 신살 검수는 없음. 신규 context의 학업 근거에 무비판적으로 복사하지 않음 |
| 대운 | `lib/korean-calendar/daeun.js` `daeun`, `DAEUN_POLICY_VERSION`; `life-book-ai-saju.js` 내부 `buildMajorLuck`; `worker/yeongnyangi/fortune/saju/major-luck.ts` `withDatedMajorLuck` | 원 엔진 세는 나이/연도 묶음과 교운일·만 나이 투영 구별. 신규는 `calculateScreenSaju`를 통해 dated currentCycle 재사용 |
| 세운·월운 | `worker/yeongnyangi/fortune/saju/runtime.ts` `calculateScreenSaju`; `sexagenary-year.ts` `sexagenaryYearAt`; `lib/korean-calendar/index.js` `nodeTerms` | 입춘 전에는 전년도 세운, 세운 10년, 절입 기반 월운. 현재 월 이전 절입 유지. 시기 근거는 생활 전략용, 성적/시험 확률로 변환 금지 |
| 명리 컨텍스트 | `worker/yeongnyangi/fortune/saju/index.ts` `saju.calculate`; `shared/domain.ts` `context`, `domain` | 사실 배열 `{id,label,value}`, limitations, engineVersion. 기존 도메인에는 연애/건강 등 불필요한 축도 있어 신규 adapter는 계산 런타임에서 필요한 필드만 투영 |
| 프로필 | `js/destiny-profile.js`; `worker/routes/profile.js`, `profile-list.js`, `yeongnyangi-profiles.js`; `worker/lib/models.js` `ProfileCard` | `userId`, `profileId`, `birth.{year,month,day,hour,minute,timeUnknown,calType}`, location. 영냥이 `service.ts` `prepareFortune`는 `ProfileCard.findOne({userId,profileId})` 및 내부 `birthFromProfile` 사용 |
| 상품 등록 | `worker/lib/paid-feature-registry.js` `FEATURE_KEY_PRICE_TABLE`, `PER_USE_PAID_FEATURE_KEYS`; `worker/payments/catalog.js` `resolveProduct`; `js/core/service-registry.js`; `lib/saju/saju-service-catalog.mjs` | 가격과 결제 분류는 기존 정본에 등록. 화면 진입은 미구현이므로 공개 탐색 레지스트리에 죽은 링크를 추가하지 않음 |
| 네오 | `worker/yeongnyangi/prompts/persona/neo.ts`; `docs/context/design-canon.md`, `content-assets.md`; `lib/marketing/consultation-discovery.mjs` | LLM 본문은 짧고 정돈된 존댓말, 모욕/진단/확정 예언 금지. 인간형은 은발·푸른 눈 |
| LLM | `worker/yeongnyangi/service.ts` `prepareFortune`, `activateFortune`, `generateNextChapter`, `presentFortune`; `providers/code-destiny.ts` `CodeDestinyProvider`; `providers/chapter.ts` `validateChapter`; `providers/delivery.ts` `deliverChapter` | 기존 분석 snapshot·장 manifest·provider·장별 검증/교정. 생선 패키지 계약을 신규 상품으로 위장하지 말고 독립 장 계약 adapter를 붙일 계획 |
| 결제 검증·권한 | `worker/payments/index.js`; `orders.js` `createOrder`, `markOrderPaid`; `entitlements.js` `grantEntitlement`, `findOwnedEntitlement`; `worker/lib/portone.js` | 클라이언트 완료만으로 지급하지 않음. 독립 상품·사용자·주문·금액·최종 PG 상태 검증 후 저장된 권리 사용 |
| 영냥이 결제 결속 | `worker/yeongnyangi/payment-intent.js` `reconcileFortuneCheckout`, `claimFortunePayment`, `assertFortunePaymentIntent`; `repository.js` `attachPayment`, `findNonCashEvidence` | requestId와 payment/pass/moonstone 증빙 연결. 이 함수들의 영냥이 request/product 전제를 검토해 공통 인프라만 재사용 |
| 서버 생성·재시도 | `worker/yeongnyangi/queue.js` `enqueuePaidConsultation`, `enqueueConsultation`, `consumeConsultationQueue`; `repository.js` `claimChapter`, `finishChapter`, `failChapter`, `resumeRequest`; `retry.js` `retryFortune`; `recovery.js` `runYeongnyangiRecovery` | 장별 lease·checkpoint·재큐잉·시도 예산·정기 복구. 재시도는 증빙 재확인 후 같은 구매로 수행. 무제한 재시도를 약속하지 않음 |
| 환급 | `worker/yeongnyangi/terminal-refund.js` `reserveDeliveryRefund`, `settlePendingDeliveryRefund`, `settleDeliveryRefunds`; `orders.js` `claimRefund`, `settleRefund` | 현금/이용권/월정석 원 증빙별 멱등 복원. 새로운 환급 조건을 이 단계에서 확정하지 않음 |
| 보관함·구매 내역 | `worker/routes/records.js` `handleRecordRoutes`; `worker/lib/record-library.js` `listRecords`, `readRecord`, `ownerQuery`; `lib/records/service-registry.js`; `worker/routes/yeongnyangi.js` | 꿀꿀 `/records/`와 영냥이 `/yeongnyangi/library/` 분리. source/owner 조건을 갖춘 전용 신규 source를 후속 연결. 공통 결제 주문/Payment 증빙은 보관함 결과와 별개로 유지 |

## 승인 원본 이미지

- 원본: `D:\CodeDestiny-Build\네오 인간 프로필1.png` — `docs/context/content-assets.md`가 지정하며 `Test-Path`로 실재 확인.
- 웹 재사용 이미지: `public/images/home/illustrated/neo-human-240.webp` — 실재 확인, 현재 상담 탐색 마스터 이미지와 동일.
- 상품 매핑은 웹 이미지를 사용한다. 새 일러스트/외부 이미지 API 호출 없음. 원본 형태를 시각적으로 새로 검수하거나 수정한 단계는 아니다.

## 재사용 계획의 구체적 연결점

`검증한 소유 프로필 + 동의 증빙 → buildNeoEducationContext → 서버 주문 snapshot → PG/차감 증빙 결속 → YEONGNYANGI_QUEUE 전용 메시지 → 장별 provider/결과 검증 → 저장 → /records/ 전용 source`.

기존 `worker/yeoni-beauty/work.js`는 같은 큐에 별도 `beautyRequestId`를 보내고 저장 유료 행을 outbox로 사용하는 독립 상품 선례다. 이를 참고하되 뷰티 전용 모델/환급 조건을 복제하지 않는다. 신규 큐 분기·주문 모델·PG callback 연결·저장/복구/환급/보관함 통합은 이 단계의 구현 완료 항목이 아니다.
