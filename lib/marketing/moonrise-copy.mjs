// 웹 홈의 언어는 한국어다. 시각 자막과 전체 대체문은 같은 승인 문구를 읽는다.
export const opening = {
  title: "달이 뜨면, 문이 열립니다",
  enter: "바로 들어가기",
  pause: "일시정지",
  play: "재생",
  mute: "소리 끄기",
  unmute: "소리 켜기",
  close: "닫기",
  error: "영상을 불러오지 못했어요. 홈에서 다시 시도해 주세요.",
  loading: "영상을 불러오고 있어요.",
  captions: [
    { from: 7, until: 75, text: "오늘, 마음이 무거웠나요?" },
    { from: 138, until: 188, text: "기다리고 있었어요." },
    { from: 198, until: 261, text: "사주·타로·자미두수" },
  ],
};

export const story = [
  opening.captions[0].text,
  "수첩에 번진 그림자를 영냥이가 앞발로 걷어 내요. 문이 열리고 연이가 따뜻한 차를 건네요.",
  opening.captions[1].text,
  opening.captions[2].text,
  "세 가지 풀이가 달빛 아래 펼쳐지고, 정원에서 연이와 영냥이가 기다려요.",
];

export function captionAt(seconds) {
  const frame = Math.floor(seconds * 24 + 0.0001);
  return opening.captions.find(({ from, until }) => frame >= from && frame < until)?.text ?? "";
}
