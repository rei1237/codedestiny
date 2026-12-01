# 3단계 출처 카탈로그와 결과 생성

기준일 2026-12-01 · 신규 결과 스키마 `3` · 기존 결과 스키마 `2` · 상품과 입력 버전 `1`

## 8장 장문 결과

- 신규 결과 `yeoni-beauty-letter-v3`는 기존 허용 코드 플래너의 결과를 편집 본문, 오행 색 견본, 직접 느끼는 피부 상태별 관리, 모의 검토용 천연 화장품 원료와 제조 순서에 결합한다. 8개의 장이 모두 있고 본문이 공백 포함 20,000자 이상이며 동일 문단이 없을 때 저장한다. 제목·버튼·재료 목록은 이 분량에서 제외한다.
- 퍼스널 컬러는 오행을 바탕으로 고른 스타일 후보이며, 제안한 옷감과 색조는 자연광에서 직접 비교할 수 있게 설명한다. 피부 느낌은 결과 화면에서 임시로 고르며 서버로 보내지 않는다. 얼굴에는 물·손끝·깨끗한 수건 등을 쓰는 일상 관리 순서를 안내한다. 공개 교육 자료에서 확인한 제조법은 모의 결과에서만 검토한다. 전문가 검수와 고객 공개는 별도 단계다.
- 신규 단건 기준은 정본의 10,000원이다. 확인·재열람은 주문 당시 결제 증빙을 사용한다. v3는 저장 본문과 생성에 쓰인 선택값·오행·플래너 계획의 해시를 확인하고 저장된 본문을 그대로 읽는다. v2는 기존 사용법·참고 자료 및 읽기 계약을 유지한다.
- 결과 화면의 `mirror-feeling-*` 및 `care-*` WebP는 공식 인간형 연이를 참고해 새로 제작했다. 각각 피부 느낌을 비교하는 장면과 물을 준비하고 손끝으로 씻거나 깨끗한 수건·기름종이로 가볍게 누르는 순서를 보여 준다. [AAD · 세안](https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101) · [AAD · 번들거림](https://www.aad.org/public/everyday-care/skin-care-basics/dry/oily-skin)

### 모의 제조 안내와 고객 공개 전 검토 범위

2026-12-01 기준으로 확인한 한국 법령과 v3의 적용 범위다.

- 화장품법 제13조제1항은 영업자·판매자의 화장품 표시·광고를 규율한다. 의약품·기능성화장품으로 오인시키는 표현과 소비자를 오도할 우려가 있는 표시·광고를 제한한다. 2026-11-27 시행된 제4호는 실제와 구별하기 어려운 AI 음향·이미지·영상 등을 통해 전문가가 화장품을 보증하거나 추천하는 듯한 인상을 주는 광고도 다룬다. 연이의 삽화는 작업 동작을 설명하는 용도로 사용한다. 현재 검토 대상은 내부 무과금 모의 리포트로, 실물 화장품의 제조·공급이나 고객 대상 광고는 이 검토에 포함되지 않는다. 판매·협찬·제품 연결을 추가하려면 실제 제공 주체와 문구·삽화를 기준으로 다시 검토한다. [화장품법 제13조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1028760253)
- 생성형 AI를 이용해 고객에게 서비스를 제공할 때에는 인공지능기본법 제31조제1항의 사전 고지와 제2항의 결과물 표시를 각각 검토한다. 시행령 제23조는 고지·표시 방법 및 내부 업무 전용 등 예외를 규정한다. 개발 검수 화면에는 모의 생성임을 밝히며, 실제 서비스를 열기 전에는 신청 전 안내와 새 결과·보관함의 표시가 실제 AI 역할을 정확히 전하는지 확인한다. 내부 검수에 적용할 수 있는 예외를 공개 미리보기나 유료 서비스에 그대로 적용하지 않는다. [인공지능기본법 제31조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1031809497) · [같은 법 시행령 제23조](https://www.law.go.kr/법령/인공지능발전과신뢰기반조성등에관한기본법시행령/제23조)
- 립밤은 유타주립대 Extension의 교육 자료, 바디 바는 제작자 Rebecca Dillon이 직접 발표한 처방의 원료·분량·공정을 대조했다. 바디 바에는 본문에서 허용한 코코아버터와 인쇄용 재료표의 밀랍·해바라기씨오일을 쓰며, 단단한 바의 계량값을 택했다. 선택 사항인 비즈와 향료는 넣지 않는다. [유타주립대 밀랍 립밤](https://extension.usu.edu/beekeeping/research/processing-and-using-beeswax) · [Rebecca Dillon의 고형 바디 바 원문](https://soapdelinews.com/2015/05/homemade-solid-lotion-bar-recipe.html)
- 고객 공개 판단에는 처방별 사용 부위와 원료 제한, 가정 제조 시 보관·폐기 근거, 검토자·범위·일시, 최종 광고 표현을 별도로 확인해야 한다. 이 절은 법령·자료 확인 기록이며 제품 안전성 시험이나 판매 승인 기록으로 사용할 수 없다.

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

## 기존 v2 결과의 생성과 저장

과거 v2 결과에는 화장법과 추천 음식이 함께 저장되었다. 두 항목을 추가하기 전의 버전 2 결과는 기존 본문과 참고 자료 기준으로 계속 검증·열람한다.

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
