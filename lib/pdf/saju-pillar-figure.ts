import { elementOfBranch, elementOfStem, tenGodOfStem } from '../five-element-colors';
import type { GridTable } from './grid-table';
import type { ConsultationBookFigure, ConsultationBookSummary } from './export-consultation-book-pdf';

/**
 * 저장된 사주 계산값(이미 받은 결과)을 PDF 원국표로 옮긴다. 새로 계산하거나 생성하지 않는다.
 * 십성·오행은 화면(SajuPillarTable)과 같이 저장된 간지 글자에서 바로 읽는 조회일 뿐이다.
 * 받아들이는 모양은 보관함 SavedSaju 와 같다(yearPillar… / pillars 배열 / pillars 객체).
 * 유효한 간지가 년·월·일 셋 미만이면 null — 과거 기록은 표 없이 그대로 출력된다.
 */

const READING: Record<string, string> = { 甲: '갑', 乙: '을', 丙: '병', 丁: '정', 戊: '무', 己: '기', 庚: '경', 辛: '신', 壬: '임', 癸: '계', 子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사', 午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해' };
const STEMS = '갑을병정무기경신임계';
const BRANCHES = '자축인묘진사오미신유술해';
const KEYS = ['year', 'month', 'day', 'hour'] as const;
const LABELS = ['년주', '월주', '일주', '시주'];
const ELEMENT_KEYS: Record<string, string> = {
  목: '목', 화: '화', 토: '토', 금: '금', 수: '수', 木: '목', 火: '화', 土: '토', 金: '금', 水: '수',
  wood: '목', fire: '화', earth: '토', metal: '금', water: '수',
};

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const str = (value: unknown) => typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';

/** "甲子"·"갑자"·"갑자(甲子)" → "갑자". 간지가 아니면 빈 문자열. */
export function normalizeGanji(value: unknown): string {
  const raw = str(value).replace(/[(（][^)）]*[)）]/g, '').replace(/\s+/g, '');
  const read = [...raw].map(char => READING[char] || char).join('');
  return read.length === 2 && STEMS.includes(read[0]) && BRANCHES.includes(read[1]) ? read : '';
}

function pillarValues(source: Record<string, unknown>): string[] {
  const pillars = source.pillars;
  if (Array.isArray(pillars)) {
    // 신년운세 sajuProfile: [{label:'년주', value:'갑자'}] — 라벨로 자리를 맞춘다.
    const rows = pillars.map(record);
    return LABELS.map((label, index) => {
      const row = rows.find(item => str(item.label) === label) || rows[index] || {};
      return str(row.value) || str(row.ganji) || `${str(row.stem || row.gan)}${str(row.branch || row.zhi)}`;
    });
  }
  const nested = record(pillars);
  return KEYS.map(key => {
    const value = source[`${key}Pillar`] ?? nested[key] ?? source[key];
    const row = record(value);
    return str(value) || str(row.ganji) || `${str(row.stem || row.gan)}${str(row.branch || row.zhi)}`;
  });
}

export type SajuPillarFigureData = { table: GridTable; caption: string; elements: Array<{ label: string; value: string }> | null };

/** 저장된 사주 객체 하나 → 원국 격자·한 줄 설명·오행 분포(있을 때만). 그릴 수 없으면 null. */
export function sajuPillarFigureData(source: unknown): SajuPillarFigureData | null {
  const saju = record(source);
  if (!Object.keys(saju).length) return null;
  const ganji = pillarValues(saju).map(normalizeGanji);
  if (ganji.slice(0, 3).some(value => !value)) return null;
  const dayStem = ganji[2][0];
  const cell = (index: number, read: (value: string) => string) => ganji[index] ? read(ganji[index]) : (index === 3 ? '시 미상' : '-');
  const order = [0, 1, 2, 3];
  const tenGod = (value: string, index: number) => index === 2 ? '일간' : tenGodOfStem(dayStem, value[0]) || '-';
  const table: GridTable = {
    headers: ['구분', ...order.map(index => LABELS[index])],
    rows: [
      ['간지', ...order.map(index => cell(index, value => value))],
      ['천간', ...order.map(index => cell(index, value => `${value[0]} · ${elementOfStem(value[0]) || '-'}`))],
      ['지지', ...order.map(index => cell(index, value => `${value[1]} · ${elementOfBranch(value[1]) || '-'}`))],
      ['천간 십성', ...order.map(index => cell(index, value => tenGod(value, index)))],
    ],
    firstColumnMm: 24,
    emphasizeFirstRow: true,
    emphasizeColumn: 3,
  };
  const reference = record(saju.reference);
  const dayMaster = str(reference.dayMasterLabel) || str(saju.dayMaster) || `${dayStem}${elementOfStem(dayStem) || ''}`;
  const yongshin = str(record(saju.yongshin).core) || str(reference.yongshinElementLabel);
  const caption = [
    dayMaster ? `일간 ${normalizeGanjiText(dayMaster)}` : '',
    str(saju.strength),
    yongshin ? `용신 ${yongshin}` : '',
    ganji[3] ? '' : '출생 시간을 몰라 시주는 비워 두었습니다',
  ].filter(Boolean).join('  ·  ');
  return { table, caption, elements: elementRows(saju.fiveElements) };
}

/** 한자 한 글자 천간 표기("甲 木")를 한글 읽기로 바꾼다. 글꼴에 없는 한자가 빈칸이 되지 않게. */
function normalizeGanjiText(value: string) {
  return [...value].map(char => READING[char] || ({ 木: '목', 火: '화', 土: '토', 金: '금', 水: '수' } as Record<string, string>)[char] || char).join('');
}

/** 저장된 오행 개수 다섯이 모두 숫자일 때만 막대로 그린다(element-chart 와 같은 조건). */
export function elementRows(value: unknown): Array<{ label: string; value: string }> | null {
  const source = record(value);
  const merged: Record<string, number> = {};
  for (const [key, raw] of Object.entries(source)) {
    const label = ELEMENT_KEYS[key.trim().toLowerCase()] || ELEMENT_KEYS[key.trim()];
    const number = Number(raw);
    if (label && Number.isFinite(number) && number >= 0) merged[label] = number;
  }
  const labels = ['목', '화', '토', '금', '수'];
  if (!labels.every(label => label in merged)) return null;
  return labels.map(label => ({ label, value: String(Math.round(merged[label] * 10) / 10) }));
}

/** 원국표(+오행 분포) 도표. person 을 주면 제목 앞에 붙인다(연애 비책 두 사람). */
export function sajuChartFigures(source: unknown, person = ''): ConsultationBookFigure[] {
  const data = sajuPillarFigureData(source);
  if (!data) return [];
  const prefix = person ? `${person} · ` : '';
  return [
    { kind: 'grid', title: `${prefix}사주 원국표`, table: data.table, caption: data.caption },
    ...(data.elements ? [{ kind: 'elements' as const, title: `${prefix}오행 분포`, rows: data.elements, caption: '저장된 원국의 오행 개수입니다. 많고 적음이 좋고 나쁨을 뜻하지 않습니다.' }] : []),
  ];
}

/** 본문 뒤 "계산 근거" 쪽. 그릴 도표가 없으면 null — 과거 기록은 이 쪽 없이 예전과 같다. */
export function sajuChartAppendix(figures: ConsultationBookFigure[]): ConsultationBookSummary | null {
  return figures.length ? { kicker: '부록', title: '계산 근거', figures } : null;
}

/** 보관함 기록에서 저장 원국을 찾는다 — 보관함 화면(SavedServiceReading)의 사슬에 신년운세 sajuProfile 을 더했다. */
export function storedSajuOf(row: unknown): unknown {
  const value = record(row);
  return value.sajuResult || value.saju || value.sajuFacts || record(value.basis).saju || value.sajuProfile || null;
}
