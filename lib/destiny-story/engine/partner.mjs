// 운명 서사 — 상대 인물(작품 팩의 cast)과 타고난 합. 설계: docs/context/destiny-story.md 16장.
// 타고난 합은 기존 궁합 계산(compileDestinyBonds)의 4축 값을 그대로 쓴다. 이야기 속 선택으로 오르내리지 않는다(새 관계 수치를 만들지 않는다).
// 저장하는 것은 { id, name, bonds, total } 뿐이다. 상대의 생년월일시·작가 지시는 팩에만 있고 화면에 내보내지 않는다.
import { compileDestinyBonds } from "../profile/compile.mjs";

export const STORY_PARTNER_PICKS = 3;
// 캐릭터 그림은 설정 시트 한 장이다. 얼굴이 있는 왼쪽 위 구역만 보여 준다(w·h 는 그림 대비 비율, ratio 는 그 구역의 가로세로비).
// 값은 기존 Love Code 화면의 프로필 자르기(app/saju/love-simulation/_components/LoveSimulationEngine.tsx PROFILE_CROP_CONFIG)와 같다.
// 캐릭터 시트에서 얼굴 컷이 차지하는 정사각 구역(그림 폭·높이에 대한 비율).
const DEFAULT_FACE = Object.freeze({ x: 0.06, y: 0.015, w: 0.22, h: 0.293 });

export const storyCast = (pack) => (Array.isArray(pack?.cast) && pack.cast.length ? pack.cast : null);
export const findStoryPartner = (pack, id) => storyCast(pack)?.find((member) => member.id === id) || null;

/** 한 상대와의 타고난 합(저장용). total 은 4축의 평균이고 순서를 매기는 데만 쓴다. */
export function storyPartnerBond(birthInfo, member, { asOf }) {
  const { bonds } = compileDestinyBonds(birthInfo, member.birth, { asOf });
  return { id: member.id, name: member.name, bonds, total: Math.round(bonds.reduce((sum, bond) => sum + bond.value, 0) / bonds.length) };
}

/** 화면에 내보내는 상대 카드. 작가 지시(nature·voice·clash·approach)와 생년월일시는 싣지 않는다. */
export function storyPartnerCard(pack, saved) {
  const member = saved ? findStoryPartner(pack, saved.id) : null;
  if (!member) return null;
  return { id: member.id, name: member.name, type: member.type, line: member.line, art: member.art, face: member.face || DEFAULT_FACE, bonds: saved.bonds, total: saved.total };
}

/** 타고난 합이 높은 순서로 상대 몇 명을 고른다. 같은 값이면 팩에 적힌 순서를 따른다. gender 는 'M'|'F' 로 좁힐 때만 준다. */
export function rankStoryPartners(birthInfo, pack, { asOf, gender = null, limit = STORY_PARTNER_PICKS } = {}) {
  const cast = (storyCast(pack) || []).filter((member) => !gender || member.gender === gender);
  return cast
    .map((member, index) => ({ index, saved: storyPartnerBond(birthInfo, member, { asOf }) }))
    .sort((a, b) => b.saved.total - a.saved.total || a.index - b.index)
    .slice(0, limit)
    .map(({ saved }) => storyPartnerCard(pack, saved));
}
