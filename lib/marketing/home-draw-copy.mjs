// 공용 홈 `/` 히어로와 두 장 카드 문구. 2026-12-12 「달빛 예화」 개편 → 2026-12-14 「두 세계의 문」 개편(사용자 승인, docs/design/redesign-2026-12).
// 웹 홈은 한국어 전용이고 런타임 사전은 ko 를 건너뛰므로, 키 이름을 단 이 모듈 한 곳에서만 문구를 읽는다.
// 🔴 대통령 기록 문구는 여기 적지 않는다 — eyebrow·근거 링크는 lib/marketing/trust-record.mjs 정본을 쓴다
//    (2026-12-12 사용자 결정: 기존 승인 문구 유지, '적중'·'방식까지' 표현 금지).
// 시작 가격은 app/page.js 에서 계산해 카드 본문과 접근성 이름에 함께 노출한다.
export const HOME_DRAW_COPY = Object.freeze({
  'home.explore.askTitle': '영냥이에게\n물어볼까요?',
  'home.explore.recommended': '추천 상담',
  'home.explore.reports': '마스터 상담',
  'home.explore.more': '상담 비교와 리포트 예시 보기',
  // 2026-12-22 브랜드 관문: H1 은 무엇을 해 주는 곳인지, 소개는 두 공간의 역할(brand-facts spaces)을 쉬운 말로.
  'home.hero.title': '오늘은 누구에게 물어볼까요?',
  'home.hero.body': '달빛 아래, 오늘의 운세',
  // 2026-12-24 포스터 첫 화면: 버튼은 무료 오늘의 운세 하나, 가격 줄 숫자는 app/page.js 카탈로그 계산값을 끼운다.
  'home.hero.cta': '오늘의 운세 무료로 보기',
  'home.hero.price': '{free} · 연이 한 질문 상담 {price}',
  'home.hero.disclaimer': '과거 분석 사례이며, 특정 사건의 예측이나 같은 결과를 보장하지 않습니다. 풀이 글은 AI가 내 정보로 계산한 결과를 바탕으로 써요.',
  'home.draw.human': '사람 모습',
  'home.draw.ggulggul.animal': '꽃돼지 변신',
  'home.draw.yeongnyangi.animal': '영냥이 변신',
  'home.draw.ggulggul.switch': '연이의 꽃돼지 변신 보기',
  'home.draw.yeongnyangi.switch': '네오의 영냥이 변신 보기',
  'home.draw.ggulggul.restore': '연이의 사람 모습 보기',
  'home.draw.yeongnyangi.restore': '네오의 사람 모습 보기',
  'home.draw.listLabel': '꿀꿀 운세와 영냥이 카드',
  'home.draw.ggulggul.label': '연이의 꽃정원',
  'home.draw.yeongnyangi.label': '네오의 점술방',
  'home.draw.ggulggul.tagline': '주제별 리포트 고르기',
  'home.draw.yeongnyangi.tagline': '영냥이에게 질문하기',
  'home.draw.ggulggul.action': '꽃정원 둘러보기',
  'home.draw.yeongnyangi.action': '영냥이에게 묻기',
  'home.draw.ggulggul.description': '연애부터 재물, 직업, 인생의 전환점까지. 지금 내게 필요한 리포트를 골라보세요.',
  'home.draw.yeongnyangi.description': '먼저 연락해도 될지, 이직은 언제가 좋을지. 지금 고민에 영향을 주는 내 성향과 선택지를 함께 살펴봐요.',
  // 카드 위 말풍선(캐릭터 한마디). 세계관 단위(생선)는 영냥이 홈에서 처음 풀어 준다.
  'home.draw.ggulggul.greet': '연이에게 인사하기',
  'home.draw.yeongnyangi.greet': '영냥이에게 인사하기',
  'home.draw.ggulggul.line': '반가워요! 꽃차 한 잔 어때요?',
  'home.draw.yeongnyangi.line': '어떤 이야기를 들려주시겠어요?',
  'home.draw.ggulggul.seal': '蓮',
  'home.draw.yeongnyangi.seal': '月',
  'home.draw.random': '입구 무작위 선택',
  'home.draw.browse': '추천 상담 보기',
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
