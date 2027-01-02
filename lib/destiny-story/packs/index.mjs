// 운명 서사 작품 팩 목록. 팩이 있는 작품만 이야기를 시작할 수 있다.
import { MOONLIT_GUARDIAN_PACK } from "./moonlit-guardian.mjs";
import { FLOWER_LOVE_CLASS_PACK } from "./flower-love-class.mjs";

export const STORY_PACKS = Object.freeze({ [MOONLIT_GUARDIAN_PACK.key]: MOONLIT_GUARDIAN_PACK, [FLOWER_LOVE_CLASS_PACK.key]: FLOWER_LOVE_CLASS_PACK });
export const getStoryPack = (key) => (Object.hasOwn(STORY_PACKS, key) ? STORY_PACKS[key] : null);
