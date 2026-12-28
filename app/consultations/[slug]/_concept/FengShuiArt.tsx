import { FENG_SHUI_PRODUCT } from "@/lib/concept-consult/products/feng-shui.mjs";
import type { ConceptText } from "./concept-text";
import styles from "./feng-shui.module.css";

const key = FENG_SHUI_PRODUCT.nameKey.replace(/\.name$/, "");

export function FengShuiStory({ t }: { t: ConceptText }) {
  return (
    <section aria-labelledby="home-story" className={styles.story}>
      <h2 id="home-story">{t(`${key}.storyTitle`)}</h2>
      <div className={styles.panels}>
        {["", "yun", "neo", ""].map((speaker, index) => {
          const frame = `story-${index + 1}`;
          const cut = `${key}.cut${index + 1}`;
          return (
            <figure key={frame}>
              <img src={`/images/feng-shui/${frame}.webp`} width={720} height={480}
                alt={t(`${cut}.alt`)} loading="lazy" decoding="async" />
              <figcaption>
                {speaker && <strong>{t(`${key}.${speaker}`)}</strong>}
                {t(`${cut}.line`)}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

// 제목이나 생성 순서가 바뀌어도 저장된 장의 id로 그림과 화자를 고른다.
export function fengShuiIllustration(chapterId: string, t: ConceptText) {
  const index = FENG_SHUI_PRODUCT.chapters.findIndex((item) => item.id === chapterId);
  const chapter = FENG_SHUI_PRODUCT.chapters[index];
  if (!chapter) return null;
  const text = chapter.titleKey.replace(/\.title$/, "");
  return {
    byline: (
      <div className={styles.byline}>
        <img src={`/images/master-profiles/avatars/${chapter.master === "yun" ? "yun-life-book" : "neo-new-year"}.webp`}
          width={38} height={38} alt="" decoding="async" />
        {t(`${key}.${chapter.master}`)}
      </div>
    ),
    figure: (
      <figure className={styles.plate}>
        <img src={`/images/feng-shui/chapter-${index + 1}.webp`} width={720} height={480}
          alt={t(`${text}.alt`)} loading="lazy" decoding="async" />
        <figcaption>{t(`${text}.tip`)}</figcaption>
      </figure>
    ),
  };
}
