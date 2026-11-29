import BrewingArticle from '../../BrewingArticle';
import { BRAND_FACTS } from '../../../../lib/brand/brand-facts.mjs';
import { notFound } from 'next/navigation';
import { buildSeoMetadata } from '../../../../lib/seo';
import { BREWING_RECIPES, brewingPath } from '../../../../lib/lifestyle/recipes-brewing.mjs';
import { recipeImage } from '../../../../lib/lifestyle/recipes.mjs';
import ReadingLayout from '../../ReadingLayout';
import brewingStyles from '../../brewing-comic.module.css';

export const dynamicParams = false;
export function generateStaticParams() { return BREWING_RECIPES.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const recipe = BREWING_RECIPES.find((r) => r.slug === slug);
  if (!recipe) return {};
  return buildSeoMetadata({ path: brewingPath(recipe), title: `${recipe.name} 레시피 | ${BRAND_FACTS.service.name}`, description: recipe.description, ogImage: recipeImage(recipe), ogType: 'article' });
}
export default async function RecipePage({ params }) {
  const { slug } = await params;
  const recipe = BREWING_RECIPES.find((r) => r.slug === slug);
  if (!recipe) notFound();
  return <div className={brewingStyles.brewingPage}><ReadingLayout illustrated title={recipe.name} description={recipe.description} image={recipeImage(recipe)} imageAlt={`꽃돼지 연이의 ${recipe.name} 준비 장면`}>
    <BrewingArticle recipe={recipe} />
  </ReadingLayout></div>;
}
