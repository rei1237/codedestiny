// 웹 홈의 언어는 한국어다. 시각 자막과 전체 대체문은 같은 승인 문구를 읽는다.
// 영상은 30초·30fps(900프레임)이며 자막 구간은 프레임 번호로 적는다.
export const film = { seconds: 30, fps: 30, frames: 900 };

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
  // 자막은 최대 두 줄이다. 첫 줄은 장면, 둘째 줄은 서비스가 하는 일이다.
  captions: [
    { from: 12, until: 108, text: "오늘, 마음이 무거웠나요?" },
    { from: 123, until: 273, text: "달이 뜨면, 문이 열려요." },
    { from: 294, until: 399, text: "연이가 기다리고 있었어요." },
    { from: 414, until: 552, text: "사주·타로·자미두수로\n지금 내 흐름을 읽어요." },
    { from: 570, until: 738, text: "세세한 고민은\n영냥이가 들어 줘요." },
    // 마지막 장면은 홈 포스터와 같은 그림이다. 끝까지 남긴다.
    { from: 759, until: 900, text: "어서 와요.\n다음 한 수를 함께 찾아요." },
  ],
};

export const story = [
  opening.captions[0].text,
  "어두운 방에 작은 등불이 켜져요. 빛의 문 너머에서 영냥이가 앞발을 내밀어요.",
  opening.captions[1].text,
  "카드가 은하처럼 흐르는 길 끝에서 연이가 맞아 줘요.",
  opening.captions[2].text,
  opening.captions[3].text,
  "펼쳐진 타로 카드 가운데 한 장이 빛나요. 햇살 드는 방에 연이와 영냥이가 나란히 있어요.",
  opening.captions[4].text,
  opening.captions[5].text,
];

export function captionAt(seconds) {
  const frame = Math.floor(seconds * film.fps + 0.0001);
  return opening.captions.find(({ from, until }) => frame >= from && frame < until)?.text ?? "";
}
