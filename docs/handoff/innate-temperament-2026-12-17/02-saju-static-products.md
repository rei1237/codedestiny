---
status: done
updated: 2026-12-17
next: "없음 — 조사 기록이다. 할 일은 ../innate-temperament-first-2026-12-17.md 를 본다"
---

# 조사 보고 — 사주 정적 결과 상품 (2026-12-17)

> 읽기 전용 조사 결과의 원문이다. 기준은 `origin/main` `a22fe7ea8d`(2026-12-16). 줄 번호는 그 시점 기준이며, 고치기 전에 다시 확인한다.
> 결정과 단계의 정본은 [인수인계 문서](../innate-temperament-first-2026-12-17.md)다. 보고서의 제안과 다르면 그 문서를 따른다.

**결론.** 명식 계산은 대부분 실제다. 셸 무료 화면의 운명 구조도와 `saju-career-style`은 이미 성향을 먼저, 명식 조합으로 푼다. 문제는 둘이다.

- 나머지 상품이 저마다 다른 규칙으로 성향을 정해, 같은 사람을 다르게 말한다.
- 헬스, 인연 장소, 오늘의 사주, 매력, 퀀텀, 에너지 카드는 판정 자체가 틀렸다.

표 읽는 법
- `W`는 저장소 루트(커밋 a22fe7ea8d)이다.
- "무료*"는 원래 유료이고 2027-02-12까지 무료다(`W/lib/payment/free-fortune-policy.mjs:2`).
- "재계산(핀)"은 저장본이 없어, 문구를 바꾸면 이미 산 사람의 결과도 바뀐다는 뜻이다.
- 파일 없이 적은 숫자는 같은 행에 있는 파일의 줄이다.

## 상품별 검수

| 상품 | 요금 | 쓰는 계산 | 첫 화면이 성향인가 | 성향 문장의 근거 | 주제로 이어지나 | 해시·무작위·꾸밈 | 다시 열 때 | 고칠 방향 | 노출 |
|---|---|---|---|---|---|---|---|---|---|
| 셸 운명 구조도(`saju_brain_reading`) | 무료 | 위치·통근·월령을 반영한 십성 | 예, 만세력 바로 아래 | 조합 수준(`W/js/core/saju/destiny-anatomy/engine.js:26`) | 결정·사람·일·돈까지 | 없음 | 재계산 | 공용 규칙과 1위를 맞춤 | 상 |
| 셸 한 줄 성향 | 무료 | 일주 | 예 | 일주 60종 고정문(`W/js/saju-engine.js:22741`) | 아니오 | 없음 | 재계산 | 유지 | 상 |
| `saju_natal_reading` | 무료 | 십성, 조후, 억부, 절기 | 일주부터 | 조합 수준. 억부만 신강·신약 2분(`W/worker/lib/saju-section/paid-natal-reading.src.js:187`) | 운의 방향까지 | 없음 | 재계산 | "공감형·주체형" 이름표 삭제 | 상 |
| 셸 재미 카드(`saju_fun_shared`) | 무료 | 오행, 십성, 신살 | 예, 유형 | 극T는 임의 가점(`W/js/core/saju/extremeTResult.js:313`) | 아니오 | 네컷 1% 무작위(`W/js/core/saju/reportDashboard.js:938`) | 재계산 | 극T가 읽는 조후 칸이 실제로 없음(extremeTResult 344). 이름 수정 | 중 |
| `/saju/free` | 무료 | 기둥, 오행, 신살 | 아니오 | 성향 문장 없음(`W/app/saju/free/FreeSajuGuided.tsx:182`) | 아니오 | 없음 | 재계산 | 공용 요약 추가 | 상 |
| `section_summary` | 유료 | 일간, 십성 개수, 최다 오행 | 예 | 일간 10종과 개수 1위 십성. 월지·격국 무시(`W/worker/lib/saju-section/paid-renderers.src.js:397`) | 재물·귀인 장이 최다 오행을 더 권함(1529, 1549) | 도화·역마를 글자 유무로 판정(1432, 1439) | 재계산(핀) | 월지 우선, 처방은 용신 기준 | 상 |
| `section_daewun` | 유료 | 일간, 월지, 강약, 대운 십성 | 예 | 조합 수준 | 일·돈·관계까지 | 없음 | 재계산(핀) | 공용 요약만 맞춤 | 중 |
| `rpt_healthReportCard` | 무료* | 오행 비율 | 아니오 | 아홉 글자 중 다섯이 같아야 "균형"(`W/worker/lib/saju-section/paid-health.src.js:312`) | 생활 습관. 전제가 틀림 | 없음 | 재계산(핀) | 평균 20%에 맞춘 기준 | 상 |
| `rpt_energyCoordCard` | 무료* | 용신 후보, 오행 | 아니오 | 성향 문장 없음 | 장소·행동 | "결핍도"가 100−비율(`W/worker/lib/saju-section/paid-energy.src.js:34`), 무작위(435) | 재계산(핀) | 결핍도 삭제 | 중 |
| `rpt_quantumCard` | 무료* | 십성, 합충, 조후 | 아니오 | 일간 자신도 비견으로 셈(`W/worker/lib/saju-section/paid-quantum.src.js:576`, 849) | 약함 | 없음 | 재계산(핀) | 일간 제외 | 중 |
| `rpt_skillTreeCard` | 무료* | 월지 가중 십성, 일주 | 예, 게임 직업 | 일간 10종과 십성 5묶음 조합 | 스킬 이름뿐 | 챕터가 나이−1(`W/worker/lib/saju-section/paid-skill.src.js:235`) | 재계산(핀) | 명식 근거 한 줄 추가 | 중 |
| `rpt_specialCharmCard` | 무료* | 지지 글자 | 예, 매력 유형 | 신살이 아니라 글자 개수(`W/worker/lib/saju-section/paid-charm.src.js:14`) | 매력 조언 | 퍼센트 공식(16, 21) | 재계산(핀) | 정본 신살 사용 | 중 |
| `rpt_villainCard` | 무료* | 십성, 강약 | 아니오 | 실제 십성으로 거르고 해시로 고름 | 관계 대처 | 해시(`W/worker/lib/saju-section/paid-villain.src.js:121`, 520, 826) | 재계산(핀) | 십성 순위로 고르기 | 중 |
| `rpt_secretHouseEntryCard` | 무료* | 화면에서 고른 일간 | 아니오, 게임 | 일간 10종 | 아니오 | 무작위(`W/worker/lib/saju-section/paid-secret-house.src.js:640`) | 재계산(핀) | 내 일간을 기본값으로 | 하 |
| `animal-destiny-unlock` | 무료* | 일지 십이운성 | 예, 동물 | 12종 고정문 | 탭별 조언 | 없음 | 재계산(핀) | 공용 요약을 먼저 | 중 |
| `tetogen_deep_report` | 무료* | 십성 개수, 강약 | 예, 유형 | 임의 가점 | 약함 | 40·32·28·25점(`W/js/saju-engine.js:26504`) | 재계산(핀) | 점수는 보조로 | 중 |
| `saju-compat-light` | 유료 | 일간, 십성, 강약 | 점수 다음 | 조합 수준. 동률은 월지로(`W/js/saju-engine.js:24335`) | 소통·주의점까지 | 없음 | 저장본 | 공용 문장 공유 | 중 |
| `saju-guardian-unlock` | 유료 | 일주 동물, 오행 | 예 | 같은 틀에 이름만 교체(`W/app/_lib/fortune/ganjiGuardianSprite.ts:236`) | 아니오 | 없음 | 재계산(핀) | 일간·월지 조합으로 재작성 | 중 |
| `destiny-bias-analyze` | 무료* | 두 사람 일간·지지 | 아니오, 케미 점수 | 내 성향 없음 | 덕질 조언 | 이름 해시(`W/app/saju/destiny-bias/engine/destinyBiasMeta.ts:71`) | 저장 없음 | 내 성향 한 줄 먼저 | 중 |
| `destiny_meeting_place` | 무료* | 일간, 일부 오행 | 일부 | 일간 10종. 십성은 늘 "인성"(`W/components/fortune/destiny-meeting-place/destinyMeetingPlaceEngine.ts:323`) | 장소. 전제가 틀림 | 신살 늘 없음(327), 순서는 해시(336) | 저장 없음 | 십성·용신·신살 전달 | 상 |
| `love-code` | 무료* | 두 사람 궁합 | 아니오 | 상대 캐릭터 성향만(`W/app/saju/love-simulation/_components/LoveSimulationEngine.tsx:1108`) | 선택지 해설 | 결말은 선택 점수 | 저장 없음 | 내 연애 성향 한 줄 | 중 |
| `daily-fortune-reading` | 무료* | 일간, 강약, 십성, 일지 | 아니오, 오늘 기둥 | 성향 문장 없음 | 오늘 행동 | 행운 색·숫자 해시(`W/lib/fortune/scroll-lucky.mjs:85`) | 날마다 계산 | 보완 기운을 용신으로 | 상 |
| `/fortune/2027`, 띠별 | 무료 | 띠, 세운, 월건, 삼재 | 아니오, 개인 아님 | 규칙 기반(`W/lib/fortune/new-year-sign.ts`) | 띠별 조언 | 없음 | 고정 글 | 무료 사주로 연결 | 중 |
| `/saju/monthly` | 무료 | 월건, 십성 | 일부 | 일간 10종 | 월 조언 | 없음 | 고정 글 | 등록 달이 2026-09뿐(`W/lib/saju/ilgan-monthly-registry.mjs:9`). 이번 달 추가 | 중 |
| `flower-fc` | 무료 | 오행, 용신, 강약, 조후 | 예, 꽃의 이유 | 점수에 쓴 사실만 | 꽃말 | 0.1점 미만 해시(`W/worker/lib/destiny-flower-engine.js:4308`) | 저장 없음 | 공용 문장 공유 | 하 |
| `saju-career-style` | 무료* | 일간, 월지, 격국 | 예 | 조합 수준(`W/lib/saju/career-style/report.mjs:36`) | 강점·환경·직종까지 | 없음 | 구매자는 저장본 | 조사 오류만 수정 | 중 |
| 유명인 사주 | 무료 | 일간, 일지 | 예 | 일간 10종과 지지 12종 조합 | 인물 해설 | 문구 해시(`W/lib/famous-saju/celebrity-saju-service.ts:1594`) | 고정 글 | 월지 반영 | 하 |
| 시빌라 정적부 | 유료 | 일간, 십성 개수 | 예 | 일간 10종, 개수 1위(`W/js/sibyl-system.js:580`) | 본문은 LLM | 없음 | 저장본(문서 기준) | 프롬프트 판과 함께 월지 우선 | 중 |
| 띠·별자리 | 무료 | 띠, 별자리 | 아니오 | 24종 고정 키워드(`W/lib/fortune/sign-profiles.ts`) | 약함 | 없음 | 고정 글 | 유지 | 하 |

인수인계 문서 557행은 `saju-compat-light`를 핀 대상으로 적었지만, 코드는 화면 글을 저장해 그대로 연다(`W/worker/routes/compat-result-archive.js:98`).

## A. 같은 사람에게 다르게 말한 예

모두 모듈을 실행해 얻은 문장이다. 명식은 庚午 辛巳 庚辰 辛巳, 일간 경금, 신약, 편관격이고 비겁과 관성이 함께 발달했다.

| 상품 | 이 사람에게 한 말 |
|---|---|
| 운명 구조도 | "스스로 방향을 정하고 책임감으로 버티는 사람" (정본과 같은 방향) |
| `saju-career-style` | "핵심을 가르는 실행형" (정본과 같은 방향) |
| `saju_natal_reading` | "섬세하게 살피고 함께 가는 공감형" |
| 극T 카드 | "극한 냉정형", 85점 |
| 테토/에겐 | "저자극 관찰자형" |
| `section_summary` | "승부욕의 화신", "지면 잠이 안 오는" 성격 |
| `rpt_specialCharmCard` | "낯선 곳에서 빛나는 자유로운 매력가" (역마 55%. 정본 신살에는 역마가 없다) |
| `animal-destiny-unlock` | 거절을 미루는 보호형 아기양 |
| `destiny_meeting_place` | 인성형 |

공감형, 극한 냉정형, 저자극 관찰자형은 코드상 한 무료 화면에 같이 나온다. 여러 명식으로도 재 봤다.

- **성향 1위:** 무작위 명식 3,000개에서 공용 규칙(발달한 십성과 월지 본기)에 드는 비율은 운명 구조도 93%, 종합 15장 91%, 퀀텀 87%다. 종합 15장은 43%에서 1위가 동률이고, 그때 글자 순서로 정한다.
- **헬스:** 60개 중 44개 명식에서 다섯 오행이 모두 "매우 약함"이나 "보완 필요"다.
- **인연 장소:** 225개가 모두 "인성형"이다.
- **오늘의 사주:** 2026-12-16을 목이 들어온 흉일(33점)이라면서, 같은 카드에서 보완할 기운으로 목을 권한다. 300개 중 131개에서 권한 기운이 그 사람의 기신 후보였다.

## B. 공용 성향 요약

정본은 `W/worker/lib/saju-temperament.js`(십성별 욕구·강점·그림자)와 `W/worker/lib/trait-profile/saju-kb.js`(일간 10종, 십성 장면)로 두기를 권한다. LLM 상담이 이미 쓰는 재료라 정적 결과와 말이 맞는다. 둘은 합쳐 약 30KB이고 명리 표 하나만 가져와 브라우저에서도 쓸 수 있다. `trait-profile/saju.js`는 무거운 계산을 끌어오므로 셸에 넣지 않는다.

1. **새 모듈:** `W/lib/saju/temperament-summary.mjs`를 둔다. 일간, 월지 본기 십성, 발달한 십성(동률이면 모두), 강약에 맞는 조절법 순서로 3~4문장을 돌려준다. 강약은 `power` 칸으로 넘긴다. `isStrong`만 넘기면 비어 버린다.
2. **셸:** 새 칸을 만들지 않는다. 운명 구조도가 이미 그 자리이므로, 1위가 어긋나는 7%만 맞추고 표본 시험을 둔다. 다른 셸 카드에 요약이 필요하면 `W/lib/saju/reading-depth-public.mjs`에서 내보내고 `node scripts/build-saju-reading-depth.mjs`로 `W/js/core/saju/reading-depth.generated.js`를 다시 만든다.
3. **서버 본문:** `W/worker/lib/saju-section/report.js:376` 옆에서 요약을 계산해 별도 칸으로 돌려준다. 라우트가 결과를 그대로 펼치므로(`W/worker/routes/saju-section.js:223`) `W/js/core/saju/section-client.js`가 본문 위에 붙이면 된다. 본문은 그대로라 핀이 필요 없다.
4. **본문 수정:** `paid-*.src.js`를 바꾼 뒤 `W/scripts/extract-saju-section-runtime.mjs`로 `runtime.generated.mjs`를 다시 만든다.
5. **app 화면:** `lib`을 바로 import한다. 루트 js를 고쳤으면 `npm run sync:public`과 `npm run verify:public-mirror-fresh`로 마친다.

걸리는 시험은 둘이다.
- `W/__tests__/ui/saju-section-server-gate.static.test.js`는 목록에 적힌 유료 본문 문장이 브라우저 파일에 들어가면 막는다.
- `W/__tests__/ui/saju-bundle-free-surface.static.test.js:35`는 한 줄 성향을 60갑자 한 문장으로 묶는다. 그래서 그 줄은 그대로 둔다.

**정할 일은 하나다.** 고친 본문을 이미 산 사람에게도 보일지다. 요약을 덧붙이는 일은 이 결정 없이 할 수 있다. 판정이 틀린 카드는 정정이므로 모두에게 새 본문을 보이는 쪽을 권한다.

## C. 먼저 손댈 10개

1. 셸 무료 화면: "공감형·주체형", 극T, 테토/에겐의 성향 말을 운명 구조도와 맞춘다.
2. 오늘의 사주: 가장 적은 오행을 권하는 `W/worker/lib/today-saju-detail.js:321`을 용신 기준으로 바꾼다. 행운 색도 맞추고 성향 한 줄을 넣는다.
3. `/saju/free`: 공용 요약을 더한다.
4. `section_summary`: 주 십성, 재물·귀인 오행, 신살, 조사 오류("겁재이", "쇠은")를 고친다.
5. `rpt_healthReportCard`: 약함·균형 기준을 고친다.
6. `destiny_meeting_place`: 십성·용신·신살을 엔진에 넘긴다.
7. 퀀텀·매력·에너지 카드: 일간 제외 집계, 정본 신살, 결핍도 표기를 고친다.
8. 동물점: 공용 요약을 먼저 보인다.
9. `saju-guardian-unlock`: 3,000원인데 60일주가 같은 틀이라 새로 쓴다.
10. 월운은 이번 달을 채우고, 최애와 `love-code`에는 내 성향 한 줄을 넣는다.

## 확인하지 못한 것

- 브라우저 화면, 시험, 빌드는 돌리지 않았고 파일도 바꾸지 않았다.
- 노출 등급은 접속 통계 없이 자리와 요금으로 매긴 추정이다.
- 인연 장소 수치는 기기 계산 경로 기준이다. 운영에 `NEXT_PUBLIC_ANIMAL_DESTINY_SAJU_ENDPOINT`가 설정돼 있으면 다를 수 있다.
- 시빌라 저장 방식은 문서로만 봤다.
