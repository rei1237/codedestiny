import FeatureLandingPage from "../../components/FeatureLandingPage";
import { withUniqueRouteMetadata } from "../../../lib/generate-page-metadata";

/* 2026-12-23: 애니멀 토템은 /ggulggul/?action=openAnimalTotemModal 로만 열려 고유 주소가 없었다.
   이 라우트가 소개 랜딩이고, 실행 버튼은 FeatureLandingPage 의 runHref 가 /ggulggul/?action= 으로 잡는다.
   본문의 사실 근거: content/product-details/animal-totem-basic·animal-totem-deep 원고,
   js/animal-totem-experience.js. 가격·이용 조건은 적지 않는다(선택 화면과 결제창이 보여 준다). */

const ART = "/images/feature-details/animal-totem-hero-v2.webp";
const OG = "/feature-details/assets/animal-totem-og.webp";

const VALUE_SECTIONS = [
  {
    title: "지금 마음을 동물의 상징으로 비춰 봐요",
    body:
      "애니멀 토템 리딩은 카드에 담긴 수호 동물의 상징을 빌려 지금의 마음을 차분히 들여다보는 시간이에요. 동물마다 본질과 속삭임, 그림자와 확언이 정해져 있어서, 막연한 감정을 한 걸음 떨어져 바라볼 수 있게 도와줘요.",
  },
  {
    title: "질문은 짧게, 없어도 괜찮아요",
    body:
      "고민을 300자 안쪽으로 적거나, 질문이 떠오르지 않으면 ‘지금 마음 상태로 봐 주세요’를 골라 바로 시작할 수 있어요. 질문이 구체적일수록 결과 편지가 그 고민에 더 가깝게 맞춰져요.",
  },
  {
    title: "세 가지 읽기 방식 가운데 하나를 골라요",
    body:
      "‘달빛 한 장’은 동물 한 마리와 실천 다섯 가지로 오늘의 마음을 가볍게 정리해요. ‘숲의 세 길’은 과거의 상처, 현재의 에너지, 통합의 방향 세 자리에 동물을 한 마리씩 놓고 카드마다 실천 세 가지를 붙여요. ‘별자리 다섯 동물’은 이성, 감정, 그림자, 선물, 행동 다섯 자리를 읽고 그림자와 선물이 어떻게 이어지는지 통합 해설을 덧붙여요. 한 번에 한 방식만 진행해요.",
  },
  {
    title: "동물마다 일곱 겹의 안내가 있어요",
    body:
      "카드 한 장에는 본질, 속삭임, 오늘의 실천, 짧은 리추얼, 저널링 질문, 그림자, 확언이 함께 담겨 있어요. 읽고 끝나는 해석이 아니라 오늘 해 볼 작은 행동과 적어 볼 질문까지 이어지도록 짜여 있어요.",
  },
  {
    title: "결과는 한 통의 편지로 받아요",
    body:
      "결과는 여는 말, 질문에 대한 답, 실천 계획, 마무리로 이어지는 편지 한 통과 카드별 탭으로 보여 줘요. 내 질문과 동물을 잇는 문장은 AI가 쓰고, 동물마다의 기본 안내는 미리 준비된 글을 바탕으로 해요.",
  },
  {
    title: "이렇게 읽으면 도움이 돼요",
    body:
      "토템의 상징은 지금 마음을 돌아보는 거울로 쓰는 편이 좋아요. 심리 진단이나 치료를 대신하지 않고, 정해진 미래를 알려 주지도 않아요. 마음이 많이 힘들다면 가까운 사람이나 전문 상담의 도움을 함께 받아 주세요.",
  },
];

const KO = {
  title: "애니멀 토템 카드 리딩 | 수호 동물로 읽는 지금의 마음",
  h1: "애니멀 토템 리딩",
  description:
    "고민을 짧게 적거나 지금 마음 그대로 시작하세요. 한 장, 세 길, 다섯 동물 가운데 하나를 골라 수호 동물의 본질·그림자·확언과 오늘의 실천을 한 통의 편지로 받아요.",
  landingPoints: ["한 장·세 길·다섯 동물 중 선택", "동물마다 일곱 겹의 안내", "질문에 맞춘 결과 편지"],
  seoText:
    "애니멀 토템은 동물이 지닌 상징으로 지금의 마음을 비춰 보는 카드 리딩이에요. 점괘를 선고하기보다 오늘 해 볼 실천과 적어 볼 질문을 건네는 데 무게를 둬요.",
  valueGuideTitle: "애니멀 토템 리딩을 이해하는 여섯 가지",
  valueSections: VALUE_SECTIONS,
};

const SERVICE = { ...KO, ogImage: ART };

export const metadata = withUniqueRouteMetadata("/animal/totem", {
  title: KO.title,
  description: KO.description,
  openGraph: { images: [OG] },
});

export default function AnimalTotemLandingPage() {
  return <FeatureLandingPage service={SERVICE} />;
}
