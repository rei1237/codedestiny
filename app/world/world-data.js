/**
 * /world 페이지의 인물·장소·이야기 지도 데이터.
 *
 * 🔴 정본은 두 곳뿐이다 — 노벨 대본 `content/novel/episodes.source.json` 과
 *    VN 바이블 `docs/webnovel_review/SAJU_SERIES_BIBLE.md`. 여기 적는 설정은 그 안에서만 가져온다.
 * 🔴 스포일러 선: 1부 끝(EP.27B)과 2부 초입(EP.28)까지만 구체적으로 적는다.
 *    네오의 진명·회귀 정체, 무성의 정체, 흑월의 최후, 검은 호랑이의 정체와 동료들의 결말은 쓰지 않는다.
 *    "박지은"은 영구 금지이고, 무성이라는 이름도 이 페이지에 쓰지 않는다. 식상의 섬 재판관인 까마귀는 별도 인물이다.
 */

export const CHARACTER_GROUPS = [
  {
    id: "companions",
    title: "함께 걷는 사람들",
    intro: "사주의 강과 네 개의 섬을 연이와 함께 건너는 사람들입니다.",
    characters: [
      {
        id: "yeoni",
        name: "연이",
        role: "대학생 · 꽃돼지 · 덩굴처럼 뻗는 을목",
        portrait: "/images/novel/world/yeoni-silhouette.webp",
        alt: "인간 모습과 꽃돼지 모습이 겹친 연이의 실루엣",
        caption: "인간과 꽃돼지, 두 모습의 연이",
        body: "꽃돼지가 되어 연잎 배에서 눈을 뜬 대학생입니다. 낯선 세계에서 처음 한 일은 운명 앱에 별점 하나를 매기는 것. 연이의 기운인 을목은 작은 틈만 있어도 뻗어 가는 덩굴을 닮았습니다. 목소리를 빼앗긴 날에도 칠판을 들고 할 말을 다 하죠.",
      },
      {
        id: "neo",
        name: "영냥이 네오",
        role: "사주의 강을 지키는 흰 고양이",
        portrait: "/images/novel/world/neo.webp",
        alt: "모자 쓴 흰 고양이 영냥이 모습의 네오",
        caption: "영냥이 모습으로 사주의 강을 지키는 네오",
        body: "제 이름을 알려 줄 수 없다기에 연이가 영냥이라고 부릅니다. 연이가 별점을 매기면 접수하지 않는다고 꼬박꼬박 대꾸하죠. 그의 기운인 금은 연이의 나무를 벨 수 있습니다. 연이를 지키려 가까이 갈수록 제 힘을 더 조심히 써야 합니다.",
      },
      {
        id: "moka",
        name: "모카",
        role: "식상의 섬 · 노점 요리사이자 래퍼",
        portrait: "/images/novel/world/moka-novel.webp",
        alt: "헤드폰을 쓴 수달 요리사 모카",
        caption: "식상의 섬에서 몰래 랩을 하는 모카",
        body: "노래가 금지된 섬의 골목에서 레시피를 읽는 수달입니다. 박자가 좀 붙었을 뿐이라고 우기지만, 듣다 보면 연이의 앞발도 들썩이죠. 친구를 구하러 갈 때 챙기는 비장의 무기는 할머니표 연막 튀김입니다.",
      },
      {
        id: "yun",
        name: "윤달",
        role: "재성의 섬 · 시간을 잃은 점술가",
        portrait: "/images/novel/world/yun.webp",
        alt: "넉살 좋게 웃는 점술가 윤달",
        caption: "재성의 섬에서 만난 윤달",
        body: "궁합을 봐 주겠다며 연이에게 태어난 시각부터 묻습니다. 정작 자신은 태어난 시각을 잃어 집에 갈 수 없습니다. 어제 만난 빵집 식구들이 아침마다 처음 오신 손님이라며 그를 맞습니다.",
      },
    ],
  },
  {
    id: "islanders",
    title: "섬에서 만난 사람들",
    intro: "섬마다 연이의 걸음을 붙잡거나 밀어 주는 이들입니다.",
    characters: [
      {
        id: "luna",
        name: "루나 언니",
        role: "재성의 섬 · 언덕 위 빵집의 언니",
        portrait: "/images/novel/world/luna.webp",
        alt: "분홍 앞치마에 토끼 귀 머리띠를 한 빵집 언니 루나",
        caption: "재성의 섬 빵집의 언니",
        body: "이 섬에선 빵 하나에 3분을 받습니다. 그런데 동생을 데려다준 연이 일행에게는 갓 구운 빵을 그냥 내어 줍니다. 가게를 지키려고 자신의 시간을 조금씩 팔아 온 사람이 말이죠.",
      },
      {
        id: "rab",
        name: "청토끼",
        role: "청토끼 금융 · 자칭 최약체",
        portrait: "/images/novel/world/rab.webp",
        alt: "청토끼 금융의 주인, 파란 토끼",
        caption: "청토끼 금융의 주인",
        body: "자기가 제일 약하다며 웃는 장사꾼입니다. 시간이 모자랄 때마다 솔깃한 거래를 내밀죠. 지금 당장 몇 분을 아끼려다 내일의 나에게 얼마를 떠넘기게 될까요?",
      },
      {
        id: "crow",
        name: "까마귀",
        role: "식상의 섬 · 검은 깃털의 재판관",
        portrait: "/images/novel/world/crow.webp",
        alt: "후드를 쓴 까마귀 재판관",
        caption: "식상의 섬에서 재판을 여는 까마귀",
        body: "깃털 망치를 든 까마귀가 연이의 죄목을 읽습니다. 노래 선동, 무단 미식, 과도한 감탄사. 어제 하루에만 감탄사를 마흔일곱 번이나 썼다는데, 그걸 언제 다 센 걸까요?",
      },
    ],
  },
  {
    id: "opposition",
    title: "마주하는 존재",
    intro: "연이가 자신과, 그리고 세계와 부딪치게 만드는 얼굴들입니다.",
    characters: [
      {
        id: "mirror",
        name: "거울 속 연이",
        role: "비겁의 섬 · 거울 건너편의 대학생",
        portrait: "/images/novel/world/mirror.webp",
        alt: "거울 속에서 연이를 따라 하는 얼굴",
        caption: "거울 속에서 연이를 따라 하는 얼굴",
        body: "꽃돼지가 된 연이 앞에 후드티 차림의 연이가 나타납니다. 멀쩡한 사람 손으로 먼저 인사까지 합니다. 휴대폰에는 같은 사용자가 두 명 감지됐다는 알림이 뜹니다.",
      },
      {
        id: "tiger",
        name: "의문의 검은 호랑이",
        role: "사주의 강 · 망토를 두른 호랑이",
        portrait: "/images/novel/hanbi/base.webp",
        alt: "붉은 눈과 금빛 장식을 지닌 검은 호랑이",
        caption: "강가에 나타난 이름 없는 검은 호랑이",
        body: "갈대밭에서 작은 호랑이 한 마리가 이를 악물고 울음을 참습니다. 앞발을 옥죈 건 가느다란 검은 고리. 망토에서 떨어진 실오라기는 연이의 앞발 위에서도 한참 따뜻합니다.",
      },
      {
        id: "heukwol",
        name: "흑월",
        role: "남의 얼굴을 빌리는 일식",
        portrait: "/images/novel/world/heukwol.webp",
        alt: "얼굴 없는 일식 실루엣, 흑월",
        caption: "몸 없는 일식, 흑월",
        body: "운명의 글자를 먹고 자랍니다. 제 몸이 없어 남의 얼굴을 빌리고, 다정한 목소리로 반말을 건넵니다. 해가 가려진 순간 가장 반가운 얼굴이 나타나면, 진짜인지 어떻게 알아볼까요?",
      },
    ],
  },
  {
    id: "voices",
    title: "목소리",
    intro: "얼굴보다 말로 먼저 만나는 이들입니다.",
    characters: [
      {
        id: "universe",
        name: "우주",
        role: "운명 고객센터",
        portrait: "/images/novel/world/universe.webp",
        alt: "헤드셋을 쓴 운명 고객센터 상담원, 우주",
        caption: "운명 고객센터의 상담원",
        body: "연이가 항의하려고 찾아낸 고객센터입니다. 상담원은 없고 대기 순번은 무한대. 그런데 약관에는 태어나는 순간 이미 모든 항목에 동의했다고 적혀 있습니다.",
      },
    ],
  },
];

export const STORY_MAP = [
  {
    part: "1부 · 사주의 세계",
    stops: [
      { name: "비겁의 섬", note: "거울 속 나를 마주하는 첫 섬" },
      { name: "식상의 섬", note: "해가 멈춘 축제의 섬" },
      { name: "재성의 섬", note: "시간을 파는 섬" },
      { name: "인성의 도서관", note: "숨 쉬는 책의 도서관" },
      { name: "다섯 번째 빛", note: "빈 시간 칸과 일식이 드리운 자리" },
    ],
  },
  {
    part: "2부 · 돌아온 방",
    stops: [{ name: "현실의 아파트 복도", note: "연이가 낯선 얼굴을 알아보기 시작하는 곳" }],
  },
];

export const PLACES = [
  {
    name: "타로의 문",
    body: "연이는 앱 하나를 눌렀을 뿐입니다. 문을 열라고 했다면 안 열었을 테니 앱으로 나타났다는 게 영냥이의 설명입니다.",
    image: "/images/novel/remaster/tarot-door-awakening-v1.webp",
    alt: "타로의 문이 열리는 장면",
  },
  {
    name: "사주의 강",
    body: "태어난 해와 달, 날과 시를 나타내는 글자들이 물 위를 떠다닙니다. 꽃돼지가 된 연이의 첫 배는 커다란 연잎 한 장입니다.",
    image: "/images/novel/remaster/river-of-names-v1.webp",
    alt: "글자들이 떠다니는 사주의 강",
  },
  {
    name: "비겁의 섬",
    body: "비겁은 나와 닮은 사람을 뜻합니다. 거울 속 상대도 나와 같은 기억을 갖고 있다면, 무엇으로 내가 진짜라고 증명할까요?",
    image: "/images/novel/remaster/mirror-trial-v1.webp",
    alt: "거울이 늘어선 비겁의 섬",
  },
  {
    name: "식상의 섬",
    body: "식상은 말하고 만드는 힘입니다. 노래가 금지되고 꼬치마저 맛을 잃은 축제 거리에서 누군가 몰래 박자를 맞춥니다.",
    image: "/images/novel/remaster/siksang-festival-street-v1.webp",
    alt: "해가 멈춘 축제 거리",
  },
  {
    name: "재성의 섬",
    body: "재성은 가진 것을 어떻게 쓰는지 보여 줍니다. 여기서는 사과 하나에 5분, 길을 묻는 데 30초가 내 시간에서 빠져나갑니다.",
    image: "/images/novel/remaster/time-vault-v1.webp",
    alt: "시계 톱니가 얽힌 시간 금고",
  },
  {
    name: "인성의 도서관",
    body: "인성은 배우고 물려받는 힘입니다. 숨 쉬는 책마다 누군가의 기억이 담겨 있습니다. 딱 한 권만 읽을 수 있다면 어떤 책을 펼칠까요?",
    image: "/images/novel/remaster/sunken-stacks-v1.webp",
    alt: "물에 잠긴 서고",
  },
  {
    name: "현실의 아파트 복도",
    body: "연이에게는 긴 여행이었는데 이곳에서는 하룻밤이 흘렀습니다. 마침 비가 내리는 날, 옆집에 새 이웃이 이사 옵니다.",
    image: "/images/novel/remaster/apartment-hall-v1.webp",
    alt: "현실의 아파트 복도",
  },
];
