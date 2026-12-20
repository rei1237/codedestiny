import TrustStories from '../components/TrustStories';
import { FOUNDER_RECOLLECTION } from '../../lib/brand/trust-stories.mjs';
import PublicRecordLink from '../components/PublicRecordLink';
import ServiceIntroduction from "./ServiceIntroduction";
import PressCoverage from "../components/PressCoverage";
import { policyPageClass } from "../components/PolicyGuide";
import { trustRoutes } from "../../lib/i18n/public-trust-copy.mjs";
import Link from "next/link";
import { buildSeoMetadata } from "../../lib/seo";
import { buildAboutPageJsonLd, buildAuthorPersonJsonLd } from "../../lib/structured-data";
import { serializeJsonLd } from "../../lib/seo/json-ld.mjs";
import { BRAND_FACTS } from "../../lib/brand/brand-facts.mjs";
import { BUSINESS_IDENTITY } from "../../lib/site-policy-config";
import { publicSeoPages } from "../../lib/seo/siteSeo";
import { cmsRecordFlat } from "../../lib/cms/build-text";
import { ABOUT_PAGE_TEXT_TRANSLATIONS } from "../_content/about-copy";

const seo = publicSeoPages.about;

export const metadata = buildSeoMetadata({ ...seo, hreflang: trustRoutes("about") });


// 관리자 CMS(페이지 → 서비스 소개)에서 고친 값을 코드 원문 위에 얹는다.
// 이 페이지의 모든 문구가 이 접근자 하나를 지나므로 배선 지점도 하나로 끝난다.
const ABOUT_PAGE_COPY_KO = cmsRecordFlat("page-copy", "about", ABOUT_PAGE_TEXT_TRANSLATIONS.ko);

function aboutPageText(key) {
  return ABOUT_PAGE_COPY_KO[key] || "Translation pending";
}

// 홈은 정적 메인 셸이 담당하므로, 각 서비스는 셸 안의 해당 컬렉션 위치로 보낸다.
const SERVICE_EXPLORE = [
  { key: "saju", href: "/static/#destinyCardForm" },
  { key: "tarot", href: "/static/#tarotCollection" },
  { key: "ziwei", href: "/static/#cosmicCollection" },
  { key: "astrology", href: "/static/#cosmicCollection" },
  { key: "sukuyo", href: "/static/#premiumVvipCollection" },
  { key: "pass", href: "/static/#premiumVvipCollection" },
];

const PASS_GUIDE_KEYS = ["free", "pass30", "single", "moonlight"];

const REFUND_GUIDE_KEYS = ["before", "pending", "done", "error", "duplicate", "used"];

const { service, operator } = BRAND_FACTS;

// Organization 은 루트 레이아웃(정적 정책 페이지는 head 의 siteSchema)이 한 번 넣는다.
// 여기서 또 넣으면 같은 @id 의 조직이 한 문서에 두 번 나온다(2026-10-15 운영 실측).
const jsonLd = serializeJsonLd({
  "@context": "https://schema.org",
  "@graph": [
    buildAuthorPersonJsonLd(),
    buildAboutPageJsonLd({
      path: "/about",
      title: seo.title,
      description: seo.description,
    }),
  ],
});

export default function AboutPage() {
  return (
    <main className="about-service-page">
      <ServiceIntroduction text={aboutPageText} />
      <div className="cd-main-shell"><PublicRecordLink /></div>
      <div id="service-details" className={`cd-main-shell ${policyPageClass}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <header><h2>{aboutPageText("title")}</h2><p>{aboutPageText("intro")}</p></header>

      <section className="cd-card" id="about-operator">
        <h2>운영자</h2>
        <p>
          {service.name}는 {service.summary}입니다. 운영자 {operator.name}({operator.nameKo})의 등록 상호는{" "}
          {BUSINESS_IDENTITY.companyName}, 대표는 {BUSINESS_IDENTITY.representative}입니다. 공식 홈페이지는 {service.homeUrl},
          상담 앱 입구는 {service.siteUrl}{service.appEntryPath}입니다.
        </p>
        <p><Link href="/">공식 주소·표기 안내</Link></p>
      </section>

      <section className="cd-card" id="about-purpose">
        <h2>{aboutPageText("mission.title")}</h2>
        <p>
          {aboutPageText("mission.body")}
        </p>
      </section>

      <section className="cd-card">
        <h2>{aboutPageText("services.title")}</h2>
        <ul>
          <li>{aboutPageText("services.saju")}</li>
          <li>{aboutPageText("services.tarot")}</li>
          <li>{aboutPageText("services.systems")}</li>
          <li>{aboutPageText("services.premium")}</li>
        </ul>
      </section>

      <section className="cd-card" id="about-methods">
        <h2>{aboutPageText("systems.title")}</h2>
        <ul>
          <li>{aboutPageText("systems.saju")}</li>
          <li>{aboutPageText("systems.tarot")}</li>
          <li>{aboutPageText("systems.ziwei")}</li>
          <li>{aboutPageText("systems.astrology")}</li>
          <li>{aboutPageText("systems.sukuyo")}</li>
          <li>{aboutPageText("systems.compat")}</li>
        </ul>
      </section>

      <section className="cd-card">
        <h2>{aboutPageText("content.title")}</h2>
        <p>
          {aboutPageText("content.body")}
        </p>
      </section>

      {/* insights 기사의 저자 링크(DEFAULT_ARTICLE_AUTHOR.profileUrl)가 이 페이지로 착지한다.
          그 이름이 무엇을 가리키고 누가 책임지는지를 여기서 설명한다.
          id="author" 는 ContentIntegrityNote 의 "저자 소개" 링크(/about#author)가 착지하는 앵커다. */}
      <section className="cd-card" id="author">
        <h2>{aboutPageText("editorial.title")}</h2>
        <TrustStories />
        <h3>네오의 회고 · 다시 사람들의 이야기를 듣기까지</h3>
        <blockquote>{FOUNDER_RECOLLECTION}</blockquote>
        <p>불안한 날에는 우산이, 선택 앞에서는 나침반이 되어드릴게요.</p>
        <figure style={{ margin: "0 0 16px" }}>
          <img
            src="/assets/yeongnyangi/original/records-scroll-960.webp"
            srcSet="/assets/yeongnyangi/original/records-scroll-480.webp 480w, /assets/yeongnyangi/original/records-scroll-960.webp 960w"
            sizes="(min-width: 760px) 560px, calc(100vw - 48px)"
            width={960}
            height={640}
            alt=""
            loading="lazy"
            decoding="async"
            style={{ display: "block", width: "100%", maxWidth: "560px", height: "auto", borderRadius: "var(--cd-card-radius-img, 12px)" }}
          />
        </figure>
        <p>
          {aboutPageText("editorial.team")}
        </p>
        <p>
          {aboutPageText("editorial.owner")}
        </p>
        <p>
          {aboutPageText("editorial.author")}
        </p>
        <p>박병하는 ‘네오’라는 이름으로 사주 분석 글을 공개해 왔습니다. <a href="https://blog.naver.com/neosaju" rel="noopener noreferrer">네오사주 블로그 · 네오의 공개 분석 기록</a>는 운영자의 분석 활동 기록이고, <a href="https://blog.naver.com/goodbyejieun" rel="noopener noreferrer">꿀꿀 운세 공식 블로그</a>는 서비스 소식과 이용 안내 채널입니다.</p>
        <p><a href={BRAND_FACTS.sameAs.find(profile => profile.key === 'wordpress').url} rel="noopener noreferrer">꿀꿀 운세 인사이트 · CODE DESTINY</a>는 상담 질문을 정리하는 방법과 서비스 이용 가이드를 제공하는 공식 워드프레스 블로그입니다. 블로그의 해설과 공식 사이트의 상품 안내를 구분해 읽을 수 있도록 관련 서비스로 연결합니다.</p>
        <h3 suppressHydrationWarning data-cd-copy="guide.about.reading">사주 성지를 찾고 있다면, 무엇을 확인하면 좋을까요?</h3>
        <p>이름난 곳이라는 표현만으로 나에게 맞는 상담인지 알기는 어려워요. 공개된 해석 예시와 이용 조건, AI 생성 상담인지 사람이 작성·검수하는 서비스인지부터 확인해 보세요. 꿀꿀 운세에서는 서비스별 소개와 결과 예시를 읽고 내 고민에 맞는 방식을 선택할 수 있습니다.</p>
        <h3>날짜와 원문으로 확인하는 공개 분석 기록</h3>
        <p>공개 시점이 남아 있는 유명인 분석과 작성자가 정리한 원문 색인도 함께 제공합니다. 요약만 믿기보다 게시일과 당시 표현을 원문에서 직접 확인해 주세요.</p>
        <ul>
          <li><a href="https://blog.naver.com/neosaju/223442610559">2024년 5월 10일 · 휘성 사주 분석 원문</a></li>
          <li><a href="https://blog.naver.com/neosaju/224032671570">2025년 10월 5일 · 작성자가 정리한 공개 분석 원문 모음</a></li>
        </ul>
        <p>마지막 링크는 작성자가 과거 사례를 모아 둔 색인이며, 독립 기관이 산정한 적중률 자료는 아닙니다. 공개 분석은 당시 글의 조건과 표현을 함께 읽어 판단할 수 있도록 원문으로 연결합니다. 개별 사례가 모든 예측의 정확도나 앞으로의 적중을 보장하지는 않습니다. 꿀꿀 운세는 이런 해석 경험을 바탕으로 계산 근거와 생활 속 선택지를 설명합니다.</p>
        <p>
          {aboutPageText("editorial.process")}
        </p>
        <p>
          {aboutPageText("editorial.limits")}
        </p>
        <p>
          {aboutPageText("editorial.correction")}
        </p>
        <div className="cd-chip-wrap mt-3">
          <Link href="/editorial-policy" className="cd-chip">{aboutPageText("editorial.policyLink")}</Link>
          <Link href="/contact" className="cd-chip">{aboutPageText("editorial.contactLink")}</Link>
        </div>
      </section>

      <section className="cd-card">
        <h2>{aboutPageText("principles.title")}</h2>
        <p>
          {aboutPageText("principles.body")}
        </p>
      </section>

      <section className="cd-card">
        <h2>{aboutPageText("payment.title")}</h2>
        <p>
          {aboutPageText("payment.body")}
        </p>
      </section>

      {/* 아래 세 섹션은 옛 React 홈(app/page.js)이 담고 있던 서비스 소개·결제 안내를 합친 것이다.
          홈은 정적 메인 셸로 통일했고, 이 내용의 사용자 대상 위치는 /about 이다. */}
      <section className="cd-card">
        <h2>{aboutPageText("explore.title")}</h2>
        <p>{aboutPageText("explore.lead")}</p>
        <ul className="grid gap-2">
          {SERVICE_EXPLORE.map((item) => (
            <li key={item.key} className="flex flex-wrap items-baseline gap-2">
              <Link href={item.href} className="cd-chip">{aboutPageText(`explore.${item.key}.title`)}</Link>
              <span>
                {aboutPageText(`explore.${item.key}.body`)} ({aboutPageText(`explore.${item.key}.meta`)})
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="cd-card">
        <h2>{aboutPageText("pass.title")}</h2>
        <p>{aboutPageText("pass.lead")}</p>
        <ul className="grid gap-2">
          {PASS_GUIDE_KEYS.map((key) => (
            <li key={key}>
              <strong>{aboutPageText(`pass.${key}.title`)}</strong> — {aboutPageText(`pass.${key}.body`)}
            </li>
          ))}
        </ul>
      </section>

      <section className="cd-card">
        <h2>{aboutPageText("refund.title")}</h2>
        <p>{aboutPageText("refund.lead")}</p>
        <ul className="grid gap-2">
          {REFUND_GUIDE_KEYS.map((key) => (
            <li key={key}>
              <strong>{aboutPageText(`refund.${key}.title`)}</strong> — {aboutPageText(`refund.${key}.body`)}
            </li>
          ))}
        </ul>
        <div className="cd-chip-wrap mt-3">
          <Link href="/terms#refund-policy" className="cd-chip">{aboutPageText("refund.policyLink")}</Link>
        </div>
      </section>

      <section className="cd-card">
        <h2>{aboutPageText("docs.title")}</h2>
        <div className="cd-chip-wrap">
          <Link href="/methodology" className="cd-chip">{aboutPageText("docs.methodology")}</Link>
          <Link href="/faq" className="cd-chip">{aboutPageText("docs.faq")}</Link>
          <Link href="/disclaimer" className="cd-chip">{aboutPageText("docs.disclaimer")}</Link>
          <Link href="/guides" className="cd-chip">{aboutPageText("docs.insights")}</Link>
          <Link href="/compare/fortune-apps/" className="cd-chip">{aboutPageText("docs.compareApps")}</Link>
          <Link href="/compare/sukuyo-vs-vedic/" className="cd-chip">{aboutPageText("docs.compareSukuyoVedic")}</Link>
          <Link href="/privacy" className="cd-chip">{aboutPageText("docs.privacy")}</Link>
          <Link href="/terms" className="cd-chip">{aboutPageText("docs.terms")}</Link>
          <Link href="/contact" className="cd-chip">{aboutPageText("docs.contact")}</Link>
        </div>
      </section>
      <PressCoverage />
      </div>
    </main>
  );
}
