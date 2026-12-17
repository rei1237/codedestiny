// 반려동물 사주 리포트·궁합의 "알아봐 주기 먼저"(2026-12-17 2-5b, docs/context/trait-first.md).
// 사람용 성향 원고(직업·연애 장면)는 쓰지 않는다. 이 아이의 계산된 기질(종·품종·명식의 강한 기운과 부족한 기운)로 이 아이를 알아보고, 보호자가 도울 행동으로 잇는다.
// 8지표·오늘의 운세는 날마다 바뀌는 값이라 타고난 기질의 근거로 쓰지 않는다.
// 🔴 새 기록의 seed 에서만 쓴다. 저장값(answerVoice)이 없는 기록은 예전 지시문 그대로다.
import { appendAnswerVoice } from './consultation-answer-contract.js';
import { recognitionBlock } from './recognition-first.js';

const OLD_TONE = '문장은 보호자에게 직접 말하듯 가능성과 관찰 조건을 구분해 담백하게 씁니다. 과장·미사여구·이모지는 쓰지 마세요.';
const NEW_TONE = "문장은 보호자에게 직접 말하듯 담백하게 씁니다. 이 아이의 타고난 기질은 [사실]을 근거로 현재형으로 분명히 말하고, 지금 상태를 예로 들 때만 '만약 ~라면' 같은 조건형을 씁니다. 과장·미사여구·이모지는 쓰지 마세요.\n이 상담에서 알아볼 대상은 이 아이입니다. 아래 계약의 '이 사람'은 이 아이로 읽고, 보호자의 사정은 지어내지 마세요.";
const ORDER = (who) => `\n이 부분은 아래 공통 순서보다 이 순서를 먼저 따릅니다: 보호자가 매일 보는 ${who}의 장면 → 사람들이 오해하기 쉬운 점 → ${who}가 지키려는 것 → 장점 → 같은 뿌리의 약한 곳과 보호자가 바로 도울 행동. 첫 한두 문단 안에 마치고, 남은 분량은 근거와 새 장면으로 깊게 씁니다.`;

const facts = (blueprint) => {
  const name = blueprint.name || '이 아이';
  const breed = blueprint.breed && blueprint.breed.key !== 'generic' ? `, ${blueprint.breed.labelKo}${blueprint.breed.note ? ` — ${blueprint.breed.note}` : ''}` : '';
  return [`${name}: ${blueprint.species.labelKo}(${blueprint.species.keywords.slice(0, 3).join('·')})${breed}`,
    `${name}의 명식에서 가장 강한 기운 ${blueprint.balance.excessElement}, 가장 부족한 기운 ${blueprint.balance.usefulElement}`];
};

/** 새 판 seed. seeded 는 예전 seed 결과, voice 는 recognitionVoice 결과(있을 때만 부른다). */
export function petRecognitionSeed(seeded, voice, baseSystemPrompt) {
  const report = seeded.kind === 'report';
  const rows = report ? facts(seeded.blueprint) : [...facts(seeded.pets[0]), ...facts(seeded.pets[1]),
    `두 아이의 오행 관계: ${seeded.pets[0].name || '첫째'}→${seeded.pets[1].name || '둘째'} ${seeded.compat.elementRelation.aToB} / ${seeded.pets[1].name || '둘째'}→${seeded.pets[0].name || '첫째'} ${seeded.compat.elementRelation.bToA}`];
  const block = recognitionBlock(report ? '이 아이의 타고난 기질' : '두 아이의 타고난 기질', rows,
    report ? '기본 기질 부분의 첫 문단에서 이 근거로 이 아이를 알아본다.' : '첫 부분에서 이 근거로 두 아이를 차례로 알아본 뒤 둘이 만날 때의 장면으로 잇는다.');
  const first = report ? 'personality:0' : 'overview:0';
  return {
    ...seeded,
    prompt: `${seeded.prompt}\n\n${block}`,
    systemPrompt: appendAnswerVoice(baseSystemPrompt.replace(OLD_TONE, NEW_TONE), voice, { service: 'pet-saju-ai', reading: 'natal', locale: 'ko' }),
    tasks: seeded.tasks.map((task) => (task.id === first ? { ...task, prompt: task.prompt + ORDER(report ? '이 아이' : '두 아이 각각') } : task)),
    answerVoice: voice,
  };
}
