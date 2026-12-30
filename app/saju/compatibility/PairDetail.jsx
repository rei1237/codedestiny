import { ArrowDown, ArrowRight } from "lucide-react";
import { getCatalogItem } from "../../../lib/catalog/product-catalog.mjs";
import { pairDetailFields } from "../../../lib/cms/pair-detail.mjs";
import example from "../../../lib/consultation/samples/saju-compat-pair.json";
import SeoLandingBirthForm from "../../components/SeoLandingBirthForm";
import PremiumCompatEntry from "./PremiumCompatEntry";
import styles from "./PairDetail.module.css";

const product = getCatalogItem("compatibility");
const won = (price) => price.toLocaleString("ko-KR") + "원";
const premiumHref = "/saju/compatibility/premium/#compat-form";

// 별도 클라이언트 상태 없이 화면 편집기가 제어하는 텍스트만 표식 안에 둔다.
function Copy({ name }) {
  const key = `detail.pair.${name}`;
  return <span suppressHydrationWarning data-cd-copy={key}>{pairDetailFields[key].base}</span>;
}

function PairPlans() {
  return (
    <section id="pair-plans" className={styles.section} aria-labelledby="pair-plan-title">
      <p className={styles.kicker}>풀이 범위 비교</p>
      <h2 id="pair-plan-title">두 사람에게 필요한 만큼</h2>
      <div className={styles.plans}>
        <article>
          <h3>기본 미리보기</h3>
          <strong data-price="">무료</strong>
          <p data-price="">두 사람의 궁합 점수와 한 줄 요약을 먼저 확인해요.</p>
          <a href="#pair-birth"><Copy name="cta" /></a>
        </article>
        <article>
          <h3>라이트 궁합</h3>
          <strong data-price="">단건 결제 {won(product.price)}</strong>
          <p data-price="">서로 끌리고 부딪히는 이유, 성향과 오행, 소통 방식과 전생 인연 이야기를 읽어요.</p>
          <small data-price="">기본 점수를 본 뒤 선택할 수 있어요.</small>
          <a href="#pair-birth"><Copy name="light.cta" /></a>
        </article>
        <article>
          <h3>고급 궁합</h3>
          <strong data-price="">단건 결제 {won(product.deep.price)}</strong>
          <p data-price="">이성 기질 지표와 전생 인연 카드, 신뢰와 관계의 시기까지 연이가 네 장으로 풀어 드려요.</p>
          <a href={premiumHref}><Copy name="premium.cta" /></a>
        </article>
      </div>
    </section>
  );
}

function PairExample() {
  const [, conversation, advice] = example.chapters;
  return (
    <section id="pair-example" className={styles.sample} aria-labelledby="pair-example-title">
      <p className={styles.kicker}>유료 궁합 풀이 예시</p>
      <h2 id="pair-example-title"><Copy name="example" /></h2>
      <div className={styles.letter} data-price="">
        <figure>
          <img src="/images/compat-story/love.webp" alt="달빛 아래 서로 마주 앉은 두 사람" width="1200" height="800" loading="lazy" decoding="async" />
          <figcaption>{example.recognition.question}</figcaption>
        </figure>
        <div>
          <h3>{conversation.title}</h3>
          <p>{conversation.paragraphs[0]}</p>
          <details>
            <summary>{advice.title}</summary>
            <p>{advice.paragraphs[0]}</p>
          </details>
        </div>
      </div>
      <small data-price="">가상의 두 사람을 위한 예시예요. 실제 풀이는 입력 정보에 따라 달라져요.</small>
    </section>
  );
}

export default function PairDetail({ page }) {
  return (
    <div className={styles.detail}>
      <link rel="stylesheet" href="/styles/service-intro-fonts.css" />
      <header className={styles.hero}>
        <img className={styles.art} src="/images/compat-story/saju-compat-entry.webp" width="1200" height="800"
          alt="햇살 아래 나란히 놓인 두 빛깔의 꽃매듭" loading="eager" decoding="async" />
        <div className={styles.intro}>
          <p className={styles.kicker}>연이의 관계 풀이<span aria-hidden="true" />사주 궁합</p>
          <h1><Copy name="title" /></h1>
          <p><Copy name="intro" /></p>
          <div className={styles.offer}>
            <span data-price="">점수와 한 줄 요약 <strong>무료</strong></span>
            <a href="#pair-plans">풀이 범위 비교 <ArrowDown aria-hidden="true" size={15} /></a>
          </div>
          <a className={styles.cta} href="#pair-birth"><Copy name="cta" /> <ArrowRight size={18} aria-hidden="true" /></a>
        </div>
      </header>
      <nav className={styles.nav} aria-label="사주 궁합 상세 안내">
        <a href="#pair-example">결과 예시</a>
        <a href="#pair-topics">풀이 구성</a>
        <a href="#pair-plans">가격 비교</a>
        <a href="#pair-faq">자주 묻는 질문</a>
      </nav>
      <section className={styles.spread}>
        <div>
          <p className={styles.kicker}>두 사람의 이야기</p>
          <h2><Copy name="pitch" /></h2>
        </div>
        <p><Copy name="why" /></p>
      </section>
      <PairExample />
      <PairPlans />
      <section id="pair-topics" className={styles.spread}>
        <div>
          <p className={styles.kicker}>고급 궁합 전용</p>
          <h2><Copy name="topics" /></h2>
          <small data-price="">기본 점수와 라이트 궁합에는 이 목차가 포함되지 않아요.</small>
        </div>
        <div>
          {[1, 2, 3, 4].map((number) => (
            <details key={number} open={number === 1}>
              <summary><i aria-hidden="true">0{number}</i><Copy name={`chapter.${number}.title`} /></summary>
              <p><Copy name={`chapter.${number}.body`} /></p>
            </details>
          ))}
        </div>
      </section>
      <div className={styles.master}><PremiumCompatEntry /></div>
      <section id="pair-faq" className={styles.spread}>
        <div>
          <p className={styles.kicker}>시작하기 전에</p>
          <h2>자주 묻는 질문</h2>
        </div>
        <div>
          {["faq", "faq.second"].map((prefix) => (
            <details key={prefix}>
              <summary><Copy name={prefix + ".question"} /></summary>
              <p><Copy name={prefix + ".answer"} /></p>
            </details>
          ))}
          <a className={styles.more} href="#sajuIntroduction">일간과 오행 읽는 법도 살펴보기 <ArrowDown size={15} aria-hidden="true" /></a>
        </div>
      </section>
      <section id="pair-birth" tabIndex={-1} className={styles.birth} aria-labelledby="pair-form-title">
        <p className={styles.kicker} data-price="">기본 점수와 한 줄 요약 · 무료</p>
        <h2 id="pair-form-title">두 사람의 궁합 보기</h2>
        <SeoLandingBirthForm
          heading={page.heroForm.heading}
          submitLabel={page.ctaLabel}
          submitHref={page.ctaHref}
          fields={page.heroForm.fields}
        />
      </section>
    </div>
  );
}
