// 연이 운명 상담(가디언, fortune-chat-consultation) 목소리 mock 리허설(2026-12-15 consultation-voice 2.1d).
// LLM·네트워크·DB 를 부르지 않는다. 가상 프로필로 실제 계산 맥락(buildGuardianFortuneContext)을 만들고, 손으로 쓴
// "모델이 흔히 내는" JSON 결과(면책 문장과, 2.1f 실호출처럼 '이렇게 하면 도움이 돼요'를 따옴표로 인용한 꼴을 일부러 섞었다)를
// 실제 검증·교정(validateAndNormalizeGuardianFortuneResult, 유료 경로 preserveShort)에 통과시킨 뒤 채점기 표본 형식(consultation-voice-sample-v1)으로 쓴다. 채점기 목록
// config/consultation-voice-manifest.json 의 fortune-chat-consultation 이 이 표본을 문다.
// 사용: node scripts/guardian-voice-rehearse.mjs [--write] [--out <절대 경로 폴더>]
//   --write : lib/consultation/samples/guardian-*.json 을 갱신한다. 없으면 현재 표본과 같은지만 확인한다(다르면 exit 1).
//   --out   : 원문·교정문을 그 폴더에 남긴다(검수용).
import './lib/mock-network-guard.cjs';
import fs from 'node:fs';
import path from 'node:path';
import { buildGuardianFortuneContext } from '../worker/lib/guardian-fortune-context.js';
import { validateAndNormalizeGuardianFortuneResult } from '../worker/lib/guardian-fortune-result.js';

const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const outIndex = args.indexOf('--out');
const OUT = outIndex >= 0 ? args[outIndex + 1] : '';
if (outIndex >= 0 && !OUT) throw new Error('--out 다음에 폴더 경로가 필요하다');

const NOTE = '가상 프로필로 만든 mock 표본이다(실고객 결과·LLM 실호출 아님). 원문에 섞은 면책 문장은 guardian-fortune-result 의 면책 교정이 지웠다.';
const PROFILE = {
  birthDate: '1994-03-21', birthTime: '07:40', calendarType: 'solar', gender: 'female',
  birthPlace: { city: '서울', country: 'KR', latitude: 37.5665, longitude: 126.978, timezone: 'Asia/Seoul' },
  targetDate: '2026-12-15', locale: 'ko-KR',
};

const FAMILIES = {
  'guardian-yeoni': {
    input: { category: 'saju', mode: 'yeoni', topic: 'love', concern: '요즘 마음이 가는 사람이 있는데 먼저 다가가도 될까요?' },
    raw: {
      title: '봄볕처럼 먼저 건네는 마음',
      openingLine: '네, 먼저 다가가도 괜찮아요. 지금은 큰 고백보다 가벼운 안부 한 줄로 문을 여는 쪽이 당신의 흐름과 잘 맞아요. 사주는 미래를 단정하지 않습니다.',
      innerState: ['당신은 丙火 일간이에요. 한낮의 해처럼 마음이 생기면 숨기지 못하고 먼저 빛을 비추는 사람이지요. 월지가 卯라 목기가 왕한 한봄에 태어나, 그 불을 계속 지펴 주는 나무가 곁에 넉넉해요.', '오행으로 보면 화 3, 목 2로 따뜻한 기운이 넘치고 금은 0이라, 마음을 재고 따지기보다 느낀 대로 움직이는 쪽이 훨씬 자연스러워요. 십성에서는 겁재가 1.7로 가장 두드러져서, 좋아하는 사람 앞에서도 내 방식과 자존심을 쉽게 내려놓지 않는 면이 있어요.'],
      coreReading: '지금의 흐름을 보면 26세부터 35세까지 이어지는 甲子 대운이 편인으로 들어와 있어요. 편인은 생각이 깊어지고 혼자 마음을 곱씹는 시간을 늘리는 기운이라, 원래는 먼저 다가가는 당신이 요즘 유난히 망설이는 이유가 여기에 있어요. 2026년 丙午 세운은 비견이라 나와 같은 불이 한 번 더 들어오는 해예요. 마음을 표현할 힘은 충분하고, 오히려 너무 세게 비출까 봐 걱정하는 쪽에 가까워요. 이 해석은 하나의 가능성일 뿐이에요. 원국의 묘술합은 좋아하는 사람과 천천히 묶이는 인연의 결을 보여 주니, 서두르지 않아도 관계가 자리를 잡을 여지가 있어요.',
      topicAdvice: ['그런데 이 뜨거움이 지나치면 상대가 답할 틈도 없이 내 이야기를 다 쏟아 버리기 쉬워요. 겁재가 강한 사람은 서운함이 생기면 먼저 거리를 두고 자존심을 지키려 하고요. 병임충과 진술충처럼 부딪히는 기운도 원국에 있어서, 일정이 겹치거나 연락이 늦어지는 날에는 작은 일에도 마음이 크게 흔들려요.', '이럴 때는 말을 꺼내기 전에 한 박자 쉬어, \'이렇게 하면 도움이 돼요\'라는 원칙을 지켜 보세요. 첫 연락은 질문 하나로 끝나는 짧은 안부로 보내고, 답이 오면 그 사람의 속도에 맞춰 한 번 더 이어 가 보세요. 서운한 마음이 들면 거리를 두기 전에 오늘은 내가 좀 바빴다고 내 사정을 한 문장으로 먼저 말해 보세요.'],
      cautionPattern: '답장이 늦어지는 날, 그 한 번의 침묵을 관계 전체의 대답처럼 받아들이는 패턴을 조심하세요. 그런 날에는 휴대폰을 잠시 내려놓고 산책처럼 몸을 쓰는 일로 불기운을 식히는 편이 좋아요. 사주 해석에는 분명한 한계가 있어요.',
      luckyAction: '오늘 저녁, 그 사람과 나눴던 대화 가운데 가장 편했던 주제 하나를 떠올려 짧은 안부로 보내 보세요.',
      evidenceLines: [
        '丙火 일간, 卯월 한봄 — 목기가 왕해 마음을 먼저 표현하는 힘이 큽니다.',
        '오행 화 3·목 2·금 0 — 따지기보다 느낀 대로 움직이는 결입니다.',
        '십성 겁재 1.7 — 내 방식과 자존심을 지키려는 마음이 강합니다.',
        '甲子 대운(26~35세, 편인) — 생각이 깊어지고 망설임이 늘어나는 시기입니다.',
        '2026년 丙午 세운(비견) — 표현할 힘이 한 번 더 들어오는 해입니다.',
      ],
      followUpQuestions: ['언제쯤 연락하면 부담이 덜할까요?', '서운할 때 먼저 꺼낼 말은 뭐가 좋을까요?', '2027년에는 관계가 어떻게 흘러갈까요?'],
      premiumCta: { reason: '관계의 반복 패턴을 더 깊이 보고 싶다면 연애 상담으로 이어갈 수 있어요.' },
      shareText: '연이가 내 마음의 속도를 다정하게 짚어 줬어.',
    },
  },
  'guardian-neo': {
    speaker: '네오',
    input: { category: 'ziwei', mode: 'neo', topic: 'money_work', concern: '지금 하는 일을 계속할지, 새 일을 시작할지 고민이에요.' },
    raw: {
      title: '지금 판을 지키며 다음 판을 짜는 해',
      openingLine: '결론부터 말할게요. 지금 하는 일은 계속 가져가고, 새 일은 그 옆에서 작게 시험해 보세요. 자미두수는 은유적 지표일 뿐이에요.',
      innerState: '당신의 명궁에는 천부가 앉아 있습니다. 천부는 곳간을 지키는 별입니다. 가진 것을 지키고 쌓는 감각을 타고났고, 판이 흔들릴 때 먼저 손해부터 계산하는 사람입니다. 주요 별에 자미와 칠살, 파군이 함께 보입니다. 그래서 안정만 고집하지도 않습니다. 판이 고이면 직접 엎고 새로 짜고 싶은 충동이 주기적으로 올라옵니다. 지키려는 천부와 깨려는 파군이 한 명반 안에서 서로 당기는 것, 그게 지금 고민의 뿌리입니다.',
      coreReading: '신궁이 재백궁에 놓여 있습니다. 나이가 들수록 돈을 다루는 방식에서 자기 존재를 확인하려는 마음이 커진다는 뜻입니다. 재백궁의 천월은 막힐 때 도와줄 사람이 나타나는 별이라, 혼자 버티기보다 사람을 통해 길이 열리는 구조입니다. 사화가 염정과 파군에 걸려 있어 일에서 변화를 만드는 힘도 분명합니다. 이 풀이로 미래를 예측할 수는 없습니다. 판세를 정리하면, 지금 일을 버릴 이유보다 새 일을 시험할 여유가 더 큽니다.',
      topicAdvice: '약점도 짚겠습니다. 천부가 강하면 잃을까 봐 결정을 미루고, 파군의 충동이 터지면 준비 없이 판을 엎습니다. 둘 다 손해입니다. 이렇게 하면 도움이 됩니다. 앞으로 석 달은 지금 일의 수입을 기준선으로 두고, 새 일은 주말이나 퇴근 뒤 몇 시간짜리 실험으로만 돌려 보세요. 석 달 뒤 새 일에서 처음 들어온 돈이 기준선의 어느 정도인지 확인하고, 그 숫자를 보고 다음 판을 정하면 됩니다.',
      cautionPattern: '조심할 패턴은 하나입니다. 지루함이 쌓인 날, 충동적으로 사표나 큰 지출로 답답함을 푸는 것입니다. 그런 날에는 결정을 하루 미루고, 바꾸고 싶은 이유를 메모장에 세 줄로 적어 두세요.',
      luckyAction: '오늘 지금 일에서 나오는 한 달 수입과 새 일에 쓸 수 있는 시간을 한 줄씩 적어 보세요. 그 두 줄이 다음 작전의 기준선입니다.',
      evidenceLines: [
        '명궁 천부 — 가진 것을 지키고 쌓는 감각입니다.',
        '주요 별 자미·칠살·파군 — 판이 고이면 새로 짜려는 충동이 있습니다.',
        '신궁 재백궁 — 돈을 다루는 방식에서 자기 존재를 확인합니다.',
        '재백궁 천월 — 막힐 때 사람을 통해 길이 열립니다.',
        '사화 염정·파군 — 일에서 변화를 만드는 힘이 있습니다.',
      ],
      followUpQuestions: ['새 일로 시험할 분야는 어떻게 고르면 좋을까요?', '석 달 뒤 판단 기준을 더 구체적으로 알려 주세요.', '지금 일에서 더 키울 수 있는 부분은 뭘까요?'],
      premiumCta: { reason: '수익과 역할의 구조를 더 자세히 보고 싶다면 다음 상담에서 이어갈 수 있어요.' },
      shareText: '네오가 지금 판과 다음 판의 기준선을 정리해 줬어.',
    },
  },
};

// 결과 화면(FortuneChatClient) 순서: 답 → 성향 → 흐름 → 약점과 도움이 되는 행동 → 반복 패턴 → 해볼 한 가지 → 근거.
const CHAPTERS = [
  ['answer', 'openingLine'], ['temperament', 'innerState'], ['reading', 'coreReading'], ['counsel', 'topicAdvice'],
  ['caution', 'cautionPattern'], ['action', 'luckyAction'],
];
const TITLES = { temperament: '타고난 성향', reading: '지금의 흐름', counsel: '약점과 고칠 점, 도움이 되는 행동', caution: '조심해서 볼 반복 패턴', action: '지금 해볼 한 가지' };

const samples = {};
const report = [];
for (const [id, family] of Object.entries(FAMILIES)) {
  const input = { ...PROFILE, ...family.input };
  const built = await buildGuardianFortuneContext(input, {});
  if (!built.ok) throw new Error(`${id}: context ${built.errorCode}`);
  const validated = validateAndNormalizeGuardianFortuneResult({ parsed: family.raw, input, context: built.context, preserveShort: true });
  if (!validated.ok) throw new Error(`${id}: ${validated.errorCode} ${validated.issues.join(',')}`);
  const value = validated.value;
  const speaker = family.speaker ? { speaker: family.speaker } : {};
  const chapters = CHAPTERS.map(([role, field], index) => ({
    id: `${role}-${index + 1}`, role, title: role === 'answer' ? value.title : TITLES[role], ...speaker, paragraphs: value[field].split('\n\n'),
  }));
  chapters.push({ id: `evidence-${chapters.length + 1}`, role: 'evidence', title: '읽은 근거', ...speaker, paragraphs: value.evidenceLines });
  samples[id] = { schema: 'consultation-voice-sample-v1', id, note: NOTE, narrator: '연이', question: family.input.concern, chapters };
  report.push({ id, scrubbed: validated.issues.includes('hedge_scrubbed'), helped: validated.issues.includes('help_joined'), issues: validated.issues, raw: family.raw, clean: value });
}

let stale = 0;
for (const [id, sample] of Object.entries(samples)) {
  const file = path.join('lib/consultation/samples', id + '.json'), text = JSON.stringify(sample, null, 1) + '\n';
  if (WRITE) fs.writeFileSync(file, text);
  else if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { stale++; console.error('stale sample:', file); }
}
if (OUT) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'guardian-rehearsal-mock.json'), JSON.stringify({ label: 'MOCK — LLM 실호출 없음', samples, corrections: report }, null, 1));
}
const notScrubbed = report.filter((row) => !row.scrubbed).map((row) => row.id);
const notHelped = report.filter((row) => !row.helped).map((row) => row.id);
console.log(JSON.stringify({ samples: Object.keys(samples).length, scrubbed: report.length - notScrubbed.length, helpJoined: report.length - notHelped.length, written: WRITE, stale }));
if (notScrubbed.length) { console.error('hedge scrub did not run for:', notScrubbed.join(', ')); process.exit(1); }
if (notHelped.length) { console.error('weakness → help join did not run for:', notHelped.join(', ')); process.exit(1); }
if (!WRITE && stale) process.exit(1);
