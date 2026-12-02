import { AURA_CHAPTERS } from '../../lib/lifestyle/yeoni-aura-chapters.mjs';
import { buildBeautyMakeup, MAKEUP_USE_REFERENCE } from '../../lib/lifestyle/yeoni-beauty-suggestions.mjs';
import { beautyPalettes } from '../../lib/lifestyle/yeoni-beauty-palettes.mjs';
import { parseYeoniBeautyPreferences } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';

const elements = {
  wood:['목','먼저 물꼬를 트는 쪽에 힘이 실려요.','질문을 연달아 건네기 전에 첫 대답에 잠깐 머물러 보세요.'],
  fire:['화','반가운 얼굴을 보면 표정이 먼저 환해지는 쪽이에요.','상대가 조용한 날에는 먼저 미소 짓고 대답할 자리를 남겨 보세요.'],
  earth:['토','약속한 일을 챙기는 모습에서 편안함이 전해져요.','다른 사람의 몫까지 맡기 전에 내가 원하는 시간도 한 번 말해 보세요.'],
  metal:['금','무엇을 좋아하는지 분명하게 말할 때 인상이 또렷해져요.','취향을 말한 뒤에는 상대가 고른 것에서 마음에 드는 부분도 하나 짚어 보세요.'],
  water:['수','상대가 지나가듯 한 말을 기억했다가 되묻는 섬세함이 있어요.','오래 듣기만 한 날에는 내 이야기도 한 문장 건네 보세요.'],
};
const stars = {
  hongyeom:['홍염살','감정을 표현하는 온도','마음에 드는 점을 구체적으로 한 가지만 말해 보세요. 상대도 같은 마음이라고 짐작할 필요는 없어요.'],
  nyeonsal:['년살(도화)','사람들 눈에 띄는 표현','여럿이 있는 자리에서 한 사람의 말을 끝까지 들어 보세요. 시선을 받는 힘을 관심을 돌려주는 데 쓸 수 있어요.'],
  hwagaesal:['화개살','혼자 다듬어 온 취향','최근에 오래 들여다본 그림이나 음악을 하나만 소개해 보세요. 이야기를 크게 꾸미지 않아도 대화할 거리가 생겨요.'],
  munchang:['문창귀인','말을 고르고 정리하는 힘','상대가 들려준 이야기를 한 문장으로 되짚어 보세요. 정확히 기억한 한마디가 긴 칭찬보다 반갑게 들릴 때가 있어요.'],
  yeokmasal:['역마살','움직이며 발견하는 즐거움','늘 가던 곳 대신 함께 걸을 짧은 길을 제안해 보세요. 먼저 상대의 일정과 걸음을 물으면 제안이 한결 편안해져요.'],
  cheoneul:['천을귀인','도움을 알아보고 주고받는 태도','고마웠던 일을 구체적으로 떠올려 이름을 불러 인사해 보세요. 도움을 줄 때에는 상대가 원하는지부터 물어봐요.'],
};
export const auraStarIds = Object.keys(stars);
const positionNames = {year:'년주',month:'월주',day:'일주',hour:'시주'};

export function buildAuraLetter(theme, facts, choices) {
  const preferences = parseYeoniBeautyPreferences(choices);
  const counts = facts?.counts;
  if (!preferences || !theme?.candidates?.length || !theme.candidates.every(id => Object.hasOwn(beautyPalettes,id))
    || !Object.keys(elements).every(id => Number.isInteger(counts?.[id]) && counts[id] >= 0)
    || Object.values(counts).reduce((sum,n) => sum+n,0) !== 9 || !Array.isArray(facts.stars)) return null;
  const ranked = Object.keys(elements).sort((a,b) => counts[b]-counts[a]);
  const leading = ranked.filter(id => counts[id] === counts[ranked[0]]);
  const [main, ...support] = theme.candidates.map(id => beautyPalettes[id]);
  const palette = {elementNames:theme.candidates.map(id=>elements[id][0]).join(' · '),
    colors:[...main.colors,...support.map(item => item.colors[1])].map(([name,hex])=>({name,hex}))};
  const makeup = buildBeautyMakeup(theme.candidates[0], preferences.routineMinutes);
  const signs = facts.stars.filter(hit => Object.hasOwn(stars,hit.id) && Object.hasOwn(positionNames,hit.position));
  const signNotes = signs.map(hit => {const [name,meaning,practice]=stars[hit.id];return positionNames[hit.position]+'에서 '+name+'을 확인했어요. 전통적으로 '+meaning+'과 연결해 읽어요. '+practice;});
  const texture = preferences.texturePreference === 'rich' ? '촉촉하고 감싸는 느낌을 좋아한다면 크림 타입 블러셔를 소량 찍어 펴 보세요.' : preferences.texturePreference === 'light' ? '가볍게 마무리하고 싶다면 얇게 펴지는 틴트나 작은 파우더 블러셔를 하나만 골라요.' : '평소 손이 가는 립이나 블러셔 중 하나를 골라 한쪽에만 얇게 발라 보세요.';
  const sections = [
    [main.occasion,typeof preferences.routineMinutes === 'number' ? '준비 시간은 '+preferences.routineMinutes+'분으로 골랐어요. 오늘 가장 보여주고 싶은 인상을 떠올리고 입술과 옷깃 중 먼저 손볼 곳을 정해요.' : '거울 앞에서 오늘 만날 사람을 한 명 떠올려요. 반가움을 보이고 싶은 날과 차분히 듣고 싶은 날에는 같은 색도 쓰는 면적이 달라져요.'],
    ['천간 네 글자와 지지의 중심 기운을 세고, 태어난 달의 지지는 두 번 반영했어요. '+Object.entries(elements).map(([id,[label]])=>label+' '+counts[id]).join(' · ')+'의 아홉 칸이에요.',
      ...leading.map(id=>elements[id][0]+' 기운이 두드러져요. '+elements[id][1]+' '+elements[id][2]),'분포는 눈에 잘 보이는 성향을 살피는 첫 단서예요. 색은 계절과 명식의 균형을 따로 살펴 고릅니다.'],
    [main.reason,main.styling,...support.map(item=>'함께 살펴볼 후보는 '+item.element+'이에요. '+item.colors[1][0]+'을 작은 소품에 두고 같은 옷에서 인상이 어떻게 달라지는지 비교해 보세요.')],
    [makeup.product+'부터 살펴봐요. '+makeup.why+' '+makeup.step,texture,preferences.fragrancePreference==='fragrance_free'?'향을 피하고 싶다고 답했어요. 제품 라벨에서 향료 무첨가 표시와 사용 부위를 확인해요.':'사용감은 실제로 써 본 경험을 기준으로 고르세요. 사주의 기운으로 피부 상태나 성분 적합성을 판단하지 않아요.',preferences.budgetKRW===0?'이번에는 새로 사지 않고 갖고 있는 색조를 한 겹만 써요.':'색조를 더 고를 때는 같은 계열의 제품을 두 개 사기 전에 보유한 색과 비교해요.'],
    signNotes.length?signNotes:['이번 명식에서는 이 리포트가 표현 습관에 연결하는 신살을 확인하지 못했어요. 이런 경우 실제로 확인된 오행과 대화 습관을 중심으로 살펴요.'],
    [signNotes.length?'오늘 만날 사람 앞에서 앞 장의 제안을 한 가지만 시험해 봐요.':'첫인사를 건넨 뒤에는 상대의 대답에서 궁금한 부분을 하나 골라 되물어 봐요.','상대의 대답이 짧다면 주제를 바꾸기 전에 잠깐 기다려 보세요. 말이 길어진다면 그 안의 한 단어를 골라 더 물어요.','집에 돌아오면 상대의 마음을 추측하기보다 내가 편하게 말한 순간을 적어 봐요.'],
    ['옷 전체를 갈아입기 전에 오늘 입을 재킷을 먼저 골라요. 액세서리를 잠시 내려놓고, 목선 위에 남길 색을 정하면 준비 순서가 단순해져요.','평소 옷에 '+palette.colors[0].name+'을 작게 더한 조합과, '+palette.colors[1].name+'을 얼굴 가까이 둔 조합을 같은 빛 아래에서 비교해요.'],
    ['내가 고른 색, 함께 쓴 제품, 그날 나눈 첫마디를 나란히 적어 보세요. 다시 해 보고 싶은 조합 하나면 충분해요.','오행 배색은 취향을 넓혀 보는 제안이에요. 직접 입어 보고 마음이 가는 쪽을 내 기준으로 남겨요.'],
  ];
  const chapters = AURA_CHAPTERS.map((ch,i)=>({...ch,sections:[{title:ch.title,paragraphs:sections[i]}]}));
  const deck=main.element+'에서 고른 색을 출발점으로, 나에게 편안한 화장품과 대화의 첫마디를 함께 살펴요.';
  return {version:4, contentVersion:'yeoni-aura-v4',summary:deck,letter:{title:'오늘의 나에게 '+main.accent+' 한 겹', deck,palette,chapters,recipes:[]},references:[MAKEUP_USE_REFERENCE]};
}
