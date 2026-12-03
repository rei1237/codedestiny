# Android 출시 검수

2026-12-03~04 검수. 패키지는 `com.codedestiny.app`, 기본 앱 표시명은 꿀꿀운세다.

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

12월 4일 비교용 검토본은 17,475,567 B, 44개 항목, 선별 화면 20장이었고 전 항목 CRC와 SHA-256 `58a1d7344e2efd57b1ebeaa84595ddfd2d11c50ff1c991f4b0881fe52ade524f`를 확인했다. 기존 1.0.58 자료에서 12장, 11월 한국어 자료에서 4장, 이번 에뮬레이터에서 4장을 골랐다.

최종 검토 ZIP은 **19,943,665 B**, SHA-256 `a70bde8a8bc50ece89c2f51961e9f84b82a228a65ac04d07a4d19ce8aa59ec13`이며 51개 파일의 무결성을 확인했다. 한국어·영어·일본어 등록 원문과 변경사항, 원본 188개 파일 목록, 화면 총 26장을 포함한다. 최종 APK에서 캡처한 태블릿·접힘·펼침 화면 6장은 별도 QA 참고 부록이다. 실제 Play 슬롯에 제출할 기기별 규격 자료, 현재 Play Console의 모든 트랙·초안 중 최고 버전과 2026년 공개·출시 현황은 운영 콘솔에서 확인해야 한다. [최종 스토어 등록자료 검토 ZIP](../../.tmp/grand-remaster-evidence/android/store-review.zip) · [6개 참고 화면 검증 기록](../../.tmp/grand-remaster-evidence/android/a54cf100ab/store-display-receipt.json)

기존 등록 문안은 한국어·영어·일본어 3종이며 서비스 내부 언어 선택은 12개다. 각 언어의 앱 제목·짧은 소개·상세 설명은 같은 원장에 있다. 앱 아이콘의 네이티브 정본, 연락처, 개인정보처리방침도 대조했다. 태블릿 전용 최신 스크린샷과 콘솔에 실제 적용된 설명·그래픽은 추가 확인 대상이다. [스토어 문안](../../apps/mobile/store-listings.json) · [앱 아이콘](../../apps/mobile/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml) · [고객 지원](https://code-destiny.com/contact-us/) · [개인정보처리방침](https://code-destiny.com/privacy-policy/)

**변경사항 문안 초안**

| 스토어 언어 | 사용자에게 알릴 내용 |
|---|---|
| 한국어 | 웹툰을 읽던 쪽에서 바로 이어볼 수 있어요. 무료 사주에서 같은 수의 오행을 함께 설명하고, 연간 타로에서 올해 결과를 다시 여는 방법을 안내해요. |
| 영어 | Resume a webtoon on the page you last read. Free Saju readings now explain ties between elements, and the yearly tarot guide tells you how to reopen your reading. |
| 일본어 | ウェブトゥーンを前回読んだページから再開できます。無料の四柱推命では同数の五行をあわせて紹介し、年間タロットでは今年の結果をもう一度開く方法をご案内します。 |

Google Play는 업로드한 번들로 계산한 압축 다운로드 크기를 사용한다. 일반 기본 모듈의 한도는 500MB이며, 200MB를 넘으면 모바일 데이터에서 설치할 때 안내가 표시될 수 있다. 원본 AAB의 파일 크기와 특정 기기의 다운로드 추정치는 각각 기록한다. [Play 앱 크기 기준](https://support.google.com/googleplay/android-developer/answer/9859372?hl=en) · [bundletool 측정 방법](https://developer.android.com/tools/bundletool)

## 기기 검수 범위

Android SDK의 API 36 가상 기기를 사용했다. 설치 검수 전용 AVD의 와이파이와 모바일 데이터를 끄고, 디버그 앱 설치와 테스트 결과 저장에는 이 기기의 전용 데이터 디스크를 사용했다. 실물 단말, Play 테스트 계정의 구매·취소·환불과 계정 간 구매 복원은 제출 전 확인할 항목이다.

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

**영어 메뉴에서 오미쿠지로 이동할 때** 첫 APK에서 `/emoi_omikuji_v2.html?lang=en`을 열자 시작·입력·결과는 한국어였다. 이 독립 화면에는 언어 선택 기능이 없다. `5cf1fa4d5b`에서 비한국어 홈 사전 11개에 각 언어로 결과 언어를 표시했다. 390px 일반 웹의 영어 홈에서 “Draw today’s fortune slip (in Korean)”을 누른 후 한국어 ‘마음 고르고 제비 뽑기’ 버튼까지 확인했다. 기존 마케팅 상세의 영어 대체 문구 7곳과 결과 본문 전체 번역은 별개다. [화면 원본](../../emoi_omikuji_v2.html) · [영어 사전](../../public/i18n/en.json) · [변경 후 화면](../../.tmp/grand-remaster-evidence/browser/service-journeys/omikuji-home-en-after-390.png)

### 12월 4일 최적화 디버그 후보

통신을 차단한 같은 에뮬레이터에 디버그 후보 `1.0 (1)`을 기존 데이터 위에 업데이트했다. 오미쿠지의 해외 언어 안내와 이후 결제 어댑터 변경을 패키징하기 전의 중간 후보다. 이전 설치에서 저장한 게스트 연간 타로 12장이 유지됐다.

| 실물 검사 | 첫 후보 | 최적화 후보 |
|---|---:|---:|
| AAB 원본 | 530,455,245 B | 454,509,771 B |
| 동일 기기용 다운로드 추정 최소·최대 | 525,184,192 B | **449,223,873 B** |
| 설치한 단일 APK | 551,440,664 B | 551,437,764 B |
| APK ZIP 항목의 압축 데이터 합 | 549,132,779 B | 472,195,524 B |
| APK의 로컬 ZIP 항목 사이 공백 합 | 4,096 B | 76,943,862 B |

Gradle `--offline :app:testDebugUnitTest :app:bundleDebug :app:assembleDebug`가 52분 44초에 끝났다. bundletool 1.18.1 검증과 같은 기기 정의를 사용한 APK 세트 생성을 통과했다. 다운로드 추정치는 **75,960,319 B(14.46%)** 감소해 449.22MB(428.41MiB)였다. 단일 APK는 증분 패키징이 남긴 ZIP 공백으로 인해 크기가 2,900 B 줄었다. APK 11,499개와 AAB 11,505개 항목의 CRC를 검사했다. SHA-256은 APK `afe218325672adacdec426503ce7de05078ef18370f9677d620c85067a4ab266`, AAB `08eb7489761227b83abb333f02a5af89d566436d543d0fdae4f9bcf241dc81e7`이다.

기기에서 꿀꿀운세의 전체 목록을 펴고 연간 타로의 보기 버튼을 눌렀다. 이전 설치에 남긴 정방향 태양은 폭 521px인 번들 이미지가 표시됐다. 로컬 모의 조회에서 역방향 저장본을 돌려주면 같은 태양이 180도 회전했고, 카드 식별자와 이미지가 없는 예전 저장본은 기존 ✦ 뒷면과 본문을 표시했다. 세 번 모두 새 결과 생성 요청 0회, 412 CSS px에서 가로 넘침 0px였다. 카드 중앙이 전면 화면에 놓인 상태에서 `optimized-upright.png`, `optimized-reversed.png`, `optimized-legacy-back.png`를 캡처했다. 같은 증거 폴더의 `optimized-artifacts.json`, `optimized-apk-zip-layout.json`, `optimized-device-download.csv`, `optimized-year-outcomes.json`에서 수치를 대조할 수 있다.

### 인증·무료 기능 반영 후의 기기용 크기

디버그 후보 `f29ed4d42a`는 공식 모바일 웹 빌드와 Capacitor 동기화를 거쳐 Gradle 증분 빌드 36분 10초, 122개 작업으로 완성됐다. 네이티브 단위 테스트는 직전과 입력이 같아 Gradle이 결과를 재사용했다. XML 5개에서 11건 통과, 실패·오류 0건을 확인했다.

| 같은 API 36 기기 기준 | 첫 후보 | f29 후보 |
|---|---:|---:|
| AAB | 530,455,245 B | 377,815,819 B |
| 단일 APK와 기기에 설치된 `base.apk` | 551,440,664 B | 397,276,776 B |
| bundletool 다운로드 추정 최소·최대 | 525,184,192 B | **373,092,772 B** |

같은 기기의 다운로드 추정치는 152,091,420 B(28.96%) 줄었다. 이 후보에서는 상세 이미지 2,158장의 공개 사본을 빌드 도구가 HTTPS로 읽어 원본 SHA-256과 대조한 뒤 참조를 바꿨다. 고해상도 부적 27장은 기존 검증 캐시를 사용했다. 이 파일들은 앱이 실행될 때 연결 상태에 의존한다. 로컬 무료 제비뽑기와 연간 타로 정·역방향 카드에는 패키지 내부 자산을 사용한다.

`adb install -r`로 기존 검수 프로필 위에 설치했다. 설치된 APK의 해시가 원본 `52cd380189e7c8e1524e5adb4d7b2ce718e6aea03edee23a2e2a295afef6c558`과 일치했다. AAB의 SHA-256은 `9cb49ead0cb0d225179a07e451b6718996b99fc6198d3488477f1c76852132f1`다. APK 9,351개와 AAB 9,357개 ZIP 항목의 CRC, `bundletool validate`, SDK 36.1.0의 `zipalign -c -P 16 4` 검사를 통과했다. 양쪽 패키지에 포함된 네이티브 공유 라이브러리(`.so`)는 0개였다. 증거는 `f29-artifacts.json`, `f29-installed-upgrade.json`, `f29-device-size.json`에 있다.

기존 구입 결과에서 발생한 React 자동 복구 경고도 Android WebView에서 비교했다. 같은 합성 계정으로 ‘내 기록’을 열어 로그인 상태를 복원한 뒤 네오 진로, 연이 뷰티, 12궁 상담을 열었다. 최적화 후보는 세 경로 모두 첫 렌더에서 #418을 기록했다. 인증 수정이 들어간 f29 후보는 세 화면의 본문 1,466자·2,231자·331자를 재표시했고 오류는 0건이었다. 두 실행 모두 원래 게스트 인증 상태와 저장된 연간 타로 12장 해시를 복원했다. [이전 설치 측정](../../.tmp/grand-remaster-evidence/android/optimized-owned-hydration-device.json) · [인증 수정 후 측정](../../.tmp/grand-remaster-evidence/android/f29-owned-hydration-device.json)

f29의 실제 홈에서 앱 언어를 한국어와 영어로 각각 선택했다. 원석 리딩은 ‘카드 리딩 열기 (무료)’와 ‘Open card reading (Free)’를 표시했다. 각 선택에서 로컬 합성 리딩 요청 1회로 다섯 장을 열었고 결제 요청은 0회였다. 영어 설정을 저장한 뒤 한국어 주소를 강제로 열면 앱의 주소는 영어로 돌아갔지만 버튼에는 ‘카드 리딩 열기 (Free)’가 남았다. 영어 오미쿠지 메뉴는 ‘in Korean’을 안내했으나 이동한 한국어 본문은 영어 언어 속성을 상속했다. [한국어·영어 사용 흐름](../../.tmp/grand-remaster-evidence/android/f29-free-entries.json) · [저장 언어와 주소가 충돌한 화면](../../.tmp/grand-remaster-evidence/android/f29-deeplink-ko-preference-en.png)

### 웹툰 대체 텍스트를 적용한 Android 기준본

`7ebf007ca8`은 이후 다국어 수정과 비교할 디버그 기준본이다. 외부 HTTP를 차단한 공식 모바일 웹 빌드에서 상세 원화 2,158장과 부적 27장의 기존 검증 해시가 모두 일치했고 두 종류의 원격 조회는 각각 0회였다. Gradle 오프라인 빌드는 31분 35초, 122개 작업으로 끝났다. 네이티브 테스트 XML 5개의 11건은 실패·오류·건너뜀 모두 0건이다.

| 기준본 실물 | 크기 | SHA-256 |
|---|---:|---|
| 단일 APK | 397,278,731 B | `a24a10ac2eae0c4c9a0cfe5462df4fb54a76b93c53a4b7859e7eed1d2774fdb6` |
| AAB | 377,823,810 B | `aa54ba84f9db5ab949b5d0e93d0e64fe0eccfd8b4c7f331e1fb68994831795f8` |

같은 API 36 기기의 bundletool 압축 다운로드 추정은 최소·최대 모두 **373,092,063 B(355.81 MiB)**다. 두 패키지에서 등록 웹툰 14편의 130개 대체 텍스트 각각을 정본과 비교했고, 찻집 중간 해상도 AVIF 10개는 총 801,206 B였다. ZIP 전 항목 CRC, bundletool 유효성, 16KiB APK 정렬이 통과했다. [기준본 해시와 포함 자산](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/final-artifacts.json)

가상 기기의 원래 화면 설정은 1080×2400, 420dpi, 자동 회전이다. 같은 Android WebView에서 창 크기를 바꾸고 운영체제의 실제 터치 입력으로 홈의 ‘미니 운세’에서 오미쿠지를 열었다. 합성 질문을 입력해 읽기 결과를 표시하고 다시 입력 화면으로 돌아갔다. 접고 펴는 동작은 한 에뮬레이터의 창 크기 변경으로 재현했다. 물리 경첩과 별도 태블릿 하드웨어는 실물 검수 대상이다.

| 7eb 레이아웃 | 실제 CSS 뷰포트 | 홈·결과 가로 넘침 | 화면 |
|---|---:|---:|---|
| 태블릿 가로 | 1280×800, 160dpi | 0px·0px | [홈](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/tablet-home.png) · [무료 결과](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/tablet-free-result.png) |
| 접은 폭 | 360×780, 200dpi | 0px·0px | [홈](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/fold-cover-home.png) · [무료 결과](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/fold-cover-free-result.png) |
| 펼친 폭 | 840×820, 200dpi | 0px·0px | [홈](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/fold-expanded-home.png) · [무료 결과](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/fold-expanded-free-result.png) |

접은 화면에서 열어 둔 결과의 등급과 요약은 화면을 펼친 직후에도 같은 해시였다. 첫 시도에서 전화 AVD의 기본 폭을 넘는 해상도로 전환할 때 에뮬레이터가 종료됐다. 동일 데이터 디스크에 호스트 그래픽과 기본 Android 회전을 사용해 검수를 이어갔다. 감독 도구의 10분 제한은 펼친 상태에서 같은 결과를 확인한 직후 만료되어, 해당 프로필의 홈과 결과 조작을 이어서 측정했다. [창 크기별 기록](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/final-display-profiles.json)

실제 소프트 키보드에서 최대 220자의 합성 질문을 입력했다. 키보드가 열린 입력창은 412×527 CSS px였고 홈 버튼으로 앱을 떠났다가 복귀한 뒤 863×384로 회전해도 같은 220자가 남았다. 렌더러 디버그 종료를 요청했을 때 네이티브 프로세스와 게스트 연간 리딩의 내용이 보존됐으며, 1.95초 폴링 시점에 새 WebView 렌더러를 확인했다. [키보드·백그라운드·회전](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/final-keyboard-background.json) · [렌더러 복구](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/final-renderer-recovery.json)

첫 강제 종료·재실행 검사에서는 콜드 스타트가 4,604ms에 끝났고 브랜드 두 곳과 뒤로가기 화면을 캡처했다. 마지막 화면 경계를 읽는 Android UIAutomator 명령이 실패했다. 같은 AVD를 다시 켠 뒤의 두 번째 실행은 시작 명령의 `Status: ok` 확인에서 실패했고 당시 도구가 원문 응답을 보관하지 않았다. 세 번째 실행에서는 Android 활동 트리의 실제 Capacitor WebView 경계를 읽어 412×839 CSS px와 대조했다. 강제 종료 후 PID가 2825에서 6624로 바뀌었고 Android가 보고한 콜드 스타트는 9,696ms였다. 브랜드 선택, 영냥이, 뒤로가기 안내와 꿀꿀운세 홈을 모두 통과했다. [초기 두 시도의 진단](../../.tmp/grand-remaster-evidence/android/7ebf007ca8-lifecycle-attempts.json) · [콜드 스타트 재실행](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/final-relaunch.json) · [네이티브 화면 경계](../../.tmp/grand-remaster-evidence/android/7ebf007ca8/final-system-bars.json)

### 최종 Android 디버그 후보

Android 앱의 소스는 `a54cf100ab254538b9cce861da099260788a112d`다. 공식 `npm run build:mobile:app`이 1,966개 정적 페이지를 생성했다. 검증된 원화와 부적 해시를 재사용해 원격 확인은 각각 0회였다. 앱 전용 후처리와 PortOne 차단 검사를 통과했고 전송한 8,776개 파일(594,702,648 B)을 원본과 바이트 단위로 대조했다. `npx --no-install cap sync android`는 6.43초, `gradlew --offline :app:testDebugUnitTest :app:bundleDebug :app:assembleDebug`는 18분 43초에 끝났다. Gradle의 122개 작업 중 15개를 실행했고 10개는 캐시, 97개는 최신 상태였다. 네이티브 테스트 작업은 기존 XML 5개의 11건 통과 결과를 재사용했다. [전송 해시](../../.tmp/grand-remaster-evidence/android/final-language-source-selection.json) · [Gradle·크기·단위 테스트 기록](../../.tmp/grand-remaster-evidence/android/a54cf100ab-native-receipt.json)

| 검수용 파일 | 크기 | SHA-256 |
|---|---:|---|
| [APK](../../.tmp/grand-remaster-evidence/android/final-debug.apk) | 397,269,204 B | `5747b915c1d1aaf6176c71103310fc4d797be34d2965f45dbfc307d0cca1948b` |
| [AAB](../../.tmp/grand-remaster-evidence/android/final-debug.aab) | 377,815,679 B | `b08c3b1a0feec9a90486bf081862db64a448aeedf7aeb717c712ff222ce9095c` |

APK 9,352개와 AAB 9,358개 전 항목의 CRC가 유효했다. `aapt2 dump badging` 결과는 `com.codedestiny.app`, 디버그 `1.0 (1)`, minSdk 28, targetSdk·compileSdk 36이다. 패키지에 네이티브 공유 라이브러리는 0개이고 16KiB ZIP 정렬 검사를 통과했다. 공식 bundletool 1.18.1의 `validate`, `build-apks --device-spec`, `get-size total`에서 API 36·x86_64·420dpi·en-US 기기의 다운로드 추정은 최소·최대 모두 **373,086,904 B(355.80 MiB)**였다. 첫 후보보다 152,097,288 B(28.96%) 줄었다. [매니페스트](../../.tmp/grand-remaster-evidence/android/final-aapt-badging.txt) · [기기별 다운로드 크기](../../.tmp/grand-remaster-evidence/android/final-device-size.json)

두 패키지 각각의 실제 라우트·이미지·언어 파일을 확인했다. 정본과 일치한 웹툰 대체 텍스트는 14편 130컷, 찻집 800px AVIF 10장은 801,206 B였다. 기준본과 비교한 한국어 사전, 체크아웃 진입 JS, 연간 타로 JS·CSS, 태양 그림, 공통 인증 청크의 바이트는 같았다. 앱에 포함된 12개 사전은 모두 소스 정본과 일치했다. 기준본 대비 값이 달라진 사전 항목은 힌디어 80개, 베트남어·스페인어·프랑스어·독일어·네덜란드어·말레이어 각 32개였다. 자미와 원석의 HTML 엔트리에서 실제 지연 로딩 파일까지 추적해 힌디어 10년 주기 접근성 문구 두 곳, 원석의 한국어 해설 언어 안내 11종과 마지막 모바일 말풍선 규칙을 확인했다. [패키지 내부 비교](../../.tmp/grand-remaster-evidence/android/final-artifacts.json) · [라우트별 로딩 근거](../../.tmp/grand-remaster-evidence/android/a54cf100ab-staged-route-content.json)

동일 AVD의 기존 데이터에 `adb install -r`로 업데이트했다. 설치된 `base.apk`는 전송 파일과 크기·SHA-256이 같았다. 강제 종료 후 PID가 3897에서 4486으로 바뀌었고, Android가 보고한 콜드 스타트는 1,678ms였다. 오프라인 첫 화면, 영냥이 진입·뒤로가기 안내와 꿀꿀운세 홈을 확인했다. [설치 파일 확인](../../.tmp/grand-remaster-evidence/android/final-installed-upgrade.json) · [콜드 스타트](../../.tmp/grand-remaster-evidence/android/final-relaunch.json)

힌디어로 전환한 실제 앱에서 합성 자미 명반 저장본을 불러와 상세 버튼을 눌렀다. 기준본의 섹션과 주기 두 버튼은 모두 베다 용어 ‘महादशा’를 접근성 이름으로 노출했다. 최종 설치에서는 세 곳이 자미의 ‘दस वर्षीय चक्र’(10년 주기)를 표시했다. 두 설치 모두 DOM과 WebView 접근성 트리의 이름이 일치했고 결과 생성 POST는 0회였으며 원래 게스트 기록을 보존했다. 명반의 가시 제목 ‘대한(大限) 타임라인’, ‘기본 명반 데이터’와 ‘Time of birth’는 여전히 한국어·영어로 표시된다. [기준본 접근성 이름](../../.tmp/grand-remaster-evidence/android/7ebf007ca8-hindi-reopened-owned-hydration-device.json) · [최종 접근성 이름](../../.tmp/grand-remaster-evidence/android/final-hindi-owned-hydration-device.json) · [명반 실제 화면](../../.tmp/grand-remaster-evidence/android/final-hindi-timeline.png)

| 최종 기기 검수 | 실제 결과 |
|---|---|
| 연간 타로 저장본 | 게스트 12장의 정방향 태양과 역방향 태양에 같은 521px 원화가 표시됐다. 역방향은 180도 회전했고, 카드 단서가 없는 예전 저장본에는 중립 뒷면과 기존 본문이 나왔다. 세 경우 모두 새 생성 POST는 0회였다. [기록](../../.tmp/grand-remaster-evidence/android/final-year-outcomes.json) |
| 기존 구매자 재열람 | 합성 구매자의 네오 교육·연이 뷰티·무인도 상담 3건에서 저장 본문이 열렸고 React 하이드레이션 오류는 0건이었다. 원래 게스트 상태와 리딩 해시도 보존했다. [재열람 기록](../../.tmp/grand-remaster-evidence/android/final-owned-hydration-device.json) |
| 찻집 웹툰 | 412px WebView에서 10컷을 스크롤해 표시·대체 텍스트와 가로 넘침 0px를 확인했다. 첫 컷은 800px 선택지도 제공했고, 이 DPR 2.625 기기가 실제 선택한 원화는 1080px였다. [10컷 기록](../../.tmp/grand-remaster-evidence/android/final-tea-device.json) |
| 태블릿·폴더블 | 1280×800·360×780·840×820 CSS px의 한국어 홈과 무료 오미쿠지 결과를 직접 조작했다. 6개 화면의 가로 넘침은 0px였다. 접은 폭에서 펼치면 등급·요약 해시가 같았고 입력 화면으로 복귀했다. 840px에서는 상단 브랜드명과 메뉴가 두 줄로 표시됐다. 원래 전화 해상도·밀도·자동 회전 설정도 복원됐다. [기기 설정과 6개 캡처의 해시](../../.tmp/grand-remaster-evidence/android/a54cf100ab/store-display-receipt.json) · [태블릿](../../.tmp/grand-remaster-evidence/android/a54cf100ab/tablet-home.png) · [접힘](../../.tmp/grand-remaster-evidence/android/a54cf100ab/fold-cover-home.png) · [펼침](../../.tmp/grand-remaster-evidence/android/a54cf100ab/fold-expanded-home.png) |
| 키보드·백그라운드·렌더러 | 실제 Android 키보드로 220자의 합성 질문을 입력했다. 홈 버튼으로 전환 후 복귀하고 키보드를 연 채 회전했을 때 863×122 CSS px에서도 문자 220개가 유지됐다. 별도 렌더러 종료 시험에서는 1.95초 폴링 시점에 새 WebView, 같은 네이티브 PID와 같은 게스트 기록을 확인했다. [키보드 기록](../../.tmp/grand-remaster-evidence/android/final-keyboard-background.json) · [렌더러 기록](../../.tmp/grand-remaster-evidence/android/final-renderer-recovery.json) |

원석 리딩은 한국어·영어에서 직접 원석을 선택하고 문질러 확인했다. 한국어 버튼은 ‘카드 리딩 열기 (무료)’, 영어 버튼은 ‘Open card reading (Free)’였다. 각 언어에서 모의 리딩 POST는 1회, 결제 POST는 0회였다. 응답을 1,250ms 지연한 한국어 검사에서는 1,258ms 동안 버튼이 비활성화됐다. 영어로 카드 5장을 직접 한 장씩 열어 이름과 정·역방향, 한국어 해설 구간 16개의 언어 속성을 확인했다. 영어를 저장한 뒤 한국어 주소를 열어도 최종 URL·버튼·요금이 모두 영어였다. 영어 홈의 오미쿠지 메뉴에서 한국어 제공 안내를 읽고 들어가면 시작·입력·로딩·결과 네 영역은 한국어로 표시된다. [원석·오미쿠지 실기 기록](../../.tmp/grand-remaster-evidence/android/final-free-entries.json)

원석 4번·5번 해설의 겹침은 전화의 실제 412×839와 같은 WebView를 390×844로 재현한 화면에서 모두 0 CSS px²였다. 두 해설의 좌우 경계가 부모 안에 들어갔고 가로 넘침도 0px였다. 첫 좌표 측정에서 오프라인 덮개가 사진을 가리는 것을 발견했다. 통신이 차단된 로컬 응답 검수 상태를 캡처까지 유지하고, Android 활동 트리의 WebView 좌표와 전경에서 실제 해설의 터치 지점까지 검증해 두 장을 재촬영했다. [412px 전화](../../.tmp/grand-remaster-evidence/android/final-crystal-bubbles-native.png) · [390px WebView](../../.tmp/grand-remaster-evidence/android/final-crystal-bubbles-390.png) · [전경·좌표·복원 기록](../../.tmp/grand-remaster-evidence/android/final-crystal-bubble-layouts.json)

최종 기기 스위트 8개와 별도 힌디어 보관본 검사가 통과했다. 원래 한국어 설정·1080×2400·420dpi·자동 회전으로 복원하고, 7eb 설치 종료 전과 마지막 설치 종료 전의 게스트 연간 12장 직렬화 원문 SHA-256 `1b00e3a4c1d6e836d7247be2749395fbf314e49e824b42f9c0fb72efab0fe2fa`가 같은 것을 확인했다. 와이파이와 모바일 데이터가 꺼진 전용 AVD를 정상 종료하고 ADB 목록에서 사라진 시점까지 확인했다. 실제 Play 계정의 주문·취소·환불, 업로드 서명, 물리 경첩·별도 하드웨어는 출시 전 현장 검증 범위다. [최종 8개 검사](../../.tmp/grand-remaster-evidence/android/a54cf100ab-suite.json) · [기준본 게스트 원문](../../.tmp/grand-remaster-evidence/android/7ebf007ca8-device-poweroff.json) · [최종 기기·게스트 원문](../../.tmp/grand-remaster-evidence/android/latest-device-poweroff.json)
