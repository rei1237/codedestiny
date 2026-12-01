import { PREVIEW_COSMETIC_RECIPES } from './cosmetic-recipes.js';
import { BEAUTY_CHAPTERS_V3 } from './letter-v3-copy.js';

const palettes = {
  wood: {
    styling: '대표색은 여린 살구, 곁에 둘 보조색은 세이지 그린, 바탕에 넓게 둘 중립색은 볏짚 크림이에요. 따뜻한 쪽은 살구색 립과 크림 셔츠, 무광 골드 귀걸이를 함께 보세요. 같은 자리에서 시원한 쪽을 보고 싶다면 립은 그대로 두고 셔츠만 푸른 기가 도는 세이지로 바꿔요. 마지막에 은색 장식을 대어 어느 쪽에서 얼굴 윤곽이 편안해 보이는지 비교해요.',
    element: '목(木)', accent: '살구빛', colors: [['여린 살구', '#eda585'], ['세이지 그린', '#84947f'], ['볏짚 크림', '#e9dcbd']],
    reason: '목은 작은 싹이 펼쳐지며 자리를 넓히는 모습을 떠올리게 해요. 어린 잎을 닮은 세이지에 꽃잎처럼 보이는 살구빛을 이웃시켰어요. 싹의 초록을 그대로 눈가에 얹기 부담스럽다면 목 가까운 셔츠에 세이지를, 작고 따뜻한 색은 가방 장식이나 볼에 두어 보세요.',
    occasion: '첫 모임에 갈 때에는 환한 셔츠 위로 여린 초록을 좁게 보이게 해보세요. 먼저 인사할 사람의 이름을 적은 수첩에도 같은 색 책갈피를 꽂아두면, 낯선 자리에서 내가 먼저 건네기로 한 한마디를 떠올리기 쉬워요.',
  },
  fire: {
    styling: '대표색은 코랄 레드, 곁에 둘 보조색은 말린 석류, 바탕에 넓게 둘 중립색은 살구 크림이에요. 코랄 립에 연한 크림색 블라우스와 작은 금빛 장식을 맞추면 따스함이 이어져요. 코랄이 얼굴에서 유난히 떠 보이는 날은 입술만 푸른 기 도는 석류색으로 바꿔 보세요. 은빛 귀걸이를 마지막에 대어 밝은 장식과 짙은 입술 중 어느 쪽에 시선이 먼저 가는지 살펴요.',
    element: '화(火)', accent: '산호빛', colors: [['코랄 레드', '#cd6558'], ['말린 석류', '#92545d'], ['살구 크림', '#f0c7aa']],
    reason: '화는 어두운 곳에서도 서로의 얼굴을 알아보게 하는 불빛을 떠올리게 해요. 맑은 코랄과 깊은 석류색을 같은 온기의 서로 다른 농도로 골랐어요. 강한 색을 넓게 두르면 옷이 먼저 보일 수 있으니 얼굴 곁에서는 작은 면적으로, 더 많은 색을 즐기고 싶으면 외투 안의 셔츠로 옮겨요.',
    occasion: '발표를 준비하는 날에는 밝은 색 하나로 말할 때 움직이는 곳을 짚어봐요. 손에 든 자료 표지나 입술 가운데 한 곳이면 돼요. 청중을 만나기 전 그 색을 보며 가장 전하고 싶은 문장을 먼저 입으로 읽어보세요.',
  },
  earth: {
    styling: '대표색은 밤 껍질, 곁에 둘 보조색은 황토 장미, 바탕에 넓게 둘 중립색은 모래 베이지이에요. 따뜻한 갈색 재킷에는 벽돌빛에 가까운 장미색 립과 무광 황동 장식을 먼저 대봐요. 얼굴에 노란 빛이 과하게 도는 듯하면 립은 그대로 두고 옷깃만 회갈색으로 바꿔요. 같은 창가에서 은빛 단추나 귀걸이 하나를 더했을 때 눈가에 시선이 머무는지도 봐요.',
    element: '토(土)', accent: '고운 흙빛', colors: [['모래 베이지', '#d9bc99'], ['밤 껍질', '#825b48'], ['황토 장미', '#b37b66']],
    reason: '토는 손바닥에 담은 흙처럼 많은 색을 조용히 받쳐주는 바탕으로 읽었어요. 모래 베이지를 넓은 배경으로 놓고 밤 껍질빛으로 경계를 잡으면 차분함 속에서도 윤곽이 살아나요. 볼 가까이에 온기를 남기고 싶다면 회색이 적고 붉은 기가 살짝 섞인 황토 장미색을 비교해 보세요.',
    occasion: '서로의 일정을 조율하는 자리에는 오래 앉아도 편한 소재를 먼저 정해요. 부드러운 베이지 니트에 짙은 갈색 수첩을 들고, 합의하고 싶은 내용을 그 안에 한 줄 적으세요. 차분한 바탕은 상대가 말할 동안 마음을 가라앉힐 작은 표식이 될 수 있어요.',
  },
  metal: {
    styling: '대표색은 진주 회색, 곁에 둘 보조색은 안개 분홍, 바탕에 넓게 둘 중립색은 회갈색이에요. 진주 회색 옷깃에 차분한 분홍색 립과 작은 은색 고리를 두르면 차가운 빛이 이어져요. 얼굴이 평소보다 창백해 보이면 립을 살구 기가 도는 분홍으로 바꿔요. 옷을 다시 갈아입기 전, 얇은 금빛 목걸이 하나로도 인상이 한결 부드러워지는지 비교할 수 있어요.',
    element: '금(金)', accent: '은회색빛', colors: [['진주 회색', '#c9c7c6'], ['회갈색', '#94877d'], ['안개 분홍', '#d8b5bb']],
    reason: '금의 정돈된 윤곽은 반짝이는 은색만으로 표현할 필요가 없어요. 빛을 낮춘 진주 회색을 목 근처에, 음영처럼 보이는 회갈색을 테두리에 두면 말끔한 선이 생겨요. 너무 엄격해 보이는 날에는 안개 분홍을 작은 면적으로 더해 말투의 부드러움이 남을 자리를 만들어요.',
    occasion: '중요한 결정을 정리할 날에는 금속 장식을 여러 개 달기보다 선이 고운 것 하나만 남겨요. 단정한 회색 옷 소매를 정리하면서 오늘 꼭 물어볼 질문을 한 줄 확인해 보세요. 옷의 선과 함께 생각의 순서를 가다듬는 준비예요.',
  },
  water: {
    styling: '대표색은 말린 장미, 곁에 둘 보조색은 물안개 보라, 바탕에 넓게 둘 중립색은 짙은 물빛이에요. 짙은 남색 상의에는 푸른 기가 도는 말린 장미색 립과 은빛 펜던트를 먼저 대보세요. 따뜻한 인상을 남기고 싶다면 같은 남색 옷을 입은 채 립만 갈색이 섞인 장미색으로 바꿔요. 작은 금빛 귀걸이를 마지막에 더한 뒤 원래 조합과 번갈아 보면 편한 쪽을 고르기 쉬워요.',
    element: '수(水)', accent: '장밋빛', colors: [['말린 장미', '#a96176'], ['물안개 보라', '#a39bb3'], ['짙은 물빛', '#566578']],
    reason: '수는 달빛 아래 색이 천천히 번지는 물결에서 출발했어요. 푸른 회색에 물안개 보라를 놓고, 입술 근처에는 그 두 색과 자연스럽게 이어질 말린 장미를 골랐어요. 수에 분홍이라는 뜻이 정해져 있는 것은 아니에요. 물의 차분한 명암을 얼굴 곁에서 쓰기 쉽게 옮긴 선택이에요.',
    occasion: '상대의 이야기를 오래 듣고 싶은 약속이라면 깊은 물빛을 옷의 바탕에, 장밋빛을 작은 포인트에 두세요. 가방을 한 번 내려놓고 상대를 마주 볼 수 있게 손을 비우는 준비를 곁들이면 조용한 색의 의도를 일상에서 살릴 수 있어요.',
  },
};

export const LETTER_SKIN_REFERENCES = [
  { id: 'aad-dry-letter', title: '미국피부과학회 · 건조함이 느껴질 때', url: 'https://www.aad.org/public/everyday-care/skin-care-basics/dry/dermatologists-tips-relieve-dry-skin', checkedAt: '2026-12-01' },
  { id: 'aad-oily-letter', title: '미국피부과학회 · 번들거림이 느껴질 때', url: 'https://www.aad.org/public/everyday-care/skin-care-basics/dry/oily-skin', checkedAt: '2026-12-01' },
];

export function buildBeautyLetter(result, preferences) {
  const [primary, ...additional] = result.theme.candidates.map(element => palettes[element]);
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
