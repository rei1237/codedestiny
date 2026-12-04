---
status: in-progress
updated: 2026-12-04
next: origin/main CI 가 초록으로 돌아오면 이 워크트리에서 git fetch → origin/main 재머지(충돌 시 sitemap:generate) → check:pre-push → git push origin HEAD:main → 워크트리 배수
---

# 초융합 v3 마스터 회의 + 영냥이 정확도·분량 개선 인수인계

## 첫 행동
1. `gh run list --branch main --limit 30 --json headSha,name,conclusion` 로 origin/main 최신 커밋의 "PR CI" 결론을 본다. failure 면 push 하지 않고 보고만 한다.
2. 초록이면 워크트리에서 `git fetch origin && git merge origin/main` → 충돌이 `config/sitemap-lastmod.json` 이면 theirs 후 `npm run sitemap:generate` → `npm run check:pre-push` → `git push origin HEAD:main`.
3. main 체크아웃에서 `npm run worktree:remove -- D:\Development\codedestiny-worktrees\fusion-council-20261203-154056`.

## 지금 상태
- 워크트리: D:\Development\codedestiny-worktrees\fusion-council-20261203-154056 (브랜치 wt/fusion-council-20261203-154056)
- HEAD: 이 문서 커밋. 직전 ec531965c3(sitemap 갱신), 56fe007db5(origin/main eb1add3f9d 머지).
- 검증: `node scripts/check-changed.mjs --profile=fast --skip-build --base=origin/main` EXIT=0 (537 suites, 9,614 tests), `npm run check:pre-push` 전부 OK.
- push 보류 이유: origin/main eb1add3f9d 의 PR CI(run 47300929144)가 이미 실패. 실패는 이 작업과 무관한 옆 세션 커밋:
  - Static guards: `scripts/design/verify-popular-top5-contrast.cjs:200` 단언 실패
  - Build: `[adsense-readiness] out/sitemap.xml: sitemap route meta description is too thin: /free`

## 승인 상태 (원문·날짜)
- 2026-12-03 원가: 초융합 v3 +약 100원/건 "그대로 승인 (추천)", 영냥이 입력 증가 "승인 (추천)".
- 2026-12-04 원가: 초융합 "이어쓰기+장 분할 (추천)"(+약 420원/건 한도), "오마카세도 함께"(+약 500~600원/건), "새 버전+플래그, 실호출 1회 (추천)".
- 실호출: 초융합 v3 1회는 2026-12-04 소진(재실행 금지). 오마카세 검증 실호출·플래그 ON·운영 배포는 미승인.

## 작업 규칙과 함정
- 플래그 `FUSION_COUNCIL_V3_ENABLED`, `YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED` 기본 OFF. OFF 해시 고정: 초융합 46f71936…/a545cd12…, 영냥이 d2159aba…/abf21790….
- 커밋된 워크트리에서는 check:fast 가 "변경 없음"으로 건너뛴다 → `--base=<SHA>` 로 check-changed 를 직접 돈다.
- worker/yeongnyangi 수정 시 sitemap-lastmod 서명이 바뀐다 → 머지 뒤 `npm run sitemap:generate`.
- live 스크립트의 "최종 N자"는 `countFusionFortuneVisibleText`(worker/lib/fusion-fortune.js) 가 심화·영역 장을 빼서 과소. 실제 판정은 `countFusionReportBodyChars`.

## 실호출 결과 (2026-12-04, 1회)
- 산출물: D:\Development\code-destiny\Claude outputs\live-2026-12-04\fusion-council-v3-2026-12-04T10-42-06-925Z.{md,json}
- 본문 26,925자(이전 15,467, +74%), 하한 약 38k 미달, degraded. 호출 24·Pro 0·실패 0, 캐시 적중 202,500 토큰, 원가 약 310원.
- 원인: Flash 가 호출당 약 1.5k 출력 토큰에서 STOP. 이어쓰기 주문당 2회로는 부족.
- 품질: integratedReading 이 openingMessage·sajuSection 문단 복사, 회의 7발언·갈림 없음, sajuSection 반말 한 문장.

## 단계
- [x] 1~7 근거층·커버리지·v3·영냥이·검증기·UI·비용표
- [x] 8a 초융합 이어쓰기+심화 장 6개, 8b 오마카세 이어쓰기+근거 슬롯
- [x] 8d 초융합 실호출 1회
- [ ] main 초록 확인 → 재머지 → push → CI 1회 확인
- [ ] 워크트리 배수, scratchpad 로그·캡처 삭제
- [ ] 사용자 결정 대기: 분량 추가 개선 방향(이어쓰기 상한↑ / 필드당 호출 분할 / 모델 평가), live 지표 결함 수정, 오마카세 실호출, 플래그 ON·운영 배포
