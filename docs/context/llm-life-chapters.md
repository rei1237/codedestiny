# 인생 영역 상담 개선 · 2026-11-30

## 승인과 우선순위

사용자 승인: 2026-11-30 「PLEASE IMPLEMENT THIS PLAN」. 영냥이 신규 질문 8/14/19/30장, 퓨전 35/45장, 가격·추가 질문 불변, 전체 기존 언어, 서비스 성격별 확장, 첫 결과는 풍부하게·후속은 새 관점 1~2개.

추가 지시: 「일단 결제하면 전달이 잘되는 것을 최우선」. 영냥이부터 구현하고 다른 LLM 질문 상담은 후속 적용한다. 분량·편집 품질 때문에 제공을 막지 않는다. 빈 응답·잘린 필수 장·안전 위반은 완성본으로 꾸미지 않는다. 운영 배포·실 LLM 과금·운영 DB 변경은 승인되지 않았다.

## 과거 코드에서 채택한 내용

| Git 근거 | 채택 | 현재 적용 위치 | 제외 |
|---|---|---|---|
| 3bb802d409 | 기질·일·돈·관계·회복의 별도 역할 | `fortune/life-consultation.ts`의 core | 옛 가격·권한 |
| release-v7-20260929 | 장별 근거 소유·다룰 내용·제외 내용 | 같은 파일의 factSelectors/excludes, `providers/chapter.ts`의 v7Carry | 전체 엔진 교체 |
| b38327abc0 | 등급별 역할과 선택지·상황 대응 | 같은 목차 파일의 salmon/flounder/tuna | 글자 수를 완성 조건으로 삼기 |
| 3629ba3105 | 직접 답·체계 고유 해석·생활 적용 | 같은 목차 파일의 answer/전문 장, `providers/chapter.ts`의 questionAnswers | 같은 결론의 체계별 반복 |
| 9b6f1c5317, fb0adeb8de | 근거 재설명 방지·질문 밖 생활 영역 | `fortune/editorial-review.ts`, `providers/chapter.ts`의 lifeChapterCarry | 여섯 추가 주제의 순환 채우기 |
| ffd97ad13e | 첫 기질 해석·짧은 결과 전달 | 목차 nature, `chapter-delivery-contract.js`, `providers/delivery.ts` | 분량 보강을 위한 필수 재시도 |

표의 경로는 `worker/yeongnyangi/` 기준이다.

2026-11-30 GitHub 읽기 재확인: `release-v7-20260929`의 SHA `0354d9edfe3817b891532795c795670eb8d040d8`에는 [배포 워크플로 성공](https://github.com/rei1237/codedestiny/actions/runs/36506078680)이 있다(`release` 성공, staging 관련 작업 skipped). 나머지 여섯 참조 SHA의 해당 워크플로 기록은 조회 결과 0개다. 당시 고객 응답 품질이나 현재 운영 내용까지 검증된 것은 아니다.

현재 적용 위치: 초기 영역·등급별 역할은 `worker/yeongnyangi/fortune/life-consultation.ts`, 공개 안내는 `life-consultation-contract.ts`. v7의 `v7Carry`는 `providers/chapter.ts`에서 결론·장면·행동을 이어받는다. 근거 선택은 기존 expert selector를 재사용하며 `excludes`로 다른 장의 역할을 구분한다. 길이 때문에 미제공하지 않는 원칙은 `chapter-delivery-contract.js`와 `providers/delivery.ts`에 반영했다. 타 서비스 적용표는 [llm-service-editorial-coverage.md](llm-service-editorial-coverage.md)에 있다.

## 구현 계약

- 기존 계산·결제·인증·저장·복구 경로 유지. 새 목차는 신규 요청에만 고정하며 이전 manifest를 다시 계산하지 않는다.
- 각 장은 근거 → 쉬운 해석 → 생활 조건 → 선택과 부담 → 행동·확인 기준을 자기 역할 범위에서 제공한다.
- 같은 근거의 새 생활 적용은 허용하되 정의·결론·사례·행동을 다시 늘려 쓰지 않는다.
- 건강은 활동·휴식·회복 점검이다. 질병·치료·사건 날짜·상대 속마음을 만들지 않는다. 근거가 없으면 개인 예측과 생활 점검을 구분한다.
- 글자 수는 로그·편집 목표다. 제공 가능 여부는 빈 본문·필수 구조·안전·저장 성공으로 판단한다.
- 구현·검증 상태의 정본은 해당 작업 인수인계 문서이며 이 문서는 유지보수 계약이다.

## 편집 검수와 확인 범위

질문 해결력 / 근거 충실도 / 새로운 통찰 / 영역 다양성 / 행동 구체성 / 등급별 추가 가치를 각각 5점으로 평가하고 각 항목 4점 이상을 목표로 한다. 이는 출시 편집 검수이며 고객 결과를 막는 런타임 게이트가 아니다. 근거 조작·의료 및 성공 단정은 허용하지 않는다.

동일한 가상 금전·직업 질문으로 기존 `questionManifest`, 과거 Git 지침, 신규 life 계약의 영역·역할·근거 배분을 대조했다. 과거 구조의 장점은 위 표의 소유·전문 해석·생활 적용이며, 현재의 순환 확장은 신규 고정 역할로 대체한다. mock 검사는 구성을 확인할 뿐 점수 4점 달성을 입증하지 않는다. 실제 과거·현재·신규 LLM 문장 표본 및 다국어 의미 품질은 실호출 승인이 없어 미검증이다.

결과 UI는 실제 React 컴포넌트와 CSS에 가상 저장 결과를 넣어 360/390/430px 및 1280px에서 검수했다. 요약 선행·14장 목차·장 이동·새로고침 후 읽던 위치·등급 선택·가격 표시를 확인했고 가로 넘침은 없었다. 전체 Next 앱 로그인·결제 화면의 실연동 검수는 하지 않았다. 공개 URL 추가/삭제와 canonical·robots 정책 변경은 없고, 안내 변경에 따른 sitemap signature만 정본 생성기로 동기화한다.
