---
status: done
updated: 2026-12-18
next: 완료. 운영 재배포 불필요.
---

# 오늘의 운세 마스터 개편

## 첫 행동

운영 검수까지 완료했다. 추가 작업이 생기면 최신 main과 /api/version 및 /version.json을 확인한다.

## 최종 운영 검수

2026-12-18 사용자 요청 “오늘의 운세 이미지는 좀 귀여운 느낌으로 만들어주도록해주고 2D 치비 느낌으로 서한비는 호랑이 캐릭터 이미지 있잖아? 그걸로 적용해주고 오늘의 운세 화면 자체를 고급스러운 느낌으로 전반적으로 개선하라는 의미야 그렇게 수정 후 배포해”, “오늘의 운세 뿐만 아니라 내일의 운세도 같이 볼 수 있도록해줘”, “배경도 좀 심심하니까 어느정도 성능을 해치지 않는 선에서 아름답게 꾸며줘”. 동반 배포 승인 원문 “위 변경과 배포 시점까지 CI를 통과한 main 변경도 함께 배포”.

- [x] [치비 개편 배포](https://github.com/rei1237/codedestiny/actions/runs/50246968263) 7324b66d05. [포함된 13개 커밋](https://github.com/rei1237/codedestiny/compare/4b2a8fbe87...7324b66d05)에 휴먼디자인·영냥이 및 프로필 링크 수정 포함. 기존 24컷을 chibi- 접두사 WebP로 교체했다. 원본 D:/CodeDestiny-Build/서한비 캐릭터.png의 검은 호랑이로 숙요점 네 장면을 제작했다.
- [x] [배경 최종 배포](https://github.com/rei1237/codedestiny/actions/runs/50259281419) Pages와 Worker 모두 f637bd78da8467082a49539a9858b46b6575e360 확인. [17개 커밋](https://github.com/rei1237/codedestiny/compare/7324b66d05...f637bd78da)에 동반 사주·동물운세 변경 포함. 이후 3-1b 작업은 이 배포에 포함되지 않았다.
- [x] 2026-12-18과 19의 실제 공개 응답으로 네 관법의 근거와 조언을 대조하고, 마스터별 격려 문구 88종과 안전한 날짜별 링크를 적용했다. 오늘 타로는 하루 한 번의 기존 규칙을 유지한다. 공유 링크는 선택한 상대 기간과 관법에 연결된다. 개인 데이터나 고정 생년월일은 전달하지 않는다.
- [x] Playwright 실제 운영 390px Chromium 및 375px WebKit에서 오늘·내일의 여덟 결과와 타로 세 장 공개, 추천을 확인했다. Chromium에서 네 가지 PNG와 링크 복사, 상담 상세 8곳도 확인했다. 최종 배경의 전송 본문은 오늘 화면에서 1,205바이트, 원본 3,524바이트이며 배경 애니메이션과 가로 넘침은 없다. 별자리 페이지의 기존 /ggulggul/index.txt 사전 요청 404는 남아 있다.
- 작업 자료 C:/Users/user/.codex/visualizations/2026/12/18/01a2875e-4a3a-7311-bb94-5aee0e3d83dc/chibi-production/release-report.md에 전체 배포 커밋을 정리했다.

## 첫 배포 당시 상태

- 저장소 rei1237/codedestiny. wt/today-comic-1218 작업 위치는 C:/Users/user/.codex/worktrees/today-comic-1218/code-destiny. 완료 문서 push 뒤 전용 워크트리 정리 대상.
- 최종 기능 수정 bcae69b6ed511cb298a614c7f08674c2e756572b. [코드 CI](https://github.com/rei1237/codedestiny/actions/runs/50234899545) 및 [배포 대상 CI](https://github.com/rei1237/codedestiny/actions/runs/50236327177) 성공.
- [공식 운영 배포](https://github.com/rei1237/codedestiny/actions/runs/50238978996) 성공. Pages와 Worker 모두 28337a787a에서 4b2a8fbe875b7863ba09307664f64378acd38a02로 전환한 것을 실서비스에서 확인했다.
- 배포 순서 2c606da31e 토스 제출 기록, 3df8c073df 메인 직행, f5d1e09803 운세 개편, ea9b722f3a 기질 기록, 1b1c449fc9 토스 심사 기록, 3704567362 운세 인수인계, 956972f81e Jest 등록, bcae69b6ed 토스 의존성 분리, 4b2a8fbe87 기질 문서 추가. 이후 main의 휴먼디자인 변경은 이 배포에 포함되지 않았다.

## 승인 상태

2026-12-18 사용자 원문 “개선 계획을 세운 후 운영까지 반영시켜줘”, “숙요점은 서한비 검은 호랑이가 나오도록하고 각 마스터별로 오늘의 운세를 고품질로 정적으로 여러가지 경우의 수를 고려해서 실제 오늘의 운세를 볼 수 있는 관법을 통해 생성해주도록해줘”.

같은 날 “다른 세션의 문서 커밋 3건도 함께 배포해도 돼. CI 결과 확인하고 오늘의 운세 개편 운영 반영한 뒤 실제 모바일 화면에서 검수까지 완료해줘”, 뒤이어 “추가 1건과 배포 전까지의 인수인계 문서 전용 변경도 함께 배포”. 문서 전용 동반 배포 승인은 첫 배포에서 사용했다.

## 작업 규칙과 함정

- 가격, 이용권·월정석·단건 결제 정책, 인증, API, DB, 운세 계산은 수정하지 않았다. 토스 앱 심사 제출은 하지 않았다.
- __tests__/fortune/today-master.test.mjs는 Jest에 등록해야 한다. node:test로 작성했던 초기 실패를 수정하고 4건 실행을 확인했다. 전체 Jest 재검사 9,955건 통과, 기존 1건 건너뜀.
- 앱과 공유하는 DailyTarot에서 웹 전용 DailyStory를 정적으로 가져오면 오프라인 번들에 24컷이 들어가 102,678,650바이트로 한도를 넘는다. 웹 상위 컴포넌트에서 주입한다. 마지막 코드 CI는 토스 검사를 생략하는 등급이라 앱 빌드와 테스트를 별도로 실행했다. 빌드 99,798,086바이트, 테스트 1,833건 통과. Windows 산출물은 용량 검사용이다.

## 설계

- lib/marketing/yehwa-home.mjs에서 메인 오늘의 운세를 /today/로 연결했다.
- app/today와 app/fortune/[period]의 한국어 오늘 결과에 기존 계산 데이터 기반 해석을 추가했다. lib/fortune/today-master.mjs는 일간·십성, 27숙 관계, 베다 타라와 나크샤트라, 수비학을 분리한다.
- lib/tarot/daily-three.mjs의 메이저 22장 × 세 자리별 문안과 DailyTarotGuided의 이미지 준비 후 공개, 실패 시 대체 카드와 상징·이름을 적용했다.
- public/images/today/scenes에 새 WebP 24개. 네오, 서한비와 검은 호랑이, 윤달, 무성과 영냥이, 연이를 D:/CodeDestiny-Build의 원본을 참조해 제작했다.
- components/fortune/scroll/DailyStory, DailyShare, DailyConsultations에서 정사각·세로 PNG와 주제별 판매 중 상담 최대 3개를 제공한다. 추가 생성 요청 없음.

## 단계

- [x] 메인 직행, 결과 해석, 삽화, 타로, 공유, 추천 구현 및 main 반영. 마지막 웹 분리 후 관련 22건, 타입 검사, check:pre-push 성공.
- [x] 운영 배포 및 Pages·Worker SHA 재대조.
- [x] 실제 운영 주소를 Playwright 모바일 에뮬레이션 Chromium 390px, WebKit 375px에서 비로그인 검수. 실물 단말이나 실제 결제·외부 공유 전송은 사용하지 않았다.
- [x] 메인 직행, 사주·숙요점·베다점·수비학, 별자리와 띠별 12개씩의 링크 및 양자리·쥐띠 샘플, 큰 글씨와 글만 보기, 타로 22장 중 세 장 터치와 공개, 정사각·세로 미리보기 및 숙요 PNG 다운로드, 추천 이미지·상세 8종과 네오 버튼 이동 확인.
- [x] 검수 자료 C:/Users/user/.codex/visualizations/2026/12/18/01a2875e-4a3a-7311-bb94-5aee0e3d83dc/today-production/ 의 live-chromium-flip-three.jpg, live-webkit-flip-three.jpg, live-chromium-sukuyo-reading.jpg, live-sukuyo-1080.png, live-sukuyo-1920.png 등. 비로그인 세션 조회 401과 기존 /ggulggul/index.txt 사전 로드 404가 배포 전후 모두 기록됐으나 검수 경로의 화면 진입에는 영향이 없었다.
