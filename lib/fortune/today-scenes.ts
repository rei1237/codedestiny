/** 오늘의 판정과 같은 근거로 고른 장면만 화면과 공유 이미지에 함께 쓴다. */
export const sceneTitles = {
  saju: ["오행의 두루마리를 펼친 네오", "오늘의 일진에서 힘을 쓸 곳을 짚어 봐요."],
  sukuyo: ["붉은 이마 문양과 금빛 망토를 두른 검은 호랑이 서한비", "달이 머무는 자리에서 관계의 속도를 읽어요."],
  vedic: ["천문대에서 달의 궤도를 살피는 윤달", "오늘 달이 지나는 별자리를 살펴봐요."],
  number: ["주판 앞에서 숫자의 뜻을 읽는 무성과 영냥이", "오늘의 수가 가리키는 주제를 살펴봐요."],
  tarot: ["카드를 펼치는 꽃돼지 연이", "세 장의 카드에서 오늘의 실마리를 찾아요."],
  zodiac: ["초승달에 올라앉은 영냥이", "별자리로 읽는 오늘의 키워드"],
  animal: ["토끼와 소를 안은 검은 호랑이 서한비", "오늘의 일진과 내 띠가 만나는 자리"],
} as const;
export type StorySystem = keyof typeof sceneTitles;
export type Mood = "rise" | "steady" | "pause";
export const masters: Record<StorySystem,string> = {
  saju:"네오", sukuyo:"서한비", vedic:"윤달", number:"무성", tarot:"연이", zodiac:"윤달", animal:"서한비",
};
export const sceneArt = (system: StorySystem | "welcome" | "companions", mood?: Mood) => {
  const set = system === "zodiac" ? "vedic" : system === "animal" ? "sukuyo" : system;
  const slug = mood ? set + "-" + mood : system;
  return `/images/today/scenes/chibi-${slug}.webp`;
};

// 메이저 아르카나의 세 번째 자리(오늘의 행동). 전환·관찰의 카드를 흉으로 분류하지 않는다.
const arcana: Mood[] = ["rise","rise","steady","rise","steady","steady","steady","rise","steady","pause","rise","steady","pause","pause","steady","pause","pause","rise","pause","rise","steady","rise"];
export function resultMood(system:StorySystem, score?:number | null, card?:number, number?:number|string, practice?:string):Mood {
  if (system === "tarot") return card == null ? "steady" : arcana[card] ?? "steady";
  if (system === "number") {
    const n = Number(number);
    return [1,3,5,8,22].includes(n) ? "rise" : [7,9].includes(n) ? "pause" : "steady";
  }
  if ((system === "animal" || system === "zodiac") && score != null) {
    return score >= 8 ? "rise" : score >= 5 ? "steady" : "pause";
  }
  // 공통 운세는 별도 길흉 판정 없이 실천의 장면에 맞춘다.
  if (/햇볕|환한|창문|걸어|안부|먼저 정/.test(practice ?? "")) return "rise";
  if (/비워|한 잔|쉬어|잠들|일찍|느리|조용히/.test(practice ?? "")) return "pause";
  return "steady";
}
