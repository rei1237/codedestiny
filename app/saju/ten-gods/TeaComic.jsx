import Link from "next/link";
import Image from "next/image";
import styles from "./tea.module.css";

const scenes = [
  {
    title: "열 잔을 부탁해",
    alt: "빈 찻잔이 수북한 아침, 영냥이가 놀란 연이에게 새싹 화분을 내민다.",
    yeoni: "손님이 열 명이래! 그런데 그 화분도 손님이야?",
    cat: "내가 이 나무라고 해 볼까? 옆 나무가 내 친구라면, 물은 나한테 뭘까?",
    note: "사주에서 나를 나타내는 글자가 ‘일간’이에요. 오늘은 내가 큰 나무인 ‘갑목’이라고 생각해 봐요.",
    rule: "나무, 불, 흙, 쇠, 물을 오행이라고 해요. 다섯 관계를 음과 양으로 한 번 더 나누면 딱 열 가지가 돼요."
  },
  {
    title: "쟁반이 안 움직여!",
    alt: "연이와 영냥이가 나무 쟁반을 서로 반대쪽으로 당긴다.",
    yeoni: "내가 들게! 하나, 둘… 어라?",
    cat: "나도 들고 있거든. 우리, 일단 같은 쪽으로 걸을까?",
    note: "옆 나무처럼 나와 나란히 서는 사이예요. 힘을 합칠 수도, 같은 일을 두고 겨룰 수도 있죠.",
    group: "비겁",
    role: "나와 나란히 서요",
    rule: "갑목도 을목도 나무예요. 같은 오행끼리 만나는 관계를 비겁이라고 해요.",
    pair: [
      {
        stem: "갑목 甲",
        name: "비견",
        quote: "내 몫은 내가 해낼래",
        tip: "혼자서도 잘 해내요. 벅찰 땐 쟁반 한쪽을 맡겨 보세요.",
        id: "223416560315"
      },
      {
        stem: "을목 乙",
        name: "겁재",
        quote: "나도 한번 해 볼래",
        tip: "친구를 보면 의욕이 나요. 경쟁이 붙을 땐 서로 맡을 일을 먼저 정해요.",
        id: "223418413047"
      }
    ]
  },
  {
    title: "주전자에서 토끼가?",
    alt: "장작불 위 주전자에서 토끼 모양 김이 피어오르자 두 친구가 눈을 동그랗게 뜬다.",
    yeoni: "어제 배운 대로 차를 끓였어. 딱 한 가지만 바꿨지.",
    cat: "그 한 가지가… 귀가 두 개 달린 저거야?",
    note: "장작이 불을 키우듯, 내 안에서 솜씨나 아이디어가 밖으로 나와요.",
    group: "식상",
    role: "내가 키워요",
    rule: "나무가 불을 키우듯 다른 기운이 자라도록 돕는 걸 생(生)이라고 해요. 갑목이 생하는 오행은 불이에요.",
    pair: [
      {
        stem: "병화 丙",
        name: "식신",
        quote: "어제 그 맛을 또 내 볼게",
        tip: "반복하면서 솜씨가 늘어요. 가끔은 익숙한 순서도 바꿔 봐요.",
        id: "223403060592"
      },
      {
        stem: "정화 丁",
        name: "상관",
        quote: "김으로 토끼를 만들면 어때?",
        tip: "새로운 표현에 능해요. 방법을 바꾸기 전에 함께하는 사람에게도 알려 줘요.",
        id: "223403064638"
      }
    ]
  },
  {
    title: "두 잔에 귤 세 조각",
    alt: "찻잔 두 개를 든 연이 앞에서 영냥이가 말린 귤 세 조각을 센다.",
    yeoni: "이제 두 잔만 더 내면 돼. 남는 한 조각은 누가 먹지?",
    cat: "한 조각씩 띄우고, 남은 건 주전자에 넣자. 향은 둘 다 가질 수 있잖아.",
    note: "나무뿌리가 흙을 붙잡듯, 내가 가진 재료나 돈을 어떻게 쓸지 정해요.",
    group: "재성",
    role: "내가 다뤄요",
    rule: "한 기운이 다른 기운을 조절하는 걸 극(剋)이라고 해요. 갑목이 극하는 오행은 흙이에요.",
    pair: [
      {
        stem: "무토 戊",
        name: "편재",
        quote: "남은 귤로 새 차를 만들자",
        tip: "쓸모를 새로 찾아내요. 일이 커지면 한 가지부터 시험해 봐요.",
        id: "223403024537"
      },
      {
        stem: "기토 己",
        name: "정재",
        quote: "한 잔에 한 조각이면 딱 맞아",
        tip: "필요한 양을 꼼꼼히 챙겨요. 예상 밖의 주문에 대비해 조금 남겨 둬요.",
        id: "223398842998"
      }
    ]
  },
  {
    title: "딸랑! 또 주문이야?",
    alt: "노을이 질 무렵 금속 종이 울리자 영냥이가 앞발을 번쩍 든다.",
    yeoni: "벌써 해가 졌는데… 한 잔 더 끓일까?",
    cat: "아차, 내가 맞춰 둔 마감 종이야. 하마터면 종한테 주문받을 뻔했네.",
    note: "쇠로 만든 가위가 나뭇가지를 다듬듯, 약속과 규칙이 내 행동에 선을 그어 줘요.",
    group: "관성",
    role: "나를 다듬어요",
    rule: "재성과 방향이 반대예요. 이번엔 쇠가 나무를 극해요. 갑목을 조절하는 쪽이 금이에요.",
    pair: [
      {
        stem: "경금 庚",
        name: "편관",
        quote: "급한 일이면 내가 나설게",
        tip: "갑작스러운 일에 빠르게 대응해요. 종이 울릴 때마다 긴장한다면 잠깐 숨을 돌려요.",
        id: "223398841852"
      },
      {
        stem: "신금 辛",
        name: "정관",
        quote: "약속한 시간에 문을 닫자",
        tip: "약속을 지켜 신뢰를 쌓아요. 사정이 바뀌면 기준도 함께 조정해요.",
        id: "223398840697"
      }
    ]
  },
  {
    title: "오늘의 마지막 손님",
    alt: "달빛이 드는 창가에 물병과 새싹이 놓여 있고, 연이가 눈을 감고 웃는 영냥이에게 차를 건넨다.",
    yeoni: "열한 번째 잔은 네 거야. 오늘 물 한 모금도 못 마셨잖아.",
    cat: "아침에 낸 문제, 기억나? 이 나무를 키워 준 건 너였네.",
    note: "물이 나무를 키우듯, 누군가 건넨 차 한 잔도 배워 둔 요령도 내게 힘이 돼요.",
    group: "인성",
    role: "나를 키워요",
    rule: "식상과 방향이 반대예요. 이번엔 물이 나무를 생해요. 갑목을 키워 주는 쪽이 수예요.",
    pair: [
      {
        stem: "임수 壬",
        name: "편인",
        quote: "김 모양을 보니 알겠어",
        tip: "작은 단서로 나만의 요령을 찾아요. 생각이 길어지면 한 번 직접 해 봐요."
      },
      {
        stem: "계수 癸",
        name: "정인",
        quote: "배운 순서대로 해 볼게",
        tip: "차근차근 배워서 내 것으로 만들어요. 익숙해졌다면 스스로 판단해 봐요.",
        id: "223403068350"
      }
    ]
  }
];

function TeaMoon() {
  return (
    <svg aria-hidden="true" width="110" height="52" viewBox="0 0 110 52" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M36 21Q37 42 55 42T74 21ZM74 24Q88 20 80 31L70 34M32 45Q55 50 78 45" />
      <path d="M51 17C43 11 57 10 52 4M59 16C55 12 64 10 61 7M7 29H26M87 29H103" />
      <path fill="currentColor" stroke="none" d="M24 7q0 8 7 8-7 0-7 8 0-8-7-8 7 0 7-8M87 2a9 9 0 1 0 9 13A10 10 0 0 1 87 2" />
    </svg>
  );
}

const motifs = {
  비겁: "M12 21V10M12 16C6 16 3 13 3 7c6 0 9 3 9 9ZM12 12C12 6 15 3 21 3c0 6-3 9-9 9Z",
  식상: "M12 22C3 22 2 13 7 8q0 4 3 4c-2-4 3-6 2-10 6 4 9 10 8 14q-1 6-8 6ZM12 22q-5-2 0-8 5 6 0 8Z",
  재성: "M2 19 11 4l5 9 3-4 4 10ZM7 11l3 1 2-2 3 2M4 22h16",
  관성: "M10 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM22 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM9 14 19 2M15 14 5 2",
  인성: "M12 2C10 6 4 12 4 15a8 7 0 0 0 16 0c0-3-6-9-8-13ZM8 15q0 3 4 3",
};

function Lesson({ scene }) {
  const { group, role, note, pair, rule } = scene;
  if (!pair) return (
    <div className={styles.lesson}>
      <h4>십성은 ‘나’와 맺는 열 가지 관계예요</h4>
      <p>{note}</p>
      <p>{rule}</p>
    </div>
  );
  return (
    <div className={styles.lesson}>
      <h4>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d={motifs[group]} />
        </svg>
        <span>{group}</span> {role}
      </h4>
      <p>{note}</p>
      <dl>
        {pair.map(({ name, quote, tip }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd><strong>“{quote}”</strong>{tip}</dd>
          </div>
        ))}
      </dl>
      <details>
        <summary>{pair[0].name} · {pair[1].name}, 어떻게 구분할까?</summary>
        <p>{rule}</p>
        <p>기준인 갑목(甲木)은 양이에요. 두 글자 중 어느 쪽이 갑목과 같은 양인지 볼까요?</p>
        {pair.map(({ stem, name }, i) => (
          <p key={stem}><b>{stem}</b> · {i ? "음이라 달라요" : "양이라 같아요"} → {name}</p>
        ))}
      </details>
    </div>
  );
}

export default function TeaComic() {
  return (
    <article id="webtoon" className={styles.story} aria-labelledby="tea-title">
      <header>
        <TeaMoon />
        <h2 id="tea-title">열한 번째 찻잔</h2>
        <p>영냥이와 연이의 찻집에서 배우는 십성</p>
      </header>
      {scenes.map((scene, index) => (
        <section key={scene.title} className={styles.scene}>
          <div>
            <h3><small>0{index + 1}</small>{scene.title}</h3>
            <Image src={`/assets/ten-gods/tea-${index}.webp`} alt={scene.alt} width={504} height={504} unoptimized priority={index === 0} />
          </div>
          <div>
            <p className={styles.yeoni}><b>연이</b>{scene.yeoni}</p>
            <p className={styles.cat}><b>영냥이</b>{scene.cat}</p>
            <Lesson scene={scene} />
          </div>
        </section>
      ))}
      <div className={styles.end}>
        <h3>오늘, 내게 차를 건넨 사람은?</h3>
        <p>연이는 아침엔 쟁반을 함께 들던 친구였고, 밤엔 영냥이를 챙겨 줬어요. 십성도 사람의 성격을 하나로 정하기보다 이런 여러 모습을 살펴볼 때 써요.</p>
        <fieldset>
          <legend>나는 나무예요. 나를 키워 주는 물은 어떤 관계일까요?</legend>
          <div className={styles.answers}>
            {["비겁", "인성", "식상"].map((name) => (
              <label key={name}><input type="radio" name="tea-quiz" value={name} />{name}</label>
            ))}
          </div>
          <div aria-live="polite">
            <p>비겁은 옆에서 함께 자라는 나무예요. 물을 받아 자라는 쪽은 누구일까요?</p>
            <p>맞아요! 물이 나무를 키우듯 나를 도와주는 관계가 인성이에요.</p>
            <p>식상은 내가 키우는 불이에요. 이번엔 반대로 내가 도움을 받는 쪽이에요.</p>
          </div>
        </fieldset>
        <details>
          <summary>심화 문제 · 갑목이 신금(辛)을 만나면?</summary>
          <p>쇠가 나무를 다듬으니 관성이에요. 신금은 음, 갑목은 양으로 음양이 달라서 정관이 돼요.</p>
        </details>
        <details>
          <summary>참고한 글 · 네이버 블로그 neosaju</summary>
          {scenes.flatMap(({ pair = [] }) => pair.map(({ name, id }) => id &&
            <a key={id} href={`https://blog.naver.com/neosaju/${id}`}>명리학 십성 {name}에 대하여</a>
          ))}
          <a href="https://blog.naver.com/neosaju/223420884077">명리학 십성 인성의 혼잡과 과다에 대하여</a>
        </details>
        <Link href="/saju/ten-gods/#guide">십성 해석 가이드 이어 읽기 ↓</Link>
      </div>
    </article>
  );
}
