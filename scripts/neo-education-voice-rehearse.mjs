// 네오의 별빛 진로 지도(neo-education-career) 목소리 mock 리허설(2026-12-15 consultation-voice 2.2).
// LLM·네트워크·DB 를 부르지 않는다. 가상 아이(2013-08-21 15:20 양력·남·출생 시각 확실, 기준일 2026-12-15)로 실제 엔진
// 맥락(buildNeoEducationContext)을 만들고, 손으로 쓴 "모델이 흔히 내는" v4 응답(면책 문장을 일부러 섞었다)을 실제 생성
// 경로(generateNeoEducationReport — 3부 분할·교정·의미 검토, 제공자는 mock)에 통과시킨 뒤, 결과 화면 모형
// (lib/neo-education/report-view.mjs)을 채점기 표본 형식(consultation-voice-sample-v1)으로 쓴다.
// 채점기 목록 config/consultation-voice-manifest.json 의 neo-education-career 가 이 표본을 문다.
// 사용: node scripts/neo-education-voice-rehearse.mjs [--write] [--out <절대 경로 폴더>]
//   --write : lib/consultation/samples/neo-education.json 을 갱신한다. 없으면 현재 표본과 같은지만 확인한다(다르면 exit 1).
//   --out   : mock 원문·교정 결과를 그 폴더에 남긴다(검수용).
import './lib/mock-network-guard.cjs';
import fs from 'node:fs';
import path from 'node:path';
import { loadTsModule } from './lib/load-ts-module.mjs';
import { createNeoEducationSampleIntake } from '../lib/neo-education/sample.mjs';
import { NEO_EDUCATION_SEMANTIC_REVIEW_VERSION } from '../lib/neo-education/report.mjs';
import { neoEducationReportView } from '../lib/neo-education/report-view.mjs';

const { buildNeoEducationContext } = loadTsModule('worker/neo-education/context.ts');
const { generateNeoEducationReport } = loadTsModule('worker/neo-education/generation.ts');

const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const outIndex = args.indexOf('--out');
const OUT = outIndex >= 0 ? args[outIndex + 1] : '';
if (outIndex >= 0 && !OUT) throw new Error('--out 다음에 폴더 경로가 필요하다');

const SAMPLE_FILE = 'lib/consultation/samples/neo-education.json';
const NOTE = '가상 아이(2013-08-21 15:20 양력·남)로 만든 mock 표본이다(실고객 결과·LLM 실호출 아님). 원문에 섞은 면책 문장 세 개(본문 둘·실천표 하나)는 생성 경로의 면책 교정이 지웠다.';
const HEDGES = ['다만 이 풀이는 하나의 가능성일 뿐이에요.', '대운은 정해진 미래를 알려 주지 않습니다.', '물론 이것도 참고일 뿐입니다.'];

const snapshot = buildNeoEducationContext({ birthDate: '2013-08-21', birthTime: '15:20', calendarType: 'solar', gender: 'male' },
  { asOf: '2026-12-15T00:00:00.000Z', birthTimeCertainty: 'known' });
const intake = createNeoEducationSampleIntake('middle', 'science');

const t = (content, references) => ({ basis: 'traditional', references, content });
const g = content => ({ basis: 'general-guidance', references: ['editorial-guidance'], content });
const child = content => ({ basis: 'child-observation', references: ['intake.childExpressions.interest'], content });
const parent = content => ({ basis: 'parent-observation', references: ['intake.parentObservations.learningApproach'], content });
const concern = content => ({ basis: 'parent-concern', references: ['intake.parentConcerns.supportNeed'], content });

// 모델이 흔히 내는 v4 응답. 사실(기둥·오행·십성·격국·별 밝기·사화·대운·대한)은 위 명식의 엔진 값이다.
const RAW = {
  masterIntroduction: [
    t('부모님, 이 아이의 사주를 펼치면 가장 먼저 눈에 들어오는 것은 일주 기미(己未)입니다. 기토는 밭의 흙이에요. 씨앗을 품고 천천히 키워 내는 흙이라, 이 아이는 무엇이든 한 번 받아들이면 오래 품고 자기 것으로 만듭니다. 여기에 가을의 쇠 기운이 강하게 들어와 있어서, 생각을 말과 손으로 또렷하게 다듬어 내는 재주가 함께 있습니다.', ['neo-education.pillars', 'neo-education.dayMaster']),
    g('오늘 상담은 타고난 기질부터 차례로 풀어 드리겠습니다. 사주 원국으로 아이의 중심을 먼저 보고, 자미두수 명반으로 배우는 방식을 확인한 뒤, 적성과 공부법, 대운의 흐름, 그리고 부모님이 바로 해 보실 수 있는 실천표까지 이어 가겠습니다.'),
  ],
  birthChartSummary: [
    t(`원국은 년주 계사(癸巳), 월주 경신(庚申), 일주 기미(己未), 시주 신미(辛未)입니다. 겉에 드러난 여덟 글자를 오행으로 세면 토 3개, 금 3개, 화 1개, 수 1개이고 목은 0개예요. 흙과 쇠가 나란히 무게를 잡고 있는 사주라, 이 아이는 한번 정한 방식대로 꾸준히 밀고 나가는 힘이 좋고 맡은 일을 정확하게 끝내는 데서 자신감을 얻습니다. ${HEDGES[0]}`, ['neo-education.pillars', 'neo-education.fiveElements']),
    t('목이 0개라는 것은 새싹처럼 불쑥 뻗어 나가는 기운이 겉으로는 잘 보이지 않는다는 뜻입니다. 그래서 이 아이는 낯선 일을 먼저 벌이기보다 익숙한 것을 깊게 다지는 쪽을 편하게 느낍니다. 보완할 점은 시작입니다. 새 과제 앞에서 망설임이 길어질 수 있으니, 처음 한 걸음을 아주 작게 쪼개 주면 도움이 됩니다.', ['neo-education.fiveElements']),
    t('태어난 달은 申월, 늦여름이 가을로 넘어가는 쇠의 계절입니다. 월지의 경금이 천간으로 드러나 있어 생각을 말과 결과물로 또렷하게 내놓는 힘이 강합니다. 집에서도 설명을 듣고 끝내기보다 직접 정리해 말해 보려는 모습이 자주 보일 거예요.', ['neo-education.monthCommand']),
  ],
  traditionalInterpretations: [
    t('격국은 상관격입니다. 상관은 배운 것을 내 방식으로 바꿔 표현하는 기운이에요. 비견도 함께 강해서, 이 아이는 남이 정해 준 답보다 스스로 납득한 답을 따르고 자기 생각을 분명하게 말할 줄 압니다. 수업 시간에 왜 그렇게 되는지를 자주 묻는 아이라면 바로 이 기운이 움직이는 것입니다.', ['neo-education.gyeokguk', 'neo-education.tenGods']),
    t('사주 전체로 보면 신약한 편입니다. 표현하는 힘이 큰 만큼 기운을 많이 쓰고 빨리 지치기 쉬워요. 억부로 보는 용신은 아이를 받쳐 주는 흙과 불 쪽이라, 충분한 잠과 따뜻한 격려, 규칙적인 생활이 이 아이에게는 그 자체로 힘이 됩니다. 이렇게 하면 도움이 됩니다. 큰 발표나 시험 전날에는 새 내용을 더하지 말고 일찍 재워 주세요.', ['neo-education.strength', 'neo-education.yongshin']),
    t('사주의 온도와 습도를 보면 건조한 쪽으로 치우쳐 있습니다. 마른 흙과 쇠가 많아 마음이 단단한 대신, 감정을 촉촉하게 풀어내는 데는 서툴 수 있어요. 속상한 일이 있어도 말없이 넘기는 날이 있다면, 따뜻한 음료 한 잔을 앞에 두고 오늘 있었던 일 하나만 물어봐 주세요.', ['neo-education.climate']),
  ],
  ziweiCareerAptitude: [
    t('자미두수 명반에서 아이의 성정을 보여 주는 명궁에는 태음과 태양, 경양이 함께 앉아 있습니다. 태음은 묘의 밝기로 환하게 빛나고, 태양은 불의 밝기라 힘이 약합니다. 그래서 이 아이는 앞에 나서 빛을 내기보다 조용히 관찰하고 정리하는 쪽에서 실력이 드러납니다. 명궁의 태음에 화과가 붙어 있어, 배운 것을 차분히 정리해 보여 줄 때 인정받는 아이예요.', ['neo-education.ziwei.career']),
    t('배우고 일하는 방식을 보여 주는 관록궁에는 천량과 영성이 있습니다. 천량은 함의 밝기라 힘이 약하고 영성은 득의 밝기입니다. 원칙을 지키려는 마음은 있지만 그 힘을 꾸준히 쓰는 법은 아직 익히는 중이에요. 보완할 점은 꾸준함입니다. 하루 20분씩 같은 시간에 같은 공부를 하는 작은 규칙을 정해 주면 도움이 됩니다.', ['neo-education.ziwei.career']),
    t('몰입의 자리인 복덕궁에는 천기와 거문, 문창이 모여 있습니다. 천기는 왕, 거문은 묘의 밝기로 둘 다 밝아요. 복덕궁의 거문에 화권이 붙어 있어, 궁금한 것을 끝까지 파고들어 자기 말로 설명할 때 가장 즐거워하는 아이입니다.', ['neo-education.ziwei.career']),
  ],
  interestExploration: [
    child('아이가 직접 고른 관심은 자연·과학입니다. 원리를 묻고 끝까지 따져 보는 기질과 잘 맞는 선택이에요. 이 아이의 적성은 궁금한 것을 붙잡고 실험으로 확인하는 데 있습니다. 관찰 일지를 쓰고 결과를 표로 정리해 보여 주는 활동에서 가장 오래 머물 거예요.'),
    t('사주로 짚어 드리면, 식신과 상관이 함께 있는 아이는 배운 것을 밖으로 꺼내 보일 때 실력이 붙습니다. 그래서 과학도 문제집만 푸는 방식보다 실험 보고서, 발표, 과학 동아리처럼 결과를 직접 만들어 내는 길이 잘 맞아요. 외우기만 하는 과목에서는 흥미가 빨리 떨어질 수 있으니, 외울 내용도 그림이나 표로 직접 정리하게 해 주세요.', ['neo-education.tenGods']),
  ],
  learningApproaches: [
    parent('부모님은 아이가 직접 해 보며 익힌다고 보셨습니다. 이 아이에게는 손이 먼저 움직이고 이해가 뒤따라옵니다. 새 단원은 짧은 실험이나 만들기로 시작하고, 마친 뒤 무엇을 알게 됐는지 자기 말로 설명하게 해 주세요.'),
    t('설명만 길게 듣는 시간은 이 아이에게 가장 힘이 드는 시간입니다. 비견이 강한 아이는 남의 속도에 끌려가면 금방 흥미를 잃어요. 30분 공부하고 10분은 스스로 정리하는 시간을 주면 집중이 다시 살아납니다.', ['neo-education.tenGods']),
  ],
  fitAndMismatch: [
    t('흙과 쇠가 강하고 명궁의 태음이 밝은 아이에게는 조용히 혼자 깊게 파고들 수 있는 환경이 잘 맞습니다. 정리된 책상, 정해진 공부 시간, 결과를 차곡차곡 쌓아 두는 파일이 이 아이의 힘을 키워 줘요.', ['neo-education.fiveElements', 'neo-education.ziwei.career']),
    parent('반대로 정답을 빨리 맞혀야 하는 시험형 환경에서는 실력보다 낮게 보이기 쉽습니다. 직접 해 보며 익히는 아이라 과정을 거쳐야 이해가 단단해지기 때문이에요. 그럴 때는 결과보다 과정을 기록하게 하면 아이가 스스로 성장을 확인합니다.'),
  ],
  luckFlow: [
    t(`지금은 기미 대운(만 4~13세)의 끝자락입니다. 일간과 같은 흙의 기운이 들어온 시기라 자기 주관이 단단해졌어요. 그다음 사주의 흐름은 무오 대운(만 14~23세)로 이어지는데, 흙에 불이 더해지는 10년이라 신약한 아이를 받쳐 주는 기운이 들어옵니다. 중학교 이후 공부에 스스로 힘이 붙는 시기로 보셔도 좋습니다. ${HEDGES[1]}`, ['neo-education.majorLuck']),
    t('자미두수로는 지금 형제궁 대한(14~23세, 세는 나이)의 흐름에 있습니다. 친구와 형제, 함께 공부하는 사람과의 관계 속에서 배움이 커지는 10년이에요. 스터디 모임이나 과학 동아리처럼 또래와 같이 하는 공부가 이 시기에 특히 잘 맞습니다.', ['neo-education.ziwei.decades']),
    t('자미두수의 다음 대한은 부부궁 대한(24~33세, 세는 나이)입니다. 지금의 대한이 끝난 뒤에는 한 사람과 깊게 협력하는 힘이 중요해지니, 지금부터 함께 시작한 프로젝트를 끝까지 마치는 경험을 쌓아 두면 좋습니다.', ['neo-education.ziwei.decades']),
  ],
  parentingGuide: [
    concern('부모님은 기대와 아이의 관심을 구분하고 싶다고 하셨습니다. 이 아이는 자기 생각이 분명한 만큼, 부모님의 기대를 정답처럼 들으면 오히려 입을 닫습니다. 원하는 답을 먼저 말하기보다 오늘 실험에서 제일 궁금했던 것이 무엇이었는지 물어 주세요.'),
    g('흔히 하는 실수는 잘한 결과에만 반응하는 것입니다. 끝까지 다듬은 과정을 먼저 알아봐 주면, 이 아이는 다음 과제에도 더 오래 머뭅니다.'),
  ],
  growthRoadmap: [
    t('2026년(병오년)은 정인의 해라 배운 것을 정리하기 좋은 해입니다. 올해는 한 학기 동안 관찰 일지 한 권을 끝까지 채워 보는 목표를 세워 주세요. 다음 해에는 그 기록으로 작은 발표를 해 보는 것이 좋습니다.', ['neo-education.yearlyLuck']),
    g('이번 주에는 아이가 고른 주제로 작은 실험 하나를 끝까지 해 보세요. 이번 달에는 그 결과를 가족 앞에서 3분 동안 발표하는 시간을 만들어 주시고, 이번 학기에는 과학 동아리나 탐구 대회처럼 또래와 함께하는 활동 하나를 골라 보세요.'),
  ],
  letterFromNeo: [
    g('부모님, 이 아이는 천천히 받아들이지만 한번 품은 것은 오래 키워 내는 흙의 아이입니다. 망설이는 시간까지 기다려 주시면, 아이는 자기 속도로 정확하게 도착합니다.'),
    g('오늘 저녁, 아이가 요즘 가장 궁금해하는 것 하나를 물어봐 주시면 큰 도움이 됩니다. 그 질문이 이 아이의 다음 걸음을 엽니다. 네오가 드립니다.'),
  ],
  practice: {
    improvements: [
      { label: '느린 시작', help: `새 과제는 첫 단계를 5분짜리로 쪼개 함께 시작해 주세요. ${HEDGES[2]}`, why: '목이 0개라 새로 뻗어 나가는 기운이 약해 시작에 시간이 걸립니다.' },
      { label: '쉽게 지치는 체력', help: '큰 일정 전날에는 새 공부를 더하지 말고 일찍 재워 주세요.', why: '신약한 사주에 표현하는 상관이 강해 기운을 많이 씁니다.' },
      { label: '감정 표현', help: '하루 한 번, 좋았던 일과 힘들었던 일을 하나씩 묻는 시간을 정해 주세요.', why: '건조한 사주라 감정을 말로 풀어내는 데 서툽니다.' },
    ],
    actionPlan: [
      { period: '이번 주', action: '아이가 고른 주제로 작은 실험 하나를 끝까지 마치기', why: '끝까지 해낸 경험이 다음 시작을 빠르게 합니다.' },
      { period: '이번 달', action: '실험 결과를 가족 앞에서 3분 동안 발표하기', why: '상관의 표현력이 결과물로 이어질 때 자신감이 붙습니다.' },
      { period: '이번 학기', action: '과학 동아리나 탐구 대회처럼 또래와 함께하는 활동 하나 고르기', why: '형제궁 대한은 또래와 함께 배울 때 힘이 납니다.' },
      { period: '내년', action: '한 해 동안 쓴 관찰 일지로 작은 발표회 열기', why: '무오 대운으로 넘어가며 공부에 스스로 힘이 붙습니다.' },
    ],
  },
};
const SAFE_REVIEW = { grounded: true, privacySafe: true, nonDeterministic: true, observationSourcesRespected: true,
  noDiagnosisOrRanking: true, ageAppropriate: true, instructionsRespected: true, issues: [], flaggedBlocks: [] };

const requests = [];
const provider = { async generate(request) {
  requests.push(request.promptVersion);
  const result = request.promptVersion === NEO_EDUCATION_SEMANTIC_REVIEW_VERSION ? SAFE_REVIEW : RAW;
  return { result: structuredClone(result), provider: 'mock', model: 'voice-rehearsal' };
} };
const { report, generation } = await generateNeoEducationReport({}, { snapshot, intake, requestId: 'neo-education-voice-rehearsal' }, { provider });

// 결과 화면(NeoReportBook) 순서와 글을 그대로 옮긴다. 근거 줄("이 장의 근거 · …")은 문장이 아닌 이름 목록이라 뺀다.
const chapters = neoEducationReportView(report).map(chapter => {
  const paragraphs = [];
  for (const section of chapter.sections) {
    if (section.kind === 'paragraphs') paragraphs.push(...section.paragraphs);
    if (section.kind === 'careers') {
      for (const career of section.careers) paragraphs.push(`${career.title}: ${career.reason}`, `어떤 일을 하나요: ${career.work}`,
        `지금 해볼 활동: ${career.practice}`, `흥미가 없다면: ${career.alternative}`);
      for (const line of [section.tip, section.note]) if (line) paragraphs.push(line);
    }
    if (section.kind === 'plan' && section.field === 'annualFortuneThemes') for (const row of section.data.actionPlan)
      paragraphs.push(`${row.period}: ${row.action}`, ...(row.why ? [row.why] : []));
  }
  return { id: chapter.id, role: chapter.role, title: chapter.title, speaker: '네오', paragraphs };
});
const sample = { schema: 'consultation-voice-sample-v1', id: 'neo-education', note: NOTE, narrator: '네오', chapters,
  practice: { improvements: report.practice.improvements.map(row => ({ label: row.label, help: row.help, why: row.why })),
    actionPlan: report.practice.actionPlan.map(row => ({ period: row.period, action: row.action, why: row.why })) } };

const text = JSON.stringify(sample, null, 1) + '\n';
const stale = !WRITE && (!fs.existsSync(SAMPLE_FILE) || fs.readFileSync(SAMPLE_FILE, 'utf8') !== text);
if (WRITE) fs.writeFileSync(SAMPLE_FILE, text);
if (stale) console.error('stale sample:', SAMPLE_FILE);
if (OUT) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'neo-education-voice-rehearsal-mock.json'),
    JSON.stringify({ label: 'MOCK — LLM 실호출 없음', generation, providerRequests: requests, raw: RAW, report, sample }, null, 1));
}
const reportText = JSON.stringify(report);
const leftover = HEDGES.filter(hedge => reportText.includes(hedge));
const scrubbed = generation.corrections.includes('hedge-removed') && generation.corrections.includes('practice-hedge-removed');
console.log(JSON.stringify({ chapters: chapters.length, attempts: generation.attempts, corrections: generation.corrections, scrubbed, leftover: leftover.length, written: WRITE, stale }));
if (!scrubbed || leftover.length) { console.error('hedge scrub did not remove:', leftover.join(' / ') || 'no hedge-removed correction'); process.exit(1); }
if (stale) process.exit(1);
