// A2 (2026-12-03): 라운드를 모두 쓴 장을 환불 대신 계산 근거만으로 채우는 결정적 기본 장.
// LLM 호출이 없고, 사용자의 질문 글은 쓰지 않으며, 과장·공포 표현 없이 분석값(명식·명반·월 구간)만 옮긴다.
// 플래그 HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED 는 문자열 'true' 일 때만 켜진다(기본 OFF).
// 세션 시작 때 metadata.deterministicFallback 으로 핀하고, 핀이 있고 플래그가 지금도 켜져 있을 때만 쓴다(끄면 즉시 멈춤).
export const HEUKWOL_FALLBACK_VERSION = 'heukwol-fallback-v1';
export const heukwolDeterministicFallbackEnabled = env => String(env?.HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED ?? '').trim() === 'true';
export const heukwolFallbackPinned = (meta, env) => meta?.deterministicFallback === HEUKWOL_FALLBACK_VERSION && heukwolDeterministicFallbackEnabled(env);

const MARK = { huaLu: '화록', huaQuan: '화권', huaKe: '화과', huaJi: '화기' };
const DOMAIN_IDS = ['money', 'love', 'relationships', 'work'];
const GENERIC = {
  safety: ['이동·작업 전에 일정에 여유가 있는지 먼저 확인하기', '피곤하거나 서두르는 날에는 맡을 작업의 범위를 줄이기', '낯선 장소나 장비는 담당자에게 사용 조건을 먼저 묻기'],
  health: ['수면·식사·휴식 시간을 일주일 단위로 적어 보기', '무리한 일정이 이어지면 다음 주 일정부터 덜어 내기', '불편이 계속되면 혼자 판단하지 말고 의료진과 상담하기'],
  default: ['이번 장에서 고른 결정 하나의 조건과 기한을 글로 적기', '새 약속을 늘리기 전에 지금 맡은 일의 완료 기준을 확인하기', '상황이 바뀌면 계획을 다시 판단할 기준을 미리 정해 두기'],
};
const join = list => list.filter(Boolean).join(' ');
const markText = z => (z?.marks || []).map(mk => `${mk.star} ${MARK[mk.type] || mk.type}(${(mk.palaces || []).join('·')})`).join(', ');
const domainOf = (analysis, chapter, month) => {
  const topic = String(chapter.key || '').replace('nature-', '');
  const pool = month?.domains || analysis?.months?.[0]?.domains || [];
  if (DOMAIN_IDS.includes(topic)) return pool.find(d => d.id === topic) || null;
  if (!month) return null;
  return [...pool].sort((a, b) => (b.sajuPriority || 0) - (a.sajuPriority || 0))[0] || null;
};
const topMonthFor = (analysis, id) => (analysis?.months || []).reduce((best, m) => {
  const p = m.domains?.find(d => d.id === id)?.sajuPriority || 0;
  return p > best.p ? { p, month: m.month } : best;
}, { p: 0, month: null }).month;

function natalLines(analysis) {
  const day = (analysis?.pillars || []).find(p => p.label === '일주')?.pillar || '';
  const life = (analysis?.chart?.palaces || []).find(p => p.name === '명궁');
  const stars = (life?.mainStars || []).join('·');
  const elements = Object.entries(analysis?.natal?.elements || {}).map(([k, v]) => `${k} ${v}`).join(', ');
  return { day, stars, elements };
}

/** 계산 근거만으로 장 하나를 만든다. 반환 형태는 validateHeukwolChapterV2 결과와 같고 fallback:true 가 붙는다. */
export function buildHeukwolFallbackChapter(analysis, chapter) {
  const month = chapter.month ? (analysis?.months || []).find(m => m.month === chapter.month) || null : null;
  const saju = month?.saju?.[0] || null;
  const ziwei = month ? (month.ziwei || []).find(z => z.marks?.some(mk => mk.type === 'huaJi')) || month.ziwei?.[0] || null : null;
  const domain = domainOf(analysis, chapter, month);
  const { day, stars, elements } = natalLines(analysis);
  const topic = String(chapter.key || '').replace('nature-', '');
  const tension = saju?.tensions?.[0]?.label;
  let warning, interpretation;
  if (month) {
    warning = join([
      `${chapter.month}월에는 사주 ${saju ? `${saju.label} ${saju.pillar}(${saju.tenGod})` : '월운'} 흐름${tension ? `과 ${tension}` : ''}${ziwei ? `, 자미두수 ${markText(ziwei)}` : ''} 신호가 함께 놓여.`,
      '이 조건이 겹칠 때 서두른 결정이 부담으로 남기 쉬우니, 정해진 일이 아니라 점검할 신호로 봐.',
    ]);
    interpretation = join([
      '이 장은 계산된 명식과 명반 근거만으로 정리한 기본 해설이에요.',
      saju?.luckJudgement?.headline,
      ...(saju?.luckJudgement?.reasons || []).slice(0, 2),
      ziwei ? `자미두수에서는 ${ziwei.start}부터 ${ziwei.end}까지 ${markText(ziwei)} 배치를 함께 봐요.` : '',
      domain ? `이 달에 사주 점검 순서가 가장 앞선 분야는 ${domain.title} 쪽이에요.` : '',
      '전통 상징을 생활 점검으로 옮긴 해석이고, 특정한 사고나 손실을 예고하는 내용은 아니에요.',
    ]);
  } else if (chapter.phase === 'natal' || chapter.key === 'temperament') {
    warning = join([
      `일주 ${day || '원국'}${stars ? `와 명궁 ${stars}` : ''} 구성에는 강점이 과부하로 바뀌는 지점이 함께 있어.`,
      '익숙한 방식만 밀어붙이는 때를 먼저 알아차려.',
    ]);
    interpretation = join([
      '이 장은 계산된 명식과 명반 근거만으로 정리한 기본 해설이에요.',
      elements ? `원국 오행 개수(${elements})는 분포를 보여 주는 참고값이고 강약 판정은 아니에요.` : '',
      analysis?.luckJudgement?.natal?.climate?.summary,
      stars ? `명궁의 주성은 ${stars}이고, 이 별들이 보여 주는 성향은 상황에 따라 장점도 부담도 될 수 있어요.` : '',
      '전통 상징을 생활 점검으로 옮긴 해석이고, 특정한 사고나 손실을 예고하는 내용은 아니에요.',
    ]);
  } else {
    const top = domain ? topMonthFor(analysis, domain.id) : null;
    const year = analysis?.luckJudgement?.year;
    warning = join([
      `${analysis?.year ? `${analysis.year}년` : '올해'} 「${domain ? domain.title : chapter.title}」 주제는 서두를수록 부담이 커지기 쉬운 자리야.`,
      '조건을 확인하기 전에 약속부터 늘리지 마.',
    ]);
    interpretation = join([
      '이 장은 계산된 명식과 명반 근거만으로 정리한 기본 해설이에요.',
      year?.headline,
      ...(year?.reasons || []).slice(0, 2),
      top ? `${domain.title} 분야의 사주 점검 순서가 가장 앞선 달은 ${top}월이에요.` : '',
      topic === 'safety' || topic === 'health' ? '안전과 건강은 전통 상징의 한계가 커서, 실제 상태는 생활 기록과 전문가 확인으로 판단해요.' : '',
      '전통 상징을 생활 점검으로 옮긴 해석이고, 특정한 사고나 손실을 예고하는 내용은 아니에요.',
    ]);
  }
  const strategy = join([
    '먼저 이번 장의 결정 하나만 골라.',
    '그 결정에 걸린 기한·비용·사람을 한 줄씩 적어 둬.',
    '일정이 겹치거나 몸이 무거우면 범위를 줄이고 하루 미뤄.',
    '조건이 확인되고 여유가 생기면 원래 계획대로 가도 돼.',
  ]);
  const checkpoints = domain ? [domain.action, domain.sign, domain.change].filter(Boolean)
    : (GENERIC[topic] || GENERIC.default);
  const evidenceIds = ['natal-saju', 'natal-ziwei', ...(saju?.id ? [saju.id] : []), ...(ziwei?.id ? [ziwei.id] : [])];
  const texts = { warning, interpretation, strategy };
  const content = [warning, interpretation, strategy, ...checkpoints].filter(Boolean).join('\n\n');
  return { key: chapter.key, title: chapter.title, ...texts, checkpoints, evidenceIds, content, totalChars: content.length, fallback: true };
}
