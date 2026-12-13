import { Bookshelf } from "../../components/MoonTale";
import Link from "next/link";
import Image from "next/image";
import masks from "../../components/service-intro/yehwaIntroMasks.generated.module.css";
import { chapters } from "./teaStories.mjs";
import styles from "./tea.module.css";

const jump = (id) => `/saju/ten-gods/#${id}`;

const motifs = {
  비겁: "M12 21V10M12 16C6 16 3 13 3 7c6 0 9 3 9 9ZM12 12C12 6 15 3 21 3c0 6-3 9-9 9Z",
  식상: "M12 22C3 22 2 13 7 8q0 4 3 4c-2-4 3-6 2-10 6 4 9 10 8 14q-1 6-8 6ZM12 22q-5-2 0-8 5 6 0 8Z",
  재성: "M2 19 11 4l5 9 3-4 4 10ZM7 11l3 1 2-2 3 2M4 22h16",
  관성: "M10 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM22 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM9 14 19 2M15 14 5 2",
  인성: "M12 2C10 6 4 12 4 15a8 7 0 0 0 16 0c0-3-6-9-8-13ZM8 15q0 3 4 3",
};


function Panel({ file, alt, collection = "ten-gods", priority = false }) {
  return <Image src={`/assets/${collection}/${file}.webp`} alt={alt} width={504} height={504} unoptimized priority={priority} />;
}

function Voice({ speaker, children }) {
  return <p className={speaker === "연이" ? styles.yeoni : styles.cat}><b>{speaker}</b>{children}</p>;
}

function Motif({ group }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={motifs[group]} />
    </svg>
  );
}

function Profile({ item, same }) {
  return (
    <section className={styles.profile} id={`star-${item.art}`}>
      <h4>{item.name}<span>{item.stem} · {same ? "갑목과 같은 양" : "갑목과 다른 음"}</span></h4>
      <Panel file={`moon-${item.art}`} alt={item.alt} />
      <Voice speaker={item.speaker}>{item.line}</Voice>
      <h5>{item.trait}</h5>
      <p>{item.meaning}</p>
      <p className={styles.advice}>{item.advice}</p>
      <details>
        <summary>{item.name} · 강할 때와 없을 때</summary>
        <dl>
          <dt>강하게 드러날 때</dt><dd>{item.strong}</dd>
          <dt>이 글자가 보이지 않을 때</dt><dd>{item.missing}</dd>
          <dt>{item.where}</dt><dd>{item.example}</dd>
        </dl>
      </details>
    </section>
  );
}

function Chapter({ chapter, number }) {
  const { key, group, title, relation, alt, yeoni, cat, principle, pair, absent, missing, excess, ending } = chapter;
  return (
    <section id={key} className={styles.chapter}>
      <h3><span>{number}장 · {group}</span>{title}</h3>
      <div className={styles.scene}>
        <Panel file={`tea-${number}`} alt={alt} />
        <div>
          <Voice speaker="연이">{yeoni}</Voice>
          <Voice speaker="영냥이">{cat}</Voice>
          <h4><Motif group={group} />{relation}</h4>
          <p>{principle}</p>
        </div>
      </div>
      <div className={styles.pair}>
        {pair.map((item, i) => <Profile key={item.name} item={item} same={i === 0} />)}
      </div>
      <div className={styles.scene}>
        <Panel collection="moon-stories/bonds" file={number} alt={ending.alt} />
        <div>
          <Voice speaker="연이">{ending.yeoni}</Voice>
          <Voice speaker="영냥이">{ending.cat}</Voice>
          <p>{ending.meaning}</p>
        </div>
      </div>
      <aside className={styles.memo}>
        <h4>{pair[0].name} · {pair[1].name} 함께 읽기</h4>
        <h5>둘 다 보이지 않는 {absent}</h5>
        <p>{missing}</p>
        <h5>{group} · 많거나 두 성향이 겹칠 때</h5>
        <p>{excess}</p>
      </aside>
      <nav className={styles.turn} aria-label={`${group} 다음 읽을 곳`}>
        <Link href={jump("contents")}>목차로 ↑</Link>
        <Link href={jump(chapters[number]?.key || "ending")}>{chapters[number]?.title || "달빛 아래 두 잔"} →</Link>
      </nav>
    </section>
  );
}

const sources = chapters.flatMap(({ pair, sources }) => [
  ...pair.map(({ post, name }) => [post, name === "편인" ? "편인(偏印)의 긍정적 작용" : `명리학 십성 ${name}에 대하여`]),
  ...sources,
]);

export default function TeaComic() {
  return (
    <article id="webtoon" className={`${styles.story} ${masks.masks}`} aria-labelledby="tea-title">
      <header className={styles.cover}>
        <Panel collection="moon-stories/bonds" file={0} alt="꽃그늘 아래 연이와 영냥이가 함께 든 찻잔 위로 초승달이 떠오른다." priority />
        <div>
          <span className={styles.byline}>달빛 예화　·　십성 편</span>
          <h1 id="tea-title">열한 번째 찻잔<span>이기고 싶던 친구가 내 편이 된 날</span></h1>
          <nav aria-label="십성 가이드 목차">
            <Link href={jump("start")}>첫 장면부터 읽기</Link>
            <Link href={jump("guide")}>해석 가이드 보기</Link>
          </nav>
        </div>
      </header>
      <nav id="contents" className={styles.contents} aria-label="다섯 관계별 웹툰 목차">
        {chapters.map(({ group, key, pair }) => (
          <Link key={key} href={jump(key)}>
            <Motif group={group} /><b>{group}</b><span>{pair[0].name}<i aria-hidden="true"> · </i>{pair[1].name}</span>
          </Link>
        ))}
      </nav>
      <section id="start" className={styles.intro}>
        <Panel file="moon-10" alt="벚꽃이 핀 연못가, 영냥이와 연이가 아침 햇살 속 찻집으로 걸어간다." />
        <h2>열 분이 오는데, 왜 열한 잔이야?</h2>
        <div className={styles.scene}>
          <Panel file="tea-0" alt="찻잔을 세던 연이에게 영냥이가 새싹 화분을 내민다." />
          <div>
            <Voice speaker="연이">하나, 둘… 열하나? 설마 그 화분도 손님이야?</Voice>
            <Voice speaker="영냥이">글쎄. 오늘은 내가 이 나무라고 해 보자. 옆 나무가 내 친구라면 물은 나한테 뭘까?</Voice>
            <p>사주에서 나를 나타내는 글자를 <b>일간</b>이라고 해요. 오늘 영냥이는 큰 나무에 비유하는 <b>갑목(甲木)</b>을 맡았어요.</p>
            <p>나무가 나무·불·흙·쇠·물과 맺는 다섯 관계를 따라가 볼까요? 이 다섯 가지 기운을 오행이라고 불러요. 관계마다 음양이 같은지 다른지에 따라 이름이 둘씩 생겨요. 다섯 쌍, 모두 열 가지가 <b>십성</b>이에요.</p>
          </div>
        </div>
        <details className={styles.reading}>
          <summary>읽기 전에 · ‘없다’와 ‘약하다’는 어떻게 다를까?</summary>
          <p>예를 들어 갑목이 병화(丙)를 만나면 식신, 정화(丁)를 만나면 상관이에요. 병화가 안 보여도 정화가 있다면 식상이라는 한 쌍이 통째로 없는 건 아니에요.</p>
          <p>여기서 ‘없다’는 겉에 해당 십성이 드러나지 않는다는 뜻이에요. 아래 글자인 지지 속에 담긴 천간을 지장간이라고 해요. 거기에 남아 있는지까지 봐야 겉에만 없는 경우와 구별할 수 있어요.</p>
          <p>‘약하다’는 있어도 힘을 내기 어려운 상태예요. ‘많다’는 수를, ‘강하다’는 실제로 발휘하는 힘을 말해요. 태어난 계절과 주변 글자의 도움이나 견제에 따라 한 글자만 있어도 힘이 셀 수 있어요.</p>
          <p>두 종류가 섞인 것과 한쪽이 지나치게 강한 것도 구분해요. 아래 이야기는 각 힘을 일상에 옮긴 예시예요. 한 장면으로 내 사주나 타인의 성격을 판정할 수는 없어요.</p>
        </details>
      </section>
      <section aria-label="오행으로 읽는 다섯 관계">
        <h2 className={styles.bookTitle}>나무가 만난 다섯 인연</h2>
        {chapters.map((chapter, i) => <Chapter key={chapter.key} chapter={chapter} number={i + 1} />)}
      </section>
      <section id="ending" className={styles.end}>
        <h2>달빛 아래 두 잔</h2>
        <Panel file="moon-11" alt="영업을 마친 연이와 영냥이가 보름달 아래 나란히 앉아 찻잔을 맞댄다." />
        <Voice speaker="연이">잠깐, 그럼 내 잔은 언제 꺼냈어?</Voice>
        <Voice speaker="영냥이">네가 내 잔을 챙길 때. 열두 번째 잔까지 있어야 같이 마시지.</Voice>
        <p>아침엔 같은 쟁반을 잡고 버티던 두 친구가 밤엔 서로의 잔을 채웠어요. 친구와 겨루던 힘으로 친구의 잔을 지켜 낸 것처럼, 같은 십성도 누구를 위해 어떻게 쓰느냐에 따라 다른 이야기가 됩니다.</p>
        <fieldset>
          <legend>내가 나무라면, 나를 키워 주는 물은 어떤 관계일까요?</legend>
          <div className={styles.answers}>
            {["비겁", "인성", "식상"].map(name => (
              <label key={name}><input type="radio" name="tea-quiz" value={name} />{name}</label>
            ))}
          </div>
          <div aria-live="polite">
            <p>비겁은 옆에서 함께 자라는 나무예요. 물을 받아 자라는 쪽은 누구일까요?</p>
            <p>맞아요! 나를 키워 주는 인성이에요. 갑목과 같은 양의 물은 편인, 음의 물은 정인이에요.</p>
            <p>식상은 내가 키우는 불이에요. 이번에는 반대로 내가 도움을 받아요.</p>
          </div>
        </fieldset>
        <details>
          <summary>심화 문제 · 갑목이 신금(辛)을 만나면?</summary>
          <p>쇠가 나무를 다듬으니 관성이에요. 신금은 음, 갑목은 양으로 음양이 달라서 정관이 돼요.</p>
        </details>
        <details>
          <summary>참고한 글 · 네이버 블로그 neosaju</summary>
          <p>십성별 기본 성향과 각 쌍의 부재·혼잡·과다 해석을 참고했어요. 한쪽만 보이지 않을 때의 예시와 찻집 대사, 상황별 조언은 웹툰을 위해 새로 썼어요.</p>
          {[...sources, ["222356148094", "편인(偏印)의 부정적 작용"], ["223844211949", "십성 다자(十星多者)의 심리에 대해서"]].map(([id, title]) => (
            <a key={id} href={`https://blog.naver.com/neosaju/${id}`}>{title}</a>
          ))}
        </details>
        <nav className={styles.turn} aria-label="웹툰을 읽은 뒤">
          <Link href={jump("contents")}>목차로 ↑</Link>
          <Link href={jump("guide")}>십성 해석 가이드 이어 읽기 ↓</Link>
        </nav>
      </section>
      <Bookshelf />
    </article>
  );
}
