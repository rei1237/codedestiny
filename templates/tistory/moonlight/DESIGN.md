---
name: 달빛 예화 — Tistory Moonlight
description: 기존 Poster 스킨에 더하는 달빛 한지 명리 매거진
colors:
  night: "#222438"
  plum: "#393047"
  paper: "#f7f3eb"
  ink: "#343139"
  muted: "#6e6265"
  gold: "#c9b38d"
  line: "#dcd3c6"
  rose: "#e7bdc5"
  wood: "#426750"
  fire: "#975144"
  earth: "#816139"
  metal: "#62676f"
  water: "#47667c"
typography:
  display:
    fontFamily: "'Noto Serif KR', Georgia, serif"
    fontSize: "clamp(40px, 4.2vw, 62px)"
    fontWeight: 500
    lineHeight: 1.43
  body:
    fontFamily: "Arial, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
rounded:
  button: "8px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.night}"
    rounded: "{rounded.button}"
    padding: "15px 20px"
---

# Design System: 달빛 예화

## Overview

**Creative North Star: "달빛 아래, 사주 한 장"**

이 문서는 외부 Tistory 블로그에만 적용한다. Code Destiny 전체 디자인 정본을 대체하지 않는다. 짙은 남색의 달밤 표지와 밝은 한지색 읽기 영역을 연결해, 캐릭터의 정서와 긴 글의 가독성을 함께 유지한다.

사용자가 승인한 것은 메인 일러스트의 정체성이다. 전체 미리보기의 최종 시각 승인은 대기 중이며 운영 블로그는 변경하지 않았다. 구현 정본은 `images/moonlight.css`, `images/moonlight.js`, `home-before.html`, `home-after.html`이다.

## Colors

남색은 표지와 주요 대비, 금빛은 첫 읽기 행동, 한지색과 먹색은 본문에 사용한다. 자두색은 영상 영역을 구분한다. 오행색은 각 카드의 상단 선·인장·링크에 제한하여 텍스트 의미를 보조한다. 자미두수는 별도의 연보라 영역으로 구분한다.

## Typography

표지·제목에는 명조 계열, 설명·버튼·본문에는 시스템 고딕 계열을 사용한다. 실제 OS 폰트에 따라 렌더링은 달라질 수 있다. Google Fonts에서 Noto Serif KR을 불러오며 명시된 대체 글꼴을 유지한다.

표지 제목은 HTML 텍스트로 유지한다. 모바일 제목은 (40px), (350px) 이하에서는 (36px)이다. 모바일 본문은 (17px), 줄높이 (1.85)이며 본문 소제목은 (24/22px)로 구분한다. 전문용어는 짧은 설명과 함께 제시한다.

## Layout

본문 컨테이너 최대 폭은 (1180px)이다. 데스크톱 표지는 글과 그림의 2열, 최근 글은 3열, 마스터 소개는 4열이다. (900px) 이하에서 최근 글과 마스터는 2열로 전환한다.

(600px) 이하에서는 표지를 글 다음 그림 순으로 쌓고 좌우 본문 여백을 (20px)로 유지한다. 최근 글은 작은 오른쪽 썸네일이 있는 1열 목록, 마스터는 2열이다. 오행은 3개와 2개 행으로 배치한다. (350px) 이하에서는 표지 버튼을 세로로 쌓는다.

모바일 목차는 처음에 접고 제목과 항목 수를 보여 준다. 넓은 표는 표 전용 가로 스크롤 영역에 넣는다. 페이지 전체 폭을 늘리지 않는다.

## Elevation & Depth

한지색 면과 가는 경계선으로 영역을 나눈다. 주요 버튼에만 작은 그림자를 사용한다. 일러스트 자체의 수채화 질감과 달빛이 표지의 깊이를 담당한다. 자미두수 도안의 작은 기울기는 장식에 한정한다.

## Shapes

버튼·오행 카드는 완만한 모서리, 달과 오행 인장은 원형이다. 표지 그림은 데스크톱에서 거의 직각인 모서리 (2px), 모바일에서 직각이다. 자미두수 패널은 (12px), 도안은 (5px) 모서리를 사용한다.

## Components

- 첫 읽기 버튼: 최소 높이 (54px), 모바일 (50px). 보조 표지 버튼은 데스크톱 (48px), 모바일 (50px). 마스터 이동 버튼은 (48px), 메뉴 조작 영역은 (44px)이다. 키보드 초점 윤곽선을 유지한다.
- 오행 카드: 목·화·토·금·수 순서와 쉬운 기질 설명을 유지한다. 실제 글 `/5`, `/10`, `/11`, `/4#my-section-3`, `/2`로 연결한다.
- 자미두수: 열두 궁의 관계를 소개하는 장식 도안이다. 개인 명반이나 계산 결과처럼 표현하지 않는다. 사주와 구별되는 체계임을 설명한다.
- 마스터: 기존 서비스의 실제 상담 링크와 인물 이미지를 사용한다. 서양 점성술과 베다점은 별도 링크로 유지한다.
- 영상: 클릭 후 소스를 연결하여 재생한다. 자동 재생하지 않고 기존 포스터·한국어 자막을 사용한다. 동작 줄이기 환경에서는 장식 전환을 제거한다.
- 이미지 출처: `source-manifest.json`과 `prepare-assets.mjs`가 정본이다. 연이 공식 프로필 `docs/design/character-references/yeoni-profile-v1.png`와 영냥이 `public/assets/yeongnyangi/original/hero-800.webp`를 참조해 새 표지를 생성했다. `images/moonlight-cover-original.png` 하나에서 데스크톱·모바일·소형 WebP를 만든다. 두 얼굴·발·공유하는 책을 보존한다.
- 마스터·영상 포스터·자막은 기존 저장소 자산을 재사용한다. 영상 정보의 출처는 `lib/marketing/moonlight-video.mjs`다.

## Do's and Don'ts

- 원본 Poster CSS 바이트와 Tistory 치환 토큰 (111개), 검색·댓글·카테고리·RSS·광고 자리·인증 태그를 보존한다. 시각 레이어를 덧붙이며 원본 글 내용을 바꾸지 않는다.
- 연이의 연분홍 몸·분홍 연꽃·보라 스카프와 캐릭터 비율을 유지한다. 표지 정체성을 새로 교체하지 않는다.
- 결제 정책, 인증, API, DB와 서비스 가격은 이 스킨 문서의 변경 대상이 아니다. 실제 기능이나 승인되지 않은 혜택을 새로 약속하지 않는다.
- 검수 근거: `.tmp/tistory-moonlight-review/`의 `home-1440-full.png`, `home-390.png`, `home-320.png`, `article-390.png`를 시각 확인했다. `checks.json`에는 홈·본문 (1440/390/320px) 문서 폭 일치, 본문 목차 9개, 표 단독 스크롤, 메뉴·검색·더보기·목차 이동·목록 복귀 결과가 기록되어 있다.
- 영상은 클릭 전 소스 없음·요청 0건이 확인되었다. 이 기록은 로컬 미리보기 기준이며 운영 적용 결과나 영상 전체 재생 검증을 의미하지 않는다. 운영 적용은 최종 시각 승인 후 별도 확인한다.
