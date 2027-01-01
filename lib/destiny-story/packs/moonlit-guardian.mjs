// 운명 서사 작품 팩(초안) — 달빛 점술방의 수호령. 안내자 영냥이. 형식 검증: lib/destiny-story/engine/play.mjs validateStoryPack.
// brief 는 서사 생성기에 주는 작가 지시이고 화면에 그대로 나가지 않는다. 그림은 기존 영냥이 장면 그림만 쓴다.
// 갈래(branches)는 앞 막에서 이용자가 가장 많이 써 본 힘에 따라 다음 막의 사건이 달라지게 한다.
export const MOONLIT_GUARDIAN_PACK = Object.freeze({
  key: "moonlit-guardian",
  version: 1,
  goal: "달이 지기 전에 수호령에게 이름을 붙이고 첫 부탁을 정한다.",
  acts: [
    {
      key: "summon",
      title: "문이 열리는 밤",
      turns: 4,
      scene: "/assets/yeongnyangi/scenes/home.webp",
      brief: "달빛 점술방에 들어선 주인공을 영냥이가 맞는다. 명식의 타고난 결에서 수호령이 아직 이름 없는 모습으로 나타난다. 주인공이 수호령에게 어떻게 말을 거는지가 중심이다.",
    },
    {
      key: "errand",
      title: "첫 심부름",
      turns: 5,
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
      key: "naming",
      title: "이름을 붙이는 새벽",
      turns: 3,
      scene: "/assets/yeongnyangi/scenes/self.webp",
      brief: "달이 기운다. 주인공이 수호령에게 이름을 붙이고 첫 부탁을 정한다. 지금까지의 선택을 수호령이 하나씩 되짚어 준다.",
    },
  ],
  endings: [
    { key: "bonded", title: "이름을 부르면 오는 수호령", minScore: 70, brief: "수호령이 이름을 받고 주인공 곁에 남는다. 장점을 쓰고 모자란 힘을 채운 장면을 되짚는다." },
    { key: "nearby", title: "창가에 머무는 수호령", minScore: 40, brief: "수호령이 이름을 받고 창가에 자리를 잡는다. 잘 쓴 힘을 짚어 주고, 다음에 해 볼 한 가지를 남긴다." },
    { key: "waiting", title: "다음 달을 기다리는 수호령", minScore: 0, brief: "수호령이 다음 보름에 다시 오겠다고 한다. 나무라지 않고, 오늘 한 번이라도 해 본 것을 짚어 준다." },
  ],
});
