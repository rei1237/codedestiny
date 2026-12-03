# Android 출시 검수

2026-12-03 기준. 패키지는 `com.codedestiny.app`, 기본 앱 표시명은 꿀꿀운세다.

## 설정과 구매 경로

| 항목 | 현재 근거 |
|---|---|
| 빌드 | JDK 21.0.11, Gradle 8.14.3, Android Gradle Plugin 8.13.0, compileSdk/targetSdk 36. 일반 minSdk 24, 스테이징 검수 변형은 28. |
| 웹 셸과 브리지 | Capacitor Android/Core 8.4.3, App 8.1.0, Browser 8.0.3. 로컬 HTTPS WebView, 앱 복귀 콜백, 구매·자격증명·탐색·언어·위젯·배경화면·잠금 화면 네이티브 연결. |
| 권한 | 앱 소스에 인터넷, 배경화면 지정, 진동, 알림, 부팅 수신을 선언한다. 청구 등 라이브러리에서 병합되는 권한은 제출할 AAB의 매니페스트를 기준으로 한다. |
| 결제 | Google Play Billing 9.1.0. 앱에서 외부 웹 결제 진입을 막고 구매 토큰을 서버에 보내 주문·상품·권한을 확인한다. 구매 재조회와 중복 토큰 처리, 타 계정 재사용 차단은 모의 Worker 검사에 포함된다. |
| 회원 정보 | 탈퇴와 기존 구매 내역의 접근 회수를 분리하고, 사용자 식별 정보와 실구매 토큰은 개발 검수 로그에 기록하지 않는다. |
| 버전·서명 | 이전 설정은 누락·잘못된 값도 버전 코드 1로 처리했다. 릴리스 패키징 시 유효한 명시적 버전 코드(1~2,100,000,000)와 버전 이름을 검사한다. 디버그 빌드는 기본값을 사용한다. 서명은 기존 보안 설정 경로를 따른다. |
| 콘솔 | Play Console은 로그인 화면까지 확인했다. 자료 폴더에는 `1.0.58 / 58` 번들이 있다. 최고 버전의 근거는 전체 트랙과 초안 현황이므로 이 번호에서 다음 값을 추측하지 않았다. |

[Gradle 설정](../../apps/mobile/android/app/build.gradle) · [Capacitor 설정](../../apps/mobile/capacitor.config.ts) · [제출값과 데이터 수집 항목](../play-console-submission-values.md)

## 스토어 정책과 자료

공식 요건에서 새 앱과 업데이트의 대상 API, Play Billing 지원 기한 및 디지털 구매 결제정책을 확인했다. 프로젝트의 targetSdk 36과 Billing 9.1.0을 대조했다. 특정 계정의 정책 선언, 콘텐츠 등급, 광고·데이터 보안 답변과 이전 심사 상태는 Play Console에서 확인해야 한다. [대상 API](https://developer.android.com/google/play/requirements/target-sdk) · [Billing 지원 기한](https://developer.android.com/google/play/billing/deprecation-faq) · [결제 정책](https://support.google.com/googleplay/android-developer/answer/9858738)

한국 스토어의 두 브랜드, 운명학 도구, 마스터, 융합 상담 캡처 4장과 대표 이미지는 11월 22일 자료 폴더에 있다. 제출본의 실제 화면과 문구, 모든 트랙의 버전 번호, 서명 인증서와 Play Console의 앱 서명을 함께 확인해야 한다. [한국어 등록 자료](../../store-assets/google-play/ko-20261122/README.md) · [Play Billing 운영 절차](../play-billing-app.md)

기존 등록 문안은 한국어·영어·일본어 3종이며 서비스 내부 언어 선택은 12개다. 각 언어의 앱 제목·짧은 소개·상세 설명은 같은 원장에 있다. 앱 아이콘의 네이티브 정본, 연락처, 개인정보처리방침도 대조했다. 태블릿 전용 최신 스크린샷과 콘솔에 실제 적용된 설명·그래픽은 추가 확인 대상이다. [스토어 문안](../../apps/mobile/store-listings.json) · [앱 아이콘](../../apps/mobile/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml) · [고객 지원](https://code-destiny.com/contact-us/) · [개인정보처리방침](https://code-destiny.com/privacy-policy/)

**변경사항 문안 초안**

| 스토어 언어 | 사용자에게 알릴 내용 |
|---|---|
| 한국어 | 웹툰을 읽던 쪽에서 바로 이어볼 수 있어요. 무료 사주에서 같은 수의 오행을 함께 설명하고, 연간 타로에서 올해 결과를 다시 여는 방법을 안내해요. |
| 영어 | Resume a webtoon on the page you last read. Free Saju readings now explain ties between elements, and the yearly tarot guide tells you how to reopen your reading. |
| 일본어 | ウェブトゥーンを前回読んだページから再開できます。無料の四柱推命では同数の五行をあわせて紹介し、年間タロットでは今年の結果をもう一度開く方法をご案内します。 |

Google Play는 업로드한 번들로 계산한 압축 다운로드 크기를 사용한다. 일반 기본 모듈의 한도는 500MB이며, 200MB를 넘으면 모바일 데이터에서 설치할 때 안내가 표시될 수 있다. 원본 AAB의 파일 크기와 특정 기기의 다운로드 추정치는 각각 기록한다. [Play 앱 크기 기준](https://support.google.com/googleplay/android-developer/answer/9859372?hl=en) · [bundletool 측정 방법](https://developer.android.com/tools/bundletool)

## 기기 검수 범위

Android SDK의 API 36 가상 기기를 읽기 전용으로 띄우고 사용자 데이터망과 와이파이를 닫았다. 운영 서비스·실기기·Play 테스트 계정의 결제, 취소·환불과 계정 간 구매 복원은 이 로컬 검수에 포함하지 않는다.

## 첫 디버그 패키지와 실제 설치

12월 3일의 첫 APK·AAB는 **최종 무료 기능 UI를 반영하기 전에 패키징한 디버그 빌드**다. Gradle `:app:testDebugUnitTest :app:bundleDebug :app:assembleDebug`는 42분 14초, 122개 작업으로 성공했다. 단위 테스트 XML 5개에서 11건 통과, 실패·오류 0건이었다.

| 실물 검사 | 결과 |
|---|---|
| 완성 AAB | 530,455,245바이트. 기본 모듈 1개. bundletool 1.18.1 `validate` 통과. SHA-256 `4ec18cc960fe41dd502340a1f250a258938be255bfb11ea7126fd2637d24617b`. |
| 완성 APK | 551,440,664바이트. SHA-256 `ae31764105ff0a6c6a8736e065982b01084ea4e660a248fd431148e8b119b4d6`. |
| 매니페스트 | aapt2 36.1.0 `dump badging`에서 패키지 `com.codedestiny.app`, 버전 `1.0 (1)`, minSdk 28, targetSdk·compileSdk 36. 런처는 `com.codedestiny.app.MainActivity`, 표시는 ‘꿀꿀운세’다. 위 소스 표의 일반 설정과 이 디버그 변형의 실물 값을 구분한다. |
| 기기별 Play 다운로드 추정 | API 36, x86_64, 420dpi, en-US의 `device-spec.json`으로 APK 세트를 생성했다. `bundletool get-size total`의 최소·최대는 모두 **525,184,192바이트**(525.18MB, 500.85MiB)였다. 이 기기용 디버그 추정치는 500MiB보다 896,192바이트 크다. 제출 판단에는 최종 서명 릴리스 번들의 수치와 Play Console 검증이 필요하다. |
| 실제 설치 공간 | 첫 단일 APK를 설치한 에뮬레이터의 `base.apk`는 551,440,664바이트였다. 첫 실행 후 테스트 앱의 자체 데이터 디렉터리는 5,612KiB였다. 기기에 설치된 APK 크기와 Play 다운로드 추정치는 측정 대상이 다르다. |
| AAB에 포함된 큰 디렉터리 | ZIP 압축 기준 `base/assets/public/assets` 175.47MB, `images` 160.92MB, `feature-details` 81.28MB, `insights` 19.93MB. 배수 전 임시 APK 세트의 파일 크기는 537,059,434바이트다. |

검수 전용 AVD `remaster_qa_20261203`에서 기존 패키지가 없음을 확인하고 설치했다. 화면 1080×2400, CSS 뷰포트 412×839, DPR 2.625, Android System WebView 133.0.6943.137이다. 시스템 기본 네트워크는 없었고 Wi-Fi와 모바일 데이터는 모두 꺼져 있었다. `am start -W`의 첫 실행은 `COLD`, 상태 `ok`, TotalTime 5,919ms였다.

작업 PC의 `.tmp/grand-remaster-evidence/android/`에 `first-debug.aab`, `first-debug.apk`, 양쪽 SHA-256, `first-aapt-badging.txt`, `first-device-download.csv`, `first-installed-size.json`, `first-asset-sizes.json`을 보관했다.

### 첫 APK의 실제 화면과 재실행

| 기기에서 수행한 조작 | 실제 화면과 근거 |
|---|---|
| 통신 차단 상태로 처음 열기 | `You're offline`에서 `Open Moonlit Lotus`를 누르면 패키지에 포함된 연화당이 열린다. Android 뒤로가기를 한 번 누르면 첫 화면으로 돌아간다. `01-first-launch.png`, `02-offline-lotus.png`, `03-native-back.png`. |
| 브랜드 선택 | Wi-Fi와 모바일 데이터를 끈 채 WebView에만 온라인 상태를 알렸다. 외부 호스트 요청은 차단하고 로컬 정적 파일만 제공했다. 첫 화면의 영냥이 카드에서 고민 선택 화면이 열렸고, 꿀꿀운세 카드에서 상담 찾기와 전체 운세 목록을 열었다. 프로필 API가 없는 모의 조건에서 영냥이는 재시도 안내도 표시했다. `04-brand-home.png`, `05-yeongnyangi.png`, `13-flower-home.png`, `14-all-readings.png`. |
| 글꼴과 가로 폭 | 첫 화면, 영냥이, 꿀꿀운세 메뉴에서 글꼴 로딩을 마쳤고 412 CSS px에서 세 화면 모두 가로 넘침은 0px였다. WebView가 실제 그린 글꼴도 조회했다. 꿀꿀운세 문서의 첫 H1·H2는 번들 Pretendard Variable, 연간 타로 결과 본문의 첫 소제목은 기기의 Noto Serif CJK SC·Noto Serif였다. `04-brand-home.json`, `05-yeongnyangi.json`, `08-free-menu.json`, `first-result-fonts.json`. |
| 무료 오미쿠지 | 꿀꿀운세의 `Quick fortune readings`를 펼쳐 오미쿠지를 열었다. 오늘운·평온과 합성 질문을 입력하고 제비를 뽑자 대길 결과와 행동 조언이 표시됐다. 이 독립 화면에는 기록을 보관하는 기능이 없다. `08-free-menu.png`~`11-free-reading.png`. |
| 강제 종료 후 다시 열기 | 앱 프로세스 5045를 종료하고 프로세스가 사라진 것을 확인했다. 같은 설치 데이터에서 다시 연 새 프로세스는 6039였다. `am start -W`의 `COLD`, `Status: ok`, `TotalTime: 2331`과 오프라인 첫 화면을 확인했다. `first-relaunch.json`, `12-relaunch.png`. |
| 연간 타로 결과 생성과 재열람 | 게스트로 전체 운세 목록에서 무료 연간 타로를 열었다. 카드 뽑기·결과 API 각각에 프로젝트 엔진이 만든 로컬 합성 응답 1개를 돌려주자 2026년 12장 리딩이 표시됐다. 앱을 강제 종료한 뒤 새 프로세스에서 같은 메뉴를 열고, 서버 저장본 조회에는 404, 새 생성에는 응답을 제공하지 않았다. 결과 ID·카드 수·첫 문단이 동일했고 새 뽑기·생성 요청은 0회였다. `18-year-start.png`, `first-year-relaunch.json`, `22-year-restored.json`. |

첫 APK의 연간 타로는 저장된 결과를 복원했지만 태양 카드 대표 그림에는 `src`가 없었다. 같은 저장본에서 이미지 가로 픽셀값은 0이었다. 결과 엔진은 카드 ID를 연간 요약에, 상세 해석을 별도 객체에 보관한다. 화면이 두 값을 함께 사용하도록 수정했다. 저장본에 이미지 단서가 없거나 파일을 불러올 수 없을 때는 이 타로의 기존 중립 뒷면과 저장된 본문을 표시한다. 정·역방향 이미지, 개별 이미지 주소가 있는 이전 형식, 이미지가 없는 이전 형식을 포함한 UI 검사 5개가 통과했다. [표시 코드](../../js/tarot-year-fortune-experience.js) · [회귀 검사](../../__tests__/ui/tarot-year-public-result.test.mjs)

**영어 메뉴에서 오미쿠지로 이동할 때** 영어 메뉴는 `/emoi_omikuji_v2.html?lang=en`을 열지만, 시작·입력·결과는 한국어로 표시됐다. 원본 `emoi_omikuji_v2.html`과 배포 미러 `public/emoi_omikuji_v2.html`은 동일했다. 원본에는 `<html lang="ko">`와 인라인 결과 문구가 있고 언어를 선택하거나 전환하는 기능이 없다. 영문 사전은 홈 타일과 마케팅 소개 7개 필드까지만 제공한다. 플레이 화면의 영어 지원에는 입력·결과 사전과 화면 연결이 필요하다. [동기화 목록](../../scripts/sync-legacy-static-to-public.mjs) · [오미쿠지 정본](../../emoi_omikuji_v2.html) · [영어 사전](../../public/i18n/en.json)
