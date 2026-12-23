// Sheet 의 순수 로직: 본문 스크롤 잠금(참조 계수)과 포커스 가두기.
// .mjs 인 이유 — __tests__/ui/ds-sheet-lock.test.mjs 가 node --test 로 직접 불러온다.

let lockCount = 0;
let savedOverflow = "";

/**
 * 본문 스크롤을 잠그고, 푸는 함수를 돌려준다. 시트가 겹쳐도 마지막이 풀릴 때만 원래 값으로 돌아간다.
 * 돌려준 함수는 여러 번 불러도 한 번만 센다.
 * @param {{ body: { style: { overflow: string } } }} [doc]
 * @returns {() => void}
 */
export function lockBodyScroll(doc = document) {
  if (lockCount === 0) {
    savedOverflow = doc.body.style.overflow;
    doc.body.style.overflow = "hidden";
  }
  lockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount -= 1;
    if (lockCount === 0) {
      doc.body.style.overflow = savedOverflow;
      savedOverflow = "";
    }
  };
}

let navHideCount = 0;

/**
 * 전역 하단 내비를 숨기고(기존 body.cd-mobile-nav-hidden 계약), 되돌리는 함수를 돌려준다.
 * 화면 하단을 차지하는 막대(ChapterNav)가 내비와 겹치지 않게 한다. 참조 계수라 여럿이 써도 마지막에만 풀린다.
 * @param {{ body: { classList: { add(name: string): void, remove(name: string): void } } }} [doc]
 * @returns {() => void}
 */
export function hideGlobalNav(doc = document) {
  if (navHideCount === 0) doc.body.classList.add("cd-mobile-nav-hidden");
  navHideCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    navHideCount -= 1;
    if (navHideCount === 0) doc.body.classList.remove("cd-mobile-nav-hidden");
  };
}

/** @returns {number} 지금 걸려 있는 잠금 수. */
export function scrollLockCount() {
  return lockCount;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * 컨테이너 안에서 Tab 으로 닿는, 화면에 보이는 요소.
 * @param {HTMLElement} container
 * @returns {HTMLElement[]}
 */
export function focusableIn(container) {
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter((element) => element.getClientRects().length > 0);
}

/**
 * Tab 을 눌렀을 때 대신 포커스할 요소. 브라우저 기본 이동에 맡겨도 되면 null.
 * @template T
 * @param {readonly T[]} items 가둘 범위의 포커스 가능 요소(문서 순서)
 * @param {unknown} active 지금 포커스된 요소
 * @param {boolean} shiftKey
 * @returns {T | null}
 */
export function trapTabTarget(items, active, shiftKey) {
  if (!items.length) return null;
  const first = items[0];
  const last = items[items.length - 1];
  if (!items.includes(/** @type {T} */ (active))) return shiftKey ? last : first;
  if (shiftKey && active === first) return last;
  if (!shiftKey && active === last) return first;
  return null;
}
