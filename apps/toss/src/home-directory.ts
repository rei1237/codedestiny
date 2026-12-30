import {fullGameShelf,miniGameRoutes} from '../canonical/mini-games.mjs';
import {normalize,rankServices} from '../../../lib/search/service-search.mjs';
export type Destination='recipes'|'diary'|'app/home-widget'|'consultations/stories'|'olympus'|'meditation/cosmic'|'meditation/neville'|'saju/sections'|'ziwei/sections'|'moonlight/season-1'|'oracle/turtle'|'oracle/royal-tea'|'oracle/kemet'|'nakshatra/muhurta'|'nakshatra/vvip-codex'|'nakshatra/resolve'|'nakshatra/compat'|'nakshatra/lord-report'|'nakshatra/dasha-map'|'nakshatra/ai'|'yoga-guru'|'destiny-compass'|'dream/tarot'|'oracle/sikojen-povailu'|'oracle/ifa'|'mbti/animals'|'today'|'oracle/rune'|'saju/career-style'|'saju/animal-destiny'|'music'|'astrology'|'vedic'|'nakshatra/codex'|'novel'|'insights/famous-saju'|'saju/basic/play'|'daily'|'ziwei/chart'|'manse'|'sukuyo'|'human-design'|'pet-saju'|'tarot-library'|'flower'|'bias'|'maya'|'omikuji'|'psychotest'|'saju-fpti'|'library'|'settings';
const fortuneServices = [
  {id:'diary' as const,title:'운기 다이어리',question:'오늘은 어떤 하루였나요?',picture:'/assets/tarot-self-esteem-320.webp',body:'오늘의 마음과 계획을 기록하고 날짜별로 다시 읽기'},
  {id:'meditation/cosmic' as const,title:'코스믹 소울 명상',question:'잠시 마음을 비우고 싶다면?',picture:'/images/expert-consulting/vedic-nakshatra-temple.webp',body:'네 가지 의도로 떠나는 30분·60분 명상과 저널'},
  {id:'saju/sections' as const,title:'사주 리포트',question:'내 사주를 더 깊이 읽는다면?',picture:'/images/service-introductions/tea-saju-320.webp',keywords:'돈 재물운 금전운',body:'사주 원국 풀이 · 재물운 보물지도와 그림 프롬프트 · 여행지와 스킬 트리'},
  {id:'ziwei/sections' as const,title:'자미두수 상세 풀이',question:'내 삶의 큰 흐름은 언제 바뀔까?',picture:'/images/service-introductions/ziwei-ai-320.webp',body:'대한의 흐름과 열두 궁의 해석'},
  {id:'meditation/neville' as const,title:'네빌 명상 실습',question:'원하는 장면을 그려 볼까요?',picture:'/assets/root-card-yeoni.webp',focus:'50% 20%',body:'단계별 호흡과 상상으로 이어지는 30분·60분 안내'},
  {id:'today' as const,title:'오늘의 운세',question:'오늘은 어떤 하루일까?',picture:'/images/free-list/season-rhythm-320.webp',body:'기간과 별자리·띠로 읽는 운세'},
  {id:'saju/basic/play' as const,title:'기본 사주',question:'나는 어떤 사람일까?',picture:'/images/service-introductions/saju-320.webp',body:'태어난 날에 담긴 명식과 오행'},
  {id:'saju/career-style' as const,title:'나의 일 스타일',question:'나에게 맞는 일은?',picture:'/images/free-list/career-style-320.webp',keywords:'직업 적성 진로',body:'내 프로필로 읽는 업무 환경과 여덟 장의 진로 리포트'},
  {id:'saju/animal-destiny' as const,title:'십이운성 동물점',question:'나를 닮은 동물은?',picture:'/images/physiognomy/animals/tiger.webp',body:'나의 운성을 상징하는 동물과 열두 동물 도감'},
  {id:'manse' as const,title:'만세력',question:'내 사주 여덟 글자는?',picture:'/images/free-list/natal-chart-320.webp',body:'명식과 대운의 시작'},
  {id:'insights/famous-saju' as const,title:'유명인 사주',question:'그 사람의 사주는?',picture:'/images/saju/yeoni-clue-320.webp',cutout:true,body:'공개 이력과 명식으로 읽는 인물 이야기'},
  {id:'ziwei/chart' as const,title:'자미두수 명반',question:'타고난 별자리 지도는?',picture:'/images/service-introductions/ziwei-320.webp',body:'열두 궁에 자리한 별과 나의 기질'},
  {id:'astrology' as const,title:'서양 점성술 출생차트',question:'내가 태어난 순간의 하늘은?',picture:'/images/service-introductions/astrology-320.webp',body:'태어난 순간의 상승점과 행성'},
  {id:'vedic' as const,title:'베다점 출생차트',question:'인생이 바뀌는 때는?',picture:'/images/service-introductions/vedic-320.webp',body:'라그나와 달의 나크샤트라'},
  {id:'nakshatra/codex' as const,title:'27수 별자리 도감',question:'달이 지나는 별들의 이름은?',picture:'/images/toss/cards/nakshatra-codex-320.webp',body:'두 전통에서 읽는 별의 이름과 상징'},
  {id:'sukuyo' as const,title:'기본 숙요점',question:'이번 달 좋은 날은 언제?',picture:'/images/service-introductions/sukuyo-320.webp',body:'달이 머문 자리로 살펴보는 나의 리듬'},
  {id:'human-design' as const,title:'휴먼 디자인 차트',question:'나에게 맞는 결정 방식은?',picture:'/images/destiny-anatomy/moonlit-hd-v1-384.webp',cutout:true,body:'태어난 순간의 바디그래프'},
  {id:'pet-saju' as const,title:'반려동물 사주',question:'우리 아이는 어떤 성격일까?',picture:'/images/physiognomy/animals/dog.webp',keywords:'강아지 고양이',body:'우리 아이의 기질과 오늘의 흐름'},
  {id:'olympus' as const,title:'올림푸스 오늘의 신탁',question:'오늘 나를 지키는 신은?',picture:'/assets/tarot-celestial-harmony-320.webp',body:'생일 별자리의 수호신과 오늘의 지령'},
  {id:'oracle/turtle' as const,title:'주역 거북점',question:'할까, 말까?',picture:'/images/physiognomy/animals/turtle.webp',body:'물음을 품고 거북의 등에서 읽는 64괘'},
  {id:'oracle/royal-tea' as const,title:'영국 홍차점',question:'찻잔에 남은 모양은?',picture:'/images/compat-story/day.webp',body:'질문에 따라 잔에 남은 세 가지 찻잎 형상을 읽기'},
  {id:'oracle/kemet' as const,title:'이집트 신탁',question:'신들의 조언은?',picture:'/assets/tarot-numerology-320.webp',body:'열두 신의 세 카드로 읽는 과거·현재·미래'},
  {id:'nakshatra/muhurta' as const,title:'나크샤트라 택일',question:'언제가 좋을까?',picture:'/images/service-introductions/nakshatra-muhurta-320.webp',keywords:'이사 결혼식 개업 길일',body:'계약과 이사 등 여섯 목적에 맞는 날짜'},
  {id:'nakshatra/vvip-codex' as const,title:'나크샤트라 VVIP 코덱스',question:'내 달의 별, 더 깊이 보면?',picture:'/images/service-introductions/vedic-ai-960.webp',body:'내 별의 성향과 시기를 깊게 읽는 원본 리포트'},
  {id:'nakshatra/resolve' as const,title:'나의 나크샤트라',question:'내 달의 별은?',picture:'/images/service-introductions/sukuyo-320.webp',body:'출생 때의 달과 일본 구력으로 읽는 두 전통'},
  {id:'nakshatra/compat' as const,title:'나크샤트라 동서 궁합',question:'두 별점이 보는 우리 사이는?',picture:'/images/free-list/compatibility-320.webp',body:'두 사람의 동양 숙요와 베다 여덟 항목'},
  {id:'nakshatra/lord-report' as const,title:'나크샤트라 지배성 리포트',question:'내 별을 이끄는 행성은?',picture:'/images/destiny-anatomy/moonlit-vedic-v1-384.webp',cutout:true,body:'내 별을 다스리는 행성과 열한 가지 해설'},
  {id:'nakshatra/dasha-map' as const,title:'나크샤트라 다샤 인생지도',question:'지금은 어떤 시기를 지나고 있을까?',picture:'/images/toss/cards/nakshatra-dasha-map-320.webp',body:'인도 대주기와 동양 대운의 시기 흐름'},
  {id:'nakshatra/ai' as const,title:'나크샤트라 개인 심화 상담',question:'두 별점이 함께 말하는 나는?',picture:'/images/service-introductions/tea-sukuyo-320.webp',body:'숙요와 베다의 근거로 내 질문을 읽는 아홉 장'},
  {id:'yoga-guru' as const,title:'디비야 요가',question:'내게 맞는 동작은?',picture:'/images/brand/yeongnyangi-meditating-v2.webp',cutout:true,body:'오늘의 몸과 마음에 맞춘 30분·60분 수련 코스'},
  {id:'destiny-compass' as const,title:'운명의 나침반',question:'어느 쪽으로 가야 할까?',picture:'/images/service-introductions/destiny-island-640.webp',body:'여덟 방향의 지도에서 나의 선택과 오늘의 한 걸음 읽기'},
  {id:'dream/tarot' as const,title:'드림 타로',question:'어젯밤 꿈의 뜻은?',picture:'/images/service-introductions/tea-tarot-320.webp',keywords:'태몽 악몽 길몽',body:'꿈속 장면에서 카드와 해몽 질문을 펼쳐요'},
  {id:'oracle/sikojen-povailu' as const,title:'연이의 핀란드 주석점',question:'내 주머니엔 어떤 운이 있을까?',picture:'/assets/tin-oracle.webp',body:'금전·연애·행운의 주머니를 골라 주석의 형상과 그림자 읽기'},
  {id:'oracle/ifa' as const,title:'이파 오라클',question:'지금 필요한 가르침은?',picture:'/fuctionassets/healing.webp',body:'여덟 표식으로 읽는 네 가지 주제'},
  {id:'oracle/rune' as const,title:'스톤헨지 룬',question:'오늘 뽑힌 돌의 뜻은?',picture:'/assets/tarot-crystal-soul-320.webp',body:'한 가지 질문부터 열두 달까지 룬으로 읽기'},
  {id:'tarot-library' as const,title:'타로 리딩',question:'오늘은 어떤 카드가 나올까?',picture:'/images/service-introductions/tarot-320.webp',body:'오늘의 마음부터 관계의 질문까지'},
  {id:'flower' as const,title:'운명의 꽃',question:'나를 닮은 꽃은?',picture:'/assets/destiny-flower.webp',body:'네 가지 체계로 읽는 나의 꽃'},
  {id:'bias' as const,title:'최애운명',question:'최애와 나의 케미는?',picture:'/images/destiny-bias/home-card-320.webp',body:'내 최애와 나의 케미'},
  {id:'maya' as const,title:'마야 달력',question:'내 탄생일의 상징은?',picture:'/images/service-introductions/maya-320.webp',body:'날짜에 담긴 마야 시간 문양'},
  {id:'omikuji' as const,title:'이모이 오미쿠지',question:'오늘 뽑은 제비는?',picture:'/__mini-game-covers/omikuji.webp',body:'마음을 담아 뽑는 오늘의 제비'},
  {id:'mbti/animals' as const,title:'MBTI 동물 궁합',question:'우리는 어떤 동물 짝꿍?',picture:'/images/physiognomy/animals/cat.webp',body:'두 동물의 관계와 소통 방식'},
  {id:'psychotest' as const,title:'심리테스트',question:'요즘 내 마음은?',picture:'/__mini-game-covers/psychotest.webp',body:'질문으로 돌아보는 나의 선택'},
  {id:'saju-fpti' as const,title:'사주 FPTI',question:'나는 무슨 타입?',picture:'/__mini-game-covers/saju-fpti.webp',body:'오행과 십성으로 살펴보는 성향'},
];

export type Consultation = 'yeongnyangi'|'yeoni'|'neo'|'fusion'|'life-book'|'love-secret'|'relationship'|'astrology'|'vedic'|'ziwei'|'new-year'|'karma'|'sukuyo';
// Cards read picture → question → service name. `picture` reuses art already shipped in the bundle;
// `cutout` marks art to show whole, and `focus` moves the crop.
export type DirectoryItem = {title:string; question:string; picture:string; cutout?:boolean; focus?:string; body?:string; keywords?:string; art?:string} & ({id:Destination} | {href:string} | {room:Consultation});
export type DirectoryGroup = {kind:'rooms'|'fortune'|'books'|'reports'; title:string; entries:DirectoryItem[]};

// Explicit destinations follow the web registry's method collections; labels never infer routing.
export const fortuneCollections=[
 {id:'saju',title:'사주',destinations:['saju/sections','saju/basic/play','saju/career-style','saju/animal-destiny','manse','insights/famous-saju','pet-saju','saju-fpti','/saju/destiny-meeting-place/']},
 {id:'ziwei',title:'자미두수',destinations:['ziwei/sections','ziwei/chart']},
 {id:'stars',title:'숙요·베다·점성술',destinations:['astrology','vedic','nakshatra/codex','sukuyo','human-design','nakshatra/muhurta','nakshatra/vvip-codex','nakshatra/resolve','nakshatra/compat','nakshatra/lord-report','nakshatra/dasha-map','nakshatra/ai']},
 {id:'oracle',title:'타로·신탁',destinations:['olympus','oracle/turtle','oracle/royal-tea','oracle/kemet','dream/tarot','oracle/sikojen-povailu','oracle/ifa','oracle/rune','tarot-library','omikuji']},
 {id:'life',title:'오늘·성향·마음',destinations:['diary','meditation/cosmic','meditation/neville','today','yoga-guru','destiny-compass','flower','bias','maya','mbti/animals','psychotest']},
];
export const directoryDestination=(item:DirectoryItem)=>'id' in item?item.id:'href' in item?item.href:item.room;

const rooms:DirectoryItem[]=[
 {title:'연이 · 운명의 찻집',question:'이 마음, 어디서부터 풀까?',picture:'/images/service-introductions/fortune-tea-house-320.webp',body:'마음과 관계를 다정한 편지로',art:'/assets/yeoni-flower-pig.webp',room:'yeoni'},
 {title:'네오 · 팩폭 전략실',question:'지금 뭐부터 해야 할까?',picture:'/images/service-introductions/neo-operation-room-320.webp',body:'고민을 현실적인 다음 행동으로',keywords:'작전실 전략가',art:'/assets/neo.webp',room:'neo'},
 {title:'연이의 상담 편지',question:'다정한 답장이 필요할 때는?',picture:'/images/entry-webtoon/offer-pig-720.webp',href:'/fortune-tea-house/?counsel=letter'},
 {title:'달빛 연화당',question:'잠시 조용히 쉬고 싶다면?',picture:'/images/fortune-tea-house/moonlight-lotus-ornament-360.webp',cutout:true,body:'연이와 함께 참배하고 조용히 기도와 호흡을 기록해요.',keywords:'달빛연화당 명상 법당 절 108배 동행자 연못',href:'/moonlit-lotus/'},
 {title:'연이의 마음 별자리',question:'오늘 내 감정은 어떤 별일까?',picture:'/images/service-introductions/yeon-star-hug-960.webp',body:'오늘의 감정과 고민을 담아 읽는 별빛 상담',href:'/yeon-star-hug/'},
 {title:'네오의 상담 편지',question:'냉정한 조언이 필요할 때는?',picture:'/images/first-visit/neo-reading-720.webp',href:'/fortune-tea-house/?counsel=letter&persona=neo'},
 {title:'네오 작전 결정서 · 이메일 상담',question:'이 결정, 밀고 나가도 될까?',picture:'/images/consultation-rooms/neo-decision.webp',href:'/neo-consultation/',keywords:'작전실 이메일 메일'},
];
const books:DirectoryItem[]=[
 ...(fullGameShelf?[{href:'/mini-games/',title:'미니 운세',question:'오늘은 무슨 놀이로 점쳐 볼까?',picture:'/__mini-game-covers/fortune-fish.webp',body:'카드와 질문으로 만나는 아홉 가지 미니 운세'}]:[
  {href:miniGameRoutes['fortune-fish'],title:'포춘 피쉬',question:'금붕어가 보여 주는 오늘은?',picture:'/__mini-game-covers/fortune-fish.webp',body:'금붕어의 몸짓으로 읽는 오늘의 흐름'},
  {href:miniGameRoutes['blood-type'],title:'혈액형 테스트',question:'내 혈액형은 어떤 성격일까?',picture:'/__mini-game-covers/blood-type.webp',body:'혈액형별 성향과 생활 이야기'},
  {href:miniGameRoutes['hwatu-life'],title:'화투 인생 패',question:'내 인생의 패는?',picture:'/__mini-game-covers/hwatu-life.webp',body:'일곱 가지 선택으로 만나는 나의 패'},
 ]),
 {id:'recipes',title:'사주 요리 웹툰',question:'오늘 내 기운엔 어떤 음식이 맞을까?',picture:'/assets/yeoni-yeongnyangi-garden.webp',focus:'50% 70%',body:'연이와 영냥이의 오행 요리와 조리 순서'},
 {id:'app/home-widget',title:'연이의 달빛 홈 화면',question:'홈 화면에 연이를 데려올까요?',picture:'/assets/yeoni-yeongnyangi-garden.webp',focus:'50% 70%',body:'연이와 영냥이의 그림·꽃말·오늘 운세 미리보기'},
 {id:'consultations/stories',title:'달빛 상담 웹툰 서가',question:'내 고민엔 어떤 상담이 맞을까?',picture:'/images/feature-details/love-secret-ai-hero-v2-600.webp',body:'흑월의 경고부터 연이의 찻집까지, 이야기로 나에게 맞는 상담을 골라요'},
 {id:'music',title:'꿀꿀운세 음악실',question:'지금 듣고 싶은 곡은?',picture:'/images/yeoni/garden/yeoni-library-moonlight-v1-640.webp',body:'곡과 아티스트를 찾아 음악 듣기'},
 {id:'novel',title:'연이의 운명 노벨',question:'연이는 어떤 운명을 만날까?',picture:'/images/home/free-garden-yeoni-v1-480.webp',body:'꽃돼지 연이와 함께 읽는 연재소설'},
];
const reports:DirectoryItem[]=[
  {title:"사주 고급 궁합",question:'오래 함께할 수 있을까?',picture:'/images/service-introductions/tea-saju-compat-320.webp',keywords:'결혼 부부', href:"/saju/compatibility/premium/",body:"서로 끌리는 이유와 다툰 뒤 건넬 말을 연이와 함께 찾아봐요"},
  {title:"내 손금 리포트",question:'내 손에 적힌 이야기는?',picture:'/images/master-profiles/yeoni-palm-portrait.webp', href:"/palm-reading/"},
  {title:"전문가 동물 관상",question:'내 얼굴은 어떤 동물을 닮았을까?',picture:'/images/physiognomy/animals/fox.webp', href:"/animal/physio/"},
  {title:"전생 관상",question:'전생의 나는 누구였을까?',picture:'/images/physiognomy/samjeong.webp', href:"/past-life-face/"},
  {title:"마스터 인연의 서",question:'왜 늘 비슷한 연애를 할까?',picture:'/images/service-introductions/master-love-codex-320.webp', href:"/master-love-codex/"},
  {title:"애니멀 토템",question:'나를 지키는 동물은?',picture:'/images/physiognomy/animals/eagle.webp', href:"/animal-totem/"},
  {title:"지오맨시 흙점",question:'땅에 찍힌 답은?',picture:'/assets/tarot-prompt-maker-320.webp', href:"/geomancy/"},
  {title:"사주 작명첩",question:'어떤 이름이 어울릴까?',picture:'/images/home/illustrated/method-naming-v1-160.webp',cutout:true,keywords:'이름 짓기 개명 아기 이름', href:"/naming-ai/"},
  {title:"정신분석 해몽",question:'꿈에 숨은 내 마음은?',picture:'/assets/tarot-mindscan-320.webp',keywords:'태몽 악몽 꿈해몽', href:"/dream/psycho/"},
  {title:"흑월의 주의 시기 상담",question:'올해 언제, 무엇을 조심할까?',picture:'/images/service-introductions/heukwol-320.webp', href:"/heukwol/?consult=1",body:"흑월의 경고 · 일과 돈, 관계에서 달마다 살펴볼 신호와 대비 방법"},
  {title:"초융합 운세 둘러보기",question:'운세마다 말이 다를 때 무엇을 따를까?',picture:'/images/service-introductions/fusion-fortune-masters-v3-320.webp', room:"fusion"},
  {title:"인생의 책 둘러보기",question:'내 인생이 가장 빛나는 때는?',picture:'/images/service-introductions/life-book-ai-320.webp', room:"life-book"},
  {title:"인생 총운",question:'내 삶의 긴 흐름은 어떨까?',picture:'/images/service-introductions/life-book-ai-320.webp', href:"/life-book-ai/?mode=lifeFortune",body:"탄생부터 노년까지 긴 흐름을 읽는 사주 리포트"},
  {title:"연애 비책 둘러보기",question:'새 인연은 언제 올까?',picture:'/images/service-introductions/love-secret-ai-320.webp',keywords:'연애운 결혼운 남자친구 여자친구', room:"love-secret"},
  {title:"관계 경계 리포트 둘러보기",question:'이 사람과 얼마나 가까워도 될까?',picture:'/images/compat-story/saju-compat-entry.webp', room:"relationship"},
  {title:"점성술 전문가 상담 둘러보기",question:'내 별자리로 더 물어본다면?',picture:'/images/service-introductions/astrology-ai-960.webp', room:"astrology"},
  {title:"베다 전문가 상담 둘러보기",question:'다음 전환점은 언제일까?',picture:'/images/service-introductions/vedic-ai-960.webp', room:"vedic"},
  {title:"자미두수 전문가 상담 둘러보기",question:'내 별자리 12칸을 깊이 읽으면?',picture:'/images/service-introductions/ziwei-ai-320.webp', room:"ziwei"},
  {title:"신년운세 전문가 상담 둘러보기",question:'새해, 언제 움직이고 언제 쉴까?',picture:'/images/service-introductions/new-year-ai-320.webp', room:"new-year"},
  {title:"운명의 업 전문가 상담 둘러보기",question:'왜 같은 인연을 반복할까?',picture:'/images/service-introductions/karma-destiny-ai-960.webp', room:"karma"},
  {title:"숙요점 궁합 전문가 상담 둘러보기",question:'우리 둘, 잘 맞을까?',picture:'/images/service-introductions/sukuyo-compatibility-ai-960.webp', room:"sukuyo"},
];
export const directory:DirectoryGroup[]=[
 {kind:'rooms',title:'마음을 나누는 상담실',entries:rooms},
 {kind:'fortune',title:'나를 알아가는 운세',entries:[{href:'/saju/destiny-meeting-place/',title:'운명의 인연 장소',question:'인연을 만날 곳은 어디일까?',picture:'/images/compat-story/past-ferry.webp'},...fortuneServices]},
 {kind:'books',title:'연이의 서재',entries:books},
 {kind:'reports',title:'깊이 읽는 리포트',entries:reports},
];
export const serviceName=(item:DirectoryItem)=>item.title.replace(/ 둘러보기$/u,'');

// Readings that live inside a listed service: found by search and by worry, not listed twice below.
const shortcuts:DirectoryItem[]=[
 {id:'tarot-library',title:'타로 리딩 · 우리는 무슨 사이?',question:'그 사람은 나를 어떻게 볼까?',picture:'/assets/tarot-love-relationship-320.webp',keywords:'썸 짝사랑'},
 {id:'tarot-library',title:'타로 리딩 · 재회운 등대 타로',question:'우리, 다시 만날까?',picture:'/assets/tarot-reunion-320.webp'},
 {id:'tarot-library',title:'타로 리딩 · 이직 운명의 카드',question:'남을까, 옮길까?',picture:'/assets/tarot-ijik-320.webp'},
 {id:'tarot-library',title:'타로 리딩 · 십이지신 천운 타로',question:'올해 나의 흐름은?',picture:'/assets/tarot-year-fortune-320.webp'},
 {href:'/saju/basic/play/?reading=lotto',title:'퀀텀 로또 리포트',question:'이번 주 나의 번호는?',picture:'/assets/yeongnyangi/scenes/wealth-400.webp',keywords:'복권 행운 번호'},
];
const catalogue=[...directory.flatMap(group=>group.entries.map(item=>({item,group:group.title}))),...shortcuts.map(item=>({item,group:''}))];
const pick=(titles:string[])=>titles.map(title=>catalogue.find(({item})=>item.title===title)!.item);

// The web Explore page's eight worries, answered only with services this app has.
export type Worry={id:string;title:string;picture:string;focus?:string;entries:DirectoryItem[]};
export const worries:Worry[]=[
 {id:'heart',title:'그 사람 마음',picture:'/images/home-questions/love-400.webp',entries:pick(['타로 리딩 · 우리는 무슨 사이?','연애 비책 둘러보기','연이 · 운명의 찻집','연이의 마음 별자리','관계 경계 리포트 둘러보기'])},
 {id:'reunion',title:'재회',picture:'/images/home-questions/reunion-400.webp',entries:pick(['타로 리딩 · 재회운 등대 타로','운명의 업 전문가 상담 둘러보기','마스터 인연의 서','숙요점 궁합 전문가 상담 둘러보기'])},
 {id:'compat',title:'궁합',picture:'/images/home-questions/marriage-400.webp',entries:pick(['MBTI 동물 궁합','사주 고급 궁합','나크샤트라 동서 궁합','숙요점 궁합 전문가 상담 둘러보기','최애운명'])},
 {id:'money',title:'돈',picture:'/assets/yeongnyangi/scenes/wealth-400.webp',focus:'60% 50%',entries:pick(['사주 리포트','연이의 핀란드 주석점','네오 · 팩폭 전략실','흑월의 주의 시기 상담','인생의 책 둘러보기'])},
 {id:'career',title:'이직·직업',picture:'/assets/yeongnyangi/scenes/work-400.webp',focus:'60% 50%',entries:pick(['타로 리딩 · 이직 운명의 카드','나의 일 스타일','운명의 나침반','네오 작전 결정서 · 이메일 상담','네오 · 팩폭 전략실'])},
 {id:'year',title:'올해 운',picture:'/assets/yeongnyangi/scenes/journey-400.webp',focus:'38% 50%',entries:pick(['타로 리딩 · 십이지신 천운 타로','신년운세 전문가 상담 둘러보기','흑월의 주의 시기 상담','나크샤트라 다샤 인생지도','오늘의 운세'])},
 {id:'self',title:'나는 어떤 사람',picture:'/assets/yeongnyangi/scenes/self-400.webp',entries:pick(['기본 사주','십이운성 동물점','사주 FPTI','휴먼 디자인 차트','서양 점성술 출생차트'])},
 {id:'date',title:'좋은 날짜',picture:'/images/service-introductions/luck-sync-diary-320.webp',focus:'0% 50%',entries:pick(['나크샤트라 택일','기본 숙요점','오늘의 운세'])},
];
// Shown when a search matches nothing: each opens without a purchase.
export const suggestions=pick(['기본 사주','타로 리딩','오늘의 운세']);

const searchable=catalogue.map(({item,group})=>({item,name:item.title,cardKeywords:item.keywords,question:item.question,topics:[group,...worries.filter(worry=>worry.entries.includes(item)).map(worry=>worry.title)],desc:item.body}));
// Shared web ranking: everyday words (남친, 퇴사, 이사) reach a service through synonyms.
export function searchDirectory(query:string):DirectoryItem[]{
 const ranked=rankServices(searchable,query) as typeof searchable;
 // Short words match only at the start of a word there, so keep names that merely contain one (인생지도).
 const word=normalize(query);
 return [...new Set([...ranked,...searchable.filter(entry=>normalize(entry.name).includes(word))])].map(({item})=>item);
}
