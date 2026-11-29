import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BREWING_RECIPES, PUBLIC_RECIPES, brewingPath } from '../../lib/lifestyle/recipes-brewing.mjs';
import { RECIPES, recipeImage, recipeStageImage } from '../../lib/lifestyle/recipes.mjs';

test('Fire brewing is separate from food/Toss and preserves all web food routes', () => {
  assert.deepEqual(PUBLIC_RECIPES.slice(0, RECIPES.length), RECIPES);
  assert.ok(RECIPES.every(r => !r.alcohol));
  assert.deepEqual(BREWING_RECIPES.map(brewingPath), [
    '/recipes/brewing/makgeolli/', '/recipes/brewing/apple-cider/', '/recipes/brewing/malt-ale/',
  ]);
  for (const recipe of BREWING_RECIPES) {
    assert.equal(recipe.element, '화(火)');
    assert.equal(recipe.alcohol, true);
    assert.ok(recipe.equipment.includes('에어록'));
    assert.ok(recipe.ingredients.length >= 2);
    assert.equal(recipe.steps.length, 4);
    assert.equal(recipe.tips.length, recipe.steps.length);
    assert.equal(recipe.stages.length, recipe.steps.length);
    assert.ok(recipe.sources.length >= 3);
    assert.ok(recipe.sources.every(([name, href]) => name && new URL(href).protocol === 'https:'));
    assert.ok(existsSync('public' + recipeImage(recipe)));
    assert.ok(recipe.stages.every((_, i) => existsSync('public' + recipeStageImage(recipe, i))));
  }
});

test('each brewing route is included in both canonical sitemap formats', () => {
  for (const path of ['sitemap.xml', 'sitemap-ko.xml', 'public/sitemap.xml', 'public/sitemap-ko.xml']) {
    const xml = readFileSync(path, 'utf8');
    for (const recipe of BREWING_RECIPES) assert.ok(xml.includes('https://code-destiny.com' + brewingPath(recipe) + '</loc>'), path);
  }
});
