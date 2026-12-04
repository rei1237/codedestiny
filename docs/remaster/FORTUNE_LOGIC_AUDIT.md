# 운세 계산과 정적 해석 검수

2026-12-03. 기준 커밋 `585c8406`. 계산식의 내부 일관성, 기존 공인 자료와의 대조, 상담에 전달되는 근거, 신규 리포트에 표시되는 문장을 검수했다. 입력 범위와 전통별 해석의 타당성은 아래에 개별로 기록한다.

## 수정한 계산

| 재현 입력 | 수정 전 | 수정 결과와 근거 |
|---|---|---|
| 기준일 2000-01-01 UTC, 달이 아슈위니의 정확한 중간에 있을 때의 출생 순간 | 케투 대주기를 출생일부터 다시 나눠 케투 부주기·케투 소주기를 표시 | 케투의 전체 7년 중 3.5년이 경과했다. 120분율의 중간인 60은 라후의 구간 50~68 안에 있고, 라후 내부에서 10/18 진행한 시점의 소주기는 수성이다. |
| 같은 입력에서 출생 1ms 전, 금성 대주기 시작 전·정각·직후, 120년 마지막 1ms와 종료 정각 | 표시 기간 밖에서도 첫 대주기를 현재로 표시했다. 중간에서 잘린 마지막 대주기의 부주기 길이도 달라졌다. | 출생부터 120년 미만을 표시하고, 경계 정각에 다음 구간을 선택한다. 첫·끝 대주기는 원래 주기 전체에서 부주기를 나눈 뒤 표시 기간과 겹치는 부분을 취한다. |
| 외부 천문력 모의 응답에 달 황경이 `null` 또는 빈 문자열. 서양점 차트에서 태양 누락 | 숫자 변환이 0°를 만들어 실제로 관측하지 않은 행성을 배치할 수 있었다. | 필수 황경·하우스 경계가 누락된 공급자 응답은 기존 오류 경로로 처리한다. 숫자 0과 숫자 문자열 `"0"`은 유효하다. 베다 상승점이 없으면 라그나와 하우스가 비어 있다. |
| 항성 달 황경 39.99999° | 차트의 별자리와 표시용 40°를 사용한 다샤의 출생 나크샤트라가 어긋났다. | 다샤도 표시 전의 황경을 받아, 크리티카의 끝을 일관되게 해석한다. |

독립 구현의 전체 주기 시작점과 부주기 비율을 대조했다. 날짜 환산에는 서비스가 채택해 온 연당 365.2425일을 사용한다. 새 회귀 사례는 달의 위치와 비율에서 손으로 도출했으며 기존 화면 출력값을 정답으로 복사하지 않았다. [Drik Panchanga의 비쇼타리 계산 원본](https://github.com/bdsatish/drik-panchanga/blob/master/vimsottari.py)

1904년 윤일 출생으로 27수 각각에 여섯 진행 비율을 적용해 13,248개 부주기를 검사했다. 이전 끝과 다음 시작이 밀리초까지 이어지고, 경계 정각의 지배성이 새 부주기와 일치하며 마지막이 출생 후 120년에 닿았다. 이 검사는 구간 수학을 확인하며 13,248명분의 실증 명식을 뜻하지 않는다.

다샤 인생지도, 영냥이 질문·관계의 시기 근거, 인생 보정의 월별 신호가 같은 계산을 사용한다. 변경 뒤 보정 신호 판은 `life-calibration-vedic-v4`다. 저장 타임라인을 읽을 때 원본을 변경하지 않는다. 나크샤트라 인생지도는 현재 무료 정책 아래 저장 프로필로 다시 계산하는 화면이며, 저장 상담의 원문 읽기 및 기존 해금은 별도 경로다. [계산 정본](../../worker/lib/vedic-derived-calculations.js) · [새 회귀 사례](../../__tests__/worker/vedic-ai-chart.test.js) · [천문력 응답 회귀](../../__tests__/worker/swiss-external-chart.test.js) · [프로필 기반 나크샤트라 경로](../../worker/routes/nakshatra-premium.js)

## 체계별 확인 범위

| 체계 | 실행 또는 대조한 범위 | 남은 확인 |
|---|---|---|
| 사주·한국 음양력 | KASI·JPL 기반 101건 회귀와 절입 전후, 24개 월의 음양력 왕복, 기둥·지장간·종격 반례·조후 정보 부족 처리. 출생지 지방평균시, 보정 뒤 23시 일주 전환, 생시 미상의 시주 공란은 서비스의 기존 규약이다. | 지원 연도의 모든 출생지·특수격 조합과 각 학파의 감정 의견은 개별 전문가 검수 대상이다. |
| 자미두수 | 서울·해외 경도, 한국 과거 서머타임과 자정, 윤달이 명반에 전달되는 경로, 12궁과 생년·유년 사화 및 계산된 궁 근거의 배정을 확인했다. | 각 연령·궁·성요 조합을 전문가가 독립 명반으로 검산하는 작업이 남아 있다. |
| 숙요 | 이 서비스의 본명숙은 입력 순간의 항성 달 황경으로 27수를 정한다. 한국 음력 날짜는 별도 표시한다. 자체 각도·시간 회귀, 관계 방향과 저장 결과 복원 경로를 실행했다. | 모든 27수 설명문의 교정, 28수 체계 표기와 자산의 전 화면 실사 여부는 별도다. |
| 베다·나크샤트라 | Swiss 천문력, Lahiri 항성황도와 홀사인 하우스. 실제 로컬 천문력 4개 파일로 라그나·행성·요가와 장별 근거 연결을 확인했다. 27수×4파다 리포트, 출생 중간의 다샤, 표시 경계, 황경 누락과 반올림을 추가로 검사했다. | 전 세계 서머타임 민용시와 분할차트 전체를 제3의 실물 명반과 대조한 상태는 아니다. |
| 서양 점성술·호라리·프라슈나 | 열대황도 네이털의 행성 품위·섹트·하우스 관계와 질문 차트의 현지 시각·위치, 전통 행성·적용/분리각을 분리한다. 호라리는 Regiomontanus, 프라슈나는 별도 베다 계산 경로를 따른다. | 개인 사건에 대한 예측 성공률은 이 검사의 대상이 아니다. |
| 타로·주역 | 저장 카드·자리·정역과 해석의 대응, 질문과 분야별 결론, 불완전한 저장 뒤 재열람을 검사했다. 주역은 64괘 전체의 상하괘·이름·해설 대응을 실행했다. | 전 스프레드×언어별 독서 평가와 모든 카드 이미지의 기기 검수는 남아 있다. |
| 휴먼 디자인·당사주·마야력 | 휴먼 디자인의 기준 차트와 바디그래프, 당사주의 기초 계산을 모의 검사했다. 마야력의 두 GMT 584283 기준 날짜와 윤년·월 그리드도 실행했다. | 모든 게이트·라인과 독립 자료의 전수 대조는 미검증이다. |
| 손금·꿈 해몽·지오맨시 | 손금에서 검출되지 않은 선의 표시, 저장 결과 재열람, 꿈 해석 라우트와 지오맨시의 모의 전달을 확인한다. | 실제 사진 인식의 정확도, 심리적 타당성, 구성학·육효 전 조합의 독립 기준값은 미검증이다. 주역 64괘 대조가 육효 전 체계의 검수를 대신하지 않는다. |

사주 및 달력 기준의 출처는 [서비스 시간 계약](../context/saju-time-contract-20260930.md)과 [공인 기준 사례](../../__tests__/fixtures/korean-calendar/authority-v2-golden.json)에 보존돼 있다. 호라리·프라슈나의 시간과 장소 경계는 [질문 시각 회귀](../../__tests__/ui/yeongnyangi-question-sky.test.mjs), 타로의 전달은 [저장 카드 근거 회귀](../../__tests__/ui/tarot-fact-consumers.test.mjs)에서 확인한다.

## 정적 해석 원고

다샤 인생지도에 출생 전 부주기 생략 기준을 설명했다. 화성 시기에 사고·수술을 예고하던 문장은 계약과 역할을 다시 확인하는 행동으로 바꿨다. 케투 문단에서 기분 저하를 운세로 해석하던 표현을 덜고 실제 휴식과 업무량을 살피는 조언을 넣었다. 대주기가 바뀌는 연도에 이직·결혼 시기를 맞추라는 본문은 계약 만료일과 생활 일정을 같이 살펴보도록 고쳤다. [정적 원고와 시기 표시](../../worker/lib/nakshatra-dasha-map.js)

상품 설명과 펼침 안내에서도 항상 아홉 구간이 표시된다는 문장을 고쳤다. 12개 로케일의 설명과 동양 대운 표시 여부 두 가지를 실제 번역 함수로 실행했다. [나크샤트라 화면 문구](../../app/nakshatra/_lib/copy.ts)

### 무료 명식의 오행과 무료 명리 타로 세 장

| 고정 입력 | 수정 전 화면 | 수정 후 확인 |
|---|---|---|
| 무료 명식, 양력 2000-03-03 14:30 | 원국의 흙과 쇠가 3글자씩인데 흙만 최다라고 소개했다. 불의 부재로 함께 지낼 때 편한 사람까지 단정했다. | 여덟 글자에서 흙(土)·쇠(金)가 각각 3글자이며 불이 겉글자에 보이지 않는다고 읽는다. 강점 설명은 평소 어떤 힘을 자주 쓰는지 묻는 문장으로 바꿨다. |
| 같은 계산기의 양력 2000-03-27, 시각 미상 | 나무·흙·쇠가 각각 2글자인데 나무만 최다였다. | 시주를 뺀 여섯 글자를 근거로 세 오행을 함께 보여 준다. 2000-03-05 14:30처럼 다섯 오행이 모두 있을 때에는 실제 분포를 밝히고 적응력 예측을 덜었다. |
| 무료 명리 타로 시험 분야, 세계 정방향을 첫째 또는 둘째 자리에 배치 | 핵심 풀이와 행동 조언이 같은 문구를 사용해 두 문장이 연달아 두 번 나왔다. | 한 번만 싣고 카드·자리·방향과 종합 조언을 유지한다. |
| 재회 분야, 연인·태양·컵 2 정방향 | 연인과 컵 2가 상대의 끌림이 남았다는 같은 문장을 썼고, 태양은 밝게 다가가면 마음이 통한다고 했다. | 연인은 다시 만나고 싶은 이유와 피하고 싶은 상황, 태양은 함께 웃었던 기억과 대화 후 기다리는 행동, 컵 2는 실제로 주고받은 연락과 약속을 읽는 기준을 제시한다. |

무료 명식의 기본 폼과 단계형 화면을 모의 DOM에서 제출했고, 날짜·시각 사례는 달력 엔진으로 별도 계산했다. 명리 타로의 실제 결과 컴포넌트에 수정 전후 해석을 렌더링해 재회 표본의 세 자리와 시험 표본의 세계 자리만 달라졌음을 확인했다. 화면이 가져오는 정본과 셸의 두 공개 사본은 각각 바이트까지 일치한다. 생성 데이터에서 달라진 필드는 세 카드의 정방향 재회 문장이다. [무료 명식 원고](../../lib/free-saju/copy.ts) · [명리 타로 화면](../../app/tarot/mingri/MingriTarotGuided.tsx) · [타로 카드 원고](../../lib/tarot/rich-card-meanings.mjs) · [세 장의 해석](../../js/core/tarot/master-reading.mjs)

78장 각각을 정·역, 8분야, 세 자리에 놓고 나머지 두 장을 고정한 3,744개 자리별 본문에서 같은 문장의 완전 중복은 0건이었다. 동의어 반복, 모든 세 장의 조합 또는 전 상품의 독서 평가는 이 표본에 포함되지 않는다.

### 십이지신 천운 타로의 가격과 올해 결과 다시 보기

`tarot-year-fortune`의 과거 가격표에는 5,000원이 기록돼 있다. 현재 정책은 무료이며 같은 요청에서 열두 달 카드, 분야별 해석과 전환점을 함께 받는다. 현재 결과 화면은 `categoryReadings`의 12항목을 읽고, 구형 결과용 `categoryReading`에는 여덟 항목이 있다. 랜딩의 ‘5,000원 상담’과 ‘프리미엄 결과’를 고치고 12개 언어의 첫 설명에 정책과 공통 번역에서 구한 가격을 표시했다. [가격 기록](../../worker/lib/paid-feature-registry.js) · [현재 무료 정책](../../lib/payment/free-fortune-policy.mjs) · [연간 타로 라우트](../../worker/routes/tarot.js) · [연간 해석과 구형 본문 호환](../../lib/tarot/tarot-year-premium.mjs) · [랜딩](../../app/tarot/year/page.tsx)

새 결과는 로그인 여부와 관계없이 `stored: false`, `persisted: false`로 전달된다. 브라우저는 게스트 또는 로그인한 사용자 ID와 연도를 조합한 키로 보관한다. 이전에 계정에 보관한 올해의 서버 결과가 있으면 먼저 열고, 없거나 조회에 실패하면 같은 소유자의 브라우저 사본을 읽는다. 기존의 계정 자동 저장 안내를 이 동작에 맞췄다. [저장·복원과 결과 표시](../../js/tarot-year-fortune-experience.js) · [이전 기록 조회](../../worker/routes/tarot.js) · [랜딩·복원 회귀](../../__tests__/ui/tarot-year-public-result.test.mjs)

## 힌디어판의 체계별 명칭

사주 대운과 자미두수 대한을 힌디어판에서 베다점의 다샤로 읽고 있었다. 대운은 사주에서 십 년 단위의 흐름, 대한은 자미두수에서 해당 궁을 중심으로 보는 십 년, 세운은 해당 연도의 흐름으로 풀었다. 일본 숙요와 베다의 나크샤트라가 함께 등장하는 리딩은 두 이름을 따로 제시한다. 자미두수 화면의 타임라인과 현재 구간을 읽는 음성 안내에도 적용했다. [한국학중앙연구원 사주](https://encykorea.aks.ac.kr/Article/E0025957) · [일본 국립국회도서관의 숙요 27숙 서지](https://ndlsearch.ndl.go.jp/books/R100000002-I025538653)

힌디어 사전 49곳과 집필 정본 4곳을 대조했다. 베다 설명 3곳의 다샤·나크샤트라 표현과 기존 숫자 표시는 같았다. 영어 등 11개 번역 언어 모두에 사주·십성·용신·대운·신살을 제공한다. 기존 무료 오늘 운세 설명이 얼굴 읽기로 바뀌어 있던 6개 언어의 홈 소개도 집필 정본에 맞췄다. [용어집](../../i18n/glossary.json) · [체계·언어 회귀 검사](../../__tests__/ui/fortune-system-terminology.test.mjs)

Worker가 사주·양자 명리 결과를 만들 때 사용하는 서버 사전도 같은 정본에서 다시 생성했다. 달라진 필드는 힌디어 9개다. 정본의 필드별 값이 일치하고 다른 31,090줄은 같았다. 사주 결과·이용권 모의 검사는 572/572, 사주·영냥이 엔진 검사는 3/3 통과했다. [서버 생성물 차이](../../.tmp/grand-remaster-evidence/qa/worker-hindi-generated.json) · [모의 결과·권한 검사](../../.tmp/grand-remaster-evidence/qa/worker-hindi-reports.log)

## 재현할 검사

- `node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/ui/tarot-year-public-result.test.mjs __tests__/ui/consultation-price-display.test.mjs` 8/8 통과. 실제 랜딩과 공통 컴포넌트를 한국어·영어·일본어·중국어 간체 경로에서 렌더링했고, 12개 번역의 무료 가격·브라우저 안내와 게스트·계정 간 복원을 검사했다.
- `node scripts/run-mock-tests.mjs jest --runInBand --silent --runTestsByPath __tests__/worker/free-promo-c1-route-bypass.test.js __tests__/worker/tarot-year-premium.test.js __tests__/worker/tarot-year.roundtrips.test.js` 17/17 통과. 공개 응답의 월별·분야별 해석, 이전 판본 호환과 저장 왕복을 확인했다.
- `node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/ui/free-saju-form.behavior.test.mjs __tests__/ui/free-saju-entry-route.test.mjs __tests__/ui/tarot-master-reading.test.mjs __tests__/ui/mingri-free-three.test.mjs __tests__/ui/daily-tarot-guided.behavior.test.mjs` 45/45 통과. `node scripts/build-tarot-master-data.mjs --check`로 생성 원고를 확인했다.
- `node scripts/run-mock-tests.mjs jest --runTestsByPath __tests__/worker/vedic-ai-chart.test.js __tests__/worker/swiss-external-chart.test.js __tests__/lib/vedicSwissChart.test.js __tests__/worker/nakshatra-premium-birth-unlock.test.js`
- `node --require ./scripts/lib/mock-network-guard.cjs scripts/verify-nakshatra-premium.mjs`
- `node --require ./scripts/lib/mock-network-guard.cjs scripts/verify-sukuyo-role-direction.mjs` 통과. 순행 거리 27개 각각에서 자리·관계명 정본이 일치했다.
- `node --require ./scripts/lib/mock-network-guard.cjs scripts/verify-solar-term-frame-kasi.mjs` 통과. 64개 검사를 수행했다. 별도 1990년 캐시와 2000~2028년 KASI 자료는 연도가 겹치지 않아 그 캐시의 출처 교차 검증은 남았다.
- `node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/ui/calendar-authority-regression.test.mjs __tests__/ui/saju-natal-core.test.mjs __tests__/ui/ziwei-birth-clock.test.mjs __tests__/ui/yeongnyangi-vedic-derived.test.mjs __tests__/ui/yeongnyangi-astrology-derived.test.mjs __tests__/ui/yeongnyangi-ask-evidence.test.mjs __tests__/ui/yeongnyangi-question-sky.test.mjs`

천문력 통합 검사는 워크트리의 `public/ephe`를 읽는 루프백 HTTP 서버가 필요하다. 기본 샌드박스에서 `connect EACCES 127.0.0.1`을 확인했고 외부 통신 차단 가드를 유지한 채 로컬 서버 접근을 허용한 재실행에서 차트를 얻었다.
