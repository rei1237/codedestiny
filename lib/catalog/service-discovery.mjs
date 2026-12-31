// 탐색용 메타데이터: 처음 온 사람이 알아보는 쉬운 이름, 한 줄 질문, 카드 키워드 2개, 검색 동의어.
// 가격·무료 여부·결제 상품 ID는 여기에 적지 않는다. 가격은 레지스트리(js/core/service-registry.js)와
// product-catalog.mjs, 무료 종료는 free-fortune-policy.mjs 가 정본이다.
//
// 열쇠는 레지스트리 서비스 ID 또는 FLOW_V2 상품 ID다.
//   d  쉬운 이름(displayName)      q  한 줄 질문
//   m  점술 종류 배지               c  분류 색(love·work·east·star·tarot·world·fun)
//   k  카드에 보이는 키워드 2개     s  검색 동의어(카드에는 보이지 않음)
//   depth  같은 주제의 가볍게/깊게 구분, kind  fortune(기본)·tool·fun·pass(이용권: 검색에만 나오고 카드 목록에는 없음)
// 둘러보기(/ggulggul/services/)가 쓰는 값
//   n  공식 서비스 이름(레지스트리·상품 제목과 다를 때만)   href  대표 주소(다를 때만)
//   t  주제 탭(EXPLORE_TOPICS)      by  담당 마스터(EXPLORE_MASTERS, 코드에서 확인된 것만)
//   need  생년월일 말고 더 필요하거나 덜 필요한 것(EXPLORE_NEEDS)   friend  친구와 같이 보기 좋은 것
import { CHAT_ONE_QUESTION_KEYS, CHAT_ONE_QUESTION_PATH } from '../fortune/chat-products.js';

export const SERVICE_DISCOVERY = {
  // FLOW_V2 대표 상담 · 같은 featureKey 의 옛 카드를 대표한다
  'new-year-2027': { d:'새해 운세', q:'새해, 언제 움직이고 언제 쉴까?', m:'사주', c:'east', k:['열두 달 흐름','움직일 때'], s:['내년','새해','2027년','신년','올해 운'], n:'신년운세', href:'/new-year-ai-consultation/', t:['life'], by:['neo'] },
  'saju-reading': { d:'내 사주 풀이', q:'나는 어떤 사람일까?', m:'사주', c:'east', k:['타고난 성격','올해 흐름'], s:['사주풀이','팔자','성격','고민 상담','사주 질문'], t:['self'], by:['yeongnyangi'] },
  'saju-question': { d:'고민 하나 사주로 물어보기', q:'지금 이 고민, 사주로 보면?', m:'사주', c:'east', k:['고민 하나','선택의 기준'], s:['질문','고민 상담','영냥이'], by:['yeongnyangi'] },
  'tarot-three': { d:'고민 타로 3장', q:'지금 고민, 카드의 답은?', m:'타로', c:'tarot', k:['카드 3장','질문 하나'], s:['고민 상담','찻집'], n:'운명의 찻집', t:['love','work'], by:['yeoni'], need:'none' },
  'love-now': { d:'연애운', q:'새 인연은 언제 올까?', m:'사주', c:'love', k:['새 인연','지금 관계'], s:['연애','인연','솔로','남친','여친','속궁합','연애 궁합','상대 성격'], n:'연애 비책', href:'/love-secret-ai/', t:['love'], by:['yeoni','seohanbi'] },
  'love-pattern': { d:'연애 패턴 풀이', q:'왜 늘 비슷한 연애를 할까?', m:'사주', c:'love', k:['연애 패턴','반복되는 이별'], s:['연애 총정리','이별'], n:'마스터 인연의 서', href:'/master-love-codex/', t:['love'], by:['master'] },
  'compatibility': { d:'두 사람 궁합', q:'우리 둘, 잘 맞을까?', m:'궁합', c:'love', k:['끌림','다툼'], s:['커플','연인 궁합','결혼 궁합'], depth:'가볍게', n:'사주 궁합', href:'/saju/compatibility/', t:['love'], by:['yeoni'], need:'partner', friend:true },
  'life-golden-map': { d:'인생 황금기 지도', q:'내 인생이 가장 빛나는 때는?', m:'사주', c:'east', k:['일·돈·사랑','인생 흐름'], s:['재물','황금기','인생 전체'], n:'인생의 책', href:'/life-book-ai/', t:['life'], by:['yundal'] },
  'year-caution': { d:'올해 조심할 때', q:'올해 언제, 무엇을 조심할까?', m:'사주', c:'east', k:['조심할 달','미리 챙길 것'], s:['주의','조심','액운','흑월','검은 달','나쁜 운','주의할 시기'], n:'흑월의 경고', href:'/heukwol/', t:['life'], by:['heukwol'] },
  'six-arts-fusion': { d:'6가지 점술 종합 풀이', q:'운세마다 말이 다를 때 무엇을 따를까?', m:'종합', c:'east', k:['여섯 점술','교차 확인'], s:['종합 운세','초융합'], n:'초융합 심층 리딩', href:'/fusion-fortune/', t:['life'], by:['council'] },
  'neo-direct-strategy': { d:'직설 전략 상담', q:'지금 뭐부터 해야 할까?', m:'상담', c:'work', k:['문제의 핵심','실천 계획'], s:['돈','재물','사업','직장','팩폭'], n:'네오의 팩폭 전략실', href:'/neo-operation-room/', t:['work'], by:['neo'] },
  'baby-naming': { d:'아이 이름 짓기', q:'어떤 이름이 어울릴까?', m:'작명', c:'east', k:['아기 이름','한자 뜻'], s:['작명','애기 이름','아기 이름','개명','이름 짓기'], n:'훈민정음 작명소', href:'/naming-ai/', t:['family'] },

  // 레지스트리 서비스
  'fortune-chat': { d:'1:1 질문 상담', q:'이 고민, 어떤 운세로 풀어 볼까?', m:'상담', c:'east', k:['바로 질문','깊은 답'], s:['채팅 상담'], t:['life'], by:['yeoni','neo'] },
  'tarot-love-relationship': { d:'관계 타로', q:'그 사람은 나를 어떻게 볼까?', m:'타로', c:'love', k:['썸','상대 마음'], s:['속마음','짝사랑','그 사람 마음','썸남','썸녀','남친','여친'], t:['love'], need:'none' },
  'tarot-reunion': { d:'재회 타로', q:'우리, 다시 만날까?', m:'타로', c:'love', k:['헤어진 연인','남은 마음'], s:['전남친','전여친','전 애인','헤어진 사람','이별'], t:['love'], by:['yeoni'], need:'none' },
  'tarot-mindscan': { d:'속마음 타로', q:'말과 다른 진심은?', m:'타로', c:'love', k:['속마음','망설임'], s:['썸','짝사랑','그 사람 마음','진심'], t:['love'], need:'question' },
  'nakshatra-compat': { d:'별자리 궁합', q:'두 별점이 보는 우리 사이는?', m:'인도 별점', c:'star', k:['인도·일본 별점','궁합'], t:['love'], need:'partner', friend:true },
  'destiny-compass': { d:'방향 찾기', q:'어느 쪽으로 가야 할까?', m:'사주', c:'work', k:['선택','방향 전환'], s:['진로','갈림길','재물'], t:['life','work'] },
  'saju-sibyl': { d:'연간 대비 리포트', q:'올해 언제 조심할까?', m:'사주', c:'work', k:['지출 주의','관계 주의'], s:['돈','재물','지출'], t:['life'] },
  'tarot-ijik': { d:'이직 타로', q:'남을까, 옮길까?', m:'타로', c:'work', k:['퇴사','이직 시기'], s:['취업','직장','회사'], t:['work'], need:'none' },
  'karma-destiny-ai': { d:'반복되는 인연 풀이', q:'왜 같은 인연을 반복할까?', m:'인도 별점', c:'love', k:['반복되는 선택','인연'], t:['life'], by:['neo','seohanbi'] },
  'saju-guardian': { d:'사주 수호자', q:'내 사주의 수호자는?', m:'사주', c:'east', k:['수호자','소환'], t:['fun'] },
  'tarot-year-fortune': { d:'12띠 타로', q:'올해 나의 흐름은?', m:'타로', c:'tarot', k:['띠','한 해 운'], s:['올해 운'], t:['life'], need:'none' },
  'tarot-celestial-harmony': { d:'행성 타로', q:'내 마음 구석구석은?', m:'타로', c:'tarot', k:['카드 11장','내면'], t:['self'], need:'none' },
  'nakshatra-muhurta': { d:'좋은 날 고르기', q:'언제가 좋을까?', m:'택일', c:'star', k:['결혼·이사','계약일'], s:['이사','결혼 날짜','이사 날짜','개업일','좋은 날','길일','택일'], t:['family'] },
  'saju': { d:'사주', q:'내 사주, 무료로 먼저 볼까?', m:'사주', c:'east', k:['타고난 성격','여덟 글자'], t:['life'] },
  'tarot': { d:'타로', q:'오늘은 어떤 카드가 나올까?', m:'타로', c:'tarot', k:['카드 3장','질문 하나'], t:['today','fun'], need:'none', friend:true },
  'ziwei': { d:'자미두수', q:'내 별자리 12칸엔 뭐가 있을까?', m:'자미두수', c:'east', k:['별 지도','재물·직업'], t:['life'], by:['museong'] },
  'sukuyo': { d:'숙요점', q:'이번 달 좋은 날은 언제?', m:'숙요', c:'star', k:['27개 별','인연 관계'], t:['life'], by:['seohanbi'] },
  'vedic': { d:'인도 별점', q:'인생이 바뀌는 때는?', m:'인도 별점', c:'star', k:['인생 전환기','별 지도'], s:['인도 점성술'], t:['life'], by:['yundal'] },
  'astrology': { d:'별자리', q:'내가 태어난 순간의 하늘은?', m:'서양 별자리', c:'star', k:['태양·달 별자리','성격'], s:['서양 점성술','서양 별자리','별자리 운세'], t:['life'], by:['yundal'] },
  'human-design': { d:'휴먼 디자인', q:'나에게 맞는 결정 방식은?', m:'휴먼 디자인', c:'star', k:['에너지 타입','결정법'], t:['self'], need:'time' },
  'nakshatra': { d:'인도 27별자리', q:'내 달의 별은?', m:'인도 별점', c:'star', k:['달의 별','타고난 성향'], t:['life'] },
  'maya': { d:'마야 달력', q:'내 탄생일의 상징은?', m:'마야', c:'world', k:['마야 달력','탄생 상징'], t:['fun'], need:'none' },
  'daily-fortune': { d:'오늘의 운세', q:'오늘은 어떤 하루?', m:'사주', c:'east', k:['매일 무료','한 줄 조언'], s:['일진','오늘 운'], t:['today'], need:'none' },
  'palm-reading': { d:'손금', q:'내 손에 적힌 이야기는?', m:'손금', c:'world', k:['생명선','사진 분석'], t:['self'], by:['yeoni'], need:'photo' },
  'physiognomy': { d:'관상', q:'내 얼굴의 인상은?', m:'관상', c:'world', k:['얼굴 인상','사진 분석'], t:['self'], by:['yeoni'], need:'photo' },
  'dream': { d:'꿈해몽', q:'어젯밤 꿈의 뜻은?', m:'꿈', c:'fun', k:['꿈속 장면','반복되는 꿈'], s:['태몽','악몽'], t:['self'], need:'dream' },
  'psychotest': { d:'심리테스트', q:'요즘 내 마음은?', m:'심리', c:'fun', k:['가벼운 테스트','무료'], t:['fun','self'], need:'none', friend:true },
  'manse': { d:'만세력', q:'내 사주 여덟 글자는?', m:'사주', c:'east', k:['무료 차트','생년월일시'], t:['life'] },
  'famous-saju': { d:'유명인 사주', q:'그 사람의 사주는?', m:'사주', c:'east', k:['읽을거리','사주 풀이'], t:['read'] },
  'animal-destiny': { d:'동물점', q:'나를 닮은 동물은?', m:'사주', c:'fun', k:['동물 캐릭터','친구 비교'], t:['fun','self'], friend:true },
  'career-style': { d:'직업 적성', q:'나에게 맞는 일은?', m:'사주', c:'work', k:['일할 때 강점','직무'], s:['이직','퇴사','취업','적성','직업','진로'], t:['work'], friend:true },
  'kemet-oracle': { d:'이집트 신탁', q:'신들의 조언은?', m:'신탁', c:'world', k:['고대 이집트','질문 하나'], t:['fun'], need:'question' },
  'ifa-oracle': { d:'서아프리카 신탁', q:'지금 필요한 가르침은?', m:'신탁', c:'world', k:['서아프리카','지혜'], t:['fun'], need:'none' },
  'juyuk-turtle': { d:'주역', q:'할까, 말까?', m:'주역', c:'world', k:['결정','64괘'], t:['fun'], need:'none' },
  'neville-meditation': { d:'상상 명상', q:'원하는 장면을 그려 볼까?', m:'명상', c:'fun', k:['명상','확언'], t:['self'], need:'none' },
  'yoga-guru': { d:'별자리 요가', q:'내게 맞는 동작은?', m:'요가', c:'fun', k:['요가','몸과 마음'], t:['self'], need:'question' },
  'tarot-numerology': { d:'숫자 타로', q:'내 생일 숫자의 뜻은?', m:'타로', c:'tarot', k:['생일 숫자','카드'], t:['today'] },
  'dream-psycho-analysis': { d:'심층 해몽', q:'꿈에 숨은 내 마음은?', m:'꿈', c:'fun', k:['무의식','숨은 감정'], t:['self'], need:'dream' },
  'animal-totem': { d:'수호 동물', q:'나를 지키는 동물은?', m:'신탁', c:'world', k:['수호 동물','상징'], t:['fun'], need:'none' },
  'mbti-animal-compat': { d:'MBTI 궁합', q:'우리는 어떤 동물 짝꿍?', m:'궁합', c:'fun', k:['MBTI','친구와 비교'], t:['love','fun'], need:'mbti', friend:true },
  'tarot-crystal-soul': { d:'원석 타로', q:'지금 내게 필요한 돌은?', m:'타로', c:'tarot', k:['원석','마음 돌봄'], t:['self','fun'], need:'none' },
  'royal-tea-oracle': { d:'찻잎점', q:'찻잔에 남은 모양은?', m:'찻잎점', c:'world', k:['찻잎','가까운 미래'], t:['fun','today'], need:'none' },
  'geomancy-oracle': { d:'흙점', q:'땅에 찍힌 답은?', m:'흙점', c:'world', k:['점 무늬','질문 하나'], t:['fun'], need:'question' },
  'stonehenge-runes': { d:'룬 문자', q:'오늘 뽑힌 돌의 뜻은?', m:'룬', c:'world', k:['룬 스톤','조언'], t:['fun'], need:'none' },
  'nakshatra-ai': { d:'일본·인도 별점 함께 보기', q:'두 별점이 함께 말하는 나는?', m:'인도 별점', c:'star', k:['두 별점 비교','깊은 상담'], t:['life'] },
  'nakshatra-vvip-codex': { d:'인도 27별자리 심층 풀이', q:'내 달의 별, 더 깊이 보면?', m:'인도 별점', c:'star', k:['심화 풀이','달의 별'], t:['life'] },
  'omikuji': { d:'오미쿠지', q:'오늘 뽑은 제비는?', m:'오미쿠지', c:'world', k:['제비뽑기','무료'], t:['today','fun'], need:'question', friend:true },
  'neo-consultation': { d:'이메일 상담', q:'네오가 직접 답해요', m:'상담', c:'east', k:['사람이 확인','이메일'], t:['work','life'], by:['neo'] },
  'saju-compatibility': { d:'사주 궁합 깊게 보기', q:'오래 함께할 수 있을까?', m:'궁합', c:'love', k:['결혼','깊은 궁합'], s:['결혼 궁합'], depth:'깊게', by:['yeoni'] },
  'saju-fpti': { d:'사주 성격 유형', q:'나는 무슨 타입?', m:'사주', c:'fun', k:['성격 유형','테스트'], t:['fun','self'], friend:true },
  'luck-sync-diary': { d:'운기 다이어리', q:'운의 흐름을 기록해요', m:'기록', c:'fun', k:['다이어리','플래너'], kind:'fun', t:['self'] },
  'music': { d:'달빛 음악', q:'연이가 들려주는 음악', m:'음악', c:'fun', k:['음악','플레이리스트'], kind:'fun', t:['read'] },
  'novel': { d:'라이트 노벨', q:'연이와 네오의 이야기', m:'이야기', c:'fun', k:['연재','세계관'], kind:'fun', t:['read'] },
  'points': { d:'꿀단지 이용권', q:'이용권으로 더 가볍게', m:'이용권', c:'fun', k:['이용권','멤버십'], kind:'pass' },
};

// 무료 도구: 라우트는 이미 있고 결제가 없다. 검색과 "무료로 바로 보기"에만 나온다.
export const FREE_TOOLS = [
  { id:'samjae', name:'삼재띠 계산', href:'/fortune/samjae/',
    desc:'들삼재·눌삼재·날삼재가 드는 띠와 연도를 표로 봐요.',
    meta:{ d:'삼재 계산표', q:'올해 삼재인 띠는?', m:'계산표', c:'east', k:['들삼재·눌삼재','무료'], s:['삼재','들삼재','눌삼재','날삼재'], kind:'tool', t:['life'], need:'none' } },
  { id:'son-eomneun-nal', name:'손 없는 날 달력', href:'/fortune/son-eomneun-nal/',
    desc:'달마다 손 없는 날을 달력으로 확인해요.',
    meta:{ d:'손 없는 날', q:'이삿날, 언제가 좋을까?', m:'달력', c:'east', k:['이삿날','달력'], s:['이사','이사 날짜','이삿날','손없는날'], kind:'tool', t:['family'], need:'none' } },
  { id:'tti-compat', name:'띠궁합표', href:'/compatibility/tti/',
    desc:'12띠 삼합·육합·충·원진을 한 표로 봐요.',
    meta:{ d:'띠 궁합', q:'우리 띠, 잘 맞을까?', m:'궁합', c:'east', k:['12띠','삼합·충'], s:['띠궁합','궁합표'], kind:'tool', t:['love','fun'], need:'none', friend:true } },
];

// 레지스트리(옛 홈 타일)에 없던 서비스. 라우트는 모두 이미 있다. 둘러보기와 검색에 나온다.
// price 는 화면에 적힌 이용 조건이고, 유료 금액이 worker/lib/paid-feature-registry.js 와 같은지 explore-catalog.test.mjs 가 대조한다.
export const DIRECT_SERVICES = [
  { id:'hwatu', name:'타짜들의 화투점', href:'/ggulggul/?action=openHwatuModal', price:'무료',
    desc:'화투 패를 뒤집어 오늘의 운을 가볍게 봐요.',
    meta:{ d:'화투점', q:'화투 한 패, 오늘 운은?', m:'화투', c:'fun', k:['화투 패','오늘 운'], s:['화투','고스톱'], t:['fun'], need:'none', friend:true } },
  { id:'sikojen-povailu', name:'핀란드 돼지 주석점', href:'/oracle/sikojen-povailu/', price:'무료',
    desc:'녹인 주석을 물에 부어 굳은 모양으로 새해 운을 보는 핀란드 놀이예요.',
    meta:{ d:'주석점', q:'녹인 주석은 어떤 모양일까?', m:'신탁', c:'world', k:['핀란드','주석 모양'], s:['핀란드점','돼지점'], t:['fun'], need:'none' } },
  { id:'fortune-fish', name:'포춘텔러 물고기', href:'/fortune-teller-fish.html', price:'무료',
    desc:'손바닥에 올린 물고기가 말리는 모양으로 지금 마음을 봐요.',
    meta:{ d:'물고기점', q:'물고기가 보는 내 마음은?', m:'신탁', c:'fun', k:['손바닥 위 물고기','30초'], s:['물고기점','셀로판 물고기'], t:['fun'], need:'none', friend:true } },
  { id:'olympus-oracle', name:'올림푸스 신탁', href:'/ggulggul/?action=openOlympusOracleModal', price:'무료', featureKey:'olympus-fc',
    desc:'올림푸스 신들이 오늘의 나에게 건네는 말을 들어요.',
    meta:{ d:'그리스 신탁', q:'올림푸스 신들의 오늘 한마디는?', m:'신탁', c:'world', k:['그리스 신','오늘 한마디'], s:['올림포스','그리스 신화','제우스'], t:['fun','today'] } },
  { id:'sukuyo-compatibility-ai', name:'숙요점 궁합 상담', href:'/sukuyo-compatibility-ai/', price:'30,000원', featureKey:'sukuyo-compatibility-ai',
    desc:'두 사람의 달의 별을 견주어 끌림과 거리를 깊게 읽어요.',
    meta:{ d:'숙요 궁합', q:'달의 별이 말하는 우리 인연은?', m:'숙요', c:'love', k:['27개 별','깊은 궁합'], s:['숙요 궁합'], t:['love'], need:'partner', friend:true } },
  { id:'destiny-meeting-place', name:'인연의 장소', href:'/saju/destiny-meeting-place/', price:'무료', featureKey:'destiny_meeting_place',
    desc:'인연이 열리기 쉬운 장소와 도시, 때를 사주로 봐요.',
    meta:{ d:'만남의 장소', q:'어디에 가면 인연을 만날까?', m:'사주', c:'love', k:['장소','만날 때'], s:['소개팅','인연 장소','솔로'], t:['love'] } },
  { id:'destiny-bias', name:'최애운명', href:'/saju/destiny-bias/', price:'무료', featureKey:'destiny-bias-analyze',
    desc:'최애를 고르고 내 생일을 넣으면 둘의 케미를 포토카드로 보여 줘요.',
    meta:{ d:'최애 궁합', q:'최애와 나, 얼마나 통할까?', m:'궁합', c:'love', k:['아이돌','포토카드'], s:['최애','아이돌 궁합','덕질'], t:['love','fun'], friend:true } },
  { id:'life-fortune-ai', name:'인생 총운', href:'/premium-unlock/', price:'30,000원', featureKey:'life-fortune-ai-consultation', webOnly:true,
    desc:'타고난 성향과 일, 재물, 관계의 큰 흐름을 한 번에 읽어요.',
    meta:{ d:'인생 총운', q:'내 인생 전체 흐름은?', m:'사주', c:'east', k:['대운','성향·일·관계'], s:['평생 운세','대운'], t:['life'] } },
  { id:'ziwei-ai', name:'자미두수 상담', href:'/ziwei-ai/', price:'30,000원', featureKey:'ziwei-ai-consultation',
    desc:'별이 놓인 열두 자리를 하나씩 짚어 가며 상담해요.',
    meta:{ d:'자미두수 깊게 보기', q:'별자리 12칸이 말하는 내 인생은?', m:'자미두수', c:'star', k:['12궁','깊은 상담'], t:['life'] } },
  { id:'astrology-ai', name:'점성술 상담', href:'/astrology-ai/', price:'30,000원', featureKey:'astrology-ai-consultation',
    desc:'태어난 순간의 하늘 지도를 바탕으로 궁금한 것을 상담해요.',
    meta:{ d:'서양 점성술 깊게 보기', q:'태어난 하늘이 말하는 올해는?', m:'서양 별자리', c:'star', k:['출생 차트','깊은 상담'], t:['life'] } },
  { id:'vedic-ai', name:'베다점 상담', href:'/vedic-ai/', price:'30,000원', featureKey:'vedic-ai-consultation',
    desc:'인도 별점으로 지금 지나는 시기와 다음 시기를 상담해요.',
    meta:{ d:'인도 점성술 깊게 보기', q:'인도 별점으로 보는 내 때는?', m:'인도 별점', c:'star', k:['인생 시기','깊은 상담'], t:['life'] } },
  { id:'destiny-island', name:'운명의 섬', href:'/destiny-island.html', price:'무료',
    desc:'타고난 별 배치를 작은 섬의 풍경으로 그려 봐요.',
    meta:{ d:'나의 섬', q:'내 운명이 섬이라면?', m:'자미두수', c:'fun', k:['섬 그림','성향'], s:['섬'], t:['fun','self'], by:['yeoni','neo'] } },
  { id:'past-life-face', name:'전생 관상', href:'/ggulggul/?action=openPastLifeFaceApp', price:'무료 시작',
    desc:'얼굴 사진 한 장으로 전생의 모습을 재미있게 상상해 봐요.',
    meta:{ d:'전생 얼굴', q:'내 전생의 얼굴은?', m:'관상', c:'tarot', k:['얼굴 사진','전생'], s:['전생','전생 테스트'], t:['fun'], need:'photo', friend:true } },
  { id:'yeon-star-hug', name:'연이의 마음 별자리', href:'/yeon-star-hug/', price:'무료',
    desc:'지금 감정을 고르면 연이가 별빛 같은 한마디를 건네요.',
    meta:{ d:'마음 위로', q:'지금 내 마음에 필요한 말은?', m:'심리', c:'love', k:['지금 감정','위로 한마디'], s:['위로','감정'], t:['self'], by:['yeoni'], need:'none' } },
  { id:'cosmic-soul-meditation', name:'코스믹 소울 명상', href:'/cosmic-soul-meditation.html', price:'무료', featureKey:'cosmic-soul-meditation',
    desc:'30분이나 60분, 소리에 기대어 천천히 쉬어 가요.',
    meta:{ d:'우주 명상', q:'잠깐 쉬어 갈까?', m:'명상', c:'star', k:['명상 음악','휴식'], s:['명상','휴식','잠'], t:['self'], need:'none' } },
  { id:'tarot-healing', name:'회복 타로', href:'/tarot/healing/', price:'무료',
    desc:'카드 네 장으로 지친 마음이 쉬어 갈 곳을 찾아요.',
    meta:{ d:'위로 타로', q:'지친 마음, 어떻게 달랠까?', m:'타로', c:'tarot', k:['카드 4장','회복'], s:['힐링','위로'], t:['self'], need:'none' } },
  { id:'tarot-self-esteem', name:'자존감 타로', href:'/tarot/self-esteem/', price:'무료',
    desc:'카드 다섯 장으로 남의 시선에 흔들린 마음을 돌아봐요.',
    meta:{ d:'자존감 타로', q:'나를 조금 더 좋아하려면?', m:'타로', c:'tarot', k:['카드 5장','자존감'], s:['자신감'], t:['self'], need:'none' } },
  { id:'flower', name:'운명의 꽃', href:'/flower/', price:'무료', featureKey:'flower-fc',
    desc:'네 가지 점술로 본 나를 꽃 한 송이로 보여 줘요.',
    meta:{ d:'탄생 꽃', q:'나를 닮은 꽃은?', m:'꽃점', c:'love', k:['꽃 한 송이','성향'], s:['꽃점','탄생화'], t:['self','fun'], friend:true } },
  { id:'blood-type', name:'혈액형 운세', href:'/blood-type-app.html', price:'무료',
    desc:'혈액형으로 보는 오늘 운세와 성격, 궁합이에요.',
    meta:{ d:'혈액형 운세', q:'내 혈액형 오늘 운세는?', m:'혈액형', c:'fun', k:['혈액형','성격·궁합'], s:['혈액형','혈액형 궁합'], t:['fun'], need:'none', friend:true } },
  { id:'tarot-prompt-maker', name:'타로 오라클 상담', href:'/tarot/prompt-maker/', price:'5,000원', featureKey:'tarot-prompt-maker',
    desc:'질문과 뽑은 카드를 놓고 한 장씩 자세히 풀어요.',
    meta:{ d:'깊은 타로 풀이', q:'뽑은 카드, 더 깊이 읽으면?', m:'타로', c:'tarot', k:['뽑은 카드','자세한 풀이'], t:['today','life'], need:'question' } },
  { id:'prompt-hub', name:'프롬프트 생성기', href:'/fortune/prompt-hub/', price:'무료', featureKey:'fortune-prompt-hub-generate',
    desc:'다른 AI에게 내 운세를 물어볼 질문 문장을 만들어 줘요.',
    meta:{ d:'AI 질문 만들기', q:'AI에게 내 운세를 물어보려면?', m:'종합', c:'fun', k:['질문 문장','복사해서 쓰기'], s:['프롬프트','챗지피티','AI 운세'], t:['fun'], need:'question' } },
  { id:'pet-saju', name:'반려동물 사주', href:'/pet-saju.html', price:'무료 시작',
    desc:'우리 아이의 타고난 기운과 오늘 운세를 봐요.',
    meta:{ d:'강아지·고양이 사주', q:'우리 아이는 어떤 성격일까?', m:'사주', c:'fun', k:['강아지·고양이','성격'], s:['강아지','고양이','펫','반려견','반려묘'], t:['family'], need:'pet', friend:true } },
  { id:'four-cut', name:'사주 네컷', href:'/saju/four-cut/', price:'무료',
    desc:'내 사주를 네 컷 사진처럼 만들어 친구에게 보여 줘요.',
    meta:{ d:'사주 네컷 사진', q:'사주로 찍는 네 컷 사진은?', m:'사주', c:'fun', k:['네 컷 사진','저장·공유'], s:['인생네컷','네컷'], t:['fun'], friend:true } },
  { id:'destiny-anatomy', name:'나의 뇌구조', href:'/saju/destiny-anatomy/', price:'무료',
    desc:'내 머릿속을 채운 생각을 사주로 나눠 그려요.',
    meta:{ d:'뇌구조 테스트', q:'내 머릿속은 뭘로 차 있을까?', m:'사주', c:'fun', k:['머릿속 지도','저장·공유'], s:['뇌구조','뇌 구조'], t:['fun'], friend:true } },
  { id:'teto-egen', name:'테토·에겐 테스트', href:'/saju/teto-egen/', price:'무료',
    desc:'사주로 보는 나의 테토 기운과 에겐 기운이에요.',
    meta:{ d:'테토 에겐 테스트', q:'나는 테토일까, 에겐일까?', m:'사주', c:'fun', k:['테토','에겐'], s:['테토남','테토녀','에겐남','에겐녀'], t:['fun'], friend:true } },
  { id:'dopamine', name:'도파민 테스트', href:'/saju/dopamine/', price:'무료',
    desc:'내가 쉽게 빠지는 재미가 무엇인지 사주로 봐요.',
    meta:{ d:'도파민 테스트', q:'나는 무엇에 빠지기 쉬울까?', m:'사주', c:'fun', k:['빠지기 쉬운 것','테스트'], s:['중독','도파민'], t:['fun'], friend:true } },
  { id:'t-test', name:'극T 테스트', href:'/saju/t-test/', price:'무료',
    desc:'내 말투와 생각이 얼마나 T인지 사주로 재 봐요.',
    meta:{ d:'T 성향 테스트', q:'나는 얼마나 T일까?', m:'사주', c:'fun', k:['T와 F','테스트'], s:['극T','극F','T발'], t:['fun'], friend:true } },
  { id:'ai-prompt-card', name:'AI 프롬프트 카드', href:'/saju/ai-prompt-card/', price:'무료',
    desc:'내 사주를 한 장에 정리해 다른 AI에게 보여 줄 수 있어요.',
    meta:{ d:'사주 프롬프트 카드', q:'내 사주를 카드로 만들면?', m:'사주', c:'fun', k:['나만의 카드','복사해서 쓰기'], s:['프롬프트 카드'], t:['fun'] } },
  { id:'saju-lotto', name:'사주 로또', href:'/saju/lotto-ritual/', price:'무료',
    desc:'내 사주의 기운으로 재미 삼아 번호를 골라요. 당첨과는 관계없어요.',
    meta:{ d:'로또 번호', q:'내 사주에 맞는 번호는?', m:'사주', c:'work', k:['번호 고르기','행운'], s:['로또','로또 번호','복권','행운 번호'], t:['fun','work'], friend:true } },
  { id:'skill-tree', name:'사주 스킬 트리', href:'/saju/skill-tree/', price:'무료', featureKey:'rpt_skillTreeCard',
    desc:'타고난 재능을 게임 능력치처럼 펼쳐 봐요.',
    meta:{ d:'능력치 테스트', q:'내 타고난 능력치는?', m:'사주', c:'fun', k:['능력치','성장'], s:['능력치','스탯'], t:['fun','self'], friend:true } },
  { id:'season-rhythm', name:'절기 리듬', href:'/saju/season-rhythm/', price:'무료',
    desc:'지금 절기와 내 사주가 만나는 흐름을 생활 리듬으로 읽어요.',
    meta:{ d:'절기 운세', q:'이번 절기, 나는 어떻게 지낼까?', m:'사주', c:'world', k:['이번 절기','생활 리듬'], s:['절기','24절기','동지','입춘'], t:['today','self'] } },
  { id:'neo-education', name:'네오의 별빛 진로 지도', href:'/neo-education/', price:'30,000원', featureKey:'neo-education-career',
    desc:'아이에게 맞는 공부법과 진로의 방향을 네오가 짚어 줘요.',
    meta:{ d:'아이 진로 상담', q:'어떤 진로가 나에게 맞을까?', m:'상담', c:'work', k:['공부법','맞는 진로'], s:['진로','공부','학업','전공','자녀 진로','수험생'], t:['work','family'], by:['neo'], need:'child' } },
  { id:'yeoni-beauty', name:'연이의 아우라 사진관', href:'/yeoni-beauty/', price:'10,000원', featureKey:'yeoni-beauty-recipe',
    desc:'타고난 기운으로 어울리는 색과 분위기를 찾아 줘요.',
    meta:{ d:'분위기·색 찾기', q:'나에게 어울리는 분위기는?', m:'사진', c:'love', k:['어울리는 색','분위기'], s:['퍼스널 컬러','뷰티','스타일'], t:['self','fun'], by:['yeoni'] } },
  { id:'hwatu-life', name:'화투 인생', href:'/oracle/hwatu-life/', price:'무료',
    desc:'일곱 가지 질문에 답하면 내 인생을 닮은 화투 패를 보여 줘요.',
    meta:{ d:'화투 성향 테스트', q:'내 인생을 화투로 펼치면?', m:'화투', c:'fun', k:['질문 7개','화투 패'], s:['화투 테스트'], t:['fun'], need:'none', friend:true } },
  { id:'moonlit-lotus', name:'달빛 연등', href:'/moonlit-lotus/', price:'무료',
    desc:'소원을 적은 연꽃 등을 달빛 물 위에 띄워요.',
    meta:{ d:'소원 연등', q:'연등에 소원을 띄워 볼까?', m:'놀이', c:'love', k:['소원','연꽃 등'], s:['소원','연등','소원 빌기'], t:['fun'], by:['yeoni'], need:'none' } },
  { id:'mini-games', name:'미니게임', href:'/mini-games/', price:'대부분 무료',
    desc:'심심할 때 짧게 즐기는 운세 놀이 아홉 가지예요.',
    meta:{ d:'운세 미니게임', q:'심심한데 한 판 할까?', m:'놀이', c:'fun', k:['짧은 놀이','9가지'], s:['게임','심심풀이','놀이'], t:['fun'], need:'none', friend:true } },
  { id:'recipes', name:'사주 레시피', href:'/recipes/', price:'무료',
    desc:'타고난 기운에 어울리는 한 끼를 웹툰으로 읽어요.',
    meta:{ d:'사주 요리법', q:'오늘 기운에 맞는 한 끼는?', m:'읽을거리', c:'world', k:['오늘 한 끼','요리 웹툰'], s:['요리','음식','레시피'], t:['read'], need:'none' } },
  { id:'entry-webtoon', name:'상담 이야기 웹툰', href:'/entry-webtoon/', price:'무료',
    desc:'사주와 타로 상담이 어떻게 이어지는지 만화로 봐요.',
    meta:{ d:'상담 웹툰', q:'상담 이야기, 만화로 볼까?', m:'읽을거리', c:'tarot', k:['만화','상담 미리보기'], s:['웹툰','만화'], t:['read'], need:'none' } },
];
// 같은 상품(같은 featureKey·같은 가격)이면 목록·검색에 대표 카드 하나만 둔다. 주소·결제·기록은 그대로다.
// FLOW_V2 상품은 product-catalog.mjs 의 legacy.productId 로 대표 관계를 계산한다.
// 오늘의 운세 허브는 오늘의 운세와 같은 /today/ 화면이다.
export const FOLDED_SERVICES = { 'today-hub':'daily-fortune' };

// 둘러보기에만 나오는 카드. 홈 검색은 한 질문 상담을 스스로 맨 앞에 보여 주므로 DIRECT_SERVICES 에 넣으면 두 번 나온다.
// 가격은 적지 않는다. featureKeys 가운데 판매 중인 가장 낮은 금액을 등록소에서 읽는다. webOnly 는 앱에서 팔지 않는다는 뜻이다.
export const EXPLORE_ONLY = [
  { id:'yeoni-one-question', name:'연이의 한 질문 상담', href:CHAT_ONE_QUESTION_PATH, featureKeys:CHAT_ONE_QUESTION_KEYS, webOnly:true,
    desc:'궁금한 일 하나를 적으면 연이가 그 질문에만 답해 줘요.',
    meta:{ d:'한 질문 상담', q:'궁금한 거 딱 하나만 물어볼까?', m:'상담', c:'east', k:['질문 하나','짧은 상담'],
      s:['한 질문','질문하기','질문 상담','고민상담','카톡 상담','카카오톡 상담','카카오톡으로 받기'], t:['life','love','work'], by:['yeoni'] } },
];

// 둘러보기에서 카드 하나로 합쳐 보이는 것. 주소·상품·가격·기록은 그대로다.
//   saju-question        내 사주 풀이와 같은 상품(yeongnyangi-saju-mackerel)
//   saju-compatibility   사주 궁합 화면에서 깊이로 고르는 상품(3,000원·10,000원)
export const EXPLORE_FOLDS = { ...FOLDED_SERVICES, 'saju-question':'saju-reading', 'saju-compatibility':'compatibility' };

// 질문형 상담(concept-consult) 가운데 둘러보기에 올려도 되는 것. 여기 없으면 어디에도 나오지 않는다.
// 이름·질문·가격은 등록소와 i18n 이 원본이라 적지 않는다. position 은 카드의 정사각 그림에서 얼굴이 남는 자리다.
// 판매는 서버가 연다. 화면은 js/core/question-shelf.mjs 의 readOpenConcepts() 로 확인한 것만 보여 준다.
export const EXPLORE_CONCEPTS = {
  'feng-shui':{ m:'사주', c:'east', position:'50% 50%', desc:'내 사주에 맞춰 집에서 무엇부터 바꿀지 알려 줘요.',
    k:['집 꾸미기','가구 배치'], s:['풍수','풍수지리','인테리어','이사','현관','침대 방향','가구','방 꾸미기','오행','자미두수','윤달','네오','색상','반려동물'],
    t:['family','self'], by:['yundal','neo'] },
  'money-bowl':{ m:'사주', c:'work', position:'50% 20%', desc:'돈이 들어오는 길과 새는 자리, 모이는 때를 짚어 줘요.',
    k:['재물운','돈 모으는 때'], s:['돈그릇','재물','금전운','돈 관리','저축','수입','자미두수'], t:['work','self'], by:['neo'] },
  'nine-charm':{ m:'사주', c:'love', position:'50% 0%', desc:'아홉 가지 매력 가운데 내 것 두 가지를 찾아 줘요.',
    k:['내 매력','끌리는 이유'], s:['홀림','매력','도화살','도화','홍염','이성운','첫인상'], t:['love','self'], by:['seohanbi'] },
  'reunion-reading':{ m:'사주', c:'love', position:'50% 0%', desc:'왜 멀어졌는지, 지금 다가갈지 기다릴지 알려 줘요.',
    k:['헤어진 사이','연락할 때'], s:['재회','전남친','전여친','전 애인','이별','다시 만남','연락','숙요'], t:['love'], by:['seohanbi'], need:'partner' },
  'marriage-secret':{ m:'사주', c:'love', position:'50% 35%', desc:'결혼하기 좋은 때와 함께 살면 편안한 사람을 봐요.',
    k:['결혼 시기','배우자'], s:['결혼','결혼운','배우자운','혼인','남편','아내','자미두수'], t:['love','life'], by:['yeoni'] },
  'success-path':{ m:'사주·자미두수', c:'east', position:'50% 40%', desc:'타고난 능력과 맞는 일, 성과가 나는 해를 짚어 줘요.',
    k:['맞는 일','성과 나는 해'], s:['성공','적성','직업','진로','재능','강점','스킬트리','자미두수','대운'], t:['self','life'], by:['neo'] },
  'crush-reading':{ m:'사주', c:'love', position:'50% 20%', desc:'두 사람 생일로 끌림과 속도를 보고 다가갈 때를 알려 줘요.',
    k:['썸','상대 마음'], s:['썸','짝사랑','호감','고백','답장','연락','그 사람 마음'], t:['love'], by:['seohanbi'], need:'partner' },
  'slump-reading':{ m:'사주', c:'love', position:'50% 20%', desc:'무엇이 식었는지, 쉬어 갈지 다시 맞출지 알려 줘요.',
    k:['권태기','식은 사이'], s:['권태기','장수 커플','오래 사귄','부부','이별 고민','거리 두기'], t:['love'], by:['yeoni'], need:'partner' },
  'noble-and-foe':{ m:'사주', c:'east', position:'50% 15%', desc:'나를 돕는 사람과 지치게 하는 사람, 만나는 때를 봐요.',
    k:['귀인','인간관계'], s:['귀인','악연','인간관계','인복','대인관계','친구','직장 사람','자미두수'], t:['self','life'], by:['yundal'] },
};

// 둘러보기 주제 탭. 'read'(읽고 듣기)는 탭이 아니라 화면 아래 선반이다.
export const EXPLORE_TOPICS = [
  { id:'today', label:'오늘' }, { id:'love', label:'연애·궁합' }, { id:'work', label:'돈·일' }, { id:'life', label:'올해·인생' },
  { id:'self', label:'나·마음' }, { id:'family', label:'가족·날짜' }, { id:'fun', label:'재미로' },
];
export const EXPLORE_MASTERS = {
  yeoni:'연이', neo:'네오', yeongnyangi:'영냥이', seohanbi:'서한비', yundal:'윤달', museong:'무성', heukwol:'흑월', master:'마스터', council:'다섯 마스터',
};
// 카드에는 생년월일보다 준비할 것이 더 있을 때만 적는다. none·question 은 추천 이유에만 쓴다.
export const EXPLORE_NEEDS = {
  none:'', question:'', time:'태어난 시각 필요', partner:'상대 생일 필요', mbti:'두 사람 MBTI 필요', photo:'사진 필요', dream:'꿈 내용 필요',
  child:'아이 생일 필요', pet:'반려동물 생일 필요',
};

// 홈 "지금 뭐가 궁금하세요?" 고민 버튼 8개. 누르면 3~5개를 펼친다.
export const CONCERNS = [
  { id:'heart', label:'그 사람 마음', items:['tarot-love-relationship','tarot-mindscan','tarot-three','compatibility'] },
  { id:'reunion', label:'재회', items:['tarot-reunion','karma-destiny-ai','love-pattern','sukuyo-compatibility-ai'] },
  { id:'compat', label:'궁합', items:['compatibility','tti-compat','nakshatra-compat','mbti-animal-compat','sukuyo-compatibility-ai'] },
  { id:'money', label:'돈', items:['neo-direct-strategy','saju-sibyl','life-golden-map','ziwei'] },
  { id:'career', label:'이직·직업', items:['tarot-ijik','career-style','destiny-compass','neo-direct-strategy'] },
  { id:'year', label:'올해 운', items:['new-year-2027','year-caution','tarot-year-fortune','samjae','daily-fortune'] },
  { id:'self', label:'나는 어떤 사람', items:['saju-reading','saju','human-design','astrology','animal-destiny'] },
  { id:'date', label:'좋은 날짜', items:['nakshatra-muhurta','son-eomneun-nal','sukuyo','daily-fortune'] },
];

// 검색어를 넣기 전에 보여 주는 추천 검색어. 실제 집계가 아니므로 "인기"라고 부르지 않는다.
export const SUGGESTED_QUERIES = ['재회', '이직', '궁합', '돈', '이사 날짜', '삼재'];

// 결과가 없을 때 "이런 운세는 어때요"로 따로 보여 주는 세 가지.
export const FALLBACK_SUGGESTIONS = ['saju-reading', 'tarot-three', 'daily-fortune'];

export function discoveryMeta(id) {
  return Object.hasOwn(SERVICE_DISCOVERY, id) ? SERVICE_DISCOVERY[id] : null;
}
