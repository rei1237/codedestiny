# 화면 편집 대상 등록 안내

관리자와 판매 화면이 같은 키를 사용한다. 운영자는 화면에서 편집할 수 있고 새 유형을 연결할 때만 개발 작업이 필요하다. 여기서 ‘기본값’은 서비스 코드의 공개 문구나 그림이다. 결제 카탈로그, 보관된 상담 결과, 조회한 사용자 값은 기본값으로 사용하지 않는다.

## 원본과 적용 경로

| 화면 | 원본 | 키 예시 |
|---|---|---|
| 대표 홈 | `lib/marketing/home-draw-copy.mjs`와 HomeLandingSections, MoonCardDraw | `home.hero.title`, `home.draw.ggulggul.action` |
| 꽃정원 | `scripts/design/build-home-funnel.mjs`에서 생성하는 홈, index.html의 기존 셸 | `garden.home.gk.heroLead`, `garden.featured.heukwol` |
| 영냥이 | NightHero, FirstVisitGuide, YeongnyangiBottomDock, Room, Library, ReadingLoading | `yn.greeting.pat`, `yn.welcome.concernSpeech`, `yn.room.sorting-hat` |
| 서비스 소개 | 검증된 feature-visual-details 카탈로그, FeatureIntroductionCatalog, renderFeatureDetailPanels | `service.tarot.headline`, `catalog.tarot.image` |
| 앱 홈 | AppHomeClient, FeatureMarketingDetailModal, FeatureVisualDetail | `app.spotlight.neo-operation-room.title`, `service.neo-operation-room.headline` |
| 상담 서가와 웹툰 | ConsultationHub, MasterEpisode, ServiceGuide | `episode.love-secret.summary`, `consult.card.tea` |
| 점술 랜딩 | FortuneLandingHero와 fortuneLandings | `landing.vedic.description` |
| 공통 안내 | 보관함, 공유, 검색, 후기 작성과 상담 준비 | `records.emptySearch`, `yn.share.title` |

## 개발자가 새 문구를 연결하는 방법

1. 표시용 원본과 영구 서비스 ID를 확인한다. ID를 번역, 문장 수정, 배열 정렬에 따라 바꾸지 않는다. 기존 번역 키도 영구 키로 취급한다. 삭제한 키를 다른 용도로 재사용하지 않는다.
2. `lib/cms/live-registry.mjs`가 허용 목록을 만든다. 정적 기본값은 `live-pages.mjs`에 페이지별로 정리했다. 한 행의 순서는 키, 코드 기본값, 운영자용 이름, 글자 제한 또는 카드 그룹, 필요 시 서비스 ID다. 이 파일은 선언한 키와 동일한 렌더링 위치를 함께 관리한다. 새 서비스 소개를 추가하거나 코드의 상세 기본값을 수정한 뒤에는 `node scripts/build-live-catalog.mjs`로 공개 표시값만 다시 추출한다. 이 명령은 운영자 발행과 관계없다.
3. 텍스트는 자식 컴포넌트가 없는 요소에 `data-cd-copy`, 교체할 그림에는 `data-cd-image`, 같은 부모 안에서만 이동하는 카드에는 `data-cd-card`를 붙인다. React에서 서버 치환을 받는 문구는 해당 텍스트 요소에만 `suppressHydrationWarning`을 설정한다. 링크·가격·아이콘이 붙어 있다면 수정할 글만 분리한다. 공유 위치는 `pages`에 반영 경로를 명시한다.
4. 꽃정원의 생성 영역에는 `scripts/design/mark-live-garden.mjs`가 빌드 때 기존 번역 ID, 카드의 서비스 ID와 등록된 역할을 조합해 키를 붙인다. 원본 문자열이나 화면 순서는 조회 기준으로 쓰지 않는다. 전체 HTML을 다시 직렬화하지 않아 인라인 코드와 공백을 유지한다. 생성 영역 밖의 기존 index.html과 공개 미러도 동일하게 유지한다.
5. 옵션 변경과 구매를 일으키는 속성, 로그인·결제·보상·환불 문구, 약관, 필수 고지, 개인화 정보에는 표시 키를 붙이지 않는다. 금액이 들어간 버튼도 원래 렌더러가 처리한다. 상품 카탈로그 ID와 상담 본문을 편집 객체에 넣지 않는다. 그림 속 대사는 문자가 분리된 경우에만 직접 편집한다.

## 동적 소개와 첫 이용 안내

- 상세 소개는 이용 조건을 확인하는 동안에도 동일한 `renderFeatureDetailPanels`의 `introOnly` 설정으로 제목·설명·그림을 출력한다. 시작 버튼 편집 대상은 할인·기간 정책을 반영하기 전의 원본 문구를 기준으로 판정한다. 기존 JS 원본과 공개 미러의 구현 및 타입 선언을 함께 맞춘다.
- 앱 홈의 한국어 대표 카드와 네오 소개 모달은 카드용 문구와 그림을 공유한다. 상세 본문은 검증된 서비스의 기존 키를 쓴다. 앱 홈과 카탈로그에서 같은 서비스를 다르게 소개할 때 카드 고유의 설명이 유지된다.
- 영냥이의 첫 방문 안내 버튼과 프로필 준비 안내는 `public/i18n/ko/firstVisitGuide.json`을 기준으로 대조한다. 인사말과 대화 장면이 바뀔 때는 React의 요소 키도 바꾼다. 한 장면에 적용된 문구가 다음 장면의 원래 대사를 덮는 것을 방지한다. 가격, 이용 혜택, ‘하루 동안 보지 않기’의 기간과 고객 프로필 값은 계속 제외한다.

## 확인

- `node scripts/build-live-catalog.mjs --check`로 서비스 목록과 상세의 기본값을 대조한다.
- `node scripts/design/build-home-funnel.mjs --check`로 생성 영역의 표식과 원본이 일치하는지 확인한다.
- `node --test __tests__/ui/cms-live-registry.test.mjs`로 허용 목록, 일반 고객용 상세, 홈 재생성과 공개 미러를 검증한다.
- 페이지별 등록 수와 직접 검증하지 못한 영역은 [편집 가능 범위](./editable-content-coverage.md)를 참고한다.

기존 `/admin/cms/`의 원본 편집과 기존 발행 데이터는 유지된다. 화면 편집 키가 있는 위치에서는 게시된 화면 편집값이 우선한다. 기존 배열 경로를 새 키에 순서대로 대입하지 않는다. 가격·정책과 연결된 질문, 계산한 결과, 별도의 프롬프트 편집은 이 허용 목록의 범위에 들어가지 않는다.
