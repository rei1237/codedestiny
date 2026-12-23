import assert from "node:assert/strict";
import test from "node:test";
import { lockBodyScroll, scrollLockCount, trapTabTarget } from "../../app/components/ds/Sheet/sheet-lock.mjs";

const fakeDocument = (overflow) => ({ body: { style: { overflow } } });

test("스크롤 잠금은 참조 계수다: 두 번 잠그고 한 번 풀면 유지, 두 번 풀면 원래 값", () => {
  const doc = fakeDocument("auto");
  const releaseFirst = lockBodyScroll(doc);
  const releaseSecond = lockBodyScroll(doc);
  assert.equal(doc.body.style.overflow, "hidden");
  assert.equal(scrollLockCount(), 2);

  releaseFirst();
  assert.equal(doc.body.style.overflow, "hidden");
  assert.equal(scrollLockCount(), 1);

  releaseSecond();
  assert.equal(doc.body.style.overflow, "auto");
  assert.equal(scrollLockCount(), 0);
});

test("같은 해제 함수를 두 번 불러도 한 번만 센다", () => {
  const doc = fakeDocument("");
  const releaseFirst = lockBodyScroll(doc);
  const releaseSecond = lockBodyScroll(doc);
  releaseFirst();
  releaseFirst();
  assert.equal(doc.body.style.overflow, "hidden");
  assert.equal(scrollLockCount(), 1);
  releaseSecond();
  assert.equal(doc.body.style.overflow, "");
  assert.equal(scrollLockCount(), 0);
});

test("Tab 은 양 끝에서만 돌려보내고, 범위 밖 포커스는 안으로 들인다", () => {
  const items = ["a", "b", "c"];
  assert.equal(trapTabTarget(items, "c", false), "a");
  assert.equal(trapTabTarget(items, "a", true), "c");
  assert.equal(trapTabTarget(items, "b", false), null);
  assert.equal(trapTabTarget(items, "b", true), null);
  assert.equal(trapTabTarget(items, "panel", false), "a");
  assert.equal(trapTabTarget(items, "panel", true), "c");
  assert.equal(trapTabTarget([], "panel", false), null);
});
