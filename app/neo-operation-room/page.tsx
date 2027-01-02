import ResultSamples from '@/app/components/ResultSamples';
import type { Metadata } from "next";
import NeoOperationRoomClient from "./NeoOperationRoomClient";
import ImmersiveRelatedLinks from "../components/ImmersiveRelatedLinks";
import ServiceIntroSection from "../components/ServiceIntroSection";
import { pageOpenGraph } from "../../lib/seo/page-open-graph";

const PAGE_URL = "https://code-destiny.com/neo-operation-room";

export const metadata: Metadata = {
  title: "네오의 팩폭 전략실 | 꿀꿀 운세",
  description: "위로보다 진단, 감정보다 기준. 네오가 막힌 흐름을 읽고 반복된 선택을 현실적인 행동 전략으로 정리한다.",
  referrer: "no-referrer",
  // 2026-08-24 에 색인 대상으로 되돌렸다(본문을 서버에서 렌더하도록 고친 뒤). robots 를
  // 비워 두면 app/layout.js 기본값 index,follow 가 내려오고, 엣지의 noindex 헤더도 같은
  // 커밋에서 걷었다. 🔴 canonical 은 그대로 둔다 — 비우면 홈 canonical 이 내려와 이 라우트가
  // 홈의 중복으로 접힌다.
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: pageOpenGraph(PAGE_URL),
};

export default function NeoOperationRoomRoute() {
  return (
    <>
      <link rel="preload" as="image" href="/neo-operation-room/strategy-room-v1-960.webp" media="(max-width: 720px)" fetchPriority="high" />
      <NeoOperationRoomClient />
      {/* 상담 화면은 클라이언트에서만 그려져 크롤러에게는 사실상 빈 페이지였다. 아래 안내는
          서버에서 렌더한다. 네 가지 방식의 입력값과 계산 항목은
          src/features/neo-war-room/data/method-registry.ts 의 neoWarRoomMethodRegistry 를 따랐다.
          🔴 이 섹션에 H1 을 두지 말 것 — 페이지의 H1 은 클라이언트가 이미 소유하고 있다.
          2026-08-30: sr-only 였던 본문을 ServiceIntroSection 으로 가시화했다(성장 계획 1-D) — 본문 전체를
          숨긴 형태는 Google 의 Hidden text 정책 소지가 있고 AdSense 검수자에게도 보이지 않는다. 배치는 앱 아래. */}
      <ResultSamples ids={['neo']}/>
      <ServiceIntroSection label="네오의 팩폭 전략실 안내" service="neo-operation-room">
        <h2 suppressHydrationWarning data-cd-copy="intro.neo-operation-room.title">네오의 팩폭 전략실 — 위로 대신 진단으로 여는 상담</h2>
        <p suppressHydrationWarning data-cd-copy="intro.neo-operation-room.lead">
          운세를 보고 나서 마음은 풀렸는데 상황은 그대로인 경우가 많습니다. 작전실은 그 지점을 바꾸려고
          만들었습니다. 좋게 말해 주는 대신 지금 어디가 새고 있는지를 먼저 짚고, 반복된 선택을 현실에서
          집행할 수 있는 행동 전략으로 옮깁니다.
        </p>
        <h3 suppressHydrationWarning data-cd-copy="intro.neo-operation-room.methods">네 가지 방식과 각각이 계산하는 것</h3>
        <ul>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.saju">
            사주 — 생년월일과 성별, 출생시간을 받아 사주 팔자, 일간, 오행 분포, 십성 분포, 대운, 세운을
            계산합니다. 타고난 기질과 지금 반복하는 선택이 어긋나는 지점을 중심으로 현실 점검 질문을 만듭니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.ziwei">
            자미두수 — 같은 입력으로 명궁과 신궁, 열두 궁, 주요 별, 대운, 연운을 세웁니다. 명궁과 신궁이
            가리키는 방향에서 벗어난 습관과 선택 패턴을 묻습니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.vedic">
            베다점 — 생년월일과 성별, 출생시간에 시간대를 더해 라그나, 달, 태양, 행성, 하우스, 다샤, 트랜짓,
            요가를 계산합니다. 지금의 다샤와 행성 압력이 실제 선택에서 어떻게 새고 있는지 확인합니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.astro">
            점성술 — 시간대를 포함한 입력으로 태양, 달, 상승궁, 행성, 하우스, 애스펙트와 타이밍 흐름을 봅니다.
            행성 각도가 가리키는 감정 반응과 현실 선택 사이의 간극을 묻습니다.
          </li>
        </ul>
        <h3 suppressHydrationWarning data-cd-copy="intro.neo-operation-room.calculation">계산과 해석의 역할이 나뉘어 있습니다</h3>
        <p suppressHydrationWarning data-cd-copy="intro.neo-operation-room.reading">
          네 방식 모두 명식과 차트 계산은 서비스 내부의 결정론적 엔진이 맡고, 그 요약값만 해석 단계로
          넘어갑니다. 계산이 매번 흔들리지 않도록 하기 위해서이며, 시간대가 필요한 방식은 입력이 부족하면
          생성을 시작하기 전에 막습니다. 결과 화면에는 방식별 근거가 함께 붙어 어떤 값에서 나온 문장인지
          되짚을 수 있습니다.
        </p>
        <h3 suppressHydrationWarning data-cd-copy="intro.neo-operation-room.steps">상담이 진행되는 순서</h3>
        <ul>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.select">
            방식 고르기 — 사주, 자미두수, 베다점, 점성술 중 하나를 고릅니다. 네 가지 모두 실전 연결 상태이며,
            같은 질문이라도 어느 좌표계로 보느냐에 따라 짚는 지점이 달라집니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.birth">
            좌표 입력 — 생년월일과 성별, 출생시간을 넣습니다. 베다점과 점성술은 시간대까지 필요하며, 입력이
            부족하면 생성이 시작되지 않고 그 자리에서 막힙니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.ask">
            질문 쓰기 — 지금 걸려 있는 상황을 직접 씁니다. 너무 짧은 질문은 받지 않습니다. 무엇을 물었는지가
            분명할수록 되돌아오는 진단도 구체적입니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.briefing">
            브리핑 받기 — 계산된 명식과 차트 요약을 근거로 현재 상태 진단, 어긋난 지점, 실행 전략이 정리돼
            나옵니다. 결과에는 어떤 값에서 나온 문장인지 방식별 근거가 함께 붙습니다.
          </li>
        </ul>
        <h3>미리 알아 두면 좋은 것</h3>
        <p>
          출생시간을 모르면 사주와 자미두수는 시간 모름 상태로도 진행할 수 있지만, 시지와 시간 관련 해석은
          비게 됩니다. 베다점과 점성술은 상승궁 계산에 출생시간이 직접 들어가므로 시간이 없으면 정합성이
          떨어집니다. 정확한 시간을 아는 편이 결과의 밀도를 가장 크게 바꿉니다.
        </p>
        <h3 suppressHydrationWarning data-cd-copy="intro.neo-operation-room.recommended">어떤 사람에게 맞는가</h3>
        <ul>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.options">같은 고민을 여러 곳에서 보았는데 매번 비슷한 위로만 돌아왔을 때</li>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.clarity">선택지는 이미 알고 있고 무엇을 놓치고 있는지가 궁금할 때</li>
          <li suppressHydrationWarning data-cd-copy="intro.neo-operation-room.delayed">결정을 미루는 이유가 정보 부족이 아니라 반복된 습관 쪽에 가깝다고 느낄 때</li>
        </ul>
        <p>
          작전실은 직설적인 진단을 전제로 하는 유료 상담입니다. 듣기 좋은 문장을 기대한다면 맞지 않을 수
          있습니다. 전통 상징 체계를 바탕으로 한 콘텐츠이며 의료·법률·투자 판단의 근거로 쓸 수 없습니다.
        </p>
      </ServiceIntroSection>
      <ImmersiveRelatedLinks fromPath="/neo-operation-room" />
    </>
  );
}
