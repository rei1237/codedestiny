/**
 * `/saju/free` 초간단 만세력 결과 문구.
 *
 * 톤: docs/context/design-canon.md — 감성·위트·한 줄로 콕 찌르기, 역학 용어는 최소, 해요체.
 * 이모지는 🌸·🦁만, 유아어 금지. 겁주기·확정적 금전 예언·결제 압박 금지.
 * 표(일간 10 · 십신 10 · 12운성 12 · 재물 시크릿 10)가 하나라도 비면 테스트가 막는다.
 */
import type { ElementKey, FreeSajuShinsalItem, HeavenlyStem, TenGod, TwelveLifeStage } from "./compute";

export type CopyLine = { title: string; line: string };

/** subject·topic 은 이름 뒤 조사(이/가, 은/는). */
export const ELEMENT_LABEL: Record<ElementKey, { name: string; hanja: string; image: string; subject: string; topic: string }> = {
  wood: { name: "나무", hanja: "木", image: "자라는 힘", subject: "가", topic: "는" },
  fire: { name: "불", hanja: "火", image: "드러내는 힘", subject: "이", topic: "은" },
  earth: { name: "흙", hanja: "土", image: "버티는 힘", subject: "이", topic: "은" },
  metal: { name: "쇠", hanja: "金", image: "끊어 내는 힘", subject: "가", topic: "는" },
  water: { name: "물", hanja: "水", image: "스며드는 힘", subject: "이", topic: "은" },
};

/** 올해 키워드 — 올해 천간이 내 일간에게 어떤 관계(십신)인지. */
export const YEAR_KEYWORD_BY_TEN_GOD: Record<TenGod, CopyLine> = {
  비견: { title: "어깨를 나란히", line: "서로의 몫을 인정하는 동료와 힘을 모으기 좋은 해예요. 일이 어려워져도 곁을 지키는 의리가 신뢰가 돼요." },
  겁재: { title: "경쟁에서 연대로", line: "서로 앞서거니 뒤서거니 하는 사이에서 용기가 생겨요. 불리한 자리에 선 친구 편에 설 때 그 승부욕은 의리가 되기도 해요." },
  식신: { title: "손에 익은 솜씨", line: "익숙한 일을 오래 다듬어 온 시간이 힘을 발휘해요. 즐거운 마음으로 돌아올 여유가 있을 때 꾸준함도 살아나요." },
  상관: { title: "다르게 말할 용기", line: "남들이 지나친 불편함을 알아차리기 쉬워요. 바꾸고 싶은 이유를 상대가 이해할 때 재치가 설득력이 돼요." },
  편재: { title: "사람과 기회를 잇는 눈", line: "서로 다른 사람과 자원을 잇는 데서 기회가 보여요. 각자가 기꺼이 내어 줄 수 있는 몫이 분명하면 협업이 오래가요." },
  정재: { title: "지켜 가는 신뢰", line: "이미 가진 것을 꾸준히 관리하는 힘이 돋보여요. 상황이 달라져도 지키고 싶은 약속이 무엇인지가 좋은 기준이에요." },
  편관: { title: "결단이 필요한 자리", line: "갑자기 생긴 빈자리를 메우는 판단력이 빛날 수 있어요. 한 번 맡은 책임을 앞으로도 전부 떠안을 이유는 없어요." },
  정관: { title: "함께 지키는 기준", line: "꾸준히 약속을 지켜 온 모습이 신뢰로 이어질 수 있어요. 내게만 엄격한 규칙이라면 그 부담까지 혼자 감당할 필요는 없어요." },
  편인: { title: "남들이 놓친 단서", line: "익숙한 설명에 의문을 품을 때 새로운 관점이 열려요. 확인된 사실과 짐작을 가를 수 있다면 섬세함이 통찰이 돼요." },
  정인: { title: "배움이 남는 관계", line: "믿을 만한 사람에게 배운 내용이 뜻밖의 상황에서 도움이 될 수 있어요. 익힌 원리를 내 사정에 맞게 쓸 때 판단에 자신이 붙어요." },
};

/** 타고난 무기 — 일간(태어난 날의 천간) 10종. */
export const WEAPON_BY_DAY_STEM: Record<HeavenlyStem, CopyLine & { symbol: string }> = {
  甲: { symbol: "큰 나무", title: "곧은 추진력", line: "방향을 정하면 끝까지 밀어붙여요. 꺾이지 않는 게 장점이자 약점이라, 가끔은 휘어 주는 것도 전략이에요." },
  乙: { symbol: "덩굴 꽃", title: "어디서든 피어나는 적응력", line: "바위틈에서도 길을 찾아내요. 약해 보인다고 얕본 사람들이 나중에 제일 놀라요." },
  丙: { symbol: "한낮의 태양", title: "숨길 수 없는 존재감", line: "들어서기만 해도 분위기가 밝아져요. 모두를 비추느라 정작 나를 챙기는 걸 자주 잊어요." },
  丁: { symbol: "촛불", title: "한 사람을 녹이는 집중력", line: "넓게보다 깊게 비춰요. 내 사람이라고 정한 순간부터 끝까지 따뜻한 타입이에요." },
  戊: { symbol: "큰 산", title: "흔들리지 않는 믿음직함", line: "말수가 적어도 다들 기대요. 가끔은 나도 힘들다고 말해도 산은 무너지지 않아요." },
  己: { symbol: "기름진 밭", title: "사람을 키우는 품", line: "옆에 있으면 다들 자라요. 남을 키우는 그 재능, 이번엔 나한테도 한 번 써 보세요." },
  庚: { symbol: "다듬기 전의 쇠", title: "결단의 칼", line: "미적거리는 걸 못 참아요. 그 직진이 일을 끝내요. 말투만 살짝 다듬으면 무적이에요." },
  辛: { symbol: "보석", title: "1%를 알아보는 눈", line: "남들이 놓친 디테일이 보여요. 예민하다는 말은 칭찬으로 들어도 돼요." },
  壬: { symbol: "큰 바다", title: "판을 읽는 시야", line: "멀리 보고 크게 움직여요. 생각이 너무 많아질 땐 일단 한 걸음이 정답이에요." },
  癸: { symbol: "봄비", title: "스며드는 공감력", line: "말 안 해도 상대 마음을 먼저 알아채요. 남의 비까지 다 맞아 주다 지치지 않게만 조심해요." },
};

/** 12운성 한 줄 — 일간이 일지에서 어떤 상태인지. 무거운 이름(병·사·묘·절)도 겁주지 않고 기질로 읽는다. */
export const LIFE_STAGE_LINE: Record<TwelveLifeStage, CopyLine> = {
  장생: { title: "새싹 모드", line: "시작하는 힘을 타고났어요. 처음 해 보는 일에서 유독 빛나요." },
  목욕: { title: "변신 모드", line: "꾸미고 바꾸는 감각이 있어요. 매력이 자꾸 새어 나오는 타입이에요." },
  관대: { title: "도전 모드", line: "자신감이 옷처럼 잘 맞아요. 일단 해 보고 배우는 쪽이에요." },
  건록: { title: "자립 모드", line: "내 힘으로 설 때 제일 편해요. 기대기보다 기대게 해 주는 사람이에요." },
  제왕: { title: "정점 모드", line: "기세가 세요. 앞에 서면 일이 풀리지만, 쉬는 법도 같이 배워야 오래 가요." },
  쇠: { title: "노련 모드", line: "힘을 아껴 쓸 줄 알아요. 조용히 결과를 내는 어른스러움이 있어요." },
  병: { title: "섬세 모드", line: "남의 아픔에 먼저 반응해요. 그 감수성이 사람을 살리는 재능이에요." },
  사: { title: "몰입 모드", line: "한 가지에 깊이 빠져요. 겉은 고요해도 머릿속은 늘 바빠요." },
  묘: { title: "저장 모드", line: "모으고 간직하는 힘이 있어요. 오래 아껴 온 것에서 운이 나와요." },
  절: { title: "리셋 모드", line: "끊을 땐 확실히 끊어요. 덕분에 새 판을 누구보다 빨리 짜요." },
  태: { title: "상상 모드", line: "가능성을 품고 있어요. 아직 안 꺼낸 카드가 제일 많은 타입이에요." },
  양: { title: "보호 모드", line: "사랑받으며 자라는 기운이에요. 주변의 도움을 자연스럽게 끌어당겨요." },
};

/** 재물 시크릿 키워드 — 일간과 재성(일간이 다스리는 오행) 기준. 공유 버튼을 누르면 열린다. */
export const WEALTH_SECRET_BY_DAY_STEM: Record<HeavenlyStem, CopyLine> = {
  甲: { title: "뿌리내린 자리의 돈", line: "당신에게 돈은 자리에서 와요. 한곳에 오래 뿌리내린 일, 꾸준히 지켜 온 관계가 재물 그릇이 돼요." },
  乙: { title: "작은 밭 여러 개", line: "한 방보다 여러 갈래가 맞아요. 작게 나눠 키운 수입 줄기가 모여서 숲이 돼요." },
  丙: { title: "값을 먼저 알아보는 눈", line: "당신의 돈은 가치를 매기는 데서 나와요. 남들이 지나친 물건, 사람, 아이디어의 값을 먼저 알아봐요." },
  丁: { title: "다듬어서 빛내는 손", line: "거친 걸 정교하게 바꾸는 순간 돈이 붙어요. 마감 품질이 곧 당신의 몸값이에요." },
  戊: { title: "막지 않고 돌리는 그릇", line: "돈은 쌓아 두기보다 돌릴 때 커지는 타입이에요. 사람과 정보가 오가는 길목에 서 있으면 돼요." },
  己: { title: "스며드는 관계 자산", line: "당신의 재물은 사람 사이로 스며들어요. 연락 한 통, 안부 한 줄이 나중에 기회로 돌아와요." },
  庚: { title: "키워서 거두는 나무", line: "당장 회수보다 자라나는 쪽에 걸 때 유리해요. 배움, 사람, 오래 갈 프로젝트가 당신의 재물 나무예요." },
  辛: { title: "취향이 수익이 되는 길", line: "당신이 고른 것엔 이유가 있어요. 그 안목을 기록이나 큐레이션으로 꺼내 보세요." },
  壬: { title: "드러날 때 붙는 돈", line: "보일 때 돈이 붙는 타입이에요. 숨어서 잘하기보다 보여 주면서 잘하는 쪽이 재물 흐름을 키워요." },
  癸: { title: "꺼지지 않는 작은 불씨", line: "확 타오르기보다 오래 켜 두는 쪽이에요. 작아도 끊기지 않는 수입 하나가 든든한 난로가 돼요." },
};

/** 재성 오행이 원국에 몇 개 드러났는지에 따른 덧붙임(확정 예언이 아니라 감 잡는 법). */
export function wealthPresenceLine(count: number): string {
  if (count <= 0) return "원국 겉에는 이 기운이 보이지 않아요. 그래서 일부러 찾아 나설 때 더 크게 체감하는 타입이에요.";
  if (count <= 2) return "원국에 알맞게 들어 있어요. 감을 잡기 쉬우니 작게 자주 시험해 보세요.";
  return "원국에 넉넉해요. 기회는 많은 편이라 무엇을 고를지 기준을 세우는 게 핵심이에요.";
}

/** 보이는 여섯·여덟 글자의 분포. 같은 개수의 오행은 함께 읽는다. */
export function elementBalanceLine(counts: Record<ElementKey, number>): string {
  const keys = Object.keys(ELEMENT_LABEL) as ElementKey[];
  const total = keys.reduce((sum, key) => sum + counts[key], 0);
  if (total !== 6 && total !== 8) return "오행을 셀 수 있는 명식이 아직 완성되지 않았어요.";
  const scope = total === 6 ? "태어난 시각을 뺀 여섯 글자" : "네 기둥의 여덟 글자";
  const max = Math.max(...keys.map(key => counts[key]));
  const top = keys.filter(key => counts[key] === max).map(key => ELEMENT_LABEL[key]);
  const names = top.map(el => `${el.name}(${el.hanja})`).join("·");
  const lead = `${scope}에서 ${names}${top[top.length - 1].subject} ${top.length > 1 ? "각각 " : ""}${max}글자로 가장 많아요.`;
  const missing = keys.filter(key => counts[key] === 0).map(key => ELEMENT_LABEL[key]);
  const distribution = missing.length
    ? `${missing.map(el => el.name).join("·")}${missing[missing.length - 1].topic} 이 글자들에 보이지 않아요.`
    : "다섯 기운이 모두 한 번 이상 보여요.";
  const reflection = top.length === 1 ? `${top[0].image}이 최근에 도움이 됐던 때를 떠올려 보세요.`
    : `${top.map(el => el.image).join("·")} 가운데 요즘 어느 쪽을 자주 쓰는지 살펴보세요.`;
  return `${lead} ${distribution} ${reflection}`;
}

/** 신살 한 줄에 이름을 적는 상한. 넘치면 "외 n가지"로 줄인다(전체는 만세력 표에서 본다). */
export const FREE_SAJU_SHINSAL_MAX = 6;

/** 원국 신살 한 줄 — 이름과 자리만 알려 주고 길흉은 판정하지 않는다(명식 상세 페이지 FAQ 와 같은 태도). */
export function shinsalSummaryLine(items: FreeSajuShinsalItem[]): string {
  if (!items.length) return "원국에서 바로 보이는 귀인·길신·주의 신살은 없어요. 없다고 해서 부족하거나 운이 나쁜 건 아니에요.";
  const shown = items.slice(0, FREE_SAJU_SHINSAL_MAX).map((item) => `${item.name}(${item.places.join("·")})`).join(", ");
  const rest = items.length - FREE_SAJU_SHINSAL_MAX;
  return `원국에서 신살 ${items.length}가지를 찾았어요. ${shown}${rest > 0 ? ` 외 ${rest}가지` : ""}. 신살은 이름과 자리만 보여 주는 참고 표시라, 하나만 보고 좋고 나쁨을 정하지 않아요.`;
}
