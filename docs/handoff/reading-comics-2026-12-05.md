---
status: in-progress
updated: 2026-12-05
next: 최종 변경 검사의 결과를 확인하고 커밋된 트리에서 check:pre-push 후 main에 전달한다.
---

# 상담 소개 웹툰

## 첫 행동

최종 검사가 진행 중이면 `.tmp/comics-delivery-check.log`에서 결과를 확인한다. 다음 작업에서 원화를 바꿀 때는 `content/reading-comics/provenance.json`에서 편별 참조 시트와 장면 지시를 먼저 읽는다.

## 지금 상태

작업 디렉터리는 `D:/Development/code-destiny/.tmp/worktrees/reading-comics-20261205-201616`, 브랜치는 `wt/reading-comics-20261205-201616`이다. 구현 커밋은 `f91a40726667e2dfd58c7bb09e448db62bbe62d1`이다. 기존 작업과 동시에 진행되어 별도 워크트리를 사용했다.

## 승인 상태

2026-12-05 사용자 요청 “Please implement the plan.” 및 “서한비와 무성, 윤달 등은 실제 캐릭터 원본은 참조해서 그 느낌으로 다시 그려주는게 좋겠어”. 적용 대상은 구매 전 서비스 소개다. main push는 저장소 전달 규칙을 따른다. 운영 배포는 별도 요청 대상이다.

## 작업 규칙과 함정

- 서한비·무성·윤달은 `D:/CodeDestiny-Build`의 공식 프로필 시트, 꽃돼지 연이는 저장소의 공식 시트를 이미지 입력으로 사용했다. 숙요점 두 편과 기본 점성술은 손님의 외모와 안내자를 분명히 구분해 다시 그렸다.
- 한글 대본을 바꾸면 `node scripts/design/letter-reading-comic.mjs <편 ID>`로 해당 원고를 다시 만든다. 기본 자미두수 명반의 글자는 예시 명반 JSON에서 읽으며, 위치는 해당 원화의 인쇄 칸에 맞춰져 있다.
- 윈도우 자동 CRLF 체크아웃에서는 기존 융합 상담 생성표 두 개가 줄바꿈 때문에 낡은 것으로 판정될 수 있다. 로컬 생성 후 두 파일의 바이트가 HEAD Git 객체와 같음을 확인했다. 해당 표의 내용은 구현 커밋에 들어가지 않았다.
- 홈 서가 소개가 달라지면 12개 언어 사전의 `home.shelf.storyText*`를 함께 갱신한다. 한국어 사전은 문장에서 번역 키를 찾을 때도 쓰인다.

## 설계

29편의 대본은 `lib/brand/reading-comics.mjs`에서, 말풍선이 없는 새 원화는 `content/reading-comics/art`에서 관리한다. 완성된 116컷과 해당 표지는 `public/images/reading-comics`에 둔다. 화면은 `ReadingComic`을 통해 같은 대사를 텍스트로도 제공한다.

## 단계

- [x] 기본 6종, 전문가·대표 상담 및 개별 서비스의 결과 범위와 목차를 확인하고 소개를 교체
- [x] 공식 캐릭터 시트 대조, 360·390·430·1280px 화면 검수, 전체 상담 서가 경로 및 모의 교환·FAQ 검증
- [x] 소개 전용 테스트 10개와 비한국어 전환 11개 통과
- [ ] 최종 변경 검사, 전달 전 검사, main push와 CI 상태 1회 확인
