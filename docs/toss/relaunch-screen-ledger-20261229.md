---
status: done
updated: 2026-12-31
next: 없음 — 단계 7 뒤 132개 화면 후 측정(e40c23d60d)으로 후 확인 칸을 모두 채웠다
---

# 토스 개편 화면 원장 (2026-12-29)

handoff `docs/handoff/toss-web-parity-relaunch-2026-12-29.md` 단계 1 산출물이다. 오프라인 미리보기(`npm run dev:offline`, 포트 4329)에서 앱 page 분기 전부와 토스 셸이 여는 웹 공유 화면을 하나씩 열어 쟀다. 측정 스크립트는 세션 스크래치(`.tmp/toss-relaunch/ledger-measure.mjs`)이고 캡처는 `.tmp/toss-relaunch/before-all/`에 두었다가 작업 끝에 지운다.

- 화면 132개: 앱 68개(`App.tsx` allowedPages 67 + `/nakshatra/codex/0`) · 웹 63개(`main.tsx` originalScreen 정규식 전부) · 첫 화면 1개.
- 캡처 시점: 주요 화면 10개(홈·꿀꿀·꿀꿀 펼침·영냥이·방·무료·타로 서재·보관함·설정·/records/)는 서체 통일 전(`before/`, BASE 5d6ca6b975). 나머지는 서체·색 통일 커밋 38ed9159d8 뒤(`before-all/`)다. 배치와 그림은 BASE 와 같다.
- 그림 수 = 화면 안 `img` 수(배경 그림 제외). 깨짐 = 불러오기를 마쳤는데 폭이 0 인 그림.
- 가격 = 홈 목록 항목에 걸린 가격 종류(`apps/toss/src/explore-map.mjs`, 표시는 `explore-cards.mjs` priceLabel). 항목이 아닌 화면은 "—".
- 상태 화면 = 첫 화면 글자에서 찾은 상태(비로그인·빈 상태·오류 문구·불러오는 중). 없으면 "기본 화면만".
- 담당 단계: 4 홈 · 5 둘러보기 · 6 질문하기 · 7 나머지.

## 개편 전 실측 결함 (해당 단계에서 고친다)

- 깨진 그림: `/app/home-widget` 21/21, `/neo-consultation/` 8/13, `/palm-reading/` 1/10. 개편 뒤에도 같다 — `apps/toss/service/vite-service.mjs` 가 용량을 아끼려고 일부러 `https://code-destiny.com` 원격 주소로 바꾼 그림이라 실기기에서는 열리고, 원격 요청을 막는 오프라인 미리보기에서만 깨진다.
- `/records/`: 웹 어두운 토큰이 남아 글자색 rgb(244,238,255)·바탕 투명 → 흰 화면에 흰 글씨(단계 7).
- 장식 서체 CodeDestinyHan 원격 주소가 CSP 로 막힘(단계 7).
- 가격: 항목 80개 중 무료 48(그중 24개는 2027-01-01 00:00 KST 프로모 종료 뒤 막히고 대신 살 수단이 없음) · 일부 무료 7 · 유료 24 · 불명 1. 토스에서 지금 살 수 있는 것은 연이 편지(chat_saju 4,950원)와 마의 관상 심화(9,999원)뿐이다.

## 화면

| 주소 | 종류 | 들어가는 길 | 그림 수 | 가격 | 상태 화면 | 담당 단계 | 전 확인 | 후 확인 |
|---|---|---|---|---|---|---|---|---|
| `/` | 웹 | 첫 화면 | 3 | — | 비로그인 | 4 | 전 캡처 `home-{360,390,430}.png` (높이 1000) | 전·후 확인 완료 · 후 캡처 `home-{360,390,430}.png` (그림 9) |
| `/mini-games` | 앱 | 홈 목록 › 미니 운세 선반 | 0 | — | 기본 화면만 | 5 | 전 캡처 `mini_games-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `mini_games-{360,390,430}.png` (그림 0) |
| `/recipes` | 앱 | 홈 목록 연이의 서재 › 사주 요리 웹툰 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `recipes-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `recipes-{360,390,430}.png` (그림 0) |
| `/free` | 앱 | 홈 꿀꿀 세계 › 무료 운세 전체 | 23 | — | 기본 화면만 | 5 | 전 캡처 `free-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `free-{360,390,430}.png` (그림 23) |
| `/yeongnyangi/room` | 앱 | 영냥이 세계 › room | 4 | — | 비로그인 | 6 | 전 캡처 `yeongnyangi_room-{360,390,430}.png` (높이 3321) | 전·후 확인 완료 · 후 캡처 `yeongnyangi_room-{360,390,430}.png` (그림 4) |
| `/yeongnyangi/faq` | 앱 | 영냥이 세계 › faq | 4 | — | 기본 화면만 | 6 | 전 캡처 `yeongnyangi_faq-{360,390,430}.png` (높이 3037) | 전·후 확인 완료 · 후 캡처 `yeongnyangi_faq-{360,390,430}.png` (그림 4) |
| `/diary` | 앱 | 홈 목록 나를 알아가는 운세 › 운기 다이어리 | 2 | 무료 | 빈 상태 | 7 | 전 캡처 `diary-{360,390,430}.png` (높이 1820) | 전·후 확인 완료 · 후 캡처 `diary-{360,390,430}.png` (그림 2) |
| `/diary/calendar` | 앱 | 운기 다이어리 안 탭 | 0 | — | 기본 화면만 | 7 | 전 캡처 `diary_calendar-{360,390,430}.png` (높이 1912) | 전·후 확인 완료 · 후 캡처 `diary_calendar-{360,390,430}.png` (그림 0) |
| `/diary/records` | 앱 | 운기 다이어리 안 탭 | 0 | — | 빈 상태 | 7 | 전 캡처 `diary_records-{360,390,430}.png` (높이 1011) | 전·후 확인 완료 · 후 캡처 `diary_records-{360,390,430}.png` (그림 0) |
| `/diary/stats` | 앱 | 운기 다이어리 안 탭 | 0 | — | 빈 상태 | 7 | 전 캡처 `diary_stats-{360,390,430}.png` (높이 1011) | 전·후 확인 완료 · 후 캡처 `diary_stats-{360,390,430}.png` (그림 0) |
| `/app/home-widget` | 앱 | 홈 목록 연이의 서재 › 연이의 달빛 홈 화면 | 21 (깨짐 21) | 무료 | 기본 화면만 | 7 | 전 캡처 `app_home_widget-{360,390,430}.png` (높이 1292) | 전·후 확인 완료 · 후 캡처 `app_home_widget-{360,390,430}.png` (그림 21, 원격 그림 21장은 오프라인 미리보기에서만 막힘) |
| `/consultations/stories` | 앱 | 홈 목록 연이의 서재 › 달빛 상담 웹툰 서가 | 25 | 무료 | 기본 화면만 | 7 | 전 캡처 `consultations_stories-{360,390,430}.png` (높이 1849) | 전·후 확인 완료 · 후 캡처 `consultations_stories-{360,390,430}.png` (그림 25) |
| `/olympus` | 앱 | 홈 목록 나를 알아가는 운세 › 올림푸스 오늘의 신탁 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `olympus-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `olympus-{360,390,430}.png` (그림 0) |
| `/olympus/profile` | 앱 | 올림푸스 › 내 프로필 | 0 | — | 비로그인 | 7 | 전 캡처 `olympus_profile-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `olympus_profile-{360,390,430}.png` (그림 0) |
| `/meditation/cosmic` | 앱 | 홈 목록 나를 알아가는 운세 › 코스믹 소울 명상 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `meditation_cosmic-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `meditation_cosmic-{360,390,430}.png` (그림 0) |
| `/meditation/neville` | 앱 | 홈 목록 나를 알아가는 운세 › 네빌 명상 실습 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `meditation_neville-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `meditation_neville-{360,390,430}.png` (그림 0) |
| `/saju/sections` | 앱 | 홈 목록 나를 알아가는 운세 › 사주 리포트 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `saju_sections-{360,390,430}.png` (높이 1520) | 전·후 확인 완료 · 후 캡처 `saju_sections-{360,390,430}.png` (그림 0) |
| `/ziwei/sections` | 앱 | 홈 목록 나를 알아가는 운세 › 자미두수 상세 풀이 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `ziwei_sections-{360,390,430}.png` (높이 1369) | 전·후 확인 완료 · 후 캡처 `ziwei_sections-{360,390,430}.png` (그림 0) |
| `/moonlight/season-1` | 앱 | 영냥이 세계 › 시즌 이야기 | 0 | — | 기본 화면만 | 7 | 전 캡처 `moonlight_season_1-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `moonlight_season_1-{360,390,430}.png` (그림 0) |
| `/oracle/turtle` | 앱 | 홈 목록 나를 알아가는 운세 › 주역 거북점 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `oracle_turtle-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `oracle_turtle-{360,390,430}.png` (그림 0) |
| `/oracle/royal-tea` | 앱 | 홈 목록 나를 알아가는 운세 › 영국 홍차점 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `oracle_royal_tea-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `oracle_royal_tea-{360,390,430}.png` (그림 0) |
| `/oracle/kemet` | 앱 | 홈 목록 나를 알아가는 운세 › 이집트 신탁 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `oracle_kemet-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `oracle_kemet-{360,390,430}.png` (그림 0) |
| `/nakshatra/muhurta` | 앱 | 홈 목록 나를 알아가는 운세 › 나크샤트라 택일 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `nakshatra_muhurta-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `nakshatra_muhurta-{360,390,430}.png` (그림 0) |
| `/nakshatra/vvip-codex` | 앱 | 홈 목록 나를 알아가는 운세 › 나크샤트라 VVIP 코덱스 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `nakshatra_vvip_codex-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `nakshatra_vvip_codex-{360,390,430}.png` (그림 0) |
| `/nakshatra/resolve` | 앱 | 홈 목록 나를 알아가는 운세 › 나의 나크샤트라 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `nakshatra_resolve-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `nakshatra_resolve-{360,390,430}.png` (그림 0) |
| `/nakshatra/compat` | 앱 | 홈 목록 나를 알아가는 운세 › 나크샤트라 동서 궁합 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `nakshatra_compat-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `nakshatra_compat-{360,390,430}.png` (그림 0) |
| `/nakshatra/lord-report` | 앱 | 홈 목록 나를 알아가는 운세 › 나크샤트라 지배성 리포트 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `nakshatra_lord_report-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `nakshatra_lord_report-{360,390,430}.png` (그림 0) |
| `/nakshatra/dasha-map` | 앱 | 홈 목록 나를 알아가는 운세 › 나크샤트라 다샤 인생지도 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `nakshatra_dasha_map-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `nakshatra_dasha_map-{360,390,430}.png` (그림 0) |
| `/nakshatra/ai` | 앱 | 홈 목록 나를 알아가는 운세 › 나크샤트라 개인 심화 상담 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `nakshatra_ai-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `nakshatra_ai-{360,390,430}.png` (그림 0) |
| `/yoga-guru` | 앱 | 홈 목록 나를 알아가는 운세 › 디비야 요가 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `yoga_guru-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `yoga_guru-{360,390,430}.png` (그림 0) |
| `/destiny-compass` | 앱 | 홈 목록 나를 알아가는 운세 › 운명의 나침반 | 0 | 무료로 시작 | 기본 화면만 | 7 | 전 캡처 `destiny_compass-{360,390,430}.png` (높이 1538) | 전·후 확인 완료 · 후 캡처 `destiny_compass-{360,390,430}.png` (그림 0) |
| `/dream/tarot` | 앱 | 홈 목록 나를 알아가는 운세 › 드림 타로 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `dream_tarot-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `dream_tarot-{360,390,430}.png` (그림 0) |
| `/oracle/sikojen-povailu` | 앱 | 홈 목록 나를 알아가는 운세 › 연이의 핀란드 주석점 | 1 | 무료 | 기본 화면만 | 7 | 전 캡처 `oracle_sikojen_povailu-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `oracle_sikojen_povailu-{360,390,430}.png` (그림 1) |
| `/oracle/ifa` | 앱 | 홈 목록 나를 알아가는 운세 › 이파 오라클 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `oracle_ifa-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `oracle_ifa-{360,390,430}.png` (그림 0) |
| `/mbti/animals` | 앱 | 홈 목록 나를 알아가는 운세 › MBTI 동물 궁합 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `mbti_animals-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `mbti_animals-{360,390,430}.png` (그림 0) |
| `/today` | 앱 | 홈 목록 나를 알아가는 운세 › 오늘의 운세 | 0 | 무료 | 비로그인 | 7 | 전 캡처 `today-{360,390,430}.png` (높이 1330) | 전·후 확인 완료 · 후 캡처 `today-{360,390,430}.png` (그림 0) |
| `/oracle/rune` | 앱 | 홈 목록 나를 알아가는 운세 › 스톤헨지 룬 | 1 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `oracle_rune-{360,390,430}.png` (높이 1905) | 전·후 확인 완료 · 후 캡처 `oracle_rune-{360,390,430}.png` (그림 1) |
| `/saju/career-style` | 앱 | 홈 목록 나를 알아가는 운세 › 나의 일 스타일 | 3 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `saju_career_style-{360,390,430}.png` (높이 905) | 전·후 확인 완료 · 후 캡처 `saju_career_style-{360,390,430}.png` (그림 3) |
| `/saju/animal-destiny` | 앱 | 홈 목록 나를 알아가는 운세 › 십이운성 동물점 | 1 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `saju_animal_destiny-{360,390,430}.png` (높이 1329) | 전·후 확인 완료 · 후 캡처 `saju_animal_destiny-{360,390,430}.png` (그림 1) |
| `/music` | 앱 | 홈 목록 연이의 서재 › 꿀꿀운세 음악실 | 0 | 대부분 무료 | 기본 화면만 | 7 | 전 캡처 `music-{360,390,430}.png` (높이 14912) | 전·후 확인 완료 · 후 캡처 `music-{360,390,430}.png` (그림 0) |
| `/astrology` | 앱 | 홈 목록 나를 알아가는 운세 › 서양 점성술 출생차트 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `astrology-{360,390,430}.png` (높이 1388) | 전·후 확인 완료 · 후 캡처 `astrology-{360,390,430}.png` (그림 0) |
| `/vedic` | 앱 | 홈 목록 나를 알아가는 운세 › 베다점 출생차트 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `vedic-{360,390,430}.png` (높이 1473) | 전·후 확인 완료 · 후 캡처 `vedic-{360,390,430}.png` (그림 0) |
| `/nakshatra/codex` | 앱 | 홈 목록 나를 알아가는 운세 › 27수 별자리 도감 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `nakshatra_codex-{360,390,430}.png` (높이 3530) | 전·후 확인 완료 · 후 캡처 `nakshatra_codex-{360,390,430}.png` (그림 0) |
| `/novel` | 앱 | 홈 목록 연이의 서재 › 연이의 운명 노벨 | 0 | 무료 | 오류 문구 | 7 | 전 캡처 `novel-{360,390,430}.png` (높이 6521) | 전·후 확인 완료 · 후 캡처 `novel-{360,390,430}.png` (그림 0) |
| `/insights/famous-saju` | 앱 | 홈 목록 나를 알아가는 운세 › 유명인 사주 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `insights_famous_saju-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `insights_famous_saju-{360,390,430}.png` (그림 0) |
| `/saju/basic/play` | 앱 | 홈 목록 나를 알아가는 운세 › 기본 사주 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `saju_basic_play-{360,390,430}.png` (높이 1023) | 전·후 확인 완료 · 후 캡처 `saju_basic_play-{360,390,430}.png` (그림 0) |
| `/ziwei/chart` | 앱 | 홈 목록 나를 알아가는 운세 › 자미두수 명반 | 0 | 무료로 시작 | 기본 화면만 | 7 | 전 캡처 `ziwei_chart-{360,390,430}.png` (높이 1217) | 전·후 확인 완료 · 후 캡처 `ziwei_chart-{360,390,430}.png` (그림 0) |
| `/manse` | 앱 | 홈 목록 나를 알아가는 운세 › 만세력 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `manse-{360,390,430}.png` (높이 1222) | 전·후 확인 완료 · 후 캡처 `manse-{360,390,430}.png` (그림 0) |
| `/sukuyo` | 앱 | 홈 목록 나를 알아가는 운세 › 기본 숙요점 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `sukuyo-{360,390,430}.png` (높이 1444) | 전·후 확인 완료 · 후 캡처 `sukuyo-{360,390,430}.png` (그림 0) |
| `/human-design` | 앱 | 홈 목록 나를 알아가는 운세 › 휴먼 디자인 차트 | 0 | 무료로 시작 | 비로그인 | 7 | 전 캡처 `human_design-{360,390,430}.png` (높이 1011) | 전·후 확인 완료 · 후 캡처 `human_design-{360,390,430}.png` (그림 0) |
| `/daily` | 앱 | 오늘의 운세 › 다음 화면 | 0 | — | 비로그인 | 7 | 전 캡처 `daily-{360,390,430}.png` (높이 1082) | 전·후 확인 완료 · 후 캡처 `daily-{360,390,430}.png` (그림 0) |
| `/draw` | 앱 | 상담 시작 → 정보 입력 | 0 | — | 기본 화면만 | 7 | 전 캡처 `draw-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `draw-{360,390,430}.png` (그림 0) |
| `/flower` | 앱 | 홈 목록 나를 알아가는 운세 › 운명의 꽃 | 0 | 무료 | 비로그인 | 7 | 전 캡처 `flower-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `flower-{360,390,430}.png` (그림 0) |
| `/bias` | 앱 | 홈 목록 나를 알아가는 운세 › 최애운명 | 1 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 기본 화면만 | 7 | 전 캡처 `bias-{360,390,430}.png` (높이 1341) | 전·후 확인 완료 · 후 캡처 `bias-{360,390,430}.png` (그림 1) |
| `/tarot-library` | 앱 | 홈 목록 나를 알아가는 운세 › 타로 리딩 | 14 | 무료로 시작 | 기본 화면만 | 7 | 전 캡처 `tarot_library-{360,390,430}.png` (높이 2088) | 전·후 확인 완료 · 후 캡처 `tarot_library-{360,390,430}.png` (그림 14) |
| `/catalog` | 앱 | 상품 안내 › 어디까지 살펴볼까 | 3 | — | 기본 화면만 | 5 | 전 캡처 `catalog-{360,390,430}.png` (높이 1276) | 전·후 확인 완료 · 후 캡처 `catalog-{360,390,430}.png` (그림 3) |
| `/product` | 앱 | 상품 고르기 → 결제 전 안내 | 1 | — | 기본 화면만 | 7 | 전 캡처 `product-{360,390,430}.png` (높이 1733) | 전·후 확인 완료 · 후 캡처 `product-{360,390,430}.png` (그림 1) |
| `/birth` | 앱 | 상담 시작 → 정보 입력 | 1 | — | 비로그인 | 7 | 전 캡처 `birth-{360,390,430}.png` (높이 2188) | 전·후 확인 완료 · 후 캡처 `birth-{360,390,430}.png` (그림 1) |
| `/login` | 앱 | 로그인이 필요한 행동 | 1 | — | 비로그인 | 7 | 전 캡처 `login-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `login-{360,390,430}.png` (그림 1) |
| `/purchase` | 앱 | 상품 고르기 → 결제 전 안내 | 0 | — | 기본 화면만 | 7 | 전 캡처 `purchase-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `purchase-{360,390,430}.png` (그림 0) |
| `/result` | 앱 | 홈 보관함 · 결제 뒤 결과 | 0 | — | 비로그인 | 7 | 전 캡처 `result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `result-{360,390,430}.png` (그림 0) |
| `/library` | 앱 | 홈 보관함 · 결제 뒤 결과 | 0 | — | 비로그인 | 7 | 전 캡처 `library-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `library-{360,390,430}.png` (그림 0) |
| `/recovery` | 앱 | 홈 보관함 · 결제 뒤 결과 | 1 | — | 비로그인 | 7 | 전 캡처 `recovery-{360,390,430}.png` (높이 946) | 전·후 확인 완료 · 후 캡처 `recovery-{360,390,430}.png` (그림 1) |
| `/settings` | 앱 | 홈 하단 설정 | 1 | — | 비로그인 | 7 | 전 캡처 `settings-{360,390,430}.png` (높이 1003) | 전·후 확인 완료 · 후 캡처 `settings-{360,390,430}.png` (그림 1) |
| `/terms` | 앱 | 홈 하단 설정 | 0 | — | 비로그인 | 7 | 전 캡처 `terms-{360,390,430}.png` (높이 898) | 전·후 확인 완료 · 후 캡처 `terms-{360,390,430}.png` (그림 0) |
| `/support` | 앱 | 홈 하단 설정 | 1 | — | 오류 문구 | 7 | 전 캡처 `support-{360,390,430}.png` (높이 959) | 전·후 확인 완료 · 후 캡처 `support-{360,390,430}.png` (그림 1) |
| `/withdraw` | 앱 | 홈 하단 설정 | 0 | — | 기본 화면만 | 7 | 전 캡처 `withdraw-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `withdraw-{360,390,430}.png` (그림 0) |
| `/example` | 앱 | 상담 시작 → 정보 입력 | 0 | — | 기본 화면만 | 7 | 전 캡처 `example-{360,390,430}.png` (높이 1121) | 전·후 확인 완료 · 후 캡처 `example-{360,390,430}.png` (그림 0) |
| `/nakshatra/codex/0` | 앱 | 27수 도감 › 별자리 하나 | 0 | — | 기본 화면만 | 7 | 전 캡처 `nakshatra_codex_0-{360,390,430}.png` (높이 1464) | 전·후 확인 완료 · 후 캡처 `nakshatra_codex_0-{360,390,430}.png` (그림 0) |
| `/heukwol/?consult=1` | 웹 | 홈 목록 깊이 읽는 리포트 › 흑월의 주의 시기 상담 | 0 | 유료(토스 49,995원, 2026-12-31 등록) | 비로그인 | 7 | 전 캡처 `heukwol_consult_1-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `heukwol_consult_1-{360,390,430}.png` (그림 0) |
| `/yeon-star-hug/` | 웹 | 홈 목록 마음을 나누는 상담실 › 연이의 마음 별자리 | 0 | 무료 | 비로그인 | 7 | 전 캡처 `yeon_star_hug-{360,390,430}.png` (높이 1781) | 전·후 확인 완료 · 후 캡처 `yeon_star_hug-{360,390,430}.png` (그림 0) |
| `/moonlit-lotus/` | 웹 | 홈 목록 마음을 나누는 상담실 › 달빛 연화당 | 1 | 무료 | 기본 화면만 | 7 | 전 캡처 `moonlit_lotus-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `moonlit_lotus-{360,390,430}.png` (그림 1) |
| `/moonlit-lotus/story` | 웹 | 해당 서비스 안 다음 화면 | 15 | — | 기본 화면만 | 7 | 전 캡처 `moonlit_lotus_story-{360,390,430}.png` (높이 6786) | 전·후 확인 완료 · 후 캡처 `moonlit_lotus_story-{360,390,430}.png` (그림 15) |
| `/fortune/prompt-hub` | 웹 | 웹 공유(질문 도우미 링크) | 1 | — | 빈 상태·비로그인 | 7 | 전 캡처 `fortune_prompt_hub-{360,390,430}.png` (높이 3845) | 전·후 확인 완료 · 후 캡처 `fortune_prompt_hub-{360,390,430}.png` (그림 1) |
| `/human-design/report` | 웹 | 휴먼 디자인 › 리포트 | 0 | — | 비로그인 | 7 | 전 캡처 `human_design_report-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `human_design_report-{360,390,430}.png` (그림 0) |
| `/neo-consultation/` | 웹 | 홈 목록 마음을 나누는 상담실 › 네오 작전 결정서 · 이메일 상담 | 13 (깨짐 8) | 유료(토스 판매 없음 → 가격 확인하기) | 빈 상태·비로그인 | 7 | 전 캡처 `neo_consultation-{360,390,430}.png` (높이 6548) | 전·후 확인 완료 · 후 캡처 `neo_consultation-{360,390,430}.png` (그림 13, 원격 그림 8장은 오프라인 미리보기에서만 막힘) |
| `/saju-guardian/` | 웹 | 웹 공유(사주 화면 안 링크) | 1 | — | 비로그인 | 7 | 전 캡처 `saju_guardian-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `saju_guardian-{360,390,430}.png` (그림 1) |
| `/palm-reading/` | 웹 | 홈 목록 깊이 읽는 리포트 › 내 손금 리포트 | 10 (깨짐 1) | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `palm_reading-{360,390,430}.png` (높이 5582) | 전·후 확인 완료 · 후 캡처 `palm_reading-{360,390,430}.png` (그림 10, 원격 그림 1장은 오프라인 미리보기에서만 막힘) |
| `/animal/physio/` | 웹 | 홈 목록 깊이 읽는 리포트 › 전문가 동물 관상 | 0 | 무료로 시작 | 비로그인 · 콘솔 serviceWorker(미리보기 환경) | 7 | 전 캡처 `animal_physio-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `animal_physio-{360,390,430}.png` (그림 0) |
| `/past-life-face/` | 웹 | 홈 목록 깊이 읽는 리포트 › 전생 관상 | 0 | 무료 | 기본 화면만 · 콘솔 serviceWorker(미리보기 환경) | 7 | 전 캡처 `past_life_face-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `past_life_face-{360,390,430}.png` (그림 0) |
| `/master-love-codex/` | 웹 | 홈 목록 깊이 읽는 리포트 › 마스터 인연의 서 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `master_love_codex-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `master_love_codex-{360,390,430}.png` (그림 0) |
| `/master-love-codex/result` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 비로그인 | 7 | 전 캡처 `master_love_codex_result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `master_love_codex_result-{360,390,430}.png` (그림 0) |
| `/naming-ai/` | 웹 | 홈 목록 깊이 읽는 리포트 › 사주 작명첩 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `naming_ai-{360,390,430}.png` (높이 1890) | 전·후 확인 완료 · 후 캡처 `naming_ai-{360,390,430}.png` (그림 0) |
| `/naming-ai/result` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 기본 화면만 | 7 | 전 캡처 `naming_ai_result-{360,390,430}.png` (높이 1030) | 전·후 확인 완료 · 후 캡처 `naming_ai_result-{360,390,430}.png` (그림 0) |
| `/animal-totem/` | 웹 | 홈 목록 깊이 읽는 리포트 › 애니멀 토템 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `animal_totem-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `animal_totem-{360,390,430}.png` (그림 0) |
| `/animal-totem/totem-basic` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 비로그인 | 7 | 전 캡처 `animal_totem_totem_basic-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `animal_totem_totem_basic-{360,390,430}.png` (그림 0) |
| `/animal-totem/totem-deep` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 비로그인 | 7 | 전 캡처 `animal_totem_totem_deep-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `animal_totem_totem_deep-{360,390,430}.png` (그림 0) |
| `/geomancy/` | 웹 | 홈 목록 깊이 읽는 리포트 › 지오맨시 흙점 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `geomancy-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `geomancy-{360,390,430}.png` (그림 0) |
| `/dream/psycho/` | 웹 | 홈 목록 깊이 읽는 리포트 › 정신분석 해몽 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `dream_psycho-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `dream_psycho-{360,390,430}.png` (그림 0) |
| `/saju/career-style/` | 웹 | 홈 목록 나를 알아가는 운세 › 나의 일 스타일 | 3 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `saju_career_style-{360,390,430}.png` (높이 905) | 전·후 확인 완료 · 후 캡처 `saju_career_style-{360,390,430}.png` (그림 3) |
| `/saju/destiny-meeting-place/` | 웹 | 홈 목록 나를 알아가는 운세 › 운명의 인연 장소 | 0 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) | 비로그인 | 7 | 전 캡처 `saju_destiny_meeting_place-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `saju_destiny_meeting_place-{360,390,430}.png` (그림 0) |
| `/saju/sibyl/` | 웹 | 웹 공유(사주 화면 안 링크) | 1 | — | 기본 화면만 | 7 | 전 캡처 `saju_sibyl-{360,390,430}.png` (높이 1181) | 전·후 확인 완료 · 후 캡처 `saju_sibyl-{360,390,430}.png` (그림 1) |
| `/saju/compatibility/` | 웹 | 고급 궁합 › 기본 궁합 | 1 | — | 기본 화면만 | 7 | 전 캡처 `saju_compatibility-{360,390,430}.png` (높이 1883) | 전·후 확인 완료 · 후 캡처 `saju_compatibility-{360,390,430}.png` (그림 1) |
| `/saju/compatibility/premium/` | 웹 | 홈 목록 깊이 읽는 리포트 › 사주 고급 궁합 | 1 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `saju_compatibility_premium-{360,390,430}.png` (높이 1127) | 전·후 확인 완료 · 후 캡처 `saju_compatibility_premium-{360,390,430}.png` (그림 1) |
| `/saju/compatibility/premium/result` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 기본 화면만 | 7 | 전 캡처 `saju_compatibility_premium_result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `saju_compatibility_premium_result-{360,390,430}.png` (그림 0) |
| `/saju/love-simulation/` | 웹 | 웹 공유(궁합 화면 안 링크) | 1 | — | 비로그인 | 7 | 전 캡처 `saju_love_simulation-{360,390,430}.png` (높이 2266) | 전·후 확인 완료 · 후 캡처 `saju_love_simulation-{360,390,430}.png` (그림 1) |
| `/yeongnyangi/fortune` | 웹 | 영냥이 세계 › fortune | 11 | — | 기본 화면만 | 7 | 전 캡처 `yeongnyangi_fortune-{360,390,430}.png` (높이 1099) | 전·후 확인 완료 · 후 캡처 `yeongnyangi_fortune-{360,390,430}.png` (그림 11) |
| `/yeongnyangi/result` | 웹 | 해당 서비스 안 다음 화면 | 5 | — | 기본 화면만 | 7 | 전 캡처 `yeongnyangi_result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `yeongnyangi_result-{360,390,430}.png` (그림 5) |
| `/yeongnyangi/library` | 웹 | 영냥이 세계 › library | 6 | — | 비로그인 | 7 | 전 캡처 `yeongnyangi_library-{360,390,430}.png` (높이 1171) | 전·후 확인 완료 · 후 캡처 `yeongnyangi_library-{360,390,430}.png` (그림 6) |
| `/yeongnyangi/hat` | 웹 | 영냥이 세계 › hat | 13 | — | 비로그인 | 7 | 전 캡처 `yeongnyangi_hat-{360,390,430}.png` (높이 1455) | 전·후 확인 완료 · 후 캡처 `yeongnyangi_hat-{360,390,430}.png` (그림 13) |
| `/love-secret-ai/` | 웹 | 홈 목록 깊이 읽는 리포트 › 연애 비책 둘러보기 | 17 | 유료(토스 판매 없음 → 가격 확인하기) | 기본 화면만 | 7 | 전 캡처 `love_secret_ai-{360,390,430}.png` (높이 11941) | 전·후 확인 완료 · 후 캡처 `love_secret_ai-{360,390,430}.png` (그림 17) |
| `/love-secret-ai/result` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 빈 상태·비로그인 | 7 | 전 캡처 `love_secret_ai_result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `love_secret_ai_result-{360,390,430}.png` (그림 0) |
| `/relationship-boundary-test/` | 웹 | 홈 목록 깊이 읽는 리포트 › 관계 경계 리포트 둘러보기 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `relationship_boundary_test-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `relationship_boundary_test-{360,390,430}.png` (그림 0) |
| `/pet-saju/` | 웹 | 홈 목록 나를 알아가는 운세 › 반려동물 사주 | 10 | 무료로 시작 | 기본 화면만 | 7 | 전 캡처 `pet_saju-{360,390,430}.png` (높이 1250) | 전·후 확인 완료 · 후 캡처 `pet_saju-{360,390,430}.png` (그림 10) |
| `/life-book-ai/` | 웹 | 홈 목록 깊이 읽는 리포트 › 인생의 책 둘러보기 | 13 | 유료(토스 판매 없음 → 가격 확인하기) | 빈 상태·비로그인 | 7 | 전 캡처 `life_book_ai-{360,390,430}.png` (높이 7772) | 전·후 확인 완료 · 후 캡처 `life_book_ai-{360,390,430}.png` (그림 13) |
| `/life-book-ai/result` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 빈 상태·비로그인 | 7 | 전 캡처 `life_book_ai_result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `life_book_ai_result-{360,390,430}.png` (그림 0) |
| `/astrology-ai/` | 웹 | 홈 목록 깊이 읽는 리포트 › 점성술 전문가 상담 둘러보기 | 9 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `astrology_ai-{360,390,430}.png` (높이 6197) | 전·후 확인 완료 · 후 캡처 `astrology_ai-{360,390,430}.png` (그림 9) |
| `/astrology-ai/result` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 기본 화면만 | 7 | 전 캡처 `astrology_ai_result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `astrology_ai_result-{360,390,430}.png` (그림 0) |
| `/vedic-ai/` | 웹 | 홈 목록 깊이 읽는 리포트 › 베다 전문가 상담 둘러보기 | 7 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `vedic_ai-{360,390,430}.png` (높이 3619) | 전·후 확인 완료 · 후 캡처 `vedic_ai-{360,390,430}.png` (그림 7) |
| `/ziwei-ai/` | 웹 | 홈 목록 깊이 읽는 리포트 › 자미두수 전문가 상담 둘러보기 | 8 | 유료(토스 판매 없음 → 가격 확인하기) | 빈 상태·비로그인 | 7 | 전 캡처 `ziwei_ai-{360,390,430}.png` (높이 2742) | 전·후 확인 완료 · 후 캡처 `ziwei_ai-{360,390,430}.png` (그림 8) |
| `/new-year-ai-consultation/` | 웹 | 홈 목록 깊이 읽는 리포트 › 신년운세 전문가 상담 둘러보기 | 6 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `new_year_ai_consultation-{360,390,430}.png` (높이 2750) | 전·후 확인 완료 · 후 캡처 `new_year_ai_consultation-{360,390,430}.png` (그림 6) |
| `/karma-destiny-ai/` | 웹 | 홈 목록 깊이 읽는 리포트 › 운명의 업 전문가 상담 둘러보기 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `karma_destiny_ai-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `karma_destiny_ai-{360,390,430}.png` (그림 0) |
| `/karma-destiny-ai/result` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 비로그인 | 7 | 전 캡처 `karma_destiny_ai_result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `karma_destiny_ai_result-{360,390,430}.png` (그림 0) |
| `/sukuyo-compatibility-ai/` | 웹 | 홈 목록 깊이 읽는 리포트 › 숙요점 궁합 전문가 상담 둘러보기 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `sukuyo_compatibility_ai-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `sukuyo_compatibility_ai-{360,390,430}.png` (그림 0) |
| `/fusion-fortune/` | 웹 | 홈 목록 깊이 읽는 리포트 › 초융합 운세 둘러보기 | 16 | 유료(토스 판매 없음 → 가격 확인하기) | 오류 문구·비로그인 | 7 | 전 캡처 `fusion_fortune-{360,390,430}.png` (높이 8397) | 전·후 확인 완료 · 후 캡처 `fusion_fortune-{360,390,430}.png` (그림 16) |
| `/fortune-tea-house/` | 웹 | 홈 목록 마음을 나누는 상담실 › 연이 · 운명의 찻집 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 기본 화면만 | 7 | 전 캡처 `fortune_tea_house-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `fortune_tea_house-{360,390,430}.png` (그림 0) |
| `/fortune-tea-house/?counsel=letter` | 웹 | 홈 목록 마음을 나누는 상담실 › 연이의 상담 편지 | 3 | 토스 상품 yeoni:chat_saju | 기본 화면만 | 7 | 전 캡처 `fortune_tea_house_counsel_letter-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `fortune_tea_house_counsel_letter-{360,390,430}.png` (그림 3) |
| `/fortune-tea-house/?counsel=letter&persona=neo` | 웹 | 홈 목록 마음을 나누는 상담실 › 네오의 상담 편지 | 1 | 유료(토스 판매 없음 → 가격 확인하기) | 기본 화면만 | 7 | 전 캡처 `fortune_tea_house_counsel_letter_persona_neo-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `fortune_tea_house_counsel_letter_persona_neo-{360,390,430}.png` (그림 1) |
| `/omikuji/` | 웹 | 홈 목록 나를 알아가는 운세 › 이모이 오미쿠지 | 0 | 무료 | 기본 화면만 | 7 | 전 캡처 `omikuji-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `omikuji-{360,390,430}.png` (그림 0) |
| `/saju-fpti/` | 웹 | 홈 목록 나를 알아가는 운세 › 사주 FPTI | 0 | 무료 | 비로그인 | 7 | 전 캡처 `saju_fpti-{360,390,430}.png` (높이 1310) | 전·후 확인 완료 · 후 캡처 `saju_fpti-{360,390,430}.png` (그림 0) |
| `/saju-fpti/result` | 웹 | 해당 서비스 안 다음 화면 | 0 | — | 비로그인 | 7 | 전 캡처 `saju_fpti_result-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `saju_fpti_result-{360,390,430}.png` (그림 0) |
| `/fpti/` | 웹 | 사주 FPTI 옛 주소 | 0 | — | 비로그인 | 7 | 전 캡처 `fpti-{360,390,430}.png` (높이 1310) | 전·후 확인 완료 · 후 캡처 `fpti-{360,390,430}.png` (그림 0) |
| `/psychotest/` | 웹 | 홈 목록 나를 알아가는 운세 › 심리테스트 | 22 | 무료 | 기본 화면만 | 7 | 전 캡처 `psychotest-{360,390,430}.png` (높이 5350) | 전·후 확인 완료 · 후 캡처 `psychotest-{360,390,430}.png` (그림 22) |
| `/maya/` | 웹 | 홈 목록 나를 알아가는 운세 › 마야 달력 | 0 | 무료 | 비로그인 | 7 | 전 캡처 `maya-{360,390,430}.png` (높이 4482) | 전·후 확인 완료 · 후 캡처 `maya-{360,390,430}.png` (그림 0) |
| `/neo-operation-room/` | 웹 | 홈 목록 마음을 나누는 상담실 › 네오 · 팩폭 전략실 | 0 | 유료(토스 판매 없음 → 가격 확인하기) | 비로그인 | 7 | 전 캡처 `neo_operation_room-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `neo_operation_room-{360,390,430}.png` (그림 0) |
| `/neo-operation-room/strategy-books` | 웹 | 해당 서비스 안 다음 화면 | 1 | — | 비로그인 | 7 | 전 캡처 `neo_operation_room_strategy_books-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `neo_operation_room_strategy_books-{360,390,430}.png` (그림 1) |
| `/records/` | 웹 | 홈 보관함 · 결제 뒤 결과 | 1 | — | 기본 화면만 | 7 | 전 캡처 `records-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `records-{360,390,430}.png` (그림 2) |
| `/login/` | 웹 | 로그인이 필요한 행동 | 1 | — | 비로그인 | 7 | 전 캡처 `login-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `login-{360,390,430}.png` (그림 1) |
| `/checkout/` | 웹 | 상품 고르기 → 결제 전 안내 | 5 | — | 비로그인 | 7 | 전 캡처 `checkout-{360,390,430}.png` (높이 800) | 전·후 확인 완료 · 후 캡처 `checkout-{360,390,430}.png` (그림 5) |
| `/mini-games/?play=fortune-fish` | 웹 | 홈 목록 연이의 서재 › 포춘 피쉬 | 0 | 무료 | 기본 화면만 · 콘솔 serviceWorker(미리보기 환경) | 5 | 전 캡처 `mini_games_play_fortune_fish-{360,390,430}.png` (높이 1063) | 전·후 확인 완료 · 후 캡처 `mini_games_play_fortune_fish-{360,390,430}.png` (그림 0) |
| `/mini-games/?play=blood-type` | 웹 | 홈 목록 연이의 서재 › 혈액형 테스트 | 0 | 무료 | 기본 화면만 · 콘솔 serviceWorker(미리보기 환경) | 5 | 전 캡처 `mini_games_play_blood_type-{360,390,430}.png` (높이 1063) | 전·후 확인 완료 · 후 캡처 `mini_games_play_blood_type-{360,390,430}.png` (그림 0) |
| `/mini-games/?play=hwatu-life` | 웹 | 홈 목록 연이의 서재 › 화투 인생 패 | 0 | 무료 | 기본 화면만 · 콘솔 serviceWorker(미리보기 환경) | 5 | 전 캡처 `mini_games_play_hwatu_life-{360,390,430}.png` (높이 1063) | 전·후 확인 완료 · 후 캡처 `mini_games_play_hwatu_life-{360,390,430}.png` (그림 0) |

## 목록 항목 (81개)

웹 카드가 있는 항목은 웹 둘러보기와 같은 질문·이름·그림을 쓴다(`apps/toss/scripts/build-explore-cards.mjs` → `explore-cards.generated.mjs`). 웹 카드가 없는 토스 전용 항목은 토스 그림을 쓴다.

| 키 | 묶음 | 이름 | 웹 카드 | 그림 | 가격 |
|---|---|---|---|---|---|
| `room:yeoni` | 마음을 나누는 상담실 | 연이 · 운명의 찻집 | `tarot-three` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:neo` | 마음을 나누는 상담실 | 네오 · 팩폭 전략실 | `neo-direct-strategy` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/fortune-tea-house/?counsel=letter` | 마음을 나누는 상담실 | 연이의 상담 편지 | 없음(토스 전용) | 토스 그림 `offer-pig-720.webp` | 토스 상품 yeoni:chat_saju |
| `/moonlit-lotus/` | 마음을 나누는 상담실 | 달빛 연화당 | `moonlit-lotus` | 웹 카드 그림 | 무료 |
| `/yeon-star-hug/` | 마음을 나누는 상담실 | 연이의 마음 별자리 | `yeon-star-hug` | 웹 카드 그림 | 무료 |
| `/fortune-tea-house/?counsel=letter&persona=neo` | 마음을 나누는 상담실 | 네오의 상담 편지 | 없음(토스 전용) | 토스 그림 `neo-reading-720.webp` | 유료(토스 판매 없음 → 가격 확인하기) |
| `/neo-consultation/` | 마음을 나누는 상담실 | 네오 작전 결정서 · 이메일 상담 | `neo-consultation` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/saju/destiny-meeting-place/` | 나를 알아가는 운세 | 운명의 인연 장소 | `destiny-meeting-place` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `diary` | 나를 알아가는 운세 | 운기 다이어리 | `luck-sync-diary` | 웹 카드 그림 | 무료 |
| `meditation/cosmic` | 나를 알아가는 운세 | 코스믹 소울 명상 | `cosmic-soul-meditation` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `saju/sections` | 나를 알아가는 운세 | 사주 리포트 | 없음(토스 전용) | 토스 그림 `tea-saju-320.webp` | 무료 |
| `ziwei/sections` | 나를 알아가는 운세 | 자미두수 상세 풀이 | 없음(토스 전용) | 토스 그림 `ziwei-ai-320.webp` | 무료 |
| `meditation/neville` | 나를 알아가는 운세 | 네빌 명상 실습 | `neville-meditation` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `today` | 나를 알아가는 운세 | 오늘의 운세 | `daily-fortune` | 웹 카드 그림 | 무료 |
| `saju/basic/play` | 나를 알아가는 운세 | 기본 사주 | `saju` | 웹 카드 그림 | 무료 |
| `saju/career-style` | 나를 알아가는 운세 | 나의 일 스타일 | `career-style` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `saju/animal-destiny` | 나를 알아가는 운세 | 십이운성 동물점 | `animal-destiny` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `manse` | 나를 알아가는 운세 | 만세력 | `manse` | 웹 카드 그림 | 무료 |
| `insights/famous-saju` | 나를 알아가는 운세 | 유명인 사주 | `famous-saju` | 웹 카드 그림 | 무료 |
| `ziwei/chart` | 나를 알아가는 운세 | 자미두수 명반 | `ziwei` | 웹 카드 그림 | 무료로 시작 |
| `astrology` | 나를 알아가는 운세 | 서양 점성술 출생차트 | `astrology` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `vedic` | 나를 알아가는 운세 | 베다점 출생차트 | `vedic` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `nakshatra/codex` | 나를 알아가는 운세 | 27수 별자리 도감 | 없음(토스 전용) | 토스 그림 `nakshatra-codex-320.webp` | 무료 |
| `sukuyo` | 나를 알아가는 운세 | 기본 숙요점 | `sukuyo` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `human-design` | 나를 알아가는 운세 | 휴먼 디자인 차트 | `human-design` | 웹 카드 그림 | 무료로 시작 |
| `pet-saju` | 나를 알아가는 운세 | 반려동물 사주 | `pet-saju` | 웹 카드 그림 | 무료로 시작 |
| `olympus` | 나를 알아가는 운세 | 올림푸스 오늘의 신탁 | `olympus-oracle` | 웹 카드 그림 | 무료 |
| `oracle/turtle` | 나를 알아가는 운세 | 주역 거북점 | `juyuk-turtle` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `oracle/royal-tea` | 나를 알아가는 운세 | 영국 홍차점 | `royal-tea-oracle` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `oracle/kemet` | 나를 알아가는 운세 | 이집트 신탁 | `kemet-oracle` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `nakshatra/muhurta` | 나를 알아가는 운세 | 나크샤트라 택일 | `nakshatra-muhurta` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `nakshatra/vvip-codex` | 나를 알아가는 운세 | 나크샤트라 VVIP 코덱스 | `nakshatra-vvip-codex` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `nakshatra/resolve` | 나를 알아가는 운세 | 나의 나크샤트라 | `nakshatra` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `nakshatra/compat` | 나를 알아가는 운세 | 나크샤트라 동서 궁합 | `nakshatra-compat` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `nakshatra/lord-report` | 나를 알아가는 운세 | 나크샤트라 지배성 리포트 | 없음(토스 전용) | 토스 그림 `moonlit-vedic-v1-384.webp` | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `nakshatra/dasha-map` | 나를 알아가는 운세 | 나크샤트라 다샤 인생지도 | 없음(토스 전용) | 토스 그림 `nakshatra-dasha-map-320.webp` | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `nakshatra/ai` | 나를 알아가는 운세 | 나크샤트라 개인 심화 상담 | `nakshatra-ai` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `yoga-guru` | 나를 알아가는 운세 | 디비야 요가 | `yoga-guru` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `destiny-compass` | 나를 알아가는 운세 | 운명의 나침반 | `destiny-compass` | 웹 카드 그림 | 무료로 시작 |
| `dream/tarot` | 나를 알아가는 운세 | 드림 타로 | `dream` | 웹 카드 그림 | 무료 |
| `oracle/sikojen-povailu` | 나를 알아가는 운세 | 연이의 핀란드 주석점 | `sikojen-povailu` | 웹 카드 그림 | 무료 |
| `oracle/ifa` | 나를 알아가는 운세 | 이파 오라클 | `ifa-oracle` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `oracle/rune` | 나를 알아가는 운세 | 스톤헨지 룬 | `stonehenge-runes` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `tarot-library` | 나를 알아가는 운세 | 타로 리딩 | `tarot` | 웹 카드 그림 | 무료로 시작 |
| `flower` | 나를 알아가는 운세 | 운명의 꽃 | `flower` | 웹 카드 그림 | 무료 |
| `bias` | 나를 알아가는 운세 | 최애운명 | `destiny-bias` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `maya` | 나를 알아가는 운세 | 마야 달력 | `maya` | 웹 카드 그림 | 무료 |
| `omikuji` | 나를 알아가는 운세 | 이모이 오미쿠지 | `omikuji` | 웹 카드 그림 | 무료 |
| `mbti/animals` | 나를 알아가는 운세 | MBTI 동물 궁합 | `mbti-animal-compat` | 웹 카드 그림 | 무료(2026-12-31까지, 그 뒤 무료 기간 종료) |
| `psychotest` | 나를 알아가는 운세 | 심리테스트 | `psychotest` | 웹 카드 그림 | 무료 |
| `saju-fpti` | 나를 알아가는 운세 | 사주 FPTI | `saju-fpti` | 웹 카드 그림 | 무료 |
| `/mini-games/?play=fortune-fish` | 연이의 서재 | 포춘 피쉬 | `fortune-fish` | 웹 카드 그림 | 무료 |
| `/mini-games/?play=blood-type` | 연이의 서재 | 혈액형 테스트 | `blood-type` | 웹 카드 그림 | 무료 |
| `/mini-games/?play=hwatu-life` | 연이의 서재 | 화투 인생 패 | `hwatu-life` | 웹 카드 그림 | 무료 |
| `recipes` | 연이의 서재 | 사주 요리 웹툰 | `recipes` | 웹 카드 그림 | 무료 |
| `app/home-widget` | 연이의 서재 | 연이의 달빛 홈 화면 | 없음(토스 전용) | 토스 그림 `yeoni-yeongnyangi-garden.webp` | 무료 |
| `consultations/stories` | 연이의 서재 | 달빛 상담 웹툰 서가 | `entry-webtoon` | 웹 카드 그림 | 무료 |
| `music` | 연이의 서재 | 꿀꿀운세 음악실 | `music` | 웹 카드 그림 | 대부분 무료 |
| `novel` | 연이의 서재 | 연이의 운명 노벨 | `novel` | 웹 카드 그림 | 무료 |
| `/saju/compatibility/premium/` | 깊이 읽는 리포트 | 사주 고급 궁합 | `compatibility` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/palm-reading/` | 깊이 읽는 리포트 | 내 손금 리포트 | `palm-reading` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/animal/physio/` | 깊이 읽는 리포트 | 전문가 동물 관상 | `physiognomy` | 웹 카드 그림 | 무료로 시작 |
| `/past-life-face/` | 깊이 읽는 리포트 | 전생 관상 | `past-life-face` | 웹 카드 그림 | 무료 |
| `/master-love-codex/` | 깊이 읽는 리포트 | 마스터 인연의 서 | `love-pattern` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/animal-totem/` | 깊이 읽는 리포트 | 애니멀 토템 | `animal-totem` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/geomancy/` | 깊이 읽는 리포트 | 지오맨시 흙점 | `geomancy-oracle` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/naming-ai/` | 깊이 읽는 리포트 | 사주 작명첩 | `baby-naming` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/dream/psycho/` | 깊이 읽는 리포트 | 정신분석 해몽 | `dream-psycho-analysis` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/heukwol/?consult=1` | 깊이 읽는 리포트 | 흑월의 주의 시기 상담 | `year-caution` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:fusion` | 깊이 읽는 리포트 | 초융합 운세 둘러보기 | `six-arts-fusion` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:life-book` | 깊이 읽는 리포트 | 인생의 책 둘러보기 | `life-golden-map` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/life-book-ai/?mode=lifeFortune` | 깊이 읽는 리포트 | 인생 총운 | 없음(토스 전용) | 토스 그림 `life-book-ai-320.webp` | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:love-secret` | 깊이 읽는 리포트 | 연애 비책 둘러보기 | `love-now` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:relationship` | 깊이 읽는 리포트 | 관계 경계 리포트 둘러보기 | 없음(토스 전용) | 토스 그림 `saju-compat-entry.webp` | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:astrology` | 깊이 읽는 리포트 | 점성술 전문가 상담 둘러보기 | `astrology-ai` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:vedic` | 깊이 읽는 리포트 | 베다 전문가 상담 둘러보기 | `vedic-ai` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:ziwei` | 깊이 읽는 리포트 | 자미두수 전문가 상담 둘러보기 | `ziwei-ai` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:new-year` | 깊이 읽는 리포트 | 신년운세 전문가 상담 둘러보기 | `new-year-2027` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:karma` | 깊이 읽는 리포트 | 운명의 업 전문가 상담 둘러보기 | `karma-destiny-ai` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `room:sukuyo` | 깊이 읽는 리포트 | 숙요점 궁합 전문가 상담 둘러보기 | `sukuyo-compatibility-ai` | 웹 카드 그림 | 유료(토스 판매 없음 → 가격 확인하기) |
| `/mini-games/` | 미니 운세 선반 | 미니 운세 | `mini-games` | 웹 카드 그림 | 대부분 무료 |
