import Image from "next/image";
import Link from "next/link";
import "../../styles/fonts-yeongnyangi.css";
import { tales } from "./moonTales.mjs";
import styles from "./moonTale.module.css";

const volumes = {
  bonds: ["십성", "/saju/ten-gods/#webtoon"],
  elements: ["오행", "/saju/five-elements/#moon-elements"],
  signs: ["신살", "/saju/sinsal/#moon-signs"],
  tarot: ["타로", "/tarot/guide/#moon-tarot"],
  sky: ["서양 점성술", "/astrology/guide/#moon-sky"],
};

function Art({ id, index, alt }) {
  return <Image src={`/assets/moon-stories/${id}/${index}.webp`} alt={alt} width={504} height={504} unoptimized />;
}

export function Bookshelf({ current = "bonds" }) {
  return (
    <nav className={styles.shelf} aria-label="달빛 예화 다른 이야기">
      {Object.entries(volumes).filter(([id]) => id !== current).map(([id, [label, href]]) => (
        <Link href={href} key={id}>
          <Art id={id} index={0} alt="" />
          <span>{label} 편<em>{tales[id]?.title ?? "열한 번째 찻잔"}</em></span>
        </Link>
      ))}
    </nav>
  );
}

export default function MoonTale({ id }) {
  const { title, panels } = tales[id];
  const scenes = panels.map(({ alt, speaker, line, meaning }, index) => (
    <figure key={index}>
      <Art id={id} index={index} alt={alt} />
      <figcaption>
        <b>{speaker}</b>
        <blockquote>“{line}”</blockquote>
        <p>{meaning}</p>
      </figcaption>
    </figure>
  ));
  return (
    <article id={`moon-${id}`} className={styles.tale} lang="ko" aria-labelledby={`title-${id}`}>
      <header>달빛 예화　·　{volumes[id][0]} 편
        <h2 id={`title-${id}`}>{title}</h2>
      </header>
      {scenes[0]}
      <details>
        <summary><span>다음 장면 이어 읽기　＋</span><span>이야기 접기　−</span></summary>
        {scenes.slice(1)}
        <Bookshelf current={id} />
      </details>
    </article>
  );
}
