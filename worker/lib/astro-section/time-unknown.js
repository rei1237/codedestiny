// 태어난 시각을 모르는 사람의 점성 심화 4종·별의 방 4종(2판, 한국어). 시각이 있어야 정해지는 하우스·상승점·중천점은 쓰지 않고
// 태양과 행성의 별자리, 행성끼리 이루는 각으로 같은 장을 다시 쓴다. 시각과 무관한 문단은 원래 본문(report.js)에서 그대로 가져온다.
import natalReading from "../astro-natal-reading.cjs";
import { SIGN_WAYS } from "../reading-edition-rules-sky.js";
import { josa } from "../reading-edition-josa.js";

const { SIGN, KO, aspectsOf } = natalReading._calc;
const BODIES = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
// 별자리가 잘하는 일. SIGN 과 같은 순서다.
const WORKS = ["먼저 나서서 시작하는 일", "손에 잡히는 것을 천천히 쌓는 일", "묻고 전하고 이어 주는 일", "곁의 사람을 품고 지키는 일", "앞에 나서서 표현하는 일", "어긋난 곳을 찾아 다듬는 일",
  "사람 사이의 균형을 맞추는 일", "깊이 파고들어 끝까지 알아내는 일", "멀리 보고 배우며 넓히는 일", "목표를 세우고 차근차근 오르는 일", "남다른 방법을 찾아 함께 나누는 일", "말로 다 못한 마음을 알아채는 일"];
const FORCE = { Sun: "나를 세우는 힘", Mercury: "생각을 말로 옮기는 힘", Venus: "좋아하는 것을 고르는 힘", Mars: "몸을 움직이는 힘", Jupiter: "크게 넓히는 힘", Saturn: "오래 버티는 힘",
  Uranus: "틀을 깨는 힘", Neptune: "꿈꾸는 힘", Pluto: "끝까지 파고드는 힘" };
// 같은 별자리에 별이 겹칠 때 "○○자리답게" 뒤에 오는 말. 별마다 달라 같은 문장이 되풀이되지 않는다.
const MANNER = { Sun: ["나를 세웁니다", "이름을 거는 일"], Moon: ["마음을 돌봅니다", "마음을 돌보는 일"], Mercury: ["생각을 말로 옮깁니다", "말과 글을 다루는 일"], Venus: ["오래 눈길을 둡니다", "취향을 고르는 일"],
  Mars: ["먼저 몸을 움직입니다", "먼저 움직이는 일"], Jupiter: ["판을 넓힙니다", "판을 넓히는 일"], Saturn: ["오래 버팁니다", "오래 버티는 일"], Neptune: ["꿈을 키웁니다", "꿈을 키우는 일"], Pluto: ["끝까지 파고듭니다", "끝까지 파고드는 일"] };
const ELEMENT_LINE = ["불의 별자리에 별이 많이 모여, 마음이 움직이면 몸이 먼저 나갑니다. 하루에 큰일 하나만 고르면 그 불이 오래 갑니다.", "흙의 별자리에 별이 많이 모여, 눈에 보이는 결과가 있을 때 마음이 놓입니다. 완성되지 않은 것도 한 번 먼저 보여 주면 도움이 됩니다.",
  "바람의 별자리에 별이 많이 모여, 사람과 말을 나눌 때 생각이 맑아집니다. 떠오른 생각 하나를 그날 안에 글로 남기면 도움이 됩니다.", "물의 별자리에 별이 많이 모여, 말보다 분위기를 먼저 읽습니다. 남의 기분과 내 기분을 나누어 적으면 도움이 됩니다."];
// 역할 이름과 설명은 시각을 아는 본문(paid-counsel.src.js roleLens)과 같은 말이다. 순서 = 불·흙·바람·물에 주는 점수.
const ROLES = [
  ["상징을 언어와 이미지로 바꾸는 역할", "콘텐츠, 브랜드, 해석, 큐레이션처럼 보이지 않는 의미를 전달 가능한 형태로 바꾸는 환경에서 빛납니다.", [2, 0, 2, 0], "Venus"],
  ["흩어진 요구를 구조화하는 역할", "여러 이해관계와 과제를 순서, 기준, 실행 단위로 묶을 때 당신의 실력이 살아납니다.", [0, 2, 1, 0], "Saturn"],
  ["사람과 관계 흐름을 조율하는 역할", "정서, 협업, 조직 분위기, 상담처럼 사람 사이의 미묘한 흐름을 읽는 자리에서 적성이 모입니다.", [0, 0, 0, 3], "Venus"],
  ["자료를 읽고 패턴을 검증하는 역할", "관찰, 리서치, 분석, 품질 확인처럼 작은 단서를 모아 전체 패턴을 확인할수록 전문성이 깊어집니다.", [0, 2, 0, 0], "Mercury"],
  ["배움과 의미를 전달하는 역할", "지식, 철학, 경험을 넓은 언어로 풀어 누군가의 시야를 확장할 때 기회가 커집니다.", [1, 0, 2, 0], "Jupiter"],
  ["기회를 열고 협상을 움직이는 역할", "새로운 판을 열고 사람을 설득하며 가능성을 현실 계약으로 만드는 장면에서 추진력이 강해집니다.", [2, 0, 0, 0], "Mars"],
  ["취향과 감각을 설계하는 역할", "미감, 관계의 온도, 브랜드 감각을 실제 선택 가능한 가치로 바꿀 때 매력이 드러납니다.", [0, 0, 0, 1], "Venus"],
  ["자원과 위험을 관리하는 역할", "돈, 권한, 리스크, 장기 안정성을 다루는 영역에서 판단력과 책임감이 살아납니다.", [0, 2, 0, 1], "Saturn"],
  ["반복을 시스템으로 고정하는 역할", "반복 업무를 도구, 규칙, 자동화, 운영 체계로 굳힐 때 성과가 안정적으로 쌓입니다.", [0, 1, 1, 0], "Mercury"],
];
const ANGLE = { conjunction: "한자리에 나란히 앉아", sextile: "가까이에서 서로 손을 내밀어", trine: "서로를 편안히 밀어 주어", square: "직각으로 부딪혀", opposition: "하늘 양끝에서 마주 서" };

const SOFT = { conjunction: "둘은 늘 함께 움직여, 하나를 시작하면 다른 하나가 따라옵니다.", trine: "애쓰지 않아도 이어지는 힘이라 스스로는 당연하게 여기기 쉽습니다.", sextile: "손을 뻗는 만큼 열리는 힘이라 먼저 써 볼 때 빛이 납니다." };
// 같은 각이 여러 본문에 나와도 권하는 행동은 그 본문의 주제를 따른다. [부드러운 각, 맞서는 각]
const ADVICE = {
  work: ["두 힘이 함께 쓰이는 일을 한 주에 하나씩 맡으면 도움이 됩니다.", "일을 시작하기 전에 오늘 앞세울 힘 하나를 먼저 정하면 도움이 됩니다."],
  talent: ["마음에 든 것을 그날 바로 작게 만들어 보면 도움이 됩니다.", "만드는 날과 다듬는 날을 나누면 도움이 됩니다."],
  love: ["만나기 전에 하고 싶은 말 하나를 정해 두면 도움이 됩니다.", "서운한 날에는 원하는 것과 지키고 싶은 것을 나누어 말하면 도움이 됩니다."],
  growth: ["지켜 온 약속 하나와 바꿀 습관 하나를 나란히 적으면 도움이 됩니다.", "버티는 날과 바꾸는 날을 달력에 나누어 적으면 도움이 됩니다."],
};

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function skyOf(chart) {
  const lon = (body) => {
    const value = chart?.planets?.[body]?.longitude;
    if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("Invalid Swiss chart position");
    return ((value % 360) + 360) % 360;
  };
  const pos = Object.fromEntries(BODIES.map((body) => [body, { lon: lon(body) }]));
  const idx = (body) => Math.floor(pos[body].lon / 30);
  const seen = new Set();
  // 같은 별자리에 별이 겹쳐도 한 본문에서 같은 문장을 되풀이하지 않는다.
  const take = (kind, sign, first, again) => { const key = kind + sign; if (seen.has(key)) return again; seen.add(key); return first; };
  return {
    idx,
    sign: (body) => SIGN[idx(body)],
    way: (body, i = idx(body)) => take("way", i, SIGN_WAYS[SIGN[i]], `${SIGN[i]}답게 ${MANNER[body][0]}`),
    work: (body) => take("work", idx(body), WORKS[idx(body)], `${SIGN[idx(body)]}답게 ${MANNER[body][1]}`),
    angle(theme, bodies) {
      const found = aspectsOf(pos, false).find((item) => bodies.includes(item.a) && bodies.includes(item.b))
        || aspectsOf(pos, false).find((item) => bodies.includes(item.a) || bodies.includes(item.b));
      if (!found) {
        const counts = [0, 0, 0, 0];
        for (const body of BODIES) counts[idx(body) % 4] += 1;
        return ELEMENT_LINE[counts.indexOf(Math.max(...counts))];
      }
      const { a, b, type } = found;
      const pair = `${josa(KO[a], "과", "와")} ${josa(KO[b], "이", "가")} ${ANGLE[type]}`;
      return type === "square" || type === "opposition"
        ? `${pair}, ${FORCE[a]}과 ${FORCE[b]}이 서로 앞서려 합니다. 마음이 둘로 갈리는 날이 잦은 것은 약해서가 아니라 두 힘이 다 크기 때문입니다. ${ADVICE[theme][1]}`
        : `${pair}, ${FORCE[a]}이 ${FORCE[b]}을 함께 깨웁니다. ${SOFT[type]} ${ADVICE[theme][0]}`;
    },
  };
}

// 달은 관계 본문만 쓴다. 쓰는 자리에서 불러야 다른 별과 겹친 별자리 문장이 차례대로 나온다.
function moonText(sky, moonSigns) {
  if (!moonSigns) return null;
  const [first, last] = moonSigns;
  return first === last
    ? { name: SIGN[first], line: `마음이 지칠 때 당신은 ${sky.way("Moon", first)}.` }
    : { name: `${SIGN[first]}·${SIGN[last]}`, line: `태어난 날 달은 ${SIGN[first]}에서 ${SIGN[last]}로 건너갔습니다. 마음이 지칠 때 당신 안에서는 ${WORKS[first]}과 ${josa(WORKS[last], "이", "가")} 번갈아 힘이 됩니다.` };
}

// ── 별의 방 ──
function room(legacyHtml, { kicker, chips, replace, notes = {} }) {
  const chipHtml = chips.map(([label, value]) => `<span class="astro-stellar-reading__chip"><b>${esc(label)}</b>${esc(value)}</span>`).join("");
  let noteIndex = -1;
  return legacyHtml
    .replace(/(<div class="astro-stellar-reading__kicker">)[^<]*/, `$1${esc(kicker)}`)
    .replace(/(<div class="astro-stellar-reading__chips">)[\s\S]*?(<\/div><div class="astro-stellar-reading__body">)/, `$1${chipHtml}$2`)
    .replace(/<p><b>([^<]*)<\/b>[^<]*<\/p>/g, (all, title) => {
      const next = replace[title];
      return next ? next.map(([name, text]) => `<p><b>${esc(name)}</b>${esc(text)}</p>`).join("") : all;
    })
    .replace(/(<span class="astro-stellar-reading__note">)[^<]*/g, (all, open) => { noteIndex += 1; return notes[noteIndex] ? open + esc(notes[noteIndex]) : all; });
}

const ROOMS = {
  astro_stellar_career_room: (html, sky) => room(html, {
    kicker: "Sun · Saturn · Mercury · Mars · Jupiter",
    chips: ["Sun", "Saturn", "Mercury", "Mars", "Jupiter"].map((body) => [KO[body], sky.sign(body)]),
    replace: {
      "사회적 이름": [["태양이 거는 이름", `태양 ${josa(sky.sign("Sun"), "은", "는")} 당신이 세상 앞에 거는 이름입니다. 당신은 ${sky.way("Sun")}. ${josa(sky.work("Sun"), "을", "를")} 맡을 때 사람들은 당신을 다시 찾습니다. 기준을 혼자만 알고 있으면 서운함이 쌓이니, 맡기 전에 바라는 결과를 한 줄로 나누면 도움이 됩니다.`]],
      "커리어가 흘러가는 통로": [["토성이 쌓는 실력", `토성 ${josa(sky.sign("Saturn"), "은", "는")} 시간이 지날수록 단단해지는 실력을 가리킵니다. ${sky.work("Saturn")}에서 처음에는 남보다 더디다고 느끼지만, 그 더딤이 훗날 가장 믿음직한 이름이 됩니다. 끝낸 일을 한 해에 하나씩 기록하면 도움이 됩니다.`]],
      "일상의 노동 리듬": [["수성의 하루 리듬", `수성 ${josa(sky.sign("Mercury"), "은", "는")} 하루의 일을 처리하는 머리입니다. 일을 받으면 당신은 ${sky.way("Mercury")}. 일이 밀리는 날에는 능력이 아니라 순서가 흐트러진 것입니다. 하루의 첫 한 시간을 가장 중요한 일 하나에 내어 주면 도움이 됩니다.`]],
      "ASC 룰러의 시작 방식": [["화성이 떼는 첫걸음", `화성 ${josa(sky.sign("Mars"), "은", "는")} 일을 시작하는 힘입니다. 무언가를 벌일 때 당신은 ${sky.way("Mars")}. 급히 증명하려 하면 이 불이 먼저 탑니다. 처음 사흘에 끝낼 만큼만 잘라 시작하면 도움이 됩니다.`]],
      "목성이 키우는 무대": [["목성이 키우는 무대", `목성 ${josa(sky.sign("Jupiter"), "은", "는")} 성장의 문입니다. 배움과 신뢰와 소개는 ${josa(sky.work("Jupiter"), "을", "를")} 통해 들어옵니다. 이 별은 과장된 약속보다 꾸준히 지킨 약속을 좋아하므로, 작게 시작해도 신뢰의 기록을 남기면 무대가 점점 넓어집니다.`],
        ["일을 움직이는 두 별", sky.angle("work", ["Sun", "Saturn", "Mars", "Jupiter", "Mercury"])]],
    },
  }),
  astro_stellar_talent_room: (html, sky) => room(html, {
    kicker: "Venus · Mars · Jupiter",
    chips: ["Venus", "Mars", "Jupiter"].map((body) => [KO[body], sky.sign(body)]),
    replace: {
      "금성의 취향": [["금성의 취향", `금성 ${josa(sky.sign("Venus"), "은", "는")} 호감과 아름다움이 열리는 문입니다. 좋아하는 것을 고를 때 당신은 ${sky.way("Venus")}. 억지로 눈에 띄려 할수록 빛은 흐려지고, 진짜 취향을 숨기지 않을수록 매력은 깊어집니다.`]],
      "화성의 점화": [["화성의 점화", `화성 ${josa(sky.sign("Mars"), "은", "는")} 욕망이 행동으로 바뀌는 순간을 가리킵니다. 하고 싶은 일이 생기면 당신은 ${sky.way("Mars")}. 급하게 증명하려 하면 힘이 흩어지니, 겨냥할 것 하나를 먼저 적으면 도움이 됩니다.`]],
      "목성의 확장": [["목성의 확장", `목성 ${josa(sky.sign("Jupiter"), "은", "는")} 재능이 사람들의 신뢰를 얻고 더 큰 장으로 퍼지는 길입니다. ${josa(sky.work("Jupiter"), "과", "와")} 이어진 공부, 소개, 협업, 발표를 꾸준히 열면 당신의 장점은 혼자만의 감각에서 사회적 자산으로 바뀝니다.`],
        ["재능을 깨우는 두 별", sky.angle("talent", ["Venus", "Mars", "Jupiter"])]],
    },
  }),
  astro_stellar_relationship_room: (html, sky, moonSigns) => {
    const love = sky.way("Venus"), heat = sky.way("Mars"), moon = moonText(sky, moonSigns);
    return room(html, {
      kicker: moon ? "Venus · Mars · Moon" : "Venus · Mars · Sun",
      chips: [["금성", sky.sign("Venus")], ["화성", sky.sign("Mars")], ...(moon ? [["달", moon.name]] : []), ["태양", sky.sign("Sun")]],
      replace: {
        "금성의 애정 언어": [["금성의 애정 언어", `금성 ${josa(sky.sign("Venus"), "은", "는")} 애정이 편안하게 흐르는 분위기입니다. 좋아하는 사람 앞에서 당신은 ${love}. 거창한 고백보다 반복되는 태도에서 마음이 열립니다. 이 금성은 마음을 급히 몰아붙이는 사랑보다, 천천히 취향과 신뢰를 나누는 사랑에서 부드럽게 빛납니다.`]],
        "화성의 끌림과 갈등": [["화성의 끌림과 갈등", `화성 ${josa(sky.sign("Mars"), "은", "는")} 관계 안에서 욕망과 갈등이 켜지는 지점입니다. 마음이 급해지면 당신은 ${heat}. 다투는 날에는 이 힘이 말보다 앞서니, 원하는 것을 한 문장으로 먼저 말하면 도움이 됩니다.`]],
        "7하우스의 상대상": [["마음이 쉬는 자리", `${moon ? `${moon.line} ` : ""}당신 곁에 오래 남는 사람은 이 쉬는 법을 고치려 하지 않고 그대로 두는 사람입니다. 혼자 삼킨 말이 쌓이면 사소한 일에 크게 서운해집니다. 지친 날에는 바라는 것을 하나만 먼저 말하면 도움이 됩니다.`]],
        "7하우스 룰러의 생활화": [["태양이 바라는 존중", `태양 ${josa(sky.sign("Sun"), "은", "는")} 사랑 안에서도 지키고 싶은 당신의 이름입니다. ${josa(sky.work("Sun"), "을", "를")} 알아봐 주는 사람 앞에서 당신은 가장 환해집니다. 그 마음을 몰라준다고 느끼면 먼저 물러서니, 고마웠던 장면을 말로 돌려주면 도움이 됩니다.`],
          ["사랑을 움직이는 두 별", sky.angle("love", ["Venus", "Mars", "Sun"])]],
        "궁합에서 먼저 볼 것": [["궁합에서 먼저 볼 것", "상대의 태양과 달, 금성과 화성이 당신의 금성과 화성을 두드릴 때 궁합의 빛깔이 드러납니다. 끌림은 불의 일이고 편안함은 흙의 일입니다. 설렘과 생활의 리듬을 따로 살피면 도움이 됩니다."]],
        "관계가 깨지는 패턴": [["관계가 깨지는 패턴", "좋아함을 증명하려고 너무 빨리 결론을 내리거나, 상대가 내 마음을 알아서 읽어주길 기다리면 관계의 문이 흐려집니다. 금성은 애정을 바라고, 화성은 방향을 바라고, 태양은 존중을 바랍니다. 한 달에 한 번 세 가지를 함께 물어보면 도움이 됩니다."]],
      },
      notes: { 1: "별자리 궁합 포인트: 상대의 태양·달·금성·화성이 내 금성·화성과 어떻게 어울리는지 보기" },
    });
  },
  astro_stellar_growth_room: (html, sky) => room(html, {
    kicker: "Saturn · Pluto · Neptune",
    chips: ["Saturn", "Pluto", "Neptune"].map((body) => [KO[body], sky.sign(body)]),
    replace: {
      "토성의 문턱": [["토성의 문턱", `토성 ${josa(sky.sign("Saturn"), "은", "는")} 오래 버텨야 실력이 되는 자리를 가리킵니다. ${sky.work("Saturn")}에서 느린 걸음과 무거운 책임이 되풀이되지만, 바로 그 일에서 당신의 신뢰가 가장 단단하게 자랍니다. 토성은 빠른 위로보다 지킬 수 있는 구조를 요구합니다.`]],
      "명왕성의 깊은 전환": [["명왕성의 깊은 전환", `명왕성 ${josa(sky.sign("Pluto"), "은", "는")} 피하고 싶어도 결국 뿌리째 바꾸게 되는 주제입니다. 벼랑 끝에 섰다고 느낄 때 당신은 ${sky.way("Pluto")}. 쥐려는 마음이 강해지는 날에는 잃을까 두려운 것의 이름을 먼저 적으면 도움이 됩니다.`]],
      "명왕성 해석의 주의점": [["변화를 앞당기는 두 별", sky.angle("growth", ["Saturn", "Pluto", "Neptune"])]],
      "해왕성의 안개": [["해왕성의 안개", `해왕성 ${josa(sky.sign("Neptune"), "은", "는")} 영감과 혼란이 함께 오는 자리입니다. 꿈이 부풀 때 당신은 ${sky.way("Neptune")}. 아름다운 감각은 살리고 약속과 경계는 글로 남기면 도움이 됩니다.`]],
    },
  }),
};

// ── 상담 4종 ──
const card = (title, ...lines) => `<article class="astro-counsel-planet"><strong>${esc(title)}</strong>${lines.map((line) => `<p>${esc(line)}</p>`).join("")}</article>`;
const REAL_LIFE = {
  Venus: (sky) => `좋아하는 것을 고를 때 당신은 ${sky.way("Venus")}.`,
  Mars: (sky) => `꼭 해내야 할 일이 생기면 당신은 ${sky.way("Mars")}.`,
  Jupiter: (sky) => `${sky.work("Jupiter")}에서 사람이 모이고 기회가 커집니다.`,
  Saturn: (sky) => `${sky.work("Saturn")}에 시간이 오래 걸리지만, 한번 익히면 누구보다 믿음직합니다.`,
  Pluto: (sky) => `물러설 곳이 없을 때 당신은 ${sky.way("Pluto")}.`,
  Neptune: (sky) => `마음이 먼저 알아챈 일 앞에서 당신은 ${sky.way("Neptune")}.`,
};
// 행성 카드의 머리말과 뜻풀이는 시각과 무관하다. 하우스 주제어가 든 마지막 줄만 바꾼다.
const planetCards = (html, sky, theme, bodies) => {
  let at = -1;
  return html.replace(/<p><b>현실에서는<\/b>[^<]*<\/p>/g, () => { at += 1; return `<p><b>현실에서는</b> ${esc(REAL_LIFE[bodies[at]](sky))}</p>`; })
    .replace(/<\/div>$/, `${card("두 별이 만나는 자리", sky.angle(theme, bodies))}</div>`);
};

function career(sky) {
  const parts = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
  const jobs = ROLES.map(([title, lens, byElement, key]) => {
    const from = parts.filter((body) => byElement[sky.idx(body) % 4] > 0);
    const score = from.reduce((sum, body) => sum + byElement[sky.idx(body) % 4] * (body === "Sun" ? 2 : 1), 0) + (from.includes(key) ? 1 : 0);
    return { title, lens, score, from: from.sort((a, b) => (b === key) - (a === key)) };
  }).sort((a, b) => b.score - a.score).slice(0, 4);
  // 근거 별은 직업마다 둘까지 보이고, 앞에서 이미 말한 별은 되풀이하지 않는다.
  const said = new Set();
  for (const job of jobs) { job.from = job.from.filter((body) => !said.has(body)).slice(0, 2); job.from.forEach((body) => said.add(body)); }
  const step = (n, name, text, tail) => `<p><b>${n}. ${esc(name)}</b> ${esc(text)}${tail ? ` <span>${esc(tail)}</span>` : ""}</p>`;
  return `<div class="astro-counsel-career-steps">${[
    step(1, "태양이 거는 이름", `태양은 세상 앞에 남기려는 이름입니다. ${sky.sign("Sun")}에 태양을 둔 당신은 ${sky.way("Sun")}.`, `${josa(sky.work("Sun"), "을", "를")} 맡을 때 가장 당신답습니다.`),
    step(2, "수성의 일하는 머리", `수성은 매일의 일을 처리하는 방식입니다. ${sky.sign("Mercury")}의 수성은 일을 받으면 ${sky.way("Mercury")}.`, "하루의 첫 한 시간을 중요한 일 하나에 내어 주면 도움이 됩니다."),
    step(3, "화성의 첫걸음", `화성은 일을 벌이는 불씨입니다. ${sky.sign("Mars")}의 화성을 지닌 당신은 ${sky.way("Mars")}.`, "급히 증명하려 하면 먼저 지칩니다. 사흘 안에 끝낼 만큼만 잘라 시작하면 도움이 됩니다."),
    step(4, "목성의 무대", `목성은 재능이 커지는 문입니다. ${sky.sign("Jupiter")}의 목성은 ${sky.work("Jupiter")}에서 사람과 제안을 불러옵니다.`, "작은 약속을 꾸준히 지킬수록 무대가 넓어집니다."),
    step(5, "토성의 숙련", `토성은 오래 걸려 내 것이 되는 실력입니다. ${sky.sign("Saturn")}의 토성은 ${sky.work("Saturn")}에서 당신을 단련합니다.`, "끝낸 일을 한 해에 하나씩 기록하면 도움이 됩니다."),
    step(6, "두 별이 만나는 자리", sky.angle("work", ["Sun", "Saturn", "Mars", "Jupiter", "Mercury"]), ""),
  ].join("")}</div><div class="astro-counsel-job-list">${jobs.map((job) => `<article><strong>${esc(job.title)}</strong><span>${esc(`${job.lens}${job.from.length ? ` ${job.from.map((body) => `${KO[body]} ${sky.sign(body)}`).join("와 ")}가 이 길을 비춥니다.` : ""}`)}</span></article>`).join("")}</div>`;
}

const COUNSEL = {
  astro_career_talent_deep: (html, sky) => career(sky),
  astro_talent_attraction_deep: (html, sky) => planetCards(html, sky, "talent", ["Venus", "Mars", "Jupiter"]),
  astro_growth_shadow_deep: (html, sky) => planetCards(html, sky, "growth", ["Saturn", "Pluto", "Neptune"]),
  astro_relationship_deep: (html, sky, moonSigns) => {
    let moon;
    return `<div class="astro-counsel-planet-grid">${[
      card(`금성 · ${sky.sign("Venus")}`, `좋아하는 사람 앞에서 당신은 ${sky.way("Venus")}. 좋아함을 억지로 설명하기보다, 자연스럽게 머무르고 싶은 분위기를 먼저 살펴보세요.`),
      card(`화성 · ${sky.sign("Mars")}`, `끌림이 행동으로 바뀔 때 당신은 ${sky.way("Mars")}. 갈등을 피하기보다, 어느 지점에서 욕구가 켜지는지 아는 것이 관계의 열쇠입니다.`),
      (moon = moonText(sky, moonSigns)) ? card(`달 · ${moon.name}`, `${moon.line} 이 쉬는 법을 그대로 두는 사람 곁에서 사랑이 오래 머뭅니다. 지친 날에는 바라는 것을 하나만 먼저 말하면 도움이 됩니다.`) : "",
      card("두 별이 만나는 자리", sky.angle("love", ["Venus", "Mars", "Sun"])),
    ].join("")}</div>`;
  },
};

/**
 * @param {{ featureKey: string, chart: object, html: string, moonSigns?: [number, number] | null }} options
 *   html 시각을 아는 본문(여기서 시각과 무관한 문단만 쓴다), moonSigns 태어난 날 0시와 23시 59분의 달 별자리(못 구했으면 달을 말하지 않는다)
 */
export function buildTimeUnknownHtml({ featureKey, chart, html, moonSigns = null }) {
  return (ROOMS[featureKey] || COUNSEL[featureKey])(html, skyOf(chart), moonSigns);
}
