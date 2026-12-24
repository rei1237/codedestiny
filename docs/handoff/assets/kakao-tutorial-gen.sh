#!/bin/bash
D="${OUT:?set OUT to a scratch png dir}"
B="D:/CodeDestiny-Build"
YEON="$B/연이 프로필1.png"; YN="$B/영냥이 프로필 시트.webp"
YEONI="Yeoni, the pink flower-pig character with a flower on her head from her reference sheet"
NYANG="Yeongnyangi, the small white long-haired chibi wizard cat in a navy hat with a gold crescent from his reference sheet"
CUT="Style: premium minimal Korean webtoon panel for a calm how-to guide. Clean thin line art, very gentle flat shading, warm off-white (#FBF7F1) plain background with generous empty space, muted palette with a single soft yellow accent, no gloss, no sparkles, no clutter, no decorative patterns. Characters match the attached reference sheets EXACTLY (same face, body proportions, colours, outfit), correct number of hands, feet and fingers, relaxed natural pose. One panel with one clear meaning, only the named characters and the one key object appear. ABSOLUTELY NO text, letters, numbers, logos, brand marks, watermarks or speech-bubble writing anywhere in the image."
gen() { id=$1; p=$2; shift 2; args=(); for r in "$@"; do args+=(-i "$r"); done
  [ -f "$D/$id.png" ] && { echo "$id SKIP"; return; }
  for try in 1 2; do
    timeout 420 codex exec -m gpt-6-luna "Use the built-in image_gen tool to generate ONE image, size 1024x1024, quality high. Prompt: $p $CUT Then print the generated image file path." "${args[@]}" -C "$D" -s read-only -c 'model_reasoning_effort="low"' --skip-git-repo-check > "$D/$id.log" 2>&1 </dev/null
    sid=$(grep -o 'session id: [0-9a-f-]*' "$D/$id.log" | head -1 | cut -d' ' -f3)
    f=$(ls /c/Users/user/.codex/generated_images/$sid/*.png 2>/dev/null | head -1)
    [ -n "$f" ] && { cp "$f" "$D/$id.png"; echo "$id OK"; return; }
  done; echo "$id FAIL"; tail -3 "$D/$id.log" | cut -c1-300
}
case "$1" in
1) gen c1 "$YEONI and $NYANG stand side by side facing the viewer, friendly welcome. Yeoni holds one small cream-coloured sealed letter envelope in both hands; Yeongnyangi gently raises one paw in greeting." "$YEON" "$YN";;
2) gen c2 "$NYANG stands in front of a single low wooden shelf holding a few neat cream cards, and picks out ONE card with one paw, looking at it calmly. Only Yeongnyangi and the shelf." "$YN";;
3) gen c3 "$YEONI happily presses one large rounded soft-yellow pill-shaped button with one hand; the button shows only a simple blank dark speech-bubble icon (no writing). Only Yeoni and the button." "$YEON";;
4) gen c4 "$NYANG holds up one plain cream card that shows a single large check mark inside a circle, nodding reassuringly. Only Yeongnyangi and the card." "$YN";;
5) gen c5 "$YEONI holds one smartphone toward the viewer with both hands, smiling; on its screen is a single soft-yellow blank chat bubble with a tiny blank card inside (no writing). $NYANG stands beside her looking at the phone, pleased." "$YEON" "$YN";;
6) gen c6 "$NYANG holds one small golden key in one paw next to a small cream letter envelope with a tiny simple padlock on it; $YEONI stands beside him smiling calmly. Meaning: only the owner can open it." "$YEON" "$YN";;
esac
