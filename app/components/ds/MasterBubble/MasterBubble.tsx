/* eslint-disable @next/next/no-img-element -- 크기가 정해진 정적 WebP. MasterSay 와 같은 방식이다. */
import type { CSSProperties, ReactNode } from "react";
import { getExpertCharacter, getExpertMoodSprite, isExpertCharacterEnabled, type ExpertCharacterKey, type ExpertMood } from "@/src/features/expert-characters";
import styles from "./MasterBubble.module.css";

/** 화자 표정. fear·angry·cry·sad 는 받지 않는다(narrator-webtoon-result-spec). */
export type MasterBubbleExpression = Exclude<ExpertMood, "fear" | "angry" | "cry" | "sad">;

export type MasterBubbleProps = {
  master: ExpertCharacterKey;
  expression?: MasterBubbleExpression;
  side?: "left" | "right";
  /** 말풍선 글. HTML 글자로만 싣는다(이미지에 굽지 않는다). */
  children: ReactNode;
};

/* 캐릭터 id → styles/ds/tokens.css 의 data-cd-master 키. 대응이 없으면 속성을 찍지 않아 금색이 쓰인다. */
const ACCENT_KEY: Partial<Record<ExpertCharacterKey, string>> = { yeoni: "yeoni", yun: "yun", hanbi: "hanbi", musung: "musung" };
const SPRITE_WIDTH = 96;

/** 마스터 말풍선: 표정 그림 + 이름 + 글. 캐릭터가 꺼져 있으면 아무것도 그리지 않는다. */
export default function MasterBubble({ master, expression = "idle", side = "left", children }: MasterBubbleProps) {
  if (!isExpertCharacterEnabled(master)) return null;
  const character = getExpertCharacter(master);
  const sprite = getExpertMoodSprite(master, expression);
  /* 전신 그림을 그대로 줄이면 얼굴이 너무 작아 가는 선이 점처럼 끊긴다. 얼굴 영역이 있으면 그 정사각만 보인다. */
  const crop = character.faceCrop;
  const pct = (px: number) => `${(px / (crop?.size ?? 1)) * 100}%`;
  const cropStyle: CSSProperties | undefined = crop
    ? { width: pct(crop.spriteWidth), maxWidth: "none", height: "auto", marginLeft: pct(-crop.x), marginTop: pct(-crop.y) }
    : undefined;
  const [w, h] = character.spriteAspect.split("/").map((part) => Number(part.trim()));
  return (
    <aside className={styles.root} data-cd-master={ACCENT_KEY[master]} data-side={side} data-fit={character.spriteFit}>
      <span className={styles.frame} style={{ aspectRatio: crop ? "1 / 1" : character.spriteAspect }}>
        <img src={sprite.src} alt="" style={cropStyle} width={SPRITE_WIDTH} height={w && h ? Math.round((SPRITE_WIDTH * h) / w) : SPRITE_WIDTH} loading="lazy" decoding="async" />
      </span>
      <div className={styles.bubble}>
        <span className={styles.name}><span className={styles.dot} aria-hidden="true" />{character.name.ko}</span>
        <div className={styles.text}>{children}</div>
      </div>
    </aside>
  );
}
