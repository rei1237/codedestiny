// 판별·상품별 문구 규칙. 새 판은 EDITION_COPY 에 한 칸을 더하고(예: 3: Object.freeze({ ... })), 고치는 상품만 적는다 —
// 그 판에 없는 상품은 바로 아래 판의 규칙을 쓰고, 어느 판에도 없는 상품은 모두에게 옛 글 그대로 나간다.
// 🔴 이미 배포한 판의 규칙은 고치지 않는다. 그 판을 산 사람이 다시 열 때 글이 바뀐다.
// 형식은 worker/lib/reading-edition-copy.js 머리말 참고. 유료 본문이므로 브라우저 파일로 옮기지 않는다.
// 🔴 점수가 해시·난수에서 나오는 상품(sukyo_yearly_fortune_unlock, sukuyo-past-life-reading, sukuyo-relationship-encyclopedia,
//    sukuyo-nature-deep-dive, rpt_energyCoordCard)은 넣지 않는다. 근거가 없는 점수에 확신하는 문장을 입히게 된다.
import { SAJU_COPY } from "./reading-edition-rules-saju.js";
import { PALACE_COPY } from "./reading-edition-rules-palace.js";
import { SKY_COPY } from "./reading-edition-rules-sky.js";
import { WEB_COPY } from "./reading-edition-rules-web.js";
import { GUARDIAN_4 } from "./reading-edition-rules-guardian.js";

export const EDITION_COPY = Object.freeze({
  2: Object.freeze({ ...SAJU_COPY, ...PALACE_COPY, ...SKY_COPY, ...WEB_COPY }),
  // 4판(고정 판정 판): 수호령 자기소개·수호력·운용법·그림자를 그 사람의 대표 성향으로(3-1b).
  4: Object.freeze({ "saju-guardian-unlock": GUARDIAN_4 }),
});
