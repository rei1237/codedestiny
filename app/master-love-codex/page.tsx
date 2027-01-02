import ResultSamples from "@/app/components/ResultSamples";
import type { Metadata } from "next";
import MasterLoveCodexRouteClient from "./MasterLoveCodexRouteClient";
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildServiceJsonLd,
} from "../../lib/structured-data";
import { siteSeo } from "../../lib/seo/siteSeo";
import ServiceIntroSection from "../components/ServiceIntroSection";
import ImmersiveRelatedLinks from "../components/ImmersiveRelatedLinks";
import { buildKrwOffer } from "@/lib/seo/paid-offer";

const PAGE_PATH = "/master-love-codex/";
const PAGE_TITLE = "사주 연애운·궁합 리포트 | 마스터 인연의 서";
const PAGE_DESCRIPTION =
  "왜 비슷한 연애가 반복될까요? 사주와 자미두수로 끌림·표현·갈등을 읽습니다. 나의 패턴을 보는 개인판과 두 사람을 비교하는 궁합판의 결과 예시를 확인하세요.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: ["연애운", "사주 연애", "자미두수 부부궁", "연애 전략서", "궁합", "사주 궁합", "자미두수 궁합", "재회운", "결혼운", "프리미엄 연애 상담"],
  alternates: {
    canonical: `${siteSeo.siteUrl}${PAGE_PATH}`,
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: `${siteSeo.siteUrl}${PAGE_PATH}`,
    siteName: siteSeo.brandName,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [{ url: `${siteSeo.siteUrl}/feature-details/assets/master-love-codex-og.webp`, width: 1200, height: 630, alt: "마스터 인연의 서" }],
  },
  twitter: {
    card: siteSeo.twitterCard,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [`${siteSeo.siteUrl}/feature-details/assets/master-love-codex-og.webp`],
  },
};

const chapterOutline = [
  "제1장 운명의 문 — 당신이라는 사람",
  "제2장 타고난 연애 기질 — 일간과 십성이 말하는 것",
  "제3장 부부궁이 말하는 배우자상",
  "제4장 끌림의 원리 — 오행과 조후",
  "제5장 애착과 표현 방식",
  "제6장 마음의 방어기제",
  "제7장 인연이 열리는 자리 — 천이궁의 지도",
  "제8장 썸에서 연애로 넘어가는 조건",
  "제9장 고백과 타이밍",
  "제10장 관계의 온도 곡선",
  "제11장 갈등의 뿌리 — 형충파해가 건드리는 자리",
  "제12장 화해와 회복의 언어",
  "제13장 질투·집착·거리두기",
  "제14장 친밀감과 두 사람의 리듬",
  "제15장 이별의 패턴과 재회의 문",
  "제16장 결혼운과 장기 동행",
  "제17장 사주 × 자미두수 교차검증",
  "제18장 연애 DNA 프로필",
  "제19장 앞으로 3년, 인연의 흐름",
  "제20장 연애 고수의 마지막 편지",
];

const compatChapterOutline = [
  "제1장 마주 선 두 사람 — 첫인상의 궁합",
  "제2장 당신이라는 사람 — 관계 속의 나",
  "제3장 상대라는 사람 — 그 사람의 결",
  "제4장 무엇이 서로를 끌었나",
  "제5장 일간의 관계 — 두 기둥이 만나는 방식",
  "제6장 십성 상호작용 — 서로가 맡는 역할",
  "제7장 서로를 채우는 자리 — 용신과 보완",
  "제8장 지지의 합충형파해 — 리듬이 부딪치는 지점",
  "제9장 두 명반의 상호 배치",
  "제10장 부처궁 교차 비교 — 서로가 그리는 배우자상",
  "제11장 살성이 앉는 자리 — 어디서 서로를 긁는가",
  "제12장 사화의 교환 — 어디서 서로를 키우는가",
  "제13장 관계의 온도 곡선 — 두 사람의 시간축",
  "제14장 갈등의 뿌리 — 같은 다툼이 반복되는 이유",
  "제15장 상대에게 닿는 말 — 화해의 언어",
  "제16장 지속 가능성과 결혼운",
  "제17장 사주와 자미두수 — 합치점과 차이점",
  "제18장 관계 DNA 프로필",
  "제19장 앞으로 3년의 관계 흐름",
  "제20장 두 사람에게 보내는 마지막 편지",
];

const masterLoveCodexFaqItems = [
  {
    question: "마스터 인연의 서는 기존 연애 비책 상담과 무엇이 다른가요?",
    answer:
      "기존 연애 비책 상담이 사주 명식만으로 지금의 연애 흐름을 읽어 준다면, 마스터 인연의 서는 사주와 자미두수 명반을 함께 펼쳐 두고 스무 장에 걸쳐 관계 전체를 다룹니다. 두 체계가 같은 말을 하는 지점은 더 뚜렷한 성향으로, 엇갈리는 지점은 그 이유까지 설명해 드립니다. 분량과 깊이가 다른 상위 등급 상담입니다.",
  },
  {
    question: "어떤 정보가 필요한가요?",
    answer:
      "생년월일과 태어난 시각, 성별, 양력·음력 구분이 필요합니다. 프로필 카드를 만들어 두셨다면 자동으로 채워집니다. 태어난 시각을 모르셔도 진행할 수 있으며, 이 경우 시주를 제외하고 읽습니다. 큰 흐름은 그대로지만 하루 단위의 세밀한 해석은 다소 흐려집니다.",
  },
  {
    question: "상대방의 생년월일도 필요한가요?",
    answer:
      "선택입니다. 넣지 않으시면 당신 한 사람의 연애를 읽는 개인판 스무 장으로 진행됩니다. 상대의 생년월일을 넣으시면 두 사람의 명식과 명반 네 장을 겹쳐 관계를 읽는 궁합판 스무 장으로 바뀝니다. 개인판과 궁합판은 가격이 다르며, 입력 화면에서 상대 정보를 넣거나 지우는 즉시 결제 금액이 함께 바뀌어 표시됩니다.",
  },
  {
    question: "궁합판은 개인판과 어떻게 다른가요?",
    answer:
      "개인판이 '나는 사랑에서 어떤 사람인가'를 읽는다면, 궁합판은 '이 두 사람이 함께 있을 때 무엇이 벌어지는가'를 읽습니다. 두 일간의 상생상극과 천간합·충, 십성이 서로에게 맡기는 역할, 서로의 용신을 채우는지 여부, 네 기둥 지지의 합충형파해를 보고, 이어서 두 명반을 겹쳐 상대의 명궁이 내 어느 궁에 떨어지는지·두 부부궁이 무엇을 다르게 그리는지·살성과 사화가 상대의 어느 자리에 앉는지를 읽습니다. 마지막에는 두 체계가 같은 결론으로 모이는 지점과 엇갈리는 지점을 나란히 제시합니다.",
  },
  {
    question: "상대의 정보는 저장되나요?",
    answer:
      "상대의 생년 정보는 이 리딩을 만들고 나중에 다시 열람하는 데만 쓰입니다. 당신의 프로필 카드에 상대가 자동으로 추가되지 않으며, 상대 계정이 만들어지지도 않습니다. 상대의 출생 시각을 모르시면 비워 두셔도 됩니다. 그 경우 상대의 명반은 정오 기준으로 세우고, 시각에 민감한 해석은 그만큼 조심해서 씁니다.",
  },
  {
    question: "결과는 다시 볼 수 있나요?",
    answer:
      "네. 완성된 인연의 서는 계정에 보관되어 재결제 없이 다시 열람할 수 있습니다. 생성 도중 창을 닫으셔도 그때까지 쓰인 장은 그대로 보관되며, 다시 들어오시면 이어서 완성할 수 있습니다. PDF로 내려받아 소장하실 수도 있습니다.",
  },
  {
    question: "이용권으로 볼 수 있나요?",
    answer:
      "패밀리 꿀단지 이용권으로는 추가 결제 없이 볼 수 있습니다. 그 외 등급은 이용권 커버 한도를 넘는 금액이라 단건 결제 또는 월정석으로 이용하실 수 있으며, 결제 화면에서 두 방법을 함께 확인하실 수 있습니다.",
  },
  {
    question: "결과를 그대로 믿어도 되나요?",
    answer:
      "명식과 명반은 타고난 성향과 시기의 흐름을 보여 주는 지도일 뿐, 정해진 결말이 아닙니다. 이 책도 단정하는 대신 경향과 조건으로 서술합니다. 결혼이나 이별처럼 무게가 큰 결정은 이 한 권으로 정하기보다 실제 대화와 시간을 함께 쌓으며 확인하시길 권합니다.",
  },
];

const masterLoveCodexJsonLd = [
  buildServiceJsonLd({
    name: "마스터 인연의 서",
    description: PAGE_DESCRIPTION,
    path: PAGE_PATH,
    serviceType: "사주·자미두수 융합 프리미엄 연애 상담",
    // 🔴 가격은 서버 가격표에서 푼다(lib/seo/paid-offer.ts). 못 풀면 null 이라 offers 가 빠진다.
    //    통화는 언제나 KRW — 이니시스 해외카드 특약은 승인·정산이 모두 원화다.
    //    이 페이지의 정가 상품은 단독판이다. 궁합판(master-love-codex-compat)은 별도 결제라
    //    한 Offer 에 두 가격을 섞지 않는다.
    offer: buildKrwOffer("master-love-codex", PAGE_PATH),
  }),
  buildFaqPageJsonLd(masterLoveCodexFaqItems),
  buildBreadcrumbJsonLd([
    { name: "홈", path: "/" },
    { name: "마스터 인연의 서", path: PAGE_PATH },
  ]),
];

export default function MasterLoveCodexPageRoute() {
  return (
    // 코덱스 잉크를 페이지 배경으로 깔아 랜딩과 아래 소개 섹션 사이에 이음매가 보이지 않게 한다.
    // 이 소개 섹션은 배포 게이트(서버 렌더 1,800자) 때문에 반드시 남아 있어야 하며,
    // 몰입 단계에서는 CodexShell 이 fixed 로 그 위를 덮는다.
    <div className="min-h-[100svh] bg-[#0a0818]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(masterLoveCodexJsonLd) }}
      />
      <MasterLoveCodexRouteClient />
      <ResultSamples ids={["codex"]}/>
      <ServiceIntroSection label="마스터 인연의 서 안내" service="master-love-codex">
        <h1><span suppressHydrationWarning data-cd-copy="intro.master-love-codex.title">사주와 자미두수로 읽는 연애 리포트</span>사람은 바뀌는데, 연애의 고민은 왜 비슷할까?</h1>
        <p suppressHydrationWarning data-cd-copy="intro.master-love-codex.lead">
          마스터 인연의 서는 Code Destiny가 제공하는 최상위 프리미엄 상담입니다. 사주 명식(일간과
          십성, 오행의 균형과 조후, 대운과 세운의 흐름)과 자미두수 명반(명궁·부부궁·복덕궁을 비롯한
          열두 궁과 생년사화, 삼방사정)을 한자리에 펼쳐 두고, 두 체계를 서로 맞춰 가며 당신이 사랑에서
          반복하는 방식을 스무 장에 걸쳐 읽어 내려갑니다. 짧은 요약이나 몇 줄의 총평이 아니라,
          한 권의 책처럼 이어지는 상담입니다. 타고난 연애 기질을 먼저 짚고, 끌림과 갈등이 되풀이되는 자리와 관계가 움직이는 시기, 지금 해 볼 선택까지 20개 챕터에 차례로 담습니다.
        </p>
        <p suppressHydrationWarning data-cd-copy="intro.master-love-codex.masters">
          이야기를 들려주는 사람은 연애 고수 서한비입니다. 신비의 도서관에서 당신을 맞이한 뒤, 아직 아무도
          읽지 않은 당신의 책을 한 장씩 펼쳐 보여 줍니다. 결과 화면을 훑는 것이 아니라 누군가가 곁에서
          읽어 주는 흐름이라, 처음부터 끝까지 하나의 이야기로 이어집니다.
        </p>
        <h2 suppressHydrationWarning data-cd-copy="intro.master-love-codex.why">왜 사주와 자미두수를 함께 보나요</h2>
        <p suppressHydrationWarning data-cd-copy="intro.master-love-codex.method">
          두 체계는 서로 다른 언어로 같은 사람을 설명합니다. 사주는 태어난 순간의 기운의 배합으로
          기질과 시기의 흐름을 읽고, 자미두수는 열두 궁에 별을 앉혀 삶의 영역별 형세를 봅니다. 한쪽만
          보면 놓치는 자리가 생깁니다. 예를 들어 사주에서는 표현이 적은 기질로 읽히는데 명반의 부부궁이
          밝게 서 있는 경우가 있습니다. 이때 어느 한쪽을 틀렸다고 하지 않고, 왜 그런 차이가 생기는지를
          성장 환경과 현재 지나는 운의 흐름으로 함께 설명합니다. 제17장 교차검증은 이 대조를 위해
          따로 마련한 장입니다.
        </p>
        <h2 suppressHydrationWarning data-cd-copy="intro.master-love-codex.chapters">스무 장의 구성</h2>
        <p suppressHydrationWarning data-cd-copy="intro.master-love-codex.structure">
          이 책은 타고난 기질에서 시작해 끌림, 관계의 전개, 갈등과 회복, 이별과 재회, 결혼과 장기 동행을
          지나 마지막 편지로 닫힙니다. 각 장은 근거를 먼저 밝히고, 그 근거가 실제 관계에서 어떤 장면으로
          나타나는지 보여 준 뒤, 오늘부터 해 볼 수 있는 조언으로 마무리합니다.
        </p>
        <ul>
          {chapterOutline.map((chapter) => (
            <li key={chapter}>{chapter}</li>
          ))}
        </ul>
        <h2 suppressHydrationWarning data-cd-copy="intro.master-love-codex.versions">혼자 읽는 스무 장, 둘을 읽는 스무 장</h2>
        <p>
          마스터 인연의 서는 두 가지로 펼칠 수 있습니다. 상대의 생년월일을 넣지 않으면 위의 개인판
          스무 장으로 당신의 연애를 읽습니다. 상대의 생년월일을 넣으면 두 사람의 명식과 명반 네 장을
          한자리에 놓고 관계를 읽는 궁합판 스무 장으로 바뀝니다. 입력 화면에서 상대 정보를 넣거나
          지우는 즉시 결제 금액이 함께 바뀌어 표시되므로, 모르는 채 다른 상품으로 넘어가는 일은
          없습니다. 상대의 출생 시각은 몰라도 되며, 그 경우 상대의 명반은 정오 기준으로 세웁니다.
        </p>
        <p suppressHydrationWarning data-cd-copy="intro.master-love-codex.match">
          궁합판은 사주 쪽에서 두 일간의 상생상극과 천간합·충, 십성이 서로에게 맡기는 역할, 서로의
          보완 축(용신)을 채워 주는지, 네 기둥 지지가 어디에서 육합·반합으로 묶이고 어디에서
          충·형·파·해로 부딪치는지를 봅니다. 자미두수 쪽에서는 상대의 명궁이 내 명반의 어느 궁에
          떨어지는지, 두 부처궁이 서로 다른 배우자상을 그리고 있는지, 살성과 화기가 상대의 어느 자리에
          앉는지, 화록·화권·화과가 어디에서 서로를 키우는지를 읽습니다. 마지막 막에서는 두 체계가 같은
          결론으로 모이는 지점(합치점)과 다르게 읽히는 지점(차이점)을 한쪽으로 덮지 않고 나란히
          보여 드립니다.
        </p>
        <p suppressHydrationWarning data-cd-copy="intro.master-love-codex.approach">
          궁합판은 상대를 심판하는 책이 아닙니다. 이 책을 읽는 사람은 당신 한 명이므로, 상대의 결을
          설명한 뒤에는 늘 당신이 취할 수 있는 행동으로 옮겨 씁니다. 불리하게 읽히는 지점이 나와도
          헤어짐을 권하거나 관계의 결말을 단정하지 않고, 어떤 조건에서 그 지점이 문제가 되고 어떤
          대응으로 덜 수 있는지를 함께 적습니다.
        </p>
        <h3 suppressHydrationWarning data-cd-copy="intro.master-love-codex.contents">궁합판 스무 장의 구성</h3>
        <ul>
          {compatChapterOutline.map((chapter) => (
            <li key={chapter}>{chapter}</li>
          ))}
        </ul>
        <h2 suppressHydrationWarning data-cd-copy="intro.master-love-codex.recommended">이런 순간에 특히 도움이 됩니다</h2>
        <ul>
          <li suppressHydrationWarning data-cd-copy="intro.master-love-codex.patterns">
            사람은 바뀌는데 관계의 결말이 늘 비슷하게 흘러갈 때 — 반복되는 자리가 어디인지 명식과
            명반의 근거로 짚어 드립니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.master-love-codex.love">
            상대의 마음보다 내 마음이 먼저 헷갈릴 때 — 확인하고 싶은 마음과 물러서고 싶은 마음이
            언제 켜지는지 살펴봅니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.master-love-codex.conflict">
            매번 같은 지점에서 다투고 같은 방식으로 풀리지 않을 때 — 표면의 주제가 아니라 그 아래에
            깔린 진짜 쟁점을 드러냅니다.
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.master-love-codex.wedding">
            결혼이나 장기적인 동행을 앞두고 스스로가 감당할 수 있는 관계의 모양을 확인하고 싶을 때
            도움이 됩니다.
          </li>
        </ul>
        <h2 suppressHydrationWarning data-cd-copy="intro.master-love-codex.steps">진행 방식</h2>
        <ol>
          <li>도서관에 입장해 프롤로그를 읽습니다. 프롤로그는 무료이며 언제든 건너뛸 수 있습니다.</li>
          <li suppressHydrationWarning data-cd-copy="intro.master-love-codex.birth">
            생년월일과 태어난 시각을 입력합니다. 프로필 카드가 있으면 자동으로 채워집니다.
            상대와의 궁합으로 읽고 싶으시면 이 화면에서 상대의 생년월일을 함께 넣습니다(선택).
          </li>
          <li suppressHydrationWarning data-cd-copy="intro.master-love-codex.analyze">입력한 정보로 사주 명식과 자미두수 명반을 세운 뒤, 스무 장을 순서대로 씁니다.</li>
          <li>완성된 인연의 서는 계정에 보관되며, 언제든 다시 열람하거나 PDF로 내려받을 수 있습니다.</li>
        </ol>
        <p>
          책이 쓰이는 동안 창을 닫아도 괜찮습니다. 완성된 장은 남아 있고, 다시 들어오면 남은 장부터
          이어 씁니다. 한 번에 다 읽지 않아도 되니, 목차에서 원하는 장으로 바로 건너뛰어 보세요.
        </p>
        <h2 suppressHydrationWarning data-cd-copy="intro.master-love-codex.faq">자주 묻는 질문</h2>
        {masterLoveCodexFaqItems.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </ServiceIntroSection>
      <ImmersiveRelatedLinks fromPath="/master-love-codex" />
    </div>
  );
}
