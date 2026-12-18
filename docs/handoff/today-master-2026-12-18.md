---
status: done
updated: 2026-12-18
next: 완료. 운영 재배포 불필요.
---

# 오늘의 운세 마스터 개편

## 첫 행동

운영 검수까지 완료했다. 추가 작업이 생기면 최신 main과 /api/version 및 /version.json을 확인한다.

## 지금 상태

- 저장소 rei1237/codedestiny. wt/today-comic-1218 작업 위치는 C:/Users/user/.codex/worktrees/today-comic-1218/code-destiny. 완료 문서 push 뒤 전용 워크트리 정리 대상.
- 최종 기능 수정 bcae69b6ed511cb298a614c7f08674c2e756572b. [코드 CI](https://github.com/rei1237/codedestiny/actions/runs/50234899545) 및 [배포 대상 CI](https://github.com/rei1237/codedestiny/actions/runs/50236327177) 성공.
- [공식 운영 배포](https://github.com/rei1237/codedestiny/actions/runs/50238978996) 성공. Pages와 Worker 모두 28337a787a에서 4b2a8fbe875b7863ba09307664f64378acd38a02로 전환한 것을 실서비스에서 확인했다.
- 배포 순서 2c606da31e 토스 제출 기록, 3df8c073df 메인 직행, f5d1e09803 운세 개편, ea9b722f3a 기질 기록, 1b1c449fc9 토스 심사 기록, 3704567362 운세 인수인계, 956972f81e Jest 등록, bcae69b6ed 토스 의존성 분리, 4b2a8fbe87 기질 문서 추가. 이후 main의 휴먼디자인 변경은 이 배포에 포함되지 않았다.

## 승인 상태

2026-12-18 사용자 원문 “개선 계획을 세운 후 운영까지 반영시켜줘”, “숙요점은 서한비 검은 호랑이가 나오도록하고 각 마스터별로 오늘의 운세를 고품질로 정적으로 여러가지 경우의 수를 고려해서 실제 오늘의 운세를 볼 수 있는 관법을 통해 생성해주도록해줘”.

같은 날 “다른 세션의 문서 커밋 3건도 함께 배포해도 돼. CI 결과 확인하고 오늘의 운세 개편 운영 반영한 뒤 실제 모바일 화면에서 검수까지 완료해줘”, 뒤이어 “추가 1건과 배포 전까지의 인수인계 문서 전용 변경도 함께 배포”. 승인은 위 배포에서 사용했다.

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
