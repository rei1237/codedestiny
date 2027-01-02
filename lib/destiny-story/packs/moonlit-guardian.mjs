// 운명 서사 작품 팩(초안) — 달빛 점술방의 수호령. 안내자 영냥이. 형식 검증: lib/destiny-story/engine/play.mjs validateStoryPack.
// brief 는 서사 생성기에 주는 작가 지시이고 화면에 그대로 나가지 않는다. 그림은 기존 영냥이 장면 그림만 쓴다.
// art 는 서사 생성기가 장면마다 하나 고르는 그림 목록이다(그림은 사전 제작, 생성기는 키만 고른다). hint 는 생성기에게만 보인다.
// 🔴 art·엔딩 그림을 고쳐도 version 은 올리지 않는다(올리면 읽던 이야기가 STORY_PACK_CHANGED 로 멈춘다). 막 구성·턴 수를 바꿀 때만 올린다.
// 갈래(branches)는 앞 막에서 이용자가 가장 많이 써 본 힘에 따라 다음 막의 사건이 달라지게 한다.
export const MOONLIT_GUARDIAN_PACK = Object.freeze({
  key: "moonlit-guardian",
  version: 2,
  goal: "달이 지기 전에 수호령과 하룻밤을 함께 걷고, 수호령의 이름에 뜻을 담아 첫 부탁을 정한다.",
  art: {
    orb: { src: "/assets/yeongnyangi/reading-art/insight.webp", hint: "점술방 안, 수정구를 들여다보는 자리" },
    tea: { src: "/assets/yeongnyangi/reading-art/rest.webp", hint: "점술방 안, 찻잔을 두고 쉬어 가는 자리" },
    scales: { src: "/assets/yeongnyangi/reading-art/balance.webp", hint: "점술방 안, 구슬 저울로 무게를 재 보는 자리" },
    map: { src: "/assets/yeongnyangi/reading-art/guide.webp", hint: "두루마리 지도를 펴고 갈 길을 짚는 자리" },
    table: { src: "/assets/yeongnyangi/scenes/home.webp", hint: "마주 앉는 2인 식탁, 맞은편 의자가 비어 있다" },
    window: { src: "/assets/yeongnyangi/scenes/self.webp", hint: "창가 의자, 달을 내다보는 자리" },
    crossroads: { src: "/assets/yeongnyangi/scenes/crossroads.webp", hint: "등불이 늘어선 밤길의 두 갈래 갈림목" },
    desk: { src: "/assets/yeongnyangi/scenes/wealth.webp", hint: "달빛 드는 책상, 주머니와 동전과 장부가 놓인 가게나 셈하는 자리" },
    rooftop: { src: "/assets/yeongnyangi/scenes/people.webp", hint: "사람들이 모였다 떠난 옥상 식탁, 빈 의자들" },
    platform: { src: "/assets/yeongnyangi/scenes/journey.webp", hint: "밤 기차 플랫폼 벤치, 떠나거나 돌아오는 길목" },
  },
  acts: [
    {
      key: "summon",
      title: "문이 열리는 밤",
      turns: 6,
      scene: "/assets/yeongnyangi/scenes/home.webp",
      brief: "달빛 점술방에 들어선 주인공을 영냥이가 맞는다. 명식의 타고난 결에서 수호령이 아직 이름 없는 모습으로 나타난다. 주인공이 수호령에게 어떻게 말을 거는지가 중심이다. 주인공이 수호령을 부를 이름을 지어 주면 수호령은 그 자리에서 그 이름을 받고, 그때부터 본문은 수호령을 그 이름으로 부른다.",
    },
    {
      key: "errand",
      title: "첫 심부름",
      turns: 10,
      scene: "/assets/yeongnyangi/scenes/crossroads.webp",
      brief: "수호령이 주인공의 요즘 고민 하나를 골라 작은 심부름을 함께 한다. 주인공의 약점이 드러나는 장면을 한 번 넣고, 도움 행동을 해 볼 기회를 준다.",
      branches: {
        will: "수호령이 혼자 버티려는 주인공을 지켜보다가, 한 번은 도움을 청해 보자고 한다.",
        expression: "수호령이 주인공의 말솜씨를 믿고, 미뤄 둔 말을 전할 사람 앞으로 데려간다.",
        acumen: "수호령이 작은 거래가 걸린 가게로 이끌고, 손익보다 남는 것을 묻는다.",
        duty: "수호령이 주인공이 떠맡은 일 목록을 보여 주고, 하나를 내려놓게 한다.",
        insight: "수호령이 오래 생각만 한 일을 오늘 안에 작게 해 보자고 한다.",
        momentum: "수호령이 달려가는 주인공의 옷자락을 물고, 잠깐 멈춰 살필 곳을 가리킨다.",
      },
    },
    {
      key: "kin",
      title: "닮은 사람",
      turns: 8,
      scene: "/assets/yeongnyangi/scenes/people.webp",
      brief: "수호령이 주인공과 가까운 사람 한 명이 있는 곳으로 이끈다(누구인지는 주인공의 말을 따른다). 주인공의 장점이 그 사람에게 어떻게 닿는지 장면으로 보여 주고, 서운함이나 미뤄 둔 마음을 한 가지 꺼내 볼 기회를 준다. 상대의 속마음을 단정하지 않는다.",
    },
    {
      key: "return",
      title: "달이 기우는 길",
      turns: 8,
      scene: "/assets/yeongnyangi/scenes/journey.webp",
      brief: "점술방으로 돌아오는 길이 둘로 갈린다. 익숙한 길과 처음 가 보는 길이다. 앞 막들에서 주인공이 해 본 것과 미뤄 둔 것이 길 위의 작은 사건으로 다시 나타나고, 모자란 힘을 한 번 더 써 볼 기회를 준다. 길을 잃거나 다치는 일은 넣지 않는다.",
    },
    {
      key: "naming",
      title: "이름에 뜻을 담는 새벽",
      turns: 6,
      scene: "/assets/yeongnyangi/scenes/self.webp",
      brief: "달이 기운다. 수호령이 지금까지의 선택을 하나씩 되짚어 준다. 수호령에게 이미 이름이 있으면 그 이름에 담을 뜻을 함께 정하고, 아직 없으면 이때 이름을 받는다. 마지막에 주인공이 수호령에게 첫 부탁을 정한다.",
    },
  ],
  endings: [
    { key: "bonded", title: "이름을 부르면 오는 수호령", minScore: 70, art: "/assets/yeongnyangi/scenes/love.webp", brief: "수호령이 이름을 받고 주인공 곁에 남는다. 장점을 쓰고 모자란 힘을 채운 장면을 되짚는다." },
    { key: "nearby", title: "창가에 머무는 수호령", minScore: 40, art: "/assets/yeongnyangi/night/room-lamp.webp", brief: "수호령이 이름을 받고 창가에 자리를 잡는다. 잘 쓴 힘을 짚어 주고, 다음에 해 볼 한 가지를 남긴다." },
    { key: "waiting", title: "다음 달을 기다리는 수호령", minScore: 0, art: "/assets/yeongnyangi/reading-art/timeline.webp", brief: "수호령이 다음 보름에 다시 오겠다고 한다. 나무라지 않고, 오늘 한 번이라도 해 본 것을 짚어 준다." },
  ],
});
