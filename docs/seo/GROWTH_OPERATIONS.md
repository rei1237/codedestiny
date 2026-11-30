# SEO Growth 운영 기록

## 최신 관측: 2026-11-30

[주간 감사](AUDIT_2026-11-30.md)와 SEO_STATE.json을 우선한다. GSC 최근 28일은 32클릭/283노출(10/31–11/27), 색인 보고서는 11/27 갱신 464개다. 이전 관측은 history에 보존했다. 숙요 궁합의 실제 우선 편집본에 계산 방식이 다를 때의 비교 예시를 추가했다. 공개 34개 랜딩·1,118개 사이트맵 건강 검사 및 광고 경로 검사가 통과했다. 40개 URL AdSense 표본 크롤의 짧은 9개 기능 화면은 noindex와 광고 차단을 확인했다. 후보 5개 재검수, 발송 0건. 다국어 전수·지역별 CMP·광고 UX 감사는 미완료이며 과거 Ready Score를 현재 점수로 쓰지 않는다.

## 최신 관측: 2026-11-24

[재감사·실제 수정 기록](AUDIT_2026-11-24.md)을 우선한다. main 분기는 양쪽 커밋을 보존해 일반 병합했다. GSC 28일 페이지별 근거로 기존 3개 글을 수정하고, 번체 4개 허브의 동일 소개/FAQ를 주제별 내용으로 교체했다. KST 새벽 주간 보고서가 미래 날짜 오류로 멈추던 버그도 수정했다. 최신 계정 자료는 SEO_STATE.json에 저장하고 이전 자료는 history에 보존했다. 아래 9월 수치는 역사 기록이다. AdSense 재신청·광고 활성화·운영 승격은 하지 않았다.

기준 감사 관측일: 2026-09-08 KST. 운영 공개 SHA `06b0ad911b575abad74e049e4fdef36041fb376b`와 로그인된 GSC·Naver·AdSense 화면을 확인했다. 이 문서의 수정 사항은 별도 PR이며 배포 결과와 구분한다.


## 2026-09-14 주간 갱신 (아래 기준 감사와 구분)

- GSC 3개월(6/12–9/11): 클릭 31, 노출 377, CTR 8.2%, 평균 25.1위. 28일(8/15–9/11): 8 / 115 / 7% / 27위. 기간이 이동했으므로 9/8 기록 대비 증감을 개선 효과로 해석하지 않는다.
- 동일필터 이전28일(7/18–8/14)은 9클릭/135노출/6.7%/24.6위. 현재28일은 클릭·노출 감소지만 만세력은 0→3클릭, 숙요는 0→1클릭이다. 표본이 작아 인과를 주장하지 않는다. 숙요점 검색어를 직접 필터한 페이지는 /sukuyo/ 하나(0클릭/4노출/15.8위)로 확인했다.
- GSC 색인 276, 제외 1,822는 보고서 갱신일이 여전히 9/4다. 계정에 다시 접근했다고 색인 자료가 최신인 것은 아니다. 외부 링크 표본은 x.com·xploredomains.com 두 도메인 그대로다.
- Naver 최근 30일(9/13 갱신): UI 약 1.4천 클릭·13.7만 노출·평균 CTR 1%. 진단 9/12: 중복 title 1,643, description 1,642, 복수 H1 22. GSC와 집계 방식이 달라 합산하지 않는다.
- 기회: 내일 전갈자리 57클릭/12,168노출(0.5%), 처녀자리 53/7,258(0.7%), 천칭자리 51/6,271(0.8%). 현재 전갈자리 제목은 날짜와 검색 의도를 이미 표시한다. 같은 기간 검색어별 URL 매칭 없이 제목을 일괄 교체하지 않았다. 숙요 GSC 표본은 100회 미만으로 우선 검증 대상이다.
- 공개 건강 검사: 19개 랜딩·사이트맵 1,264 URL, 문제 0. 사이트맵 경로 수 증가는 콘텐츠 품질 승인 수가 아니다. 전체 1,264개 본문을 이번 주 다시 감수한 것은 아니다. 예약 작업 최근 3회 성공.
- Naver H1 진단 표본 중 karma-destiny-ai와 master-love-codex의 과거 v 쿼리 URL은 현재 H1 1개·clean canonical. pet-saju는 H1 6개이나 meta/header noindex로 검색 제외된 도구다. 진단 건수를 줄이기 위한 기능 변경은 하지 않았다.
- AdSense는 9/14에도 low value content로 주의 필요(계정 변경일 8/29). 기존 63/100은 9/8 내부 감사 점수로 유지하며 새 점수로 갱신하지 않는다. CMP 게시·광고 실동작·field CWV는 미검증이다.
- 후보 5개 본문 재검수: 4개 보류, 1개 제외 유지. 大久保 공식 문의 경로 확인. 독립 트래픽 미확인이므로 점수 상향/발송 없음. Disquiet의 경쟁 서비스 소개는 UGC 사례이며 편집 추천이 아니다. 새 획득 링크·유효한 broken-link 대체 기회는 확인하지 못했다.
- 코드: 관측일과 GSC 집계 종료일 중 하나라도 8일을 넘기면 Quick Win 자동 추천을 비운다. 과거 데이터는 표시하되 현재 작업 근거로 재사용하지 않는다. 이전 관측은 SEO_STATE.json.history에 보존한다.
- 예약 지침의 예전 PR 절차를 main·check:fast·CI로 갱신했다. 다음 9/21은 동일 기간 비교/숙요 Query–Page 검증, 네이버 저CTR 페이지, 일본어 비교 자료와 CMP 검증이 우선이다. 월간 전수 감사는 10월에 수행한다.

검증: node --test scripts/seo/*.test.mjs, node scripts/check-seo-health.mjs, node scripts/seo/growth-cycle.mjs, npm run check:fast. 상세 결과와 main CI는 이번 전달 결과를 기준으로 확인한다. 기존 아래 로컬 전체 빌드 명령·PR #1841 결과는 9/8 역사 기록이며 반복 실행 지침이 아니다.

## 핵심 판단

AdSense 계정의 실제 거절 사유는 **가치가 별로 없는 콘텐츠**(계정 상태 2026-08-29)다. Google은 특정 거절 URL을 제시하지 않았다. 메타데이터 통과나 글자 수 증가만으로 해결됐다고 판단하지 않는다. 우선순위는 언어별 독립 가치, 체계별 계산 근거, 신뢰 정보, 안전한 광고 화면이다.

| 우선순위 | 근거 | 이번 조치 / 남은 일 |
| --- | --- | --- |
| P0 | 정적 정책 출력에서 한국어 반환 hreflang 누락, 해외 정책 22건 오류 | `/terms`, `/privacy`, `/contact` 정본 모듈을 정적 생성기에 연결. 같은 법률 본문 유지. 로컬 전수 검사 0건, 운영 배포 후 재확인 필요 |
| P0 | 일본어 홈의 신규 버튼·정원·신뢰·탐색 문구가 한국어; 긴 일본어 제목 잘림 | 홈 템플릿을 기존 12개 지원 사전에 연결(검색 대상은 기존 5개 유지). 일본어·중국어 줄바꿈 보정. 초대 보상 안내·동적 프로필·모달 전체는 미완료 |
| P0 | AdSense low value; GSC 382개 crawled / 229개 discovered not indexed | 콘텐츠별 독립 가치 검수 유지. 611개를 일괄 noindex하거나 색인 요청하지 않음. 과거 URL과 현재 정본을 분리 |
| P0 | CMP 게시와 실제 지역별 동의 흐름 확인 안 됨 | 광고 활성화·재신청 전 확인. Consent Mode만으로 CMP가 마련됐다고 판단하지 않음 |
| P1 | 숙요·만세력의 4–20위 작은 표본, 네이버 `/vedic/` 61클릭 | 기존 베다 FAQ와 일본어 소개 개선. 숙요/베다 비교 글에 계산 기준과 대조 절차·내부 링크 추가 |
| P1 | Naver title 중복 1,748 / description 중복 1,734 | `/about/?v=…` 과거 버전 쿼리 표본 확인. 현행 canonical·기존 버전 제거 코드 유지. 실제 노출 URL 감소 추적 |
| P2 | GSC 외부 링크 2개, 전문 분야 인용 기반 약함 | 후보 5개 기록(4개 보류, 1개 제외), 맞춤 초안. 검수·발송 없이 후보를 획득 링크로 세지 않음 |
| P3 | 이미 많은 콘텐츠와 계산 도구 존재 | 신규 대량 글 대신 기존 비교 자료·용어·계산 기준 강화. 원자료 없는 운세 통계나 창작 연구 결과 금지 |

## 계정 실측

GSC 웹 검색, 전체 국가·기기, **2026-06-07–2026-09-06**: 클릭 **31**, 노출 **391**, CTR **7.9%**, 평균 순위 **24.5**. 이는 주간 수치가 아니다. 색인 보고서(9/4)는 색인 **276**, 제외 **1,822**. 제외에는 404 765, 리디렉션 280, noindex 105, 대체 canonical 24, robots 18, 403 5, canonical 미선택 중복 5, 기타4xx 2, 5xx 2, 401 1, 크롤링 후 미색인 382, 발견 후 미색인 229, Google 다른 canonical 4가 있다. 의도된 제외도 포함한다.

- Query: 만세력 5노출/19.6위, 숙요점 업태 3/8.0, 숙요점 영친 3/8.7. 모두 낮은 표본으로 우선 조사 후보다.
- Page: `/insights/astrology-synastry-compatibility-fun-guide/` 13노출/14위, `/insights/sukuyo/` 11/14.9, `/sukuyo/` 8/9.4. Query와 Page를 임의로 조인하지 않는다.
- 국가 표본: 한국 30클릭/306노출, 일본 0/15, 미국 0/38. 기기: 모바일 22/199, 데스크톱 9/191, 태블릿 0/1.
- GSC 링크: `x.com`, `xploredomains.com` 각 1개, 홈 대상. 전체 인터넷 링크나 이번 주 신규 링크 수가 아니다. 관련 referring domains 증가 미확인.
- GSC CWV: 모바일·데스크톱 모두 데이터 부족. INP/LCP의 실제 사용자 기준 판정 불가.
- Naver 최근 30일(9/7 갱신): UI 반올림 표시 클릭 **7.3백**, 노출 **5.2만**, CTR **1.4%**, 색인 **4.3백**. 정확한 정수로 변환해 비교하지 않는다. 인증/HTTPS/사이트맵 정상. 상위 페이지 `/vedic/` 61/1,428, `/sukuyo/` 36/1,274, `/astrology/` 25/1,518.
- Naver 추가 진단: 색인 제한 57(redirect 48, 접근 불가 9), meta noindex 879, description 누락 11, title 복수 1, H1 복수 41, alt 누락 14. 현재 canonical URL 크롤링과 같은 시점·모집단이 아니다.
- AdSense ads.txt 화면은 ‘찾을 수 없음’이지만 공개 `/ads.txt`는 HTTP 200이며 계정 게시자 레코드와 일치한다. 과거 계정 상태를 현재 파일 부재로 단정하지 않는다. 재검토 요청은 실행하지 않았다.

원시 UI 표본과 기간은 [SEO_STATE.json](SEO_STATE.json)에 저장한다. 전체 Query 68행·국가 22행을 모두 내보낸 것은 아니다. 다음 주에는 최근 28일과 이전 28일을 같은 필터로 비교하고 Query–Page 교차표를 추가한다.

## 사이트·콘텐츠·기술 범위

기존 [서비스 목록](SERVICE_INVENTORY.md), [인사이트 목록](INSIGHT_INVENTORY.md), [유명인 검토](CELEBRITY_CONTENT_AUDIT.md), [검색 의도](SEARCH_INTENT_MAP.md)를 재사용한다. 기존 목록은 홈 서비스 57, 랜딩 19, 인사이트 113, 공개 유명인 156을 포함한다. 이는 수동으로 모든 문장의 정확성을 승인한 수가 아니다. 이번 빌드에는 페이지 템플릿 242, HTML 805, 사이트맵 URL 488이 있다. 정적 셸·정책 별칭·오류·비공개 출력은 HTML 수에 포함되며 모두 색인 대상이 아니다.

공개 HTTP 감사는 498개 경로, 현재 사이트맵 488개, 메타/HTTP 이슈 0건이었다. HTTP→HTTPS, www→non-www는 301, `/saju`→`/saju/`는 308, 임의 없는 경로는 404, 추적 파라미터는 clean canonical이었다. GSC의 과거 765개 404를 현재 사이트맵의 404 765개로 표현하지 않는다. 복수 변형을 조합한 모든 redirect chain은 미검증이다.

초기 HTML 정적 전수표는 `reports/SEO_ADSENSE_AUDIT.md`, 언어별 표는 `reports/I18N_TRANSLATION_MATRIX.md`에 `npm run seo:audit:complete` 가 생성한다(재생성 가능한 산출물이라 커밋하지 않는다). 빌드 산출물과 실제 HTTP 검사는 별도다. 구조화 데이터 JSON/타입/빵부스러기 목적지와 내부 인바운드 그래프를 기존 `seo-audit --source=out`으로 검사한다. 새 Person 경력이나 FAQ 리치결과 보장을 추가하지 않았다.

모바일 표본: 12개 경로 × 360/390/430/1280px = 48. 외부·API 요청을 모두 503 mock 처리해 확인했다. 가로 넘침·JS 오류 0, H1 각 1, 사이트맵 경로 488개 200, 없는 URL 404. 화면 이미지도 확인했다. 홈 한국어 잔여에는 브랜드와 보상 안내가 있으며, 번체 일부 신뢰 링크는 한국어로 이동한다. 단순 scrollWidth 검사가 발견하지 못한 일본어 제목 잘림은 이미지 검수로 발견해 줄바꿈을 보정했다. 광고가 실제 제공되는 상태의 CLS·오클릭·겹침은 아직 검증되지 않았다.

### 광고·동의·책임 주체

기존 `app/components/adsense-route-policy.js`는 홈/로케일 홈, 인증, 결제, 개인 결과, 로딩 등 경로를 차단하고 콘텐츠 경로를 구분한다. `verify:adsense-route-policy`와 mock 테스트를 유지한다. 실제 광고 슬롯과 버튼 간격은 광고 승인·제공 후 별도 확인해야 한다. 허용 경로라는 사실만으로 모든 상태에서 충분한 본문을 보장하지 않는다.

About·편집 정책에 운영 주체와 AI 활용 범위가 있고 대표자는 박병하로 명시되어 있다. 이 작업은 기존 경력을 번역했으며 새로운 자격·감수 이력을 만들지 않았다. 데이터 비교 글에는 재현 절차를 추가했고 결과를 과학적 효과 입증으로 표현하지 않는다.

개인정보/쿠키/광고 설명은 기존 정책을 재사용한다. 코드의 analytics_storage 처리는 확인했으나 인증 CMP 게시 증거와 EEA/UK/Switzerland 동의 전후 광고 동작은 확보하지 못했다. AdSense 개인정보 메시지 화면에서 게시 완료 메시지는 확인되지 않았다. 법률 문구·개인화 광고 설정·계정 설정을 임의로 변경하지 않는다.

## AdSense Ready Score: 63/100 (보수적 내부 편집 평가)

Google 평가나 승인 확률이 아니다. 2026-09-08 운영 상태와 확인 한계 기준이며, 미배포 수정으로 점수를 올리지 않았다. 9/9의 별도 AdSense 감사는 다른 배점으로 67/100·NOT READY를 기록했으므로 이 점수와 증감 비교하지 않는다. 최신 점수 재산정은 전체 질적 감사 후 수행한다.

| 항목 | 점수 | 근거 |
| --- | ---: | --- |
| 콘텐츠 품질 | 14/25 | 설명·도구는 있으나 실제 low value 거절과 수백 미색인, 전체 원고 검수 미완 |
| 독창성 | 8/15 | 여러 계산 체계와 비교 자산 존재, 독자적 연구·외부 인용 증거 부족 |
| 사이트 구조 | 8/10 | 허브·사이트맵·정본 존재, 정책 hreflang 배포 확인 필요 |
| 내비게이션 | 7/10 | 기존 내부 링크, 번체 신뢰 페이지/동적 현지화 한계 |
| 정책 페이지 | 8/10 | 사업자·연락·정책 공개, 지역별 CMP 실행 증거 부족 |
| 광고 배치 안전성 | 7/10 | 경로 차단 코드와 검증, 실제 게재 상태 미검증 |
| 모바일 UX | 5/10 | 표본 레이아웃 확인, 운영 광고 및 field CWV 부족 |
| 다국어 완성도 | 2/5 | 주요 본문 현지화, 홈·동적 상태 일부 한국어 잔존 |
| Technical SEO | 4/5 | 현행 정본 HTTP 정상, 과거 색인 오류·정책 반환 링크 추적 필요 |

재신청보다 먼저: 현지화 잔여와 독립 가치 낮은 주요 진입 화면 검수 → 수정 배포 확인 → CMP/광고 상태 확인 → 동일 정책 아래 재신청 판단. 단순 재신청 반복을 자동화하지 않는다.

## 주제 구조와 인용 자산

새 디렉터리를 중복 생성하지 않고 다음 기존 경로를 연결한다. 유료 상담은 기존 화면의 이용권·월정석·단건 결제 CTA를 사용하며 무료나 평생 정책을 추가하지 않는다.

| 주제 | Pillar / 설명 | Supporting / 근거 자산 | 도구 |
| --- | --- | --- | --- |
| 사주 | `/insights/saju/`, `/saju/guide/` | `/saju/five-elements/`, `/saju/ten-gods/` | `/manse/`, `/saju/` |
| 자미두수 | `/ziwei/guide/` | 기존 12궁·주성 해설 | `/ziwei/` |
| 숙요 | `/insights/sukuyo/`, `/sukuyo/guide/` | `/insights/sukuyo-27-mansions/`, `/insights/sukuyo-compatibility-guide/` | `/sukuyo/`, `/sukuyo/compatibility/` |
| 베다 | `/vedic/guide/` | `/compare/sukuyo-vs-vedic/` | `/vedic/` |
| 점성술 | `/astrology/guide/` | 기존 시너스트리 해설 | `/astrology/` |
| 관계/시기 | `/compatibility/`, `/today/` | 기존 연애·관계 가이드 | 기존 궁합·오늘 운세 입력 |

우선 Linkable Asset은 숙요 27숙 설명, 만세력, 기존 자미 명반, 숙요/베다 비교다. 이번 비교 글은 음력 월일 대응표와 항성황도 달 위치를 같은 결과로 취급하지 않도록 수정했다. 다음 자료는 ‘계산 입력·기준·실제 예시·한계·수정일’을 갖춘 방법론 카드다. 실제 표본 없는 계절별 통계나 AI로 만든 숫자는 PR 소재로 쓰지 않는다.

## 일본 SERP·백링크 운영

검색 표본에서는 宿曜 相性의 본명숙 입력과 관계 조합, インド占星術의 출생 시각·라그나·나크샤트라, 紫微斗数의 명반과 12궁 설명 의도가 확인됐다. 일본어는 ‘베다점’의 직역보다 インド占星術와 ヴェーダ占星術의 실제 용례를 함께 사용했다. 검색 도구의 표본은 일본 현지 Google 순위 측정이나 검색량 자료가 아니다.

후보와 개별 초안은 [outreach/candidates.json](outreach/candidates.json). 大久保占い研究室, omajinai, 八雲院의 실제 해당 글을 읽고 독자에게 필요한 계산 기준 안내를 제안한다. Disquiet에는 경쟁 제품 소개가 존재하지만 UGC 제품 등록과 편집자 획득 링크를 구분한다. hwajin의 경쟁 서비스 언급은 관측했으나 근거·브랜드 적합성이 약해 제외했다. 경쟁자의 링크가 있다는 이유만으로 등록하지 않는다.

점수: 관련성25 + 검색 발견10 + 원고품질15 + 최근성10 + 스팸안전15 + outbound품질5 + 독자증거5 + 자연스러운접점10 + 브랜드5 = 100. 80–100 우선, 60–79 보류, 40–59 낮음, 0–39 제외. 미확인 항목은 점수 0과 `unknown`으로 표시하며, 80점이어도 모든 항목과 편집 검수가 충족되지 않으면 연락 준비 완료가 아니다. 현재 독립 트래픽·실제 검색 노출 수는 미확인이므로 전부 발송 대상 확정 전 단계다. 연락 담당자 실명·주소를 추정 수집하지 않았다.

주 5–20개는 상한을 둔 목표이며 관련 후보가 부족하면 억지로 채우지 않는다. 이메일·댓글·제품 등록을 보내는 코드가 없다. 외부 발송은 별도 명시적 권한이 있을 때만 진행한다. 협찬/대가성은 공개하고 필요한 sponsored/nofollow를 사용한다. 획득 링크는 실제 페이지·관측일·연결 자산·rel·관련성을 확인한 뒤 상태에 기록한다.

Broken Link Building은 대체 가치가 있는 실제 404/410만 후보로 올린다. 이번 조사에서 검증 완료한 대체 링크 후보는 없다. 로그인 요구·403·타임아웃을 broken link로 세지 않는다. 다음 주 후보 글의 본문 링크만 소량 확인한다.

## 반복 자동화

기존 `check-seo-health.mjs`, `seo-audit.mjs`, 번역/광고 검사와 정적 빌드를 재사용한다. PR마다 전체 네트워크 크롤링을 추가하지 않는다.

| 주기 | 실행 | 동작 |
| --- | --- | --- |
| 매일 07:43 KST | GitHub `SEO Operations` | 19개 핵심 랜딩 HTTP·title·description·canonical·meta/header noindex, robots·사이트맵 488개 경로 차단 검사 |
| 월요일 08:19 KST | 같은 workflow | 일일 검사 + 저장된 근거에서 Quick Win/후보 점수/간단 주간 보고서 생성. 오래된 값은 stale 표시 |
| 매월 1일 09:37 KST | 같은 workflow | 일일/주간 + 기존 공개 전체 사이트맵 HTTP 감사 |
| 월요일 09:20 KST | Codex heartbeat `code-destiny-seo-growth` | 로그인 계정 갱신, SERP·후보 직접 조사, 유효하면 기존 글 3–10개 개선, targeted 검사·main 커밋/push·main CI. 월이 바뀌면 수동 품질 검수 포함 |

GitHub schedule은 활성 상태이며 2026-09-14 주간 실행 34789606575가 성공했다. heartbeat도 활성 상태이며 다음 예정은 2026-09-21 09:20 KST다. 머신/계정 세션 가용성에 따라 실행이 지연되거나 데이터 접근이 필요할 수 있다. 인증 정보는 저장하지 않는다. 심각한 변화가 없으면 알림/코드 변경 없이 종료하도록 설정했다.

CI는 읽기 전용 권한, 별도 concurrency, 45분 제한, 새 npm 의존성 없음, 결과 artifact 90일 보관이다. 실패하면 GitHub 실행 실패로 드러난다. 상태 파일은 자동으로 오래된 수치를 새 날짜로 덮지 않으며, heartbeat가 실제 관측 후 갱신한다. metadata·번역·끊긴 내부 참조는 최신 CLAUDE.md에 따라 main에서 최소 수정·targeted 검사·커밋/push·main CI로 전달한다. 동시 쓰기 세션일 때만 안전 워크트리 절차를 따른다. robots/noindex/redirect 대량 변경, 운영 배포, 실제 LLM·결제·운영 DB 쓰기, 연락 발송은 자동 실행하지 않는다.

검사 역할과 한계:

- HTTP/robots/sitemap/canonical/noindex/title/description: 매일 표본, 매월 전수.
- H1·중복 메타·hreflang·JSON-LD·고아: 기존 빌드 산출물 감사. 정본 아닌 별칭은 hreflang 반환 대상으로 강요하지 않도록 오탐을 수정했다.
- 모든 내부 링크·이미지의 HTTP 상태, 이미지 용량/WebP·AVIF 전환: 월간 편집 작업에서 기존 이미지 도구와 산출물을 조사. 현재 일일 스크립트가 전부 검사한다고 주장하지 않는다.
- LCP/CLS/INP: 기존 측정 도구와 GSC field 자료를 별도 사용. 로컬 mock CLS를 운영 CWV로 보고하지 않는다.
- Thin/AI/언어 품질: 본문 문자 수는 선별 신호만 제공. 독립 가치·중복 결론·사실 근거·가독성을 직접 검수한다.

## 실행 명령과 다음 주

```powershell
node --test scripts/seo/*.test.mjs
node scripts/check-seo-health.mjs
node scripts/seo/growth-cycle.mjs
$env:SEO_AUDIT_BASE_URL='https://code-destiny.com'
node scripts/seo-audit.mjs --crawl-sitemap
npm run check:fast -- --plan
npm run check:fast
npm run build:cf
npm run seo:audit:complete -- --strict
$env:SEO_AUDIT_OUT_DIR='dist'
node scripts/seo-audit.mjs --source=out --crawl-sitemap
node scripts/seo-public-smoke.mjs
```

주간 출력: `seo-qa/operations/weekly.md`와 JSON. 숫자 미확인은 null/미확인으로 남긴다. KPI는 관련 referring domains, organic clicks, non-brand impressions, Top3/10, 색인된 가치 있는 페이지, 자산별 인용 도메인, 브랜드 검색이다. 현재 Top3/10·non-brand 분리·신규 도메인은 기준값 미확보다.

다음 주 우선순위: ① 배포된 정책 반환 hreflang·홈 현지화 확인과 GSC 28일 비교 ② 보상 안내/프로필 등 잔여 현지화·CMP 실행 증거 ③ 숙요 관계 글의 Query–Page 매칭 후 기존 글 개선 및 일본 후보 재검수. 외부 연락은 발송하지 않는다.

## 정책·조사 출처

- [Google 스팸 정책](https://developers.google.com/search/docs/essentials/spam-policies): 링크 조작·scaled content abuse를 피한다.
- [AdSense 저가치 콘텐츠](https://support.google.com/adsense/answer/10015918?hl=en): 독자적 가치와 사용성 기준.
- [Google 인증 CMP 요구사항](https://support.google.com/adsense/answer/13554116?hl=en): EEA/UK/Switzerland 개인화 광고 조건 확인.
- [공개 편집 정책](https://code-destiny.com/editorial-policy/): 운영 주체·AI 활용 범위.
- [숙요 도구 표본](https://www.senjutsu.jp/labo/shukuyo-calc/aishou-love), [숙요 설명 표본](https://omajinai.co.jp/shukuyo/), [八雲院 사용 안내](https://yakumoin.net/support/how_to_use): 후보별 실제 콘텐츠 근거.

추가로 기존 지원 언어 7개의 공통 홈 키도 번역해 12개 사전의 키·런타임 검증을 통과했다. 새 색인 언어는 추가하지 않았다.

최종 통합 로컬 검증: check:fast의 Node 958개와 Jest 218 suites/2,422 tests, build:cf, 정적 HTML 805개·사이트맵 488개 감사, 48개 mock 브라우저 표본이 통과했다. Linux CI에서 발견한 검색 제외 목록 드리프트도 LF 정규화 후 재생성했다. CI의 최종 판정은 PR #1841 최신 HEAD를 확인한다.

계정 원본과 산출물은 관측 시점의 증거이며 이후 수치·정책·운영 상태가 바뀔 수 있다.

## 2026-09-21 로그인 복구 후 추가 조사

### 관측과 판단

- Naver 실적 갱신 9/20, UI 최근 30일 PC+모바일: 클릭 **1.9천**, 노출 **25.1만**, CTR **0.7%**. 반올림 총계는 정확한 정수로 변환하지 않았다. 검색어와 페이지 상위 10행을 각각 SEO_STATE.json에 보존했다.
- Naver 진단 갱신 9/19: 색인 표시 8.2백, 중복 제목 1,519(9/12: 1,643), 중복 설명 1,339(이전 1,642), 설명 누락 11, 복수 H1 19, alt 누락 20. 감소는 관측 사실이며 특정 코드 수정의 효과라고 단정하지 않는다.
- 중복 제목 표본: TCI 29개는 모두 v 쿼리, About 13개는 정본 1개와 v 쿼리 12개. 현재 TCI 쿼리 주소는 HTTP 200, clean canonical, noindex/follow였다. 기존 버전 쿼리 정리 코드와 결제 재개용 파라미터 보존 규칙을 유지한다.
- 설명 누락 11개는 주로 6~7월 진단이다. 현재 destiny-poker와 ifa-oracle은 description이 있다. 나머지 9개(codedestiny-novel, destiny-island, neville-meditation, fortune-teller-fish, celestial-harmony, geomancy-oracle-v4, emoi_omikuji_v2, yoga-guru, vedic-astrology)는 noindex/nofollow 기능 화면이다. 진단의 vedic 입력 쿼리 값은 개인 입력을 포함하여 저장하지 않았다. 진단 숫자만을 위해 검색 제외를 해제하지 않는다.
- Google 발견 후 미색인 1,023개 중 UI 최대 표본 **1,000개** 확인. 날짜별 경로 355개(허브 포함), 다국어 운세 381개(en94/ja94/zh99/zh-tw94), 나크샤트라 codex26개. 23개는 미관측이다. 날짜별 경로는 9/11, 다국어 경로는 9/14에 추가됐다. 신규 URL 대량 발견이 증가 배경이라는 추론을 뒷받침하지만, 과거 229개 전체 URL 목록이 없어 증가분의 완전한 원인 분석은 아니다.
- 제출된 통합 sitemap은 성공, 마지막 읽기 **9/21**, 발견 1,283페이지다. `/compare/sukuyo-vs-vedic/` 저장 URL 검사는 Google에 알려지지 않은 URL로 표시됐지만, 같은 날 12:07 KST 실시간 검사는 색인 가능·breadcrumb 유효였다. 공개 HTTP 200, index/follow, 정규 주소, `/insights/`의 실제 내부 링크도 확인했다. 보고서 간 상태 차이를 기록하고 색인 요청은 제출하지 않았다.
- 날짜별 운세는 의도된 최근 30일 보관이다. `/fortune/date/2026-08-21/dog/`는 현재 404, `/fortune/date/2026-09-18/dog/`는 200. 하루 12개 날짜별 URL이 바뀌는 구조에서 Google 수집 전 만료될 위험은 남는다. 날짜 검색어의 Naver 실제 클릭도 있어 근거 없이 전체 noindex나 최신 날짜로 일괄 redirect하지 않았다.

### 실제 수정과 남은 우선순위

- P1: 영어·일본어·중국어 간체/번체 운세 근거에서 `Waxing gibbous / First quarter`처럼 서로 다른 위상이 함께 표시됐다. 원본의 정밀한 영어 위상 식별자 8종을 한 번만 번역하도록 공통 formatter를 수정했다. 계산·점수·한국어 원본과 결제/인증/광고 설정은 유지했다.
- AdSense 관점에서는 다국어 본문의 영어 잔존과 사실적 표시 불일치 한 가지를 해결했다. 네 언어 본문 표본에서 한국어 잔존이 없었다는 사실이 전체 사이트의 번역·독립 가치 검수 완료를 의미하지 않는다. 기존 low value content 상태와 9/8 내부 점수 63/100을 그대로 유지한다.
- P1 다음 기회: Naver 내일 전갈자리 70클릭/26,225노출(0.3%), 처녀자리77/14,359(0.5%), 천칭자리64/12,753(0.5%). 검색어와 페이지는 별도 집계이므로 실제 검색어 필터로 확인 후 제목/도입부를 개선한다.
- P0 잔여: 콘텐츠 독립 가치·인증 CMP 게시·지역별 동의 흐름. 광고 활성화, 운영 배포, AdSense 재신청은 이번에 하지 않는다.

정책 판단 참고: [Google 색인 보고서](https://support.google.com/webmasters/answer/7440203), [중복 URL 정규화](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls). 모든 발견 URL의 색인이 목표는 아니며 의도된 제외와 기술적 차단을 구분한다.

- Naver 콘텐츠 확산(9/21 갱신): dcinside.com 연결 페이지 156, naver.com 79. 원문 URL/편집 인용 여부는 보고서에 없으므로 신규 획득 링크나 고품질 referring domains로 집계하지 않는다. GSC의 두 도메인과 서로 다른 검색엔진 관측 범위다.

## 2026-09-21 Google 저노출 집중 개선

- 같은 날 GSC 직접 조치·보안 문제는 모두 `감지된 문제 없음`. 이는 알고리즘상 품질 평가나 모든 색인 문제의 부재를 뜻하지 않는다.
- 검색어 `숙요점`을 실제 필터하고 페이지 탭 확인: 속성 1클릭/8노출/12.5%/23위. `/sukuyo/` 1/5, friendship-teamwork-guide 0/2, insights 허브·sukuyo 입문·oracle/sukuyo 각 0/1. 집계 기간 6/19–9/18. 페이지별 노출의 합계는 속성 집계와 다르며, 8회 표본으로 키워드 잠식을 확정하지 않는다.
- **확인한 품질 결함:** 공개 `/js/core/sukuyo-astronomy.js`는 `geocentric-sidereal-moon-longitude-lahiri`를 사용하지만 `/sukuyo/`와 `/insights/sukuyo-27-mansions/`는 음력 날짜표 안내를 제공했다. 코어는 9/10 변경됐고 설명 문서가 뒤따르지 못했다. 기술적 색인 허용만 확인하던 검사가 잡지 못한 제품·콘텐츠 불일치다.
- 현행 계산기를 고치지 않고 기존 안내 8개를 수정했다: 숙요 랜딩, 숙요 guide, 숙요/베다 비교, 숙요 입문, 궁합 가이드, 27숙, 본명숙/월명숙, 숙요/사주 비교. 입력 시각·시간대, 라히리 항성황경, 날짜표 방식과의 차이를 명시했다. 27숙에는 0도→묘숙/20도→필숙의 배정 예시를 추가하고 실제 생일 사례가 아님을 밝혔다. 본문 예시와 현행 코어를 연결한 회귀 검사 3개 통과.
- 대표 랜딩의 앞쪽 관련 링크에 27숙 계산 안내와 숙요/베다 비교 자료를 넣었다. 기존 서버 렌더링 링크 구조를 재사용했다. 신규 URL·라우팅·광고 허용·계산·가격·결제·인증 변경 없음.
- 변경된 5개 인사이트 원고에 실제 수정일을 기록하고 해당 AI 검토 hash를 갱신했다. `humanReview: unconfirmed`, `adsAllowed: false` 유지. 전문가 검수나 AdSense 승인으로 승격하지 않는다.
- 아직 수정하지 않은 숙요 연애·결혼 원고의 유형별 빈도/안정성 주장은 다음 검수 대상이다. 한계 문단이 있다는 이유만으로 본문의 단정을 정당화하지 않는다.
- 일본 검색 표본에서는 [大久保 계산 도구](https://www.senjutsu.jp/labo/shukuyo-calc), [omajinai 계산 안내](https://omajinai.co.jp/shukuyo/), [digtools](https://tools.digrart.jp/shukuyo-calculator/)처럼 입력→계산 방법→관계/자료 연결을 제공하는 페이지가 발견됐다. 위치·로그인 조건을 통제한 Google 순위 측정은 아니며, 이들의 정확성·효과를 검증한 것은 아니다. 날짜표 방식과 이 서비스 구현을 혼동하지 않는 설명이 차별화 자료의 출발점이다.
- 평가 기준: 운영 반영일을 확인한 다음 28일 동안 같은 핵심 URL 집단의 노출·비브랜드 검색어·클릭·색인을 비교한다. 아직 운영 배포하지 않아 성과 측정 시작일은 null. 새 날짜별 URL 수와 핵심 가이드의 실적을 합쳐 개선 효과로 보고하지 않는다.

이번 단계는 Google의 [사람에게 유용한 콘텐츠 평가 기준](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)에 맞춰 검증 가능한 제품 설명을 강화한다. 검색 노출 증가나 AdSense 승인을 보장하지 않는다.

## 2026-09-28 주간 관측

- GSC 3개월(6/26~9/25): 29클릭·357노출·CTR 8.1%·24.4위. 28일(8/29~9/25): 9클릭·99노출·9.1%·23.5위. 이전 이동 기간과 겹치므로 독립적인 개선 실험으로 해석하지 않는다.
- 색인 보고서 갱신일은 9/21: 색인 301, 제외 2,617, 발견됨-미색인 1,014, 크롤링됨-미색인 382. 전 관측 대비 색인 +9는 사실이나 특정 변경 효과는 미확정이다.
- GSC 외부 링크 9개/5도메인. naver.com·dcinside.com·innoforest.co.kr가 GSC에서 새로 관측됐지만 신규 획득일·품질은 미확인이다. 이노포레스트 원문 URL은 GSC에서 확인했고 공개 도구 접근은 실패했다. acquiredLinks나 관련 도메인 KPI로 승격하지 않았다.
- Naver는 재로그인 필요. 이번 주 수치는 null이며 9/21 관측은 history와 naverObservationHistory에 보존했다. AdSense 계정과 CMP는 이번에 재관측하지 않았다.
- 공개 상태 검사: 랜딩 19개, sitemap 1,300개 URL, 오류 0. 전체 모바일·콘텐츠 감사 결과가 아니다. 월간 감사는 같은 달 9/8 기록이 있어 이번 실행에서 반복하지 않았다.
- 기존 후보 5개(일본 3·한국 2) 본문 재검토. 大久保 작성자·9/21 수정일, 八雲院 문의 폼, Disquiet 소개의 실제 제품 연결 확인. 제한된 연결 3개에서 대체 제안할 깨진 링크는 확인하지 못했다. 점수는 미확인 항목을 유지하며 발송 0. 근거는 candidates.json의 evidence/reviewHistory에 있다.
- 시나스트리 0클릭/14노출/13.6위, 나밤샤 0/12/9.3위가 소표본 기회다. query-page 교차는 미관측. 기존 숙요 연애·나밤샤 품질 수정이 이미 main에 있어 수량을 채우는 재수정은 하지 않았다. 새 본문 수정 0개.
- 다음: Naver 로그인 복구, 위 두 글의 검색어 필터·공개 본문 대조, 10월 월간 감사. 현재 홈 정본은 app/page.js이며 index.html은 /ggulggul/ 및 로케일 셸이다. 과거 작업의 홈 정본 가정을 재사용하지 않는다.
- 원칙: [Google 사람 중심 콘텐츠](https://developers.google.com/search/docs/fundamentals/creating-helpful-content). 기록 갱신만으로 콘텐츠 개선·순위 상승을 주장하지 않는다.


## 2026-10-12 주간 관측

- GSC 3개월(7/10–10/9): 30클릭·486노출·CTR 6.2%·20.5위. 28일(9/12–10/9): 11클릭·214노출·5.1%·13.8위. Query/Page는 독립 표본이다.
- 색인 보고서 10/4: 370개 색인, 발견 후 미색인 931·크롤링 후 미색인 249. 사이트맵 재제출 효과로 단정하지 않는다.
- Naver 30일(10/11 갱신): 표시 약 3.7천 클릭·83.9만 노출·평균 페이지 CTR 0.4%. 정수 총계와 국가/28일/3개월 수치는 미확인.
- 최신 main의 기존 건강 검사: 27랜딩·955사이트맵 URL·0이슈. 오래된 primary 검사기의 958경고는 index 지원 이전 오탐. 새 코드 수정으로 보고하지 않는다.
- 후보 5개 본문 재검수, 점수 유지·발송0. 공식 문의 2개 접근 확인; 대체 가능한 broken link는 확인하지 못했다.
- 월간 감사는 부분 진행. 광고 경로·ads.txt 검증 통과. 번체 숙요에서 이미지와 이용권 안내 한국어 잔존 확인. CMP 실동작·다국어 전수·모바일·AdSense 계정 재관측 미완료, 점수 갱신 안 함.
- 당일 이미 진행된 베다 비교 개선과 기존 제목 실험을 보존하여 새 본문 개선 0개.
- main aedf583e3e84a135ec20c124926103c6e43e73ab의 Gift transaction integrity 실패로 push 보류. 다른 세션 변경 및 운영 배포 경계 유지.

추가 28일 교차 검증: GSC에서 sukuyo 星 mansion 검색어를 직접 필터한 뒤 페이지 탭을 확인했다. /en/ 단일 행 0클릭·27노출·5.3위로, 숙요 전문 페이지의 실적이라고 추정하지 않는다. 28일 query/page/country 상위10행도 별도 기록했다.

AdSense 계정 재관측(10/12): 계정 갱신 10/6 11:50 KST, 주의 필요/가치가 별로 없는 콘텐츠 지속. ads.txt는 승인됨으로 변경. 유럽 규정 카드에 새 메시지 만들기 표시, 게시된 메시지 증거는 확인하지 못함. 외부 CMP 부재를 단정하지 않으며 재신청/설정 변경 없음.

월간 HTTP 완료: 966경로·955사이트맵 URL. 경고 2건은 legacy / seed 및 sitemap.xml 전용 robots 정규식의 오탐이었다. 기존 sitemapDirectives 파서를 재사용하고 seed를 /ggulggul로 교체했으며 / 접근 검사는 유지했다. 원본 전수 보고서는 seo-qa/operations/monthly-full-before-fix.json에 보존. 변경 후 전체 check:fast 자동 승격은 다른 세션의 tsc/paid gates 실행·가용 RAM 약700MB로 미실행이다. 앞서 문서 전용 check:fast와 첫 커밋 pre-push는 통과했다.
