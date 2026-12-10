---
status: in-progress
updated: 2026-12-11
next: 6단계 — main CI 녹색 확인 후 git fetch && git merge origin/main → npm run check:pre-push → git push origin HEAD:main → 워크트리 배수·문서 done
---

# 초융합 v3 실호출(2026-12-10) 후속 수정 — mock 검증만

## 첫 행동

이 문서의 단계 체크박스에서 첫 미완료 단계부터 진행한다. 워크트리 `D:\Development\codedestiny-worktrees\fusion-v3-fixes-20261211-031800`(브랜치 `wt/fusion-v3-fixes-20261211-031800`)에서 작업한다.

## 지금 상태

- 기준: origin/main `f4bda99f71`. 메인 체크아웃에는 다른 세션의 미커밋 파일이 있으니 건드리지 않는다.
- 근거 파일: `D:\Development\code-destiny\Claude outputs\live-2026-12-10\` (md·json·run.log). json 에는 덜어 내기 뒤 최종 결과만 있고 그룹별 원본은 없다.

## 승인 상태

- 2026-12-11 사용자 원문: "남은 문제들 고쳐주고 mock으로 검증해줘".
- 과금 LLM 실호출 승인 없음(12-10 1회 승인은 사용 완료). `--live` 금지.
- 운영 배포 승인 없음. main push(스테이징 아님)까지만.

## 작업 규칙과 함정

- v2·플래그 OFF 프롬프트는 바이트 동일 유지(해시 고정 테스트). v3 전용 문구는 덧붙이기로만.
- 분량·항목을 올리면 maxOutputTokens 도 올리고 비용 문서 §B10 에 기록. 건당 +30원 초과면 멈추고 보고.
- jest 는 `node scripts/run-mock-tests.mjs jest <paths>`.
- 워크트리에서는 check:fast 가 커밋된 변경을 건너뛰므로 `node scripts/check-changed.mjs --profile=fast --skip-build --base=f4bda99f71`.

## 설계

1. integratedReading 66%: 조립 덜어 내기(`scrubFusionPlan2Assembly`)가 앞 장과 겹치는 문장을 지운 양(985자)과 유형을 확인하고, 잘못 지우는 경우만 좁힌다.
2. 끝맺음 반복: v3 통합 장 프롬프트 꼬리에 "마무리 문단은 하나" 지시 + 가능하면 결정적 중복 마무리 제거.
3. 1,300자 단일 문단: 근처 문단 길이 정규화 장치를 찾아 재사용해 분할.
4. 오타 "과부화"→"과부하": `FUSION_TYPO_FIXES` 에 추가.

## 단계

- [x] 1. integratedReading 덜어 내기 원인 분석·수정·테스트
- [x] 2. 끝맺음 반복 지시·결정적 제거·테스트
- [x] 3. 긴 문단 분할·테스트
- [x] 4. 오타 교정·테스트
- [x] 5. mock 검증(완료: 73,523자 full PASS)(verify-fusion-fortune-live --council-v3 --out, live 없이)·check-changed·pre-push
- [ ] 6. main 머지·push·CI 1회 확인·워크트리 배수·문서 done

## 결과(2026-12-11)

- 원인·변경·원가는 docs/analysis/fusion-council-cost-2026-12.md §B10.
- 커밋: 3fcbeae39a(오타) · 6450dbec6a(이어쓰기 문단 분할) · c5fbea6b52(맺음 한 번 지시) · db63376633(회의 장 6×8).
- 오프라인 재생(12-10 최종본): 1,117자 이어쓰기 문단 → 441·402·272자 3문단(글자 동일), 과부화 1건 교정. 덜어 내기 전 원본은 저장되지 않아 재생 불가 — 로그·역산으로 분해했다.
- check-changed(fast, base f4bda99f71): whitespace·doc-freshness·lint·sitemap-drift·typecheck 통과, test:node 6,558개 중 1개 실패 — "the generating view and the result live in one conversation thread"(__tests__/ui/fusion-fortune.static.test.js:136). 이 실패는 origin/main 112e496837(다른 세션, FusionFortuneClient 에 autoRetrying 조건 추가)에서 온 것이고 main CI(PR CI, f4bda99f71)도 같은 이유로 빨갛다.
- 🔴 CLAUDE.md: main 이 남의 커밋으로 빨가면 그 위에 push 하지 않는다 → push 보류. 4개 커밋은 브랜치 wt/fusion-v3-fixes-20261211-031800 에만 있다. 워크트리는 그대로 둔다.
