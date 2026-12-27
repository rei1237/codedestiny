# 홈 격자 카드 그림 3장 · 생성 재개 준비물 (2026-12-25)

대상은 `/ggulggul/` 격자의 "내 사주 풀이"(saju-reading), "고민 하나 사주로 물어보기"(saju-question), "두 사람 궁합"(compatibility)이다. codex 사용 한도 초과로 2026-12-27 06:55 이후에 다시 실행한다. 그때까지는 `lib/catalog/render-flow-v2-home.mjs` 의 `CARD_ART` 가 기존 service-introductions 장면 그림(yeongnyangi-saju · yeongnyangi-fusion-saju-ziwei · tea-saju-compat)을 가리킨다.

참조 그림(`ref/`)은 스크래치에만 있었다. 다시 만들 때는 공식 캐릭터 시트(영냥이·연이 전신)와 같은 화풍의 기존 그림(`public/images/service-introductions/yeongnyangi-saju.webp`, `fortune-tea-house.webp`)을 PNG 로 바꿔 넣는다. `S` 는 작업 폴더로 바꾼다. 한 장씩 순차 실행하고, 시트와 얼굴·체형·손발·꼬리 수를 대조한다. 두 번 연속 다르면 멈추고 묻는다.

## lib.sh

```bash
#!/bin/bash
S=D:/Development/Temp/claude/s/115908720109/scratchpad/cards
YN_CHAR="Main character — Yeongnyangi, the chibi wizard cat from the attached character sheet (keep this design identical): a small fluffy cat about two and a half heads tall with long pure-white fur drawn as soft pointed tufts with cool lilac-gray shading, big flared cheek ruffs, large upright triangular ears with salmon-pink insides, one huge bushy white plume tail (exactly one tail). Large almond eyes under heavy half-lowered lids with a thick dark lash line, a sleepy, deadpan, slightly haughty look; irises graded from deep indigo-violet at the top to honey gold at the bottom. Tiny pink nose, small inverted-V mouth, pink paw pads. Outfit: a soft slouchy near-black navy wizard hat with a gold crescent moon and small gold stars on it, the floppy tip ending in a gold tassel, violet lining; a short near-black navy cape with gold trim, scattered gold stars and violet lining, open at the front to show the white chest; a black choker with one round indigo-violet orb in a gold bezel. No name tag, no fish charm, no other accessories. Exactly four legs: two front paws and two hind paws, no extra paws."
STYLE="Style: match the attached finished service illustration exactly — an ornate, luminous semi-realistic anime digital painting with fine clean line work, rich painterly detail, soft warm lighting with gentle glow, the same rendering quality and finish, so this new picture looks like part of the same set. Horizontal 3:2 artwork filling the whole canvas edge to edge, no border or frame. A medium shot: the character and the one key object are large and centred so both still read clearly when the picture is shrunk to a 320-pixel-wide thumbnail. One scene with one clear meaning; keep the setting calm and uncluttered with some quiet empty space, few props, no excessive sparkle or gloss."
NOTEXT="Strictly no text of any kind anywhere: no letters, words, Korean, Chinese characters, numbers, runes, writing-like symbols, labels, signatures, watermarks or logos; any paper, scroll or tag shows only abstract ornamental patterns or blank surfaces."
gen() { # id prompt refs...
  id=$1; p=$2; shift 2; args=(); for r in "$@"; do args+=(-i "$r"); done
  timeout 420 codex exec -m gpt-6-luna "Use the built-in image_gen tool to generate ONE image, size 1536x1024, quality high. Prompt: $p Then print the generated image file path." "${args[@]}" -C "$S" -s read-only -c 'model_reasoning_effort="low"' --skip-git-repo-check > "$S/$id.log" 2>&1 </dev/null
  echo "exit $?"
  sid=$(grep -o 'session id: [0-9a-f-]*' "$S/$id.log" | head -1 | cut -d' ' -f3)
  f=$(ls ~/.codex/generated_images/$sid/*.png 2>/dev/null | head -1)
  [ -n "$f" ] && { cp "$f" "$S/$id.png"; echo "$id OK $sid"; } || { echo "$id FAIL"; tail -15 "$S/$id.log"; }
  printf '%s\n' "$p" > "$S/$id.prompt.txt"
}

```

## g1.sh

```bash
. D:/Development/Temp/claude/s/115908720109/scratchpad/cards/lib.sh
gen saju-reading-a1 "$STYLE

$YN_CHAR

Scene — Reading the whole birth chart. A quiet study at night with deep navy and indigo walls and one arched window showing a starry sky and a thin crescent moon. Yeongnyangi sits upright behind a dark wooden desk, seen from the front at a slight three-quarter angle, head tilted down, calmly studying a long paper scroll unrolled wide across the desk in front of it. Both front paws rest on the two ends of the scroll, holding it open. On the scroll are four tall vertical columns side by side, each column made only of abstract ornamental motifs — a small leaf, a flame, a mountain, a wave, a star, simple geometric seals — softly glowing in pale gold; no writing. One small brass candle lamp stands at the far side of the desk. Nothing else on the desk. Cool moonlit navy-and-gold colour mood, calm and assured: the cat is reading a person's whole nature. No humans, no other animals.

$NOTEXT" "$S/ref/yn-sheet-full.png" "$S/ref/style-yeongnyangi-saju.png"

```

## g2.sh

```bash
. D:/Development/Temp/claude/s/115908720109/scratchpad/cards/lib.sh
gen saju-question-a1 "$STYLE

$YN_CHAR

Scene — One question, one answer. A small warm wooden consultation nook in the evening, plain amber-brown plaster wall behind, no window. Yeongnyangi sits on a round cushion at a low wooden table, seen in three-quarter view from the left side, leaning slightly forward. With one raised front paw it holds up a single small folded slip of cream paper, a note folded in half, and tilts its head to examine it with narrowed, attentive eyes. A single paper lantern hangs above and a little to the side, casting a warm amber pool of light on the folded note and the table. The other front paw rests on the table. The table is otherwise empty. Warm amber and honey colour mood with soft brown shadows, intimate and focused: one small worry is being looked at carefully. The fur stays white with only a warm rim of light. No humans, no hands, no other animals.

$NOTEXT" "$S/ref/yn-sheet-full.png" "$S/ref/style-yeongnyangi-saju.png"

```

## g3.sh

```bash
. D:/Development/Temp/claude/s/115908720109/scratchpad/cards/lib.sh
gen saju-compatibility-a1 "$STYLE

Main character — Yeoni, the young woman from the attached character sheet (same face, same hair): very long, wavy rose-pink hair with a pink flower hair ornament on one side, soft brown-rose eyes, gentle smile that starts in the eyes. She wears the same soft cream-and-pink floral robe as in the attached finished illustration. Correct anatomy: exactly two arms, two hands with five fingers each.

Scene — How two people fit together. Yeoni sits alone at a wooden tea table in a calm, softly lit tea room with a plain paper-screen wall behind her. She is seen from the front, waist up, looking down with quiet interest at the table. On the table in front of her lie two small plain wooden tablets, one pale and one dark, joined by a single loose red thread; with the fingertips of both hands she gently slides the two tablets toward each other so their edges almost touch. The tablets carry only a simple carved crescent on one and a simple carved sun circle on the other. Nothing else on the table except one small teacup at the far edge. Soft warm daylight, muted rose, cream and wood colours, generous empty space. Only one person in the picture: no couple, no guests, no other people, no animals, no cat, no pig. No heart shapes.

$NOTEXT" "$S/ref/yeoni-sheet-full.png" "$S/ref/style-fortune-tea-house.png"

```

## towebp.cjs

`node towebp.cjs <워크트리> <png> <slug>` 로 `public/images/service-introductions/<slug>{,-960,-640,-320}.webp` 를 만든다. slug 는 `saju-reading-card`, `saju-question-card`, `saju-compatibility-card`. 그 뒤 `CARD_ART` 경로를 `-320.webp` 로 바꾸고 `npm run sync:public` 을 실행한다.

```js
// usage: node towebp.cjs <worktree> <png> <slug>
const [W,src,slug]=process.argv.slice(2);const sharp=require(W+'/node_modules/sharp');const fs=require('fs');
const out=W+'/public/images/service-introductions/';
async function enc(w,h,max,name){for(let q=84;q>=40;q-=4){const b=await sharp(src).resize(w,h,{fit:'cover',kernel:'lanczos3'}).webp({quality:q,effort:6}).toBuffer();if(b.length<=max||q<=40){fs.writeFileSync(out+name,b);console.log(name,q,b.length);return;}}}
(async()=>{await enc(1536,1024,470000,slug+'.webp');await enc(960,640,200000,slug+'-960.webp');await enc(640,427,105000,slug+'-640.webp');await enc(320,213,35000,slug+'-320.webp');})();

```

## 2026-12-27 최종 생성 프롬프트 (4장)

내장 imagegen으로 1536×1024를 한 장씩 생성했다. 공식 이름과 일치하는 Library 원본을 사용했다(영냥이 WebP 3개, 연이 WebP 9개, 네오 PNG 8개가 각 그룹 내 SHA-256 동일). D: PC 오프라인으로 D: 원본 해시 비교는 미검증. 화풍 3개는 현재 Git blob과 동일하다. 각 그림은 첫 시도에서 시트와 320px 검수 통과. 원래 그림은 삭제하지 않았다.

### 1 내 사주 풀이

```text
Create one horizontal 1536×1024 high-quality image. Reference image 1 is the original character sheet; reference image 2 is the finished service illustration style.

Style: match the attached finished service illustration exactly — an ornate, luminous semi-realistic anime digital painting with fine clean line work, rich painterly detail, soft warm lighting with gentle glow, the same rendering quality and finish, so this new picture looks like part of the same set. Horizontal 3:2 artwork filling the whole canvas edge to edge, no border or frame. A medium shot: the character and the one key object are large and centred so both still read clearly when the picture is shrunk to a 320-pixel-wide thumbnail. One scene with one clear meaning; keep the setting calm and uncluttered with some quiet empty space, few props, no excessive sparkle or gloss.

Main character — Yeongnyangi, the chibi wizard cat from the attached character sheet (keep this design identical): a small fluffy cat about two and a half heads tall with long pure-white fur drawn as soft pointed tufts with cool lilac-gray shading, big flared cheek ruffs, large upright triangular ears with salmon-pink insides, one huge bushy white plume tail (exactly one tail). Large almond eyes under heavy half-lowered lids with a thick dark lash line, a sleepy, deadpan, slightly haughty look; irises graded from deep indigo-violet at the top to honey gold at the bottom. Tiny pink nose, small inverted-V mouth, pink paw pads. Outfit: a soft slouchy near-black navy wizard hat with a gold crescent moon and small gold stars on it, the floppy tip ending in a gold tassel, violet lining; a short near-black navy cape with gold trim, scattered gold stars and violet lining, open at the front to show the white chest; a black choker with one round indigo-violet orb in a gold bezel. No name tag, no fish charm, no other accessories. Exactly four legs: two front paws and two hind paws, no extra paws.

Scene — Reading the whole birth chart. A quiet study at night with deep navy and indigo walls and one arched window showing a starry sky and a thin crescent moon. Yeongnyangi sits upright behind a dark wooden desk, seen from the front at a slight three-quarter angle, head tilted down, calmly studying a long paper scroll unrolled wide across the desk in front of it. Both front paws rest on the two ends of the scroll, holding it open. On the scroll are four tall vertical columns side by side, each column made only of abstract ornamental motifs — a small leaf, a flame, a mountain, a wave, a star, simple geometric seals — softly glowing in pale gold; no writing. One small brass candle lamp stands at the far side of the desk. Nothing else on the desk. Cool moonlit navy-and-gold colour mood, calm and assured: the cat is reading a person's whole nature. No humans, no other animals.

Strictly no text of any kind anywhere: no letters, words, Korean, Chinese characters, numbers, runes, writing-like symbols, labels, signatures, watermarks or logos; any paper, scroll or tag shows only abstract ornamental patterns or blank surfaces.
```

### 2 고민 하나 사주로 물어보기

```text
Create one horizontal 1536×1024 high-quality image. Reference image 1 is the original character sheet; reference image 2 is the finished service illustration style.

Style: match the attached finished service illustration exactly — an ornate, luminous semi-realistic anime digital painting with fine clean line work, rich painterly detail, soft warm lighting with gentle glow, the same rendering quality and finish, so this new picture looks like part of the same set. Horizontal 3:2 artwork filling the whole canvas edge to edge, no border or frame. A medium shot: the character and the one key object are large and centred so both still read clearly when the picture is shrunk to a 320-pixel-wide thumbnail. One scene with one clear meaning; keep the setting calm and uncluttered with some quiet empty space, few props, no excessive sparkle or gloss.

Main character — Yeongnyangi, the chibi wizard cat from the attached character sheet (keep this design identical): a small fluffy cat about two and a half heads tall with long pure-white fur drawn as soft pointed tufts with cool lilac-gray shading, big flared cheek ruffs, large upright triangular ears with salmon-pink insides, one huge bushy white plume tail (exactly one tail). Large almond eyes under heavy half-lowered lids with a thick dark lash line, a sleepy, deadpan, slightly haughty look; irises graded from deep indigo-violet at the top to honey gold at the bottom. Tiny pink nose, small inverted-V mouth, pink paw pads. Outfit: a soft slouchy near-black navy wizard hat with a gold crescent moon and small gold stars on it, the floppy tip ending in a gold tassel, violet lining; a short near-black navy cape with gold trim, scattered gold stars and violet lining, open at the front to show the white chest; a black choker with one round indigo-violet orb in a gold bezel. No name tag, no fish charm, no other accessories. Exactly four legs: two front paws and two hind paws, no extra paws.

Scene — One question, one answer. A small warm wooden consultation nook in the evening, plain amber-brown plaster wall behind, no window. Yeongnyangi sits on a round cushion at a low wooden table, seen in three-quarter view from the left side, leaning slightly forward. With one raised front paw it holds up a single small folded slip of cream paper, a note folded in half, and tilts its head to examine it with narrowed, attentive eyes. A single paper lantern hangs above and a little to the side, casting a warm amber pool of light on the folded note and the table. The other front paw rests on the table. The table is otherwise empty. Warm amber and honey colour mood with soft brown shadows, intimate and focused: one small worry is being looked at carefully. The fur stays white with only a warm rim of light. No humans, no hands, no other animals.

Strictly no text of any kind anywhere: no letters, words, Korean, Chinese characters, numbers, runes, writing-like symbols, labels, signatures, watermarks or logos; any paper, scroll or tag shows only abstract ornamental patterns or blank surfaces.
```

### 3 두 사람 궁합

```text
Create one horizontal 1536×1024 high-quality image. Reference image 1 is the original character sheet; reference image 2 is the finished service illustration style.

Style: match the attached finished service illustration exactly — an ornate, luminous semi-realistic anime digital painting with fine clean line work, rich painterly detail, soft warm lighting with gentle glow, the same rendering quality and finish, so this new picture looks like part of the same set. Horizontal 3:2 artwork filling the whole canvas edge to edge, no border or frame. A medium shot: the character and the one key object are large and centred so both still read clearly when the picture is shrunk to a 320-pixel-wide thumbnail. One scene with one clear meaning; keep the setting calm and uncluttered with some quiet empty space, few props, no excessive sparkle or gloss.

Main character — Yeoni, the young woman from the attached character sheet (same face, same hair): very long, wavy rose-pink hair with a pink flower hair ornament on one side, soft brown-rose eyes, gentle smile that starts in the eyes. She wears the same soft cream-and-pink floral robe as in the attached finished illustration. Correct anatomy: exactly two arms, two hands with five fingers each.

Scene — How two people fit together. Yeoni sits alone at a wooden tea table in a calm, softly lit tea room with a plain paper-screen wall behind her. She is seen from the front, waist up, looking down with quiet interest at the table. On the table in front of her lie two small plain wooden tablets, one pale and one dark, joined by a single loose red thread; with the fingertips of both hands she gently slides the two tablets toward each other so their edges almost touch. The tablets carry only a simple carved crescent on one and a simple carved sun circle on the other. Nothing else on the table except one small teacup at the far edge. Soft warm daylight, muted rose, cream and wood colours, generous empty space. Only one person in the picture: no couple, no guests, no other people, no animals, no cat, no pig. No heart shapes.

Strictly no text of any kind anywhere: no letters, words, Korean, Chinese characters, numbers, runes, writing-like symbols, labels, signatures, watermarks or logos; any paper, scroll or tag shows only abstract ornamental patterns or blank surfaces.
```

### 4 네오 읽기

```text
Create one horizontal 1536×1024 high-quality image. Reference image 1 is the original character sheet; reference image 2 is the finished companion illustration style and same outfit for the Neo reading cut.

Style: match the attached finished service illustration exactly — an ornate, luminous semi-realistic anime digital painting with fine clean line work, rich painterly detail, soft warm lighting with gentle glow, the same rendering quality and finish, so this new picture looks like part of the same set. Horizontal 3:2 artwork filling the whole canvas edge to edge, no border or frame. A medium shot: the character and the one key object are large and centred so both still read clearly when the picture is shrunk to a 320-pixel-wide thumbnail. One scene with one clear meaning; keep the setting calm and uncluttered with some quiet empty space, few props, no excessive sparkle or gloss.

Main character — Neo in human form, the man from the attached character sheet (same face, same hair, same outfit): silver hair and blue eyes, calm and composed. Correct anatomy: exactly two arms, two hands with five fingers each.

Scene — Reading the finished result at an unhurried pace. Neo sits alone at a dark wooden desk in a quiet study, seen from the front at a slight three-quarter angle, waist up. He holds one open bound booklet in both hands and reads it with a relaxed, attentive look, head tilted slightly down. One cup of tea stands at the far edge of the desk. Nothing else on the desk. Soft warm lamp light from one side, deep navy and warm wood colours, generous empty space. The pages show only faint abstract ornamental lines. Only one person in the picture: no other people, no animals, no lion, no cat, no pig.

Strictly no text of any kind anywhere: no letters, words, Korean, Chinese characters, numbers, runes, writing-like symbols, labels, signatures, watermarks or logos; any paper, scroll or tag shows only abstract ornamental patterns or blank surfaces.
```
