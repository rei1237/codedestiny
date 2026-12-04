// 2026-11-13 사용자 요청: 무료 홍보 칩(사주 결과 안 카드 9개)마다 설명 상세 페이지를 둔다. 표시 전용 레지스트리다.
// 🔴 무료 여부·가격·결제를 여기서 정하지 않는다. 무료 범위의 정본은 lib/payment/free-fortune-policy.mjs,
//    홍보 기한은 lib/marketing/free-promo.mjs 의 FREE_PROMO.endsAt 하나다(배지 날짜는 거기서 계산한다).
// 🔴 재미 카드 7개 문구는 복사하지 않고 feature-marketing-copy.generated.json(셸 정본에서 생성)을 그대로 읽는다.
//    원천 JSON 은 고치지 않는다. 홍보 기간이나 같은 화면의 다른 문장과 어긋나는 문장만 excludePhrases 로 이 화면에서 걸러 낸다.
//    명식·절기 두 개는 원천 문구가 없어 엔진 동작(js/saju-engine.js renderManse·_CD_NATAL_STUBS, js/core/saju/manse-view.js,
//    lib/saju/natal-core/shinsal/, worker/lib/saju-section/paid-natal-reading.src.js)에서 확인한 사실만 적었다.
// cardName 은 사주 결과 화면에서 사용자가 보는 카드 이름이다(js/core/saju/reportDashboard.js rd.label.*, index.html 섹션 제목).
// image 는 히어로 그림(실제 픽셀 크기를 적는다). 없으면 heroGlyphs 글자 히어로(장식, [글자, 읽는 법])를 쓴다.
// ogImage 는 공유 미리보기 그림이다. 히어로 그림을 1200x630 으로 가운데 자른 JPG 라 buildSeoMetadata 의 1200x630 표기와 맞는다
//    (webp 는 카카오·네이버 미리보기 호환이 약해 쓰지 않는다. 만든 방법: D:\CodeDestiny-Build\free-feature-art-20261113\export.mjs og).
//    히어로 그림을 바꾸면 OG JPG 도 다시 만든다.
// indexable 은 기본 true(색인). false 면 그 페이지는 noindex 이고 사이트맵(scripts/generate-sitemap.mjs)에서도 빠진다.
//    2026-11-13(6c-2) 실측: verify-adsense-readiness 의 getVisibleText(페이지 전체, script·style·svg 제외, 공백 1칸 정리)로
//    9개 모두 1,668~2,029자라 색인한다. 문구를 줄이면 다시 재고 정한다(채우기용 문장을 넣어 넘기지 않는다).
import featureMarketingCopy from './feature-marketing-copy.generated.json' with { type: 'json' };
import { FREE_PROMO, FREE_PROMO_GROUPS, FREE_PROMO_SAJU_ACTION, freePromoItemHref, freePromoItemStaysFree } from './free-promo.mjs';

export const FREE_FEATURE_DETAIL_CTA_HREF = `/ggulggul/?action=${FREE_PROMO_SAJU_ACTION}`;

const IMAGE_SIZE = Object.freeze({ width: 1672, height: 941 });
function functionAsset(fileName, alt, size = IMAGE_SIZE) {
  return Object.freeze({ src: `/fuctionassets/${fileName}.webp`, alt, width: size.width, height: size.height });
}

const NATAL_COPY = Object.freeze({
  headline: '네 기둥 여덟 글자와 기둥마다 붙는 12신살을 한 화면에서 확인해 보세요.',
  subheadline: '시주·일주·월주·년주를 나란히 놓고, 글자마다 십성과 음양·오행을, 기둥마다 지장간·12운성·납음·12신살을 함께 보여 주는 명식표예요.',
  previewText: '명식표는 길흉을 판정하지 않아요. 어떤 글자가 어느 자리에 있는지, 그 자리에 어떤 신살 이름이 붙는지를 그대로 보여 줘요. 명식 아래에는 일주·십성·조후·억부 풀이가 이어져요.',
  feats: [
    '시주·일주·월주·년주 네 기둥의 천간과 지지를 한 표에 보여 줘요',
    '글자마다 십성 배지를 달고, 일간은 "일간"으로 따로 표시해요',
    '글자마다 음양과 오행을 함께 적어요',
    '기둥마다 지장간·12운성·납음 줄을 붙이고, 12운성은 봉법과 거법 가운데 골라 볼 수 있어요',
    '기둥마다 12신살(겁살·재살·천살·지살·년살(도화)·월살·망신살·장성살·반안살·역마살·육해살·화개살) 줄을 붙여요. 기본은 년지와 일지 기준을 함께 보고, 설정에서 한쪽만 고를 수 있어요',
    '귀인(천을귀인·문창귀인 등)·길신(건록·금여 등)·주의(양인살·백호살·원진살·공망 등) 신살 25가지는 원국에 있을 때만 기둥마다 배지로 보여 줘요',
    '배지를 누르면 쉽게 풀어 쓴 뜻, 좋게 쓰는 법, 주의할 점과 어느 글자를 기준으로 잡혔는지가 열려요',
    '천간합·천간충·육합·삼합·방합·반합·충·형·파·해처럼 글자 사이의 관계를 선으로 이어 보여 줘요',
    '대운·세운·월운 흐름에서 칸을 누르면 그 시기에 들어오는 신살을 볼 수 있어요. 대운은 대운 풀이와 함께 열리고, 출생시간을 모르면 대운 시작 나이를 정하지 않아요',
    '설정에서 보여 줄 신살 묶음과 한자 표시를 고르고, 학파마다 갈리는 규칙 일곱 가지를 직접 정할 수 있어요. 표는 이미지로 저장할 수 있어요',
    '글자를 누르면 그 글자의 설명이 열려요',
    '명식 아래에서 일주·십성·조후(한난조습)·억부 풀이를 이어서 읽을 수 있어요',
  ],
  analysisSteps: [
    { label: '명식 세우기', detail: '생년월일시로 시주·일주·월주·년주 네 기둥을 세워요.' },
    { label: '십성과 오행 표시', detail: '일간을 기준으로 나머지 글자의 십성을 정하고 음양·오행을 붙여요.' },
    { label: '신살 자리 찾기', detail: '12신살은 년지와 일지를 기준으로 기둥마다 붙이고, 귀인·길신·주의 신살은 저마다 정해진 기준(일간·월지·일주 등)으로 원국에서 이름과 자리를 찾아요.' },
    { label: '원국 풀이', detail: '일주·십성·조후·억부 풀이로 명식이 성향과 생활에서 드러나는 결을 이어서 읽어요.' },
  ],
  answersQuestions: [
    '내 사주 여덟 글자는 무엇인가요?',
    '기둥마다 어떤 12신살이 붙어 있나요?',
    '내 원국에 있는 귀인·길신·주의 신살은 무엇이고 어느 자리에 있나요?',
  ],
  recommendedFor: [
    '내 명식을 한 화면에서 정리해 보고 싶은 분',
    '12신살과 별신살이 어느 기둥에 붙는지 궁금한 분',
    '사주 공부를 시작하며 글자마다 십성·오행을 확인하고 싶은 분',
  ],
  faq: [
    { q: '신살이 많으면 안 좋은 건가요?', a: '명식표는 신살의 이름과 자리만 보여 주고 길흉을 판정하지 않아요. 같은 신살도 원국 전체의 균형과 함께 읽어야 해요.' },
    { q: '신살 배지가 하나도 나오지 않았어요.', a: '원국에서 직접 확인되는 귀인·길신·주의 신살이 없다는 뜻이에요. 설정에서 그 묶음을 꺼 두지 않았는지도 확인해 보세요. 없는 것 또한 부족함이나 불운을 뜻하지 않아요.' },
    { q: '12신살은 무엇을 기준으로 붙이나요?', a: '기본은 태어난 해의 지지(년지)와 태어난 날의 지지(일지)를 함께 기준으로 삼아 네 기둥의 지지에 붙여요. 설정에서 년지 기준이나 일지 기준 한쪽만 고를 수도 있어요.' },
  ],
  trustNotes: ['신살은 이름과 자리만 보여 주고 길흉을 판정하지 않아요.'],
});

const SEASON_RHYTHM_COPY = Object.freeze({
  headline: '태어난 달의 절기가 만든 계절 리듬과 마음을 여는 속도를 확인해 보세요.',
  subheadline: '24절기는 사주의 월주를 여는 기준이에요. 어느 계절 기운 속에 태어났는지, 그 절기 구간의 어디쯤에서 태어났는지 보여 줘요.',
  previewText: '절기 리듬은 달력 지식이 아니라 사주의 월주와 계절 기운을 읽는 풀이예요. 태어난 달의 지지로 계절을 정하고, 그 계절이 성향과 생활 리듬에 드러나는 결을 정리해요.',
  feats: [
    '태어난 달의 지지로 계절을 정해요. 인·묘월은 봄 목왕절, 사·오월은 여름 화왕절, 신·유월은 가을 금왕절, 해·자월은 겨울 수왕절, 진·미·술·축월은 계절이 바뀌는 토왕 환절기예요',
    '계절로 마음을 여는 속도를 읽어요. 봄·여름은 빠른 편, 가을·겨울은 느린 편, 환절기는 속도를 조율하는 편으로 봐요',
    '출생 시각을 알면 절입 구간 안에서 초입·중반·마무리 가운데 어디쯤 태어났는지 진행 막대로 보여 줘요',
    '타고난 성향·사람을 받아들이는 방식·연애할 때·일과 돈·컨디션 다섯 영역 카드로 정리해요',
    '월주·월령·절입·조후·보완 기운·주의 리듬 근거 칩으로 풀이가 어디서 나왔는지 보여 줘요',
    '24절기표에서 내가 태어난 달의 절입을 강조해 보여 줘요',
  ],
  analysisSteps: [
    { label: '월주 찾기', detail: '생년월일시로 명식을 세우고 태어난 달의 월주를 찾아요.' },
    { label: '계절과 월령', detail: '월지로 계절과 그때 왕성한 오행(월령)을 정해요.' },
    { label: '절입 안 위치', detail: '출생 시각이 있으면 절입 구간 안에서 초입·중반·마무리 가운데 어디인지 표시해요.' },
    { label: '영역 풀이', detail: '다섯 영역 카드와 근거 칩, 24절기표로 정리해요.' },
  ],
  answersQuestions: [
    '나는 어느 계절 기운 속에 태어났나요?',
    '사람에게 마음을 여는 속도는 빠른 편인가요, 느린 편인가요?',
    '내가 태어난 절기 구간의 어디쯤에서 태어났나요?',
  ],
  recommendedFor: [
    '생일이 절기 경계 근처라 월주가 헷갈렸던 분',
    '내 생활 리듬과 컨디션의 결을 계절로 이해하고 싶은 분',
    '사주의 월령이 무엇인지 처음 알아보는 분',
  ],
  faq: [
    { q: '사주의 달은 언제 바뀌나요?', a: '달력의 1일이 아니라 절기가 들어오는 절입 시각에 바뀌어요. 그래서 같은 달에 태어나도 절입 전후로 월주가 달라질 수 있어요.' },
    { q: '절기 경계 근처에 태어났어요.', a: '절입 시각과 하루 안쪽으로 가깝게 태어났다면 결과에 주의 문구를 함께 보여 줘요. 출생 시각을 정확히 넣을수록 분명해져요.' },
    { q: '출생 시각을 모르면요?', a: '진행 막대와 절입 구간 안 위치 없이, 월령·계절 풀이와 24절기표를 보여 줘요.' },
  ],
  trustNotes: ['계절 리듬은 성향을 이해하기 위한 참고 풀이예요.'],
});

/**
 * 순서는 무료 홍보 배너(FREE_PROMO_GROUPS)의 칩 순서와 같다. id 는 그 칩 id 다.
 * path 는 끝 슬래시 없이 적는다(buildSeoMetadata·canonical 이 붙인다). href 는 링크용이다.
 */
export const FREE_FEATURE_DETAILS = Object.freeze([
  {
    id: 'fourCut', slug: 'four-cut', name: '사주 네컷', cardName: '사주네컷 : 운명 필터', copyKey: 'rpt_sajuFourCutCard',
    h1: '사주 네컷 — 오늘의 일주로 만드는 인생네컷',
    title: '사주 네컷 — 오늘의 일주로 만드는 인생네컷 | 꿀꿀 운세',
    description: '오늘의 일주 기운을 네 컷 문장으로 만들어요. 네 가지 버전을 골라 스티커로 꾸미고 이미지로 저장하거나 공유할 수 있어요.',
    keywords: ['사주 네컷', '인생네컷 사주', '사주 공유 카드', '오늘의 일주'],
    image: functionAsset('사주 네컷', "초승달 토끼 캐릭터와 네 컷 운세 카드, 오행 막대그래프가 담긴 '사주네컷 운명 필터' 소개 그림"),
  },
  {
    id: 'dopamine', slug: 'dopamine', name: '도파민·집중력', cardName: '나는 도파민 중독일까?', copyKey: 'rpt_dopamineCard',
    h1: '사주 도파민 리포트 — 내가 반응하는 자극과 몰입',
    title: '사주 도파민 리포트 — 자극 성향과 몰입 분야 | 꿀꿀 운세',
    description: '사주 흐름으로 자극 추구 성향을 점수와 등급으로 보고, 8축 자극 레이더와 몰입 분야, 집중이 잘 되는 환경을 정리해요.',
    keywords: ['사주 도파민', '도파민 테스트 사주', '자극 추구 성향', '몰입 분야'],
    image: functionAsset('도파민 중독', "수정구를 든 인물과 오행 도형, 자극 분야 아이콘 목록이 그려진 '사주로 보는 나는 도파민 중독일까?' 소개 그림", { width: 1659, height: 948 }),
  },
  {
    id: 'hormone', slug: 'teto-egen', name: '테토·에겐 바이브', cardName: '테토 vs 에겐', copyKey: 'rpt_hormone-vibe-section',
    h1: '사주 테토·에겐 테스트 — 십성으로 보는 매력 결',
    title: '사주 테토·에겐 테스트 — 십성으로 보는 매력 유형 | 꿀꿀 운세',
    description: '일간을 뺀 일곱 자리의 십성을 다섯 그룹으로 묶어 테토 점수와 에겐 점수를 내고, 그렇게 판정한 이유를 함께 보여 줘요.',
    keywords: ['테토 에겐 사주', '테토 에겐 테스트', '사주 매력 유형', '십성 분포'],
    image: functionAsset('테토VS에겐', "두 인물 사이에 테토·에겐 비율 원그래프와 막대가 놓인 '사주로 보는 테토 vs 에겐 테스트' 소개 그림"),
  },
  {
    id: 'tTest', slug: 't-test', name: '극T 테스트', cardName: '극T 테스트', copyKey: 'rpt_tTestCard',
    // 원천 문구의 '별도 잠금 해제'·'라이트 사주 풀이' 문장은 무료 홍보 기간 안내와 어긋나 이 화면에서만 뺀다.
    excludePhrases: ['잠금 해제', '라이트 사주 풀이'],
    h1: '사주 극T 테스트 — 내 논리 온도 재기',
    title: '사주 극T 테스트 — 사주로 재는 논리 온도 | 꿀꿀 운세',
    description: '사주 원국의 금 오행·관성·식상·조후를 재서 T 점수 0~100과 티어, 타입명을 내고 장점과 오류 패턴을 나눠 보여 줘요.',
    keywords: ['극T 테스트', '사주 T 테스트', '논리 온도', 'T 점수'],
    image: functionAsset('극T테스트', "안경 쓴 청년과 돋보기를 든 도사, T 점수 계기판이 그려진 '사주로 보는 극T 테스트' 소개 그림"),
  },
  {
    id: 'lotto', slug: 'lotto-ritual', name: '사주 로또 리추얼', cardName: '퀀텀 로또 리포트', copyKey: 'rpt_lottoCard',
    h1: '사주 로또 리추얼 — 오늘의 상징 번호',
    title: '사주 로또 리추얼 — 일진으로 뽑는 상징 번호 | 꿀꿀 운세',
    description: '사주 팔자와 오늘의 일진·대운을 시드로 다섯 게임의 상징 번호를 뽑아요. 당첨을 예측하지 않는 재미용 의식이에요.',
    keywords: ['사주 로또', '사주 행운 번호', '오늘의 행운 번호', '오행 숫자'],
    image: functionAsset('사주 로또', "보랏빛 추첨기와 번호 공, 마법사 소녀 캐릭터가 그려진 '행운 번호 뽑기' 소개 그림"),
  },
  {
    id: 'aiPrompt', slug: 'ai-prompt-card', name: 'AI 프롬프트 카드', cardName: '사주 AI 프롬프트', copyKey: 'rpt_aiPromptCard',
    h1: '사주 AI 프롬프트 카드 — 내 사주를 이미지 문구로',
    title: '사주 AI 프롬프트 카드 — 이미지 생성 문구 13가지 | 꿀꿀 운세',
    description: '내 사주의 오행과 십성 결로 물상·동물 아바타·이상형 얼굴 같은 이미지 생성 문구 13가지를 만들고 버튼 한 번으로 복사해요.',
    keywords: ['사주 AI 프롬프트', '사주 이미지 프롬프트', '사주 아바타', 'AI 이미지 문구'],
    image: functionAsset('사주 프롬프트', "휴대폰 화면 속 사주 원국표와 AI로 그린 인물 그림 카드들이 놓인 'AI 사주 프롬프트' 소개 그림"),
  },
  {
    id: 'skillTree', slug: 'skill-tree', name: '인생 스킬 트리', cardName: '인생 스킬 트리', copyKey: 'rpt_skillTreeCard',
    // 원천 FAQ 는 "수치가 노력으로 바뀌나요?"에 "원국에서 나오는 고정값"이라 답하고, 원천 trustNotes 는
    // "능력치는 개인의 노력으로 변할 수 있습니다"라 해 한 화면에서 서로 어긋난다. 계산 사실인 FAQ 를 두고 그 문장만 뺀다.
    excludePhrases: ['노력으로 변할'],
    h1: '인생 스킬 트리 — 사주로 보는 RPG 능력치',
    title: '인생 스킬 트리 — 사주 RPG 능력치와 성장 경로 | 꿀꿀 운세',
    description: '오행을 창의력·카리스마·안정성·결단력·직관력 다섯 스탯으로 바꿔 캐릭터 클래스와 주력·보유·잠긴 스킬을 보여 줘요.',
    keywords: ['인생 스킬 트리', '사주 RPG', '사주 능력치', '오행 스탯'],
    image: functionAsset('RPG 인생 스킬트리', "오행 스킬 트리와 능력치 막대, 마법사 소녀 캐릭터가 그려진 '사주 RPG 인생 스킬 트리' 소개 그림"),
  },
  {
    id: 'natal', slug: 'natal-chart', name: '명식·12신살', cardName: '사주 명식', copy: NATAL_COPY,
    h1: '사주 명식과 12신살 — 네 기둥 여덟 글자 읽기',
    title: '사주 명식과 12신살 — 네 기둥과 신살 자리 | 꿀꿀 운세',
    description: '네 기둥 여덟 글자에 십성·음양·오행을 달고, 기둥마다 12신살과 원국에 있는 별신살의 이름과 자리를 보여 줘요.',
    keywords: ['사주 명식', '12신살', '별신살', '사주 신살 보기'],
    // 2026-11-13(11a) codex-image 생성. 원본 D:/CodeDestiny-Build/free-feature-art-20261113/final/natal-chart.png
    image: functionAsset('saju-natal-chart', '꽃돼지 연이가 지휘봉으로 네 기둥 여덟 칸에 오행 그림이 놓인 명식판을 가리키고, 기둥마다 별 장식이 달려 있으며 뒤로 열두 띠 동물 고리가 둘러진 그림'),
  },
  {
    id: 'seasonRhythm', slug: 'season-rhythm', name: '절기 리듬', cardName: '내 절기 리듬', copy: SEASON_RHYTHM_COPY,
    h1: '내 절기 리듬 — 태어난 절기로 읽는 월령',
    title: '내 절기 리듬 — 태어난 절기로 읽는 월령과 계절 | 꿀꿀 운세',
    description: '태어난 달의 지지로 계절과 월령을 정하고, 절입 구간 안 위치와 마음을 여는 속도, 다섯 영역의 생활 리듬을 정리해요.',
    keywords: ['사주 절기', '절기 리듬', '월령', '24절기 사주'],
    // 2026-11-13(11a) codex-image 생성. 원본 D:/CodeDestiny-Build/free-feature-art-20261113/final/season-rhythm.png
    image: functionAsset('saju-season-rhythm', '봄·여름·가을·겨울 네 구역으로 나뉜 스물네 칸 절기 바퀴에서 한 칸이 빛나고, 꽃돼지 연이가 등불을 들고 그 칸을 올려다보는 그림'),
  },
].map((detail) => {
  const item = FREE_PROMO_GROUPS.flatMap(group => group.items).find(row => row.id === detail.id);
  if (!item) throw new Error('Missing feature entry: ' + detail.id);
  return Object.freeze({
    entryHref: freePromoItemHref(item),
    staysFree: freePromoItemStaysFree(item),
    indexable: true, // 기본 색인. 항목에 indexable: false 를 적으면 그 페이지만 noindex 가 된다.
    ...detail,
    path: `/saju/${detail.slug}`,
    href: `/saju/${detail.slug}/`,
    ogImage: `/images/free-feature-og/${detail.slug}.jpg`,
  });
}));

export function getFreeFeatureDetail(slug) {
  const detail = FREE_FEATURE_DETAILS.find((item) => item.slug === slug);
  if (!detail) throw new Error(`free-feature-details: 알 수 없는 상세 페이지입니다 (${slug})`);
  return detail;
}

/** 히어로 배지 문구. FREE_PROMO.endsAt 의 날짜 부분(KST 표기 그대로)만 읽는다. */
export function freeFeatureFreeUntilLabel(endsAt = FREE_PROMO.endsAt) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(endsAt || ''));
  if (!match) throw new Error(`free-feature-details: FREE_PROMO.endsAt 형식이 다릅니다 (${endsAt})`);
  return `${match[1]}년 ${Number(match[2])}월 ${Number(match[3])}일까지 무료`;
}

const asList = (value) => (Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item.trim()) : []);

/**
 * 화면에 쓸 문구를 모은다. 원천이 없으면 빌드에서 바로 실패한다(fail-closed).
 * FAQ 는 { question, answer } 로 바꿔 화면과 FAQPage JSON-LD 가 같은 배열을 쓰게 한다.
 */
export function resolveFreeFeatureCopy(detail) {
  const source = detail.copyKey ? featureMarketingCopy.items?.[detail.copyKey]?.copy : detail.copy;
  if (!source || typeof source.headline !== 'string') {
    throw new Error(`free-feature-details: ${detail.slug} 문구 원천을 찾지 못했습니다 (${detail.copyKey || 'copy'})`);
  }
  const drop = Array.isArray(detail.excludePhrases) ? detail.excludePhrases : [];
  const keep = (text) => !drop.some((phrase) => String(text).includes(phrase));
  const steps = (Array.isArray(source.analysisSteps) ? source.analysisSteps : [])
    .filter((step) => step && step.label && step.detail && keep(step.label) && keep(step.detail));
  const faq = (Array.isArray(source.faq) ? source.faq : [])
    .filter((item) => item && item.q && item.a && keep(item.q) && keep(item.a))
    .map((item) => ({ question: item.q, answer: item.a }));
  faq.push({
    question: '어디에서 열 수 있나요?',
    answer: `꿀꿀 운세에서 생년월일시를 넣어 사주 결과를 연 뒤, 결과 화면의 '${detail.cardName}' 카드에서 열 수 있어요.`,
  });
  const trustNotes = [...new Set([...asList(source.trustNotes), ...asList(featureMarketingCopy.trustNotes?.free)])].filter(keep);
  return {
    headline: source.headline,
    subheadline: typeof source.subheadline === 'string' && keep(source.subheadline) ? source.subheadline : '',
    previewText: typeof source.previewText === 'string' && keep(source.previewText) ? source.previewText : '',
    feats: asList(source.feats).filter(keep),
    analysisSteps: steps.map((step) => ({ label: step.label, detail: step.detail })),
    answersQuestions: asList(source.answersQuestions).filter(keep),
    recommendedFor: asList(source.recommendedFor).filter(keep),
    painPoints: asList(source.painPoints).filter(keep),
    faq,
    trustNotes,
  };
}
