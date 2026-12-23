import FeatureLandingPage from "../../components/FeatureLandingPage";
import { withUniqueRouteMetadata } from "../../../lib/generate-page-metadata";

/* 2026-12-23: 이집트 신탁은 /ggulggul/?action=openKemetModal 로만 열려 고유 주소가 없었다.
   이 라우트가 소개 랜딩이고, 실행 버튼은 FeatureLandingPage 의 runHref 가 /ggulggul/?action= 으로 잡는다.
   본문의 사실 근거: content/product-details/kemet-oracle/한글-원고.md,
   lib/marketing/feature-marketing-copy.generated.json items.openKemetModal. 가격은 적지 않는다(버튼이 서버 가격을 보여 준다). */

const ART = "/images/feature-details/kemet-oracle-hero-v2.webp";
const OG = "/feature-details/assets/kemet-oracle-og.webp";

const VALUE_SECTIONS = [
  {
    title: "질문을 적고, 세 장을 직접 골라요",
    body:
      "먼저 마음에 걸린 물음을 세 글자 이상 적어요. 그다음 섞여 펼쳐진 열두 신의 카드 가운데 세 장을 손으로 직접 고릅니다. 카드는 자동으로 뽑히지 않아요. 고른 세 장은 차례대로 과거, 현재, 미래 자리에 놓여요.",
  },
  {
    title: "열두 신의 카드에는 각자의 상징이 있어요",
    body:
      "카드에는 라, 오시리스, 이시스, 호루스, 토트, 아누비스처럼 고대 이집트 신화에 나오는 신 열두 명이 한 장씩 담겨 있어요. 결과에서는 먼저 고른 카드의 신 이름과 역할을 확인하고, 그 신을 중심으로 준비된 핵심 메시지를 읽어요.",
  },
  {
    title: "같은 신도 놓인 자리에 따라 다르게 읽어요",
    body:
      "과거 자리는 지금까지 남아 있는 흔적을, 현재 자리는 지금 마주한 태도와 조건을, 미래 자리는 앞으로 돌아볼 가능성과 선택을 살펴요. 같은 카드라도 어느 자리에 놓였는지에 따라 상징이 이어지는 뜻이 달라져요.",
  },
  {
    title: "세 장을 읽은 뒤 질문으로 다시 모아요",
    body:
      "자리별 해석이 끝나면 세 신의 합으로 종합 풀이를 정리해요. 질문에 담긴 표현을 보고 사랑과 관계, 풍요와 재물, 성취와 갈등 가운데 초점을 정해 그 관점의 해석을 덧붙여요. 마지막에는 생활에서 해 볼 상징 행동인 헤카와 한 줄 메시지가 붙어요. 헤카는 의학적 처방이나 효과의 약속이 아니에요.",
  },
  {
    title: "더 묻고 싶다면 질문문을 복사해요",
    body:
      "결과에는 내 질문과 세 카드, 자리별 해석을 정리한 AI 질문문이 함께 담겨요. 복사해서 다른 AI 서비스에 붙여 넣고 이어서 물어볼 수 있어요. 질문문을 만들어 주는 것과 AI 답변을 만드는 것은 다른 일이라, 외부 AI의 답변과 이용료는 이 리딩에 들어 있지 않아요. 붙여 넣기 전에 개인 정보가 들어 있지 않은지 먼저 확인해 주세요.",
  },
  {
    title: "결과는 그 자리에서 읽어요",
    body:
      "해석은 카드와 질문 분야에 맞춰 미리 준비된 글을 조합해 만들어요. 결과는 따로 저장되지 않고, 창을 닫거나 새로 시작하면 처음으로 돌아가요. PDF나 보관함 저장은 없으니 남기고 싶은 문장은 화면에서 바로 적어 두세요. 신화의 상징을 다시 엮은 콘텐츠이며 신의 응답이나 예언이 아니고, 의료·법률·투자 판단의 근거로 쓸 수 없어요.",
  },
];

const KO = {
  title: "이집트 신탁 케멧 오라클 | 열두 신의 카드 세 장으로 읽는 질문",
  h1: "이집트 신탁 · 케멧 오라클",
  description:
    "질문을 적고 라·오시리스·이시스·호루스·토트·아누비스 등 열두 신의 카드에서 과거·현재·미래 세 장을 직접 고르세요. 자리별 해석과 세 신의 종합 풀이를 그 자리에서 읽어요.",
  landingPoints: ["열두 신의 카드에서 세 장 직접 선택", "과거·현재·미래 자리별 해석", "복사해 쓰는 AI 질문문"],
  seoText:
    "케멧 오라클은 고대 이집트 신화의 열두 신을 상징 카드로 옮긴 리딩이에요. 신의 응답이나 예언이 아니라, 신화의 상징을 빌려 지금의 질문을 차분히 정리해 보는 도구예요.",
  valueGuideTitle: "케멧 오라클을 이해하는 여섯 가지",
  valueSections: VALUE_SECTIONS,
};

const SERVICE = { ...KO, ogImage: ART };

export const metadata = withUniqueRouteMetadata("/oracle/kemet", {
  title: KO.title,
  description: KO.description,
  openGraph: { images: [OG] },
});

export default function KemetOracleLandingPage() {
  return <FeatureLandingPage service={SERVICE} />;
}
