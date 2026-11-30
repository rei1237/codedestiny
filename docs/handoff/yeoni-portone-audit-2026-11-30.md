---
status: in-progress
updated: 2026-11-30
next: 출금 없는 V2 카드 검수 상점과 허용된 Atlas 읽기 경로가 확보되면 격리 승인·취소와 백업 확인부터 재개한다.
---

## 첫 행동과 현재 상태

`D:/Development/code-destiny`에서 `git fetch origin` 후 `git show origin/main:docs/yeoni-beauty/IMPLEMENTATION_STATUS.md`를 읽는다. 공유 체크아웃에서 다른 세션이 수정 중이면 정본의 절차로 별도 작업트리를 만든다. 문서 검증의 원격 기준은 `01124de4db5570491454e0b7c2b0d0151a954477`다. 이전 Toss 번들 한도 실패는 이 기준의 [main CI](https://github.com/rei1237/codedestiny/actions/runs/46321579657)에서 해소됐다.

## Astra 인수인계 확인

- 이번 확인 내용은 `D:/Development/code-destiny/.tmp/worktrees/yeoni-astra-sale-20261130-102742`에 있다. 원격 반영 전에는 이 작업트리의 상태와 최근 문서 커밋을 먼저 확인한다. `npm run qa:yeoni-beauty` 48개와 문서 `npm run check:fast`가 통과했다.
- 인수인계 이후 기준 `a2ac4102d4f79c802edc45c510bb586ccbd00f18`에서 연이 가격 20,000원, `saleTerms: null`, 초안 정책 및 판매 비활성을 확인했다. 운영 Pages·Worker는 `29c6779a4d`이며 상품 화면이 판매 대기를 표시한다. 스테이징 Pages·Worker는 `0d073d8d03`이고 상품 경로는 404다.
- 포트원 테스트 이력을 새로 조회해 현재 스테이징 카드 채널과 일치하는 33건이 모두 `INICIS_V2 / TEST`임을 다시 확인했다. 출금 없는 V2 카드 검수 상점의 채널·조회와 전액 취소 API·격리 웹훅 접근이 필요하다. 신규 승인·취소는 미검증이다.
- Astra가 Atlas 관리 API에서 `403 IP_ADDRESS_NOT_ON_ACCESS_LIST`를 재현했다. 현재 키의 역할을 높이기 전에 허용된 접속 경로에서 프로젝트 `Project Read Only`로 보관 정책과 만료일을 확인한다. 삭제 반영은 담당자가 마련한 격리 복원본과 최신 삭제·탈퇴·환급 기록의 읽기 접근을 사용한다.
- main `a2ac4102d4`의 공식 CI는 결제 인벤토리에서 `neo-education-career`가 빠져 실패했다. 수선이 포함된 `4cf77e4858` 위로 문서 커밋을 옮겼으며 해당 CI 결과가 확정되기 전까지 로컬 커밋을 보존한다. [실패 검사](https://github.com/rei1237/codedestiny/actions/runs/46331665923) · [수선 커밋 CI](https://github.com/rei1237/codedestiny/actions/runs/46335084321)

## 승인 범위와 주의점

2026-11-30 요청은 공개 판매 비활성 유지, 실제 청구 없는 PortOne 테스트 승인·취소, 큐·재시도 계측, 운영 DB 및 Atlas 백업의 읽기 확인이다. 스테이징 카드의 `INICIS_V2 / TEST`는 실제 출금이 가능하다. PortOne 테스트 상점의 무과금 V2 카드 채널과 조회·취소·검수 웹훅 설정만 필요하다. Atlas 관리 API는 `IP_ADDRESS_NOT_ON_ACCESS_LIST`를 반환했으며 백업 정책 확인에는 `Project Read Only`와 허용된 접속 경로를 사용한다. 운영 결제·DB 쓰기·복원 실행·운영 배포·신규 판매는 별도 운영 승인 범위다.

## 남은 단계

- [x] 격리 승인·결과 저장·재열람·취소, 실제 60초 재시도 대기, 운영 TTL 메타데이터 확인
- [x] 삭제 전 가상 스냅샷에 삭제·탈퇴 내역을 다시 적용하고 최신 환급 증빙을 대조해 원문 제거와 접근 차단 확인
- [ ] 안전한 채널·격리된 웹훅·검수 DB를 확인한 뒤 실제 테스트 주문의 승인·전액 취소를 재조회
- [ ] 배포된 테스트 큐·승인된 생성 환경에서 시나리오별 제공 시간을 측정
- [ ] Atlas 백업 정책과 스냅샷 보관·시점 복구 기간을 읽고 삭제 이력을 포함한 격리 복원을 확인
- [ ] 승인·취소·복원 증거, 운영 제공 시간과 정책 버전을 확인하고 신규 판매 전 조건을 갱신
