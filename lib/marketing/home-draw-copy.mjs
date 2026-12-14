// 공용 홈 `/` 히어로와 두 장 카드 문구. 2026-12-12 「달빛 예화」 개편 → 2026-12-14 「두 세계의 문」 개편(사용자 승인, docs/design/redesign-2026-12).
// 웹 홈은 한국어 전용이고 런타임 사전은 ko 를 건너뛰므로, 키 이름을 단 이 모듈 한 곳에서만 문구를 읽는다.
// 🔴 대통령 기록 문구는 여기 적지 않는다 — eyebrow·근거 링크는 lib/marketing/trust-record.mjs 정본을 쓴다
//    (2026-12-12 사용자 결정: 기존 승인 문구 유지, '적중'·'방식까지' 표현 금지).
// {price} 는 app/page.js 가 계산한 시작 가격 줄로 바뀐다. 숫자를 여기 적지 않는다.
export const HOME_DRAW_COPY = Object.freeze({
  // H1 은 이 화면에서 할 일(카드 고르기)을 말한다. 쉼표 뒤에서 줄을 나눈다(HomeLandingSections).
  'home.hero.title': '카드 한 장 고르면, 거기서부터 시작해요',
  // "넓게/깊게"는 첫 화면에서 여기 한 번만 쓴다.
  'home.hero.body': '연이는 내 흐름 전체를 넓게, 영냥이는 질문 하나를 깊게 읽어요.',
  'home.hero.disclaimer': '과거 분석 사례이며, 특정 사건의 예측이나 같은 결과를 보장하지 않습니다. 풀이 글은 AI가 내 정보로 계산한 결과를 바탕으로 써요.',
  'home.draw.listLabel': '꿀꿀 운세와 영냥이 카드',
  'home.draw.ggulggul.label': '연이의 꽃정원',
  'home.draw.yeongnyangi.label': '영냥이의 점술방',
  'home.draw.ggulggul.aria': '연이의 꽃정원으로 들어가기, 꿀꿀 운세, {price}',
  'home.draw.yeongnyangi.aria': '영냥이의 점술방으로 들어가기, {price}',
  // 카드 위 말풍선(캐릭터 한마디). 세계관 단위(생선)는 영냥이 홈에서 처음 풀어 준다.
  'home.draw.ggulggul.line': '어서 와요, 꽃정원 문 열어 둘게요.',
  'home.draw.yeongnyangi.line': '왔냥. 질문 하나만 들고 와.',
  'home.draw.ggulggul.seal': '蓮',
  'home.draw.yeongnyangi.seal': '月',
  'home.draw.random': '못 고르겠으면 섞어서 뽑기',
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
