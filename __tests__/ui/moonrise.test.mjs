import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { captionAt, opening, story } from "../../lib/marketing/moonrise-copy.mjs";

const read = file => readFileSync(file, "utf8");
const entry = read("app/components/MoonriseEntry.tsx");
const player = read("app/components/MoonrisePlayer.tsx");

test("14초 원화의 시작·끝 프레임과 글로 읽는 순서를 지킨다", () => {
  const welcome = "어서 와요.\n운이 안 풀리는 날, 다음 한 수를 함께 찾아요.";
  const cues = [[7, 74, "오늘, 마음이 무거웠나요?"], [138, 187, "기다리고 있었어요."], [198, 260, "사주·타로·자미두수"], [270, 335, welcome]];
  for (let frame = 0; frame < 336; frame++) {
    const expected = cues.find(([a, b]) => frame >= a && frame <= b)?.[2] ?? "";
    assert.equal(captionAt(frame / 24), expected, "frame " + frame);
  }
  assert.deepEqual(story.filter(line => cues.some(([, , text]) => text === line)), cues.map(cue => cue[2]));
  assert.equal(opening.enter, "바로 들어가기");
  // 환영 자막은 두 줄을 넘지 않고, 결과를 약속하지 않는다.
  assert.equal(welcome.split("\n").length, 2);
  assert.doesNotMatch(story.join(" "), /보장|반드시|좋아집니다|확실/);
  assert.match(player, /caption\.split\("\\n"\)/);
});

test("웹 홈의 정적 제목·링크를 보존하고 사용자가 눌러야 플레이어와 매체를 가져온다", () => {
  assert.match(read("app/page.js"), /!IS_APP_BUILD && <HomeLandingSections/);
  const landing = read("app/components/HomeLandingSections.tsx");
  // 2026-12-24 포스터 첫 화면: 기록 한 줄(근거 링크) → 포스터 위 오프닝 칩 → H1 → 두 공간 카드.
  assert.match(landing, /trustRecordCopy.href[\s\S]*<MoonriseEntry[\s\S]*<h1 id="webServiceTitle"[\s\S]*<MoonCardDraw/);
  assert.doesNotMatch(landing + entry, /<video|\.mp4|rel="preload"|from "\.\/MoonrisePlayer"/);
  assert.match(entry, /if \(!loading\) return;[\s\S]*import\("\.\/MoonrisePlayer"\)/);
  assert.match(player, /if \(!dialog\.current\?\.open \|\| !started \|\| failed\) return;[\s\S]*player\.src = movie/);
  assert.match(player, /\[muted, setMuted\] = useState\(true\)/);
  assert.match(player, /muted=\{muted\} preload="none"/);
  assert.doesNotMatch(player, /autoPlay|localStorage\.setItem|pushState/);
});

test("기존 건너뛰기·동작 줄이기와 진행 중인 동작을 우선하고 종료할 때 재생을 해제한다", () => {
  for (const contract of ["ENTRY_SKIP_KEY", "prefers-reduced-motion", "saveData", "legacyHomeTarget",
    "isPaidAttemptInProgress", "profileStatus", "auth.isLoggingIn", "dialog[open]", "visibilitychange",
    "pagehide", "onCancel", "onEnded", "onClose", "player.pause()", 'player.removeAttribute("src")',
    "cancelVideoFrameCallback", "clearTimeout", "observer.disconnect()"]) assert.ok(player.includes(contract), contract);
  assert.match(entry, /\.focus\(\{ preventScroll: true \}\)/);
});

test("전용 영상은 모바일 앱 빌드와 독립 검증 양쪽에서 제외한다", () => {
  assert.match(player, /"\/assets\/moonrise\/moonrise-v2\.mp4"/);
  assert.match(read("scripts/build-mobile-app.mjs"), /const WEB_ONLY_ARTIFACTS = \[.*"assets\/moonrise"/);
  assert.match(read("scripts/verify-app-no-portone.mjs"), /for \(const name of \[.*"assets\/moonrise"/);
});
