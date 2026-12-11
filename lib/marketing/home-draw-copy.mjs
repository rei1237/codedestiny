// 공용 홈 `/` 히어로와 두 장 카드 뽑기 문구(2026-12-12 사용자 요청 「달빛 예화」 개편).
// 웹 홈은 한국어 전용이고 런타임 사전은 ko 를 건너뛰므로, 키 이름을 단 이 모듈 한 곳에서만 문구를 읽는다.
// 🔴 대통령 기록 문구는 여기 적지 않는다 — eyebrow·근거 링크는 lib/marketing/trust-record.mjs 정본을 쓴다
//    (2026-12-12 사용자 결정: 기존 승인 문구 유지, '적중'·'방식까지' 표현 금지).
// {price} 는 app/page.js 가 계산한 시작 가격 줄로 바뀐다. 숫자를 여기 적지 않는다.
export const HOME_DRAW_COPY = Object.freeze({
  'home.hero.title': '아직도 사주를 잘 모르는 사람이 만든 운세를 보고 계신가요?',
  'home.hero.titleMuted': '사주를 잘 모르는 사람',
  'home.hero.claim': '10년 경력 명리학자가 직접 설계한 꿀꿀 운세는 다릅니다.',
  'home.hero.claimFoil': '다릅니다.',
  'home.hero.body': '정확한 사주 로직 위에 세운 상담, 그리고 타로·자미두수·점성술까지. 특유의 꼼꼼함으로 하나하나 디테일하게 풀어 드려요.',
  'home.hero.disclaimer': '과거 분석 사례이며, 특정 사건의 예측이나 같은 결과를 보장하지 않습니다. 풀이 글은 AI가 내 정보로 계산한 결과를 바탕으로 써요.',
  'home.draw.prompt': '두 장 중 지금 마음이 가는 한 장을 뽑아 보세요',
  'home.draw.hint': '연이는 넓게, 영냥이는 깊게 읽어요.',
  'home.draw.listLabel': '꿀꿀 운세와 영냥이 카드',
  'home.draw.ggulggul.label': '넓게 읽기 · 꿀꿀 운세',
  'home.draw.yeongnyangi.label': '깊게 읽기 · 영냥이',
  'home.draw.ggulggul.aria': '꿀꿀 운세 카드 뽑기, 넓게 읽기, {price}',
  'home.draw.yeongnyangi.aria': '영냥이 카드 뽑기, 깊게 읽기, {price}',
  'home.draw.ggulggul.speaker': '연이',
  'home.draw.yeongnyangi.speaker': '영냥이',
  'home.draw.ggulggul.line': '넓게, 같이 볼게요. 꽃정원으로 가요!',
  'home.draw.yeongnyangi.line': '생선 준비됐냥? 질문 하나, 끝까지 봐줄게.',
  'home.draw.ggulggul.seal': '蓮',
  'home.draw.yeongnyangi.seal': '月',
  'home.draw.enter.ggulggul': '꽃정원 들어가기',
  'home.draw.enter.yeongnyangi': '영냥이에게 가기',
  'home.draw.again': '다시 고르기',
  'home.draw.random': '고르기 어렵다면, 운명에 맡기기',
  'home.draw.live.shuffle': '카드를 섞고 있어요.',
  'home.draw.live.ggulggul': '1초 뒤 꽃정원으로 이동합니다.',
  'home.draw.live.yeongnyangi': '1초 뒤 영냥이에게 이동합니다.',
  'home.draw.live.ggulggul.manual': '꿀꿀 운세 카드를 골랐어요. 꽃정원 들어가기를 눌러 주세요.',
  'home.draw.live.yeongnyangi.manual': '영냥이 카드를 골랐어요. 영냥이에게 가기를 눌러 주세요.',
  'home.draw.compactTitle': '두 장 중에서, 지금 마음이 가는 쪽으로.',
});

/** 키로 문구를 읽는다. 없는 키는 빌드·테스트에서 바로 드러나게 던진다(fail-closed). */
export function homeDrawText(key, values = {}) {
  const text = HOME_DRAW_COPY[key];
  if (typeof text !== 'string') throw new Error(`home-draw-copy: missing key ${key}`);
  return text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}
