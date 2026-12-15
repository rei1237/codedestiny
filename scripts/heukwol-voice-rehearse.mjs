// 흑월의 경고(heukwol-warning-consultation) 4판 목소리 mock 리허설(2026-12-15 consultation-voice 2.3).
// LLM·네트워크·DB 를 부르지 않는다. 가상 명식(1985-06-11 11:30 양력·여, 乙丑 壬午 辛巳 癸巳, 대상 연도 2027)으로 실제 엔진
// 분석(buildHeukwolV3Analysis + 성향 블록)을 만들고, 손으로 쓴 "모델이 흔히 내는" 4판 응답(면책 문장 셋을 일부러 섞었다)을
// 실제 생성 경로(generateHeukwolChapterV3 deliveryPlanVersion 4 — 결정적 교정·면책 교정·실천표, 제공자는 mock)에 통과시킨 뒤
// 채점기 표본 형식(consultation-voice-sample-v1)으로 쓴다. 27장 중 대표 6장(판결·사주 성향·명반 성향·약점과 처방·6월·1년 작전표)이다.
// 라우트의 둘째 시도(완화)와 같은 모드로 돌린다: 분량·반복 재요청은 mock 에서 의미가 없고, 교정은 모두 돈다.
// 채점기 목록 config/consultation-voice-manifest.json 의 heukwol-warning-consultation 이 이 표본을 문다.
// 사용: node scripts/heukwol-voice-rehearse.mjs [--write] [--out <절대 경로 폴더>]
//   --write : lib/consultation/samples/heukwol.json 을 갱신한다. 없으면 현재 표본과 같은지만 확인한다(다르면 exit 1).
//   --out   : mock 원문·교정 결과를 그 폴더에 남긴다(검수용).
import './lib/mock-network-guard.cjs';
import fs from 'node:fs';
import path from 'node:path';
import { buildHeukwolV3Analysis } from '../worker/lib/heukwol-v3-analysis.js';
import { heukwolProfileBirth } from '../worker/lib/heukwol-analysis.js';
import { HEUKWOL_V4_CHAPTERS, generateHeukwolChapterV3 } from '../worker/lib/heukwol-report.js';
import { classifyHedgeSentence, splitSentences } from '../lib/consultation/hedge-scrub.mjs';

const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const outIndex = args.indexOf('--out');
const OUT = outIndex >= 0 ? args[outIndex + 1] : '';
if (outIndex >= 0 && !OUT) throw new Error('--out 다음에 폴더 경로가 필요하다');

const SAMPLE_FILE = 'lib/consultation/samples/heukwol.json';
const NOTE = '가상 명식(1985-06-11 11:30 양력·여)으로 만든 mock 표본이다(실고객 결과·LLM 실호출 아님). 27장 중 대표 6장이다. 원문에 섞은 면책 문장 셋(본문 둘·실천표 하나)은 생성 경로의 면책 교정이 지웠다.';
const HEDGES = ['물론 사주는 참고용일 뿐이에요.', '등급은 살펴볼 순서이지 사고가 날 확률이 아니에요.', '다만 이것도 하나의 가능성일 뿐이에요.'];
const QUESTION = '내년에 지인과 디자인 일을 시작해도 될까요?';
const analysis = buildHeukwolV3Analysis(heukwolProfileBirth({ gender: 'F', birth: { year: 1985, month: 6, day: 11, hour: 11, minute: 30, calType: 'solar', timeUnknown: false } }),
  2027, new Date('2026-11-06T00:00:00Z'), { temperament: true });

const RAW = {
  verdict: {
    warning: '지인과 일을 시작하는 건 막지 않아. 대신 6월부터 9월까지는 판을 키우지 마. 역할과 돈을 글로 나누고 2월에 시작해.',
    interpretation: ['결론부터 말할게요. 내년에 지인과 디자인 일을 시작해도 돼요. 시작은 2월에서 5월 사이에 하고, 6월부터 9월까지는 일을 넓히지 말고 지키는 쪽으로 가야 해요. 2027년 영역별 흐름을 보면 직장·일이 사주 경계 등급이고, 금전은 자미두수에서 경계예요. 일은 들어오는데 돈과 책임의 선이 흐려지기 쉬운 해라는 뜻이에요.',
      '현재 대운 丙戌은 정관과 정인이 함께 들어오는 10년이라, 당신에게 맡겨지는 책임이 커지고 평판을 지키려는 마음도 강해져요. 그래서 지인이 부탁하면 손해를 보면서도 떠안는 장면이 나오기 쉬워요.',
      '2027년 운의 중심 자리는 질액궁이라 몸의 리듬이 일정에 끌려가기 쉽고, 현재 대한 전택궁에서는 작업 공간과 고정비가 계속 신경 쓰여요.',
      '더 멀리 보면 가장 조심할 해는 2031년, 2034년, 2035년이에요. 2031년에는 인간관계와 직장이 함께 흔들리니, 지금 맺는 동업 약속이 그때까지 버틸 수 있게 처음부터 문서로 남겨 두세요. 다음 장부터 당신의 타고난 기질을 차근차근 풀어 줄게요.'],
    scene: '2월 20일 토요일 오전, 당신은 지인과 동네 공방 작업대에 마주 앉아요. 지인이 "수익은 반반, 일은 되는 대로 하자"고 말하면, 당신은 노트를 펴서 맡을 일과 정산 날짜를 한 줄씩 적자고 답해요. 그 자리에서 둘이 서명한 한 장이 여름의 다툼을 막아 줘요.',
    strategy: { doNow: '역할, 정산 비율, 끝나는 날짜를 한 장에 적고 둘 다 서명해. 시작은 2월에서 5월 사이로 잡아.', avoid: '6월부터 9월까지 새 거래처를 늘리거나 장비에 큰돈을 쓰지 마. 그 넉 달은 지키는 달이야.',
      stopSignal: '지인이 정산 날짜를 두 번 미루거나 돈 이야기를 피하면 멈춰. 그때는 새 일을 더 받지 마.', goSignal: '첫 정산이 약속한 날짜에 끝나고 역할표대로 일이 돌아가면 그때 다음 단계로 가.' },
    checkpoints: ['역할과 정산 날짜를 문서로 남겼는지 확인하기', '6월 전에 고정비 상한을 정했는지 확인하기', '첫 정산이 날짜대로 끝났는지 적어 두기'],
    evidenceIds: ['risk-2027', 'saju-daeun-current', 'ziwei-year-2027', 'risk-top'],
  },
  'temperament-saju': {
    warning: '너는 남의 기대를 먼저 짊어지는 사람이야. 그 힘이 너를 키웠지만, 쉬지 않으면 같은 힘이 너를 깎아. 긴장을 내려놓는 시간을 일정에 먼저 넣어.',
    interpretation: [`당신은 신금(辛金) 일간으로 태어났어요. 신금은 다듬어진 보석이나 날이 선 칼에 비유되는 기운이라, 결과물의 완성도와 디테일에 남보다 예민해요. 대충 넘어간 부분이 눈에 밟혀 끝까지 손을 대는 사람이고, 그 꼼꼼함이 당신의 이름값을 만들어 왔어요. ${HEDGES[0]}`,
      `그런데 당신은 午월, 한여름의 한가운데에서 태어났어요. 쇠가 불 옆에 놓인 셈이라 늘 열을 받는 자리에 서 있어요. 월령이 관성이고 격국은 편관격이에요. 편관은 압박과 위기, 책임을 뜻하는 십성이라, 당신은 어려운 일이 터졌을 때 오히려 집중력이 올라가고 남들이 피하는 과제를 떠맡아요. 위기에 강한 해결사, 그게 당신의 타고난 얼굴이에요.`,
      `문제는 강약이에요. 사주 전체로 보면 일간의 힘이 약한 신약이에요. 여덟 글자의 오행 분포를 세어 보면 화가 셋으로 가장 많고, 수가 둘, 목·토·금이 하나씩이에요. 나를 누르는 화는 많은데 나를 받쳐 주는 토와 금은 하나씩뿐이에요. 십성 무리로 보면 관성이 발달했고, 나와 같은 편인 비겁은 겉에 드러나지 않고 지장간에만 있어요. 책임은 계속 들어오는데 그 무게를 나눠 들 사람을 잘 찾지 못하는 구조예요. 그래서 당신은 힘들다는 말을 늦게 하고, 혼자 버티다 한꺼번에 지쳐요.`,
      `식신과 편재도 하나씩 있어요. 식신은 손으로 무언가를 만들어 내는 즐거움이라, 당신은 만들고 다듬는 일에서 회복하는 사람이에요. 편재는 판을 읽고 기회를 잡는 감각인데, 앞서 나가면 들어오는 기회를 다 잡으려다 감당할 범위를 넘기기 쉬워요.`,
      `원국 안의 관계도 이 성향을 설명해요. 년주와 일주 사이의 을·신 충(乙辛沖) 때문에, 오래된 관계에서 받은 기대와 지금의 내 방식이 부딪치는 일이 반복돼요. 년주와 월주 사이의 축·오 해(丑午害)는 가까운 사람에게 서운함이 쌓였다가 늦게 터지는 모습으로 나타나요.`,
      `그래서 당신에게 힘이 되는 기운은 용신 토·금이에요. 토는 규칙과 루틴, 금은 나와 같은 편인 사람과 도구예요. 매일 같은 시간에 하는 작은 루틴을 지키고, 일을 나눠 맡길 사람과 체크리스트를 곁에 두세요. 열기를 식혀 주는 수와 금도 필요하니, 하루에 한 번은 혼자 조용히 생각을 정리하는 시간을 두세요.`],
    scene: '3월 10일 수요일 밤, 당신은 집 거실 책상에서 노트북을 켜 둔 채 동료가 넘긴 수정 요청 목록을 혼자 다 고치고 있어요. 열한 시가 넘자 동료에게서 "내일 아침까지 가능할까요?"라는 메시지가 와요. 당신은 "네, 해 둘게요"라고 답하려다 손을 멈추고, 오늘 할 수 있는 두 가지만 적어 보내요.',
    strategy: { doNow: '오늘 맡은 일을 적고, 그중 하나는 다른 사람에게 넘겨. 넘길 사람이 없으면 마감을 하루 늦춰 달라고 말해.', avoid: '힘들다는 말을 미뤄 두고 밤을 새워 혼자 다 끝내는 선택은 하지 마.',
      stopSignal: '사흘 연속 자정을 넘겨 일하거나 주말에도 메신저를 못 끄면 멈춰.', goSignal: '매일 같은 시간에 일을 끝내는 날이 일주일 이어지면 그때 새 일을 받아.' },
    checkpoints: ['이번 주 맡은 일 중 넘긴 일이 있는지 확인하기', '자정 전에 일을 끝낸 날을 달력에 적어 두기', '힘들다는 말을 누구에게 했는지 적어 두기'],
    evidenceIds: ['saju-temperament-daymaster', 'saju-temperament-structure', 'saju-temperament-elements', 'saju-temperament-tengods'],
  },
  'temperament-ziwei': {
    warning: '너는 맡은 돈과 일을 끝까지 지키는 사람이야. 그 단단함이 가까운 사람 앞에서는 고집으로 보여. 부모님 일에는 마음보다 기준을 먼저 세워.',
    interpretation: ['명반으로 보면 당신의 명궁은 자(子) 자리에 무곡과 천부가 함께 앉아 있어요. 무곡은 왕지, 천부는 묘지에 있어 두 별 모두 힘이 좋아요. 무곡은 돈과 실행의 별이고 천부는 곳간을 지키는 별이라, 당신은 벌어들이는 힘과 지키는 힘을 함께 타고났어요. 계산이 빠르고 약속한 것은 끝까지 지키며, 한번 맡은 살림이나 프로젝트는 흔들리지 않게 붙들고 있어요. 보좌성 천괴가 명궁에 있어서 중요한 순간에 윗사람이나 선배의 도움을 받는 운도 있어요.',
      '신궁은 부부궁에 있어요. 신궁은 나이가 들수록 삶의 무게가 실리는 자리인데, 그 자리에 파군이 왕지로 앉아 있어요. 파군은 깨고 새로 짓는 별이라, 당신은 가까운 관계와 동반자 관계에서 큰 변화를 겪으며 자신을 다시 세워요.',
      '생년 사화를 보면 화록 천기가 전택궁에, 화권 천량이 노복궁에, 화과 자미가 관록궁에, 화기 태음이 부모궁에 들어 있어요. 화록이 전택궁에 있어 집과 공간에서 복이 들어오고, 화권 천량이 노복궁에 있어 동료와 후배를 이끄는 힘이 있어요. 화과 자미가 관록궁에 있으니 일에서 이름이 나고 평판으로 인정받아요.',
      '반대로 화기 태음이 부모궁에 있어서 부모님이나 윗사람에게 하지 못한 말이 오래 남아요. 그래서 당신은 일과 돈에서는 단단하지만, 윗사람과의 감정 문제는 혼자 삭이는 편이에요.',
      '부모님과 관련된 결정은 감정이 아니라 기준으로 정하고, 마음에 남은 말은 편지나 메모로 먼저 정리해 두면 관계가 훨씬 가벼워져요.'],
    scene: '4월 17일 토요일 오후, 당신은 부모님 댁 거실에서 어머니가 꺼낸 집수리 이야기를 듣고 있어요. 어머니가 "네가 알아서 해 줄 거지?"라고 묻자, 당신은 바로 답하지 않고 예산과 일정을 적어 와서 주말에 다시 이야기하자고 말해요.',
    strategy: { doNow: '부모님과 관련된 돈과 시간 기준을 한 줄로 적어 둬. 매달 얼마, 한 달에 몇 번까지처럼 숫자로 정해.', avoid: '부탁을 받은 자리에서 바로 알아서 하겠다고 답하지 마.',
      stopSignal: '윗사람의 일 때문에 내 일정이 두 주 연속 밀리면 멈추고 기준을 다시 말해.', goSignal: '정한 기준을 가족에게 말하고 서로 동의했으면 그때 도와.' },
    checkpoints: ['부모님 관련 지출 기준을 적어 두었는지 확인하기', '부탁에 바로 답하지 않고 하루를 두었는지 확인하기', '마음에 남은 말을 메모로 정리해 두기'],
    evidenceIds: ['ziwei-natal-life', 'ziwei-temperament-body', 'ziwei-natal-sihua'],
  },
  weakness: {
    warning: '네 약점은 혼자 다 떠안는 데서 시작해. 그다음엔 기회를 다 잡으려 하고, 마지막엔 서운함을 묵혀. 셋 다 오늘부터 고칠 수 있어.',
    interpretation: ['앞의 두 장을 겹쳐 보면 당신의 약점은 세 가지로 모여요. 첫째, 책임을 혼자 다 떠안아요. 십성 관성이 발달했고 격국이 편관격 신약이라, 들어오는 책임은 많은데 함께 들 비겁은 겉에 없어요. 명궁 무곡·천부도 맡은 것을 끝까지 지키는 별이라 내려놓는 법을 잘 몰라요. 그래서 일이 몰리면 밤을 새워서라도 혼자 끝내고, 그 뒤에 한꺼번에 지쳐요. 일을 받을 때마다 맡을 일과 넘길 일을 나눠 적고, 매주 하나는 반드시 다른 사람에게 넘기세요.',
      '둘째, 큰 기회 앞에서 범위를 넘겨요. 편재의 감각은 판을 읽는 힘이지만, 신약한 사주에서는 감당할 수 있는 크기보다 일을 크게 벌이기 쉬워요. 새 일을 받기 전에 쓸 시간과 돈의 상한, 그리고 멈출 기준을 먼저 정하세요.',
      '셋째, 가까운 사람에게 서운함을 늦게 꺼내요. 원국의 축·오 해(丑午害)와 생년 사화의 화기 태음이 부모궁에 든 구조가 겹쳐서, 윗사람이나 오래된 관계에 대한 서운함을 쌓아 두는 버릇이 있어요. 서운한 일은 일주일 안에 한 번은 말로 꺼내는 규칙을 두세요.',
      '이 세 가지를 지키는 바탕은 용신 토·금이에요. 정해진 시간에 같은 일을 하는 루틴과, 나를 도와줄 사람과 도구가 당신의 약점을 메워 줘요.'],
    scene: '5월 12일 수요일 저녁, 당신은 퇴근길 지하철 안에서 거래처 담당자의 전화를 받아요. 담당자가 "다음 주까지 하나만 더 부탁드려요"라고 하자, 당신은 메모 앱을 열어 이번 주에 이미 맡은 일 세 가지를 확인하고 "목요일에 일정 보고 답드릴게요"라고 말해요.',
    strategy: { doNow: '이번 주 맡은 일을 적고 넘길 일 하나에 동그라미를 쳐. 그 일을 오늘 안에 넘겨.', avoid: '새 일을 받을 때 시간과 돈의 상한을 정하지 않은 채 해 보겠다고 답하지 마.',
      stopSignal: '한 달 안에 새로 받은 일이 셋을 넘으면 멈추고 하나를 정리해.', goSignal: '넘긴 일이 제대로 굴러가고 내 일이 제때 끝나면 그때 새 제안을 들어.' },
    checkpoints: ['매주 넘긴 일이 하나 이상인지 확인하기', '새 일마다 상한과 멈출 기준을 적어 두기', '서운한 일을 일주일 안에 말했는지 확인하기'],
    practice: { improvements: [
      { label: '혼자 다 떠안기', help: '일을 받을 때 맡을 일과 넘길 일을 나눠 적고, 매주 하나는 다른 사람에게 넘기기', why: '관성이 발달한 편관격 신약에 비겁이 겉에 없어요' },
      { label: '범위를 넘기는 확장', help: '새 일을 받기 전에 쓸 시간·돈의 상한과 멈출 기준을 먼저 적기', why: '편재의 감각이 신약한 힘보다 앞서요' },
      { label: '늦게 꺼내는 서운함', help: `서운한 일은 일주일 안에 한 번 말로 꺼내고, 말하기 어려우면 메모로 먼저 정리하기. ${HEDGES[2]}`, why: '축·오 해와 부모궁 화기 태음이 겹쳐요' },
    ] },
    evidenceIds: ['saju-temperament-tengods', 'saju-temperament-structure', 'saju-temperament-useful'],
  },
  'month-6': {
    warning: '6월은 일에서 판이 흔들리는 달이야. 6월 6일부터 계약과 일정이 함께 무거워져. 새 약속보다 이미 한 약속을 먼저 지켜.',
    interpretation: [`6월은 직장·일이 위험 등급이고 금전이 경계 등급인 달이에요. 6월 6일에 절기가 바뀌면서 乙巳월에서 丙午월로 넘어가는데, 丙午월은 당신 원국의 午와 같은 글자가 하나 더 들어오는 달이라 압박을 뜻하는 관성의 열기가 한층 세져요.`,
      `6월 6일부터 30일까지 직장·일 경보가 이어지니, 이 기간에는 마감과 협업 일정이 한꺼번에 몰리기 쉬워요. ${HEDGES[1]}`,
      `자미두수로 보면 6월 1일부터 4일까지는 음력 4월, 6월 5일부터는 음력 5월이에요. 음력 4월 구간은 이 달에서 유일하게 숨 돌릴 때라, 6월 1일부터 4일 사이에 밀린 서류와 정산을 끝내 두세요. 음력 5월로 넘어가면 금전 경계가 함께 걸려서, 일이 늘어나는 만큼 지출과 외상도 늘어나기 쉬워요.`,
      `당신은 위기에 강한 사람이라 이런 달에 오히려 일을 더 받아요. 그런데 이번 6월은 받는 일보다 지키는 일이 중요해요. 이미 약속한 마감 세 개를 먼저 끝내고, 새 제안은 7월 이후로 미뤄 두세요.`],
    scene: '6월 15일 화요일 오전, 당신은 인쇄소 카운터에서 출력물을 확인하다가 거래처 담당자의 전화를 받아요. 담당자가 "일정이 당겨져서 이번 주 금요일까지 가능할까요?"라고 묻자, 당신은 달력을 펴고 이미 잡힌 마감 두 개를 먼저 말한 뒤 "다음 주 수요일까지 드릴게요"라고 답해요.',
    strategy: { doNow: '6월 1일부터 4일 사이에 밀린 정산과 서류를 끝내. 6월 6일 전에 이번 달 마감 목록을 확정해.', avoid: '6월 6일 이후에 새 거래를 늘리거나 선금 없이 일을 받지 마.',
      stopSignal: '마감이 겹쳐 같은 주에 두 번 밤을 새우면 멈추고 일정을 다시 협상해.', goSignal: '이미 약속한 마감이 모두 끝나고 입금이 확인되면 그때 다음 제안을 검토해.' },
    checkpoints: ['6월 4일까지 정산을 끝냈는지 확인하기', '6월 마감 목록을 적어 두기', '선금 없이 받은 일이 없는지 확인하기'],
    evidenceIds: ['month-6-saju-2', 'month-6-alert-1', 'month-6-ziwei-1', 'month-6-breather'],
  },
  'action-plan': {
    warning: '올해 작전은 단순해. 2월에서 5월에 다지고, 6월부터 9월까지는 지켜. 10월 이후에 다시 넓혀.',
    interpretation: ['한 해를 세 구간으로 나눠서 움직이면 돼요. 2월부터 5월까지는 큰 경보가 없는 달이라, 지인과 함께하는 일의 역할과 정산 방식을 정하고 첫 결과물을 내기에 좋아요.',
      '6월은 직장·일 위험과 금전 경계가 겹치고, 7월과 8월은 금전 위험, 9월은 금전 경계예요. 이 넉 달은 새 거래와 큰 지출을 늘리지 말고 계약서와 입금 확인에 집중하세요.',
      '10월과 11월은 인간관계 주의 신호가 있으니 정산 결과를 함께 돌아보며 서운한 점을 정리하고, 12월에는 다음 해 계획을 문서로 남기세요. 1월은 인간관계 주의 신호가 있는 달이라 함께할 사람과 조건을 확인하는 데 쓰세요.'],
    scene: '2월 5일 금요일 오후, 당신은 은행 창구에서 지인과 함께 공동 사업용 통장을 만들고 있어요. 담당자가 인출 권한을 누구에게 줄지 묻자, 당신은 미리 적어 온 역할표를 꺼내 두 사람 모두 확인해야 출금되도록 정해요.',
    strategy: { doNow: '2월 안에 역할표와 정산표를 만들고, 첫 결과물 날짜를 3월 말로 정해.', avoid: '6월부터 9월 사이에 장비 구입이나 새 거래처 계약을 늘리지 마.',
      stopSignal: '7월이나 8월에 입금이 두 번 늦어지면 멈추고 미수금부터 정리해.', goSignal: '9월까지 정산이 날짜대로 끝났으면 10월에 다음 프로젝트를 논의해.' },
    checkpoints: ['2월 안에 역할표를 만들었는지 확인하기', '6월~9월 지출 상한을 적어 두기', '10월에 정산 결과를 함께 돌아보기'],
    practice: { actionPlan: [
      ['1월', '함께할 사람과 조건을 확인하고 일을 나눌 기준을 메모로 남기기', '인간관계 주의 신호'],
      ['2월', '역할표와 정산표를 만들고 공동 통장을 열기', '경보 없는 달이라 첫 발을 떼기 좋아요'],
      ['3월', '첫 결과물을 3월 말까지 내고 반응을 기록하기', '경보 없이 다지기 좋은 달'],
      ['4월', '고정비와 작업 공간 비용의 상한을 정하기', '여름을 앞둔 준비 구간'],
      ['5월', '6월 마감 목록을 미리 짜고 선금 조건을 정하기', '무거운 달을 앞둔 마지막 가벼운 달'],
      ['6월', '이미 약속한 마감만 지키고 새 제안은 7월 이후로 미루기', '직장·일 위험과 금전 경계'],
      ['7월', '입금 날짜를 매주 확인하고 큰 지출을 멈추기', '금전 위험'],
      ['8월', '계약서와 세금 서류를 정리하고 미수금을 회수하기', '금전 위험이 이어져요'],
      ['9월', '정산 결과를 숫자로 정리하고 다음 분기 예산을 줄여 잡기', '금전 경계'],
      ['10월', '함께 일한 사람과 정산 결과를 돌아보며 서운한 점을 말하기', '인간관계 주의 신호'],
      ['11월', '역할을 다시 나누고 내년 협업 조건을 확인하기', '인간관계 주의 신호가 남아요'],
      ['12월', '다음 해 계획과 계약 조건을 문서로 남기기', '큰 경보 없는 달'],
    ].map(([period, action, why]) => ({ period, action, why })) },
    evidenceIds: ['risk-2027', 'month-6-alert-1', 'month-7-alert-1'],
  },
};

const KEYS = Object.keys(RAW);
const requests = [];
const chapters = [];
for (const key of KEYS) {
  const def = HEUKWOL_V4_CHAPTERS.find(c => c.key === key);
  if (!def) throw new Error(`4판 장이 없다: ${key}`);
  const provider = async (_env, prompt) => { requests.push({ key, promptChars: prompt.length }); return { ok: true, text: JSON.stringify(RAW[key]) }; };
  chapters.push(await generateHeukwolChapterV3({}, analysis, def, QUESTION, chapters, provider, { deliveryPlanVersion: 4, relaxed: true, questionDomain: 'work' }));
}

const CELL = { doNow: '지금 할 일', avoid: '피할 선택', stopSignal: '멈출 신호', goSignal: '갈 신호' };
const sampleChapters = chapters.map(c => ({ role: c.part, title: c.title,
  paragraphs: [c.warning, ...c.interpretation.split('\n\n'), c.scene, ...Object.entries(c.strategyPlan).map(([k, v]) => `${CELL[k]}: ${v}`), ...c.checkpoints].filter(Boolean) }));
const practice = { actionPlan: chapters.flatMap(c => c.practice?.actionPlan || []) };
const sample = { schema: 'consultation-voice-sample-v1', id: 'heukwol', note: NOTE, narrator: '흑월', chapters: sampleChapters, practice };

const allText = JSON.stringify(sample);
const leftover = HEDGES.filter(h => allText.includes(h.replace(/\.$/, '')));
const generic = [...sampleChapters.flatMap(c => c.paragraphs), ...practice.actionPlan.flatMap(r => [r.action, r.why])]
  .flatMap(text => splitSentences(text).map(p => p.text.trim())).filter(s => s && classifyHedgeSentence(s));
const scrubbed = chapters.filter(c => (c.corrections || []).includes('hedge-scrub')).length;
const text = JSON.stringify(sample, null, 1) + '\n';
const stale = !WRITE && (!fs.existsSync(SAMPLE_FILE) || fs.readFileSync(SAMPLE_FILE, 'utf8') !== text);
if (WRITE) fs.writeFileSync(SAMPLE_FILE, text);
if (stale) console.error('stale sample:', SAMPLE_FILE);
if (OUT) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'heukwol-voice-rehearse.json'), JSON.stringify({ label: 'MOCK — LLM 실호출 없음', providerRequests: requests, raw: RAW, chapters, sample }, null, 1));
}
console.log(JSON.stringify({ chapters: chapters.length, practiceRows: practice.actionPlan.length, chars: chapters.reduce((n, c) => n + c.totalChars, 0),
  corrections: Object.fromEntries(chapters.map(c => [c.key, c.corrections || []])), scrubbed, leftover: leftover.length + generic.length, written: WRITE, stale }));
if (scrubbed < 3 || leftover.length || generic.length) { console.error('hedge scrub did not remove:', [...leftover, ...generic].join(' / ') || 'too few hedge-scrub corrections'); process.exit(1); }
if (stale) process.exit(1);
