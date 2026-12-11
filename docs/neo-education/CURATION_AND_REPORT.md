# 큐레이션·8장 리포트 구현 계약

검토일: 2026-11-29. 담당 범위는 `lib/neo-education/{catalog,curation,report,sample}.mjs`, `worker/neo-education/generation.ts`와 전용 mock 테스트다. 상품 판매 활성화, 실 LLM 품질 승인, 공식 API 사용 승인을 뜻하지 않는다.

## 공식 자료와 재사용 범위

- [현행 커리어넷 직업백과 API](https://www.career.go.kr/cnet/front/openapi/jobCenter.do): `jobs.json` / `job.json`, 관리자 발급 인증키가 필요하다. 구 직업정보 API를 새 연동으로 쓰지 않는다.
- [학과 API](https://www.career.go.kr/cnet/front/openapi/openApiMajorCenter.do): `getOpenApi`, `MAJOR` / `MAJOR_VIEW`. 현행 문서에는 2022 개정 교육과정 관련 과목 항목도 있다.
- [이용절차](https://www.career.go.kr/cnet/front/openapi/openApiUseGuideCenter.do), [인증키 신청](https://www.career.go.kr/cnet/front/openapi/openApiApply01Center.do): 회원가입·신청·담당자 승인 후 이용한다. 이 작업에서 신청하거나 키를 발급하지 않았다.
- [공공데이터포털 교육부 커리어넷 직업정보](https://www.data.go.kr/data/15056641/openapi.do)는 제3자 저작권 표시와 공공누리 제1유형을 안내한다. 다만 링크가 구 API 문서를 향하므로 이 표시가 현행 직업백과 모든 항목에 그대로 적용된다고 단정하지 않는다.
- [공공누리 제1유형](https://www.kogl.or.kr/info/licenseType1.do)은 출처표시 아래 영리 이용·변경을 허용한다. 기관 후원·제휴를 암시하면 안 된다. 현행 데이터의 적용 범위·제3자 권리·인증 승인은 별도로 확인해야 한다.

기본 구현은 [직업백과](https://www.career.go.kr/cloud/w/job/list), [대학교 학과정보](https://www.career.go.kr/cloud/w/major/uList), [주니어커리어넷](https://www.career.go.kr/cloud/j/main/home)의 공식 링크다. 직업 상세 내용을 수집·복사·캐시하지 않는다. 18분야의 업무·과목·학과·활동 문구는 자체 작성한 일반 탐색 예시이며 공식 기관의 개인별 추천이나 검증 결과가 아니다. 연봉·취업률·적합도 점수는 수록하지 않는다. 학과 개설·입학 조건은 최신 학교 공식 안내에서 다시 확인한다.

## 명리 근거와 후보 상태

서버가 봉인한 기존 `buildNeoEducationContext`만 읽는다. 독립 명리 엔진·달력을 만들지 않았다. 관인상생, 살인상생, 식신제살, 상관패인, 식상생재, 재생관, 재극인, 인성과 식상, 비겁과 식상, 강약·용희신을 각각 평가 자료로 구성한다.

양쪽 십성군 존재, 실제 천간 투출 및 지장간 통근, 월령 연결, 강약 평가, 생시 확실성을 별도 조건으로 노출한다. 원국의 합·충·형·파·해 등 관련 위치의 관계도 반대/추가검토 자료로 보존한다. 모든 결과는 `established:false`다. 조건이 부족하면 `pending` 또는 `not-supported`, 충분한 경우도 `candidate`다. 이 코드는 생극의 유효성·청탁·합화·위치별 힘을 통합해 격의 성립/성패를 확정하는 판정기가 아니다. 따라서 단순 십성 존재를 성립으로 바꾸지 않으며 승인 엔진의 단일 용신·희신·기신 미평가를 유지한다.

명리는 활동을 관찰할 질문을 제공한다. 직업 적합도 계산이나 진로 후보 순위에는 사용하지 않는다. 진로는 실제 아이 표현으로 우선 탐색하며 부모 기대와 관찰은 구분한다. 같은 명식도 관심이 다르면 후보가 달라지고, 관심이 없으면 다섯 개 모두 `general-exploration`으로 표시한다. 다섯 분야를 채우기 위해 개인화 근거를 만들어내지 않는다. 여섯 학령별 활동은 놀이→작은 경험→과목·학과 비교로 달라진다.

3~5년 계획은 주문시각을 고정한다. 알려진 생시의 실제 세운 근거가 있으면 전통적 학습 주제로 풀고, 생시 불확실·해당 연도 근거 부재면 일반 성장 계획으로 표시한다. 입춘·대운 교운일을 다시 계산하거나 시험 날짜·확률을 예측하지 않는다.

## 결과와 생성 계약

기존 `contract.mjs` v1과 새 `report.mjs` v2를 분리해 저장된 v1 계약을 변경하지 않는다. v2 장 구성은 `NEO_EDUCATION_REPORT_CHAPTERS`가 정본이다. 필드·근거 종류·참조를 로컬 스키마에서 엄격하게 확인한다.

`generateNeoEducationReport(env,{snapshot,intake,requestId},{provider?,onStage?})`는 `{report,generation}`을 반환한다. 개인정보 에이전트의 엄격한 입력 파서와 `toNeoEducationLearningContext`를 사용한다. 이름·생일·계정/프로필/동의 ID·연령 역산용 일부 값을 LLM payload에 넣지 않는다. 입력값과 원문은 로그에 기록하지 않는다.

공통 `CodeDestinyProvider`를 재사용한다. 2026-12-12부터 11개 서술 필드를 두 부분(chart 6필드·guidance 5필드)으로 나눠 병렬 생성한다. 부분마다 provider 스키마 minItems 합은 31 이하(28·23)이며, 400 스키마 거절이면 그 부분만 minItems를 뺀 스키마로 1회 다시 보낸다(`provider-schema-simplified`). 통과한 부분은 같은 실행 안에서 다시 부르지 않고, 실패·지적된 부분만 다시 쓴다. 두 부분을 합친 뒤 사실 교정과 의미검토 1회를 거친다. 최대 2시도, provider 호출 최대 8회(부분 4 + 대체 2 + 검토 2), 호출별 timeout 90초, 임계 경로 6호출 × 90초 = 540초로 600초 lease 안이다. 목표 총 9000~14000자, 부분 출력 24000토큰에 공통 thinking 여유를 더한다. 하한(6000자, 부분별 비례 몫)은 앞 시도에서만 재작성 근거이며 마지막 시도는 기록 후 전달한다. 한 부분이라도 없으면 결과를 내지 않는다.

1. 입력 enum·봉인 snapshot 검증.
2. 전통 후보·다섯 분야·연령활동·시기 계획·출처를 서버에서 구성.
3. 8장에 필요한 서술문 JSON 생성.
4. 구조·불법 참조·다른 근거 종류 인용·PII·위험 문구·지어낸 링크 검증. 실패한 원문은 다음 프롬프트에 전달하지 않는다.
5. 별도의 구조화 의미검토: 실제 기둥/십성·후보 상태와 모든 서술 대조, 관찰 출처 혼동, 진단·우열·진로 강제·미래 확정·연령 부적합 등을 판단. 미확인/false 하나라도 있으면 거부.
6. 안전한 실패 코드만 주어 최대 1회 교정. 승인된 의미검토 이후에만 서버 고정 데이터를 조립.
7. 마지막 `onStage('validating')`에서 호출자가 동의·lease·취소를 재확인한 뒤 저장으로 넘김.

독립 의미검토도 모델 판단이므로 무오류 보증은 아니다. 금지어만으로 의미검증이 완료됐다고 주장하지 않는다. 실 LLM 품질 검수·전문가 표본 검수 없이 판매를 열지 않는다. 큐의 외부 재시도까지 포함한 총 호출 한도는 work 상태의 상한으로 별도 제한한다.

`isSavedNeoEducationReport(report,{snapshot,intake})`는 저장 원문과 고정 자료의 일치만 확인하고 추가 모델 호출·결제를 하지 않는다. 구조·출처·후보가 바뀌거나 sample report이면 false다. 동의/소유권/결제/lease/DB 보관·환급은 fulfillment 호출자가 담당한다.

결과의 `catalogVersion`은 `neo-career-links-2026-11-29`로 고정한다. 판매된 결과가 생긴 뒤에는 이 버전의 출처·큐레이션·검증 의미를 덮어쓰지 않는다. 이후 내용 갱신은 새 버전으로 추가하고, 읽기에서는 저장된 버전 검증기를 유지해야 한다. 새 카탈로그로 과거 구매 원문을 재구성하거나 접근을 막아서는 안 된다.

## 무료 예시와 검증

`sample.mjs`는 허구라는 고지를 포함한 전체 화면 예시다. `isExample:true`, `semanticReview.status:'example-not-reviewed'`이며 실제 생성 결과나 동의 증빙으로 사용할 수 없다. 허구 컨텍스트는 봉인 snapshot이 아니다. 유료 실패 시 이 예시로 대체하지 않는다.

실행: `node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/saju/neo-education-curation.test.mjs` → 9 tests, 9 pass, 0 fail. 모든 모델 호출은 명시적인 주입 mock이다. 18분야·6학령·같은 일간 다른 월령/구조·같은 명식 다른 관심·부모 기대 구별·상호작용 후보·시각 미상·3~5년·8장 필수·위조출처·PII·진단/확률/강제·별도 의미검토·제한 repair·timeout·검토 후 동의 철회를 확인했다. 전체 공통 검사/타입 검사는 root가 취합한다.

로컬 화면 검수는 `scripts/lib/mock-neo-education.mjs`를 `scripts/mock-dev-api.mjs`가 호출한다. `CD_MOCK_DEV=1`이며 production이 아닐 때만 활성화한다. 기존 mock 로그인 후 프로필 두 별명, 목록, 완료 예시 원문을 읽을 수 있다. `POST /api/mock/neo-education`에 `{state:'failed'}` 또는 `{state:'queued'}` 등 지정 상태를 보내 재시도·취소 화면을 검수한다. 기본 첫 주문 ID는 `ne-11111111111111111111111111111111`이며 두 번째는 숫자 2를 32회 반복한다. 실제 시간에 따른 가짜 진척률은 만들지 않는다.

모든 응답은 `X-Code-Destiny-Mock:1`, `mockOnly:true`, `personalizationVerified:false`를 유지하고 결과도 `isExample:true`다. 모의 선택 가능 프로필은 실제 동의 증빙이 아니며 `intake/prepare`, `prepare`, `fund`는 판매 비활성으로 거부한다. mock handler는 운영 worker를 import하지 않는다. 네트워크·운영 DB·PG·LLM 호출은 없다. 프로세스를 재시작하면 모의 상태가 사라진다.

실행: `node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/saju/neo-education-mock-api.test.mjs` → 4 tests, 4 pass, 0 fail. opt-in/로그인, 개인정보 확인 미완료 표시, 판매 차단, 두 별명, read 입력 형태, 재시도·취소·철회, 프로세스별 격리와 localhost/mock 헤더를 확인했다.
