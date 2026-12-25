# 상담 완성 알림 — 카카오톡 '나와의 채팅' (2026-12-25)

파일 이름은 옛 알림톡 설계에서 이어 왔다. 2026-12-25 사용자 결정("일단 솔라피 이런거 없이 가능하도록 해줘", "나에게 보내기면 충분할것 같긴해")으로 알림톡·솔라피·휴대폰 번호를 쓰지 않고, 바로 보내기와 같은 카카오 `talk_message` 동의로 '나와의 채팅'에 한 번 보낸다. 대행사 계약·템플릿 심사·발송 비용이 없다.

## 흐름

1. 보관함 진행 중 행(`generating`·`partial`, `saju-bundle` 제외)의 "완성되면 카카오톡 알림 받기" → `POST /api/kakao-delivery/completion-notice` 가 `authorizing` 행을 만들고 일회용 `requestId`(10분)를 돌려준다.
2. 화면이 `/api/auth/oauth/kakao/start?mode=talk-memo&notice=<id>&next=/records/` 로 넘어간다. 카카오 동의 화면에서 메시지 전송에 동의한다.
3. 콜백은 메모를 보내지 않고 `armCompletionNotice` 로 토큰을 `PII_ENC_KEY` 로 암호화해(행 `_id` 에 묶음) 저장하고 `requested` 로 바꾼 뒤 `/records/?kakaoSend=notice_on` 으로 돌아온다.
4. 결제 정리 크론(`*/10`)의 `runCompletionNoticeSweep` 가 완성된 주문에 메모 1통(`sendCompletionMemo`, 본문 "꿀꿀운세 · 신청하신 상담이 완성됐어요" + 보관함 링크)을 보내고 행을 닫는다. 닫을 때마다 토큰을 지운다.

## 계약

| 항목 | 규칙 |
|---|---|
| 스위치 | `KAKAO_MEMO_SEND` 와 `KAKAO_COMPLETION_NOTICE` 둘 다 켜져야 신청·콜백·크론이 동작(`completionNoticeReady`). 기본값 둘 다 `'true'` |
| 토큰 보관 | 암호문만, 최대 6시간(`min(expires_in, 6h) − 5분`). 발송·거절·만료·계정 불일치·회수 때 즉시 `$unset` |
| 계정 | 카카오가 연결된 계정은 그 카카오 계정의 동의만 받는다. 다른 카카오로 동의하면 `account_mismatch` 로 닫음 |
| 중복 | 주문당 한 행. `requested`·`sending`·`sent` 면 409 `ALREADY_REQUESTED`, 이미 완성이면 409 `ALREADY_DELIVERED` |
| 실패 | 재시도 없음. 6시간 안에 완성되지 않으면 보내지 않고 `expired` 로 닫음. 완성 결과는 보관함에 그대로 있고 이메일 완료 안내도 그대로 간다 |
| 내용 | 질문·결과·이름·서비스 이름 없음. 친구 목록·휴대폰 번호 쓰지 않음 |

테스트: `__tests__/worker/kakao-channel.test.js`, `auth.talk-memo-delivery.test.js`(동의 왕복·암호문 확인), `__tests__/ui/kakao-delivery.behavior.test.mjs`. 카카오 API 는 mock 이며 실발송은 하지 않았다.

## 남은 것

- 운영 승격 뒤 운영자 본인 계정의 진행 중 상담 1건으로 실제 도착을 확인한다(비용 없음).
- 6시간을 넘기는 긴 생성은 알림이 가지 않는다. 필요해지면 리프레시 토큰 보관(별도 RED)을 검토한다.

끄기·롤백: `KAKAO_COMPLETION_NOTICE` 를 `'false'` 로 바꾸거나 해당 커밋을 revert 하고 승격한다. 꺼지면 버튼이 사라지고 크론은 DB 를 보지 않는다. 남은 토큰은 다시 켰을 때 만료 시각이 지났으면 지우고 닫는다.
