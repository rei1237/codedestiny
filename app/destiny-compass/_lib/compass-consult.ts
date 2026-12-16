/**
 * 나침반 심화 3종(갈림길·미래 시뮬레이션·삶의 항로)의 한국어 상담 글 — 화자 연이.
 * 이미 계산된 DirectionField 만 읽는다. 문장마다 일간·용신·십성·간지 같은 계산값이 앞에 서고, 새 값을 만들지 않는다.
 * 다른 언어는 copy.ts 의 문구와 점수 내역(간지 + 움직인 점수)을 보여 준다.
 */
import { EL_HAN, EL_KO, STEM_EL as STEM_EL_TABLE, relationOf } from "@/lib/saju/natal-core/tables.mjs";
import { withJosa } from "@/lib/saju/remedy/copy.ko.mjs";
import { BASE_SCORE } from "../_engine/sajuReading";
import type { CrossroadResult, DirectionField, DirectionKey, ElementKey, PathStance, PhaseKey, SajuCompassReading, SajuPhase, ScoreFact } from "../_engine/types";

export interface ConsultChapter {
  role: "temperament" | "analysis" | "answer";
  title: string;
  paragraphs: string[];
}
export interface ConsultPractice { period: string; action: string; why: string }
export interface PhaseConsult { key: PhaseKey; title: string; paragraphs: string[]; facts: ScoreFact[] }
export interface CompassConsult {
  temperament: ConsultChapter;
  phases: PhaseConsult[];
  answer: ConsultChapter;
  practice: ConsultPractice[];
}

// 토스 빌드(strict)에서도 글자로 찾을 수 있게 키 타입만 넓힌다.
const STEM_EL: Record<string, string> = STEM_EL_TABLE;
const STEMS = "甲乙丙丁戊己庚辛壬癸";
const STEMS_KO = "갑을병정무기경신임계";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const BRANCHES_KO = "자축인묘진사오미신유술해";
const pillarKo = (pillar: string) => `${STEMS_KO[STEMS.indexOf(pillar[0])]}${BRANCHES_KO[BRANCHES.indexOf(pillar[1])]}(${pillar})`;
/** 숫자 뒤 조사는 읽는 소리로 맞춘다(71로 · 43으로 · 52와). */
const numberWith = (n: number, josa: string) => n + withJosa("십일이삼사오육칠팔구"[n % 10], josa).slice(1);
const endsWithVowel = (n: number) => "2459".includes(String(n % 10));
const elementKo = (el: ElementKey) => `${EL_KO[el]}(${EL_HAN[el]})`;

const DAY_MASTER: Record<string, { image: string; gift: string; shade: string; help: string }> = {
  甲: { image: "하늘로 곧게 뻗는 큰 나무", gift: "한번 정한 방향은 끝까지 밀고 가요. 앞에 설 때 사람이 따라오는 힘이 있어요.", shade: "휘는 것을 싫어해 혼자 버티다 먼저 지쳐요.", help: "큰 결정을 앞두고 믿는 한 사람에게 속내를 먼저 꺼내면 도움이 돼요." },
  乙: { image: "바위틈을 돌아 오르는 덩굴", gift: "부딪히지 않고도 원하는 곳에 닿아요. 사람과 상황을 읽는 눈이 부드럽고 빨라요.", shade: "맞춰 주다 보면 내가 무엇을 원했는지 흐려져요.", help: "대답하기 전에 내 바람을 한 줄로 먼저 적어 두면 도움이 돼요." },
  丙: { image: "한낮의 태양", gift: "있는 것만으로 자리를 환하게 해요. 시작을 여는 힘과 숨기지 않는 마음이 매력이에요.", shade: "한꺼번에 타올라 마무리에서 힘이 빠져요.", help: "일을 벌인 날 끝낼 날짜도 함께 적어 두면 도움이 돼요." },
  丁: { image: "어둠 속에서 꺼지지 않는 등불", gift: "가까운 사람의 속마음을 밝혀 줘요. 한 가지에 깊이 스며드는 집중이 남달라요.", shade: "마음에 담아 둔 말이 밤에 더 크게 타올라요.", help: "서운한 일은 그날 안에 짧게 말로 풀면 도움이 돼요." },
  戊: { image: "비바람에도 자리를 지키는 큰 산", gift: "흔들리는 사람들이 기대러 와요. 약속의 무게를 아는 믿음직함이 재산이에요.", shade: "움직여야 할 때도 한 박자 늦게 일어나요.", help: "미룬 일에 오늘 할 첫 동작 하나만 붙여 두면 도움이 돼요." },
  己: { image: "씨앗을 품어 기르는 기름진 밭", gift: "맡은 것을 자라게 해요. 작은 것을 챙기는 손길이 결국 큰 신뢰가 돼요.", shade: "남의 걱정까지 끌어안아 내 밭이 먼저 마르기 쉬워요.", help: "부탁을 받으면 하루 두고 답하는 버릇을 들이면 도움이 돼요." },
  庚: { image: "아직 벼리지 않은 큰 쇠", gift: "옳고 그름 앞에서 물러서지 않아요. 끊을 것을 끊는 결단이 가장 큰 무기예요.", shade: "말이 먼저 날카로워져 좋은 뜻이 상처로 남아요.", help: "단호한 말 앞에 이유를 한 문장 먼저 놓으면 도움이 돼요." },
  辛: { image: "빛을 머금은 보석", gift: "섬세한 안목으로 좋은 것을 알아봐요. 흐트러짐 없는 마무리가 이름을 높여요.", shade: "작은 흠에 오래 머물러 스스로를 깎아요.", help: "끝낸 일 옆에 잘한 점 하나를 적고 다음으로 넘어가면 도움이 돼요." },
  壬: { image: "깊이를 다 보이지 않는 큰 바다", gift: "넓게 보고 멀리 흘러가요. 낯선 판에서도 길을 찾아내는 배짱이 있어요.", shade: "품은 생각이 많아 한곳에 머무는 힘이 흩어져요.", help: "이번 달에 매듭지을 일 하나만 정해 두면 도움이 돼요." },
  癸: { image: "소리 없이 땅을 적시는 봄비", gift: "남이 놓친 결을 먼저 느껴요. 조용히 스며들어 사람의 마음을 바꾸는 힘이 있어요.", shade: "생각이 생각을 불러 밤이 길어져요.", help: "걱정은 종이에 옮겨 적고 내일 할 일과 나눠 두면 도움이 돼요." },
};
const STRENGTH = {
  strong: "타고난 기운이 강해서, 누가 열어 주길 기다릴 때보다 스스로 판을 벌일 때 운이 붙어요.",
  weak: "타고난 기운이 섬세해서, 배움과 사람이 뒤를 받쳐 줄 때 운이 크게 자라요.",
};

/** 용신 오행을 생활에서 쓰는 법 */
const ELEMENT_USE: Record<ElementKey, { flow: string; action: string }> = {
  wood: { flow: "새로 배우고 뻗어 나가는 자리에서 막힌 일이 풀려요", action: "아침에 나무가 있는 길을 20분 걷고 새로 시작할 일 한 줄을 적기" },
  fire: { flow: "드러내고 말하고 햇볕을 쬐는 자리에서 막힌 일이 풀려요", action: "한낮에 햇볕을 쬐며 하고 싶은 말을 한 사람에게 건네기" },
  earth: { flow: "정리하고 약속을 지키는 자리에서 막힌 일이 풀려요", action: "방 한 곳을 비우고 미뤄 둔 약속 날짜를 확정하기" },
  metal: { flow: "끊고 다듬고 마무리하는 자리에서 막힌 일이 풀려요", action: "끝내지 못한 일 하나를 마감하고 필요 없는 지출 하나를 끊기" },
  water: { flow: "쉬고 듣고 깊이 생각하는 자리에서 막힌 일이 풀려요", action: "잠들기 한 시간 전 화면을 끄고 따뜻한 물로 몸을 풀기" },
};

type TenGod = "비견" | "겁재" | "식신" | "상관" | "편재" | "정재" | "편관" | "정관" | "편인" | "정인";
const TEN_GOD_PAIR: Record<string, [TenGod, TenGod]> = {
  self: ["비견", "겁재"], output: ["식신", "상관"], wealth: ["편재", "정재"], officer: ["편관", "정관"], parent: ["편인", "정인"],
};
const isYang = (stem: string) => STEMS.indexOf(stem) % 2 === 0;
function tenGodOf(dayStem: string, stem: string): TenGod {
  const relation = relationOf(STEM_EL[dayStem], STEM_EL[stem]) as string;
  return TEN_GOD_PAIR[relation][isYang(dayStem) === isYang(stem) ? 0 : 1];
}
const TEN_GOD: Record<TenGod, { theme: string; open: string; hard: string; action: string }> = {
  비견: { theme: "나와 닮은 사람이 곁에 서는 기운", open: "같은 목표를 가진 이와 손을 잡으면 혼자 하던 일이 두 배로 빨라져요.", hard: "비슷한 사람과 몫을 다투게 돼요. 역할과 나눌 몫을 먼저 글로 남기면 관계도 일도 지켜져요.", action: "함께할 한 사람을 정하고 서로 맡을 일을 나눠 적기" },
  겁재: { theme: "경쟁이 달아오르며 주머니가 열리는 기운", open: "승부가 걸린 자리에서 평소보다 큰 배짱이 나와요. 망설이던 도전장을 낼 때예요.", hard: "기분에 끌려 쓴 돈과 급히 선 보증이 오래 남아요. 큰돈은 하룻밤 재운 뒤 내놓으세요.", action: "큰 지출은 하루 미루고 빌려주는 돈의 한도를 정하기" },
  식신: { theme: "손끝에서 결실이 나오는 기운", open: "꾸준히 만들던 것이 먹고사는 힘으로 바뀌어요. 솜씨를 보여 줄수록 복이 따라와요.", hard: "편안함에 기대어 손이 느려져요. 하루 분량을 작게 정해 두면 흐름이 살아나요.", action: "매일 같은 시간에 만들 분량을 하나로 정해 채우기" },
  상관: { theme: "재능과 말이 밖으로 터져 나오는 기운", open: "남다른 생각이 사람들 눈에 띄어요. 글과 말로 나를 알리기에 알맞은 때예요.", hard: "바른말이 윗사람과의 마찰로 돌아와요. 하고 싶은 말은 질문으로 바꿔 건네면 뜻이 통해요.", action: "보여 줄 결과물 하나를 공개하고 날 선 말은 하루 뒤에 보내기" },
  편재: { theme: "큰돈과 기회가 밖에서 흘러드는 기운", open: "움직인 만큼 새 거래와 인연이 걸려들어요. 발품을 파는 사람이 판을 가져가요.", hard: "들어오는 길만큼 새는 길도 넓어져요. 벌 돈보다 잃어도 되는 돈을 먼저 정하세요.", action: "새로 만날 거래처나 자리 두 곳에 먼저 연락하기" },
  정재: { theme: "성실히 쌓은 것이 값으로 돌아오는 기운", open: "꼬박꼬박 해 온 일이 안정된 수입과 신용으로 굳어요. 계약과 저축을 다지기 좋아요.", hard: "작은 손익에 매여 큰 흐름을 놓쳐요. 아낄 항목 하나와 쓸 항목 하나를 함께 정하면 균형이 잡혀요.", action: "고정 지출을 점검하고 자동으로 모이는 돈길 만들기" },
  편관: { theme: "거센 바람처럼 시험이 닥치는 기운", open: "남들이 피하는 일을 맡아 이름을 얻어요. 높은 자리가 내 이름을 부르는 때예요.", hard: "책임이 한꺼번에 몰려 몸이 먼저 신호를 보내요. 맡은 일의 순서를 셋까지만 정하고 나머지는 내려놓으세요.", action: "맡은 일 가운데 하나를 덜어 내고 잠드는 시간을 고정하기" },
  정관: { theme: "자리와 이름이 바르게 서는 기운", open: "규칙을 지켜 온 사람에게 승진·합격·인정이 찾아와요. 공식적인 자리에 이름을 올리세요.", hard: "지켜야 할 틀이 늘어 숨이 막혀요. 반드시 지킬 원칙 하나만 남기면 어깨가 가벼워져요.", action: "지원서·보고·신고처럼 공식 절차가 있는 일을 먼저 매듭짓기" },
  편인: { theme: "남다른 직감과 깊은 공부가 열리는 기운", open: "파고들던 분야에서 남이 못 본 길이 보여요. 혼자 몰입하는 시간이 곧 실력이 돼요.", hard: "생각이 깊어져 시작이 늦어져요. 준비가 절반쯤 되었을 때 작게 내보이면 의심이 걷혀요.", action: "관심 분야 하나를 골라 배운 것을 한 장으로 정리하기" },
  정인: { theme: "귀한 손이 나를 받쳐 주는 기운", open: "스승·문서·어른의 도움이 제때 닿아요. 자격과 배움에 힘을 쏟으면 오래 남아요.", hard: "기대는 마음이 커져 내 걸음이 더뎌져요. 도움을 받은 날 바로 하나를 실행하면 복이 이어져요.", action: "믿는 어른이나 전문가에게 물어볼 질문 세 개를 적어 찾아가기" },
};

const DIRECTION: Record<DirectionKey, { ko: string; gives: string; asks: string; action: string }> = {
  career: { ko: "일과 자리", gives: "이름과 책임이 함께 커지는 길이에요.", asks: "평가받는 자리가 늘어 어깨가 굳어요. 맡을 일의 범위를 먼저 글로 받아 두면 도움이 돼요.", action: "이 자리에서 얻고 싶은 것 세 가지와 물러설 조건 하나를 적기" },
  venture: { ko: "내 힘으로 여는 일", gives: "머릿속에만 있던 것이 세상에 나오는 길이에요.", asks: "벌이는 속도를 돈이 따라오지 못해요. 잃어도 되는 금액을 먼저 정하면 도움이 돼요.", action: "첫 손님 한 명에게 보여 줄 가장 작은 결과물 만들기" },
  study: { ko: "배움", gives: "지금 쌓은 것이 오래 나를 지켜 주는 길이에요.", asks: "결실이 늦어 조급해져요. 석 달 뒤 확인할 작은 시험이나 결과물을 정하면 도움이 돼요.", action: "배울 과목 하나와 매일 앉을 시간을 정하기" },
  relationship: { ko: "사람 사이", gives: "내 편이 되어 줄 사람을 얻는 길이에요.", asks: "다 맞춰 주다 마음이 닳아요. 들어줄 일과 거절할 일을 나눠 두면 도움이 돼요.", action: "먼저 연락할 사람 한 명에게 고마웠던 일을 전하기" },
  love: { ko: "사랑", gives: "마음을 나눌 사람과 한 걸음 가까워지는 길이에요.", asks: "상대의 작은 반응에 하루가 흔들려요. 바라는 것을 짐작 대신 말로 꺼내면 도움이 돼요.", action: "둘이 보낼 시간을 정하고 전하고 싶은 말을 한 문장으로 다듬기" },
  wealth: { ko: "돈", gives: "흩어진 돈이 모이는 자리를 만드는 길이에요.", asks: "불리고 싶은 마음이 앞서 손이 빨라져요. 들어갈 금액과 나올 때를 먼저 적어 두면 도움이 돼요.", action: "한 달 동안 새는 돈 한 줄을 찾아 끊기" },
  health: { ko: "몸 돌보기", gives: "잃어버린 기력을 되찾아 다음 일을 맞을 몸을 만드는 길이에요.", asks: "처음에 무리해 며칠 만에 멈춰요. 열 번 중 일곱 번만 지켜도 되는 약속으로 낮추면 도움이 돼요.", action: "매일 20분 걷고 잠드는 시간을 같게 맞추기" },
  rest: { ko: "쉼과 정비", gives: "비운 자리에 새 기운이 들어오는 길이에요.", asks: "쉬면서도 뒤처질까 마음이 급해져요. 쉬는 기간의 끝 날짜를 정해 두면 도움이 돼요.", action: "이번 주 반나절을 비워 아무 약속도 넣지 않기" },
};
const STANCE: Record<PathStance, { pull: string; gives: string; asks: string; action: string }> = {
  move: { pull: "새로 나아가는 걸음", gives: "고여 있던 물이 새 물길을 만나는 걸음이에요.", asks: "떠나는 마음이 앞서 뒷정리가 흐려져요. 옮기기 전에 매듭지을 일 두 가지를 먼저 적어 두면 도움이 돼요.", action: "옮겨 갈 날짜를 정하고 그 전에 끝낼 일 두 가지를 매듭짓기" },
  stay: { pull: "지금 자리를 지키는 걸음", gives: "뿌리가 한 겹 더 깊이 내려가는 걸음이에요.", asks: "기다림이 길어지면 마음이 먼저 식어요. 다시 판단할 날짜를 달력에 적어 두면 도움이 돼요.", action: "지키기로 한 기간을 정하고 그동안 바꿀 것 한 가지를 시작하기" },
};

function temperament(saju: SajuCompassReading): ConsultChapter {
  const { stem, element, strong } = saju.dayMaster;
  const row = DAY_MASTER[stem];
  const use = ELEMENT_USE[saju.yongsin.element];
  return {
    role: "temperament",
    title: `타고난 결 — ${STEMS_KO[STEMS.indexOf(stem)]}${EL_KO[element]}(${stem}${EL_HAN[element]}) 일간`,
    paragraphs: [
      `당신은 ${withJosa(row.image, "으로")} 태어났어요. ${row.gift} ${STRENGTH[strong ? "strong" : "weak"]}`,
      `${row.shade} ${row.help}`,
      `이 사주의 문을 여는 열쇠는 ${elementKo(saju.yongsin.element)} 기운이에요. ${use.flow}.`,
    ],
  };
}

const PHASE_LABEL: Record<PhaseKey, string> = { now: "지금", d30: "30일 뒤", d90: "90일 뒤", y1: "1년 뒤", y3: "3년 뒤" };

function phaseConsults(saju: SajuCompassReading, keys: readonly PhaseKey[]): PhaseConsult[] {
  const day = saju.dayMaster.stem;
  const used = new Set<TenGod>();
  let previous: SajuPhase | null = null;
  return keys.map((key) => {
    const phase = saju.phases[key];
    const unit = phase.scope === "month" ? "월" : "년";
    const title = `${PHASE_LABEL[key]} · ${pillarKo(phase.pillar)}${unit}`;
    const same = previous?.pillar === phase.pillar && previous.scope === phase.scope;
    previous = phase;
    // 절기가 아직 안 바뀌어 앞 시점과 같은 달이면 같은 풀이를 되풀이하지 않는다.
    if (same) return { key, title, facts: phase.facts, paragraphs: [`${pillarKo(phase.pillar)}월의 기운이 이때까지 이어져요. 방향을 새로 틀기보다 앞에서 시작한 일을 매듭지을 때예요.`] };
    const god = tenGodOf(day, phase.pillar[0]);
    const row = TEN_GOD[god];
    const repeated = used.has(god);
    used.add(god);
    const lead = `${withJosa(god, "이")} 하늘에 떠요. ${row.theme}이에요.`;
    const body = repeated
      ? (phase.verdict === "good" ? "앞서 만난 같은 별이 더 큰 판으로 돌아와요. 그때 시작한 일을 넓히세요." : "앞서 만난 같은 별이 다시 시험해요. 그때 정한 원칙을 그대로 지키면 흔들리지 않아요.")
      : phase.verdict === "good" ? row.open : phase.verdict === "caution" ? row.hard : `${row.open} 다만 ${row.hard}`;
    return { key, title, facts: phase.facts, paragraphs: [lead, body] };
  });
}

/** 가장 열린 때와 가장 조심할 때. 같은 순항도면 먼저 오는 때를 고른다. */
function extremes(saju: SajuCompassReading, keys: readonly PhaseKey[]) {
  const ranked = keys.map((key) => saju.phases[key]);
  return {
    best: ranked.reduce((a, b) => (b.momentum > a.momentum ? b : a)),
    low: ranked.reduce((a, b) => (b.momentum < a.momentum ? b : a)),
  };
}

function phasePractice(saju: SajuCompassReading, keys: readonly PhaseKey[]): ConsultPractice[] {
  const seen = new Set<string>();
  const rows: ConsultPractice[] = [];
  for (const key of keys) {
    const phase = saju.phases[key];
    const god = tenGodOf(saju.dayMaster.stem, phase.pillar[0]);
    if (seen.has(god)) continue;
    seen.add(god);
    rows.push({ period: PHASE_LABEL[key], action: TEN_GOD[god].action, why: `${pillarKo(phase.pillar)}의 ${god} 기운을 쓰는 법이에요.` });
  }
  rows.push({ period: "틈틈이", action: ELEMENT_USE[saju.yongsin.element].action, why: `이 사주를 살리는 ${elementKo(saju.yongsin.element)} 기운을 채워요.` });
  return rows;
}

function sajuOf(field: DirectionField): SajuCompassReading | null {
  return field.raw.saju?.saju ?? null;
}

export function futureSimConsult(field: DirectionField): CompassConsult | null {
  const saju = sajuOf(field);
  if (!saju) return null;
  const keys: PhaseKey[] = ["now", "d30", "d90", "y1"];
  const { best, low } = extremes(saju, keys);
  return {
    temperament: temperament(saju),
    phases: phaseConsults(saju, keys),
    answer: {
      role: "answer",
      title: "언제 움직일까요",
      paragraphs: best.momentum === low.momentum
        ? [`네 시점의 순항도가 ${best.momentum}으로 고르게 흘러요. 때를 고르기보다 마음먹은 날을 시작하는 날로 삼으세요.`]
        : [
          `${withJosa(PHASE_LABEL[best.key], "이")} 네 때 가운데 가장 넓게 열려요. 순항도 ${best.momentum}${endsWithVowel(best.momentum) ? "예요" : "이에요"}. 큰 결정과 첫 약속은 이때에 놓으세요.`,
          `${withJosa(PHASE_LABEL[low.key], "은")} 순항도 ${numberWith(low.momentum, "으로")} 물결이 가장 높아요. 새 일을 벌이지 말고 이미 가진 것을 단단히 묶어 두면 다음 바람을 온전히 받아요.`,
        ],
    },
    practice: phasePractice(saju, keys),
  };
}

export function voyageConsult(field: DirectionField): CompassConsult | null {
  const saju = sajuOf(field);
  if (!saju) return null;
  const keys: PhaseKey[] = ["d30", "d90", "y1", "y3"];
  const { y1, y3, now } = saju.phases;
  const answer: string[] = [];
  if (now.decade && y3.decade) {
    const god = tenGodOf(saju.dayMaster.stem, now.decade[0]);
    answer.push(`지금 건너는 큰 바다는 ${pillarKo(now.decade)} 대운이에요. ${withJosa(god, "이")} 이끄는 십 년이라 ${withJosa(TEN_GOD[god].theme, "이")} 항해 내내 바탕에 깔려요.`);
    if (y3.decade !== now.decade) {
      const next = tenGodOf(saju.dayMaster.stem, y3.decade[0]);
      answer.push(`3년 안에 바다가 바뀌어요. ${pillarKo(y3.decade)} 대운이 열리며 ${withJosa(TEN_GOD[next].theme, "이")} 새 물길이 돼요. 짐을 가볍게 하고 갈아탈 준비를 하세요.`);
    }
  } else {
    answer.push("태어난 성별을 알려 주지 않아 십 년 단위 대운은 짚지 않았어요. 이 항로는 달과 해의 운으로 그렸어요.");
  }
  const gap = y3.momentum - y1.momentum;
  answer.push(gap > 4
    ? `순항도는 1년 뒤 ${y1.momentum}에서 3년 뒤 ${numberWith(y3.momentum, "으로")} 올라가요. 내년에는 뿌리를 내리고, 크게 펼칠 일은 3년 뒤에 맞추세요.`
    : gap < -4
      ? `순항도는 1년 뒤 ${y1.momentum}에서 3년 뒤 ${numberWith(y3.momentum, "으로")} 잦아들어요. 펼칠 일은 내년 안에 꺼내고, 그 뒤에는 거둔 것을 지키세요.`
      : `1년 뒤 ${numberWith(y1.momentum, "과")} 3년 뒤 ${numberWith(y3.momentum, "으로")} 바람의 세기가 비슷해요. 서두르지 않고 같은 속도로 가는 사람이 멀리 닿는 항로예요.`);
  return {
    temperament: temperament(saju),
    phases: phaseConsults(saju, keys),
    answer: { role: "answer", title: "이 항해가 닿는 곳", paragraphs: answer },
    practice: phasePractice(saju, keys),
  };
}

export interface CrossroadConsult {
  temperament: ConsultChapter;
  answer: ConsultChapter;
  paths: [ConsultChapter, ConsultChapter];
  practice: ConsultPractice[];
}

const strongest = (facts: readonly ScoreFact[], sign: 1 | -1) =>
  facts.filter((fact) => fact.points * sign > 0).sort((a, b) => (b.points - a.points) * sign)[0] ?? null;

export function crossroadConsult(field: DirectionField, result: CrossroadResult): CrossroadConsult | null {
  const saju = sajuOf(field);
  if (!saju) return null;
  const rec = result.options.find((opt) => opt.id === result.recommended)!;
  const other = result.options.find((opt) => opt.id !== result.recommended)!;
  // 같은 방향을 두고 나아감과 지킴만 다르면 두 길을 가르는 것은 자세의 근거다.
  const deciding = rec.direction === other.direction
    ? saju.stance[rec.stance] : rec.stance === other.stance ? saju.directions[rec.direction] : rec.facts;
  const push = strongest(deciding, 1) ?? strongest(rec.facts, 1);
  const weigh = strongest(other.facts, -1);
  const sameDirection = rec.direction === other.direction;
  return {
    temperament: temperament(saju),
    answer: {
      role: "answer",
      title: "두 길 앞에서",
      paragraphs: [
        `지금 먼저 잡을 길은 ‘${rec.labelKey}’ 쪽이에요. ${rec.total === other.total ? `별들을 겹쳐 본 힘은 ${numberWith(rec.total, "으로")} 같고, 사주가 이 길을 먼저 가리켜요.` : `별들을 겹쳐 본 힘이 ${rec.total} 대 ${numberWith(other.total, "으로")} 이 길에 모여요.`}`,
        ...(push ? [`이 길을 미는 힘은 이것이에요. ${push.ko}`] : []),
        ...(weigh && weigh.id !== push?.id ? [`‘${other.labelKey}’ 쪽에는 걸리는 돌이 있어요. ${weigh.ko}`] : []),
        result.gap <= 3 ? "두 길의 힘이 바짝 붙어 있어요. 먼저 잡은 길을 석 달 걸어 보고 다른 길의 문은 닫지 마세요." : "",
      ].filter(Boolean),
    },
    paths: result.options.map((opt) => ({
      role: "analysis" as const,
      title: `‘${opt.labelKey}’ — ${DIRECTION[opt.direction].ko}, ${STANCE[opt.stance].pull}`,
      // 두 길이 같은 주제면 주제 설명은 한 번만 하고 둘째 길은 걸음의 성격으로 말한다.
      paragraphs: sameDirection && opt.id === "B"
        ? [STANCE[opt.stance].gives, STANCE[opt.stance].asks]
        : [DIRECTION[opt.direction].gives, DIRECTION[opt.direction].asks],
    })) as [ConsultChapter, ConsultChapter],
    practice: [
      { period: "오늘", action: DIRECTION[rec.direction].action, why: `${DIRECTION[rec.direction].ko}의 힘을 먼저 깨워요.` },
      { period: "이번 주", action: STANCE[rec.stance].action, why: rec.stance === "move" ? "날짜가 정해져야 옮겨 가는 힘이 모여요." : "기한이 있는 기다림이 힘이 돼요." },
      { period: "이번 달", action: ELEMENT_USE[saju.yongsin.element].action, why: `이 사주를 살리는 ${elementKo(saju.yongsin.element)} 기운을 채워요.` },
    ],
  };
}

/** 점수 내역을 보관함에 남기는 한 줄. 화면의 내역 목록과 같은 값이다. */
export const factLine = (fact: ScoreFact, ko: boolean) => `${fact.points > 0 ? "+" : "−"}${Math.abs(fact.points)} ${ko ? fact.ko : fact.glyph}`;
export const FACT_BASE_LINE = `사주 ${BASE_SCORE}점에서 시작해 아래 근거만큼 움직였어요.`;
export const practiceLines = (rows: readonly ConsultPractice[]) => rows.map((row) => `${row.period} — ${row.action} (${row.why})`).join("\n");
