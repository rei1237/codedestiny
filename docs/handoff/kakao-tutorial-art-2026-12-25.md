---
status: in-progress
updated: 2026-12-25
next: 2026-12-27 06:55 이후 codex 로 4컷을 생성해 임시 합성 컷을 교체하고 운영 배포한다
---

# 카카오톡으로 받는 방법 웹툰 — 임시 컷을 생성 삽화로 교체

## 첫 행동
1. `timeout 60 codex exec -m gpt-6-luna "say ok" --skip-git-repo-check </dev/null` 로 한도가 풀렸는지 본다(막히면 로그의 해제 시각을 사용자에게 알리고 멈춘다).
2. `OUT=<스크래치 png 폴더> bash docs/handoff/assets/kakao-tutorial-gen.sh 1` → 3 → 4 → 5 순서로 한 장씩 생성한다(1·3·4·5 가 웹툰 1~4컷이다. 2·6 은 예비).

## 지금 상태
- 2026-12-25 임시판이 main 에 있다: `/channel/#kakao-guide` 4컷, `public/images/story-comics/kakao/{1..4}.webp`(720×900).
- 임시 컷은 생성 그림이 아니다. 공식 원화 `yeoni-character-800.webp`·`yeongnyangi/original/hero-800.webp` 에 SVG 소품을 합성했다.
- 막힌 이유: codex 이미지 한도 소진(해제 2026-12-27 06:55), Higgsfield 잔액 0.42 < 장당 0.75.

## 승인 상태
- 사용자 2026-12-25: "일단 임시판은 반영하고 그 이후에 추천안으로 진행되도록해줘" — 추천안 = 27일 한도 해제 뒤 새 삽화를 생성·검수해 운영 반영. 교체분의 운영 배포까지 이 승인 범위다(dispatch 전 운영 SHA..main 범위 확인은 그대로).

## 작업 규칙과 함정
- 그림에 글자를 넣지 않는다. 고급·미니멀, 한 컷 한 뜻. 참조 시트는 `D:/CodeDestiny-Build/연이 프로필1.png`, `영냥이 프로필 시트.webp`.
- 생성 뒤 visual-checker 로 얼굴·체형·손발 개수를 공식 원본과 대조한다.
- 720×900 WebP 로 변환해 같은 경로에 덮어쓰고, `lib/brand/reading-comics.mjs` 의 `kakao` 컷 `alt`·`speakerX` 를 새 그림에 맞춘다. 그림 주소가 `?v=<readingComicArtRevision>` 로 고정돼 있어 같은 경로에 덮어쓰면 캐시된 임시 컷이 남을 수 있다. 이 리비전은 다른 웹툰과 공유하므로, 교체할 때 캐시가 실제로 갱신되는지 운영 채널 페이지에서 확인하고 필요하면 리비전을 올린다.
- codex 백그라운드는 `</dev/null` 필수, 순차 실행.

## 단계
- [ ] 한도 확인
- [ ] 4컷 생성·검수(필요하면 재생성)
- [ ] WebP 교체, alt·speakerX 갱신
- [ ] `node --test __tests__/ui/reading-comics.test.mjs`, 320/390/1280 화면 확인
- [ ] 커밋·push·main CI, 운영 배포
- [ ] 이 문서 `status: done`
