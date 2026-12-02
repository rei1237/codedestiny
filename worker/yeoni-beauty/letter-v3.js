import { PREVIEW_COSMETIC_RECIPES } from './cosmetic-recipes.js';
import { BEAUTY_CHAPTERS_V3 } from './letter-v3-copy.js';

import { beautyPalettes } from '../../lib/lifestyle/yeoni-beauty-palettes.mjs';

export const LETTER_SKIN_REFERENCES = [
  { id: 'aad-dry-letter', title: '미국피부과학회 · 건조함이 느껴질 때', url: 'https://www.aad.org/public/everyday-care/skin-care-basics/dry/dermatologists-tips-relieve-dry-skin', checkedAt: '2026-12-01' },
  { id: 'aad-oily-letter', title: '미국피부과학회 · 번들거림이 느껴질 때', url: 'https://www.aad.org/public/everyday-care/skin-care-basics/dry/oily-skin', checkedAt: '2026-12-01' },
];

export function buildBeautyLetter(result, preferences) {
  const [primary, ...additional] = result.theme.candidates.map(element => beautyPalettes[element]);
  const colors = [...primary.colors, ...additional.map(item => item.colors[1])].map(([name, hex]) => ({ name, hex }));
  const support = additional.map(item => item.colors[1][0]);
  const themeName = [primary, ...additional].map(item => item.element).join(' · ');
  const chapters = structuredClone(BEAUTY_CHAPTERS_V3);
  const sections = Object.fromEntries(chapters.map(chapter => [chapter.id, chapter.sections]));
  const chosenCare = [];
  if (preferences.texturePreference === 'light') chosenCare.push('가벼운 사용감을 골라주셨어요. 세안 후에는 집에서 써 본 보습제 가운데 가볍게 마무리되어 편했던 것을 손 닿는 자리에 놓아두세요.');
  if (preferences.texturePreference === 'rich') chosenCare.push('감싸듯 남는 풍부한 사용감을 골라주셨어요. 익숙한 크림이 있다면 세안할 때 가까이 두고 포장에 적힌 부위와 사용법에 맞춰 보습을 마쳐요.');
  if (preferences.fragrancePreference === 'fragrance_free') chosenCare.push('향료를 피하고 싶다고 답해주셨어요. 평소 쓰던 것에도 향료 무첨가 표시가 있는지 살펴보고, 수건이나 세안 물에 향을 따로 보태지 않는 순서로 준비해요.');
  if (preferences.budgetKRW === 0) chosenCare.push('새로 살 물건 없이 해보고 싶다는 선택에 맞춰 깨끗한 수건과 물부터 챙겼어요. 사용하던 물건을 제자리에 차려 두면 오늘 순서를 시작할 수 있어요.');
  if (chosenCare.length) sections.dry.splice(1, 0, { title: '당신이 고른 사용감', paragraphs: chosenCare });
  sections.theme.unshift({ title: themeName + '에서 고른 색', paragraphs: [
    primary.reason, primary.styling,
    ...(support.length ? ['함께 나온 기운에서 고른 보조색은 ' + support.join(', ') + '이에요. 옷깃 안쪽이나 가방끈에 작은 면적으로 대보고 첫 색과 나란히 보세요. 보조색은 마음이 가는 하나만 남겨도 주인공의 색이 잘 보여요.'] : []),
    primary.occasion,
  ] });
  sections.makeup.unshift({ title: '지금 가진 색으로 시작해요', paragraphs: [result.makeup.step + ' ' + result.makeup.why +
    (result.makeup.optional ? ' ' + result.makeup.optional : ' 이 한 곳에서 마쳐도 좋아요.'),
    '화장을 쉬고 싶다면 ' + colors[0].name + ' 계열 옷감이나 소품을 얼굴 가까이 대보세요. 같은 빛을 스카프 끝에 두면 피부에 색을 얹지 않고도 오늘의 분위기를 가져갈 수 있어요.'] });
  sections.makeup.splice(1, 0, { title: '내 옷장에서 맞춰 보는 한 벌', paragraphs: [
    colors[2].name + ' 계열의 재킷이나 가디건을 바탕으로 입고, ' + colors[0].name + ' 계열을 얼굴 가까운 스카프에 놓아 보세요. 색이 강하게 느껴진다면 스카프를 가방 손잡이에 묶어 면적을 줄여요.',
    support.length ? '함께 나온 후보색 ' + support.join(' · ') + ' 중 옷장에 있는 색 하나를 골라요. 같은 재킷에 그 색 셔츠와 흰 셔츠를 번갈아 대보고, 자연광에서 마음에 든 조합을 남겨요.'
      : colors[1].name + ' 계열을 가방이나 신발 한 곳에만 더해 두 조합을 비교해 보세요.',
  ] });
  const minutes = preferences.routineMinutes;
  const time = typeof minutes === 'number' ? '선택한 ' + minutes + '분 안에서, ' : '아직 시간을 정하지 않았다면, ';
  sections.shine.unshift({ title: '당신이 고른 관리 순서', paragraphs: [
    time + result.priorities[0].reason + ' 아침에는 ' + result.routine.morning.map(card => card.title).join(' → ') + ' 순서예요.',
    '저녁에는 ' + result.routine.evening.map(card => card.title).join(' → ') + ' 순서로 돌아가요. 낮에 색조를 사용했다면 그 제품에 적힌 방법으로 먼저 지워주세요.',
  ] });
  return {
    title: '오늘의 얼굴에 ' + primary.accent + ' 한 겹',
    deck: themeName + '에서 고른 색과, 오늘의 피부 느낌을 살피는 법, 향료를 넣지 않는 립밤과 바디 바의 제조 과정을 담았어요.',
    palette: { elementNames: themeName, colors },
    chapters,
    recipes: structuredClone(PREVIEW_COSMETIC_RECIPES),
  };
}

export function hasCompleteBeautyLetter(letter) {
  const expected = BEAUTY_CHAPTERS_V3;
  if (letter?.chapters?.length !== expected.length || letter.recipes?.length !== PREVIEW_COSMETIC_RECIPES.length) return false;
  const paragraphs = [];
  for (const [index, chapter] of letter.chapters.entries()) {
    if (chapter.id !== expected[index].id || !chapter.sections.length) return false;
    for (const section of chapter.sections) paragraphs.push(...section.paragraphs);
  }
  return paragraphs.every(text => typeof text === 'string' && text.trim().length > 0)
    && new Set(paragraphs).size === paragraphs.length && paragraphs.join('').length >= 20000;
}
