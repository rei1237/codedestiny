// 공용 홈 `/` 히어로와 두 장 카드 문구. 2026-12-12 「달빛 예화」 개편 → 2026-12-14 「두 세계의 문」 개편(사용자 승인, docs/design/redesign-2026-12).
// 웹 홈은 한국어 전용이고 런타임 사전은 ko 를 건너뛰므로, 키 이름을 단 이 모듈 한 곳에서만 문구를 읽는다.
// 🔴 대통령 기록 문구는 여기 적지 않는다 — eyebrow·근거 링크는 lib/marketing/trust-record.mjs 정본을 쓴다
//    (2026-12-12 사용자 결정: 기존 승인 문구 유지, '적중'·'방식까지' 표현 금지).
// 시작 가격은 app/page.js 에서 계산해 카드 본문과 접근성 이름에 함께 노출한다.
export const HOME_DRAW_COPY = Object.freeze({
  'home.explore.title': '오늘 내 운은\n어떨까요?',
  'home.explore.start': '무료로 보기',
  'home.explore.recommended': '추천 상담',
  'home.explore.reports': '마스터 상담',
  'home.explore.more': '연이와 영냥이 만나기',
  'home.hero.title': '지금, 가장 궁금한 건 무엇인가요?',
  'home.hero.body': '내 삶의 흐름을 넓게 살펴보고 싶을 때도,\n마음에 걸린 한 가지 질문을 깊이 풀고 싶을 때도.',
  'home.hero.disclaimer': '과거 분석 사례이며, 특정 사건의 예측이나 같은 결과를 보장하지 않습니다. 풀이 글은 AI가 내 정보로 계산한 결과를 바탕으로 써요.',
  'home.draw.listLabel': '꿀꿀 운세와 영냥이 카드',
  'home.draw.ggulggul.label': '연이의 꽃정원',
  'home.draw.yeongnyangi.label': '영냥이의 점술방',
  'home.draw.ggulggul.tagline': '내 삶을 넓게 읽는 운세 리포트',
  'home.draw.yeongnyangi.tagline': '내 질문을 깊게 파고드는 맞춤 상담',
  'home.draw.ggulggul.action': '리포트 둘러보기',
  'home.draw.yeongnyangi.action': '내 질문 상담하기',
  'home.draw.ggulggul.description': '연애부터 재물, 직업, 인생의 전환점까지. 지금 내게 필요한 리포트를 골라보세요.',
  'home.draw.yeongnyangi.description': '궁금한 질문을 깊이 분석하고, 정해진 목차에 따라 내 성향과 선택의 방향까지 구체적으로 풀어드려요.',
  // 카드 위 말풍선(캐릭터 한마디). 세계관 단위(생선)는 영냥이 홈에서 처음 풀어 준다.
  'home.draw.ggulggul.line': '오늘은 어떤 이야기를 펼쳐볼까요?',
  'home.draw.yeongnyangi.line': '혼자 고민하던 그 질문, 나한테 들려줘.',
  'home.draw.ggulggul.seal': '蓮',
  'home.draw.yeongnyangi.seal': '月',
  'home.draw.random': '카드 섞어서 뽑기',
  'home.draw.live.shuffle': '카드를 섞고 있어요.',
  'home.draw.live.ggulggul': '연이의 꽃정원으로 들어가요.',
  'home.draw.live.yeongnyangi': '영냥이의 점술방으로 들어가요.',
  // 랜딩 맨 아래의 재진입은 카드를 다시 그리지 않고 첫 화면 카드로 올려 보내는 글자 링크 하나다.
  'home.draw.backToCards': '카드 다시 고르기',
});

/** 키로 문구를 읽는다. 없는 키는 빌드·테스트에서 바로 드러나게 던진다(fail-closed). */
export function homeDrawText(key, values = {}) {
  const text = HOME_DRAW_COPY[key];
  if (typeof text !== 'string') throw new Error(`home-draw-copy: missing key ${key}`);
  return text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}
