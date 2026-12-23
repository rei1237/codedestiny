// 마스터 웹툰 v2(계획 L, 2026-12-22 사용자 결정 "정본 유지+보태"·"축소안 20장 먼저").
// 파일럿은 네오 한 명이다. 390px 캡처를 사용자가 승인하기 전에는 운영 화면에 켜지 않는다.
// 표시 전용 레이어: 결제·생성·저장 코드는 이 플래그를 읽지 않는다.

/** 마스터별 운영 스위치. 기본 off. 켤 때는 화면 쪽에서 isExpertCharacterEnabled 와 AND 로 묶는다. */
export const MASTER_WEBTOON_V2 = Object.freeze({ neo: false });

export function isMasterWebtoonEnabled(master, characterEnabled = true) {
  return Boolean(MASTER_WEBTOON_V2[master]) && Boolean(characterEnabled);
}

/** ★ 결정적 컷(2:3). 네오: 손님의 말을 한 칸 뒤로 물려 놓는다 — 손등만 보이고 네오는 작게 웃는다. */
export const MASTER_WEBTOON_KEY_CUTS = Object.freeze({
  neo: Object.freeze({ src: '/images/master-webtoon/neo/key-cut.webp', w: 720, h: 1080, alt: '네오가 쪽지를 손님 쪽으로 한 칸 물려 놓으며 작게 웃는 장면' }),
});
