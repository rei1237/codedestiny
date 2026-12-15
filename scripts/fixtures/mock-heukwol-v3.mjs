// 흑월 3판(v3) 화면·PDF 검수용 고정 결과. CD_MOCK_HEUKWOL_FLOW=1 mock 에서만 쓴다 — 워커가 import 하지 않고 DB 에 저장하지 않는다.
// 분석은 실제 결정적 엔진(buildHeukwolV3Analysis)으로 만들고, 장 본문만 검증용 문장으로 채운다. 분량은 실제 장(1,600~2,000자)에 맞춰
// PDF 쪽수 실측이 실물과 크게 어긋나지 않게 한다. month-7 은 결정적 대체 장(fallback:true)을 실제 빌더로 만든다.
import { buildHeukwolV3Analysis } from '../../worker/lib/heukwol-v3-analysis.js';
import { heukwolProfileBirth } from '../../worker/lib/heukwol-analysis.js';
import {
  HEUKWOL_V3_CHAPTERS, HEUKWOL_DELIVERY_PLAN_VERSION_V3, HEUKWOL_V4_CHAPTERS, HEUKWOL_DELIVERY_PLAN_VERSION_V4, finishHeukwolV4Chapter, heukwolV3ChapterTitle, classifyHeukwolQuestionDomain, heukwolV3ChapterEvidence, heukwolV3MonthAnchor, heukwolV4Paragraphs,
} from '../../worker/lib/heukwol-report.js';
import { buildHeukwolV3FallbackChapter } from '../../worker/lib/heukwol-fallback-chapter.js';
import { flattenHeukwolStrategy } from '../../worker/lib/heukwol-v3-validate.js';

export const HEUKWOL_MOCK_V3_FALLBACK_KEY = 'month-7';
const NOW = new Date('2026-11-15T12:00:00Z');
const fill = (sentences, target) => { let out = ''; for (let i = 0; out.length < target; i++) out += (out ? ' ' : '') + sentences[i % sentences.length]; return out; };

function mockChapter(def, analysis, v4 = false) {
  const evidence = heukwolV3ChapterEvidence(analysis, def).items.slice(0, 2);
  const names = evidence.map(item => item.label).filter(Boolean);
  const cite = names.length ? names.join('와 ') : '이 장의 근거';
  const warning = `[검증용] ${def.title}에서 서두르면 같은 실수를 두 번 하게 돼. 신호가 보일 때 멈추면 잃을 게 줄어.`;
  const sentences = [
    `[검증용 문단] 실제 상담문이 아니에요. ${cite}를 근거로 계기와 대가를 풀어 보는 자리예요.`,
    '저장된 문장이 재열람·PDF·보관함에서 같은 순서로 보이는지 확인하려고 넣은 문장이에요.',
    '두 체계의 등급은 따로 매기고, 같은 시기와 같은 영역을 함께 가리킬 때만 교차 경보로 표시해요.',
    v4 ? '[검증용] 4판은 이 자리에 당신의 기질과 처방을 길게 풀어요. 약점을 말한 뒤에는 바로 도움이 되는 행동이 이어져요.' : '등급은 미리 살펴볼 순서를 정하는 전통 해석 지표이고, 일이 일어날 확률은 아니에요.',
  ];
  // 4판 본문은 장이 요구하는 문단 수만큼, 문단당 약 250자다(실물 쪽수에 맞춘다).
  const interpretation = v4
    ? heukwolV4Paragraphs(def, def.month ? heukwolV3MonthAnchor(analysis, def.month) : null).map(role => fill([`[검증용 문단] ${role}.`, ...sentences], 230)).join('\n\n')
    : fill(sentences, 780);
  const scene = fill([
    '[검증용 장면] 금요일 저녁, 오래 알던 지인이 메신저로 "이번 주 안에 정하자"고 재촉하는 장면이에요.',
    '답을 미루면 서운해할까 봐 조건을 적지 않은 채 "좋아"라고 보내고, 다음 주에 역할과 돈 이야기가 엉켜요.',
  ], 360);
  const strategyPlan = {
    doNow: fill(['[검증용] 맡을 일과 받을 돈, 끝나는 날짜를 한 장에 적고 둘 다 서명해.', '적은 걸 서로 한 번 더 읽어.'], 120),
    avoid: fill(['[검증용] 말로만 "같이 하자"고 정하고 바로 시작하는 건 피해.', '첫 달 비용을 한 사람이 다 떠안지 마.'], 120),
    stopSignal: fill(['[검증용] 약속한 날짜가 두 번 밀리거나 돈 이야기를 피하면 멈춰.', '그때는 새 일을 더 얹지 마.'], 120),
    goSignal: fill(['[검증용] 역할표에 둘 다 동의하고 첫 정산이 날짜대로 끝나면 진행해.', '그다음 단계를 같이 정해.'], 120),
  };
  const checkpoints = ['[검증용] 역할과 정산 날짜를 문서로 남겼는지', '[검증용] 약속이 두 번 이상 밀리지 않았는지', '[검증용] 돈 이야기를 미루지 않았는지'];
  const questionLink = def.question ? '[검증용] 지인과 시작하려는 일에 이 장의 조건을 대어 보면, 시작 시점보다 역할표를 먼저 정하는 쪽이 안전해요.' : undefined;
  const strategy = flattenHeukwolStrategy(strategyPlan);
  const content = [warning, interpretation, scene, strategy, checkpoints.join('\n'), questionLink || ''].join('\n');
  return { key: def.key, no: def.no, part: def.part, title: heukwolV3ChapterTitle(analysis, def), warning, interpretation, scene, strategy, strategyPlan, checkpoints,
    ...(questionLink ? { questionLink } : {}), evidenceIds: evidence.map(item => item.id), content, totalChars: content.replace(/\s/g, '').length };
}

// 4판(deliveryPlanVersion 4) 검수용: 성향 블록이 붙은 분석, 4판 27장, 약점과 처방·1년 작전표. 장 마무리는 실제 4판 마무리(면책 교정·실천표)를 거친다.
export function buildHeukwolMockV4Report({ id, profile, year, question }) {
  const analysis = buildHeukwolV3Analysis(heukwolProfileBirth(profile), year, NOW, { temperament: true });
  const chapters = [];
  for (const def of HEUKWOL_V4_CHAPTERS) {
    const titled = { ...def, title: heukwolV3ChapterTitle(analysis, def) };
    const base = def.key === HEUKWOL_MOCK_V3_FALLBACK_KEY
      ? { ...buildHeukwolV3FallbackChapter(analysis, titled, { evidence: heukwolV3ChapterEvidence(analysis, def), anchor: def.month ? heukwolV3MonthAnchor(analysis, def.month) : null, flattenStrategy: flattenHeukwolStrategy }) }
      : mockChapter(def, analysis, true);
    const practice = def.practice === 'improvements'
      ? { improvements: (analysis.temperament?.saju?.traits || []).map(t => ({ label: `[검증용] ${t.god}의 그림자`, help: `[검증용] ${String(t.help || '').replace(/한다$/u, '하기')}`, why: t.shadow })) }
      : def.practice === 'actionPlan' ? { actionPlan: Array.from({ length: 12 }, (_, i) => ({ period: `${i + 1}월`, action: `[검증용] ${i + 1}월에 마칠 일 한 가지를 정하고 날짜를 달력에 적기`, why: '[검증용] 그달 장의 경보와 작전' })) } : undefined;
    chapters.push(finishHeukwolV4Chapter(base, practice ? { practice } : {}, { analysis, chapterDef: def, previous: chapters, lenient: true }));
  }
  return { title: `[검증용] ${year} 흑월의 주의 시기`, year, analysis, chapters, totalChars: chapters.reduce((n, c) => n + (c.totalChars || 0), 0),
    reportId: id, generatedAt: '2026-12-15', question, deliveryPlanVersion: HEUKWOL_DELIVERY_PLAN_VERSION_V4, questionDomain: classifyHeukwolQuestionDomain(question) };
}

export function buildHeukwolMockV3Report({ id, profile, year, question }) {
  const analysis = buildHeukwolV3Analysis(heukwolProfileBirth(profile), year, NOW);
  const chapters = HEUKWOL_V3_CHAPTERS.map(def => def.key === HEUKWOL_MOCK_V3_FALLBACK_KEY
    ? buildHeukwolV3FallbackChapter(analysis, def, { evidence: heukwolV3ChapterEvidence(analysis, def),
      anchor: def.month ? heukwolV3MonthAnchor(analysis, def.month) : null, flattenStrategy: flattenHeukwolStrategy })
    : mockChapter(def, analysis));
  return { title: `[검증용] ${year} 흑월의 주의 시기`, year, analysis, chapters, totalChars: chapters.reduce((n, c) => n + (c.totalChars || 0), 0),
    reportId: id, generatedAt: '2026-11-15', question, deliveryPlanVersion: HEUKWOL_DELIVERY_PLAN_VERSION_V3, questionDomain: classifyHeukwolQuestionDomain(question) };
}
