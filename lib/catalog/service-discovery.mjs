// 탐색용 메타데이터: 처음 온 사람이 알아보는 쉬운 이름, 한 줄 질문, 카드 키워드 2개, 검색 동의어.
// 가격·무료 여부·결제 상품 ID는 여기에 적지 않는다. 가격은 레지스트리(js/core/service-registry.js)와
// product-catalog.mjs, 무료 종료는 free-fortune-policy.mjs 가 정본이다.
//
// 열쇠는 레지스트리 서비스 ID 또는 FLOW_V2 상품 ID다.
//   d  쉬운 이름(displayName)      q  한 줄 질문
//   m  점술 종류 배지               c  분류 색(love·work·east·star·tarot·world·fun)
//   k  카드에 보이는 키워드 2개     s  검색 동의어(카드에는 보이지 않음)
//   depth  같은 주제의 가볍게/깊게 구분, kind  fortune(기본)·tool·fun
export const SERVICE_DISCOVERY = {
  // FLOW_V2 대표 상담 · 같은 featureKey 의 옛 카드를 대표한다
  'new-year-2027': { d:'2027 신년운세', q:'내년, 언제 움직이고 언제 쉴까?', m:'사주', c:'east', k:['열두 달 흐름','움직일 때'], s:['내년','새해','2027년','신년','올해 운'] },
  'saju-reading': { d:'내 사주 풀이', q:'나는 어떤 사람일까?', m:'사주', c:'east', k:['타고난 성격','올해 흐름'], s:['사주풀이','팔자','성격'] },
  'saju-question': { d:'고민 하나 사주로 물어보기', q:'지금 이 고민, 사주로 보면?', m:'사주', c:'east', k:['고민 하나','선택의 기준'], s:['질문','고민 상담','영냥이'] },
  'tarot-three': { d:'고민 타로 3장', q:'지금 고민, 카드의 답은?', m:'타로', c:'tarot', k:['카드 3장','질문 하나'], s:['고민 상담','찻집'] },
  'love-now': { d:'연애운', q:'새 인연은 언제 올까?', m:'사주', c:'love', k:['새 인연','지금 관계'], s:['연애','인연','솔로','남친','여친','속궁합'] },
  'love-pattern': { d:'연애 패턴 풀이', q:'왜 늘 비슷한 연애를 할까?', m:'사주', c:'love', k:['연애 패턴','반복되는 이별'], s:['연애 총정리','이별'] },
  'compatibility': { d:'두 사람 궁합', q:'우리 둘, 잘 맞을까?', m:'궁합', c:'love', k:['끌림','다툼'], s:['커플','연인 궁합'], depth:'가볍게' },
  'life-golden-map': { d:'인생 황금기 지도', q:'내 인생이 가장 빛나는 때는?', m:'사주', c:'east', k:['일·돈·사랑','인생 흐름'], s:['재물','황금기','인생 전체'] },
  'year-caution': { d:'올해 조심할 때', q:'올해 언제, 무엇을 조심할까?', m:'사주', c:'east', k:['조심할 달','미리 챙길 것'], s:['주의','조심','액운'] },
  'six-arts-fusion': { d:'6가지 점술 종합 풀이', q:'운세마다 말이 다를 때 무엇을 따를까?', m:'종합', c:'east', k:['여섯 점술','교차 확인'], s:['종합 운세','초융합'] },
  'neo-direct-strategy': { d:'직설 전략 상담', q:'지금 뭐부터 해야 할까?', m:'상담', c:'work', k:['문제의 핵심','실천 계획'], s:['돈','재물','사업','직장','팩폭'] },
  'baby-naming': { d:'아이 이름 짓기', q:'어떤 이름이 어울릴까?', m:'작명', c:'east', k:['아기 이름','한자 뜻'], s:['작명','애기 이름','아기 이름','개명','이름 짓기'] },

  // 레지스트리 서비스
  'fortune-chat': { d:'1:1 질문 상담', q:'궁금한 거 딱 하나만 물어보기', m:'상담', c:'east', k:['바로 질문','짧은 답'], s:['채팅 상담'] },
  'tarot-love-relationship': { d:'관계 타로', q:'그 사람은 나를 어떻게 볼까?', m:'타로', c:'love', k:['썸','상대 마음'], s:['속마음','짝사랑','그 사람 마음','썸남','썸녀'] },
  'tarot-reunion': { d:'재회 타로', q:'우리, 다시 만날까?', m:'타로', c:'love', k:['헤어진 연인','남은 마음'], s:['전남친','전여친','전 애인','헤어진 사람','이별'] },
  'tarot-mindscan': { d:'속마음 타로', q:'말과 다른 진심은?', m:'타로', c:'love', k:['속마음','망설임'], s:['썸','짝사랑','그 사람 마음','진심'] },
  'nakshatra-compat': { d:'별자리 궁합', q:'두 별점이 보는 우리 사이는?', m:'인도 별점', c:'star', k:['인도·일본 별점','궁합'] },
  'destiny-compass': { d:'방향 찾기', q:'어느 쪽으로 가야 할까?', m:'사주', c:'work', k:['선택','방향 전환'], s:['진로','갈림길','재물'] },
  'saju-sibyl': { d:'연간 대비 리포트', q:'올해 언제 조심할까?', m:'사주', c:'work', k:['지출 주의','관계 주의'], s:['돈','재물','지출'] },
  'tarot-ijik': { d:'이직 타로', q:'남을까, 옮길까?', m:'타로', c:'work', k:['퇴사','이직 시기'], s:['취업','직장','회사'] },
  'karma-destiny-ai': { d:'반복되는 인연 풀이', q:'왜 같은 인연을 반복할까?', m:'인도 별점', c:'love', k:['반복되는 선택','인연'] },
  'saju-guardian': { d:'사주 수호자', q:'내 사주의 수호자는?', m:'사주', c:'east', k:['수호자','소환'] },
  'tarot-year-fortune': { d:'12띠 타로', q:'올해 나의 흐름은?', m:'타로', c:'tarot', k:['띠','한 해 운'], s:['올해 운'] },
  'tarot-celestial-harmony': { d:'행성 타로', q:'내 마음 구석구석은?', m:'타로', c:'tarot', k:['카드 11장','내면'] },
  'nakshatra-muhurta': { d:'좋은 날 고르기', q:'언제가 좋을까?', m:'택일', c:'star', k:['결혼·이사','계약일'], s:['이사','결혼 날짜','이사 날짜','개업일','좋은 날','길일','택일'] },
  'saju': { d:'사주', q:'나는 어떤 사람일까?', m:'사주', c:'east', k:['타고난 성격','여덟 글자'] },
  'tarot': { d:'타로', q:'지금 고민, 카드의 답은?', m:'타로', c:'tarot', k:['카드 3장','질문 하나'] },
  'ziwei': { d:'자미두수', q:'내 별자리 12칸엔 뭐가 있을까?', m:'자미두수', c:'east', k:['별 지도','재물·직업'] },
  'sukuyo': { d:'숙요점', q:'이번 달 좋은 날은 언제?', m:'숙요', c:'star', k:['27개 별','인연 관계'] },
  'vedic': { d:'인도 별점', q:'인생이 바뀌는 때는?', m:'인도 별점', c:'star', k:['인생 전환기','별 지도'], s:['인도 점성술'] },
  'astrology': { d:'서양 별자리', q:'내가 태어난 순간의 하늘은?', m:'서양 별자리', c:'star', k:['태양·달 별자리','성격'], s:['서양 점성술'] },
  'human-design': { d:'휴먼 디자인', q:'나에게 맞는 결정 방식은?', m:'휴먼 디자인', c:'star', k:['에너지 타입','결정법'] },
  'nakshatra': { d:'인도 27별자리', q:'내 달의 별은?', m:'인도 별점', c:'star', k:['달의 별','타고난 성향'] },
  'maya': { d:'마야 달력', q:'내 탄생일의 상징은?', m:'마야', c:'world', k:['마야 달력','탄생 상징'] },
  'daily-fortune': { d:'오늘의 운세', q:'오늘은 어떤 하루?', m:'사주', c:'east', k:['매일 무료','한 줄 조언'], s:['일진','오늘 운'] },
  'palm-reading': { d:'손금', q:'내 손에 적힌 이야기는?', m:'손금', c:'world', k:['생명선','사진 분석'] },
  'physiognomy': { d:'관상', q:'내 얼굴의 인상은?', m:'관상', c:'world', k:['얼굴 인상','사진 분석'] },
  'dream': { d:'꿈해몽', q:'어젯밤 꿈의 뜻은?', m:'꿈', c:'fun', k:['꿈속 장면','반복되는 꿈'], s:['태몽','악몽'] },
  'psychotest': { d:'심리테스트', q:'요즘 내 마음은?', m:'심리', c:'fun', k:['가벼운 테스트','무료'] },
  'manse': { d:'만세력', q:'내 사주 여덟 글자는?', m:'사주', c:'east', k:['무료 차트','생년월일시'] },
  'famous-saju': { d:'유명인 사주', q:'그 사람의 사주는?', m:'사주', c:'east', k:['읽을거리','사주 풀이'] },
  'animal-destiny': { d:'동물점', q:'나를 닮은 동물은?', m:'사주', c:'fun', k:['동물 캐릭터','친구 비교'] },
  'career-style': { d:'직업 적성', q:'나에게 맞는 일은?', m:'사주', c:'work', k:['일할 때 강점','직무'], s:['이직','퇴사','취업','적성','직업','진로'] },
  'kemet-oracle': { d:'이집트 신탁', q:'신들의 조언은?', m:'신탁', c:'world', k:['고대 이집트','질문 하나'] },
  'ifa-oracle': { d:'서아프리카 신탁', q:'지금 필요한 가르침은?', m:'신탁', c:'world', k:['서아프리카','지혜'] },
  'juyuk-turtle': { d:'주역', q:'할까, 말까?', m:'주역', c:'world', k:['결정','64괘'] },
  'neville-meditation': { d:'상상 명상', q:'원하는 장면을 그려 볼까?', m:'명상', c:'fun', k:['명상','확언'] },
  'yoga-guru': { d:'별자리 요가', q:'내게 맞는 동작은?', m:'요가', c:'fun', k:['요가','몸과 마음'] },
  'tarot-numerology': { d:'숫자 타로', q:'내 생일 숫자의 뜻은?', m:'타로', c:'tarot', k:['생일 숫자','카드'] },
  'dream-psycho-analysis': { d:'심층 해몽', q:'꿈에 숨은 내 마음은?', m:'꿈', c:'fun', k:['무의식','숨은 감정'] },
  'animal-totem': { d:'수호 동물', q:'나를 지키는 동물은?', m:'신탁', c:'world', k:['수호 동물','상징'] },
  'mbti-animal-compat': { d:'MBTI 궁합', q:'우리는 어떤 동물 짝꿍?', m:'궁합', c:'fun', k:['MBTI','친구와 비교'] },
  'tarot-crystal-soul': { d:'원석 타로', q:'지금 내게 필요한 돌은?', m:'타로', c:'tarot', k:['원석','마음 돌봄'] },
  'royal-tea-oracle': { d:'찻잎점', q:'찻잔에 남은 모양은?', m:'찻잎점', c:'world', k:['찻잎','가까운 미래'] },
  'geomancy-oracle': { d:'흙점', q:'땅에 찍힌 답은?', m:'흙점', c:'world', k:['점 무늬','질문 하나'] },
  'stonehenge-runes': { d:'룬 문자', q:'오늘 뽑힌 돌의 뜻은?', m:'룬', c:'world', k:['룬 스톤','조언'] },
  'nakshatra-ai': { d:'일본·인도 별점 함께 보기', q:'두 별점이 함께 말하는 나는?', m:'인도 별점', c:'star', k:['두 별점 비교','깊은 상담'] },
  'nakshatra-vvip-codex': { d:'인도 27별자리 심층 풀이', q:'내 달의 별, 더 깊이 보면?', m:'인도 별점', c:'star', k:['심화 풀이','달의 별'] },
  'omikuji': { d:'오미쿠지', q:'오늘 뽑은 제비는?', m:'오미쿠지', c:'world', k:['제비뽑기','무료'] },
  'neo-consultation': { d:'이메일 상담', q:'네오가 직접 답해요', m:'상담', c:'east', k:['사람이 확인','이메일'] },
  'saju-compatibility': { d:'사주 궁합 깊게 보기', q:'오래 함께할 수 있을까?', m:'궁합', c:'love', k:['결혼','깊은 궁합'], s:['결혼 궁합'], depth:'깊게' },
  'saju-fpti': { d:'사주 성격 유형', q:'나는 무슨 타입?', m:'사주', c:'fun', k:['성격 유형','테스트'] },
  'luck-sync-diary': { d:'운기 다이어리', q:'운의 흐름을 기록해요', m:'기록', c:'fun', k:['다이어리','플래너'], kind:'fun' },
  'music': { d:'달빛 음악', q:'연이가 들려주는 음악', m:'음악', c:'fun', k:['음악','플레이리스트'], kind:'fun' },
  'novel': { d:'라이트 노벨', q:'연이와 네오의 이야기', m:'이야기', c:'fun', k:['연재','세계관'], kind:'fun' },
  'points': { d:'꿀단지 이용권', q:'이용권으로 더 가볍게', m:'이용권', c:'fun', k:['이용권','멤버십'], kind:'fun' },
};

// 무료 도구: 라우트는 이미 있고 결제가 없다. 검색과 "무료로 바로 보기"에만 나온다.
export const FREE_TOOLS = [
  { id:'samjae', name:'삼재띠 계산', href:'/fortune/samjae/', image:'/images/posters/samjae-360.webp',
    desc:'들삼재·눌삼재·날삼재가 드는 띠와 연도를 표로 봐요.',
    meta:{ d:'삼재 계산표', q:'올해 삼재인 띠는?', m:'계산표', c:'east', k:['들삼재·눌삼재','무료'], s:['삼재','들삼재','눌삼재','날삼재'], kind:'tool' } },
  { id:'son-eomneun-nal', name:'손 없는 날 달력', href:'/fortune/son-eomneun-nal/', image:'/images/posters/son-eomneun-nal-360.webp',
    desc:'달마다 손 없는 날을 달력으로 확인해요.',
    meta:{ d:'손 없는 날', q:'이삿날, 언제가 좋을까?', m:'달력', c:'east', k:['이삿날','달력'], s:['이사','이사 날짜','이삿날','손없는날'], kind:'tool' } },
  { id:'tti-compat', name:'띠궁합표', href:'/compatibility/tti/', image:'/images/posters/tti-compat-360.webp',
    desc:'12띠 삼합·육합·충·원진을 한 표로 봐요.',
    meta:{ d:'띠 궁합', q:'우리 띠, 잘 맞을까?', m:'궁합', c:'east', k:['12띠','삼합·충'], s:['띠궁합','궁합표'], kind:'tool' } },
];

// 같은 상품(같은 featureKey·같은 가격)이면 목록·검색에 대표 카드 하나만 둔다. 주소·결제·기록은 그대로다.
// FLOW_V2 상품은 product-catalog.mjs 의 legacy.productId 로 대표 관계를 계산한다.
// 오늘의 운세 허브는 오늘의 운세와 같은 /today/ 화면이다.
export const FOLDED_SERVICES = { 'today-hub':'daily-fortune' };

// 홈 "지금 뭐가 궁금하세요?" 고민 버튼 8개. 누르면 3~5개를 펼친다.
export const CONCERNS = [
  { id:'heart', label:'그 사람 마음', items:['tarot-love-relationship','tarot-mindscan','love-now','compatibility'] },
  { id:'reunion', label:'재회', items:['tarot-reunion','love-now','love-pattern','karma-destiny-ai'] },
  { id:'compat', label:'궁합', items:['compatibility','saju-compatibility','tti-compat','nakshatra-compat','mbti-animal-compat'] },
  { id:'money', label:'돈', items:['neo-direct-strategy','saju-sibyl','life-golden-map','ziwei'] },
  { id:'career', label:'이직·직업', items:['tarot-ijik','career-style','destiny-compass','neo-direct-strategy'] },
  { id:'year', label:'올해 운', items:['new-year-2027','year-caution','tarot-year-fortune','samjae','daily-fortune'] },
  { id:'self', label:'나는 어떤 사람', items:['saju-reading','saju','human-design','astrology','animal-destiny'] },
  { id:'date', label:'좋은 날짜', items:['nakshatra-muhurta','son-eomneun-nal','sukuyo','daily-fortune'] },
];

// 검색어를 넣기 전에 보여 주는 추천 검색어. 실제 집계가 아니므로 "인기"라고 부르지 않는다.
export const SUGGESTED_QUERIES = ['재회', '이직', '궁합', '돈', '이사 날짜', '삼재'];

// 결과가 없을 때 "이런 운세는 어때요"로 따로 보여 주는 세 가지.
export const FALLBACK_SUGGESTIONS = ['saju-question', 'tarot-three', 'daily-fortune'];

export function discoveryMeta(id) {
  return Object.hasOwn(SERVICE_DISCOVERY, id) ? SERVICE_DISCOVERY[id] : null;
}
