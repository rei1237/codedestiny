// 마인드스캔의 애정 신호와 감정 온도(2판, 2026-12-17 2-5a). 예전에는 자리 번호로 고정된 값이었다(1·2번 긍정 4, 3·4번 혼란 3, 5번 재접근 가능 4).
// 이 표는 카드마다 정해 둔 '상대의 마음' 해석(lib/tarot/tarot-cards.mjs 의 exMind 첫 문장)을 신호 하나와 온도 1~5로 옮긴 것이다. 앞이 정방향, 뒤가 역방향이다.
// P 긍정 · R 재접근 가능 · L 미련 · X 혼란 · D 방어 · F 거리두기. 그 해석 문장을 고치면 여기도 함께 본다.
const SIGNALS = { P: '긍정', R: '재접근 가능', L: '미련', X: '혼란', D: '방어', F: '거리두기' };
const TABLE = {
  M: 'F2L3 P4D2 L3D2 P4F2 D3D2 P3F2 P5X2 R4X2 R4F2 F3F1 R3X2 D2D2 X3F2 F1L2 P3F2 L4F2 D2D2 R4F1 X3R3 P5P3 R3X2 F2L3',
  W: 'R4F2 R3X2 R3F2 P4X3 D2D2 P4X3 D2F2 R4X3 D3F1 F2F1 R4X2 P5X3 P4X2 P4D2',
  C: 'P5D3 P5X2 P4F2 F1R3 L3F3 L4D3 X3D3 F2X2 P4L3 P5F2 R4D3 P5X2 P4F2 P4D2',
  S: 'D2X2 X2R3 D2F3 F2F2 D2R3 F2L3 D2X3 D2R3 X2R3 F1F2 X3D2 R3X2 D3D1 D3F1',
  P: 'P4X2 X3X2 R4D2 D3D2 F1R3 P3D2 R3X3 P4F2 P4X2 P5X2 P4F2 P4F2 P4F2 P4D2',
};
const PARSED = Object.fromEntries(Object.entries(TABLE).map(([suit, text]) => [suit, text.split(' ').map((cell) => cell.match(/[A-Z]\d/gu).map((half) => ({ signal: SIGNALS[half[0]], temperature: Number(half[1]) })))]));
/** 카드 한 장의 신호. 모르는 카드는 null. */
export function mindscanCardSignal(code, orientation) {
  const key = String(code || '').toUpperCase(), index = Number(key.slice(1)) - (key[0] === 'M' ? 0 : 1);
  return PARSED[key[0]]?.[index]?.[orientation === 'reversed' ? 1 : 0] || null;
}
const STAGES = { '긍정': '마음이 열려 있는 단계', '재접근 가능': '다시 다가설 틈이 생긴 단계', '미련': '정리되지 않은 마음이 남은 단계', '혼란': '방향을 재고 있는 단계', '방어': '방어를 낮춰야 하는 단계', '거리두기': '거리를 두고 정리하는 단계' };

/**
 * 다섯 자리의 신호. 메인 카드가 신호를 정하고, 보조 카드는 온도를 삼분의 일만큼 움직인다.
 * @param {{mainCard:{code:string}, subCard:{code:string}, orientation:string}[]} sections buildMindscanDeliveryFacts 의 sectionInputs
 * @returns {null|{sections:{loveSignal:string, emotionalTemperature:number}[], emotionalTemperature:number, relationshipStage:string}} 모르는 카드가 있으면 null.
 */
export function mindscanSignals(sections = []) {
  const rows = sections.map(({ mainCard, subCard, orientation }) => {
    const main = mindscanCardSignal(mainCard?.code, orientation), sub = mindscanCardSignal(subCard?.code, orientation);
    if (!main || !sub) return null;
    const emotionalTemperature = Math.round((main.temperature * 2 + sub.temperature) / 3);
    // 보조 카드가 온도를 반대쪽으로 끌어내리거나 올리면 신호도 그 온도와 맞춘다.
    const warm = ['긍정', '재접근 가능'].includes(main.signal);
    const loveSignal = warm && emotionalTemperature < 3 ? '혼란' : main.signal === '거리두기' && emotionalTemperature > 3 ? '재접근 가능' : main.signal;
    return { loveSignal, emotionalTemperature };
  });
  if (rows.length !== 5 || rows.some((row) => !row)) return null;
  // 상대의 현재 마음(2번)과 숨은 마음(4번)을 두 배로 센다.
  const weight = [1, 2, 1, 2, 1];
  return { sections: rows, emotionalTemperature: Math.round(rows.reduce((sum, row, i) => sum + row.emotionalTemperature * weight[i], 0) / 7), relationshipStage: STAGES[rows[4].loveSignal] };
}
/** 계산한 신호를 저장본에 넣은 사본. 신호가 없으면 받은 값을 그대로 돌려준다. */
export function withMindscanSignals(base, signals) {
  if (!signals) return base;
  return { ...base, sections: base.sections.map((section, i) => ({ ...section, ...signals.sections[i] })),
    summaryCard: { ...base.summaryCard, emotionalTemperature: signals.emotionalTemperature, relationshipStage: signals.relationshipStage } };
}
