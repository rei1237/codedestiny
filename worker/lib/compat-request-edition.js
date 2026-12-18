// 회당 결제 궁합(점성 시나스트리 2종·자미 궁합)의 문구 판(2026-12-19, docs/handoff/innate-temperament-first-2026-12-17.md 3-2b1).
// 이 상품들은 결과를 저장하지 않고, 같은 requestId 로 다시 부르면(새로고침·결제 복귀) 지금 코드로 다시 그린다.
// 그래서 판을 계정의 구매 기록이 아니라 그 결제 한 건의 requestId 로 정한다. requestId 는 화면이 결제 게이트를 열 때 만든다:
//   compat-archive:<기능>:<Date.now() 36진수 8자리><난수>  (js/saju-engine.js _seNewCompatArchiveRequestId)
// 앞 8자리가 그 결제를 시작한 시각이다. 같은 requestId 는 언제 다시 열어도 같은 판이다.
// 🔴 순수 함수다(DB 없음). 시각을 읽지 못하면 옛 판(1)이다 — 산 사람에게 새 글을 내보내지 않는다.
//    시각을 바꿔 보내도 고를 수 있는 것은 같은 결제로 받을 수 있는 판 둘 중 하나뿐이라 가격·차감·claim 과 무관하다.
import { CURRENT_READING_EDITION, LEGACY_READING_EDITION, decideReadingEdition } from "../../lib/consultation/reading-edition.mjs";

const STAMP = /^[0-9a-z]{8}/;
// 36진수 8자리는 1972~2059년의 밀리초다. 서비스 이전과 하루 넘는 미래는 결제 시각으로 보지 않는다.
const EARLIEST = Date.parse("2020-01-01T00:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;

/** requestId 가 만들어진 시각(ms). 읽지 못하면 null. */
export function compatRequestMintedAt(requestId, now = Date.now()) {
  const text = typeof requestId === "string" ? requestId.trim() : "";
  // 숙요 기본 궁합(3-3)은 'sukuyo-paid:<기능>|<카드>|<Date.now() 36진수><난수>'(js/saju-engine-tarot-sukuyo-quantum.js syNewSukuyoPaymentRequestId).
  // 꼬리가 없는 예전 고정값('sukuyo-paid:<기능>|<카드>')은 시각을 모르는 결제라 옛 판이다.
  const sukuyo = text.startsWith("sukuyo-paid:");
  const parts = text.split("|");
  const tail = sukuyo ? (parts.length >= 3 ? parts[parts.length - 1] : "") : text.slice(text.lastIndexOf(":") + 1);
  if (!(sukuyo || text.startsWith("compat-archive:")) || !STAMP.test(tail)) return null;
  const time = parseInt(tail.slice(0, 8), 36);
  return Number.isFinite(time) && time >= EARLIEST && time <= now + DAY_MS ? time : null;
}

/**
 * 이 요청이 볼 판. requestId 가 없으면 결제와 묶이지 않은 새 계산(무료 공개 계산·토스 계산기)이라 가장 새 판이다.
 * @param {string} requestId
 * @param {{ now?: number }} [options]
 * @returns {number}
 */
export function compatRequestEdition(requestId, { now = Date.now() } = {}) {
  if (typeof requestId !== "string" || !requestId.trim()) return CURRENT_READING_EDITION;
  const minted = compatRequestMintedAt(requestId, now);
  return minted === null ? LEGACY_READING_EDITION : decideReadingEdition([minted]);
}
