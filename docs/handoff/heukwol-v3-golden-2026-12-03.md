---
status: in-progress
updated: 2026-12-04
next: B4 실호출 — 사용자 1회 승인 대기(명령: node scripts/heukwol-v3-golden.mjs --live --out "D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\live" --env-file "D:\Development\codedestiny-worktrees\heukwol-v3-reliability-20261203-144816\.env" --approve=38308bcfe422ed58)
---

# 흑월 v3 골든 5종 채점 (B4, 2026-12-03)

상위 문서: `docs/handoff/heukwol-v3-reliability-2026-12-03.md`. 이 문서는 B4 mock 채점 결과와 실호출 1회 계획만 다룬다.

## 첫 행동
1. 워크트리 `D:\Development\codedestiny-worktrees\heukwol-v3-reliability-20261203-144816` 에서 작업한다.
2. 사용자의 실호출 승인 문장(정확히 1회, 고객 근사 프로필, 27장)을 받기 전에는 `--live` 를 실행하지 않는다.
3. 승인을 받으면 아래 "실호출 계획"의 명령을 그대로 1회 실행한다. 전문과 PDF는 사용자에게 전달한다.

## 지금 상태
- 브랜치 `wt/heukwol-v3-reliability-20261203-144816`
- mock 채점 스크립트 `scripts/heukwol-v3-golden.mjs`
- 테스트 `__tests__/ui/heukwol-v3-golden.test.mjs`
- PDF 시드 훅 `scripts/fixtures/mock-heukwol.mjs` (`heukwol:golden-live`)
- 과금 LLM 호출은 0회다. mock 실행의 `networkCalls` 도 0이다.

## 승인 상태
- 실호출 승인은 아직 없다. 상위 문서의 승인 원문을 따른다: "실호출은 마지막에 사용자 승인으로 정확히 1회만 하고, 그 최종 생성 결과 전문을 사용자 검수용으로 전달한다."
- 운영 반영 승인도 아직 없다.

## 골든 프로필 (합성, 실제 개인정보 없음)
| id | 출생(양력, KST) | 성별 | 사주 | 질문 영역 | 질문 |
|---|---|---|---|---|---|
| customer | 1985-06-11 11:30 | 여 | 乙丑 壬午 辛巳 癸巳 | work | 내년에 지인과 디자인 일을 시작해도 될까요? |
| love-1992m | 1992-03-24 07:15 | 남 | 壬申 癸卯 己亥 丁卯 | love | 올해 만나는 사람과 결혼까지 생각해도 될까요? |
| money-1978f | 1978-11-02 21:40 | 여 | 戊午 壬戌 戊辰 癸亥 | money | 모아 둔 돈으로 작은 가게를 계약해도 될까요? |
| family-2001m | 2001-08-17 03:05 | 남 | 辛巳 丙申 壬子 辛丑 | relationships | 가족과 자꾸 부딪치는데 내년에 따로 나가 살아도 될까요? |
| work-1969f | 1969-01-29 16:50 | 여 | 戊申 乙丑 甲辰 壬申 | work | 내년에 회사를 그만두고 이직해도 될까요? |

- 대상 연도는 2027년이다. 기준 시각은 `2026-11-06T00:00:00Z` 로 고정했다.
- customer 는 고객 PDF(辛巳 일주)의 근사치다. 원 고객의 실제 출생 정보는 쓰지 않았다.

## mock 방식과 한계
- 운영 경로를 그대로 쓴다.
  - v3: `generateHeukwolChapterV3`, 프롬프트 생성, `dropRepeatedReportSentences`, `validateHeukwolChapterV3`
  - v2: `generateHeukwolChapter({deliveryPlanVersion:2})`
  - 라우트와 같은 3회 시도를 흉내 낸다(0 strict, 1 relaxed, 2 final).
- 바꾼 것은 LLM 응답 하나다. 장마다 결정적 초안(시드 고정)을 만들어 두 가지로 돌린다.
  - clean: 결함 없음
  - defect: B0 결함을 주입한다.
    - 질문 되풀이
    - 지난달 3문장 복사
    - 상투어
    - 홀수 달 앵커 누락
    - 내부 용어
    - 합니다체·네오 존댓말
    - 신호 뒤바뀜
    - 별·궁 불일치
    - 틀린 관계
    - 장면 누락
    - 근거 없는 단정과 "되요"
- 한계(중요)
  - mock 은 다시 고쳐 쓰라는 요청(repairIssue)을 무시하고 같은 초안을 돌려준다. 그래서 relaxed·final 통과 수는 실제 모델의 재시도 성공률이 아니다.
  - 본문은 무의미 음절로 만든 틀 문장이다. 그래서 아래 세 값은 실제를 말해 주지 않는다.
    - 본문의 대운·대한 언급 수
    - clean 초안의 반복 거부
    - 실제 월간 유사도
  - mock 이 재는 것은 프롬프트·엔진 구조와 검증기·교정기의 동작이다. 글 품질과 실제 분량은 실호출로만 판단할 수 있다.
- 결정성: 같은 명령을 두 번 돌리면 `summary.json` 이 바이트 단위로 같다(실측: `cmp` 일치, 테스트로 고정).

## 엔진 점검 (v3 엔진, 5종 모두 unavailable 없음)
risk-2 보정 뒤(2026-12-04) 값이다. risk-1 값은 아래 보정 절의 표에 남겼다.

| 프로필 | unavailable | 대한 | 대운 | 위험 연도 top3 | 10년 스캔 | 월 블록 | 월 주경보 등급 |
|---|---|---|---|---|---|---|---|
| customer | [] | 전택궁 36–45세 | 丙戌 2024–2033 | 2031·2034·2035 | 10년 | 12 | 평이5 주의2 경계2 위험3 |
| love-1992m | [] | 전택궁 33–42세 | 丁未 2026–2035 | 2036·2029·2032 | 10년 | 12 | 평이1 주의6 경계5 |
| money-1978f | [] | 재백궁 44–53세 | 丁巳 2027–2036 | 2036·2033·2035 | 10년 | 12 | 평이4 주의2 경계6 |
| family-2001m | [] | 부부궁 24–33세 | 癸巳 2024–2033 | 2035·2036·2034 | 10년 | 12 | 평이2 주의2 경계7 위험1 |
| work-1969f | [] | 질액궁 55–64세 | 己未 2026–2035 | 2036·2030·2031 | 10년 | 12 | 평이1 주의4 경계6 위험1 |

판단(risk-1): 월 주경보가 5종 모두 경계·위험뿐이었다(평이 0, 위험 6~10달). 2026-12-04 사용자 결정으로 보정했다. 아래 "월 등급 보정 risk-2" 참고.

## 월 등급 보정 risk-2 (2026-12-04, 사용자 결정 "월 임계값 먼저 보정")
공식 정본과 근거: `docs/context/heukwol-v3-risk-formula.md` 보정 기록. 코드 커밋 `d10d99fa94`.

- 원인(실측, 골든 5종 60개월)
  1. 달마다 체계별 조각이 정확히 2개(10일 미만 끝 조각 + 20일 이상 본 조각)다. 등급은 약 20칸(5영역×2체계×2조각)의 최댓값이라 극값 선택이 됐다. 주경보 60건 중 19건이 10일 미만 조각에서 나왔고, 53개월은 같은 월운·유월이 이웃 달에서 같거나 더 높은 등급을 이미 받았다(이중 계산).
  2. 영역 궁 8개 + 대궁 4개가 12궁 전부를 덮는다. 유월 화기는 어디 들든 1점 이상, 8/12 확률로 2점(risk-1 경계)이다.
  3. 사주 칸 점수 중앙값 4(300칸)가 risk-1 경계 문턱 4와 같았다.
- 문턱만 바꾸는 안은 기각했다. 모든 표본에서 위험 ≤3·평이 ≥1 을 만족하는 조합은 자미 월 문턱 [4,5,6]뿐인데, 그러면 자미 월 경계가 불가능해 월 교차 경보가 원리상 사라진다.
- 바꾼 것
  - 달 등급·주경보를 체계별 대표 조각(가장 긴 조각, 같으면 이른 조각) 하나로만 매긴다. 조각 목록·`lunarSplit` 은 그대로 싣고, 숨 돌릴 구간은 모든 조각의 자체 등급으로 고른다.
  - `monthSaju` [2,4,6] → [5,6,7] (대표 조각 기준 달 최대 점수 p75 4 초과 주의·p85 6 경계·p95 7 위험)
  - `monthZiwei` [1,2,3] → [2,3,4] (대궁만 1 평이, 영역 궁 직격 2 주의, 직격+겹침 하나 3 경계, 직격+겹침 둘 4 위험)
  - `HEUKWOL_V3_RISK_FORMULA_VERSION` heukwol-v3-risk-1 → heukwol-v3-risk-2
  - 유지: 사주·자미 합산 없음, crossAlert 정의, 근거 정확성(B0#5) 규칙, 블록 실패 격리
- 연 스캔은 유지([3,6,9]/[1,3,5]). 포화가 아니다: 사주 칸 등급 0:29·1:128·2:71·3:22, 자미 0:140·1:65·2:35·3:10. 상위 3년은 점수 합이 아니라 서열로 정하며 표본마다 다르다. 보정 뒤 top3 는 5종 모두 그대로다.

| 프로필 | risk-1 월 주경보 (평/주/경/위) | risk-2 월 주경보 (평/주/경/위) | risk-2 12달 (1~12월) |
|---|---|---|---|
| customer | 0/0/6/6 | 5/2/2/3 | 주평평평평위위위경주경평 |
| love-1992m | 0/0/4/8 | 1/6/5/0 | 주경경경평주경주주주주경 |
| money-1978f | 0/1/4/7 | 4/2/6/0 | 경평평주평주경경경경경평 |
| family-2001m | 0/0/2/10 | 2/2/7/1 | 주위경경경경경평경평주경 |
| work-1969f | 0/0/3/9 | 1/4/6/1 | 주주평경경경주경경경위주 |
| 합계 | 0/1/19/40 | 13/16/26/5 | |

- 목표 대비: 표본별 위험 ≤3 충족, 평이 ≥1 충족. 평이 ≥2 는 3종(customer·money·family)만 충족한다. love·work 는 평이 1달이지만 숨 돌릴 구간이 사주·자미 모두 평이인 달이 love 1달·work 4달 더 있다. 네 등급은 합계에서 모두 나오고, 표본 단위로는 love·money 에 위험이 없다.
- 월 교차 경보: 33개월 42칸 → 1개월 1칸(money 1월). 정의는 그대로고, 두 체계가 같은 영역에서 함께 경계 이상인 드문 달만 남았다.
- [6,7,8] 도 검토했다(모든 표본 평이 ≥2). 사주 월 위험 문턱 8이 표본 최댓값 7 위라 사주 월 위험이 0회가 되어 택하지 않았다.


## v2 / v3 비교 (mock, 실측, risk-2 엔진 2026-12-04 재채점)
"결함"은 B0 결함을 주입한 초안, "clean"은 결함 없는 초안이다.

| 지표 (v2 → v3) | customer | love-1992m | money-1978f | family-2001m | work-1969f |
|---|---|---|---|---|---|
| 전달 장 (결함 주입) | 27 → 27 | 27 → 27 | 27 → 27 | 27 → 27 | 27 → 27 |
| strict 통과 (결함) | 27 → 1 | 27 → 1 | 27 → 1 | 27 → 1 | 27 → 1 |
| v3 relaxed/final 통과 (결함) | 22/4 | 22/4 | 22/4 | 22/4 | 22/4 |
| 총 글자 (결함) | 40785 → 38142 | 40838 → 38129 | 40836 → 38112 | 41146 → 38060 | 40680 → 38141 |
| 첫 프롬프트에 질문 원문 장 (clean) | 27 → 3 | 27 → 3 | 27 → 3 | 27 → 3 | 27 → 3 |
| 본문 질문 되풀이 장 (결함) | 26 → 0 | 26 → 0 | 26 → 0 | 26 → 0 | 26 → 0 |
| 프롬프트 대운 언급 장 (clean) | 27 → 20 | 27 → 20 | 27 → 20 | 27 → 20 | 27 → 20 |
| 프롬프트 대한 언급 장 (clean) | 0 → 25 | 0 → 25 | 0 → 25 | 0 → 25 | 0 → 25 |
| 월 연속 4-gram Jaccard 최대 (결함) | 0.231 → 0.2 | 0.231 → 0.191 | 0.231 → 0.191 | 0.235 → 0.2 | 0.236 → 0.194 |
| 월 전 쌍 Jaccard 최대 (결함) | 0.242 → 0.203 | 0.239 → 0.2 | 0.233 → 0.197 | 0.235 → 0.2 | 0.236 → 0.197 |
| 근거 오류 문장 (결함) | 10 → 0 | 10 → 0 | 10 → 0 | 10 → 0 | 10 → 0 |
| 연이 합니다 문장 (결함) | 18 → 0 | 18 → 0 | 18 → 0 | 18 → 0 | 18 → 0 |
| 연이 존댓말 표류 장 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| 네오 존댓말 표류 장 | 9 → 0 | 9 → 0 | 9 → 0 | 9 → 0 | 9 → 0 |
| 내부 용어 (결함) | 4 → 0 | 4 → 0 | 4 → 0 | 4 → 0 | 4 → 0 |
| 상투어 (결함) | 84 → 24 | 84 → 24 | 84 → 24 | 84 → 24 | 84 → 24 |
| 근거 없는 단정 장 (결함) | 3 → 0 | 3 → 0 | 3 → 0 | 3 → 0 | 3 → 0 |
| 신호 뒤바뀜 장 (결함) | 7 → 0 | 7 → 0 | 7 → 0 | 7 → 0 | 7 → 0 |
| 장면 누락 장 (결함) | 해당 없음 → 0 | 해당 없음 → 0 | 해당 없음 → 0 | 해당 없음 → 0 | 해당 없음 → 0 |
| 위험 연도 top3 프롬프트 | 없음 → 있음 | 없음 → 있음 | 없음 → 있음 | 없음 → 있음 | 없음 → 있음 |
| 월 앵커(주영역+경계일)/12 (결함) | 6 → 12 | 6 → 12 | 6 → 12 | 6 → 12 | 6 → 12 |
| evidenceIds ≥2 장 (결함) | 12 → 27 | 12 → 27 | 12 → 27 | 12 → 27 | 12 → 27 |
| 본문 인용 ≥2 장 (결함) | 해당 없음 → 22 | 해당 없음 → 22 | 해당 없음 → 22 | 해당 없음 → 22 | 해당 없음 → 22 |
| clean strict 거부 장 | 0 → 7 | 0 → 5 | 0 → 7 | 0 → 7 | 0 → 7 |

표를 읽을 때 주의할 점:
- 상투어 24는 장마다 3개까지 허용한 결과다. 검사가 거부하는 기준은 장당 3개 초과다.
- v2 의 "되요" 오타와 연이 합니다체는 v2 검사(`hapnidaDrift`)가 잡지 못한다. 그 검사는 격식체 3문장 이상, 전체 문장의 25% 초과일 때만 걸린다.
- v3 결함 초안이 장마다 받은 거부 코드는 5종 모두 같다.
  - QUESTION_DOMINANT 12
  - EVIDENCE_MISMATCH 9
  - CHAPTER_INVALID 4
  - UNSUPPORTED_CLAIM 3
  - CHAPTER_REPEATED 2
- v3 clean 초안의 거부 코드는 CHAPTER_REPEATED 2~6과 EVIDENCE_UNCITED 3~4다. 원인은 아래에서 따로 진단한다.
- 장 수는 v2·v3 모두 27장이다.
- risk-1 대비 바뀐 칸은 총 글자(±20자 안), 월 Jaccard(최대 0.005), clean strict 거부 장(6~9 → 5~7)뿐이다. 나머지 지표는 같다. 프롬프트에 들어가는 달 경보가 바뀐 결과다.

## B1–B3 미해결 확인
### 1. 월 유사도 검사가 반복 검사에 가려지는가 — 실측: 완전히 가려진다
- 5종 어느 실행에서도 MONTH_SIMILAR 가 보고 코드가 된 적이 없다.
- 6월에 지난달 문장 4개를 그대로 복사한 실험:
  - 11달 모두 CHAPTER_REPEATED 로 거부됐다.
  - Jaccard 최대는 0.20~0.21로, 0.3 상한 아래다.
- 같은 단어로 틀만 바꾼 바꿔 쓰기 실험:
  - 8~10달 통과, 1~3달은 CHAPTER_REPEATED 로 거부됐다.
  - Jaccard 는 약 0.11이다.
- 복사 문장 수를 늘린 실험(n=2·4·8·12·17·24·34):
  - Jaccard 가 0.3을 넘는 건 12~17문장부터다(customer 12문장 0.29·17문장 0.37, work-1969f 12문장 0.307).
  - 반복 검사는 n≥2 부터 이미 걸린다.
- 결론
  - 그대로 복사한 문장은 반복 검사가 먼저 막으니 MONTH_SIMILAR 는 실질적으로 쓰이지 않는다.
  - 단어를 바꿔 쓴 경우에는 0.3에 닿지 않는다.
  - 실제 효과는 실호출 결과의 월간 Jaccard 분포로 다시 잰다. 실호출 `summary.json` 에 이 값이 남는다.

### 2. 임계값 오탐·누락
- 오탐 의심 1, UNCITED:
  - 12·13·26·27장은 evidence 앞 두 항목이 같아서, mock 인용 문장이 그대로 겹친다(8-gram 겹침 1.00).
  - `dropRepeatedReportSentences` 가 그 문장을 지우고, strict 검사는 UNCITED 로 거부한다.
  - relaxed 는 evidenceIds 를 채운 상태로 받아 주지만 본문 인용은 없다. 그래서 본문 인용 ≥2 장이 22/27이다.
  - 실제 모델도 근거 문장을 글자 그대로 되풀이하면 같은 일이 생길 수 있다(추정).
- 오탐 의심 2, REPEATED:
  - 틀 문장끼리의 겹침은 0.25~0.38로, 0.6 미만이다.
  - 그런데도 거부가 뒤쪽 장(교차 약점, 하반기 달, 질문 답, 행동 계획)에 몰린다.
  - 이전 장 전체를 합친 8-gram 집합과 비교하므로, 장 번호가 클수록 걸리기 쉽다.
  - mock 의 작은 어휘(14×14 음절)가 겹침을 키운 것으로 추정한다.
  - 실제 오탐률은 실호출로만 판단할 수 있다. relaxed 가 모두 전달하지만, 그 대신 호출 수가 늘어난다.
- 누락: 주입한 결함 11종 가운데 v3 를 통과한 것은 없다(위 표의 v3 값 0).
- v2 누락: "되요" 오타, 합니다체 2문장 이하, 근거 오류 10문장은 v2 를 통과한다(B0 재현).

### 3. "구간예요" 오타 — 범위 밖 보고 유지
- 문장 조립 위치: `worker/lib/heukwol-fallback-chapter.js:123`, `` `${named.join('과 ')}예요` ``
- 받침으로 끝나는 라벨(예: "…절입 구간")이 오면 "구간예요"가 된다. 연결 조사 `과`도 받침 여부를 보지 않는다.
- fallback 플래그가 기본 OFF 라 운영 영향은 없다. 고치지 않았다.

## 실호출 계획 (실행하지 않음, 사용자 1회 승인 필요)
- 범위
  - 고객 근사 프로필 `customer` 1건, 27장, 2027년
  - 모델 `gemini-2.5-flash` (운영 `callGeminiJsonWithRetry`)
  - Workers AI 대체 경로는 끔
- 명령. PowerShell 에서, 워크트리 루트에서 실행한다. Bash 는 역슬래시를 지운다.
  ```
  node scripts/heukwol-v3-golden.mjs --live --out "D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\live" --env-file "D:\Development\codedestiny-worktrees\heukwol-v3-reliability-20261203-144816\.env" --approve=38308bcfe422ed58
  ```
- 승인 토큰 `38308bcfe422ed58` (2026-12-04 risk-2 엔진 기준. 이전 `b8da81e29d4f8fbc` 는 엔진이 바뀌어 더는 맞지 않는다)
  - 만드는 법: 실행 범위, 저장 경로, 코드 파일 6개 내용의 sha256 앞 16자리
  - 대상 파일:
    - `scripts/heukwol-v3-golden.mjs`
    - `worker/lib/heukwol-report.js`
    - `worker/lib/heukwol-v3-validate.js`
    - `worker/lib/heukwol-v3-analysis.js`
    - `worker/lib/heukwol-analysis.js`
    - `worker/lib/structured-consultation.js`
  - 이 파일 중 하나라도 바뀌거나 저장 경로가 달라지면 토큰이 맞지 않아 거부된다(fail-closed).
  - 다시 받는 명령: `node scripts/heukwol-v3-golden.mjs --plan --live-out="<같은 경로>"`
  - 토큰은 비밀값이 아니다. 실수로 실행하는 것을 막는 묶음일 뿐이다.
- 거부 조건(실측: 모두 exit 1, 폴더를 만들지 않음)
  - 토큰이 없을 때
  - 토큰이 다를 때
  - `--out` 이 없거나 절대 경로가 아닐 때
  - `--live` 와 `--plan` 을 함께 줄 때
  - `--env-file` 이 없을 때
  - 판정은 mkdir·잠금 파일 생성보다 먼저 한다.
- 호출 수
  - 예상 27~40회(추정)
  - 상한은 장당 3회 × 27장 = 81회다.
  - fetch 함정이 Gemini origin 의 generateContent·countTokens POST 만 허용하고, 81회를 넘으면 막는다.
- 토큰·비용 (전부 추정, 실측 아님)
  - 입력: 장당 상한은 risk-map 장의 22,666토큰이고, 27장 상한 합은 372,808토큰이다(risk-2, 이전 381,813).
  - 근거: `workersAiInputTokenUpperBound` 상한값을 썼다.
  - 요율: `config/llm-tariffs-20260921.json` 의 입력 $0.3/M, 출력 $2.5/M(2026-09-21 검토)
  - 환율: 1 USD = 1,400원(가정)
  - 보통: 27회에 장당 출력과 사고 토큰을 합쳐 4,000토큰이면 약 535원(추정)
  - 상한: 27회 × 출력 16,000토큰이면 약 1,669원, 81회 모두 상한이면 약 5,006원(추정)
  - 캐시 할인은 반영하지 않았다. 실제 토큰과 금액은 실행 뒤 `summary.json` 에 응답 usage 기준으로 남는다.
- API 키
  - `--env-file` 로 받은 파일을 파싱한 값에서만 읽는다. 순서는 `GEMINIF_API_KEY`, `GEMINI_API_KEY`, `GOOGLE_GEMINI_API_KEY` 다.
  - 키는 출력하거나 저장하지 않는다. `.env` 는 수정하지 않는다.
- mock 과 같은 검증기·교정기를 쓴다
  - mock 경로(`scripts/heukwol-v3-golden.mjs:176`)와 실호출 경로(`:397`)는 둘 다 `R.generateHeukwolChapterV3` 를 부른다.
  - 그 안에서 `dropRepeatedReportSentences`(`worker/lib/heukwol-report.js:570`)와 `validateHeukwolChapterV3`(`:575`)를 거친다.
  - 실호출에서 바뀌는 것은 `generate` 콜백(`callGeminiJsonWithRetry`, 운영과 같은 옵션) 하나뿐이다.
  - 시도 순서(strict, relaxed, final)와 repairIssue 전달도 라우트와 같다.
- 중단·재개
  - 원문 응답은 검증 전에 `checkpoint.json` 에 먼저 저장한다.
  - 중단된 유료 시도가 있으면 다시 호출하지 않고 거부한다. 저장한 원문은 재검증에 다시 쓴다.
  - 같은 명령을 다시 실행해도 과금 호출이 겹치지 않는다.
- 산출물(저장 경로 아래)
  - `report.json`: 세션 보고서와 같은 모양
  - `report-full.md`: 전문
  - `summary.json`: 채점 지표, 호출 수, 토큰, USD·원
  - `checkpoint.json`
- 전달
  - 사용자에게 `report-full.md` 전문을 그대로 전달한다. 채팅 한도를 넘으면 절대 경로를 함께 준다.
  - 요약이나 평가로 대신하지 않는다.
- PDF 만드는 법(실호출 결과로 실제 화면의 PDF 버튼 사용)
  1. PowerShell 에서 다음을 설정한다.
     - `$env:CD_MOCK_HEUKWOL_FLOW="1"`
     - `$env:CD_HEUKWOL_GOLDEN_REPORT="D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\live\report.json"`
     - 이어서 `npm run dev` 를 실행한다(mock API, 외부 호출 차단).
  2. 로그인한 상태에서 `/heukwol/?result=heukwol:golden-live` 를 연다. 시드 훅(`scripts/fixtures/mock-heukwol.mjs` `golden`)이 report.json 을 27장 완료 결과로 돌려준다.
  3. 결과 화면의 PDF 버튼을 누른다. `app/heukwol/v3/pdf-v3.ts` `exportHeukwolV3Pdf` 로 만들어진다.
  4. PDF 를 같은 `live` 폴더에 저장한다.
  - 시드 훅은 mock 리포트로 확인했다(실측): 200, completed, 27장, deliveryPlanVersion 3.

## 실행한 명령과 출력 (2026-12-03, 실측)
- 5종 mock 채점: `node scripts/heukwol-v3-golden.mjs --out "<scratchpad>/golden-mock"`
  - exit 0, 약 5초, `networkCalls: 0`, `mode: mock`
- 결정성 확인: 같은 명령으로 `det-a` 와 `det-b` 를 만들고 `cmp` 로 비교했다. 결과 DETERMINISTIC.
- 실호출 계획 출력: `node scripts/heukwol-v3-golden.mjs --plan --live-out="...\scratchpad\live"`
  - exit 0
  - token `b8da81e29d4f8fbc`, calls expected `27~40`, max 81
  - typicalKRW 538, ceiling27KRW 1672, ceiling81KRW 5017
- 거부 확인: 토큰 없음, 틀린 토큰, `--out` 없음, `--live --plan` 을 각각 실행했다.
  - 모두 exit 1이고 폴더를 만들지 않았다.
  - 메시지는 각각 "Live run requires --approve…", "Approval token does not match…", "--out must be absolute", "exclusive" 였다.
- 테스트: `LLM_DRY_RUN=true WORKERS_AI_ENABLED=false node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/ui/heukwol-v3-golden.test.mjs __tests__/ui/mock-heukwol.test.mjs`
  - pass 4, fail 0, 약 7초
  - `run-mock-tests.mjs node` 는 전체 node:test 패턴을 항상 붙이므로 단일 파일만 돌릴 때는 쓰지 않았다.

## 실행한 명령과 출력 (2026-12-04 risk-2 보정, 실측)
- 엔진 테스트: `node scripts/run-mock-tests.mjs jest __tests__/worker/heukwol-v3-analysis.test.js __tests__/worker/heukwol-v3.test.js` → 31 passed(기존 기대값 변경 없음). 새 분포 회귀 테스트 1건 추가 후 analysis 15건. 새 테스트는 risk-1 문턱으로 되돌리면 실패한다(변이 확인: "Expected >= 1, Received 0").
- golden 테스트: `node --test __tests__/ui/heukwol-v3-golden.test.mjs` → pass 2, fail 0
- 5종 재채점 2회: `node scripts/heukwol-v3-golden.mjs --out "<scratchpad>/golden-mock-r2a"`, `…-r2b` → 둘 다 exit 0, `networkCalls: 0`, 산출 파일 2개 모두 `cmp` 일치
- 토큰 재발급: `node scripts/heukwol-v3-golden.mjs --plan --live-out="…\scratchpad\live"` → exit 0, token `38308bcfe422ed58`, inputTokens27 372808, typicalKRW 535, ceiling27KRW 1669, ceiling81KRW 5006. live 폴더는 만들어지지 않았다.
- `npm run check:fast` 1회 → `[check:changed] BLOCKED: npm run test:node failed (143)`. 실패 파일은 흑월과 무관한 `__tests__/ui/yeongnyangi-consultation-quality.test.mjs`·`yeongnyangi-consultation.test.mjs`·`yeongnyangi-conversation-ui.test.mjs` 3개, 오류는 esbuild "The service was stopped"(143=SIGTERM, 바깥 `timeout 590` 또는 자원 경합으로 추정). 같은 3파일을 `node --test` 로 단독 실행하면 48 pass, 0 fail(실측). CI 에서 다시 확인할 것.

## 단계
- [x] B4 mock: 골든 5종 v2/v3 채점, 엔진 점검, 가림 실험, 실호출 계획·토큰·PDF 경로 준비
- [x] 월 등급 보정 risk-2(2026-12-04, `d10d99fa94`): 대표 조각 기준 + 월 문턱 재설정, 재채점, 토큰 재발급
- [ ] B4 실호출: 사용자 1회 승인 → 위 명령 1회 → `report-full.md` 전문과 PDF 전달 → 사용자 OK 대기
- [ ] 실호출 결과로 다시 판단할 항목
  - 월간 Jaccard 분포와 MONTH_SIMILAR 존치 여부
  - REPEATED·UNCITED 오탐률
  - 실제 분량과 PDF 쪽수(C 의 mock PDF 는 55쪽)
  - 월 주경보 등급 분포(risk-2 보정 뒤 실제 글이 겁을 과하게 주지 않는지)
