import { dayMasterSentence } from "@/lib/saju/plain-terms.mjs";
import type { ConceptResult } from "./concept-api";
import styles from "./concept-result.module.css";

/** 타고난 기운: 일간을 자연의 모습으로 먼저 풀고, 풀이에 나오는 십성은 펼쳐서 찾아보게 한다. 결제 때 저장한 근거만 읽는다. */
export function NatalTerms({ natal }: { natal: NonNullable<ConceptResult["natal"]> }) {
  const people = [["당신은", natal.me], ["상대는", natal.partner]] as const;
  return (
    <section className={styles.natal} aria-label="타고난 기운" data-concept-natal>
      {people.map(([who, row]) => row ? (
        <p key={who}><strong>{dayMasterSentence(row, who)}</strong><span>일간은 {row.name}, {row.trait}이에요.</span></p>
      ) : null)}
      {natal.gods.length ? (
        <details>
          <summary>사주에 있는 십성, 쉬운 말로 보기</summary>
          <dl>{natal.gods.map(({ name, meaning }) => <div key={name}><dt>{name}</dt><dd>{meaning}</dd></div>)}</dl>
        </details>
      ) : null}
    </section>
  );
}
