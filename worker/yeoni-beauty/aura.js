import { AURA_CHAPTERS } from '../../lib/lifestyle/yeoni-aura-chapters.mjs';
import { buildBeautyMakeup, MAKEUP_USE_REFERENCE } from '../../lib/lifestyle/yeoni-beauty-suggestions.mjs';
import { beautyPalettes } from '../../lib/lifestyle/yeoni-beauty-palettes.mjs';
import { parseYeoniBeautyPreferences } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { HANDMADE_COSMETIC_RECIPES, COSMETIC_HYGIENE_REFERENCE } from './cosmetic-recipes.js';

const elements = {
  wood:['목','먼저 물꼬를 트는 쪽에 힘이 실려요.','질문을 연달아 건네기 전에 첫 대답에 잠깐 머물러 보세요.'],
  fire:['화','반가운 얼굴을 보면 표정이 먼저 환해지는 쪽이에요.','상대가 조용한 날에는 먼저 미소 짓고 대답할 자리를 남겨 보세요.'],
  earth:['토','약속한 일을 챙기는 모습에서 편안함이 전해져요.','다른 사람의 몫까지 맡기 전에 내가 원하는 시간도 한 번 말해 보세요.'],
  metal:['금','무엇을 좋아하는지 분명하게 말할 때 인상이 또렷해져요.','취향을 말한 뒤에는 상대가 고른 것에서 마음에 드는 부분도 하나 짚어 보세요.'],
  water:['수','상대가 지나가듯 한 말을 기억했다가 되묻는 섬세함이 있어요.','오래 듣기만 한 날에는 내 이야기도 한 문장 건네 보세요.'],
};
const stars = {
  hongyeom:['홍염살','감정을 표현하는 온도','마음에 드는 점을 구체적으로 한 가지만 말해 보세요. 짧은 한마디로도 온도가 충분히 전해져요.'],
  nyeonsal:['년살(도화)','사람들 눈에 띄는 표현','여럿이 있는 자리에서 한 사람의 말을 끝까지 들어 보세요. 받은 시선을 관심으로 돌려줄 때 인상이 오래 남아요.'],
  hwagaesal:['화개살','혼자 다듬어 온 취향','최근에 오래 들여다본 그림이나 음악을 하나만 소개해 보세요. 이야기를 크게 꾸미지 않아도 대화할 거리가 생겨요.'],
  munchang:['문창귀인','말을 고르고 정리하는 힘','상대가 들려준 이야기를 한 문장으로 되짚어 보세요. 정확히 기억한 한마디가 긴 칭찬보다 반갑게 들려요.'],
  yeokmasal:['역마살','움직이며 발견하는 즐거움','늘 가던 곳 대신 함께 걸을 짧은 길을 제안해 보세요. 먼저 상대의 일정과 걸음을 물으면 제안이 한결 편안해져요.'],
  cheoneul:['천을귀인','도움을 알아보고 주고받는 태도','고마웠던 일을 구체적으로 떠올려 이름을 불러 인사해 보세요. 도움을 줄 때에는 상대가 원하는지부터 물어봐요.'],
};

// Mood direction follows the main palette element; personality presentation follows the leading counted element.
const moods = {
  wood:{keywords:'싱그럽고 곧게 자라는 분위기',silhouette:'어깨선이 자연스럽게 떨어지는 셔츠, 세로로 길게 이어지는 카디건처럼 위아래로 흐르는 선이 잘 어울려요.',texture:'면·린넨·가벼운 니트처럼 숨 쉬는 소재, 무광 나무 단추나 라탄 소품이 기운을 이어 줘요.',hair:'정수리에 볼륨을 조금 살리고 끝은 가볍게 흩어지게 두면 자라는 느낌이 살아나요. 앞머리나 잔머리를 너무 매끈하게 붙이지 않아요.',scent:'풀잎·녹차·허브처럼 초록빛 향의 방향을 살펴봐요.'},
  fire:{keywords:'환하고 따뜻하게 시선을 모으는 분위기',silhouette:'허리선을 살짝 드러내는 블라우스나 목선이 트인 상의처럼 얼굴 쪽으로 빛이 모이는 선이 잘 어울려요.',texture:'은은한 광택이 도는 새틴, 얇은 실크, 금빛 장식처럼 빛을 머금는 소재가 기운을 이어 줘요.',hair:'얼굴 옆으로 흐르는 웨이브나 살짝 올린 반묶음으로 표정이 잘 보이게 해요.',scent:'시트러스·꽃잎처럼 밝게 퍼지는 향의 방향을 살펴봐요.'},
  earth:{keywords:'편안하고 믿음직한 분위기',silhouette:'몸을 너무 조이지 않는 일자 바지, 넉넉한 니트처럼 안정감 있는 가로선과 둥근 선이 잘 어울려요.',texture:'캐시미어·스웨이드·도톰한 울처럼 손에 닿는 감촉이 부드러운 소재가 기운을 이어 줘요.',hair:'단정한 로우 포니테일이나 귀 뒤로 넘긴 머리처럼 손이 많이 가지 않는 정돈이 신뢰감을 더해요.',scent:'우디·곡물·바닐라처럼 포근하게 가라앉는 향의 방향을 살펴봐요.'},
  metal:{keywords:'정돈되고 또렷한 분위기',silhouette:'어깨가 반듯한 재킷, 칼라가 선명한 셔츠처럼 각이 살아 있는 선이 잘 어울려요.',texture:'잘 다린 코튼, 매끈한 울 개버딘, 은빛 금속 장식처럼 맑고 단단한 소재가 기운을 이어 줘요.',hair:'가르마를 분명하게 타고 끝선을 가지런히 맞추면 인상이 또렷해져요.',scent:'화이트 머스크·비누 향처럼 깨끗하게 떨어지는 향의 방향을 살펴봐요.'},
  water:{keywords:'깊고 유연하게 스며드는 분위기',silhouette:'몸을 따라 흐르는 롱 스커트, 드레이프가 지는 블라우스처럼 물결치는 선이 잘 어울려요.',texture:'저지·벨벳·시폰처럼 흐르듯 떨어지는 소재와 진주 장식이 기운을 이어 줘요.',hair:'윤기를 살린 긴 생머리나 낮게 흘러내리는 웨이브로 차분한 깊이를 보여 줘요.',scent:'아쿠아·이끼·은은한 머스크처럼 조용히 남는 향의 방향을 살펴봐요.'},
};
const charms = {
  wood:['먼저 시작하고 키워 가는 힘','새 모임에서 분위기를 여는 역할을 맡을 때 매력이 돋보여요. 계획을 말할 때 “같이 해 볼래요?”로 끝맺어 보세요. 앞서가는 힘이 다정함으로 전해져요.'],
  fire:['사람을 환하게 만드는 표현력','반가움을 먼저 표현하는 순간이 가장 멋있어요. 다만 말의 속도가 빨라질 때는 한 문장을 마친 뒤 숨을 한 번 고르면 열정이 더 깊어 보여요.'],
  earth:['곁에 있으면 편안해지는 포용력','약속을 지키고 끝까지 들어 주는 모습이 큰 매력이에요. 내 의견도 한 문장으로 분명히 말해 주면 편안함 위에 존재감이 더해져요.'],
  metal:['기준이 분명한 결단력','좋고 싫음을 정확히 말할 때 인상이 선명해져요. 상대가 고른 것의 좋은 점을 먼저 짚고 내 선택을 말하면 단호함이 세련된 안목으로 보여요.'],
  water:['깊이 헤아리는 공감력','상대의 말을 기억했다가 다시 묻는 섬세함이 가장 큰 매력이에요. 생각이 정리되면 짧게라도 먼저 꺼내 보세요. 신비로움이 거리감이 아니라 깊이로 느껴져요.'],
};

// Choose the Korean particle from the final syllable so generated sentences read naturally.
function josa(word, withFinal, withoutFinal) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (code >= 0 && code <= 11171 && code % 28 !== 0 ? withFinal : withoutFinal);
}
export const AURA_CONTENT_VERSION = 'yeoni-aura-v6';
export const AURA_EDITION = 'aura-v6';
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
  const mainMood = moods[theme.candidates[0]];
  if (!mainMood) return null;
  const makeup = buildBeautyMakeup(theme.candidates[0], preferences.routineMinutes);
  const signs = facts.stars.filter(hit => Object.hasOwn(stars,hit.id) && Object.hasOwn(positionNames,hit.position));
  // 같은 신살이 두 기둥에 있으면 한 문단으로 묶는다 — 같은 풀이를 두 번 읽히지 않는다.
  const signNotes = [...new Set(signs.map(hit => hit.id))].map(id => {const [name,meaning,practice]=stars[id];return signs.filter(hit => hit.id === id).map(hit => positionNames[hit.position]).join('·')+'에서 '+josa(name,'을','를')+' 확인했어요. '+josa(meaning,'이','가')+' 남다른 별이에요. '+practice;});
  const texture = preferences.texturePreference === 'rich' ? '촉촉하고 감싸는 느낌을 좋아한다면 크림 타입 블러셔를 소량 찍어 펴 보세요.' : preferences.texturePreference === 'light' ? '가볍게 마무리하고 싶다면 얇게 펴지는 틴트나 작은 파우더 블러셔를 하나만 골라요.' : '평소 손이 가는 립이나 블러셔 중 하나를 골라 한쪽에만 얇게 발라 보세요.';
  const sections = [
    [main.occasion,typeof preferences.routineMinutes === 'number' ? '준비 시간은 '+preferences.routineMinutes+'분으로 골랐어요. 오늘 가장 보여주고 싶은 인상을 떠올리고 입술과 옷깃 중 먼저 손볼 곳을 정해요.' : '거울 앞에서 오늘 만날 사람을 한 명 떠올려요. 반가움을 보이고 싶은 날과 차분히 듣고 싶은 날에는 같은 색도 쓰는 면적이 달라져요.'],
    ['천간 네 글자와 지지의 중심 기운을 세고, 태어난 달의 지지는 두 번 반영했어요. '+Object.entries(elements).map(([id,[label]])=>label+' '+counts[id]).join(' · ')+'의 아홉 칸이에요.',
      ...leading.map(id=>elements[id][0]+' 기운이 두드러져요. '+elements[id][1]+' '+elements[id][2]),'사람들이 당신에게서 가장 먼저 느끼는 빛이 이 기운이에요. 태어난 계절과 명식의 균형까지 겹쳐 보니 당신을 부르는 색이 떠올랐어요.'],
    [main.reason,main.styling,...support.map(item=>'함께 살펴볼 후보는 '+item.element+'이에요. '+item.colors[1][0]+'을 작은 소품에 두고 같은 옷에서 인상이 어떻게 달라지는지 비교해 보세요.')],
    [makeup.product+'부터 살펴봐요. '+makeup.why+' '+makeup.step,texture,preferences.fragrancePreference==='fragrance_free'?'향을 피하고 싶다고 답했어요. 제품 라벨에서 향료 무첨가 표시와 사용 부위를 확인해요.':'사용감은 직접 써 보고 가장 편했던 제품을 기준으로 고르세요. 익숙한 질감일수록 색이 자연스럽게 얹혀요.',preferences.budgetKRW===0?'이번에는 새로 사지 않고 갖고 있는 색조를 한 겹만 써요.':'색조를 더 고를 때는 같은 계열의 제품을 두 개 사기 전에 보유한 색과 비교해요.'],
    [josa(mainMood.keywords,'이','가')+' '+main.element+'에서 고른 색과 가장 잘 이어져요. '+mainMood.silhouette, mainMood.texture, mainMood.hair, preferences.fragrancePreference==='fragrance_free'?'향을 피하고 싶다고 답해 향 대신 소재의 촉감과 색으로 분위기를 완성해요.':mainMood.scent+' 향은 성분과 피부 반응을 먼저 확인하고 고르세요.',
      ...leading.map(id=>'성격에서 먼저 보이는 매력은 '+charms[id][0]+'이에요. '+charms[id][1]),
      '분위기는 한 곳만 바꿔도 달라져요. 이번 주에는 실루엣·소재·헤어 가운데 하나만 바꿔 보고, 주변에서 들은 말을 기록해 두세요.'],
    signNotes.length?signNotes:['이번 명식은 신살의 도움 없이 '+elements[leading[0]][0]+' 기운이 인상을 그대로 이끌어요. 그만큼 말투와 표정이 꾸밈없이 전해지는 사람이에요. 첫인사 한마디를 평소 말투 그대로 건네 보세요.'],
    [signNotes.length?'오늘 만날 사람 앞에서 앞 장의 제안을 한 가지만 시험해 봐요.':'첫인사를 건넨 뒤에는 상대의 대답에서 궁금한 부분을 하나 골라 되물어 봐요.','상대의 대답이 짧다면 주제를 바꾸기 전에 잠깐 기다려 보세요. 말이 길어진다면 그 안의 한 단어를 골라 더 물어요.','집에 돌아오면 상대의 마음을 추측하기보다 내가 편하게 말한 순간을 적어 봐요.'],
    ['옷 전체를 갈아입기 전에 오늘 입을 재킷을 먼저 골라요. 액세서리를 잠시 내려놓고, 목선 위에 남길 색을 정하면 준비 순서가 단순해져요.','평소 옷에 '+josa(palette.colors[0].name,'을','를')+' 작게 더한 조합과, '+josa(palette.colors[1].name,'을','를')+' 얼굴 가까이 둔 조합을 같은 빛 아래에서 비교해요.'],
    [preferences.texturePreference==='light'?'가벼운 마무리를 좋아한다고 답해 입술에 얇게 쓰는 밀랍 립밤부터 소개해요.':'촉촉하게 감싸는 느낌과 가까운 고형 바디 바도 함께 담았어요.',
      '두 처방 모두 물을 섞지 않는 오일·버터·밀랍 배합이에요. 물이 들어가는 로션이나 스킨은 집에서 미생물 관리가 어려워 이 리포트에서는 다루지 않아요.',
      '직접 만든 화장품은 본인만 사용하고 판매하거나 선물하지 마세요. 화장품을 만들어 파는 일은 관련 법령에 따른 등록과 품질 관리가 필요해요.',
      '처음 쓰기 전에는 팔 안쪽에 조금 발라 하루 동안 붉어짐이나 가려움이 없는지 확인해요. 성분이 내 피부에 맞는지는 이 확인으로 정하세요.'],
    ['내가 고른 색, 함께 쓴 제품, 그날 나눈 첫마디를 나란히 적어 보세요. 다시 해 보고 싶은 조합 하나면 충분해요.','다시 손이 가는 그 조합이 '+main.element+' 기운을 가장 잘 살리는 당신의 색이에요. 사진으로 남겨 두면 다음 약속 날 바로 꺼내 입을 수 있어요.'],
  ];
  const chapters = AURA_CHAPTERS.map((ch,i)=>({...ch,sections:[{title:ch.title,paragraphs:sections[i]}]}));
  const deck=main.element+'에서 고른 색을 출발점으로, 어울리는 분위기와 성격의 매력, 손으로 만드는 천연 화장품까지 함께 살펴요.';
  const recipes = structuredClone(preferences.texturePreference==='rich' ? [...HANDMADE_COSMETIC_RECIPES].reverse() : HANDMADE_COSMETIC_RECIPES);
  return {version:4, contentVersion:AURA_CONTENT_VERSION,summary:deck,letter:{title:'오늘의 나에게 '+main.accent+' 한 겹', deck,palette,chapters,recipes},references:[MAKEUP_USE_REFERENCE,COSMETIC_HYGIENE_REFERENCE]};
}
