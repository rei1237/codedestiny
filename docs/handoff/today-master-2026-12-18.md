---
status: in-progress
updated: 2026-12-18
next: 운영 SHA와 main 차이 및 CI를 확인하고, 다른 세션 커밋의 동반 배포 확인이 있으면 운영 배포 후 모바일에서 검수한다.
---

# 오늘의 운세 마스터 개편

## 첫 행동

전용 워크트리에서 git branch --show-current, git status, git fetch origin 실행. 다음 두 런과 최신 main CI 결과를 확인한다.

- [운세 코드 PR CI](https://github.com/rei1237/codedestiny/actions/runs/50228492919) 기록 시점 타입·린트 성공, 나머지 진행 중
- [Paid Flow Gates](https://github.com/rei1237/codedestiny/actions/runs/50228492916)
- [후속 문서 커밋 CI](https://github.com/rei1237/codedestiny/actions/runs/50228576340) 성공. 문서만 바뀐 런을 코드 전체 검사로 간주하지 않는다.
- 별도 로컬 종합 검사 npm.cmd run check:fast 재실행의 마지막 결과는 .tmp/today-check2.log 끝에서 확인한다.

```powershell
$prod = (Invoke-RestMethod 'https://code-destiny.com/api/version').gitSha
git log --format="%h %an %s" "$prod..origin/main"
git merge-base --is-ancestor f5d1e09803f68c538f00330bf19dfe07588ea41d $prod
```

이미 포함됐으면 다시 배포하지 않고 실서비스 검수로 넘어간다. 아니면 아래 승인 상태와 CLAUDE.md 다중 세션 규칙을 적용한다. 다른 세션의 미승인 커밋이 없거나 사용자 확인을 받았으면 최신 범위를 다시 확인하고 gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production -R rei1237/codedestiny 실행. 워크플로 성공과 운영 SHA를 확인하고 실제 배포 목록을 남긴다.

## 지금 상태

- 저장소 rei1237/codedestiny, 브랜치 wt/today-comic-1218, 작업 경로 C:/Users/user/.codex/worktrees/today-comic-1218/code-destiny
- 문서 커밋 직전 HEAD 1b1c449fc9150dc9afd5a967bf7b95e1570f8aaf. 아래 기능 두 건 모두 origin/main에 push 완료.
- 3df8c073df 메인 오늘의 운세 직행, f5d1e09803f68c538f00330bf19dfe07588ea41d 읽기 화면·해석·타로 공개·삽화·공유·유료 추천 및 테스트
- 마지막 확인 운영 28337a787a0b12df55a83b5fa49120dcc47c1b4f. 이 세션에서는 아직 배포하지 않음.

## 승인 상태

2026-12-18 사용자 원문 “개선 계획을 세운 후 운영까지 반영시켜줘”, “Please implement the plan.” 오늘의 운세 자체의 구현과 운영 반영은 승인됐다. “숙요점은 서한비 검은 호랑이가 나오도록하고 각 마스터별로 오늘의 운세를 고품질로 정적으로 여러가지 경우의 수를 고려해서 실제 오늘의 운세를 볼 수 있는 관법을 통해 생성해주도록해줘”. 추가 요청은 메인 직행, 카드 공개 시 빈 면 방지, D:/CodeDestiny-Build 참조 재작화, 결과별 실제 유료 상담 추천이다.

마지막 차이는 2c606da31e 토스 제출 기록, 3df8c073df 메인 직행, f5d1e09803 운세 개편, ea9b722f3a 기질 리포트 배포 기록, 1b1c449fc9 토스 심사 및 카탈로그 점검 기록 순. 첫째와 넷째의 동반 배포 확인을 요청했고 작성 시점까지 답이 없다. 확인 요청 뒤 다섯째가 추가됐다. 다른 세션의 세 커밋은 모두 docs/handoff만 수정했다. 기존 승인 범위를 재질문하지 않는다. 이 문서는 이 작업에 포함된다.

## 작업 규칙과 함정

- D:/Development/code-destiny 원본은 다른 세션 변경이 있다. 수정·정리 금지. 전용 작업 폴더의 node_modules는 정션이다.
- 로컬 Next 개발 서버가 교차 드라이브 모듈 및 CSS 플러그인 문제로 뜨지 않아 실제 컴포넌트를 esbuild로 묶고 Next/Image·인증·API를 대체한 Playwright 검수를 했다. 운영 화면 검수는 별도 필요하다.
- 결제 정책과 가격, 이용권/월정석/단건 결제, 인증, API, DB, 기존 운세 계산은 수정하지 않았다. 검수 중 결제·유료 생성 불필요.
- 완료 시 이 문서를 done으로 변경해 커밋·push하고 별도 체크아웃에서 저장소 worktree:remove 절차를 따른다. 다른 세션 파일 보존.

## 설계

- lib/marketing/yehwa-home.mjs의 메인 카테고리를 /today/로 직결하고 정적 미러 동기화.
- app/today와 app/fortune/[period]의 한국어 오늘 결과에 기존 계산 데이터 기반 해석을 추가. lib/fortune/today-master.mjs는 일간·십성, 숙요 27숙 관계, 베다 타라와 나크샤트라, 수비학을 분리한다. 띠·별자리는 기존 기간별 상세 유지.
- lib/tarot/daily-three.mjs에 메이저 22장 × 세 자리별 문안. DailyTarotGuided는 이미지 준비 후 공개하고 실패 시 대체 카드와 상징·이름 표시.
- public/images/today/scenes에 새 WebP 24개. 네오, 서한비와 검은 호랑이, 윤달, 무성과 영냥이, 연이 등 원본 캐릭터를 참조했다. 구 시안 폐기.
- components/fortune/scroll/DailyStory, DailyShare, DailyConsultations. 개인정보 입력 없이 PNG 1080 정사각·세로 저장과 공유. 판매 중 상담을 결과 주제에 맞춰 최대 3개까지 실제 대표 이미지와 상세 경로로 노출. 별도 LLM 호출 없음.

## 단계

- [x] 구현, 정적 생성물 갱신, 타입 검사, 관련 회귀 61/61, 타로 순열 9,240개 및 메인 진입 검사, node scripts/verify-insight-cards.mjs --unit, node scripts/verify-fortune-period-axis.mjs, npm.cmd run check:pre-push, main push
- [x] 화면 너비 360·390·430·1280, 결과 4종, 공유 시안 8개, 추천 12건, 타로 지연·실패 대체 검수. 자료 C:/Users/user/.codex/visualizations/2026/12/18/01a2875e-4a3a-7311-bb94-5aee0e3d83dc/today-review/ 내 masters.jpg, reading-sukuyo.jpg, consultations-sukuyo.jpg, share-sukuyo-1080.jpg, results.json. failure.jpg는 초기 서버 오류 기록.
- [ ] 코드 CI와 추가 검사 종료 확인. 실패 시 원인과 해당 변경의 연관성을 확인한다.
- [ ] 타 세션 문서 동반 승인과 최신 배포 범위 확인 후 운영 반영 또는 이미 반영됐는지 확인
- [ ] 실제 모바일 너비에서 메인 직행, 결과별 장면·해석, 타로 공개, 저장·공유, 추천 이미지·상세 진입, 무료 본문 접근 점검 후 보고 및 정리
