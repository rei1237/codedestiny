import FeatureLandingPage from "../../components/FeatureLandingPage";
import { withUniqueRouteMetadata } from "../../../lib/generate-page-metadata";

/* 2026-12-23: 지오맨시는 /ggulggul/?action=openGeomancyOracle 로만 열려 고유 주소가 없었다.
   이 라우트가 소개 랜딩이고, 실행 버튼은 FeatureLandingPage 의 runHref 가 /ggulggul/?action= 으로 잡는다.
   본문의 사실 근거: content/product-details/geomancy-oracle 원고. 저장 여부는 원고끼리 엇갈려 적지 않는다.
   가격·이용 조건은 적지 않는다(결제창이 보여 준다). */

const ART = "/images/feature-details/geomancy-oracle-hero-v2.webp";
const OG = "/feature-details/assets/geomancy-oracle-og.webp";

const VALUE_SECTIONS = [
  {
    title: "지오맨시는 흙 위에 찍은 점으로 묻는 점법이에요",
    body:
      "지오맨시는 흙이나 모래 위에 점을 찍고, 그 수가 홀수인지 짝수인지로 열여섯 가지 형상을 만들어 읽는 오래된 점법이에요. 이 서비스는 그 과정을 화면 안에서 대신 진행하고, 만들어진 형상을 AI가 질문에 맞춰 풀어 줘요.",
  },
  {
    title: "로그인하고 질문을 적어요",
    body:
      "로그인한 뒤 고민을 두 글자 이상 적어요. 질문이 길면 앞의 500자까지 해석에 써요. 무엇을 결정하려는지, 어떤 조건이 걸려 있는지를 함께 적으면 풀이가 더 구체적이에요.",
  },
  {
    title: "열여섯 줄의 점이 방패 차트가 돼요",
    body:
      "서비스가 점 열여섯 줄을 만들고 홀짝으로 형상을 세워요. 어머니 넷, 딸 넷, 조카 넷, 증인 둘을 거쳐 마지막 재판관까지 열다섯 자리가 방패 모양의 차트로 채워져요. 차트가 어떤 순서로 세워졌는지 화면에서 바로 볼 수 있어요.",
  },
  {
    title: "원인·흐름·신탁 세 형상으로 읽어요",
    body:
      "해석은 차트에서 뽑은 원인, 흐름, 신탁 세 형상과 내 질문만을 근거로 해요. 생년월일로 명식을 계산하거나 타로를 섞지 않아요. 세 형상이 서로 어떻게 이어지는지를 따라가며 지금 선택에 걸린 조건을 정리해요.",
  },
  {
    title: "일곱 부분으로 나눠 받아요",
    body:
      "결과는 종합 해석, 핵심 판단, 에너지의 흐름, 주의점과 선택의 대안, 선택을 다시 살필 신호, 구체적인 행동, 성찰과 마무리 일곱 부분이에요. 7일, 21일, 40일에 무엇을 확인하면 내 결정을 유지하거나 바꿀 수 있을지 짚어 드려요. 부분이 완성되는 대로 차례로 나타나고, 목차를 눌러 원하는 부분으로 바로 옮겨 갈 수 있어요.",
  },
  {
    title: "이렇게 읽으면 도움이 돼요",
    body:
      "지오맨시 해석은 미래의 결과나 수익, 관계의 성사를 보장하지 않아요. 건강, 법률, 투자처럼 전문 판단이 필요한 일은 그 분야의 도움을 받아 주세요. 다른 질문을 묻고 싶다면 새로 요청해요. 이용 조건은 결제 화면에서 먼저 확인할 수 있어요.",
  },
];

const KO = {
  title: "지오맨시 흙점 | 16형상 방패 차트로 읽는 선택의 조건",
  h1: "지오맨시 흙점 AI 해석",
  description:
    "질문을 적으면 점 열여섯 줄이 홀짝으로 형상이 되고 열다섯 자리 방패 차트가 세워져요. 원인·흐름·신탁 세 형상으로 지금 선택에 걸린 조건을 일곱 부분으로 풀어 줘요.",
  landingPoints: ["16형상으로 세우는 방패 차트", "원인·흐름·신탁 세 형상 해석", "선택을 유지하거나 바꿀 신호"],
  seoText:
    "지오맨시는 흙 위의 점을 홀짝으로 읽어 열여섯 형상을 세우는 서양의 전통 점법이에요. 이 서비스는 차트를 직접 세운 뒤 세 형상과 질문만을 근거로 지금의 선택을 정리해요.",
  valueGuideTitle: "지오맨시 흙점을 이해하는 여섯 가지",
  valueSections: VALUE_SECTIONS,
};

const SERVICE = { ...KO, ogImage: ART };

export const metadata = withUniqueRouteMetadata("/oracle/geomancy", {
  title: KO.title,
  description: KO.description,
  openGraph: { images: [OG] },
});

export default function GeomancyOracleLandingPage() {
  return <FeatureLandingPage service={SERVICE} />;
}
