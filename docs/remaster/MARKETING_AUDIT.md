# 검색·공유·콘텐츠 유입 검수

2026-12-03 기준. 첫 방문자의 검색 유입, 웹툰 공유, 무료 체험과 상담으로 가는 경로를 살폈다.

## 검색과 공유

상담 이야기 13편은 작품별 공개 소개 페이지다. 변경 전 찻집의 주소를 공유하면 사이트 공통 그림이 나왔고 OG URL도 비어 있었다. 각 작품의 기존 720×480 표지에 제목·대체 텍스트를 연결했다. 이용 안내 웹툰도 자체 그림과 사이트 이름을 OG와 X에서 함께 사용한다.

로컬 mock 사이트에서 공유 크롤러 사용자 에이전트로 14개 페이지의 HTML을 조회했다. 모두 HTTP 200. canonical과 OG URL, OG·X 이미지 일치, 이미지 크기와 대체 텍스트를 확인했다. 13개 상담 이야기의 `noindex, nofollow`와 기존 대표 상품 랜딩의 역할을 보존했다. 실제 SNS의 캐시 갱신이나 검색 순위는 이 검사에서 다루지 않는다.

사이트맵 정합성 검사는 1,118 URL, 검색 엔티티 등록 검사는 77개 프로필을 통과했다. 브랜드·상담 탐색·공유·워드프레스·로케일 관련 6개 테스트 파일에서 25개 테스트가 통과했다. 공개 사전 키 검사에서는 영어 기준으로 10개 추가 언어 파일이 일치했다. 실제 번역 감수와 모든 URL의 모바일 렌더링은 계속할 항목이다.

## 블로그와 전문가 기록

- 워드프레스 공개 API에서 등록 글 5건과 최신 글의 게시일 2026-11-03을 확인했다. 저장소 목록의 최신 제목·날짜가 일치하며 5건 모두 서비스 링크가 있다. `/insights/`에는 최근 3건, 기존 관리자 페이지에는 목록과 검수 표시가 있다. [워드프레스](https://ggulggulinsights.wordpress.com/) · [최근 공개 글 API](https://public-api.wordpress.com/rest/v1.1/sites/ggulggulinsights.wordpress.com/posts/?number=1&fields=date,title,URL)
- 티스토리의 ‘달빛 예화 꿀꿀 운세 · 명리 매거진’을 공개 화면에서 확인했다. 명리 이론 글 10개, 서로 다른 서비스 주소 8개가 있다. 만세력, 자미두수, 꿀꿀운세 홈, 네오, 숙요점, 서양 점성술, 베다, 음악이 연결된다. 2026-12-04 공개 홈은 HTTP 200이었고 HTML 제목은 ‘코드 데스니티’로 화면의 매거진 이름과 달랐다. 외부 편집자가 사이트 이름을 검토할 수 있도록 기록했다. [공개 매거진](https://myblog0895.tistory.com/) · [직접 확인한 8개 주소](../../.tmp/grand-remaster-evidence/marketing/tistory-public-home.json)
- 네이버 원문은 2022년 글 1개와 2024년 글 2개가 저장소의 공개 기록에 연결된다. 서비스에서는 원문 작성 시점, 실제 사건과 같은 점, 어긋난 방식·날짜를 함께 보여준다. 경력 10년은 운영자가 제공한 이력이다. 상담 결과를 개인별로 감수했다는 표현, 미래 사건의 정확한 일자·방식 적중률, 과거 1:1 후기에서 현재 서비스 전체의 구매 만족도를 계산할 근거는 이 검수에서 확인되지 않았다. [공개 기록 페이지](https://code-destiny.com/insights/presidential-saju-public-records/) · [운영자 소개 정본](../../lib/brand/founder.ts)

## 게시 전 사용할 소재

워드프레스·티스토리에서 쓸 글 주제 12개에 각각 카드 한 장씩, 총 24개의 편집용 조각을 만들었다. 기존 원화·본문과 다른 도입 문장·글별 행동 버튼·플랫폼별 추적 URL이 들어 있다. 일간별 월간 운세는 실제 공개된 2026년 9월 사례로 날짜를 명시했다. 워드프레스 편집기에서 72개의 코어 블록을 다시 편집할 수 있었고, 두 플랫폼의 320~1,280px 화면 검사 96회에서 가로 넘침은 0px였다. 공개 원화 12개의 체크섬이 저장소와 일치했고 24개 연결 주소가 모두 HTTP 200이었다. 압축을 풀어 `index.html`에서 글 주제를 선택하고 해당 편집기용 조각을 복사할 수 있다. [카드와 사용법 ZIP](../../.tmp/grand-remaster-evidence/marketing/blog-cards.zip) · [편집기별 미리보기](../../.tmp/grand-remaster-evidence/marketing/blog-cards/index.html) · [재생성 스크립트](build-blog-cards.mjs)

12월 편집본은 인스타그램 세로 카드 20장(1080×1350 JPEG), 카드별 대체 텍스트·게시 문안, 스레드 칼럼 한 편으로 구성했다. 영냥이의 질문과 예시 상담 2장, 기존 네오 신년운세 웹툰 3장, 월간 운세 1장, 무료 사주의 예시 결과 1장, 오행별 5장, 원석 공방 1장, 마스터별 상담 7장이다. 각 마스터의 그림은 해당 작품의 기존 원화에서 가져왔다. 사주 예시는 생시가 없는 합성 명식의 분포를 실제 서비스 문구 함수에 전달해 만들었다.

카드와 칼럼의 연결 주소에는 출처·매체·캠페인·소재 식별자가 있다. ZIP의 `index.html`에서 각 그림을 눌러 해당 서비스로 이동하거나 `captions.md`에서 게시 문안과 대체 텍스트를 복사할 수 있다. 다음 달에는 `node docs/remaster/build-social-kit.mjs .tmp/social 2027-01`로 월 표기와 캠페인 링크를 함께 갱신한다. [편집본 ZIP](../../.tmp/grand-remaster-evidence/marketing/social-2026-12.zip) · [대표 카드 여섯 장](../../.tmp/grand-remaster-evidence/marketing/social-2026-12/preview.jpg) · [재생성 원본](build-social-kit.mjs)

| 채널·그림 | 게시 문안 | 연결 |
|---|---|---|
| 인스타그램 영냥이 소개. 기존 `public/assets/yeongnyangi/original/hero-800.webp`의 남색 모자와 눈이 보이게 배치 | **오늘은 어떤 이야기를 가져왔어?** 하고 싶은 말이 여럿이면, 제일 마음에 걸리는 장면 하나부터 골라 봐. 영냥이의 점술방에서 어떤 상담을 받을지 예시를 먼저 읽어볼 수 있어. | [영냥이 상담 예시와 입구](https://code-destiny.com/yeongnyangi/?utm_source=instagram&utm_medium=organic_social&utm_campaign=yeongnyangi-ask) |
| 스레드 시즌 1 첫 화. 실제 첫 장 `public/images/webtoons/yeoni-prologue/01-720.webp` | **아무도 재촉하지 않았다.** 알람은 여러 번 울렸고, 연이는 이제야 눈을 떴어요. 늦게 시작한 아침은 어떤 하루로 이어질까요? 영냥이 시즌 1의 첫 이야기를 만나 보세요. | [프롤로그 첫 화](https://code-destiny.com/yeongnyangi/season-1/prologue/?utm_source=threads&utm_medium=organic_social&utm_campaign=s1_launch) |
| 월간 운세 카드. 기존 `public/images/entry-webtoon/imagine-calendar-720.webp` | **달력에 약속 하나를 표시해 보세요.** 이달의 띠별·별자리 흐름을 읽고, 약속 전에 내가 직접 준비할 일 하나를 적어 보세요. 내 띠나 별자리를 골라 바로 읽을 수 있어요. | [월간 운세](https://code-destiny.com/fortune/monthly/?utm_source=instagram&utm_medium=organic_social&utm_campaign=public_share) |

세 문안의 소재, 채널과 캠페인 값은 공개 정보다. 이름, 출생일, 질문, 명식, 주문번호는 URL에 실리지 않는다. 정식 발행 전 각 채널의 실제 크롭과 링크 미리보기를 확인한다.

## 전환과 재방문

고민별 탐색은 공개된 고민 분류·서비스 ID를 보내고 동의를 확인한다. 별도 집계에서 `payment_verified`, `paid_report_ready`와 실제 열람을 구분한다. 상담 소개에서 결제 직전 안내로 넘어갈 때 실제 상품과 가격은 서비스 정본에서 읽는다. 이용 안내 첫 화면은 목차가 같은 링크 두 개를 한 개로 통합하고 주 버튼에 기존 `entry_webtoon_cta_click` 이벤트를 연결했다. 결제량·재열람률·환불률·추천 의사는 운영 집계와 사용자 조사로 확인할 항목이다.

## 언어별 색인과 비공개 화면

12월 3일의 `out/`을 파일로 읽어 사이트맵 6개와 HTML 1,994개를 대조했다. Android 패키징 과정에서 검색 파일을 정리하는 `dist/`와 구별했다. 표의 200은 감사 도구가 해당 정적 문서를 찾았다는 의미다.

| 사이트맵에 실린 HTML 언어 | URL | 정적 문서 200 | H1 1개 | 제목·설명 있음 | JSON-LD 파싱 성공 |
|---|---:|---:|---:|---:|---:|
| 한국어 `ko` | 617 | 617 | 617 | 617 | 617 |
| 영어 `en` | 127 | 127 | 127 | 127 | 127 |
| 일본어 `ja` | 128 | 128 | 128 | 128 | 128 |
| 중국어 간체 `zh-CN` | 127 | 127 | 127 | 127 | 127 |
| 중국어 번체 `zh-TW` | 119 | 119 | 119 | 119 | 119 |
| 합계 | 1,118 | 1,118 | 1,118 | 1,118 | 1,118 |

사이트맵에서 noindex URL, 내부 리다이렉트 URL, canonical 불일치는 각각 0건이었다. 요청 후보와 비공개 표본을 포함한 감사 경로는 1,128개다. `/records/`, `/records/view/`, 영냥이 `/library/`·`/result/`·`/room/`, `/checkout/`, `/login/`, `/signup/`, `/points/`, `/admin/`은 각 정적 문서에서 `noindex, nofollow`를 선언하고 사이트맵에 없었다. `/profile/`, `/payment/`, `/success/`, `/fail/`, `/api-hello-test/`는 이 export에 문서가 없었다. 운영 응답·인증 권한과 실제 검색엔진의 색인 채택은 별도 확인 대상이다.

| 감사 신호 | Android 타깃 정적본에서 재현 | 수정·일반 웹 원본 검증 |
|---|---|---|
| 영어·일본어·간체·번체 홈의 한국어 기본 주소 | HTML은 `/ggulggul/`, 사이트맵은 `/`여서 네 홈에서 각각 `x-default`가 두 목적지를 가리켰다. | 네 App Router 홈이 검색 정본 `HOME_HREFLANG_ROUTES`를 사용한다. 실제 메타데이터 함수의 모든 언어·주소가 사이트맵과 일치했고 네 홈의 `x-default`는 `/`다. |
| 네 언어의 영냥이 상담 입구 | 내부 HTML 인바운드 링크가 0개였다. | 각 언어 홈의 관련 서비스에 영냥이 링크를 추가했다. 네 페이지를 서버 렌더링해 같은 언어의 영냥이 URL을 확인했다. |
| 이파 오라클, 초융합 인사이트, 일본 특정상거래법 고지 | Android가 검색용 푸터 목록을 생략해 세 URL의 내부 진입이 집계되지 않았다. | 일반 웹 빌드 조건의 한국어·일본어 푸터가 같은 세 주소를 연결한다. |
| 제작용 캐릭터 시트 | 사이트맵 밖에서 색인 가능한 정적 시트 1개가 발견됐다. | 원본 `/assets/yeongnyangi/report/v1/character-sheet.html`에 `noindex, nofollow`를 추가하고 기존 HTML 파서로 확인했다. |

수정 전 전수 도구의 종료 코드는 1이었다. 위 표의 신호를 6개 항목(홈 4개, 연결 1개 묶음, 시트 1개)으로 보고했다. 수정 후 일반 웹의 중간 `out/`에서는 꿀꿀운세의 기본 셸이 네 언어 홈을 가리켜 상호참조 경고 4개를 냈다. 공식 배포 단계가 이 셸에서 홈 언어 묶음을 제거한 **일반 웹 `dist/`의 전수 검사는 종료 코드 0**이었다. HTML 1,996개, 감사 경로 1,128개, 사이트맵 URL 1,118개에서 내부 연결 없는 URL·불필요한 색인 허용 문서·언어 상호참조 경고가 각각 0건이었다.

런타임 번역기는 공개 셸의 언어 선택 12개와 번역 표식 2,108개를 확인했다. 영어 사전과 추가 10개 언어 파일의 키가 일치했다. 번역의 자연스러움과 결제 단계의 언어 연결은 원어 검수가 필요하다. 검색 랜딩으로 제공하는 다섯 언어의 범위는 위 표에 담았다.

검증은 `node scripts/verify-sitemap-canonical.mjs --dist=out`, `node scripts/seo-audit.mjs --source=out --crawl-sitemap`, `node scripts/verify-i18n-runtime-readiness.mjs`, `node scripts/verify-i18n-public-parity.mjs --all`을 사용했다. 일반 웹 배포본에는 `SEO_AUDIT_OUT_DIR=dist`로 같은 감사 도구를 실행하고 `node scripts/verify-sitemap-canonical.mjs --dist=dist`로 사이트맵 6개와 내부 리다이렉트 0건을 재확인했다. 작업 PC의 `.tmp/grand-remaster-evidence/seo/`에 첫 보고서가, `web-dist/seo-audit-report-out.json`에 완성본 결과가 있다.
