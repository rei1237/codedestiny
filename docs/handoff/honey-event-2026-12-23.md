---
status: blocked
updated: 2026-12-23
next: "git fetch origin main 후 pr-ci.yml에서 main의 기존 두 실패가 해소됐는지 먼저 확인한다."
---

# 출석 꿀방울과 이벤트 월정석

## 첫 행동

`wt/honey-event-20261223-195041`에서 `git fetch origin main`을 실행하고 `gh run list --workflow pr-ci.yml --branch main -L 1 --json status,conclusion,headSha,url`로 확인한다. 기존 main이 실패 중이면 그 위에 변경을 올리지 않는다.

## 지금 상태

기준 커밋 `18bbf5cb9f`의 [기존 CI 실패](https://github.com/rei1237/codedestiny/actions/runs/51312132425) 때문에 로컬에 보존했다. 다른 페이지에서 연결되는 링크가 없는 경로는 /animal/totem, /oracle/geomancy, /oracle/kemet이다. 토스 앱 크기는 100,245,047바이트로 제한인 100,000,000바이트를 넘었다. 출석 작업에서 두 영역은 수정하지 않았다.

기존 네오 호출 목록 보완은 `d7fc8ab06a`, 구현과 회귀 테스트는 `e963034185`에 있다. 원격 푸시와 배포는 하지 않았다.

## 승인 상태

2026-12-23 “네, 이 기획대로 구현해줘”. [확정 기획](https://chatgpt.com/space/page_6ef2ec86e4708191863309e7615d4a13). “최대 20%로 화끈하게 가자”, “신규 적립분은 모두 최대 20% 할인으로 통일”, “기존 10,000원 이상 대상 상담만 유지”, “중복 사용 금지”, “원가가 확인된 상품부터 할인 적용”, “할인 가능한 상담이 있을 때만 교환 허용”.

## 작업 규칙과 함정

공유 main의 미커밋 변경과 다른 워크트리를 보존한다. 기존 잔액을 이벤트로 이관하지 않는다. 홈은 templates/home-funnel.html과 i18n/authored 원문을 함께 수정해야 sync:public 후에도 유지된다. 실제 결제나 운영 DB 작업은 하지 않았다.

## 설계

[정책](../context/honey-fortune-policy.md)에 따라 신규 적립과 일반 월정석의 잔액을 분리했다. 서버가 결제액의 하한과 20% 상한 중 더 엄격한 쪽으로 제한한다. 검증된 상품별 원가 자료가 없어 worker/lib/honey-event-policy.js의 APPROVED_FLOORS는 비었다. 승인 자료가 생길 때까지 신규 교환과 할인은 닫고 적립은 유지한다. 테스트에 쓴 최저 결제액을 운영 값으로 쓰지 않는다.

## 단계

- [x] 출석·돌봄·찻집 적립, 교환과 결제 제한, 원래 만료일에 따른 취소 복원, 네오와 인간형 연이 화면 적용
- [x] 모의 화면과 경계값 확인, npm run check:payment-preflight, npm run check:payment, npm run check:pre-push 통과. Node 7,451건, Jest 10,040건 통과. 총 8건 건너뜀
- [ ] main 복구 후 최신 변경을 합치고 생성물과 결제 검사를 다시 확인한다. 이 문서를 완료로 갱신하고 커밋한 트리에서 check:pre-push를 다시 실행한다.
- [ ] main 전달과 CI 확인 후 이 작업의 워크트리만 저장소 절차에 따라 정리한다.
