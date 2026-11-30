---
status: in-progress
updated: 2026-11-30
next: 영냥이 신규 목차 통합 검사를 마치고 서비스별 공통 상담 계약과 전달 검사를 확장한다.
---

# 첫 행동
`D:\Development\code-destiny\.worktrees\llm-life-chapters-20261130-171343`에서 이 문서와 `docs/context/llm-life-chapters.md`를 읽는다. `.tmp/life-recovery-unrestricted.log`의 실패는 옛 fusion 목차 assertion이며 새 계약 기준으로 갱신할 필요가 있다.

# 지금 상태
- 브랜치 `wt/llm-life-chapters-20261130-171343`, 기본 main `da1b5adf9356beb6776c16bee400abf3a62e6455`.
- 마지막 구현 커밋 `53eb51582f`: 영냥이 본문이 완결되면 짧다는 이유로 전달을 막지 않는다. 아직 push하지 않았다.
- 이 워크트리의 미커밋 변경은 이 작업 소유다. 루트 main의 게임 삭제·홈·스크립트 수정은 다른 세션 소유이며 손대지 않는다.
- 새 `fortune/life-consultation.ts`와 service/provider 연결 및 6개 mock 테스트는 작성됨. 타입 검사 통과. 목차 통합 테스트와 UI 안내는 진행 중.

# 승인 상태
- 2026-11-30 사용자: "PLEASE IMPLEMENT THIS PLAN" — 장별 역할·근거·반복 방지, 가격별 8/14/19/30/35/45장, 전체 상담 확대 승인.
- 최신 우선순위: "일단 결제하면 전달이 잘되는 것을 최우선". 글자 수·편집 품질 때문에 유효한 응답을 미제공하지 않는다.
- "컨텍스트가 길면 인수인계해서 진행" 요청에 따라 이 문서를 쓰고 같은 작업을 계속한다. 하위 에이전트는 handoff 절차로 후속 범위를 이어받을 수 있다.
- 실제 LLM 과금, 실결제, 운영 DB 쓰기, 운영 배포는 미승인. mock만 실행. 통상 코드 commit/main push는 승인된 저장소 전달 절차.

# 작업 규칙과 함정
- 저장된 목차·생성 버전·결과를 존중한다. 신규 prepare에만 새 목차를 저장한다. DB 마이그레이션 없음.
- 가격·추가 질문 0/1/2/6/5/7회·모델·예산·재시도 상한·소유권·환불 정책 유지.
- 전체 check:fast는 lint/typecheck까지 통과, test:node에서 loopback EACCES로 실패. 외부 네트워크 차단 mock을 유지한 채 require_escalated 실행하면 로컬 서버 테스트 가능.
- PowerShell rg 경로에 glob을 쓰지 말 것. 실제 디렉터리와 -g 사용.
- .git 쓰기/네트워크는 escalated 필요. node_modules는 main 정션이므로 워크트리 재귀 삭제 금지. 전용 worktree:remove 사용.
- 전체 검사 로그가 크므로 `.tmp/`에 남긴 후 요약만 읽는다. `.tmp/`는 먼저 만들어야 한다.
- 과거 Git 코드 확인과 당시 운영 배포 확인은 별개. 배포 검증 완료로 표현하지 않는다.
- 공식 main CI는 최종 1회 조회하며 반복 폴링하지 않는다.

# 설계
- 새 life-consultation 버전은 기질→질문→일·돈·관계·회복·흐름→등급별 추가 관점→실행 순서. 각 장의 역할을 고정해 modulo 확장 제거.
- 연이·네오 compact 질문 상담은 기존 한 번의 호출과 예산 안에 8개 section을 넣는다.
- v7Carry로 결론·scene·action 태그를 새 챕터 프롬프트에 전달한다. 의미 반복 경고가 결과 제공을 차단하면 안 된다.
- 기존 공통 `worker/lib/consultation-answer-contract.js` 및 `expert-character-personas.js`가 여러 서비스의 연결점. 이전 answer-voice-v1 저장값을 보존하며 신규 계약을 확장하는 방향.
- `worker/lib/consultation-recovery-registry.js`의 유료 서비스 목록과 실제 generate 호출을 대조해 서비스 적용표를 작성한다. 작명·반려·요가에 인생 총운을 억지로 넣지 않는다.

# 단계
- [x] 과거 버전 지침 비교와 영냥이 길이 차단 완화 커밋.
- [x] 28개 상품 순수 목차 테스트 6개, 완결/최소전달 테스트 27개 통과.
- [ ] 영냥이 prepare→snapshot→prompt→저장→재개 통합 검사와 신규/과거 계약 분리.
- [ ] fusion 전문 근거와 compact tarot 카드 소유 정리.
- [ ] 상품 안내·읽기 화면·모바일 검수.
- [ ] 전체 서비스 적용표와 서비스 목적별 공통 프롬프트·후속 대화 개선.
- [ ] 서비스별 전달 차단 기준 조사·완결된 짧은 응답 회귀 검사.
- [ ] targeted 검증, check:fast, 단계별 commit, pre-push, main 병합/push, CI 1회 확인.
- [ ] 이 문서 done, 본인 임시 파일·워크트리 정리, 최종 보고. 실 LLM 내용 품질은 미검증으로 표시.
