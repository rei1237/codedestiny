export const SERVICE_GUIDE_LABEL = '웹툰으로 미리 보는 운세 상담';
export const quickGuideStories = [
  {"id":"saju","name":"기본 사주와 라이트 풀이","comic":"basic-saju","href":"/saju/free/","action":"기본 사주 살펴보기"},
  {"id":"daily","name":"오늘·내일의 운세","comic":"daily","href":"/fortune/today/","action":"오늘의 운세 보기"},
  {"id":"tarot","name":"질문에 맞는 타로","comic":"basic-tarot","href":"/tarot/","action":"타로 고르기"},
  {"id":"compatibility","name":"숙요점과 두 사람의 관계","comic":"sukuyo-compat","href":"/sukuyo/compatibility/","action":"두 사람의 숙요 궁합 살펴보기"},
  {"id":"cat","name":"영냥이의 달빛 점술방","comic":"cat","href":"/yeongnyangi/","action":"영냥이 만나기"},
];

export const guideGroups = [
  { id: 'signature', title: '대표 상담 · 고민이 이야기가 될 때',
    intro: '답장을 기다리는 밤부터 한 해의 계획까지. 연이와 네오, 마스터들이 서로 다른 방식으로 고민을 풀어요.',
    ids: ['love-secret', 'new-year', 'life-book', 'tea', 'neo', 'codex'] },
  { id: 'expert', title: '전문가 상담 · 같은 고민, 다른 지도',
    intro: '사주 말고도 나를 읽는 방법은 여럿이에요. 자미두수·점성술·베다점·숙요점이 같은 고민을 각자 어떤 근거로 푸는지, 짧은 이야기로 먼저 만나 보세요.',
    ids: ['ziwei', 'astrology', 'vedic', 'sukuyo-compat', 'legacy-naming', 'karma', 'fusion'] },
];
