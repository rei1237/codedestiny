# 3단계 출처 카탈로그와 결과 생성

기준일 2026-11-29 · 카탈로그 `yeoni-beauty-catalog-v1` · 결과 스키마 `2` · 상품과 입력 버전 `1`

## 카탈로그와 검토 범위

정본은 `lib/lifestyle/yeoni-beauty-catalog.mjs`다. 항목에는 고유 ID, 개별 버전, 유형, 제목·요약, 분류 근거, 사용 목적·제한·사용법, 출처와 확인일, 검토 상태·범위가 있다. 카탈로그 18개 중 공용 팩 검토 대기 1개를 제외한 17개는 표시한 범위의 공개 자료 또는 기존 서비스 연결을 확인했다.

| 유형 | 항목 ID | 확인한 범위 |
| --- | --- | --- |
| 일반 피부 관리 정보 | `morning-water`, `gentle-cleanse`, `familiar-moisturizer`, `day-protection`, `basic-homecare` | 아침 물 세안 선택지, 얼굴 세안 방법, 세안 후 보습, 외출 시 보호와 기존 제품 활용. [AAD · 간단한 피부 관리](https://www.aad.org/public/everyday-care/skin-care-basics/care/skin-care-budget) · [AAD · 세안](https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101) · [AAD · 사용 순서](https://www.aad.org/public/everyday-care/skin-care-basics/care/apply-skin-care-certain-order) |
| 일반 피부 관리 정보 | `new-product-introduction` | 한 번에 한 가지, 작은 부위에서 반응을 살피는 기간, 표시 확인과 중단 안내. 아침·저녁 얼굴 루틴은 확인 기간 동안 익숙한 제품으로 유지한다. [AAD · 새 제품의 소부위 확인](https://www.aad.org/public/everyday-care/skin-care-secrets/prevent-skin-problems/test-skin-care-products) · [AAD · 점진적 도입](https://www.aad.org/public/public-health/awareness-campaigns/national-healthy-skin-month) |
| 화장품 유형과 선택 기준 | `label-purpose`, `texture-light`, `texture-rich`, `fragrance-label`, `budget-first` | 사용 부위와 용도, 가벼운 로션과 풍부한 크림 설명, 향료 표시와 지출 기준. 사용감 선택으로 피부 타입을 해석하지 않는다. [AAD · 간단한 피부 관리](https://www.aad.org/public/everyday-care/skin-care-basics/care/skin-care-budget) · [AAD · 제형과 표시](https://www.aad.org/public/everyday-care/skin-care-basics/dry/dermatologists-tips-relieve-dry-skin) · [CeraVe 미국 · 제형 비교](https://www.cerave.com/skincare/moisturizers/moisturizing-cream) |
| 공식 정보가 확인된 완제품 | `cerave-us-moisturizing-cream` | 미국 제조사 안내의 얼굴·몸 사용, 사용감, 향료 표시와 사용법. 국내 유통·판매가·지역별 제품 표시의 일치 여부는 미확인이다. [CeraVe 미국 · Moisturizing Cream](https://www.cerave.com/skincare/moisturizers/moisturizing-cream) |
| 공용 팩·홈케어 레시피 | `diy-review-pending` | 얼굴 적용 조건과 검토 증빙 미확인. 제공 후보는 0개이며 기본 홈케어를 안내한다. |
| 오행 테마에 어울리는 음식 | `lemon-chickpea-salad`, `chicory-chicken-salad`, `pumpkin-mushroom-risotto`, `ginger-scallion-tofu`, `seaweed-mushroom-soup` | `lib/lifestyle/recipes.mjs`의 이름과 요리 경로를 사용한다. 한 테마에 실제 메뉴 두 가지와 그 맛이 어울리는 이유를 보여 준다. |

`source_pending`은 출처 확인 전, `official_use_verified`는 공식 안내 또는 기존 서비스 정의에서 항목에 적은 범위 확인, `operator_reviewed`는 운영자 검토, `expert_reviewed`는 실제 전문가 검수를 뜻한다. 운영자·전문가 검토 완료로 표시된 항목은 없다. 두 검토 상태의 공용 팩을 추가하려면 검토자·검토 범위·일시와 함께 얼굴 사용 부위·재료·분량·시간·빈도·세안·보관 또는 폐기 각각을 뒷받침하는 출처가 필요하다. 제한 재료가 있는 팩과 자외선 차단제 제조·혼합은 배제한다.

`BEAUTY_THEMES`는 목·화·토·금·수의 전통 오미와 디자인 모티프를 각각 저장한다. 피부 관리는 `use.purpose`, `use.limits`, `use.steps`와 선호 입력에서 결정한다. 녹차 색이나 한방 원료 일괄 분류로 용도나 적합성을 판단하지 않는다.

`yeoni-beauty-suggestions.mjs`는 오행별 색조 제품 유형, 바르는 부위와 방법, 색이 테마에 어울리는 이유, 음식 두 가지를 관리한다. 짧은 시간에는 색조 하나만 안내한다. 수(水)의 예시는 입술에 장밋빛 립스틱 한 겹과, 미역 버섯 두부 맑은국 또는 김 두부 참깨 주먹밥이다. 이 부분은 운영 초안 문구로 서버가 결합하며 LLM에 전송하지 않는다. 눈가에는 눈 화장용 제품을 사용하라는 안내는 FDA의 용도 구분을 참고했다. [화장품 사용 시 주의할 점](https://www.fda.gov/cosmetics/resources-consumers-cosmetics/using-cosmetics-safely)

## 생성과 저장

새로 생성한 결과에 화장법과 추천 음식이 함께 저장된다. 두 항목을 추가하기 전의 버전 2 결과는 기존 본문과 참고 자료 기준으로 계속 검증·열람한다.

1. `selectBeautyContent`는 2단계에서 투영한 승인 오행 후보와 최소 선택값을 검증한다. 목표에 따른 첫 우선순위, 관리 시간별 아침 순서, 사용감·향·예산별 선택 기준을 적용한다. 가격이 확인되지 않은 완제품 예시는 구매 예산 상한이 있거나 예산을 모를 때는 제외한다.
2. 모델 입력은 오행 코드·선택값·예산 구간, 허용 후보 ID와 유형 코드, 허용 순서와 이유 코드다. 출처 문장, URL, 공식 사용법, 제품 라벨, 새 텍스트 작성용 자유 입력은 모델에 주지 않는다.
3. `parseBeautyPlan`은 허용된 한국어 안내와 이유를 가리키는 코드, 우선순위, 아침·저녁 순서, 선택 기준, 홈케어와 조리 링크 ID만 받는다. 모델은 첫 목표를 반영한 순서 및 문구 코드를 구성한다. 새 주장·제품·가격·인증·진단·배합과 출처는 허용 JSON에 들어갈 자리가 없다.
4. 서버가 카탈로그의 사용법·공식 주의사항·출처를 결합한다. `isSavedBeautyResult`는 필수 항목과 원본 조합 전체를 비교해 누락, 다른 링크, 작성한 약효나 수량, 루틴 충돌을 거절한다. 재열람에서도 기존 주문 증빙과 저장본을 확인한다. 다음 카탈로그·계약 버전을 만들 때 이전 버전의 조립·검증 코드를 함께 유지한다.
5. `generateBeautyResult`의 총 실행 시도는 두 번이다. 실패 시 시각과 상태만 남기고 결과 본문 없이 `failed`로 저장한다. 같은 주문의 동시 호출은 한 실행을 공유하고 진행 중 삭제가 완료 쓰기를 막는다. 결과 삭제는 입력·본문·개인화 계획을 지우며 거래 참조는 유지한다.
6. 개발 서버는 명시적으로 모의 계획 생성기를 주입한다. Gemini 어댑터의 운영 플래그는 비활성이고 Workers AI 폴백과 외부 호출은 없다. 단건 금액 `20000 KRW`는 상품 정의 및 모의 증빙에 쓰며, 이행과 재열람은 구매 당시 확인된 거래 금액으로 검증한다. 공개 판매 레지스트리와 실결제 경로는 연결 전이다.

## 모의 생성 결과 발췌

동일 개발 프로필의 수 테마에서 선호를 바꿔 실제로 생성한 두 응답이다. 두 결과에 포함된 식사용 레시피는 `seaweed-mushroom-soup`이며 얼굴 루틴이나 홈케어 카드에 들어가지 않는다.

| 결과 항목 | 기본 관리 · 가벼운 사용감 · 향 미확인 · 보유 제품 · 3분 | 보습 · 풍부한 사용감 · 향료 무첨가 선호 · 예산 선호 없음 · 10분 |
| --- | --- | --- |
| 연이의 안내 | 오늘은 지키기 쉬운 순서부터 시작해 봐요. 꼭 필요한 단계만 함께 살펴볼게요. | 이미 잘 쓰고 있는 제품부터 살펴봐요. 연이가 아침과 저녁에 이어갈 순서를 정리했어요. |
| 첫 우선순위 | `gentle-cleanse` | `familiar-moisturizer` |
| 아침 | 물로 가볍게 세안, 익숙한 보습제, 낮의 자외선 보호 | 익숙한 순한 세안제, 익숙한 보습제, 낮의 자외선 보호 |
| 저녁 | 익숙한 순한 세안제, 익숙한 보습제 | 익숙한 순한 세안제, 익숙한 보습제 |
| 선택 기준 | `label-purpose`, `texture-light`, `budget-first` | `label-purpose`, `texture-rich`, `fragrance-label` |
| 완제품 사용정보 | 표시 없음 | `cerave-us-moisturizing-cream`을 별도 참고 카드로 표시 |
| 홈케어 | `basic-homecare` 대안 | `basic-homecare` 대안 |
| 새 제품 도입 | `new-product-introduction`에 따라 한 번에 하나를 확인. 확인 기간 중 얼굴 루틴은 익숙한 제품으로 유지 | 동일 |

검증 명령과 출시 전 확인 사항은 [구현 상태](IMPLEMENTATION_STATUS.md#3단계-구현과-검증)에 기록한다.
