# 문구 원장 070~197 행 판정과 반영 (2026-12-25)

[검토 순서](README.md) · [원장](promises.md)

원장 070~197 행(128개)을 행마다 확인했다. 반영 14행, 이미 반영된 행 0, 보류 114행이다.

원장의 "약속을 확인할 곳"은 결과가 약속을 지키는 근거 위치다. 문구가 보이는 자리는 행마다 따로 찾았고, 아래 "자리"가 그 위치다. "고정 테스트 없음"은 현재 문구를 `git grep -F`로 `__tests__`와 `scripts`에서 찾아 0건이었다는 뜻이다.

## 반영한 행 (14)

| 행 | 기능 | 안 | 자리 | 옛 문구 → 새 문구 |
|---|---|---|---|---|
| 107 | 나의 뇌구조 | 중간 | `lib/marketing/free-promo.mjs:78`, `i18n/authored/freePromo-02.json` `freePromo.desc.brain` | 십성으로 내 머릿속 관심사 지도를 그려요 → 내 머릿속에서 가장 큰 칸을 차지한 생각은? |
| 108 | 사주 네컷 | 중간 | 같은 파일 `:79`, `freePromo.desc.fourCut` | 오늘의 일주 기운을 네 컷 문장으로 만들어요 → 네 컷 중 가장 나다운 장면에 스티커를 붙여 볼까요? |
| 109 | 도파민·집중력 | 중간 | `:80`, `freePromo.desc.dopamine` | 내가 반응하는 자극과 몰입 분야를 살펴봐요 → 무엇을 할 때 시계 보는 걸 잊어버리나요? |
| 110 | 테토·에겐 바이브 | 중간 | `:81`, `freePromo.desc.hormone` | 십성으로 테토·에겐 점수와 매력 결을 봐요 → 할 말은 해도 표정 하나에 마음이 쓰이나요? |
| 111 | 극T 테스트 | 과감 | `:82`, `freePromo.desc.tTest` | 사주로 내 논리 온도와 T 점수를 재요 → 위로하려다 대책부터 세우는 나, T 몇 점일까요? |
| 112 | 사주 로또 리추얼 | 안전 | `:83`, `freePromo.desc.lotto` | 오늘의 일진으로 재미용 상징 번호를 뽑아요 → 사주와 오늘의 기운으로 재미 삼아 번호를 뽑아요 |
| 113 | AI 프롬프트 카드 | 중간 | `:84`, `freePromo.desc.aiPrompt` | 내 사주 결로 이미지 생성 문구를 만들어요 → 내 사주로 동물 아바타를 그리려면 뭐라고 쓸까요? |
| 114 | 인생 스킬 트리 | 중간 | `:85`, `freePromo.desc.skillTree` | 오행을 RPG 능력치와 스킬로 바꿔 봐요 → 창의력부터 결단력까지, 내 캐릭터의 주특기는? |
| 116 | 절기 리듬 | 과감 | `:89`, `freePromo.desc.seasonRhythm` | 태어난 절기로 계절과 생활 리듬을 읽어요 → 천천히 가까워지는 나, 태어난 계절을 닮았을까요? |
| 117 | 사주 궁합 | 과감 | `:90`, `freePromo.desc.compat` | 두 사람의 사주로 궁합의 결을 살펴봐요 → 친구로는 찰떡인데, 동업자로도 잘 맞을까요? |
| 119 | 프롬프트 생성기 | 안전 | `:100`, `freePromo.desc.promptHub` | 내 운세 정보를 AI에 물어볼 질문문으로 만들어요 → 운세 고민을 AI에 건넬 질문으로 정리해요 |
| 187 | 스톤헨지 룬 3-룬 | 안전 | `lib/stonehenge-rune-copy.ts:138` `spreadDesc3`, `StonehengeRune.jsx:87` 기본값 | 과거 · 현재 · 미래 → 룬 세 개로 고민의 과거와 현재, 앞날을 읽어요 |
| 188 | 스톤헨지 룬 5-룬 | 과감 | `:140` `spreadDesc5`, `StonehengeRune.jsx:88` | 꺼내 쓸 힘 + 주의 포인트 포함 → 네 번째 돌은 나의 힘, 다섯 번째 돌이 경계하는 건? |
| 189 | 스톤헨지 룬 12-룬 | 중간 | `:142` `spreadDesc12`, `StonehengeRune.jsx:89` | 1년 종합 흐름 → 기다리는 그달에는 어떤 룬이 놓일까요? |

- 원장의 추천 수위를 그대로 썼다. 112와 119는 주변 문구에 맞춰 끝의 마침표만 뺐다.
- 107~119는 무료 목록(`/free/`와 "무료 운세 전체 보기" 펼침)의 카드 설명이다. `__tests__/ui/free-promo.test.mjs:133`이 코드 값과 저작 ko의 일치를 보므로 두 곳을 함께 바꿨다.
- 187~189는 룬 배열 선택 버튼의 설명 줄이다. 버튼은 2열 격자라 문장이 두 줄로 들어간다. 가격 필드와 1-룬 설명("오늘의 조언")은 그대로 두었다.
- 다른 언어 번역은 옛 한국어 문구의 번역 그대로다.
- `public/i18n/ko.json`은 병합 생성물이라 고치지 않았다. `node scripts/i18n-merge-authored.mjs --core --file freePromo-02.json --existing-only`로 갱신한다.

## 보류한 행 (114)

### 070~089 비노출 상품 (20)

사유: 한 줄 설명을 넣을 자리가 없다. `public/i18n/ko/catalog.json`에 제목 키만 있고, README도 "기존 노출 상태 유지, 추천은 문체 비교용"으로 적었다. 새 키 추가는 이번 범위가 아니다.

| 행 | 기능 | 자리 |
|---|---|---|
| 070~079 | 영냥이 체계별 풀이·질문 10종 | `catalog.items.yeongnyangi-<체계>-{reading,question}.title`만 있음 |
| 080 | 찻집 사주 상담 | `lib/catalog/product-catalog.mjs:82` 제목만 |
| 081 | 찻집 두 사람 사주 상담 | `:84` 제목만. 다시 노출하기 전 제목·입력 수 대조 필요(README) |
| 082 | 찻집 사주 궁합 | `:86` 제목만 |
| 083 | 찻집 숙요 궁합 | `:88` 제목만 |
| 084 | 연이와 대화 상담 | `:90` 제목만 |
| 085 | 두 사람 연애 궁합 심층 | `:92` 제목만 |
| 086 | 업보와 운명 상담 | `:94` 제목만 |
| 087 | 자미두수 심층 PDF | `:96` 제목만 |
| 088 | 네오 이메일 상담 | `:98` 제목만. 네오 상담 문구 |
| 089 | 시빌 도미네이터 | `:100` 제목만 |

### 090~106 상세·참조 (17)

공통 사유: 목록·상세 한 줄의 원본은 `index.html`의 `FEATURE_VISUAL_DETAILS`·`FEATURE_MARKETING_COPY`와 `content/product-details/<id>/manifest.json`이다. 이 값을 바꾸면 생성 스크립트(`sync-feature-marketing-copy`, `build-live-catalog`)가 `lib/cms/live-catalog.mjs`와 `public/feature-details/**`를 다시 써야 하고, 생성물 일치 검증기 3개가 걸린다. `lib/cms/**`와 `public/**`는 이번에 손대지 않는 영역이다. 상세 설명은 `app/features/[slug]/page.tsx:25`에서 메타·OG로도 쓰인다. 고정 테스트는 없다.

| 행 | 기능 | 현재 자리 | 추가 사유 |
|---|---|---|---|
| 090 | 숙요 인연 레이더 | `index.html:34381` 목록, `:34392` 상세, `app/_lib/serviceFeatureRegistry.ts:183` | |
| 091 | 타로 오라클 상담 | `index.html:37614`, `:36070`, 타일 `:15563` | |
| 092 | 전문가 동물 관상 | `index.html:34646`, 타일 `:15161` | 목록과 상세가 한 문자열 |
| 093 | 최애운명 | `index.html:37626`, `:36110`, 무료 목록 `freePromo.desc.bias` | 원장 조건이 "사진을 올리는 카드 단계에 한함"이라 진입 카드 설명에는 맞지 않음 |
| 094 | 러브 코드 | `js/core/saju/reportDashboard.js:12` `rd.description.003` | `public/js` 미러와 번역 사전이 짝 |
| 095 | 사주 가디언 아트 | `index.html:37679`, `:36208`, `js/core/service-registry.js:311` | service-registry는 다른 세션 담당 |
| 096 | 사주로 보는 인연의 장소 | `index.html:37665`, `:36128`, `reportDashboard.js:9` | |
| 097 | 자미두수 상담 | `index.html:37530` 목록, `content/product-details/ziwei-expert/manifest.json:10` 상세 | 원장 문구는 4부(일과 재물) 한 장만 가리켜 상담 전체의 한 줄로 쓰기 어려움 |
| 098 | 운명의 꽃 아틀리에 | `index.html:36273`, `:36253` | |
| 099 | 점성술 꽃 | `index.html:36314`, `:36294` | |
| 100 | 자미두수 꽃 | `index.html:36355`, `:36335` | |
| 101 | 숙요 꽃 | `index.html:36396`, `:36376` | |
| 102 | 코스믹 소울 명상 | `index.html:36441`, `:36417`, `cosmic-soul-meditation.html:38` 메타 | 메타는 SEO 결정 대상 |
| 103 | 올림푸스 신탁 | `index.html:36483`, `:36463` | |
| 104 | 숙요점 궁합 상담 | `index.html:36529` 목록, `content/product-details/sukuyo-compatibility-expert/manifest.json:10` 상세 | 원장 문구는 2·3부만 가리킴 |
| 105 | 점성술 상담 | `index.html:36580`, `content/product-details/astrology-expert/manifest.json:10` | |
| 106 | 윤달의 베다점 상담 | `index.html:36632`, `content/product-details/vedic-expert/manifest.json:10` | 현재 상세 문구가 원장 안전안과 이미 같은 뜻 |

### 115, 118 무료 목록 대표 항목 (2)

| 행 | 기능 | 현재 자리 | 사유 |
|---|---|---|---|
| 115 | 사주 명식 | `lib/marketing/free-promo.mjs:88`·`:140`, `freePromo-01.json` `freePromo.desc.natal`, `index.html` 정적 카드 | 같은 문구가 `lib/cms/live-pages.mjs:94` CMS 기본값(길이 상한 72)과 짝이고 `cms-live-registry.test.mjs`가 일치를 본다. `lib/cms/**`는 다른 세션 담당 |
| 118 | 자미두수 명반 | `free-promo.mjs:95`·`:143`, `freePromo.desc.ziwei`, `index.html` 정적 카드 | 위와 같음(`live-pages.mjs:98`, 상한 69). `app/ziwei/chart/page.tsx:9-14`는 메타 |

### 120~144 별도 기능·상품 (25)

공통 사유: README가 "주문, 출석, 등록 등 실제 조건을 우선"으로 묶은 구간이다. 한 기능의 설명이 페이지 상단·메타·홈 카드에 서로 다른 문장으로 있어 어느 자리를 바꿀지 결정이 필요하다. 고정 테스트는 없다.

| 행 | 기능 | 현재 자리 | 사유 |
|---|---|---|---|
| 120 | 네오의 별빛 진로 지도 | `lib/brand/episodes/neo-education.mjs:4` | 네오 확정 문구. `lib/cms/live-pages.mjs:1406`과 일치 검사 |
| 121 | 연이의 아우라 사진관 | `lib/brand/episodes/yeoni-beauty.mjs:4` | `live-pages.mjs:1417`과 일치 검사 |
| 122 | 그 사람의 바람기 테스트 | `js/core/saju/reportDashboard.js:166`, `RelationshipBoundaryTestClient.tsx:194` | `public/js` 미러·번역 사전이 짝. 상단 문구는 단정 금지 안내를 포함 |
| 123 | 라이트 사주 풀이 | `js/core/saju/reading-personas.js:48`, `bundle-offer.js:78` | 결제 안내 문구. worker 생성물에 사본 |
| 124 | 사주 원석 추천 | `app/saju/crystals/page.js:17-18` | 메타·JSON-LD와 한 문자열 |
| 125 | 태양 힐링 타로 | `public/i18n/ko/guidedFlow.json:87` | `public/**`에만 있음 |
| 126 | 자존감 타로 | `TarotSelfEsteemLandingContent.tsx:54-57` | 같은 문구가 메타·`index.html`·사전에 사본 |
| 127 | 달빛 연화당 | `app/components/HomeMoonlitEntry.tsx:29` | 진입 화면에는 설명 자리 없음. 홈 카드는 홈 편집 세션과 겹침 |
| 128 | 명궁 동물점 | `app/ziwei/animal-destiny/page.tsx:81` | 입력 안내 문장이라 약속 문구 자리가 아님. `:10`은 메타 |
| 129 | 띠·별자리 운세 허브 | `lib/i18n/fortune-hub-copy.mjs:6-7`, `app/fortune/[period]/page.tsx:262` | 메타 템플릿과 연결. 오늘 페이지는 설명 자리 없음 |
| 130 | 영냥이 출석 운세 16종 | `app/yeongnyangi/_components/FreeFortune.tsx:97` | 출석·멸치 조건 문구. 다른 에이전트가 편집 중인 파일 |
| 131 | 영냥이 모둠 사주·자미두수 | `app/yeongnyangi/_lib/consultation-copy.ts:5` | 결제 직전 상품 선택 화면의 설명 |
| 132 | 영냥이 모둠 숙요·베다 | `consultation-copy.ts:6` | 위와 같음 |
| 133 | 영냥이 모둠 점성술·타로 | `consultation-copy.ts:7` | 위와 같음 |
| 134 | 영냥이 오마카세 | `consultation-copy.ts:8` | 위와 같음 |
| 135 | 사주 라이트 궁합 | `index.html:18736`, `:18627`, `catalog.items.compatibility.hook` | 유형마다 바뀌는 문구이고 사전·미러 사본 다수 |
| 136 | 연이의 마의상법 심층 관상 | `PhysiognomyUI.js:885`, `js/core/service-registry.js:604` | service-registry는 다른 세션 담당. `live-pages.mjs:509` 사본 |
| 137 | 반려동물 사주 | `pet-saju.html:1206` | 잠금 카드의 열리는 범위 안내 |
| 138 | 반려동물 궁합 | `pet-saju.html:1209` | 위와 같음 |
| 139 | FPTI 심층 리포트 | `components/fpti/FptiResultCard.tsx:443` | 무료 이용 조건 문구 |
| 140 | 애니멀 토템 · 심층 | `js/animal-totem-experience.js:132` | 설명 문장 자리 없이 꼬리표와 구성 목록만 있음 |
| 141 | 손금 리딩 | `app/palm-reading/_lib/copy.ts:983-984` | 현재 문구가 단정 금지 안내를 겸함 |
| 142 | 운명의 나침반 · 갈림길 | `app/destiny-compass/_lib/copy.ts:701` | 연이 대사(화자 문구) |
| 143 | 운명의 나침반 · 미래 시뮬레이션 | `copy.ts:727`, `:731` | 연이 대사와 잠금 안내 |
| 144 | 운명의 나침반 · 삶의 항로 | `copy.ts:743`, `:746` | 위와 같음 |

### 145~186 하위 항목 (42)

공통 사유: README가 "상위 상담과 개별 열람 권한을 구분"으로 묶은 구간이다. 대부분 잠금 카드 안에서 결제하면 열리는 범위를 알리는 문구라, 질문형 한 줄로 바꾸면 조건 안내가 사라진다. `js/**`와 루트 `*.js`·`*.html`은 `public/` 미러가 있고, 한국어 원문을 키로 삼는 번역 사전(`shellRuntime.sNNN`)이 있어 원문을 바꾸면 다른 언어 번역이 끊긴다. 고정 테스트는 없다.

| 행 | 기능 | 현재 자리 | 사유 |
|---|---|---|---|
| 145 | 사주 일일 풀이 | `index.html:18712` 제목만 | 설명 자리 없음 |
| 146 | 퀀텀 명리 엔진 | `js/core/saju/reportDashboard.js:156` | 원문이 번역 키(`shellRuntime-19.json:22`) |
| 147 | 사주로 보는 여행지 | `reportDashboard.js:162` | 원문이 번역 키(shellRuntime-14) |
| 148 | 빌런 블랙리스트 | `reportDashboard.js:163` | 원문이 번역 키(shellRuntime-12) |
| 149 | 명리 헬스 리포트 | `reportDashboard.js:157` | 원문이 번역 키(shellRuntime-16) |
| 150 | 나의 매력 클래스 | `reportDashboard.js:155` | 원문이 번역 키(shellRuntime-15) |
| 151 | 시크릿 하우스 | `reportDashboard.js:168` | `:283`에서 카드 목록에서 빠져 지금 화면에 없음 |
| 152 | 테토 에겐 상세 리포트 | `js/entertain-engine.js:2842` | 원장이 기구매자 재열람 경로로 한정, 신규 홍보 금지 |
| 153 | 자미두수 대한 흐름 | `js/saju-engine.js:21658` | 같은 문구가 `worker/lib/saju-section/paid-ziwei.src.js`에 사본. worker는 손대지 않음 |
| 154 | 자미두수 12궁 정밀 해설 | `js/saju-engine.js:22289` | 잠금 카드의 열리는 범위 안내 |
| 155 | 자미두수 부부궁 심화 상담 | `:22288` | 위와 같음 |
| 156 | 자미두수 상징 보조층 | `:22291` | 위와 같음 |
| 157 | 자미두수 생애 총론과 연간 흐름 | `:22292` | 위와 같음 |
| 158 | 운명의 섬 12궁 심층 리포트 | `app/island-consult/IslandConsultClient.tsx:969` | 원장이 기구매자 재열람 경로로 한정 |
| 159 | 자미두수 궁합 분석 | `js/core/saju/basicFortunePresentation.js:735` | `public/js` 미러 |
| 160 | 베다 점성술 기본 해석 | `vedic-astrology.html:7755` | 영구 해금 조건을 함께 적은 결제 안내 |
| 161 | 점성술 커리어·재능 정밀 분석 | `js/saju-engine.js:27913` | 출생 시각 유무로 조립되는 잠금 안내 |
| 162 | 점성술 재능과 끌림 심화 분석 | `:27914` | 잠금 카드의 열리는 범위 안내 |
| 163 | 점성술 관계·끌림 심화 분석 | `:27915` | 출생 시각 유무로 조립 |
| 164 | 점성술 과제와 변화 심화 리딩 | `:27916` | 잠금 카드의 열리는 범위 안내 |
| 165 | 점성술 기본 차트 심층 패키지 | `js/core/astro/basic-deep-client.js:125` 제목만 | 설명 자리 없음 |
| 166 | 봉인된 별의 방 · 일과 역할 | `js/saju-engine.js:27587` | 출생 시각 유무로 조립 |
| 167 | 봉인된 별의 방 · 재능과 끌림 | `:27588` | 잠금 카드의 열리는 범위 안내 |
| 168 | 봉인된 별의 방 · 관계의 문 | `:27589` | 출생 시각 유무로 조립 |
| 169 | 봉인된 별의 방 · 과제와 변화 | `:27590` | 잠금 카드의 열리는 범위 안내 |
| 170 | 점성술 앞으로 12개월 흐름 | `:27701` | 잠금 카드가 열리는 내용(기간·날짜·분야별 시기)을 적은 자리. 원장 질문형으로 바꾸면 이 안내가 빠짐 |
| 171 | 점성술 시나스트리 궁합 | `:27760`(덮어쓰는 값), `:12259` | 렌더 뒤 덮어쓰는 두 값이 짝 |
| 172 | 점성술 직접 입력 시나스트리 | `:27745`, `:12217` | 위와 같음 |
| 173 | 극T 관계 회로 확장 | `js/saju-engine-tarot-sukuyo-quantum.js:4514` | 원장이 신규 홍보 보류. 이용권·월정석·단건 결제 용어 포함 |
| 174 | 숙요 인연 도감 | `:9824` | `public/js` 미러. 현재 문구가 범위 안내 |
| 175 | 본성 심화 해석 | `:8811` | 잠금 카드의 열리는 범위 안내 |
| 176 | 숙요 전생 인연 리딩 | `:9787` | 화면 제목이 "숙요 인연 레이더"로 달라 대조 필요 |
| 177 | 숙요점 1년운 전체 해석 | `:13179` | `public/js` 미러 |
| 178 | 숙요점 정밀 궁합 확장 분석 | `:14527`, `:14530` | 잠금 섹션의 열리는 범위 안내 |
| 179 | 베다점 궁합 분석 | `vedic-astrology.html:7358` | 계산 방식 설명문이라 약속 문구 자리가 아님 |
| 180 | 프라슈나 프롬프트 | `vedic-astrology.html:4686` | 제공 범위 설명문 |
| 181 | 나크샤트라 지배성 심화 리포트 | `app/nakshatra/_lib/copy.ts:782` | 리포트 도입 문단. 12개 언어 객체가 짝 |
| 182 | 나크샤트라 다샤 인생지도 | `copy.ts:750` | 위와 같음 |
| 183 | 관상 궁합 분석 | `PhysiognomyUI.js:976` 버튼 이름만 | 설명 자리 없음 |
| 184 | 전생 관상 궁합 분석 | `PastLifeFaceUI.js:3316` | `public/` 미러 |
| 185 | 오관·점 정밀 분석 | `PhysiognomyUI.js:2036` | 잠금 카드의 열리는 범위 안내 |
| 186 | 마야점 상담 프롬프트 생성 | `src/components/maya/_lib/copy.ts:225` | 제공 범위 설명문. 언어별 객체가 짝 |

### 190~197 보관함 (8)

사유: `lib/records/service-registry.js`의 `SAVED_FEATURES`에 식별 이름만 있고 설명 자리가 없다. README가 "신규 판매용 문구에서 제외"로 적었다.

| 행 | 기능 |
|---|---|
| 190 | 사주 전문가 상담 |
| 191 | 자미두수 전문가 질문 |
| 192 | 숙요점 전문가 질문 |
| 193 | 점성술 전문가 질문 |
| 194 | 베다점 전문가 질문 |
| 195 | 타로 상담 · 기본 |
| 196 | 타로 상담 · 심층 |
| 197 | 타로 상담 · 마스터 |

## 검증

- `node --test __tests__/ui/free-promo.test.mjs __tests__/ui/free-list-page.test.mjs __tests__/ui/light-result-editorial.test.mjs`: 12건 통과
- `npm run i18n:check`: 통과
- `node scripts/verify-i18n-no-hardcoded-korean.mjs`: 통과
- `npx eslint lib/marketing/free-promo.mjs lib/stonehenge-rune-copy.ts StonehengeRune.jsx`: 오류 0(기존 경고 10)
- 화면은 열어 보지 않았다. 무료 목록 카드와 룬 선택 버튼의 줄바꿈은 모바일 너비에서 확인이 필요하다.

## 말투 조정 (2026-12-25)

111·116·117 행의 원장 추천안은 반말 질문("…일까?")이었다. 꿀꿀 운세는 해요체가 기준이라([말투 한 장](brand-voice.md)) 끝만 "…일까요?"로 바꿔 반영했다. 되돌리려면 `lib/marketing/free-promo.mjs` 와 `i18n/authored/freePromo-02.json` 의 세 문장 끝을 되돌린다.
