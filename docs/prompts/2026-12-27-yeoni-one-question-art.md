# 연이의 한 질문 상담 그림 11장 (2026-12-27)

`/fortune-chat/question/` 화면의 그림이다. 연이가 나오는 네 장은 모두 꽃돼지다(2026-12-27 사용자 결정). 주제 일곱 장에는 사람과 캐릭터가 없다.

- 도구: Codex CLI 내장 image_gen, 품질 high, 한 장씩 순차 실행
- 연이 장면의 참조 순서: 1) `docs/design/character-references/yeoni-profile-v1.png` 2) `D:\CodeDestiny-Build\연이 프로필2.png` 3) `public/images/home/illustrated/yeoni-moon-garden-1280.webp`(색감만)
- 주제 그림의 참조: 색감 참조 한 장
- 원본: `D:\Development\yeoni-garden-art\source\question-<이름>-a<시도>.png`. sha256과 판정은 [그림 원장](../design/yeoni-garden-art.jsonl)에 있다.
- 내보내기: `node scripts/images/build-yeoni-question-art.mjs <원본 폴더>`. 원본 폴더에는 `question-`과 `-a<시도>`를 뺀 이름(`hero-mobile.png` 등)으로 넣는다.

## 공통 문장

연이 장면에는 장면 문장 뒤에 CHARACTER와 STYLE을, 주제 그림에는 STYLE만 붙였다.

```text
CHARACTER: attached images 1 and 2 are the official character reference. Match them exactly. Yeoni, a small chubby pink flower-piglet. Round pink face, short round snout, sparkling dark-brown eyes, a pink lotus flower worn on one side of her head, a purple scarf around her neck, tiny hooves, a warm and kind smile. Keep her proportions, colors and outfit identical to the reference. She is a piglet, never a human girl. Exactly one Yeoni, exactly two arms and two legs with small hooves, no human fingers. No other characters.
```

```text
STYLE: delicate Korean storybook gouache and watercolor illustration with soft paper grain, refined and quiet, premium editorial feel, not childish and not glossy 3D. Palette of warm cream, muted deep rose and champagne gold under gentle moonlight, matching the color mood of the last attached image. Generous empty space, few objects. No text, no letters, no logo, no watermark, no cat, no fish, no sparkle overload. Opaque full-bleed background.
```

주제 그림의 틀(SUBJECT 자리에 아래 문장이 들어간다):

```text
Square still life for a small rounded topic picture, readable at 96 pixels. SUBJECT: … One clear subject, centered, filling about 60 percent of the frame. No people, no animals, no characters.
```

## 그림별 문장

### hero-mobile

- 크기 1024x1536, 채택 2차, 쓰는 곳: 첫 화면 모바일(4:5, y 64부터 1280px 자르기)
- 장면:

```text
FORMAT: tall portrait. SCENE: Yeoni sits by a large round moon window of a quiet Korean tea house, body leaning forward toward the viewer, both front legs stretched out straight ahead, handing one small celadon teacup to the viewer. The cup is clearly away from her chest and mouth, closer to the viewer than her body, as if saying please have some tea. Through the round window: a still lotus pond and a full pale moon. PROPS: only that one teacup and a low wooden table edge. No vase, no teapot, no tray. The purple scarf is plain, with its knot at the center of the chest. COMPOSITION: Yeoni large, centered, whole head and lotus flower visible, all important content between 12 percent and 88 percent of the height so the picture can be cropped to 4:5, calm empty wall above her.
```

### hero-wide

- 크기 1536x1024, 채택 2차, 쓰는 곳: 첫 화면 데스크톱(16:9, 위아래 80px 자르기), 상담 찾기 카드 `public/images/service-introductions/yeoni-one-question-{320,640,960}.webp`(원본 비율)
- 장면:

```text
FORMAT: wide landscape. SCENE: Yeoni sits by a large round moon window of a quiet Korean tea house, body leaning slightly forward toward the viewer, both front hooves stretched out to hand over one small celadon teacup, as if saying please have some tea. Through the round window: a still lotus pond and a full pale moon. PROPS: only that one teacup. No teapot, no kettle, no tray, no other tableware. COMPOSITION: Yeoni and the window on the right half of the frame, whole body from the table edge up visible, the left 45 percent is a calm empty cream wall with only a faint blossom branch shadow, left free for a headline. All important content between 10 percent and 90 percent of the height so the picture can be cropped to 16:9.
```

### wait-letter

- 크기 1024x1024, 채택 1차, 쓰는 곳: 기다림 화면
- 장면:

```text
FORMAT: square. SCENE: at night, Yeoni sits at a low wooden desk under one warm paper lantern and writes a long letter on cream paper with a slim ink brush held in one hoof, eyes looking down at the letter with a gentle focus. On the desk only an open old book and one small teacup. COMPOSITION: three-quarter view, whole head and lotus flower visible, soft dark plum shadow behind her, lots of quiet space. The letter shows only faint illegible ink strokes, no readable writing.
```

### result-letter

- 크기 1536x1024, 채택 1차, 쓰는 곳: 결과 화면 머리
- 장면:

```text
FORMAT: wide landscape 3:2. SCENE: Yeoni gently holds out one sealed cream envelope with a small rose wax seal in both hooves toward the viewer, warm proud smile, moonlit garden softly blurred behind her. COMPOSITION: Yeoni on the right third, waist up, whole head and lotus flower visible, the left half is an empty cream and pale rose sky left free for text.
```

### topic-love

- 크기 1024x1024, 채택 2차, 쓰는 곳: 주제 카드 연애
- SUBJECT:

```text
two separate slender blossoming plum branches crossing each other like a loose X, tied together at the crossing point with one rose silk ribbon knot. Above the knot two flowering tips are visible, below the knot two separate bare stem ends are visible. Exactly two branches.
```

### topic-reunion

- 크기 1024x1024, 채택 1차, 쓰는 곳: 주제 카드 재회
- SUBJECT:

```text
a full moon reflected on still dark-rose water beside a small arched stone bridge.
```

### topic-marriage

- 크기 1024x1024, 채택 1차, 쓰는 곳: 주제 카드 결혼
- SUBJECT:

```text
a pair of small traditional Korean wedding wine cups made from gourd halves, joined by a thin red and blue thread, on a cream cloth.
```

### topic-work

- 크기 1024x1024, 채택 1차, 쓰는 곳: 주제 카드 일·이직
- SUBJECT:

```text
one glowing paper lantern standing where a garden path forks into two.
```

### topic-money

- 크기 1024x1024, 채택 1차, 쓰는 곳: 주제 카드 돈
- SUBJECT:

```text
one embroidered rose silk Korean fortune pouch with three old round brass coins with square holes beside it, coins have no writing.
```

### topic-people

- 크기 1024x1024, 채택 1차, 쓰는 곳: 주제 카드 관계
- SUBJECT:

```text
two celadon teacups facing each other on a low wooden table with a wisp of steam.
```

### topic-self

- 크기 1024x1024, 채택 1차, 쓰는 곳: 주제 카드 나
- SUBJECT:

```text
one round antique hand mirror with a wooden handle lying beside a single open pink lotus, the mirror reflects only soft moonlight.
```
