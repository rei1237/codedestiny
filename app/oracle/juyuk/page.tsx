import FeatureLandingPage from "../../components/FeatureLandingPage";
import { withUniqueRouteMetadata } from "../../../lib/generate-page-metadata";

/* 2026-12-23: /oracle/juyuk 은 홈 셸 사본(static-shell)이라 noindex 였다. 이제 이 라우트가 소개 랜딩이고
   (scripts/static-canonical-route-map.mjs 의 source 를 "app" 으로 바꿨다), 실행 버튼은
   FeatureLandingPage 의 runHref 가 /ggulggul/?action=openJuyukModal 로 잡는다.
   본문의 사실 근거: lib/marketing/feature-marketing-copy.generated.json items.openJuyukModal,
   js/iching-engine.js. 가격은 적지 않는다(버튼이 서버 가격을 보여 준다). */

const ART = "/images/feature-details/juyuk-turtle-hero-v2.webp";
const OG = "/feature-details/assets/juyuk-turtle-og.webp";

const VALUE_SECTIONS = [
  {
    title: "주역은 변화를 64가지 모습으로 읽어요",
    body:
      "주역은 음과 양의 효 여섯 개를 쌓아 만든 64괘로 세상의 변화를 설명하는 고전이에요. 괘마다 이름과 뜻이 있어서, 지금 놓인 상황이 어떤 모습인지 비유로 보여 줘요. 이 서비스에는 첫 괘인 중천건부터 마지막 괘인 화수미제까지 64괘 전체의 해석이 들어 있어요.",
  },
  {
    title: "질문을 적고 거북 등껍질 의식을 거쳐요",
    body:
      "먼저 마음에 걸린 물음을 적어요. 거북 등껍질을 꾹 누르면 등껍질이 갈라지는 의식이 이어지고, 그 순간 64괘 가운데 한 괘가 정해져요. 생년월일이나 사진은 묻지 않아요. 질문 하나만 있으면 바로 시작할 수 있어요.",
  },
  {
    title: "질문은 괘가 아니라 풀이의 방향을 정해요",
    body:
      "괘는 의식의 순간에 정해지고, 적어 주신 질문은 어떤 갈래로 풀이할지를 맞추는 데 쓰여요. 그래서 질문은 바라는 답보다 지금 고민하는 상황을 담아 적는 편이 좋아요. 예를 들어 연락을 먼저 해도 될지, 계약서에 지금 서명해도 될지처럼 구체적으로 적어 보세요.",
  },
  {
    title: "상괘와 하괘의 관계로 형세를 봐요",
    body:
      "한 괘는 위의 세 효인 상괘와 아래의 세 효인 하괘로 이루어져요. 거북점은 두 괘가 서로 돕는지, 부딪히는지를 체용으로 살펴요. 체는 나의 바탕을, 용은 일이 움직이는 쪽을 뜻해요. 이 관계를 보면 지금 내 힘으로 밀 수 있는 국면인지, 상황이 무르익기를 기다려야 하는 국면인지 짚어 볼 수 있어요.",
  },
  {
    title: "다섯 갈래로 나눠 읽어요",
    body:
      "풀이는 연애·인연, 진로·성취, 재물·거래, 시험·심사, 문서·계약 다섯 갈래로 나뉘어요. 질문에 맞는 갈래를 중심으로 지금 밀어붙일 때인지, 한 발 물러서 기다릴 때인지 방향을 정리해 줘요. 거북점은 길흉을 통보하지 않고, 지금이 어느 국면인지와 그 국면에서 취할 태도를 일러 줘요.",
  },
  {
    title: "결과는 그 자리에서 확인해요",
    body:
      "거북점 결과는 따로 저장되지 않아요. 마음에 남는 문장이 있다면 화면을 닫기 전에 적어 두세요. 주역의 상징을 빌린 문화 콘텐츠이며, 정해진 미래를 알려 주거나 의료·법률·투자 판단을 대신하지 않아요.",
  },
];

const KO = {
  title: "주역 거북점 | 64괘로 보는 나아갈 때와 멈출 때",
  h1: "주역 거북점",
  description:
    "마음에 걸린 질문을 적고 거북 등껍질 의식으로 64괘 가운데 한 괘를 열어요. 괘의 뜻과 상하괘의 체용, 연애·진로·재물·시험·계약 다섯 갈래로 지금의 형세를 읽어요.",
  landingPoints: ["거북 등껍질 의식으로 여는 한 괘", "상괘·하괘로 읽는 체용", "다섯 갈래로 나눠 읽는 형세"],
  seoText:
    "주역 거북점은 좋고 나쁨을 선고하지 않아요. 지금이 어느 국면인지, 그 국면에서 어떤 태도를 취하면 좋은지를 주역 64괘의 상징으로 정리해 보는 점법이에요.",
  valueGuideTitle: "주역 거북점을 이해하는 여섯 가지",
  valueSections: VALUE_SECTIONS,
};

const SERVICE = { ...KO, ogImage: ART };

export const metadata = withUniqueRouteMetadata("/oracle/juyuk", {
  title: KO.title,
  description: KO.description,
  openGraph: { images: [OG] },
});

export default function JuyukTurtleLandingPage() {
  return <FeatureLandingPage service={SERVICE} />;
}
