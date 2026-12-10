---
status: in-progress
updated: 2026-12-11
next: 1단계 — integratedReading 66% 원인(조립 덜어 내기) 분석과 최소 수정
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

- [ ] 1. integratedReading 덜어 내기 원인 분석·수정·테스트
- [ ] 2. 끝맺음 반복 지시·결정적 제거·테스트
- [ ] 3. 긴 문단 분할·테스트
- [ ] 4. 오타 교정·테스트
- [ ] 5. mock 검증(verify-fusion-fortune-live --council-v3 --out, live 없이)·check-changed·pre-push
- [ ] 6. main 머지·push·CI 1회 확인·워크트리 배수·문서 done
