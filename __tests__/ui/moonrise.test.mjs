import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { captionAt, film, opening, story } from "../../lib/marketing/moonrise-copy.mjs";

const read = file => readFileSync(file, "utf8");
const entry = read("app/components/MoonriseEntry.tsx");
const player = read("app/components/MoonrisePlayer.tsx");

test("30초 소개 영상의 자막 시작·끝 프레임과 글로 읽는 순서를 지킨다", () => {
  const welcome = "어서 와요.\n다음 한 수를 함께 찾아요.";
  const cues = [[12, 107, "오늘, 마음이 무거웠나요?"], [123, 272, "달이 뜨면, 문이 열려요."], [294, 398, "연이가 기다리고 있었어요."],
    [414, 551, "사주·타로·자미두수로\n지금 내 흐름을 읽어요."], [570, 737, "세세한 고민은\n영냥이가 들어 줘요."], [759, 899, welcome]];
  assert.deepEqual(film, { seconds: 30, fps: 30, frames: 900 });
  for (let frame = 0; frame < film.frames; frame++) {
    const expected = cues.find(([a, b]) => frame >= a && frame <= b)?.[2] ?? "";
    assert.equal(captionAt(frame / film.fps), expected, "frame " + frame);
  }
  assert.deepEqual(story.filter(line => cues.some(([, , text]) => text === line)), cues.map(cue => cue[2]));
  assert.equal(opening.enter, "바로 들어가기");
  // 자막은 두 줄을 넘지 않고, 결과를 약속하지 않는다.
  for (const [, , text] of cues) assert.ok(text.split("\n").length <= 2, text);
  assert.doesNotMatch(story.join(" "), /보장|반드시|좋아집니다|확실/);
  assert.match(player, /caption\.split\("\\n"\)/);
});

test("웹 홈에서 티저와 별개로 30초 본편은 사용자가 눌러야 불러온다", () => {
  assert.match(read("app/page.js"), /!IS_APP_BUILD && <HomeLandingSections/);
  const landing = read("app/components/HomeLandingSections.tsx");
  assert.match(landing, /id="home-cards"[\s\S]*<h1 id="webServiceTitle"[\s\S]*<MoonCardDraw[\s\S]*trustRecordCopy.href[\s\S]*<MasterForms[\s\S]*id="home-picks"[\s\S]*\{recommendations\}[\s\S]*<MoonriseEntry/);
  assert.doesNotMatch(landing, /QuestionShelfMount|renderQuestionShelf/);
  assert.match(landing, /questions=\{conceptEntries\(koConcept\)\}/);
  assert.match(entry, /<HomeTeaser suspended=/);
  assert.doesNotMatch(landing + entry, /<video|\.mp4|rel="preload"|from "\.\/MoonrisePlayer"/);
  assert.match(entry, /if \(!loading\) return;[\s\S]*import\("\.\/MoonrisePlayer"\)/);
  assert.match(player, /if \(!dialog\.current\?\.open \|\| !started \|\| failed\) return;[\s\S]*player\.src = movie/);
  assert.match(player, /\[muted, setMuted\] = useState\(true\)/);
  assert.match(player, /muted=\{muted\} preload="none"/);
  assert.doesNotMatch(player, /autoPlay|localStorage\.setItem|pushState/);
});

test("짧은 티저는 보일 때만 음소거로 재생하고 저데이터·동작 줄이기·일시정지를 존중한다", () => {
  const teaser = read("app/components/HomeTeaser.tsx");
  assert.match(teaser, /muted playsInline loop preload="none"/);
  for (const part of ["ENTRY_SKIP_KEY", "prefers-reduced-motion", "saveData", "IntersectionObserver",
    "document.hidden", "visibilitychange", "pagehide", "film.pause()", "film.muted = true", "미리보기 일시정지", "미리보기 재생"]) {
    assert.ok(teaser.includes(part), part);
  }
  assert.match(teaser, /if \(!visible[\s\S]+return pause\(\);[\s\S]*film.src = "[^"]*moon-letter/);
});

test("기존 건너뛰기·동작 줄이기와 진행 중인 동작을 우선하고 종료할 때 재생을 해제한다", () => {
  for (const contract of ["ENTRY_SKIP_KEY", "prefers-reduced-motion", "saveData", "legacyHomeTarget",
    "isPaidAttemptInProgress", "profileStatus", "auth.isLoggingIn", "dialog[open]", "visibilitychange",
    "pagehide", "onCancel", "onEnded", "onClose", "player.pause()", 'player.removeAttribute("src")',
    "cancelVideoFrameCallback", "clearTimeout", "observer.disconnect()"]) assert.ok(player.includes(contract), contract);
  assert.match(entry, /\.focus\(\{ preventScroll: true \}\)/);
});

test("전용 영상은 모바일 앱 빌드와 독립 검증 양쪽에서 제외한다", () => {
  // 세로 4:5 와 가로 16:9 두 벌이며, 화면 방향으로 하나만 받는다.
  for (const kind of ["tall", "wide"]) {
    assert.ok(player.includes(`"/assets/moonrise/moonrise-v3-${kind}.mp4"`), kind);
    assert.ok(existsSync(`public/assets/moonrise/moonrise-v3-${kind}.mp4`), kind);
  }
  assert.match(player, /matchMedia\(portrait\)\.matches \? movies\.tall : movies\.wide/);
  assert.match(read("scripts/build-mobile-app.mjs"), /const WEB_ONLY_ARTIFACTS = \[.*"assets\/moonrise"/);
  assert.match(read("scripts/verify-app-no-portone.mjs"), /for \(const name of \[.*"assets\/moonrise"/);
});
