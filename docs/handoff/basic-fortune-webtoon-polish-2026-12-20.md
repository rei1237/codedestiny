---
status: done
updated: 2026-12-21
next: 없음(완료). 남은 것은 아래 후속 메모뿐이다
---

# 기본 운세 웹툰 6편 v2 — 남은 다듬기

## 왜

2026-12-20 사용자 요청 「이야기 › 웹툰으로 배우는 여섯 가지 운세」 개편(카드 태그라인, 썸네일 6장, 웹툰 6편 8컷)은 끝나 운영에 나갔다.
사용자 지시 원문: "남은 문제도 새 세션에 인수인계해서 수정하도록해줘". 이 문서는 개편 때 검수에서 통과는 했지만 경미하다고 적어 둔 결함과, 미리 있던 UI 결함을 고치는 일이다.

## 지금 상태

- main 반영과 운영 배포 완료: 31531d355f(썸네일), cf1b340513(콘티), 6599dd47d9(웹툰), 249ecba607(sitemap). 운영 배포는 0db71d857b(다른 세션의 통합 배포)에 실렸고, code-destiny.com/saju/guide/ 에서 새 편을 확인했다.
- 콘티 정본: `docs/design/basic-fortune-webtoon-v2.md`. 데이터: `lib/brand/episodes/basic-{id}.mjs`. 컷: `public/images/master-episodes/basic-{id}/{01..08,cover}.webp`.
- 생성 원본 PNG 57장과 스크립트는 `D:/CodeDestiny-Build/webtoon-v2-gen/` 에 있다. `png/{id}-{NN|cover}.png` 이고, 옛 컷과 표지는 git 이력에 있다.

## 남은 작업

0. [x] 추가 요청(2026-12-20 사용자): "지금 운영에 변한게 내 의도대로 되지 않았어 … 딱 해당 운세라는 걸 알 수 있도록 변경한것 맞지? 제대로 수정해서 운영에 반영까지해줘" / "그림체는 … 새롭게 만든 2번째 그림체가 되어야하고 달빛 웹툰 서가하고 이야기 부분이 중복되니까 이런 문제가 없도록해줘" / "신년운세 연애비책, 흑월의 경고, 인생의 책은 … 2번째 단순한 그림체를 통해서 적용되도록해주고 운영에 반영시켜줘".
   - 원인(실측): 썸네일·컷을 같은 경로에 덮어써서 Cloudflare 엣지(/images/* max-age 7일 + SWR 30일)가 옛 그림을 계속 줬다. 기본 운세 표지·컷 URL 에 버전 쿼리를 붙였다(`basicEpisodeArtRevision`; 셸은 sync:public 이 `?v=build-<내용해시>` 로 다시 찍는다). 그림을 같은 경로에 바꾸면 반드시 값을 올린다.
   - 달빛 웹툰 서가 "대표 상담을 웹툰으로" 4장은 상품 카드의 반실사 일러스트(service-introductions, 3:2)를 그대로 줄인 `story-comics/{id}/shelf-art-{320,640}.webp` 를 쓴다. 표지 상자가 3:2 라 4:5 로 자르면 얼굴이 잘린다.
   - 서가에서 기본 카드와 이름이 겹치던 자미두수·서양 점성술·베다점은 상담 상품명("… 상담")으로 바꿨다. 서가가 그 상담 웹툰의 유일한 홈 입구라 빼지 않는다(consultation-webtoon-entry.test).
   - 다른 서가 소비처(app/consultations StoryDiscovery·StoryShelf, apps/toss)는 아직 옛 shelf.webp 를 쓴다.

1. [x] 그림 다듬기 8건(5fa2e1fdad): vedic-03·tarot-08·astrology-01 재생성, ziwei-07 크롭은 PASS 로 반영했다. saju-06 은 재생성본이 "가지를 전부 쳐낸 막대"로 읽혀 실패해 옛 컷을 유지했다(다시 만들 때는 "잎 무성한 나무, 굵은 그루터기 하나, 그 가지 하나만 바닥"으로 지시). vedic-01 크롭은 소품이 잘려 원본 유지, saju-cover·tarot-01 은 경미해서 건너뛰었다. 모두 visual-checker 가 "경미, 통과"로 판정한 것이다. 고칠 가치를 먼저 판단하고, 고치는 것만 다시 생성한다.
   - ziwei-07: 위쪽 약 87px 가 거의 단색 띠다. 가방 색이 시트와 다르다.
   - vedic-01: 위쪽 약 110px 가 비슷한 단색 띠다. → 두 건 모두 다시 생성하지 말고 원본 PNG 를 크롭해 다시 인코딩하는 것으로 충분할 수 있다.
   - vedic-03: 아홉 행성 구슬 중 토성에 현대 천문식 고리가 있다.
   - saju-06: 가지치기 장면인데 잘라야 할 가지가 여럿 남아 있다.
   - saju-cover: 위쪽이 약간 붐빈다.
   - tarot-01: 휴대폰 뒷면 카메라 모듈이 도드라진다.
   - tarot-08: 프레임 밖 사람 손이 보인다.
   - astrology-01: 훅 컷인데 '어색함'이 약하게 읽힌다.
2. [x] (8144ac6d38/1745c16533 계열, 사용자 답 "다시 그리기") 9장 전부 부드러운 웹툰체·목까지 가린 긴 드레스로 다시 그렸다(visual PASS, 04 는 실이 끊겨 한 번 더 생성). 홈 썸네일은 새 표지 3:2 크롭. basicEpisodeArtRevision 20261221a. 원래 메모: 숙요점 편 화풍 결정. 서한비 시트를 따라 어두운 고딕 반실사로 나왔고, 다른 5편의 부드러운 웹툰체와 다르다. 🔴 유지할지 다시 그릴지 사용자에게 묻는다.
3. [x] (ddf1451a0d) 정본은 루트 styles/home-funnel.css(public 은 미러). 모바일 카드 max(9.5rem, 60%) — minmax 의 % 상한은 넘치는 줄에서 늘지 않는다. 768px 부터 3×2, 1180px 부터 6장 한 줄. 360·390·960·1280 실측·visual PASS. 원래 메모: 홈 "이야기" 카드 줄의 미리 있던 결함 3건(Phase 1 화면 검수에서 발견):
   - 360px 에서 가로로 넘길 수 있다는 신호가 없다.
   - CTA '웹툰으로 알아보기' 가 두 줄로 꺾인다.
   - 960px 에서 6장을 한 화면에 다 볼 수 없다.
   위치: 생성기 `lib/marketing/home-consultation-picker.mjs`(basicStories), CSS `public/styles/home-funnel.css` 카드 줄, `public/styles/ggulggul-kit.css` `.gk-card__desc`. 생성물은 `node scripts/design/build-home-funnel.mjs` → `npm run sync:public`.
4. [ ] (2026-12-21 재시도도 "다른 프로세스가 사용 중"으로 실패, 안은 비어 있음. 편집기를 닫은 뒤 지우면 된다) 빈 폴더 `D:\Development\codedestiny-worktrees\story-webtoon-20261220-063107` 를 지운다(편집기가 잡고 있어 못 지웠다. 브랜치는 이미 지웠다).

"됐다"의 판정 기준:
- 고친 컷은 visual-checker 에 레퍼런스 시트와 함께 보내 PASS 를 받는다.
- 홈 카드는 360·390·960px 캡처로 판정한다.
- 가이드 6개에서 컷 이미지 로드 실패가 0이다. 닫힌 details 안의 moon-stories 이미지가 로드되지 않은 것은 정상이다.

## 정본 예시

- 컷 데이터 형식: `lib/brand/episodes/basic-saju.mjs`
- 장 앵커: `app/components/webtoon/MasterEpisode.tsx:15-20`

## 함정

- 이미지 생성은 codex-image(gpt-image-2)로 한다. Higgsfield 는 쓰지 않는다(사용자 결정).
- 생성 스크립트는 `D:/CodeDestiny-Build/webtoon-v2-gen/lib.sh` 다. `c <id> "<프롬프트>" <레퍼런스…>` 는 컷(1:1), `cv` 는 표지(2:3)다. 원본 png 가 이미 있으면 건너뛰므로, 다시 만들려면 먼저 옮겨 둔다.
- `codex exec` 를 쓸 때 세 가지를 지킨다.
  - `-m gpt-6-luna` 로 고정한다. 사용자 config 기본값 gpt-6.3-astra 는 model_not_found 다.
  - 백그라운드에서는 `</dev/null` 이 없으면 stdin 을 기다리며 무한정 멈춘다.
  - 병렬로 돌리면 결과 경로가 출력되지 않는 일이 잦다. 순차로 돌리고, 결과는 로그의 `session id` 로 `~/.codex/generated_images/<id>/*.png` 에서 회수한다.
- WebP 변환은 `node D:/CodeDestiny-Build/webtoon-v2-gen/towebp.cjs <체크아웃> <id>` 로 한다. 해당 편 9장을 모두 다시 쓴다. 컷은 600² ≤60KB, 표지는 960×1440 ≤140KB 다.
- 연이는 분홍 꽃돼지(인간형·한복 금지), 영냥이는 둥근 치비 고양이(인간형 금지)다. 손님 시트는 `D:/CodeDestiny-Build/손님 프로필 시트.png` 다.
- 컷 수를 바꾸면 `__tests__/ui/reading-comics.test.mjs`·`scripts/verify-consultation-story-edits.mjs`(합계 194)와 장 앵커를 함께 고친다.
- app/** 를 편집하면 `npm run sitemap:generate` 가 필요하다(sitemap drift).

## 검증

```
npm run check:fast
node --test __tests__/ui/reading-comics.test.mjs
node scripts/verify-consultation-story-edits.mjs
```

## 모르는 것

- 숙요 화풍(2번)은 사용자 결정 사항이다.
- 3번의 카드 줄 개선 방향(넘김 신호 형태, 960 배치)은 정해진 기준이 없다. 큰 화면 개편이면 방향과 성공 기준을 먼저 공유한다.
