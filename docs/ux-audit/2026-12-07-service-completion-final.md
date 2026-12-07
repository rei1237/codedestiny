# 꿀꿀 운세 서비스 완성 — 최종 보고 (2026-12-07)

지시서 `docs/prompts/2026-12-05-service-completion.md` §12 의 8항목 보고다. 근거는 인수인계 문서 `docs/handoff/service-completion-2026-12-05.md`(Phase 결과 절)와 기준선 `docs/ux-audit/2026-12-05-service-completion-phase0.md` 다. **실측**은 측정 스크립트·화면·명령 출력으로 잰 값이고, **추정**은 따로 표시한다. 합격선에 못 미친 칸은 미달·미검증으로 그대로 적는다.

## 0. 운영 반영

- 배포: `Release Cloudflare Pages and Worker` run **47773221063**, 대상 `0b1cd42a45`, success(2026-12-07). 다른 세션이 dispatch 했고 사용자 승인(2026-12-07 "마무리 후 운영에 반영된것까지 확인해") 범위다. 이 배포에는 다른 세션 커밋 9a43e5c04a·7079cc1794·30e4de282a·b1d6506559 도 들어 있다.
- `0b1cd42a45` main CI: PR CI 47772909784 success · Yeongnyangi Browser Shadow 47773212286 success · Main drift watchdog success. 알려진 red 2건(Secret Scan 47772909776 — gitleaks 오탐 `worker/lib/saju-section/runtime.generated.mjs:14`, AI Locale Gate 47772909849 — 원장 미등록 2건)은 이 작업 범위 밖이다.
- 운영 확인(2026-12-07, 읽기 전용: curl 로 HTML, Playwright headless 390×844 로 렌더 뒤 `document.body.innerText` 계수와 캡처. 로그인·결제·폼 제출 없음. 캐시를 피하려고 추적 키 `?utm_source=cdverify…` 를 붙였다. 다른 쿼리 키는 워커가 `/ggulggul/` 로 302 한다)

| 확인 항목 | 결과 | 근거(실측) |
|---|---|---|
| `/` "연이의 꽃정원" 카드 | 반영됨 | innerText "연이의 꽃정원" 2 · "큰 주제를 골라 한 권으로 읽어요" 1 · "세부 고민별 상담" 1. visual-checker: 두 카드가 보이고 5초 차이가 읽힘 |
| `/` 신뢰 줄 | 반영됨(화면은 부분) | innerText "10년 경력 명리학자 박병하가 설계한 사주 상담" 2. 첫 방문 캡처에서는 쿠키 배너가 그 줄을 가린다 |
| `/ggulggul/` 히어로 "큰 주제를 골라 한 권으로 읽는 연이의 꽃정원" | 반영됨 | innerText 1. visual-checker PASS(전폭 주 버튼 하나, 대비 6.22:1) |
| `/ggulggul/` "운영진이 고른 상담" | 반영됨 | innerText 1, HTML 4 |
| `/yeongnyangi/` "내 고민 분야 고르기" | 반영됨 | innerText 1. 금색 CTA 아랫부분이 첫 방문 쿠키 배너에 가림(visual-checker 조건부) |
| `/yeongnyangi/` 등급표 | 반영됨 | "필요한 깊이만큼만 골라요" 1, HTML 에 8·14·19·30·35·45챕터. "FORTUNE SOUL CAT" 0 |
| `/new-year-ai-consultation/` 상품명에 "전문가 상담" 없음 | 반영됨 | innerText·HTML 모두 "전문가 상담" 0. "전문가"가 남은 곳은 meta keywords "전문가 신년운세"와 면책 "전문가 개별 검수 확인 전"뿐(의도된 유지) |
| 상세 시트 제목에 "기능 상세" 없음 | 반영됨 | `/ggulggul/` 대표 상담 시트 제목 "상담 안내", 시트 안 "기능 상세" 0 · "전문가 상담" 0, 시트 scrollHeight 2,390(3화면 2,532 이내), 30,000원·CTA 보임(visual-checker PASS) |

- 관찰(결함 판정 아님): 운영 `/ggulggul/` HTML 의 그림 alt "드림 타로 — 꿈의 잔향을 전문가 상담 문장으로 봉인" 1곳이 남아 있다(상품명이 아니라 그림 설명). 첫 방문 쿠키 배너가 `/`·`/yeongnyangi/`·신년 페이지 하단 약 23%를 덮는 것은 전과 같다.
- 캡처는 로컬 스크래치(정리됨). visual-checker 판정: `/ggulggul/`·시트 PASS, `/`·`/yeongnyangi/`·신년 조건부(세 장 모두 쿠키 배너 가림 한 가지 원인).

## ① 완료 기준(§10) 칸별 판정

| 축 | 합격선 칸 | 판정 | 근거 |
|---|---|---|---|
| 차별화 | 5초 표 세 화면 "무엇을 얻는가 / 무엇이 다른가" | **합격** | Phase 0 차이 부분·아니오·아니오 → Phase 2·6 3/3 예(visual-checker), 운영 캡처도 3/3 |
| 차별화 | 12개 접점 전부 축과 일치 | **미달·미검증** | Phase 2 판정 5/12(1·2·3·4·12). 5·7·8·9 는 Phase 1·5·6 에서 손댔지만 12접점 표로 다시 판정하지 않았다. 6(결과 첫 화면)·10(공유 카드·OG)·11(title, 유지 결정)은 변경 없음 |
| 차별화 | 화자 말버릇 침범 0 | **부분** | 다른 화자의 '~냥' 0건(git grep). 영냥이 카메오 약 20줄·영냥이 범위의 '당신'·'편지' 3건은 사용자 결정 대기(⑦) |
| 차별화 | 영냥이 표기 한 벌 | **부분** | 헤더·진입 장면 "영냥이" 하나(운영 "FORTUNE SOUL CAT" 0). 영냥이 보관함 "Yeongnyangi" 영문 노출이 남음 |
| 매력 | 첫 방문 30초 안 무료 결과 하나 | **미검증** | 이번 작업에서 재지 않았다 |
| 매력 | 첫 화면 가장 큰 행동 하나 | **부분** | `/ggulggul/` 합격(390 전폭 CTA 면적 1위), `/yeongnyangi/` 합격(보정 기준: 고민 분야 고르기 CTA, 칩 자체는 첫 뷰포트 밖), `/` 는 두 카드 동등(설계상 두 갈래) |
| 구매 동선 | 대표 6개 `/` → 결제 선택창 직전 5탭 이내 | **미달 0/6** | 14~24탭 → 11~17탭(신년 11·초융합 13·연애 비책 17·인생의 책 15·인연의 서 15, 영냥이 16 재측정 안 함). 입력 탭 4~6이 남는다 |
| 구매 동선 | 결제 전 누적 스크롤 Phase 0 대비 절반 이하 | **미달 0/5** | 신년 2,367→1,993 · 초융합 10,431→9,654 · 연애 비책 1,801 이상→1,823 · 인생의 책 2,112→1,959 · 인연의 서 3,751 이상→2,781. 영냥이 재측정 안 함 |
| 구매 동선 | 이름·가격·약속 대조표 불일치 0 | **미달** | 약 16 → 5(초융합 "초융합 운세", 인연의 서 결제창 제목 잘림, H1 2곳은 검색 의도로 유지) |
| 구매 동선 | (보조) 로그인 왕복 뒤 입력 보존 | 합격 | 1/6 → 6/6, "+α"(로그인 진입점 없음) 5 → 0 |
| 전달 신뢰 | 42칸 모두 통과(mock) | **미달** | 통과 0·미달 42 → **통과 22 · 미달 20 · 화면 미검증 0**(Phase 1 재측정). 사유는 ⑥ |
| 전달 신뢰 | 운영 재조회·건별 처리표 문서 | **합격** | `docs/operations/PAYMENT_DELIVERY_AUDIT.md` "2026-12-06 재조회" 절, 결정 7 종결(사용자 원문 인수인계 문서) |
| 상세 | 대표 6개가 공간별 틀을 따름 | **합격** | 꿀꿀 5개 틀 ①~⑨ 대조표(⑦ 후기는 데이터 없음 → 규칙대로 생략), 영냥이 틀 ①~⑧ |
| 상세 | 시트 3화면 이내 | **합격** | 390 시트 7,420~8,586 → 2,113~2,505(한도 2,532). 운영 신년 시트 2,390 |
| 상세 | 폼 또는 CTA 가 첫 2화면 안 | **합격(여유 작음)** | 첫 입력 y: 신년 1,275 · 연애 비책 1,354 · 인생의 책 1,334 · 인연의 서 673 · 초융합 1,600(한도 1,688) · 영냥이 CTA 1,085. 실기기 주소창 때문에 초융합 여유 18~40px(추정) |
| 상세 | "전문가"와 "AI 생성" 충돌 0 | **합격(대표 6개)** | 신뢰 문장 `lib/brand/founder.ts` `detailTrust` 하나 + AI 고지 한 묶음. 대표 외 ziwei-ai 제목 "자미두수 전문가 상담" 등은 범위 밖 |
| 마감 | 금지어 고객 노출 0 | **부분** | 한국어 화면 0. 전체 1,205 → 535, 남은 것은 en 로케일 값("Account"·"Show"/"Hide"), 주석·검색 키 |
| 마감 | 계정 4곳 비로그인·빈·오류 같은 틀 | **미달 10/12** | Phase 0 3/12 → 10/12. 남은 2 = `/points/` 빈·오류에서 교환소 오류 줄이 탭바 밑 7px 비침(mock 401 산물, 추정) |
| 마감 | 여정 중 주인 없는 톤 0 | **부분** | 로그인·가입이 영냥이 출발이면 밤 표면. 앱 안 링크로 로그인을 열 때 로딩이 잠깐 네오 톤일 수 있음(미검증) |
| 품질 게이트 | `check:fast` | 합격 | Phase 1~6 각각 통과(critical 자동 승격, node 6,501~6,508/0, jest 9,662~9,663 통과·1 건너뜀) |
| 품질 게이트 | `check:pre-push` | 합격 | 매 push 전 통과(인수인계 문서 push 기록) |
| 품질 게이트 | 결제 검증기 4종 · `verify:paid-llm-delivery` | 합격 | payment-freeze·choice-parity·copy-dictionary·legal-copy PASS(Phase 1~6), paid-llm-delivery PASS(Phase 1) |
| 품질 게이트 | `measure:touch-targets` 미달 0 | **미달** | `/ggulggul/`·계정 화면 0. `/` 1건·`/yeongnyangi/` 4건·`/reviews/` 1종이 기존 링크(이번 변경 영역 아님) |
| 품질 게이트 | `measure:mobile-routes` 가로 넘침 0 | 합격 | OF-C 0. OF-A 는 장식층(cd-atmos, 마퀴)뿐 |
| 품질 게이트 | 대비 4.5:1 | 합격 | 계정 카드 최저 5.41, 가격 범위 7.7~8.0, TOP5 1,506측정 미달 0 |
| 품질 게이트 | SEO 동반 점검 기록 | 합격 | Phase 2 §14-4, Phase 3·4·6 결과 절. title·description·H1·canonical·hreflang·robots 불변, sitemap 서명 커밋 |
| 회귀 없음 | 결제 게이트·가격·상품 구성·보관함 분리·재열람 불변, 동결 해시 | 합격 | paid-gate-auditor PASS·조건부 PASS(조건 반영), verify:payment-freeze PASS, 동결 렌더러 3종·`billing-client.ts`·`useCoinGate.ts`·`portone.ts` 미수정 |

## ② 5초 표와 12개 접점 전후

5초 표(390, visual-checker 가 캡처만 보고 판정):

| 경로 | Phase 0 얻는 것/차이 | Phase 2 후 | Phase 6 최종 | 운영(2026-12-07) |
|---|---|---|---|---|
| `/` | 예/부분(안내 문장이 배너에 가림) | 예/예 | PASS(가격·신뢰 단서 일부) | 차이 읽힘, 신뢰 줄은 배너에 가림 |
| `/ggulggul/` | 예/아니오(영냥이를 가리키는 글자 0) | 예/예 | 라 항목(첫 화면 가격·신뢰)만 미달 | PASS |
| `/yeongnyangi/` | 예/아니오 | 예/예 | PASS(배너 닫으면) | 차이 읽힘, CTA 아래 절반 배너에 가림 |

12개 접점(지시서 §3.5):

| # | 접점 | 전 → 후 | Phase |
|---|---|---|---|
| 1 | `/` 두 카드 | "꿀꿀운세 — 사주·타로부터 주제별 상담과 웹툰까지" / "영냥이 — 내 질문과 상황에 맞춰…" → "연이의 꽃정원 — 큰 주제를 골라 한 권으로 읽어요" / "영냥이 — 세부 고민별 상담 · 1만 원부터" + 신뢰 줄 | 2 |
| 2 | 랜딩 히어로 | 꽃정원 "마음에 걸린 고민부터…" → "큰 주제를 골라 한 권으로 읽는 연이의 꽃정원이에요." + 영냥이 3차 링크 / 영냥이 CTA "고민 적고 운세 고르기" → "내 고민 분야 고르기" | 2 |
| 3 | 상세 첫 문장 | 초융합 "정해진 목차로, 여섯 체계를 한 권에." / 오마카세 "내 질문 하나에, 여섯 체계가 답해요." | 2 |
| 4 | 입력 화면 | 신년 "이 리포트가 가장 먼저 답할 초점", 영냥이 고민 분야 칩 10개 펼침, 꽃정원 검색 → "이 고민, 영냥이에게 바로 물어보기" | 2 |
| 5 | 결제 대기 | 상태 문구 한 벌·약속 문장 상수 | 1 |
| 6 | 결과 첫 화면 | 변경 없음(축 판정 안 함) | — |
| 7 | 보관함 제목·빈 상태 | `/records/` "첫 권을 채워 보세요", 영냥이 "첫 질문을 남겨 보세요", 공용 AccountStateCard | 5 |
| 8 | 후기 섹션 | 후기 10개 기준, 미만이면 본문만 | 6 |
| 9 | 이용권 상점 | 꿀단지 묶음 제목·적용 범위 칩·소멸 규칙 첫 줄 | 5-4 |
| 10 | 공유 카드·OG | 변경 없음 | — |
| 11 | title·description | 변경 없음(공식명 유지 결정) | — |
| 12 | 서로를 잇는 링크 | 다리 "달빛 따라, 연이의 꽃정원으로.", 연이·네오 "리포트를 읽은 뒤 이어 묻는 상담" | 2 |

축과 맞췄다고 **판정한** 접점은 5/12(1·2·3·4·12)이다. 5·7·8·9 는 바뀌었지만 12접점 축 판정을 다시 하지 않았다(미검증).

## ③ 대표 6개 여정 전후 (390, mock, 비로그인 시작 → 결제 선택창 직전)

| 상품 | 탭(전환/입력/합계) 전 → 후 | 누적 스크롤 전 → 후 | 로그인 왕복 입력 보존 | 첫 입력 y 전 → 후 | 시트 높이 전 → 후 |
|---|---|---|---|---|---|
| 신년운세 | 8/6/14 +α → 7/4/11 | 2,367 → 1,993 | 0/5 → 5/5 | 1,852 → 1,275 | 8,550 → 2,113 |
| 초융합 | 9/8/17 → 8/5/13 | 10,431 → 9,654 | 0/4 → 4/4 | 1,700 → 1,600 | 7,591 → 2,245 이하 |
| 연애 비책 | 14/10/24 +α → 11/6/17 | 1,801 이상 → 1,823 | 0/5 → 5/5 | 2,022 → 1,354 | 7,896 → 2,217 이하 |
| 인생의 책 | 11/8/19 +α → 10/5/15 | 2,112 → 1,959 | 0/4 → 4/4 | 2,059 → 1,334 | 8,513 → 2,505 |
| 마스터 인연의 서 | 14/8/22 +α → 10/5/15 | 3,751 이상 → 2,781 | 0/4 → 4/4 | 오버레이 1,764 → 673 | 4,465 → 2,314 |
| 영냥이 사주 고등어 | 9/7/16 → 재측정 안 함 | 1,554 → — | 보존(전부터) | CTA 1,523 → 1,085 | 시트 없음 |

- "+α" = 로그인 진입점이 없어 주소를 직접 쳐야 했던 몫. 5개 모두 사라졌다.
- 전체 운세 시트(Phase 6): 기본 카드 24 → 14, 보이는 칩 31 → 9, 390 시트 스크롤 높이 11,615 → 7,775.
- 캡처: 로컬 스크래치(정리됨). 판정은 각 Phase 에서 visual-checker 가 했다.

## ④ 수정 범위·의도·유지한 정책 (Phase 별)

모든 커밋은 `origin/main` 에 들어갔다(마지막 이 작업 커밋 `a329fa389a`, 배포 대상 `0b1cd42a45` 의 조상). 표의 SHA 는 인수인계 문서 기록 그대로이며 Phase 5 는 rebase 전 SHA 다. 같은 제목의 커밋이 main 에 있다(`git log origin/main --oneline | grep <제목>`). Phase 1~4·6 의 SHA 는 main 에 그대로 있다(merge-base 로 확인).

| Phase | 커밋(대표, 인수인계 문서 기준) | 의도 | 유지한 정책 |
|---|---|---|---|
| 0 | 3708132c3b(→938c07fad3) | 기준선 문서 | 문서만 |
| 1 (RED) | e81b2d053c·d53a0b4eb6·839ee1378c(재발 방지: 알림 범위·감사 정확도·휴먼디자인 결제 참조), 39d100f0ab 상태 문구, c3b761d767 약속 문장, a0ee5411c4 | 멈춘 유료 주문이 완성·자동 환불·운영자 알림으로 끝나게, 상태 문구 한 벌 | 결제 동결 파일·렌더러, `js/destiny-profile.js`, 결제 재개 반환값 불변. 운영 DB 쓰기·환불 없음 |
| 2 | 937703b1b0·95ba3f3696·0da3c56b35·f43bfc9dee·97573b28dc(단독)·f8986eb88b·7de22fcf0a·b66dbebfe4·7b16b82828, d3a18e5f06(Shadow 회귀 수정) | 두 공간 차별화 | 공식명 "꿀꿀 운세"·URL·title·JSON-LD·가격·상품 불변 |
| 3 | d7a9d5ceed·6fe42cd648·93480eece6·f6d54c4c0f·0be4183667·24ab13cd80(결제 이름, 단독)·31c30ab00d·a6711b7b37·8a7333de0c | 출생 입력, 로그인 벽 입력 보존, 시트 요약, 폼 앞으로, 이름 한 벌 | `billing-client.ts` 불변, 엔진 계약(시간 모름 = "") 불변, 옛 주문 productName 스냅샷 유지, 제목·H1 불변 |
| 4 | 45f4abc36d·ea33cbb0f3·38caa603ab(단독)·e5b0d4bee5·0c834d31ef·825ec56b2a·340773afd0·170ff1fb4f·9d3d62050c·9b23f87e8b·adaa46a08c·2833ffdc0d·bd4c191088·1eed376bf7·ae76a93d63·7fbcb09a2f·b98ebc955d | 상세 틀, 영냥이 장 수 판매 계약값, B1~B7 | 생성 JSON 직접 수정 없음, 본문 삭제 없음(접힘·순서만) |
| 5 | 이름 df5c5f535f·939fc2c454·153ca356ea·9528ecb403·812e4a23ad, 셸 b2865aaf77·41b8c18b32·ab9e00a99f, 계정 7c9ab7d7db·d0a519c4fc·5f6e3c2bff·d2b85dac39·8b92d71a70·7b90fa02ad·75a1331e4b, 톤 778e670498·82f53c1b44·0e9d277e1f, 5-4 상점 2301a94a8c(RED 단독)·fee0e89483, polish·sitemap | 금지어, 계정 3상태, 톤, 이용권 상점 | 이용권 정책·가격·판매 목록(`SERVICE_PACK_SALE_IDS=[]`) 불변(rebase 전 SHA) |
| 6 | 4b9abbcc38·2b49dd440e·5ce2c5cc81·53cd1095fe·c24a0f419b·756581c62c, c45669469e(토스 테스트 경계) | 후기 10개 기준, 운영진이 고른 상담, 가격 범위, 기본 보기 14개, 고민 칩 주 분류 | 표시만. 카탈로그 88개·필터 기능 삭제 없음 |
| 7 | 1202ec87ed(→e311f869bd) | 열린 인수인계 분류(끝남 39·유효 96·무효 26) | 다른 세션 문서 상태 불변 |

## ⑤ 실행한 명령과 출력 요약

- `npm run check:fast`(Phase 마다, critical 자동 승격): 전부 exit 0. 예) Phase 5 node 6,508/0·jest 9,663 · Phase 6 jest 538 스위트 9,663 PASS(1 skip).
- `npm run check:payment`: Phase 1·5 exit 0. 결제 verify 9종(freeze·choice-parity·copy-dictionary·legal-copy 등) PASS. `verify:paid-llm-delivery` PASS.
- `npm run check:pre-push` → `git push origin HEAD:main`: 2026-12-06 `2dabefcf3c..629e79a6b2`, 2026-12-07 Phase 3 이후 push 들, 최종 `0b1cd42a45` 포함.
- `node scripts/audit-paid-orphans.mjs --db code_destiny`: 운영 읽기 전용 **1회**(2026-12-06), 결과 `docs/operations/PAYMENT_DELIVERY_AUDIT.md`.
- `verify:all-fortunes-journey`(9 viewports OK), `verify:mobile-journeys` 통과, `verify:sitemap-drift` OK, `verify:hero-contrast`·`verify:mobile-detail-nonintrusive`·`verify:feature-marketing-schema`·`verify:public-mirror-fresh` 통과, `verify-popular-top5-contrast` 1,506측정 미달 0, `verify:krw-copy-canonical` PASS.
- `measure:locale-text-fit`(12로케일): 대표 화면 신규 0, `/fusion-fortune/` ja 신규 2(이번 diff 밖 요소).
- `node scripts/verify-yeongnyangi-browser.mjs`(mock): 환불 시나리오 4건 PASS, chromium 매트릭스 71건 PASS.
- 운영 배포 run 47773221063 success, 운영 확인은 §0.

## ⑥ 미검증·남은 위험

결제 후 42칸 중 미달 20칸(Phase 1 재측정, mock + 주입):

| 상품 | 미달 칸 | 통과 |
|---|---|---|
| 신년운세 | ④·⑤(A) · ⑥(B) · ⑦(C) | 3/7 |
| 초융합 | ②(A·D) · ④(A·D) · ⑤(A) · ⑥(B) · ⑦(C) | 2/7 |
| 연애 비책 | ④(A) · ⑤(A·E) · ⑥(B) | 4/7 |
| 인생의 책 | ③(F) · ⑤(A·E) · ⑥(B) | 4/7 |
| 마스터 인연의 서 | ③(F) · ⑥(B) | 5/7 |
| 영냥이 사주 고등어 | ③(F) · ⑥(B) · ⑦(G) | 4/7 |

- **A(8칸)**: 동결 공용 복귀 카드 "결제가 완료되었습니다 … 지금 열기"(`js/destiny-profile.js:5164-5178`)가 실패·환불에도 뜬다. 고치려면 결제 재개 반환값 계약 변경 + `billing-client.ts:474` 캐시 핀 재기록 + `verify-payment-freeze --update` 가 연쇄된다. **별도 결제 RED 작업 필요**(후보: 서버가 `refunded===true` 를 돌려줄 때만 true 반환).
- **B(6칸)**: PG 리다이렉트 취소·실패 alert 의 "(PAYMENT_CANCELLED)" 코드 노출(같은 파일 4985-4988)과 동결 인페이지 취소 시트. **별도 결제 RED 작업 필요**. 비취소 실패의 코드 노출은 `__tests__/ui/direct-payment-resume.behavior.test.js:407-421` 가 문의 단서로 고정하므로 취소 분기만 고친다.
- C: `/records/` 두 줄 행의 "다시 보기"가 하단 내비에 가림. D: 초융합 5분·자동 재시도 제목 "상담이 중간에 멈췄어요", 재시도 중 문장 없음. E: 연애 비책·인생의 책 환불 문구가 "환불 예정"이라 말하지 않음(결제 문구 감사 필요). F: 재방문 진행 조회·라우팅이 없음(새 조회 필요). G: 영냥이 보관함 고객센터 토글 무게.
- 그 밖의 미검증: 첫 방문 30초 무료 결과(안 잼), 12접점 6~11 재판정, 영냥이 여정 재측정, iOS Safari 상점 진입 맞춤, 실기기 주소창 높이(초융합 입력 여유 18~40px), 휴대폰 mock 시트 CTA "가격을 확인하지 못했어요"(로컬 가격 API 로 추정), 재발 방지 3커밋의 운영 동작(알림 메일 수신은 사람이 확인), F4 `GEMINI_MONTHLY_BUDGET_USD` 운영 설정 여부.
- 위험: App Router 탭바가 108px 로 커져 고정 bottom 값(`activation.module.css .entry` 등)을 더 덮을 수 있다. 첫 방문 쿠키 배너가 `/`·`/yeongnyangi/` 의 신뢰 줄·CTA 아래쪽을 가린다(운영 캡처 실측).

## ⑦ 남은 질문(사용자 결정)

1. 결제 RED 후속(A 동결 복귀 카드, B PAYMENT_CANCELLED alert)을 별도 작업으로 착수할지. 추천: 착수. 42칸 미달의 14칸이 이 둘이다.
2. 재발 방지 추가분(7일 넘은 미완 문서 종결, 초융합 미전달 자동 복원): 2026-12-07 결정대로 운영 관찰 뒤 결정.
3. 초융합 이름 "초융합 운세"(SEO 주 키워드)와 "여섯 전문가" 콘셉트 문구 10곳을 바꿀지.
4. `lib/records/service-registry.js:50` "사주 전문가 상담" 라벨.
5. 영냥이 카메오의 '~냥'(출석 카드·연화당 명상 등 약 20줄)을 지시서 §3.3-5 문자 그대로 정리할지.
6. `/reviews/` 필터 칩 개수 "(1)·(7)"을 후기 10개 미만에서 숨길지.
7. A2 시트 주소화: 추천은 지금 그대로(서비스 페이지 URL 이 공유·광고 착지).
8. 신년 공유 카드 그림 글자(`drawShareCard`, 해시 고정)를 바꿀지.
9. `/ggulggul/` 첫 화면에 가격·신뢰 단서를 둘지(5초 표 라 항목).
10. F4 `GEMINI_MONTHLY_BUDGET_USD` 운영 설정 여부 확인(값 출력 없이).
11. impeccable 스킬 업데이트(v3.9.1 → v4.13.2).

## ⑧ 범위 밖 결함(보고만)

- 결제·서버: `worker/routes/payments.js:2934-2936` `report-failure` 가 `reasonCode`/`reasonMessage` 를 읽어 PG 코드가 `client_failure` 로 기록됨 · paid-flow-gates 트리거에 `app/checkout/**` 없음 · change-risk 가 `js/destiny-profile.js` 를 medium, `change-risk.mjs:162` 초융합 옛 가격, PointsClient `deepRequired=false` · `payment-gating.md:9,246-247` 폐기된 "한도 소진 시 종료" 서술 · 상점 "원화 단건 결제로 구매하는 이용권" 줄 전 로케일 한국어 고정.
- CI·가드: Secret Scan gitleaks 오탐(`worker/lib/saju-section/runtime.generated.mjs:14`), AI Locale Gate 원장 미등록 2건 · `verify:mobile-bottom-nav-clearance` 가 변경 전에도 "대상 0건" 실패 · `__tests__/ui/home-service-separation.test.cjs` featured-grid 4 기대 vs 12 · `scripts/design/verify-home-funnel.cjs` 미배선·실패 · `verify-seo-entity-registry.mjs:150-151` 낡은 단언 · mock API 에 `/api/popular-services`·`/api/reviews` 없음.
- 화면: 인연의 서 출생 오버레이·서비스 하단 고정 바가 입력·버튼을 덮음 · 휴대폰 왼쪽 아래 고정 카드가 신년·초융합 글자를 가림 · 시트 닫기 X 와 콜아웃 겹침 · 1280 예시 블록 39px 어긋남 · 신년 결제 버튼 위 안내문 단어 중간 줄바꿈 · 초융합 ja 주문 요약 넘침·영어 신뢰 문장 · 결제 기록 "구독 상태 확인 중" 잔류 · /points/ 오류 때 OwnedServicePacks 경고 동시 노출 · MoonShopSkeleton 이 영냥이 맥락에서 꿀꿀 히어로 · 영냥이 보관함 "Yeongnyangi" 영문 · 영냥이 레이아웃 헤더·푸터 터치 타깃 5~6건 · AF 칩 높이 40px.
- 문구·데이터: `app/points/history/order-view-model.ts:60` "초융합 운세 상담권" · 신년 PDF 대체 제목 "신년운세 상담"(`new-year-pdf-chapters.ts:19`) · 토스 "전문가" 이름 · 비-ko reason 캐시 미스 · `index.html:38683-38685` 자미 30,000원 하드코딩 · 다른 로케일 singleDesc·시빌라 옛 문장 · `js/consultation-sample-guide.mjs:16` 예시 라벨 · textCard alt 옛 그림 설명(운영 `/ggulggul/` 드림 타로 alt "전문가 상담" 포함) · 광어·참치 질문 없는 리포트 예방 장 1장 누락 · `yeongnyangi-ziwei-salmon` "상담 준비 화면" · `compass-deep-report` 가격 안내 두 번 · 영냥이 questionGuideHref 가 꿀꿀 홈으로 감 · 사주가 아닌 상품(animal-totem)에 명리학자 신뢰 문장(Phase 5 에서 사주 상품만으로 정리됨) · `Product.chapterCount` 가 1000원·채널·체크아웃에 노출 · `app/_lib/auth-client.ts:49,142` 영어 고정 문구 · 초융합 2분 재방문 스트림 이중 POST · 연애 비책 이름 빈칸 "나님의 연애 비책" · 인생의 책 409 REFUND_PENDING 인데 "집필하는 중" · 연애 비책 receipt "목차 30장" vs 편집본 "6부 28개 섹션".
- 환경: Playwright 정식 chromium 미설치(headless shell 만), dev 경고 2건(HomeDisclosure key, YeongnyangiExampleToon key spread).
