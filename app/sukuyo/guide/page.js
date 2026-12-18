import BasicFortuneStory from "../../components/BasicFortuneStory";
import Link from "next/link";
import GuideCta from "../../components/GuideCta";
import { GUIDE_CTA_TARGETS } from "../../components/guide-cta-targets";
import { generatePageMetadata } from "../../../lib/generate-page-metadata";
import ContentIntegrityNote from "../../components/ContentIntegrityNote";
import { buildArticleJsonLd, buildBreadcrumbJsonLd, buildFaqPageJsonLd } from "../../../lib/structured-data";

const SUKUYO_GUIDE_TEXT_TRANSLATIONS = {
  ko: {
    metaTitle: "숙요 27숙과 궁합 구조 | 꿀꿀 운세",
    observe: "숙요점이 살피는 것",
    inputs: "필요한 입력값",
    useCases: "언제 참고하면 좋은가",
    access: "무료와 유료 범위",
    flow: "해석 흐름",
    resultItems: "결과에서 확인할 수 있는 항목",
    sample: "짧은 예시 리딩",
    caution: "해석 시 주의할 점",
  },
};

function sukuyoGuideText(key) {
  return SUKUYO_GUIDE_TEXT_TRANSLATIONS.ko[key];
}

export function generateMetadata() {
  return generatePageMetadata({
    path: "/sukuyo/guide",
    title: sukuyoGuideText("metaTitle"),
    description:
      "숙요점의 27숙 구조, 본명숙과 상대 숙의 관계, 업태관계·영친·안괴·성위의 차이, 무료·유료 해석 범위를 안내합니다.",
    keywords: ["숙요점 가이드", "27숙", "숙요 궁합", "본명숙", "업태관계 뜻", "영친·안괴·성위", "꿀꿀운세"],
  });
}

const flowItems = [
  "태어난 날의 음력 달과 날짜로 월숙표에서 본명숙을 찾습니다.",
  "본명숙이 그리는 타고난 성향을 먼저 읽습니다. 숙이 속한 일곱 분류(안중·화선·독해·급속·맹악·경조·강유)와 태어난 날의 칠요가 그 위에 결을 더합니다.",
  "상대가 있으면 두 사람 각자의 타고난 결을 먼저 짚은 뒤, 두 숙 사이의 거리와 관계 이름(명·업태·영친·우쇠·안괴·성위)을 살핍니다.",
  "좋고 나쁨을 한 줄로 단정하지 않고 끌림, 긴장, 안정감, 반복되는 역할을 나누어 봅니다.",
  "궁합 결과는 관계의 결을 이해하는 자료로 두고, 실제 대화와 존중을 함께 확인합니다.",
];

const resultItems = [
  "나의 본명숙과 타고난 성향 — 남들이 오해하는 점, 장점과 약점, 도움이 되는 행동",
  "두 사람 각자의 타고난 결과, 그 차이가 관계에서 드러나는 모습",
  "관계에서 편안한 거리와 부담이 커지는 지점",
  "상대와의 끌림, 배움, 충돌 가능성",
  "연애, 협업, 친구 관계에서 다르게 드러나는 분위기",
  "해석을 현실에 적용할 때의 주의사항",
];

const faqItems = [
  {
    question: "숙요 궁합이 나쁘면 관계를 끝내야 하나요?",
    answer:
      "그렇게 단정하지 않습니다. 긴장이 있는 관계는 서로의 방식이 다르다는 뜻일 수 있습니다. 관계의 지속 여부는 존중, 대화, 안전, 현실 조건을 함께 보아야 합니다.",
  },
  {
    question: "생년월일만으로 충분한가요?",
    answer:
      "충분합니다. 본명숙은 태어난 날의 음력 날짜로 정하므로 출생시간을 몰라도 하나로 정해집니다. 양력·음력과 윤달을 정확히 고르고, 자정 가까이 태어났다면 날짜가 바뀌기 전인지 뒤인지 확인하세요. 예전에는 태어난 순간의 달 위치로 정했기 때문에 그때 본 숙과 다를 수 있습니다. 이미 받은 결과는 그대로 보관됩니다.",
  },
  {
    question: "상대의 동의 없이 궁합을 봐도 되나요?",
    answer:
      "가벼운 자기 성찰 목적의 참고는 가능하지만, 결과를 상대에게 단정적으로 적용하거나 관계를 압박하는 근거로 사용하지 않아야 합니다.",
  },
];

// 발행일은 이 파일의 첫 커밋일(git log --diff-filter=A), 수정일은 검수 노트·Article 을 붙인 날.
// 짝 구현: app/guides/[slug]/page.js 의 @graph(BreadcrumbList·Article·FAQPage) + ContentIntegrityNote.
const GUIDE_ARTICLE = {
  path: "/sukuyo/guide",
  title: "숙요 27숙과 궁합 구조",
  description:
    "숙요점의 27숙 구조, 본명숙과 상대 숙의 관계, 궁합에서 보는 거리와 긴장, 무료·유료 해석 범위를 안내합니다.",
  datePublished: "2026-06-21",
  dateModified: "2026-12-19",
};

const guideJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    buildBreadcrumbJsonLd([
      { name: "홈", path: "/" },
      { name: "숙요점 서비스", path: "/sukuyo" },
      { name: GUIDE_ARTICLE.title, path: GUIDE_ARTICLE.path },
    ]),
    buildArticleJsonLd({
      ...GUIDE_ARTICLE,
      category: "숙요점 서비스",
      keywords: ["숙요점 가이드", "27숙", "숙요 궁합", "본명숙", "업태관계 뜻", "영친·안괴·성위", "꿀꿀운세"],
    }),
    // 화면의 FAQ 카드와 같은 배열을 넘긴다 — 스키마와 본문이 다른 문답이면 리치결과 정책 위반.
    buildFaqPageJsonLd(faqItems),
  ],
});

export default function SukuyoGuidePage() {
  return (
    <main className="cd-main-shell cd-guide">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: guideJsonLd }} />
      <header className="cd-main-header">
        <h1 className="cd-main-title">숙요 27숙과 궁합 구조</h1>
        <p className="cd-main-intro">
          숙요점은 달의 별자리 흐름을 27개의 숙으로 나누어 사람의 기질과 관계의 거리를 읽는 동양 점술 체계입니다. 꿀꿀운세의 숙요 해석은 관계를 겁주거나 단정하지 않고, 서로 다른 리듬을 이해하는 상담 언어로 풀어냅니다.
        </p>
      </header>
      <BasicFortuneStory id="sukuyo" />
      <div id="guide-body" />

      <ContentIntegrityNote
        contentSource="authored"
        datePublished={GUIDE_ARTICLE.datePublished}
        dateModified={GUIDE_ARTICLE.dateModified}
        tone="dark"
      />

      <section className="cd-card-grid">
        <article className="cd-card">
          <h2>{sukuyoGuideText("observe")}</h2>
          <p>
            숙요점은 본명숙을 중심으로 내가 편안하게 반응하는 방식, 관계에서 가까워지는 속도, 상대와 부딪히기 쉬운 지점을 살핍니다. 궁합은 운명적 확정이 아니라 두 사람이 어떤 리듬으로 만나는지 보여 주는 참고 지도입니다. 업태관계·영친·안괴·성위는 그 거리와 역할을 설명하는 관계 유형이며, 이름만으로 좋고 나쁨을 가르기보다 실제 반복 패턴과 함께 읽습니다.
          </p>
        </article>

        <article className="cd-card">
          <h2>{sukuyoGuideText("inputs")}</h2>
          <p>
            양력·음력·윤달을 구분한 생년월일이면 됩니다. 음력 달마다 초하루에 정해진 숙이 있고, 거기서 태어난 날짜만큼 차례로 세어 본명숙을 찾습니다. 태어난 시각은 몰라도 되며, 윤달은 같은 이름의 본달과 같은 자리에서 셉니다. 궁합은 두 사람의 본명숙을 같은 기준으로 비교합니다. 예전에는 태어난 순간의 달 위치로 정했기 때문에 그때 본 숙과 다를 수 있습니다. 이미 받은 결과는 그대로 보관됩니다.
          </p>
        </article>

        <article className="cd-card">
          <h2>{sukuyoGuideText("useCases")}</h2>
          <p>
            관계가 빠르게 가까워졌지만 이유 없이 부담스러울 때, 반복되는 오해의 결을 알고 싶을 때, 연애와 협업에서 서로의 속도를 맞추고 싶을 때 참고하기 좋습니다. 결과는 상대를 판단하는 딱지가 아니라 대화의 실마리로 두어야 합니다.
          </p>
        </article>

        <article className="cd-card">
          <h2>{sukuyoGuideText("access")}</h2>
          <p>
            무료 영역은 본명숙과 기본 성향, 간단한 관계 분위기를 안내합니다. 유료 리포트는 관계 거리, 반복되는 감정 패턴, 상황별 조언, 주의할 표현을 더 세밀하게 풀어 줍니다. 결제를 하지 않아도 관계의 운이 나빠지는 것은 아닙니다.
          </p>
        </article>
      </section>

      <section className="cd-card">
        <h2>{sukuyoGuideText("flow")}</h2>
        <ul>
          {flowItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="cd-card">
        <h2>{sukuyoGuideText("resultItems")}</h2>
        <ul>
          {resultItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="cd-card">
        <h2>{sukuyoGuideText("sample")}</h2>
        <p>
          위숙(危宿)으로 태어난 사람은 새 흐름을 남보다 먼저 알아채지만, 흥이 식은 일은 그대로 두고 다음으로 넘어가기 쉽습니다. 장숙(張宿)으로 태어난 사람은 사람들 앞에서 살아나지만, 박수가 없는 날에는 기분이 크게 흔들립니다. 두 숙은 성위(成危) 관계라 함께 목표를 잡을 때 강해집니다. 그래서 이 두 사람은 새로 벌일 일을 함께 고르고, 끝낸 일을 서로 알아봐 주는 약속을 정해 둘 때 오래 갑니다.
        </p>
      </section>

      <section className="cd-card">
        <h2>{sukuyoGuideText("caution")}</h2>
        <p>
          숙요 궁합은 자기 성찰을 위한 참고 자료입니다. 결혼, 이혼, 이별, 재회, 소송, 치료, 투자처럼 중대한 결정은 숙요 결과만으로 정하지 말고 현실 정보와 전문가 조언을 함께 확인해야 합니다.
        </p>
      </section>

      <section className="cd-card-grid">
        {faqItems.map((item) => (
          <article key={item.question} className="cd-card">
            <h2>{item.question}</h2>
            <p>{item.answer}</p>
          </article>
        ))}
      </section>

      <GuideCta target={GUIDE_CTA_TARGETS["/sukuyo/guide"]} />

      <nav className="cd-chip-wrap" aria-label="숙요점 가이드 관련 링크">
        <Link href="/sukuyo" className="cd-chip">숙요점 서비스</Link>
        <Link href="/sukuyo/compatibility" className="cd-chip">숙요 궁합</Link>
        <Link href="/sukuyo" className="cd-chip">숙요 오라클</Link>
        <Link href="/insights/sukuyo" className="cd-chip">숙요 인사이트</Link>
        <Link href="/disclaimer" className="cd-chip">면책 고지</Link>
        <Link href="/editorial-policy" className="cd-chip">콘텐츠 제작 원칙</Link>
      </nav>
    </main>
  );
}
