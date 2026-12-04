# 상담 원고·근거·출력 계약 검수

2026-12-03. 모의 공급자 응답으로 서비스가 어떤 근거를 보내고 어떤 본문을 받아들이는지 확인했다. 운영 모델이 실제 작성한 원고, 모델별 지출, 유료 고객 만족도는 미측정이다.

## 발견해 수정한 문제

한국어 결과에서 `제1장에서 살펴본 기질이 …`처럼 장을 회고하는 50자 문장을 공통 검증기가 제목으로 처리했다. 수정 전에는 본문이 0자로 계산됐고 같은 문단이 두 번 나와도 반복 검사를 통과했다. 제목 번호 뒤에 공백·구분 기호 또는 줄 끝이 있을 때만 제목으로 인식하도록 고쳤다. 조사 ‘에서’가 붙는 문장은 본문 길이와 반복 판정에 쓰인다. 이미 저장된 보고서 본문과 모델 요청 횟수를 변경하는 작업은 없다. [본문 검사](../../worker/lib/paid-report-quality.js) · [회귀 사례](../../__tests__/ui/paid-report-body-quality.behavior.test.js)

## 상품 계약과 표본

무료 명식의 오행 한 줄과 명리 타로 세 장은 입력값으로 문장을 고르는 정적 콘텐츠다. 사주 동률과 시각 미상, 타로 시험 조언 중복과 재회 시 상대 마음 단정은 실제 계산값·카드 방향을 고정해 따로 검수했다. 해당 전후 사례와 45건의 화면·엔진 회귀는 [운세 원고 검수](FORTUNE_LOGIC_AUDIT.md)에 기록했다.

유료 LLM 전달 등록소 38개 서비스와 편집 목적을 대조했다. 전달 검증기는 LLM 판매 키 83개와 결제·LLM 경로 52개를 검사한다. 등록소의 서비스 행과 판매 키, 영냥이 메뉴 조합은 각각 다른 단위다. 영냥이 일반 카탈로그에는 단일 체계 6개×등급 4개와 조합 4개가 있으며 대화 상품은 별도 함수가 복원한다. [전달 계약](../../worker/lib/consultation-recovery-registry.js) · [편집 목적](../../worker/lib/consultation-life-editorial.js) · [영냥이 카탈로그](../../worker/yeongnyangi/payments/catalog.ts)

| 편집 목적 | 등록된 서비스 ID |
|---|---|
| 삶·기질·시기 17개 | astrology-ai, vedic-ai, ziwei-ai, new-year-ai, life-book-ai, nakshatra-ai, human-design-report, fortune, karma-destiny-ai, feature-question, ziwei-deep-report, fusion-fortune, yeongnyangi, fortune-chat-question, guardian-fortune, toss-native, palm |
| 관계 9개 | sukuyo-compatibility-ai, saju-compat-premium, love-secret-ai, relationship-boundary-test, fortune-tea-house, master-love-codex, love-tarot, mindscan, saju-compat-basic |
| 전략 3개 | neo-operation-room, destiny-compass-ai, heukwol |
| 상징 5개 | celestial-harmony, tarot-oracle, dream, geomancy-oracle, animal-totem |
| 작명·학습·수련·반려동물 각 1개 | naming-prompt, neo-education, yoga-guru, pet-saju-ai |

| 질문 | 이 판에서 확인한 근거 | 범위 |
|---|---|---|
| 근거와 말투를 분리하는가 | 영냥이·연이·네오와 등급을 바꿔도 계산 근거가 보존되며 캐릭터별 표현 계약과 질문을 전달하는 모의 검사. 사주·자미·서양점·베다·숙요·타로의 시기·근거 출처를 분리한다. | 실제 독자 반응과 12개 언어 전체의 번역 품질은 별도 검토 대상이다. |
| 상품마다 다른 목차를 소유하는가 | 연애 상담과 인연의 서, 흑월의 근거, 초융합 9개 그룹·한국어 포함 3개 로케일, 찻집 카드별 해석과 신년 질문 문단을 검사했다. 자녀 진로는 보호자의 관찰·선택을 포함하는 독자 8장, 휴먼 디자인은 전용 18장, 흑월은 자체 27장 계약을 사용한다. | 각 상품의 실제 장 전문을 사람이 읽은 수준은 아니다. [상담별 목차·판본](../context/llm-service-editorial-coverage.md) |
| 근거가 바뀌거나 비어도 통과하는가 | 공급자 응답의 장별 근거 소유·중복·빈 본문·분량과 제목 구분을 검사했다. 신년 저장 결과와 초융합 읽던 장 복원, 그리고 저장된 타로 근거의 재사용을 확인했다. | 구조화된 근거 검사로 모든 사실오류나 문단 간 의미 충돌을 탐지한다는 보장은 없다. |
| 모델과 비용을 어떻게 확인하는가 | 저장소 기본 산문 모델은 `gemini-2.5-flash`, 지정된 `fusion-integration`·`fusion-verdict`·`tuna-synthesis` 단계는 기본 `gemini-2.5-pro` 선택이다. 서비스·판·입력에 따라 요청의 출력 상한을 조립하므로 단일 수치를 모든 상품에 적용하지 않았다. [모델 정책](../../lib/gemini-model-policy.js) · [영냥이 장 출력 예산](../../worker/yeongnyangi/providers/chapter.ts) | 주문별 실제 선택 모델·재시도·외부 청구액은 운영 증빙과 대조해야 한다. |
| 생성 실패와 재열람을 구분하는가 | 유료 LLM 계약 검증에서 등록 경로와 전달 검사를 대조했다. 저장 뒤 결제하는 손금, 지연·재시도·이전 판본의 보고서 읽기는 별도 경로다. | 기존 자동 환불 공백으로 표시된 두 서비스는 `fortune-chat-question`과 `toss-native`다. 정책 판단과 거래 대조는 [결제 감사](PAYMENT_AUDIT.md) 범위다. |

## 검증 기록

- `node --require ./scripts/lib/mock-network-guard.cjs scripts/verify-paid-llm-delivery-contract.mjs` 통과. 등록 계약 38, 전달 테스트 매핑 38, 기본 변이 검사 38/38, 재시도 우선 계약 변이 100/100, 저장 후 결제 변이 5/5.
- 본문 품질·편집 목적·판본 말투·초융합 스키마·신년 저장 결과·타로 해석 등 Node 11개 파일에서 56/56 통과. 신규 한국어 회귀는 `node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/ui/paid-report-body-quality.behavior.test.js`로 다시 실행한다.
- 베다 차트·나크샤트라 프로필 읽기와 베다 저장·전달, 유료 본문 분량·복구·인연의 서 품질 Jest 7개 묶음 210/210 통과.
- 서양점·베다·숙요 프롬프트, 숙요 저장·관계, 휴먼 디자인, 찻집 카드·근거, 초융합, 인연의 서, 흑월, 프라슈나, 당사주·꿈 해석 등 Jest 18개 묶음 384/384 통과. 손금 원본 복원, 방의 무료 서비스, 마야력 기준 날짜를 포함한 Node 4개 파일 16/16 통과.
- 로컬 천문력으로 영냥이 여섯 체계의 질문 근거, 사주 원국, 달력의 101개 공식 사례, 자미·베다·서양점 근거, 타로 저장 카드, 주역 64괘, 인생 보정과 초융합을 포함한 Node 13개 파일 125/125 통과. 먼저 샌드박스에서 차트 파일을 제공하는 루프백 연결이 차단됐고, 외부 통신 차단을 지킨 재실행에서 통과했다.
- Swiss 외부 응답의 황경 누락·0°·출생 나크샤트라 반올림, 베다 경계, 손금과 지오맨시 전달을 포함한 Jest 5묶음 100/100 통과. 앞선 7묶음과 베다 경계 테스트가 겹치므로 이 숫자를 고유 검사 수로 합산하지 않는다.
- 영냥이 모의 신규 주문 199행의 다섯 열을 최신 통합 기준 `978a92b938`과 대조했다. 베다 단일 9행, 숙요·베다 조합 3행, 전체 조합 3행에서만 요청 프롬프트 해시가 달라졌다. 주문 ID, 준비 데이터 요약, 검증된 모의 본문, 원본 상품 목차는 199행 모두 같았다. 최신 저장 키·상품 계약과 행순서를 유지해 해당 15개 해시만 갱신했다. 갱신 모드 1/1, 이어서 일반 모드에서 이 회귀와 호라리·프라슈나 전용 검사를 함께 실행해 30/30 통과했다. [신규 주문 회귀](../../__tests__/ui/yeongnyangi-reading-invariance.test.mjs) · [질문 차트 회귀](../../__tests__/ui/yeongnyangi-question-sky.test.mjs)

## 추가 확인

판매 키별 거래 단위 모델·프롬프트 판·실제 사용량·비용 상한은 운영 기록 없이는 확정할 수 없다. 전문 감수는 익명화한 원고에서 계산 근거 인용, 상담자 페르소나, 질문 직접 답변, 챕터 간 차이, 실천 조언, 고위험 단정을 각각 평가해야 한다. 정적 검사가 다루지 않은 특수격·과거 이력의 해석과 전 상품·전 언어 독서 검수는 부분 완료로 남긴다.
