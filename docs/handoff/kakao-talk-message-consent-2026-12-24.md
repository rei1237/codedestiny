---
status: done
updated: 2026-12-24
next: 없음 — 2026-12-24 사용자가 콘솔에 talk_message 선택 동의 등록을 확인했다. 남은 것은 실제 기기 수신 확인(선택)뿐.
---

# 카카오톡 "나에게 보내기" 동의항목 추가 인수인계

## 최신 상태 (2026-12-24 오후 갱신, 아래 본문보다 우선)

- 🔴 아래 본문의 "스위치 세 값이 모두 false" 는 낡았다. `8ee6cb3131` 이 `KAKAO_MEMO_SEND` 를 `'true'` 로 켰고, 이 커밋은 운영(`41e6e7e82e`, release run 51490466561 성공)에 나가 있다. `KAKAO_COMPLETION_NOTICE`·`KAKAO_CHATBOT_SKILL` 은 `'false'`.
- 콘솔에 `talk_message` 가 실제로 추가됐는지는 **미검증**이다. 비로그인으로 확인할 수 없다: 카카오는 존재하지 않는 scope 도 로그인 화면으로 넘긴 뒤에 검사한다(2026-12-24 대조 실측). 등록이 안 돼 있으면 운영의 "카카오톡으로 받기"는 로그인 뒤 카카오 오류 화면에서 끝난다.
- 41e6e7e82e 의 main CI 실패 두 건은 정리됐다: 토스 보관함 테스트 3개는 `8e1bbe0bae`(KakaoSendToMe 모킹), 영냥이 모바일 shadow 의 webkit-generation-interrupted 경합은 `d34120f279`(옛 `/yeongnyangi/library/` 의 늦은 `/records/` 이동을 기다림). 둘 다 테스트만 바꿨고 운영 동작은 같다. 이어서 드러난 shadow 실패 두 건도 테스트만 고쳤다: `b8fec458f2`(`/records/` 의 목록·배송 읽기 모킹), `a3e0bf0125`(webkit-refund 의 불투명 `[object Event]` 를 환불·미활성·미생성 상태에서만 허용). shadow run 51537136207 전 시나리오 통과.
- 운영은 옆 세션 배포로 `1b4a65e5a8`(`/api/version`·`/version.json` 일치)이며 ③ 런타임 변경을 모두 담는다. 그 뒤 main 의 `a3e0bf0125` 는 테스트 전용이라 재배포하지 않는다.
- 의존성 후보(`58380d8fe4`, `wt/high-release-20261224-112922` HEAD `ff76dda4f7`)는 승격하지 않았다. lockfile 이 jest 30.4.2→30.5.2, babel-plugin-istanbul 7→8 로 올라가 `__tests__/worker` 의 ESM 테스트가 `Cannot use import statement outside a module` 로 실패한다(러너로 돌려도 같음, main 은 171/171 통과). jest 계열을 30.4.x 로 고정한 lockfile 재생성이 필요하고, lockfile 수정은 CLAUDE.md 절대 규칙 4 라 별도 승인 대상이다.

꿀꿀 운세 결과 화면의 "카카오톡으로 받기" 버튼은 코드가 main 에 올라가 있다(위 최신 상태 참고). 이 버튼이 제대로 동작하려면 카카오 개발자 콘솔에 동의항목 하나가 있어야 한다. 이 문서는 그 콘솔 작업과 뒤따르는 단계를 넘긴다.

## 첫 행동

1. `git fetch origin` 후 `origin/main` 이 `f4057751d8` 이후인지 본다. 루트 체크아웃 `D:\Development\code-destiny` 는 origin/main 보다 크게 뒤처져 있고 다른 세션의 미커밋 파일이 있다. 거기서 `reset`·`stash`·`checkout --` 을 하지 않는다. 코드를 고쳐야 하면 `scripts/create-safe-worktree.ps1` 로 워크트리를 만든다.
2. 운영 배포 결론을 확인한다: `gh run view 51470849637 --json status,conclusion,jobs`. 이 문서를 쓸 때는 `release` 작업이 진행 중이었다. 실패했으면 콘솔 작업을 시작하지 말고 실패한 작업 이름과 로그 요지를 사용자에게 보고한다. 임의로 다시 dispatch 하지 않는다.
3. 사용자에게 카카오 개발자 콘솔(developers.kakao.com)에 로그인한 브라우저를 요청한다. 비밀번호·인증 코드를 대신 입력하거나 받아 적지 않는다.

## 지금 상태

- 브랜치: main 직접 개발. origin/main `f4057751d8` 에 카카오 수령 기능과 한 질문 상담이 들어 있다. main CI 통과.
- 운영 배포: 2026-12-24 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production` 으로 dispatch 했다(run 51470849637). 결론은 첫 행동 2번에서 확인한다.
- 스위치: `worker/lib/kakao-delivery-flags.js` 의 `KAKAO_DELIVERY_FLAGS` 세 값이 모두 `'false'`. 이 상태에서는 버튼이 그려지지 않고 서버도 요청을 받지 않는다.
- 멈춘 작업: 콘솔의 동의항목 추가. 콘솔은 사용자 카카오 계정으로만 열려서 이전 세션이 할 수 없었다.

## 승인 상태

| 범위 | 상태 | 근거 |
|---|---|---|
| 운영 배포 1회 | 실행함 | 2026-12-24 사용자: "운영 배포해줘 카카오 개발자 콘솔에서 동의 추가 가능하도록해주고" |
| 콘솔에 동의항목 talk_message 추가(Codex 대행) | 승인 | 2026-12-24 사용자: "콘솔 설정 순서 알려주고 코덱스가 대신해주면 좋을것 같으니까 프롬프트를 인수인계해서 작성해서 진행해줘" |
| `KAKAO_MEMO_SEND` 를 켜는 커밋 | 미승인 | 켜면 운영 사용자에게 버튼이 보인다. 사용자에게 한 번 묻는다. |
| 스위치를 켠 뒤 운영 재배포 | 미승인 | 운영 승격은 요청마다 1회 승인이다. 위 배포 승인은 이미 썼다. |
| 본인 계정으로 실발송 1회 | 미승인 | 외부 발송이다. 사용자가 자기 계정으로 직접 누르는 것이 가장 안전하다. |
| 한 질문 상담 판매 개시, 알림톡, 챗봇 스킬 등록, 채널 웰컴 메시지 수정 | 미승인·범위 밖 | 이 문서에서 다루지 않는다. |

## 작업 규칙과 함정

- 콘솔에서 바꾸는 것은 동의항목 한 줄뿐이다. Redirect URI, 앱 키, 플랫폼 도메인, 다른 동의항목, 비즈 앱 전환, 채널 연결은 읽기만 하고 바꾸지 않는다. 바꿔야 한다고 판단되면 이유를 적어 사용자에게 묻는다.
- REST API 키, Client Secret, 어드민 키, 채널 관리자 키가 화면에 보여도 복사·기록·출력하지 않는다. 스크린샷을 남길 때는 키가 없는 화면만 찍는다.
- 콘솔 설정보다 먼저 스위치를 켜면 안 된다. 동의항목이 없는 앱에 `scope=talk_message` 를 보내면 카카오가 오류를 낸다.
- 스위치는 `[vars]` 로 올리지 않는다. 워커 바인딩 예산이 꽉 차 있다. 켜기는 표의 값을 `'true'` 로 바꾸는 커밋, 끄기는 그 커밋의 `git revert` 다.
- 실결제, 운영 DB 쓰기, 과금 LLM 실호출, 로컬 배포는 금지다. 저장소 `CLAUDE.md`·`AGENTS.md` 의 절대 규칙을 그대로 따른다.
- 콘솔 메뉴 이름과 심사 필요 여부는 이전 세션이 화면으로 확인하지 못했다. 아래 단계의 메뉴 경로는 카카오 문서 기준 기억이다. 화면이 다르면 화면을 따르고 다른 점을 보고한다. 심사나 비즈 앱 전환을 요구하면 진행하지 말고 요구 문구를 그대로 사용자에게 전한다.

## 설계

사용자가 결과 화면에서 "카카오톡으로 받기"를 누르면 한 번의 추가 동의로 본인 카카오톡 "나와의 채팅"에 결과 링크 한 건이 간다.

- 화면: `app/components/KakaoSendToMe.tsx`. `POST /api/kakao-delivery/requests` 로 요청을 만들고 `/api/auth/oauth/kakao/start?mode=talk-memo&delivery=<요청 id>&next=<돌아올 경로>` 로 이동한다.
- 동의: `worker/routes/auth.js` 의 `handleOAuthStart`. `mode=talk-memo` 이면 `scope=talk_message` 를 붙인다. Redirect URI 는 기존 카카오 로그인과 같은 값을 쓴다. 그래서 콘솔에 새 URI 를 등록할 필요가 없다.
- 발송: 콜백이 받은 토큰으로 `https://kapi.kakao.com/v2/api/talk/memo/default/send` 를 한 번 부르고 토큰을 버린다. 세션을 새로 만들지 않고 토큰을 저장하지 않는다. 메시지는 고정 문구와 버튼 하나이고, 링크는 `SITE_BASE_URL`(기본 `https://code-destiny.com`) 아래의 불투명 주소 `/records/open/?t=<토큰>` 이다. 질문·결과 본문은 메시지에 싣지 않는다.
- 복귀: 완료·취소·실패 모두 원래 화면으로 돌아가며 주소에 `?kakaoSend=<결과>` 가 붙는다.
- 콘솔에서 읽기로 확인할 것: 플랫폼의 Web 사이트 도메인에 운영 도메인이 등록돼 있는지. 메시지 링크 도메인이 등록 도메인과 다르면 카카오가 링크를 막는다. 로그인이 이미 동작하므로 등록돼 있을 가능성이 높지만 확인하지 못했다.
- 표와 등록 자료: `docs/context/one-question-engine-and-kakao-tables.md` 의 "카카오 설정 자료" 절.

## 단계

- [ ] 1. 운영 배포 run 51470849637 결론 확인. 성공이면 계속, 실패면 보고하고 멈춘다.
- [ ] 2. 카카오 개발자 콘솔 → 내 애플리케이션 → 꿀꿀 운세 로그인에 쓰는 앱 선택. 앱이 여러 개면 운영 로그인에 쓰는 앱인지 사용자에게 확인한다.
- [ ] 3. 제품 설정 → 카카오 로그인 → 동의항목 → "카카오톡 메시지 전송(talk_message)" 의 설정을 연다.
- [ ] 4. 동의 단계는 "선택 동의"로 둔다. "필수 동의"로 하지 않는다. 필수로 하면 일반 로그인 화면에도 이 항목이 뜬다.
- [ ] 5. 동의 목적에 다음 문장을 넣고 저장한다: `본인이 요청한 상담 결과 링크를 카카오톡 나와의 채팅으로 보내기 위해 사용합니다.`
- [ ] 6. 저장 뒤 동의항목 목록에서 talk_message 가 "선택 동의"로 보이는지 확인한다. 같은 화면에서 Redirect URI 와 Web 사이트 도메인은 읽기만 한다.
- [ ] 7. 결과를 사용자에게 보고하고, 스위치를 켜는 커밋과 운영 재배포를 진행할지 묻는다.
- [ ] 8. (승인 뒤) 워크트리에서 `worker/lib/kakao-delivery-flags.js` 의 `KAKAO_MEMO_SEND` 만 `'true'` 로 바꾼다. `__tests__/worker/kakao-delivery.test.js` 를 `node scripts/run-mock-tests.mjs jest __tests__/worker/kakao-delivery.test.js` 로 돌리고 `npm run check:fast`, 커밋, `npm run check:pre-push`, main 에 push, main CI 1회 확인.
- [ ] 9. (승인 뒤) `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`. dispatch 직전에 main 에 다른 세션 커밋이 새로 올랐는지 보고, 올랐으면 범위를 다시 묻는다.
- [ ] 10. (승인 뒤) 사용자가 자기 계정으로 `/records/` 의 결과 하나에서 "카카오톡으로 받기"를 한 번 누른다. 확인할 것: 동의 화면에 talk_message 한 항목만 뜨는지, "나와의 채팅"에 메시지가 한 건 오는지, 버튼 링크가 결과를 여는지, 미리보기에 질문·결과 내용이 없는지, 동의를 취소했을 때 원래 화면으로 돌아오는지.
- [ ] 11. 문제가 있으면 8번 커밋을 `git revert` 하고 다시 배포 승인을 받는다. 덧대어 고치지 않는다.
- [ ] 12. 끝나면 이 문서의 `status` 를 `done` 으로 바꾸고, 만든 워크트리를 `npm run worktree:remove -- <경로>` 로 정리한다.

- 2026-12-24 추가: 사용자 결정으로 카카오로 가입하지 않은 계정도 받을 수 있게 했다(동의한 카카오 계정으로 발송, 계정 연결·식별자 저장 없음). 상세는 docs/context/one-question-engine-and-kakao-tables.md 의 "카카오 설정 자료" 절.
