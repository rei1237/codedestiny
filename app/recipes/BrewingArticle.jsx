import Link from 'next/link';
import Image from 'next/image';
import { BREWING_RECIPES, brewingPath } from '../../lib/lifestyle/recipes-brewing.mjs';
import { recipeStageImage } from '../../lib/lifestyle/recipes.mjs';
import { sectionClass, headingClass, linkClass } from './ReadingLayout';
import styles from './recipe-comic.module.css';

export default function BrewingArticle({ recipe }) {
  return <>
    <section className={sectionClass} aria-labelledby="brewing-intro">
      <span className={styles.chapter}>화(火) 번외 · 성인용 · 발효주</span>
      <h2 id="brewing-intro" className={headingClass}>연이의 달빛 양조책</h2>
      <p>{recipe.story}</p>
      <p className="font-semibold">{recipe.batch} · {recipe.timing}</p>
      <p role="note">이 글은 성인의 가정 내 자가소비를 전제로 한 발효 안내입니다. 판매·나눔·영업장 제공이나 증류는 다루지 않습니다. 화기운은 이야기의 주제이며, 음주로 건강이나 운이 좋아진다는 뜻이 아닙니다. 미성년자, 임신 중인 사람, 운전할 사람은 마시지 마세요.</p>
      <div className="flex flex-wrap gap-x-6">
        <a className={linkClass} href="#ingredients">재료와 도구</a>
        <a className={linkClass} href="#method">4컷으로 읽기</a>
      </div>
    </section>
    <section id="ingredients" className={sectionClass} aria-labelledby="brew-ingredients">
      <h2 id="brew-ingredients" className={headingClass}>재료와 발효 도구</h2>
      <ul className="list-disc space-y-2 pl-5">{recipe.ingredients.map((ingredient) => <li key={ingredient}>{ingredient}</li>)}</ul>
      <p>도구: {recipe.equipment}</p>
    </section>
    <section id="method" className={sectionClass} aria-labelledby="brew-method">
      <h2 id="brew-method" className={headingClass}>꽃돼지 연이의 발효 웹툰</h2>
      <p>말풍선 아래에 실제 순서를 적었어요. 발효 일수는 예상이며, 완료를 확신할 수 없을 때는 맛보거나 밀봉하지 마세요.</p>
      <ol className={styles.panels} aria-label="연이와 함께 보는 단계별 발효 장면">
        {recipe.steps.map(([title, caption], i) => <li id={`step-${i + 1}`} key={title} className={styles.panel}>
          <span className={styles.panelNumber}>장면 {String(i + 1).padStart(2, "0")} / {recipe.steps.length}</span>
          <h3>{title}</h3>
          <div className={styles.scene}>
            <Image src={recipeStageImage(recipe, i)} alt="" width={120} height={120} sizes="120px" />
            <p className={styles.bubble}>{recipe.tips[i]}</p>
          </div>
          <p className={styles.caption}>{caption}</p>
        </li>)}
      </ol>
    </section>
    <section className={sectionClass}>
      <h2 className={headingClass}>꼭 지켜요: 소독, 배기, 상태 확인</h2>
      <p>세척 후 식품용 소독제를 제품 안내대로 사용하세요. 발효 중 생기는 가스는 에어록을 통해 빠져나가야 합니다. 배기구가 막히지 않았는지 살피고, 밀봉 병이나 압력을 견디도록 설계되지 않은 용기로 발효하거나 탄산화하지 마세요.</p>
      <p>{recipe.care}</p>
    </section>
    <section className={sectionClass}>
      <h2 className={headingClass}>참고한 자료와 다른 편</h2>
      <p>공개 자료를 바탕으로 정리했으며, 꿀꿀운세가 직접 양조·시음하거나 도수를 측정하지 않았습니다. 제품과 장비의 안내를 먼저 확인하세요.</p>
      <ul className="list-disc space-y-2 pl-5">{recipe.sources.map(([label, url]) => <li key={url}><a className={linkClass} href={url}>{label}</a></li>)}</ul>
      <ul className="mt-5">{BREWING_RECIPES.filter(r => r.slug !== recipe.slug).map(r => <li key={r.slug}><Link prefetch={false} className={linkClass} href={brewingPath(r)}>{r.name}</Link></li>)}</ul>
      <Link prefetch={false} className={linkClass} href="/recipes/#fire-brewing">달빛 양조책으로 돌아가기</Link>
    </section>
  </>;
}
