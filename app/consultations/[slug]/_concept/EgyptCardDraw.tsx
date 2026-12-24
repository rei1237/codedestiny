"use client";

// 이집트 신탁의 카드 뽑기. 뒤집힌 열두 장에서 자리 순서대로 한 장씩 세 장을 고른다.
// 고른 카드는 바로 그 자리에 놓이고 다시 뽑지 않는다(서버도 받은 세 장을 그대로 근거로 쓴다).
import { useEffect, useState } from "react";
import { EGYPT_DECK, EGYPT_POSITIONS } from "@/lib/concept-consult/egypt-deck.mjs";
import type { ConceptCard } from "./concept-api";
import type { ConceptText } from "./concept-text";
import styles from "./concept.module.css";

type Card = { id: string; name: string; role: string };
type Position = { id: string; name: string };
const DECK = EGYPT_DECK as readonly Card[];
const POSITIONS = EGYPT_POSITIONS as readonly Position[];

function shuffled(ids: string[]) {
  const picks = window.crypto.getRandomValues(new Uint32Array(ids.length));
  for (let i = ids.length - 1; i > 0; i--) {
    const j = picks[i] % (i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

type Props = { value: ConceptCard[]; onChange(next: ConceptCard[]): void; t: ConceptText; prefix: string; error?: string };

export default function EgyptCardDraw({ value, onChange, t, prefix, error }: Props) {
  // 섞는 일은 화면이 뜬 뒤에 한다. 서버가 먼저 그린 화면과 순서가 달라지지 않게 처음에는 비워 둔다.
  const [order, setOrder] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  useEffect(() => { setOrder(shuffled(DECK.map((card) => card.id))); }, []);

  const cardName = (card: Card) => t(`${prefix}.card.${card.id}`) || card.name;
  const positionName = (position: Position) => t(`${prefix}.pos.${position.id}`) || position.name;
  const next = POSITIONS[value.length];
  const pick = (card: Card) => {
    if (!next || value.some((drawn) => drawn.id === card.id)) return;
    onChange([...value, { position: next.id, id: card.id }]);
    setSaid(t("concept.ui.cardPicked", { position: positionName(next), card: cardName(card) }));
  };

  return (
    <div className={styles.draw}>
      <ol className={styles.slots}>
        {POSITIONS.map((position) => {
          const drawn = value.find((card) => card.position === position.id);
          const card = drawn ? DECK.find((item) => item.id === drawn.id) : null;
          return (
            <li key={position.id} className={styles.slot} data-filled={card ? "" : undefined}>
              <span className={styles.slotName}>{positionName(position)}</span>
              {card ? <>
                <strong className={styles.slotCard}>{cardName(card)}</strong>
                <span className={styles.slotRole}>{t(`${prefix}.cardRole.${card.id}`) || card.role}</span>
              </> : <span className={styles.slotRole}>{t("concept.ui.cardEmpty")}</span>}
            </li>
          );
        })}
      </ol>
      <p className={styles.note}>{next ? t("concept.ui.cardsGuide", { position: positionName(next) }) : t("concept.ui.cardsDone")}</p>
      {error ? <p className={styles.alert} role="alert">{error}</p> : null}
      <div className={styles.deck}>
        {order.map((id, index) => {
          const card = DECK.find((item) => item.id === id) as Card;
          const open = value.some((drawn) => drawn.id === id);
          return (
            <button key={id} type="button" className={styles.card} data-open={open ? "" : undefined} disabled={open || !next}
              aria-label={open ? cardName(card) : t("concept.ui.cardBack", { n: index + 1 })} onClick={() => pick(card)}>
              {open ? cardName(card) : <span aria-hidden="true" className={styles.cardBack} />}
            </button>
          );
        })}
      </div>
      <p className={styles.srOnly} role="status" aria-live="polite">{said}</p>
    </div>
  );
}
