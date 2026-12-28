// 텍스트 리더용 스토리 데이터 로더.
//
// 본문은 scripts/build-story-text.mjs 가 정본(content/novel/episodes.source.json)에서 만든
// episodes.generated.json 을 그대로 읽는다(파생물, 손으로 고치지 말 것).
// 아래의 로그라인·아크 구성·화자 표시명만 사람이 관리한다.
//
// 로그라인은 편집자가 관리하는 요약이다. 폐기한 구 소설 산문 코드는 참조하지 않는다.
// 텍스트 리더와 삽화 플레이어는 모두 라이트 노벨 정본을 사용한다.
import generated from "./episodes.generated.json";

export interface StoryBeat {
  s: string;
  t: string;
  /** 이름을 아직 모르는 인물의 표시명. 있으면 화자 이름 대신 쓴다. */
  nm?: string;
  sceneBreak?: boolean;
  im?: string;
  skill?: { el?: string; unit?: string; name?: string; han?: string };
  choice?: { id: string; options: Array<{ id: "reality" | "destiny"; label: string; target: string }> };
}

export interface StoryEpisode {
  no: string;
  slug: string;
  title: string;
  tag: string;
  branch?: "reality" | "destiny";
  ending?: { id: string; label: string };
  beats: StoryBeat[];
}

const payload = generated as { version: number; sourceHash: string; episodes: StoryEpisode[] };

export const STORY_EPISODES: StoryEpisode[] = payload.episodes;
export const STORY_SOURCE_HASH = payload.sourceHash;

/** VN 원본(NAME 맵)과 동일한 화자 표시명. 나레이션과 시스템 문구는 이름을 붙이지 않는다. */
export const STORY_SPEAKERS: Record<string, string> = {
  n: "",
  sys: "",
  yeon: "연이",
  neo: "네오",
  mu: "무성",
  geo: "거울 속 연이",
  moka: "모카",
  crow: "까마귀",
  luna: "루나블룸",
  ln: "루나",
  lns: "루나 언니",
  rab: "청토끼",
  pje: "서한비",
  tiger: "검은 호랑이",
  god: "운명의 신",
  yun: "윤달",
  heuk: "흑월",
};

export interface StoryArc {
  key: string;
  title: string;
  summary: string;
  from: number;
  to: number;
}

/**
 * 4부 11아크. 1부는 사주 십성의 섬들(비겁·식상·재성·인성·관성), 2부는 현실 막간,
 * 3부는 네 개의 하늘(자미두수·점성술·베다·타로), 4부는 결전과 귀환이다.
 * 아크별로 별도 URL 을 만들지 않는다 — 허브 안의 섹션으로 충분하고, URL 만 늘리면
 * 정확히 이번 AdSense 거절의 패턴을 반복하게 된다.
 */
export const STORY_ARCS: StoryArc[] = [
  {
    key: "bigyeop",
    title: "1부 · 비겁의 섬",
    summary:
      "운명 앱이 같은 사용자를 둘이나 감지했다. 한쪽은 꽃돼지, 다른 쪽은 후드티 차림의 대학생. 누가 진짜 연이라는 걸 어떻게 증명하지?",
    from: 0,
    to: 8,
  },
  {
    key: "siksang",
    title: "1부 · 식상의 섬",
    summary:
      "노래가 금지된 축제의 섬. 해는 저녁에 멈췄고 꼬치는 맛이 없다. 그런데 골목에서 들리는 모카의 조리법에는 자꾸만 박자를 맞추게 된다.",
    from: 9,
    to: 15,
  },
  {
    key: "jaeseong",
    title: "1부 · 재성의 섬",
    summary:
      "빵 한 개가 3분인 시간 시장. 시를 잃은 사람 점술가 윤달과 청토끼 금융이 등장하고, 연이는 지름길 대신 자기 힘으로 값을 치르는 법을 배운다.",
    from: 16,
    to: 20,
  },
  {
    key: "inseong",
    title: "1부 · 인성의 도서관",
    summary:
      "기억이 책으로 꽂힌 도서관에서 연이는 일어나지 않은 봄까지 적힌 서가와 마주한다. 검은 호랑이의 망토 안에서 빼앗긴 이름들을 보며, 처음으로 그 이름을 묻는다.",
    from: 21,
    to: 24,
  },
  {
    key: "gwanseong",
    title: "1부 · 다섯 번째 빛과 흑월",
    summary:
      "연이의 사주에서 딱 한 칸이 비었다. 그 자리에 들어갈 글자를 묻자 영냥이의 눈이 금빛으로 빛난다.",
    from: 25,
    to: 34,
  },
  {
    key: "hyeonsil",
    title: "2부 · 돌아온 방",
    summary:
      "현실로 돌아온 연이의 옆집에 맑은 날에도 검은 우산을 든 여자가 이사 온다. 연이는 흩어진 단서를 모아 스스로 그 정체를 알아본다.",
    from: 35,
    to: 39,
  },
  {
    key: "jamidusu",
    title: "3부 · 자미두수, 별들의 궁",
    summary:
      "별들의 궁에는 방이 열둘이다. 그중 직업을 관장하는 관록궁 앞에서 모카가 걸음을 멈춘다. 문지기가 대답하기 전 발끝으로 바닥을 긁는 버릇을 기억한다.",
    from: 40,
    to: 45,
  },
  {
    key: "jeomseong",
    title: "3부 · 점성술, 열두 집의 하늘",
    summary:
      "천문대 하늘배를 타고 열두 집의 하늘을 건넌다. 생시 보정으로 윤달이 잃어버린 시간을 되짚고, 서한비는 젖은 장부 속 첫 번째 봄을 읽는다.",
    from: 46,
    to: 49,
  },
  {
    key: "veda",
    title: "3부 · 베다, 스물일곱 달집",
    summary:
      "스물일곱 달집을 잇는 붉은 실 한 가닥. 연이가 붙잡은 실 끝에 매달린 건 자신을 쫓던 호랑이다.",
    from: 50,
    to: 54,
  },
  {
    key: "tarot",
    title: "3부 · 타로, 바보의 여행",
    summary:
      "스물두 장의 카드가 문이 된다. 여섯 번째 문틈으로 담쟁이가 뻗어 나오고, 그 끝에 네오가 매달려 있다.",
    from: 55,
    to: 61,
  },
  {
    key: "gyeoljeon",
    title: "4부 · 결전과 귀환",
    summary:
      "하늘이 하나씩 일식에 잠긴다. 남은 선택은 두 가지. 연이는 어느 세계에서 다음 봄을 맞을까?",
    from: 62,
    to: 72,
  },
];

/** 화별 로그라인. 정본(content/novel/episodes.source.json)을 읽고 한 줄로 압축했다. */
export const STORY_LOGLINES: Record<string, string> = {
  prologue: "알람 셋을 끄고 나니 휴대폰에 설치한 적 없는 앱이 하나 떠 있다.",
  "ep-01": "눈을 뜨니 몸이 꽃돼지다. 말은 통하는데 아무도 연이를 사람으로 보지 않는다.",
  "ep-01a": "갈대에 갇힌 검은 호랑이를 구한다. 작은 몸이 숨긴 시선은 연이의 약점을 먼저 읽는다.",
  "ep-02": "모자 쓴 고양이 영냥이가 나타나 다짜고짜 이곳의 규칙을 설명하기 시작한다.",
  "ep-03": "본체 인증에 실패한다. 돌아갈 방법을 찾으려면 자신의 명식부터 증명해야 한다.",
  "ep-04": "해수의 심연에서 연이는 자기 안의 물 기운과 처음으로 정면으로 마주한다.",
  "ep-05": "같은 기운을 가진 존재가 늘 같은 편은 아니라는 것을 배운다.",
  "ep-06": "거울 너머의 또 다른 연이가 묻는다. 너는 네가 누구인지 알고 있느냐고.",
  "ep-06a": "멈추지 못하는 북소리. 빌린 박수를 돌려주는 동안 누군가는 다른 장부를 쓰고 있다.",
  "ep-07": "해 질 녘에 멈춘 축제의 섬. 노래는 금지됐고 음식은 맛을 잃었다. 골목 끝에서 누군가 몰래 랩을 한다.",
  "ep-08": "독설가 수달 요리사 모카와 첫 만남부터 앙숙. 지하 무대에 검은 호랑이가 빌려준 박수를 거두러 온다.",
  "ep-09": "노래 선동, 무단 미식, 과도한 감탄사. 까마귀 재판관이 꽃돼지의 죄목을 읽는다.",
  "ep-10": "해를 되찾을 정오 공연 작전. 호랑이의 거래를 거절한 대가로 연이는 목소리를 빼앗긴다.",
  "ep-11": "목소리를 잃은 연이가 칠판에 무대를 그린다. 그림을 본 까마귀의 가면에 금이 간다.",
  "ep-12": "정오 공연의 첫 소절은 간장 두 숟갈. 모카의 목소리가 뒤집히자 광장에서 답이 돌아온다.",
  "ep-12a": "검은 호랑이의 장부에 처음 생긴 미수. 지우지 못한 이름 하나가 망토 안에 남는다.",
  "ep-13": "빵 한 개가 3분인 시간 시장. 궁합 부스의 점술가 윤달이 연이의 생시부터 묻고, 영냥이가 질투한다.",
  "ep-14": "사람들이 윤달의 얼굴을 잊는다. 손바닥의 공망과 청토끼 금융, 그리고 시간을 팔아 온 루나 언니.",
  "ep-14a": "영냥이와 맞추는 숨. 금은 나무를 벤다는 고백 뒤에도 연이는 손을 놓지 않는다.",
  "ep-15": "시간 금고 털이. 금고지기는 검은 호랑이, 용 알은 그 발밑에 있다.",
  "ep-16": "운 대출이라는 지름길을 거절하고 연이는 자기 힘으로 값을 치른다. 용 알이 깨지고 윤달이 합류한다.",
  "ep-17": "한 사람에 한 권만 읽을 수 있는 숨 쉬는 책들. 검은 손이 보호받은 기억을 뜯어 먹는다.",
  "ep-18": "물에 잠긴 서가. 호랑이의 물살에 연이가 떠내려가고, 뛰어든 영냥이의 금이 힘을 잃는다.",
  "ep-19": "일어나지 않은 일까지 꽂힌 서가에서 연이 이름이 적힌 검은 책을 찾는다. 책은 열리지 않는다.",
  "ep-20": "추격 끝에 연이는 망토 안에 숨은 북 아이의 이름을 본다. 네 이름은? 이름은 빚이야.",
  "ep-21": "명식에 시간 한 칸만 비었다. 관성 없는 명식은 없다는 말에 영냥이의 눈이 금빛으로 빛난다.",
  "ep-21a": "영냥이 시점. 이름을 말하면 사라진다는 규칙과, 우산을 든 손의 조각 기억.",
  "ep-22": "마지막 빈칸에 한 글자가 뜬다. 윤달이 뜻을 풀어 주자 연이도 영냥이도 말이 없다.",
  "ep-23": "숨겨 온 상처가 드러난다. 왜 말 안 했어. 첫 큰 싸움 끝에 영냥이가 떠난다.",
  "ep-24": "관인상생에는 물이 필요하다. 그런데 연이의 물은 얼어 있고, 흩어진 틈에 검은 손이 영냥이를 붙잡는다.",
  "ep-25": "일식의 본체 흑월이 입을 연다. 그릇. 호랑이에게 연이의 남은 운을 거두라는 명령이 내려진다.",
  "ep-26": "텅 빈 연이가 잡아당기지 말고 밀라는 말을 떠올린다. 검은 호랑이가 처음으로 명령을 어긴다.",
  "ep-27": "대가 없이 건네진 갓 구운 빵 앞에서 호랑이는 어쩔 줄 모른다. 집으로 가는 문이 열린다.",
  "ep-27a": "서한비 시점. 명령을 어긴 벌로 고리가 더 조여 온다. 이번엔 저쪽에서 끝내라.",
  "ep-27b": "윤달 시점. 건너지 못한 사람이 한 번 쓸 수 있는 부적을 건네고, 아무도 기억 못 하는 이름을 혼자 되뇐다.",
  "ep-28": "하룻밤만 지난 방. 뒤집힌 우산을 고치고, 사람 모습으로 돌아온 네오와 아침을 먹는다. 비 오는 날 옆집에 누가 이사 온다.",
  "ep-28a": "맑은 날에도 검은 우산을 드는 이웃. 이름을 말하지 않고, 네오는 그녀를 경계한다.",
  "ep-28b": "널 지켜 줄 계약이라며 내민 종이. 빚은 남겨 두면 불어나요. 오른 손목에는 고리 모양 흉터가 있다.",
  "ep-28c": "소나기 내리는 정류장. 연이가 우산을 반쯤 씌워 주자 그녀가 무너질 뻔한다. 택배 송장의 이름은 서한비.",
  "ep-28d": "연이가 조심스레 옆집 사람을 불러 본다. 그 순간 휴대폰에서 검은 손이 뻗어 나온다.",
  "ep-29": "처음엔 강요된 YES였다. 이번에는 연이가 스스로 버튼을 누른다.",
  "ep-30": "열두 궁이 방인 별들의 궁전에서 모카, 윤달과 재회한다. 검은 화기가 번지기 시작한다.",
  "ep-31": "관록궁에 쌓인 잿빛 등불. 모카는 문지기를 향해 오랫동안 부르지 못한 이름을 꺼낸다.",
  "ep-32": "관록궁 문지기 무성과 모카가 해맞이 무대의 그날을 떠올린다. 두 친구 사이에 남은 건 단 3초다.",
  "ep-32a": "톡, 톡, 톡. 한 박자 쉬고, 톡. 무성이 노래를 시작할 수 있게 모카가 꼬리로 박자를 짚는다.",
  "ep-33": "그릇은 비어야 담긴다. 흑월의 목적이 드러나고 네오가 흐려지기 시작한다.",
  "ep-34": "천문대 하늘배를 타고 열두 집의 하늘로. 흑월의 다른 이름은 검은 달 릴리스.",
  "ep-35": "인생의 사건을 거꾸로 맞춰 윤달의 시를 찾는다. 청토끼 추격전과 최약체의 최후.",
  "ep-36": "흑월만 사라지면 윤달은 집에 갈 수 있다. 공망은 결전까지 무기로 남는다.",
  "ep-36a": "서한비 시점. 젖은 장부 속 첫 번째 봄, 배신한 연이의 눈 뒤에는 검은 달이 있었다.",
  "ep-37": "스물일곱 낙샤트라 사원. 연이의 달은 품는 별 바라니에, 흑월의 머리와 꼬리는 라후와 케투에 있다.",
  "ep-38": "연이와 서한비 사이에 다른 생에서 이어진 붉은 실이 있다. 네오의 실은 해져 간다.",
  "ep-38a": "서한비가 기억하는 첫 번째 봄. 그날 연이의 눈을 다시 들여다본다.",
  "ep-39": "명령을 거부하고 고리를 끊는다. 힘과 돌아갈 길을 잃은 서한비를, 연이는 바로 용서하지 않는다.",
  "ep-40": "멸이 단비로 바뀌고 얼었던 물이 맑아진다. 서한비는 북 아이의 이름부터 돌려준다.",
  "ep-41": "스물두 장의 카드 세계, 바보의 여행. 힘 카드 앞에서 네오가 흔들린다.",
  "ep-41a": "서한비와 연이의 어색하고 솔직한 대화. 빌린 우산이 주인에게 돌아간다.",
  "ep-42": "연인 카드 앞에서 네오가 입을 연다. 처음 만난 날부터 말할 수 없었던 이름이 있다.",
  "ep-42a": "네오의 꿈. 사람으로서 연이와 나란히 걷는 평범한 봄.",
  "ep-43": "탑이 무너지고 흑월이 네오를 삼킨다. 잊기 시작한 연이는 메모를 남긴다. 모습이 달라도 네오. 내 편.",
  "ep-44": "뒤집혀 있던 탄생 카드 '별'이 앞면을 보인다. 메모와 동료들 덕에 연이가 다시 일어선다.",
  "ep-45": "흑월이 연이의 얼굴로 이간질한다. 진짜 연이는 우산을 먼저 내밀어. 서한비는 속지 않는다.",
  "ep-46": "다섯 하늘이 공망으로 무너진다. 흑월의 마지막 모습이 드러난다.",
  "ep-47": "나무·불·흙·물, 그리고 연이가 그릇에 담아 둔 네오의 금. 다섯 기운이 하나로 모인다.",
  "ep-48": "사라진 생일 케이크와 졸업 사진이 떠다니는 곳. 연이는 일어서지 못하는 네오에게 다가간다.",
  "ep-49": "마지막에만 열린다는 세계수. 윤달은 비어 있던 자신의 시간을 어디에 쓸지 정한다.",
  "ep-50": "신호음이 두 번 울렸다. 세 번째 신호음 대신, 딸깍.",
  "ep-51": "현실에서 직접 갚으러 다니는 서한비. 비 오는 정류장에서 이번엔 연이가 우산을 기울인다.",
  "ep-52": "벚꽃이 핀 강가에서 다시 하는 자기소개. 첫마디는 양말에 관한 잔소리다.",
  "ep-53": "현실의 봄. 비가 내리는 날, 연이가 오래 미뤄 둔 리뷰를 남긴다.",
  "ep-51s": "스물세 번째 문이 닫히기 전, 연이는 서한비에게 방 열쇠와 엄마에게 쓴 편지를 맡긴다.",
  "ep-52s": "운명의 찻집에서 손님을 맞는 연이에게 스무하루 만에 편지 한 통이 도착한다.",
  "ep-53s": "운세 세계의 봄. 달이 두 번 차오르는 밤, 연이의 집 앞에 노란 우산 두 개가 나란히 서 있다.",
};

export function getEpisodeBySlug(slug: string): StoryEpisode | null {
  const key = String(slug || "").trim().toLowerCase();
  return STORY_EPISODES.find((episode) => episode.slug === key) || null;
}

export function getEpisodeIndex(slug: string): number {
  return STORY_EPISODES.findIndex((episode) => episode.slug === String(slug || "").trim().toLowerCase());
}

export function getEpisodeNeighbors(slug: string): { previous: StoryEpisode | null; next: StoryEpisode | null } {
  const index = getEpisodeIndex(slug);
  const episode = STORY_EPISODES[index];
  if (!episode) return { previous: null, next: null };
  if (!episode.branch) return {
    previous: index > 0 ? STORY_EPISODES[index - 1] : null,
    next: episode.beats.some((beat) => beat.choice) ? null : (STORY_EPISODES[index + 1] ?? null),
  };
  const branchEpisodes = STORY_EPISODES.filter((entry) => entry.branch === episode.branch);
  const branchIndex = branchEpisodes.findIndex((entry) => entry.slug === episode.slug);
  const choiceEpisode = STORY_EPISODES.find((entry) => entry.beats.some((beat) => beat.choice)) ?? null;
  return {
    previous: branchIndex > 0 ? branchEpisodes[branchIndex - 1] : choiceEpisode,
    next: episode.ending ? null : (branchEpisodes[branchIndex + 1] ?? null),
  };
}

export function getArcForIndex(index: number): StoryArc | null {
  return STORY_ARCS.find((arc) => index >= arc.from && index <= arc.to) || null;
}

export function countKorean(episode: StoryEpisode): number {
  return episode.beats.reduce((sum, beat) => sum + (beat.t.match(/[가-힣]/g) || []).length, 0);
}

/** 420자를 1분으로 잡은 대략의 읽는 시간(분). */
export function readingMinutes(episode: StoryEpisode): number {
  return Math.max(1, Math.round(countKorean(episode) / 420));
}

/** 아크별로 관련 점술 가이드를 하나씩 연결한다(고아 가이드에 주제 관련 인바운드 공급). */
export const ARC_GUIDE_LINKS: Record<string, { href: string; label: string }> = {
  bigyeop: { href: "/saju/ten-gods/", label: "십성 해석 가이드" },
  siksang: { href: "/saju/ten-gods/", label: "십성 해석 가이드" },
  jaeseong: { href: "/saju/five-elements/", label: "오행과 균형 가이드" },
  inseong: { href: "/saju/guide/", label: "사주 명리학 기본 가이드" },
  gwanseong: { href: "/saju/ten-gods/", label: "십성 해석 가이드" },
  hyeonsil: { href: "/saju/guide/", label: "사주 명리학 기본 가이드" },
  jamidusu: { href: "/ziwei/guide/", label: "자미두수 명반 읽는 법" },
  jeomseong: { href: "/astrology/guide/", label: "서양 점성술 기본 구조" },
  veda: { href: "/vedic/guide/", label: "베다 점성술 기본 구조" },
  tarot: { href: "/tarot/guide/", label: "타로 카드 리딩 입문" },
  gyeoljeon: { href: "/sukuyo/guide/", label: "숙요 27숙과 궁합 구조" },
};

/** 회차 끝에서 가이드 링크 옆에 두는 상담 목록 링크(app/consultations/). */
export const STORY_CONSULT_LINK = { href: "/ggulggul/services/?view=consult", label: "상담 둘러보기" };
