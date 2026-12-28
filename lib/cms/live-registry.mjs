// The editor and the publishing endpoint share this allowlist. Never infer permission
// from a DOM attribute. In particular, these rows do not describe prices or products.
import { fortuneLandings } from "../fortune-landings.mjs";
import { HOME_DRAW_COPY } from "../marketing/home-draw-copy.mjs";
import { livePages } from "./live-pages.mjs";
import { liveCatalog } from "./live-catalog.mjs";

const fields = Object.create(null);
function add(key, type, page, label, base, options = {}) {
  if (fields[key] || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(key) || !base)
    throw new Error(`화면 편집 키 또는 기본 문구 확인 필요 · ${key}`);
  fields[key] = Object.freeze({ type, page, label, base, ...options });
}
for (const [page, groups] of Object.entries(livePages)) {
  for (const [type, rows] of Object.entries(groups)) {
    for (const [key, base, label, limit, serviceId] of rows) {
      const options = type === "card" ? { group: limit } : type === "text" ? { max: limit } : {};
      if (serviceId) options.serviceId = serviceId;
      if (key.startsWith("episode.") && key.endsWith(".summary") && page.startsWith("/consultations/")) {
        options.pages = [page, "/consultations/"];
      }
      if (key.startsWith("episode.") && !key.endsWith(".invitation")) {
        options.pages = [...(options.pages || [page]), "/entry-webtoon/"];
      }
      add(key, type, page, label, base, options);
    }
  }
}

for (const [key, label, max] of [
  ["home.explore.askTitle", "영냥이 상담 배너", 28],
  ["home.explore.recommended", "추천 상담 제목", 28], ["home.explore.reports", "마스터 상담 제목", 28],
  ["home.explore.more", "캐릭터 소개 열기", 32],
  ["home.hero.title", "대표 제목", 55], ["home.hero.body", "소개", 180], ["home.hero.cta", "첫 화면 버튼", 28],
  ["home.draw.browse", "상담 둘러보기 버튼", 28],
  ["home.draw.random", "카드 섞기 버튼", 28], ["home.draw.backToCards", "다시 고르기 버튼", 28]
]) add(key, "text", "/", "메인 화면 / " + label, HOME_DRAW_COPY[key], { max });

add("home.explore.image", "image", "/", "홈 / 영냥이 상담 삽화", "/images/home/illustrated/moon-book.webp");
for (const [key, label] of Object.entries({
  "tarot-three": "운명의 찻집", "saju-reading": "영냥이 사주 풀이",
  "year-caution": "흑월의 경고", "six-arts-fusion": "초융합", "new-year-2027": "신년운세", "love-now": "연애 비책"
})) {
  add("home.explore.pick." + key, "card", "/", "추천 순서 / " + label, key, { group: "home.explore.pick", serviceId:key });
}
for (const [serviceId, label, image, portrait] of [
  ["ggulggul", "연이", "root-card-yeoni-360.webp?v=20261017", "yeoni-book-240.webp"],
  ["yeongnyangi", "영냥이", "root-card-yn-joy-360.webp", "yn-wave-240.webp"]
]) {
  const key = "home.draw." + serviceId;
  add(key, "card", "/", "메인 카드 / " + label, serviceId, { group: "home.draw", serviceId });
  add(key + ".image", "image", "/", label + " / 카드 그림", "/images/home/illustrated/" + image, { serviceId });
  add(`home.compare.${serviceId === "ggulggul" ? "yeoni" : "yn"}.image`, "image", "/", label + " / 비교 그림", "/images/home/illustrated/" + portrait);
  for (const [name, title, max] of [
    ["label", "제목", 22], ["tagline", "한 줄 소개", 40], ["action", "버튼", 28],
    ["description", "상세 설명", 180], ["line", "말풍선", 55]
  ]) {
    const id = key + "." + name;
    add(id, "text", "/", label + " / " + title, HOME_DRAW_COPY[id], { max, serviceId });
  }
}
for (const [id, name, role] of [
  ["neo", "네오", "사주 · 재물 · 일"], ["yeoni", "연이", "타로 · 연애"],
  ["hanbi", "서한비", "숙요 · 결혼 · 인간관계"], ["yun", "윤달", "베다 · 점성술 · 시기 · 생활 리듬"],
  ["musung", "무성", "자미두수 · 타고난 성향"]
]) {
  add(`home.master.${id}.image`, "image", "/", name + " / 초상", id === "neo" ? "/images/home/illustrated/neo-human-240.webp" : `/images/master-profiles/avatars/${id}.webp`);
  add(`home.master.${id}.role`, "text", "/", name + " / 담당 분야", role, { max: 36 });
}

const yn = "/yeongnyangi/";
const room = yn + "room/";
add("yn.hero.image", "image", yn, "영냥이 / 상담방 배경", "/assets/yeongnyangi/night/consultation-room.webp");
for (const [key, label, base] of [
  ["welcome.portrait", "첫 방문 안내 그림", "/assets/novel/atelier/neo_cat.webp"],
  ["home.bridgeImage", "꽃정원 연결 그림", "/images/home/yeoni-pass-mascot-480.webp"],
  ["special.spiritImage", "영냥 신점 그림", "/assets/yeongnyangi/spirit/eastern-oracle-128.webp"]
]) add("yn." + key, "image", yn, "영냥이 / " + label, base);
add("yn.nav.mascot", "image", yn, "영냥이 하단 메뉴 / 상담하기 그림", "/assets/yeongnyangi/original/avatar.webp", { pages: [yn, room] });
for (const [key, base] of [
  ["how", "이용 방법"], ["next", "다음 이야기"], ["restart", "처음부터 살펴보기"],
  ["profileReady", "좋아, 프로필이 준비됐어. 어떤 고민이 있어?"], ["profileQuestion", "먼저, 누구의 이야기를 살펴볼까?"],
  ["chooseConcern", "고민 고르기"], ["dailyLink", "출석 운세 이용 방법 보기"],
  ["dismiss", "안내 그만 보기"], ["start", "상담 준비하기"], ["later", "나중에 할게요"]
]) add("yn.welcome." + key, "text", yn, "영냥이 이용 안내 / " + base, base, { max: key.startsWith("profile") ? 80 : 32 });
add("yn.home.garden", "text", yn, "영냥이 / 꽃정원 이동", "연이의 꽃정원 둘러보기", { max: 36 });
add("yn.special.title", "text", yn, "영냥이 / 특별 상담 소개", "다른 방식으로 더 깊게 보기", { max: 50 });
for (const [key, label, base] of [
  ["hero.prefix", "수식어", "운세보는 고양이"], ["hero.name", "제목", "영냥이"], ["hero.start", "시작 버튼", "고민 고르러 가기"],
  ["greeting.welcome", "첫인사", "무슨 고민이야? 편하게 앉아."], ["greeting.pat", "쓰다듬을 때", "쓰다듬는 건… 딱 한 번만이야."],
  ["greeting.read", "대답", "네 속도에 맞춰, 함께 읽어보자."]
]) add("yn." + key, "text", yn, "영냥이 / " + label, base, { max: key.startsWith("hero.") ? 24 : 65 });
for (const [id, label] of Object.entries({ home: "홈", room: "영냥이의 방", questions: "상담하기", library: "내 상담" })) {
  add("yn.nav." + id, "text", yn, "영냥이 하단 메뉴 / " + label, label, { max: 12, pages: [yn, room] });
}
for (const [id, label, detail] of [
  ["daily", "오늘의 무료 운세", "출석과 16종 운세"], ["daily-tarot", "오늘·내일 타로", "세 장의 카드 리딩"],
  ["room-chat", "잡담", "영냥이와 말하기"], ["sorting-hat", "모자 이야기", "내 기숙사 찾기"]
]) {
  const k = "yn.room." + id;
  add(k, "card", room, "영냥이의 방 / " + label, id, { group: "yn.room", serviceId: id });
  if (id === "daily") continue; // Retain the access terms and the quantity on this tile.
  add(k + ".label", "text", room, label + " / 제목", label, { max: 24 });
  add(k + ".detail", "text", room, label + " / 설명", detail, { max: 40 });
}

// These are app-specific captions. Their source text and illustrations differ from the catalog.
for (const [serviceId, title, description, image] of [
  ["fortune-tea-house", "운명의 찻집", "따뜻한 타로와 사주 상담이 차분히 열립니다.", "yeoni"],
  ["neo-operation-room", "네오의 팩폭 운명 전략실", "질문을 날카롭게 정리하고 다음 선택을 비춥니다.", "neo"]
]) {
  const key = "app.spotlight." + serviceId;
  add(key + ".title", "text", "/app/", title + " / 앱 소개 제목", title, { max: 50, serviceId });
  add(key + ".description", "text", "/app/", title + " / 앱 한 줄 소개", description, { max: 100, serviceId });
  add(key + ".image", "image", "/app/", title + " / 앱 소개 그림", "/images/consultation-editorial/" + image + "-768.webp", { serviceId });
}

const list = "/features/";
for (const [serviceId, title, summary, thumbnail, headline, description, image, cta] of liveCatalog) {
  const page = list + serviceId + "/";
  const key = "service." + serviceId;
  const card = "catalog." + serviceId;
  add(card, "card", list, "서비스 목록 / " + title, serviceId, { serviceId, group: "catalog" });
  add(card + ".image", "image", list, title + " / 썸네일", thumbnail, { serviceId });
  add(card + ".description", "text", list, title + " / 한 줄 소개", summary, { serviceId, max: 180 });
  add(card + ".start", "text", list, title + " / 시작 버튼", "시작하기", { serviceId, max: 24 });
  const pages = [page, "/ggulggul/"];
  // AppHomeClient opens the same Korean detail renderer for paid marketing links.
  if (serviceId === "neo-operation-room") pages.push("/app/");
  add(key + ".title", "text", page, title + " / 서비스명", title, { serviceId, max: 65, pages: [...pages, list] });
  add(key + ".headline", "text", page, title + " / 상세 제목", headline, { serviceId, max: 140, pages });
  add(key + ".description", "text", page, title + " / 상세 설명", description, { serviceId, max: Math.max(400, description.length * 2), pages });
  add(key + ".image", "image", page, title + " / 대표 그림", image, { serviceId, pages });
  if (!/무료|이용권|결제|월정석|[0-9]원/.test(cta)) add(key + ".cta", "text", page, title + " / 상담 버튼", cta, { serviceId, max: 50, pages: [page, "/ggulggul/"] });
}

for (const [page, key, label, value] of [
  ["/yeongnyangi/library/","yn.saved.review","보관함 / 후기 남기기","후기 남기기"],
  ["/yeongnyangi/result/","yn.wait.start","상담 준비 / 지금 1장 읽기","지금 1장 읽기"],
  ["/yeongnyangi/result/","yn.reading.open","상담 결과 / 첫 장 읽기","첫 장 읽기"],
  ["/yeongnyangi/result/","yn.reading.loading","상담 결과 / 상담 풀이를 준비하고 있어요.","상담 풀이를 준비하고 있어요."],
  ["/yeongnyangi/room/","yn.story.library","영냥이의 방 / 내 상담 이어보기","내 상담 이어보기"],
  ["/yeongnyangi/room/","yn.story.ask","영냥이의 방 / 내 고민 건네기","내 고민 건네기"],
  ["/yeongnyangi/room/","yn.story.ending","영냥이의 방 / 이번엔 네 이야기야.","이번엔 네 이야기야."],
  ["/yeongnyangi/room/","yn.story.name","영냥이의 방 / 네오라고 불러준다","네오라고 불러준다"],
  ["/yeongnyangi/room/","yn.story.stay","영냥이의 방 / 말없이 곁에 앉는다","말없이 곁에 앉는다"],
  ["/yeongnyangi/room/","yn.story.mirror","영냥이의 방 / 거울 앞의 네오에게","거울 앞의 네오에게"],
  ["/yeongnyangi/room/","yn.story.prologue","영냥이의 방 / 영냥이의 프롤로그","영냥이의 프롤로그"],
  ["/yeongnyangi/room/","yn.story.sound","영냥이의 방 / 음향","음향"],
  ["/yeongnyangi/room/","yn.story.skip","영냥이의 방 / 건너뛰기","건너뛰기"],
  ["/yeongnyangi/room/","yn.story.archive","영냥이의 방 / 보관함","보관함"],
  ["/yeongnyangi/room/","yn.story.close","영냥이의 방 / 닫기","닫기"],
  ["/yeongnyangi/room/","yn.story.talk","영냥이의 방 / 네오와 연이의 대화는 공개 분","네오와 연이의 대화는 공개 분석을 바탕으로 재구성했습니다."],
  ["/yeongnyangi/","yn.special.book","특별 상담 / 여섯 체계를 한 권으로 읽어요","여섯 체계를 한 권으로 읽어요."],
  ["/yeongnyangi/","yn.special.pair","특별 상담 / 두 체계를 골라 비교해요.","두 체계를 골라 비교해요."],
  ["/yeongnyangi/","yn.special.time","특별 상담 / 질문한 순간을 기준으로 살펴봐","질문한 순간을 기준으로 살펴봐요."],
  ["/yeongnyangi/","yn.special.spirit","특별 상담 / 영냥 신점","영냥 신점"],
  ["/yeongnyangi/","yn.special.intro","특별 상담 / 별도 상담 화면에서 준비해요.","별도 상담 화면에서 준비해요. 새 탭에서 열어 지금 적은 고민은 이 화면에 남겨요."],
  ["/yeongnyangi/1000-won-fortune/","yn.cheap.compare","상담 예시 / 다른 운세와 필요한 정보 보기","다른 운세와 필요한 정보 보기"],
  ["/yeongnyangi/1000-won-fortune/","yn.cheap.method","상담 예시 / 계산과 해석 기준","계산과 해석 기준"],
  ["/yeongnyangi/1000-won-fortune/","yn.cheap.action","상담 예시 / 오늘 해볼 행동","오늘 해볼 행동"],
  ["/yeongnyangi/1000-won-fortune/","yn.cheap.basis","상담 예시 / 계산 근거와 해석의 한계","계산 근거와 해석의 한계"],
  ["/yeongnyangi/1000-won-fortune/","yn.cheap.answer","상담 예시 / 답변 예시","답변 예시"],
  ["/yeongnyangi/1000-won-fortune/","yn.cheap.ask","상담 예시 / 질문 예시","질문 예시"],
  ["/yeongnyangi/1000-won-fortune/","yn.cheap.question","상담 예시 / 내 질문에는 어떤 답이 올까요","내 질문에는 어떤 답이 올까요?"],
  ["/yeongnyangi/1000-won-fortune/","yn.cheap.example","상담 예시 / 영냥이 상담 예시 보기","영냥이 상담 예시 보기"],
  ["/heukwol/","guide.heukwol.waiting","흑월의 경고 / 상담 정보를 확인하고 있어요.","상담 정보를 확인하고 있어요."],
  ["/heukwol/","guide.heukwol.explanation","흑월의 경고 / 사주는 절기가 바뀌는 때를, ","사주는 절기가 바뀌는 때를, 자미두수는 음력의 달을 기준으로 살펴요. 주의 지표는 실제 사고나 손실의 발생 확률이 아니에요."],
  ["/heukwol/","guide.heukwol.question","흑월의 경고 / 누구의 한 해를 볼까요?","누구의 한 해를 볼까요?"],
  ["/heukwol/","guide.heukwol.title","흑월의 경고 / 흑월의 경고","흑월의 경고"],
  ["/heukwol/","guide.heukwol.archive","흑월의 경고 / 내 보관함","내 보관함"],
  ["/heukwol/","guide.heukwol.home","흑월의 경고 / 꿀꿀 운세 홈","꿀꿀 운세 홈"],
  ["/neo-education/","guide.neo-education.parent","진로 / 부모의 교육 가이드","부모의 교육 가이드"],
  ["/neo-education/","guide.neo-education.stages","진로 / 시기별 성장 로드맵 · 대운과","시기별 성장 로드맵 · 대운과 대한"],
  ["/neo-education/","guide.neo-education.career","진로 / 전공과 진로 탐색","전공과 진로 탐색"],
  ["/neo-education/","guide.neo-education.environment","진로 / 잘 맞는 환경과 덜 맞는 환경","잘 맞는 환경과 덜 맞는 환경"],
  ["/neo-education/","guide.neo-education.skill","진로 / 자미두수 진로 적성","자미두수 진로 적성"],
  ["/neo-education/","guide.neo-education.education","진로 / 학업운과 학습 성향","학업운과 학습 성향"],
  ["/neo-education/","guide.neo-education.preview","진로 / 성장 가이드북 미리보기","성장 가이드북 미리보기"],
  ["/neo-education/","guide.neo-education.records","진로 / 내 성장 기록","내 성장 기록"],
  ["/neo-education/","guide.neo-education.title","진로 / 별빛의 도서관","별빛의 도서관"],
  ["/recipes/","guide.recipes.how","요리법 / 레시피를 읽는 순서","레시피를 읽는 순서"],
  ["/recipes/","guide.recipes.elements","요리법 / 오행별로 어울리는 음식","오행별로 어울리는 음식"],
  ["/recipes/","guide.recipes.skin","요리법 / 연이의 화장대에서 천연 화장품","연이의 화장대에서 천연 화장품 만들기와 오행에서 고른 색을 살펴봐요."],
  ["/recipes/","guide.recipes.pick","요리법 / 레시피 고르기","레시피 고르기"],
  ["/recipes/","guide.recipes.intro","요리법 / 오늘 먹고 싶은 맛부터 골라요","오늘 먹고 싶은 맛부터 골라요"],
  ["/diary/","guide.diary.intro","다이어리 / 작은 실천과 나를 위한 시간","작은 실천과 나를 위한 시간"],
  ["/free/","guide.free.home","운세 목록 / 꿀꿀 운세 메인으로","꿀꿀 운세 메인으로"],
  ["/free/","guide.free.today","운세 목록 / 오늘의 운세 보기","오늘의 운세 보기"],
  ["/about/","guide.about.reading","서비스 소개 / 사주 성지를 찾고 있다면, 무","사주 성지를 찾고 있다면, 무엇을 확인하면 좋을까요?"],
  ["/guides/","guide.guides.reading","인사이트 / 하나의 체계만 오래 보는 것보","하나의 체계만 오래 보는 것보다 두세 개를 나란히 놓고 겹치는 지점과 엇갈리는 지점을 갈라 보는 편이 도움이 됩니다. 서로 다른 전통이 같은 말을 할 때는 그만큼 뚜렷한 흐름이고, 엇갈릴 때는 그 차이가 곧 질문을 다시 정리해야 한다는 신호이기 때문입니다."],
  ["/guides/","guide.guides.sections","인사이트 / 글은 여섯 갈래로 나뉩니다. ","글은 여섯 갈래로 나뉩니다. 사주 입문은 만세력을 직접 펼쳐 보는 법을, 타로 리딩은 카드 자리와 배열의 뜻을 다룹니다. 궁합과 관계는 사주 궁합과 숙요 궁합처럼 서로 다른 전통이 같은 질문을 어떻게 다르게 푸는지 비교하고, 점성술과 자미두수는 동서양 두 체계의 계산 기준이 어디서 갈리는지 봅니다. 오늘의 운세는 기간별 해석을 읽는 법을, 운세 콘텐츠 방법론은 AI가 낸 문장을 어디까지 믿을지 다룹니다."],
  ["/guides/","guide.guides.users","인사이트 / 운세를 처음 찾아보는 사람이 ","운세를 처음 찾아보는 사람이 가장 먼저 부딪히는 것은 해석이 아니라 용어입니다. 명식과 십성, 대운과 세운, 라시와 나크샤트라처럼 이름부터 낯선 개념이 설명 없이 결과 화면에 먼저 나오기 때문입니다. 이 가이드는 그 순서를 뒤집어, 결과를 읽기 전에 무엇을 보고 있는지부터 정리합니다."],
  ["/guides/","guide.guides.how","인사이트 / 이 가이드를 어떻게 쓰면 좋은","이 가이드를 어떻게 쓰면 좋은가"],
  ["/guides/","guide.guides.intro","인사이트 / 사주, 타로, 궁합, 점성술을","사주, 타로, 궁합, 점성술을 처음 접하는 분도 쉽게 이해할 수 있도록 핵심 개념과 해석 방법을 정리한 가이드입니다."],
  ["/guides/","guide.guides.title","인사이트 / 운세 인사이트 가이드","운세 인사이트 가이드"],
  ["/yeongnyangi/","yn.welcome.title","영냥이 이용 안내 / 영냥이가 알려줄게","영냥이가 알려줄게"],
  ["/yeongnyangi/","yn.welcome.intro","영냥이 이용 안내 / 어떤 이야기를 받을지, 가","어떤 이야기를 받을지, 가격은 얼마인지 먼저 보여줄게. 천천히 골라도 괜찮아."],
  ["/yeongnyangi/","yn.welcome.profileHelp","영냥이 이용 안내 / 저장된 프로필이 있으면 골","저장된 프로필이 있으면 골라줘. 없으면 하나 만들어보자. 출생 정보가 필요 없는 타로는 바로 질문을 골라도 괜찮아."],
  ["/yeongnyangi/","yn.welcome.profileTitle","영냥이 / 프로필 안내","먼저, 너를 알려줘."],
  ["/yeongnyangi/","yn.welcome.profileSpeech","영냥이 / 프로필 안내","사주를 보려면 태어난 때가 필요해. 프로필을 골라주면 네 이야기를 읽을 준비를 할게. 타로처럼 출생 정보를 쓰지 않는 상담은 질문부터 골라도 돼."],
  ["/yeongnyangi/","yn.welcome.concernTitle","영냥이 / 고민 안내","마음에 남은 고민을 들려줘."],
  ["/yeongnyangi/","yn.welcome.concernSpeech","영냥이 / 고민 안내","추천 질문에서 골라도 좋고, 네 말로 적어도 좋아. 지금 어떤 상황인지, 무엇이 가장 궁금한지 하나씩 알려줘. 내가 함께 정리해 줄게."],
  ["/yeongnyangi/","yn.welcome.choiceTitle","영냥이 / 상담 선택 안내","처음에는 가볍게, 한 가지 고민부터."],
  ["/yeongnyangi/","yn.welcome.choiceSpeech","영냥이 / 상담 선택 안내","처음이라면 현재 고민 하나를 살펴보는 고등어 상담부터 알아봐. 질문에 필요한 내용과 가격을 먼저 보여줄게. 더 긴 시기나 여러 고민을 깊게 보고 싶을 때 다음 상담을 골라도 늦지 않아."],
  ["/yeongnyangi/library/","yn.saved.title","영냥이 / 보관함 제목","영냥이 보관함"],
  ["/yeongnyangi/result/","yn.share.title","영냥이 / 공유 제목","나는 이런 흐름이래. 너는 어때?"],
]) add(key, "text", page, label, value, { max: Math.max(45, value.length * 3) });

for (const [path, story] of Object.entries(fortuneLandings)) {
  const serviceId = path.slice(1);
  const page = path + "/";
  const options = serviceId === "ziwei" ? { serviceId, pages: [page, "/ziwei/chart/"] } : { serviceId };
  const key = "landing." + serviceId + ".";
  add(key + "image", "image", page, story.name + " / 대표 그림", story.image, options);
  for (const [field, label, max] of [["description", "소개", 250], ["scene", "삽화 설명", 70], ["question", "예시 제목", 80], ["cta", "시작 버튼", 40]]) {
    add(key + field, "text", page, story.name + " / " + label, story[field], { ...options, max });
  }
}

export const liveFields = Object.freeze(fields);
