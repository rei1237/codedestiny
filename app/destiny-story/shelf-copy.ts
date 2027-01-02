// 운명 서사 책장 화면 문구 원문(ko). 작품별 문구는 lib/destiny-story/catalog.mjs 에 있다.
// 시안 단계라 한국어만 쓴다. 화면이 lang="ko" data-cd-no-trans 로 자동 번역을 막는다.
// 다른 언어를 열 때는 app/profile/life/life-copy.ts 처럼 네임스페이스를 만들고 useTPick(ns, "ko") 로 감싼다.
export const SHELF_COPY_KO = {
  kicker: "운명 서사",
  title: "내 명식으로 쓰는 이야기",
  lead: "주인공은 나, 설정은 내 사주예요. 읽고 싶은 이야기의 표지를 눌러 보세요.",
  shelfLabel: "작품 책장",
  guideBy: "안내 {name}",
  openAria: "{title} 표지 펼치기",
  statusComing: "준비 중",
  statusOpen: "지금 읽을 수 있어요",
  openNote: "첫 장면부터 내 명식으로 이야기가 열려요. 읽던 이야기가 있으면 이어서 볼 수 있어요.",
  openCta: "이야기 펴기",
  skip: "바로 보기",
  skipAria: "펼치는 장면을 건너뛰고 작품 소개 보기",
  pageKicker: "당신의 명식으로 쓰는 이야기",
  setting: "설정",
  guide: "안내자",
  stage: "무대",
  synopsis: "줄거리",
  fortune: "운세로 이어지는 곳",
  comingNote: "아직 쓰고 있는 이야기예요. 열리면 이 책장에서 바로 읽을 수 있어요.",
  close: "책장으로 돌아가기",
} as const;

export const fillCopy = (template: string, vars: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, name: string) => vars[name] ?? match);
