import SajuGuardianRouteClient from "./SajuGuardianRouteClient";
import ImmersiveRelatedLinks from "../components/ImmersiveRelatedLinks";
import ServiceIntroSection from "../components/ServiceIntroSection";

export default function SajuGuardianPage() {
  return (
    <>
      <SajuGuardianRouteClient />
      {/* 소환진 화면은 클라이언트에서만 그려져 크롤러에게는 사실상 빈 페이지였다. 아래 안내는
          서버에서 렌더해 이 리딩이 무엇을 세우는지 읽을 수 있게 한다. 좌표 세 가지와 오행 다섯 가지의
          역할은 SajuGuardianClient.tsx 의 ELEMENT_GUARDIAN_READING_DEFAULT ·
          MONTH_BRANCH_READING_DEFAULT · HOUR_BRANCH_READING_DEFAULT 정의를 따랐다.
          🔴 이 섹션에 H1 을 두지 말 것 — 페이지의 H1 은 클라이언트가 이미 소유하고 있다.
          2026-08-30: sr-only 였던 본문을 ServiceIntroSection 으로 가시화했다(성장 계획 1-D) — 본문 전체를
          숨긴 형태는 Google 의 Hidden text 정책 소지가 있고 AdSense 검수자에게도 보이지 않는다. 배치는 앱 아래. */}
      <ServiceIntroSection label="사주 가디언 소환진 안내" service="saju-guardian">
        <h2 suppressHydrationWarning data-cd-copy="intro.saju-guardian.title">사주 가디언 소환진 — 일주·월지·시지로 여는 수호 인장</h2>
        <p suppressHydrationWarning data-cd-copy="intro.saju-guardian.lead">
          사주를 본다는 것은 대개 좋고 나쁨을 듣는 일이 되기 쉽습니다. 사주 가디언은 그 방향을 뒤집어,
          명식에서 나를 지키는 쪽으로 작동하는 힘을 먼저 세웁니다. 생년월일과 생시를 입력하면 일주와 월지,
          시지 세 좌표를 잡고 그 위에 오행의 생극을 얹어 수호 인장 하나를 엽니다.
        </p>
        <h3 suppressHydrationWarning data-cd-copy="intro.saju-guardian.coordinates">세 좌표가 각각 맡는 자리</h3>
        <ul>
          <li>
            일주 — 나를 대표하는 축입니다. 천간과 지지가 중심을 지키는 결로 드러나고, 여기에서 수호 인장의
            이름과 첫 문장이 열립니다.
          </li>
          <li>
            월지 — 인장이 현실에서 힘을 얻는 배경입니다. 봄의 문이 열리는 인월과 겨울의 끝을 저장하는 축월이
            다르듯, 같은 인장이라도 어느 계절의 땅 위에 서 있는지에 따라 쓰임이 달라집니다.
          </li>
          <li>
            시지 — 하루 안에서 수호력이 깨어나는 보조 리듬입니다. 자시의 물길과 오시의 한낮이 다른 시간을
            가리키므로, 생시를 넣으면 행동 타이밍까지 함께 열립니다.
          </li>
        </ul>
        <h3 suppressHydrationWarning data-cd-copy="intro.saju-guardian.elements">오행 다섯 가지가 수호로 번역되는 방식</h3>
        <ul>
          <li>목 — 뻗어 오르는 생장력입니다. 막힌 흐름에 길을 내는 쪽으로 작동하고, 가지를 치듯 우선순위를 줄이는 일이 수호의 핵심이 됩니다.</li>
          <li>화 — 드러남과 설득의 기운입니다. 사람들 앞에서 자기 목소리를 잃지 않게 하되, 중요한 결정은 하룻밤 식힌 뒤 확정하도록 돕습니다.</li>
          <li>토 — 중심과 저장의 기운입니다. 흩어진 일을 모아 구조를 만들 때 운의 바닥이 단단해지고, 내 몫과 타인의 몫을 나누는 데서 기운이 맑아집니다.</li>
          <li>금 — 분별과 완성의 기운입니다. 흐릿한 상황에 선을 긋는 힘을 세우되, 기준이 평가처럼 들리지 않게 순서를 다듬는 것이 함께 필요합니다.</li>
          <li>수 — 통찰과 흐름의 기운입니다. 불안 속에서도 본질을 듣게 하지만, 감이 왔다면 작은 실험으로 물꼬를 터야 행동이 늦어지지 않습니다.</li>
        </ul>
        <h3 suppressHydrationWarning data-cd-copy="intro.saju-guardian.months">열두 월지가 인장에 실어 주는 배경</h3>
        <p>
          월지는 태어난 달의 지지입니다. 같은 일주라도 어느 달의 땅 위에 서 있느냐에 따라 인장이 힘을 얻는
          방식이 달라지므로, 리딩은 열두 갈래의 배경을 각각 다른 문장으로 읽습니다.
        </p>
        <ul>
          <li>인월 — 봄의 첫 문이 열려 시작과 확장이 빠릅니다. 약속의 가지를 너무 많이 뻗지 않는 것이 수호가 됩니다.</li>
          <li>묘월 — 봄의 결이 무르익어 관계 감각이 섬세합니다. 부드럽게 설득하되 경계가 흐려지지 않게 합니다.</li>
          <li>진월 — 봄에서 여름으로 넘어가는 저장의 자리라, 가능성을 현실 구조로 묶을 때 운이 붙습니다.</li>
          <li>사월 — 불의 문이 열려 표현력과 속도가 살아납니다. 빛나는 자리일수록 감정의 온도를 한 번 낮춥니다.</li>
          <li>오월 — 화기가 가장 높아 주목도와 추진력이 큽니다. 말의 힘을 아끼고 결정의 순서를 지킵니다.</li>
          <li>미월 — 열기를 땅에 저장해 돌봄과 책임의 감각이 강합니다. 내 몫을 분명히 나눌 때 맑아집니다.</li>
          <li>신월 — 금기가 열려 판단과 정리의 칼날이 섭니다. 불필요한 것을 덜어낼수록 인장이 밝아집니다.</li>
          <li>유월 — 금의 결이 맑아 완성도와 기준이 높습니다. 평가보다 제안을 먼저 건네면 관계가 풀립니다.</li>
          <li>술월 — 가을을 닫고 불씨를 저장해 책임과 신념이 깊습니다. 오래 붙든 걱정을 하나 내려놓습니다.</li>
          <li>해월 — 수기가 열려 직감과 회복의 힘이 큽니다. 서두르기보다 물길을 읽듯 순서를 봅니다.</li>
          <li>자월 — 수기가 가장 깊어 통찰과 집중이 강합니다. 생각이 깊어질수록 작은 실행으로 물꼬를 텁니다.</li>
          <li>축월 — 겨울의 끝을 저장해 인내와 축적의 힘이 있습니다. 기반을 다질수록 오래 갑니다.</li>
        </ul>
        <h3 suppressHydrationWarning data-cd-copy="intro.saju-guardian.finish">리딩이 닫히는 자리</h3>
        <p>
          명리 리딩은 읽는 순간보다 실행하는 순간에 힘이 생깁니다. 그래서 결과의 마지막은 해석이 아니라
          오늘의 개운 의식입니다. 가까이 둘 색, 정리할 기준, 소리 내어 말할 문장처럼 크기가 작고 경계가
          분명한 행동 하나를 남기고, 그 위에 이레 동안 이어 갈 수호 미션을 얹습니다.
        </p>
        <p>
          같은 오행이라도 육십갑자의 결은 서로 다릅니다. 갑자와 을축이 다르고 병오와 정미가 다르듯, 같은
          불과 같은 나무라도 드러나는 방식이 갈립니다. 이 차이를 인장의 이름과 문장으로 압축하는 것이 이
          리딩의 실제 작업입니다. 전통 상징 체계를 바탕으로 한 문화 콘텐츠이며 의료·법률·투자 판단의
          근거로 쓸 수 없습니다.
        </p>
      </ServiceIntroSection>
      <ImmersiveRelatedLinks fromPath="/saju-guardian" />
    </>
  );
}
