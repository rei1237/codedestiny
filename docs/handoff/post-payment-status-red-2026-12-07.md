---
status: in_progress
updated: 2026-12-08
next: RED 선보고와 영향 감사 후 변경 전 14칸 측정
---

# 결제 후 상태 표시 RED 후속 A·B

## 첫 행동
승인 계획 `C:\Users\user\.claude\plans\pasted-content-id-f22d-validated-ladybug-of-406aee7e-d7a1-4dd5-b292-7fd1465a7822.md`를 따른다. 아래 전용 워크트리에서만 작업한다.

## 지금 상태
- 작업 디렉터리: `D:\Development\codedestiny-worktrees\post-payment-status-red-20261207-230812`
- 브랜치: `wt/post-payment-status-red-20261207-230812`; 시작 HEAD `c2a508b045b5490b2971570ae6f89249c6a94c80`.
- 시작 시 clean. 제품 코드 수정·검증·push 아직 없음. 루트 체크아웃에는 다른 세션 변경이 있으므로 수정·reset·stash·checkout -- 금지.
- 세션 기록: `.claude/state/406aee7e.md`(gitignore 대상).

## 승인 상태
사용자 원문(2026-12-07):
> 위 A·B 를 고치는 데 필요한 결제 동결 파일 수정과 동결 매니페스트 갱신(payment-freeze 절차대로, 사유 기록)을 승인한다. 그 밖의 동결 파일은 건드리지 않는다. 운영 배포는 하지 않는다. 내가 따로 1회 요청할 때만 한다.

사용자 결정(2026-12-07): B는 브라우저 alert를 하단 카드로 바꾼다(추천안 채택). 2026-12-08 Act 모드 실행 승인. 기존 범위 재승인 불필요.

## 작업 규칙과 함정
- 실 LLM·실결제·운영 DB 쓰기·운영 배포·.env 조회 금지. mock만 사용.
- 가격·상품·게이트·라우트·featureKey 및 checkout-entry.js 불변. 반환값은 boolean 유지(`value !== false`이면 성공).
- 동결 파일은 billing-client.ts 런타임 핀 한 줄과 매니페스트만. 독립 결제 선택 렌더러·인페이지 취소 시트 불변.
- B·A 각각 sync:public → restamp-paid-runtime-pins → verify-payment-freeze --update. 각 커밋에 사유 기록.
- cdDirectResumeCard 공유자(복구·프로필 지급)와 훅 소비자 회귀 확인. 소스 검증기의 `? await _dpRunPaidResume(` 마커 보존.
- 회귀는 덧대지 않고 해당 커밋 git revert. force push·--no-verify·새 브랜치·PR 금지.
- main CI는 폴링하지 않는다. 기존 main이 red면 상위 전달 규칙에 따라 SHA·실패 항목을 보고하고 push 보류(사용자 요청의 알려진 red 무시보다 우선).
- rg 미설치: 범위를 지정한 git --no-pager grep 사용. 별도 시각 판정 호출 도구 미제공: 수행하지 못하면 DOM 실측과 구분해 미검증.
- 종료 전 문서 done 갱신·커밋·전달, 자기 PID/스크래치만 정리 후 워크트리 배수. node_modules는 루트와 정션이므로 재귀 삭제 금지.

## 설계
- B: PG 복귀 실패의 alert를 상태 카드로 교체. 취소는 코드 없이 취소 안내, 실패는 수단명 안내 + 작은 문의 코드. PG message 원문은 표시하지 않고 보고·콘솔은 유지. 5로케일 지원.
- A: usePaidResume.ts의 reportPaidResumeOutcome(kind,status)가 cd:paid-resume-outcome을 발행. status는 retrying/failed/refunding. 재개 호출 동안 같은 kind의 마지막 상태를 수집하고 finally에서 해제. false+상태면 상태 카드, 상태 없으면 기존 카드. 영수증·티켓·settled 수명 불변.
- 상태 카드: 제목·설명·보관함 링크 하나·닫기. /yeongnyangi/에서는 /yeongnyangi/library/, 나머지는 /records/. textContent 사용.
- 보고 지점: 신년 자동재개/일시정지→retrying, retryOffer→failed, 환불공지→refunding. 초융합 자동재시도→retrying, 환불코드→refunding, 나머지→failed. 연애 partial/timeout→retrying, LLM_ERROR/generation_failed→failed. 인생 웨이브/숨은 탭→retrying, refunded→refunding, 나머지→failed.

## 단계 체크박스
- [x] 승인 계획·정책·시작 Git 상태 확인
- [x] 인수인계/세션 기록 작성 및 문서 커밋 (`ae20e2bde2`)
- [x] RED 선보고·게이트 감사·영향 경로 확인
- [x] mock 서버 PID 기록 및 390×844 변경 전 14칸 측정
- [ ] B 구현·동결 연쇄·검증·단독 커밋
- [ ] A 구현·동결 연쇄·검증·단독 커밋
- [ ] 변경 후 14칸 Q1/Q2/Q3 및 독립 시각 판정
- [ ] fetch/rebase·check:pre-push·CI 확인·HEAD:main push
- [ ] 문서 done·자기 프로세스/스크래치 정리·워크트리 배수

검증: 각 구현마다 check:fast(--plan 포함), check:payment, verify:payment-freeze/payment-choice-parity/payment-copy-dictionary/payment-legal-copy/paid-llm-delivery, verify-direct-confirm-pending-recovery.mjs, 지정 UI node 테스트 4개, 관련 상품 jest(mock). 미실행은 미검증.

남은 범위 밖 위험: 인페이지 취소 시트 ⑥, E 환불 문구, 연애 비책 클라이언트 환불 분기 없음. 14칸 전후 통과 수는 아직 미측정.

## 감사 및 기준선 (2026-12-08)
- 범위: js/destiny-profile.js 복귀/복구/프로필 지급 카드 본문, checkout-entry 반환 계약, app/components/lib/src 내 usePaidResume 참조, 지정 UI 테스트, 소스 검증기, paid-flow-gates.yml 및 change-risk.
- 결제 게이트: 이번 변경은 서버 확정 이후 표시와 PG 거절 표시만 바꾼다. 로컬 스냅샷 진입·이용권 카드·단건 선택 후 주문·월정석·서버 증빙/멱등 경계 및 worker/payments 대응 구현은 변경 불필요. 기존 서버/렌더러 동결 hash를 보존하고 가드로 대조한다.
- 공유 카드: 복구 카드는 기존 완료 카드 함수의 pending 인자를 사용. 프로필 지급은 같은 id를 사용하며 기존 카드가 있으면 자동 덮지 않는다. 새 카드도 동일 dismiss를 사용. usePaidResume 기존 등록/인증/정리/return은 변경하지 않고 보고 export만 추가한다.
- CI: destiny-profile 정본/미러, billing-client, usePaidResume가 paid-flow-gates 트리거에 포함됨. check:fast --plan은 critical로 승격됨.
- SEO: 기존 라우트의 일시적 결제 상태 표시만 변경. 공개 제목/H1/본문·canonical·hreflang·robots·sitemap은 변경하지 않고 기존 보관함 링크만 사용.
- mock dev PID 12656, 포트 64219/64220. .tmp/post-payment-status/measure.cjs로 실제 로그인 폼 + 복귀 티켓 + page.route confirm/생성 응답 + page.clock. 외부 오리진 차단. 예전 보고의 수치를 재사용하지 않고 14칸 재측정.
- 변경 전: A 8칸 모두 완료/지금 열기 오표시·카드 내 보관함 링크 0. B 6칸 모두 취소 코드 alert·지속 카드 0. 이 기준으로 합격 0/14. 캡처 독립 시각 판정은 미검증.
- B 중간 측정: 6개 모두 취소 카드·alert 0·confirm/생성 0. 카드 x=12, 너비366, 하단828; 링크 높이49.9px. 꿀꿀 /records/, 영냥이 /yeongnyangi/library/.
- B 자동 검사: 지정 UI 출력 47/47, 개별 verify 5종+direct-confirm 통과, mock jest 4 suites/191 tests 통과. critical 검사 실행 중.
- 디자인 제한 검토: 상태·행동 계층은 제목/설명/주 링크/닫기로 단순화. detector 경고 1건은 기존 프로필 UI border-left(변경 범위 밖). 별도 서브에이전트·이미지 판정 미제공이므로 대비·가림 및 시각 총점은 미검증. DOM만으로 시각 합격을 선언하지 않는다.