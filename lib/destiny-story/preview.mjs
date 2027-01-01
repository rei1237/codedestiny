// 운명 서사 — "내 팔자 이야기" 미리보기(읽기 전용). 설계: docs/context/destiny-story.md 11.3.
// 출생 정보 하나로 운명 프로필을 만들고 힐링 해설과 작품별 초점만 돌려준다. DB·LLM·난수·현재 시각을 쓰지 않는다(asOf 는 호출자).
// 프로필 전체(명식·근거 원자료)는 내보내지 않는다. 화면이 쓰는 것만 고른다.
import { compileDestinyProfile } from "./profile/compile.mjs";
import { buildDestinyReading } from "./reading/healing.mjs";
import { DESTINY_STORY_WORKS } from "./catalog.mjs";

export const DESTINY_STORY_PREVIEW_VERSION = "destiny-story-preview-v1";

export function buildDestinyStoryPreview(birthInfo, { asOf } = {}) {
  const profile = compileDestinyProfile(birthInfo, { asOf });
  const reading = { ...buildDestinyReading(profile) };
  delete reading.focus;
  return {
    version: DESTINY_STORY_PREVIEW_VERSION,
    reading,
    stats: profile.stats.map(({ key, base, growth }) => ({ key, base, growth })),
    works: DESTINY_STORY_WORKS.map((work) => ({ key: work.key, focus: buildDestinyReading(profile, { workKey: work.key }).focus })),
  };
}
