// 마스터 웹툰 v2(계획 L, 2026-12-22 사용자 결정 "정본 유지+보태"·"축소안 20장 먼저").
// 파일럿은 네오 한 명이었다(12-23 승인 뒤 다섯 마스터로 확장). 2026-12-23 사용자 승인("나머지도 모두 승인할테니까 진행시켜줘")으로 네오를 켠다.
// 표시 전용 레이어: 결제·생성·저장 코드는 이 플래그를 읽지 않는다.

/** 마스터별 운영 스위치. 기본 off. 켤 때는 화면 쪽에서 isExpertCharacterEnabled 와 AND 로 묶는다. */
export const MASTER_WEBTOON_V2 = Object.freeze({ neo: true, yeoni: true, hanbi: true, yun: true, musung: true });

export function isMasterWebtoonEnabled(master, characterEnabled = true) {
  return Boolean(MASTER_WEBTOON_V2[master]) && Boolean(characterEnabled);
}

/** ★ 결정적 컷(2:3). 네오: 손님의 말을 한 칸 뒤로 물려 놓는다 — 손등만 보이고 네오는 작게 웃는다. */
export const MASTER_WEBTOON_KEY_CUTS = Object.freeze({
  neo: Object.freeze({ src: '/images/master-webtoon/neo/key-cut.webp', w: 720, h: 1080, alt: '네오가 쪽지를 손님 쪽으로 한 칸 물려 놓으며 작게 웃는 장면' }),
  yeoni: Object.freeze({ src: '/images/master-webtoon/yeoni/key-cut.webp', w: 720, h: 1080, alt: '연이가 꽃정원 찻방에서 접힌 편지를 두 손으로 건네며 웃는 장면' }),
  hanbi: Object.freeze({ src: '/images/master-webtoon/hanbi/key-cut.webp', w: 720, h: 1080, alt: '서한비가 돌다리 위에서 장부의 붉은 실 한 가닥을 손님 손에 놓아 주는 장면' }),
  yun: Object.freeze({ src: '/images/master-webtoon/yun/key-cut.webp', w: 720, h: 1080, alt: '윤달이 밤하늘의 차오르는 초승달을 향해 부채를 펼치는 장면' }),
  musung: Object.freeze({ src: '/images/master-webtoon/musung/key-cut.webp', w: 720, h: 1080, alt: '무성이 눈을 뜨자 깃털 세 개가 회색에서 금빛으로 바뀌는 장면' }),
});
