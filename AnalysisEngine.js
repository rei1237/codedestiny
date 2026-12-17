// ============================================
// Face Analysis Engine (Vanilla JS 포팅 버전)
// AI 동물 관상 맞춤형 DB 포함 (27종) + 전문가 삼정 정밀 분석
// ============================================

// ── 축 스케일 보정 (2026-08-16 실측, n=150 / 라벨 24종, npm run physio:measure) ──
// 아키타입 표(archetypes)와 보너스 임계값 217개는 전부 손으로 적힌 값인데, 실제 사진에서
// 나오는 수치가 그 대역과 달랐다. 실측 p10~p90 대비 표 대역의 겹침:
//     eyeRatio 8% · noseWidthRatio 33% · mouthRatio 64% · faceRatio 73%
//     eyeSlant 는 실측 폭 1.11 인데 표는 7.2 를 쓴다 (정규화 y차라 각도가 아니다)
// 그 결과 217개 중 73개 게이트가 한 장도 통과하지 못했고(eyeSlant 만 39개), 특징이 약한
// 얼굴은 전부 표 중앙에 가장 가까운 곰상으로 떨어졌다 — 실측 31장 중 16장(51.6%)이 곰상,
// 라벨 적중률 12.9%.
//
// 측정값을 표의 좌표계로 옮긴다 — 스케일만 맞추는 로버스트 아핀 변환이다.
// 목표 좌표계(to·대역폭)는 이 파일의 현재 표가 아니라 개편 전 원본 표에서 뽑았다. 지금 표는
// 19행이 실측으로 바뀌어 있어, 그걸 기준 삼으면 보정 → 중심점 → 보정 이 서로를 먹는다.
//     x' = to + (x - from) * scale
// from = 실측 중앙값, to = 표 27행의 중앙값, scale = 표 p10~p90 폭 / 실측 p10~p90 폭.
// 라벨이 아니라 분포로만 뽑은 값이라 특정 동물에 유리하게 맞춘 것이 아니다.
//
// 🔴 사진이 늘면 이 상수는 다시 뽑아야 한다: npm run physio:measure → 아래 값 교체 →
//    npm run physio:replay 로 적중률 확인. 손으로 고치지 말 것.
//
// ── 2026-08-21 재계측 (calibration/ 오염 사진 정리 후, n=157 / 라벨 24종) ──
// calibration/ 하위 폴더 일부에 다른 동물상 사진이 섞여 있었다(사용자 확인, 정리 완료).
// 재계측한 6축 풀링 중앙값이 이 표의 기존 중앙값과 거의 일치해(최대 편차 0.017) 위 from/to/
// scale 은 그대로 둔다 — 흔들린 것은 축 스케일이 아니라 일부 동물상의 아키타입 중심점이었다.
// 강아지·호랑이·공룡·원숭이·말·돼지·개구리·거북이 8종은 표본 수가 같아도 좌표가 유의하게
// 이동해(오염 사진이 섞여 있던 폴더로 추정) 중심점을 교체했다. 나머지 16종(고양이·여우·사슴·
// 토끼·곰·뱀·수달·표범·기린 등)은 재계측 결과가 기존 값과 사실상 동일해 그대로 둔다.
const PHY_AXIS_CALIBRATION = {
  faceRatio:      { from: 0.8345, to: 0.8300, scale: 0.746 },
  eyeSlant:       { from: -0.3810, to: -0.5000, scale: 5.592 },
  eyeDistRatio:   { from: 1.0317, to: 1.1000, scale: 1.148 },
  noseWidthRatio: { from: 1.1617, to: 0.9300, scale: 0.823 },
  mouthRatio:     { from: 1.1917, to: 1.3600, scale: 1.227 },
  eyeRatio:       { from: 3.6477, to: 2.6000, scale: 0.210 }
};

// 표 대역 밖으로 크게 튄 값은 표 대역의 1.5배까지만 인정한다. 눈을 감거나 크게 웃은 사진은
// eyeHeight 가 0 에 붙어 eyeRatio 가 폭주하고(실측 최대 9.25), 변환 뒤에도 한 축이 거리
// 계산을 통째로 지배한다. 판정을 버리지 않고 영향만 자른다.
const PHY_AXIS_CLAMP = {
  faceRatio:      [0.59, 1.17],
  eyeSlant:       [-9.91, 7.80],
  eyeDistRatio:   [0.78, 1.50],
  noseWidthRatio: [0.66, 1.27],
  mouthRatio:     [0.96, 1.74],
  eyeRatio:       [2.17, 4.52]
};

// 동물별 보정 사다리(450줄)의 최종 반영 비율. 근거는 analyze() 안 사용처 주석 참고.
const PHY_PROFILE_BONUS_WEIGHT = 0.00;

function phyCalibrateAxis(key, value) {
  if (!Number.isFinite(value)) return value;
  const c = PHY_AXIS_CALIBRATION[key];
  if (!c) return value;
  const mapped = c.to + (value - c.from) * c.scale;
  const range = PHY_AXIS_CLAMP[key];
  if (!range) return mapped;
  return Math.max(range[0], Math.min(range[1], mapped));
}

// 앞말의 받침에 맞는 조사를 붙인다. 괄호로 끝나는 자리 이름은 괄호 앞 글자를 본다.
const phyJosa = (word, closed, open) => word + ((word.replace(/[^가-힣]+$/, '').slice(-1).charCodeAt(0) - 44032) % 28 ? closed : open);

// ── 오관(五官) 유형 ──
// 부위마다 잰 값을 "보통 얼굴에서 몇 칸 떨어졌는가"로 바꾼 뒤, 가장 가까운 상(相)을 고른다.
// [실제 얼굴 157개의 가운데 값, 가운데에서 사분위까지의 폭] — 사진이 늘면 npm run physio:measure 로 다시 잰다.
const PHY_ORGAN_RULER = {
  browTail: [-0.84, 1.71], browArch: [16.1, 1.11],
  eyeLong: [3.53, 0.20],
  eyeTail: [2.5, 2.16],
  noseLong: [1.22, 0.106], noseHigh: [23.8, 3.3],
  mouthLift: [2.4, 3.94], mouthWide: [36.5, 3.2], lip: [31.3, 5.2],
  earHigh: [-1.2, 2.35]
};

// at = 유형의 자리(보통 얼굴이 0, 한 칸이 사분위 폭). 문장은 잰 것만 말한다 — 물기·눈빛·귓불처럼 정면 사진의
// 랜드마크로 잴 수 없는 생김은 적지 않는다.
const PHY_ORGANS = [
  {
    key: 'brow', icon: '🌙', part: '미상(눈썹)', spot: '눈썹', axes: ['browTail', 'browArch'],
    types: [
      { name: '일자미(一字眉)', at: [0.1, -1.3], power: '끝까지 가는 고집', look: '처음부터 끝까지 높낮이가 적은 곧은 눈썹입니다.', gift: '한번 정한 길을 끝까지 밀고 가고, 약속의 무게를 압니다.', care: '곧게 지키려다 남의 사정을 늦게 듣습니다.', help: '결론을 말하기 전에 상대의 이유를 한 번 물으면 도움이 됩니다.', act: '미뤄 둔 약속을 하나씩 날짜까지 정해 전하십시오.' },
      { name: '유엽미(柳葉眉)', at: [-0.3, 0.2], power: '먼저 살피는 마음', look: '버들잎처럼 완만하게 휜 눈썹입니다.', gift: '사람의 마음을 먼저 살펴 곁에 인덕이 쌓입니다.', care: '모두를 편하게 하려다 내 부탁을 미룹니다.', help: '바라는 것 하나를 먼저 말하면 도움이 됩니다.', act: '부탁받은 일 셋 가운데 하나는 정중히 돌려보내십시오.' },
      { name: '검미(劍眉)', at: [1.7, -0.3], power: '앞장서는 기개', look: '바깥으로 갈수록 칼끝처럼 올라간 눈썹입니다.', gift: '기개가 높아 남들이 망설일 때 먼저 나섭니다.', care: '앞에서 지키려는 마음이 커서 말에 날이 섭니다.', help: '중요한 말은 하룻밤 재운 뒤 꺼내면 도움이 됩니다.', act: '앞장설 일을 하나만 고르고 나머지는 곁의 사람에게 맡기십시오.' },
      { name: '아미(蛾眉)', at: [0, 1.5], power: '빠른 느낌', look: '초승달처럼 높이 휜 눈썹입니다.', gift: '느낌이 빠르고 아름다운 것을 먼저 알아봅니다.', care: '마음이 섬세해 남의 말이 오래 남습니다.', help: '마음에 걸린 말은 그날 적어 두고 덮으면 도움이 됩니다.', act: '오래 보고 싶은 그림이나 글귀를 책상 앞에 두십시오.' },
      { name: '팔자미(八字眉)', at: [-2, 0.2], power: '내 일처럼 아파하는 정', look: '바깥 끝이 여덟 팔(八) 자로 내려온 눈썹입니다.', gift: '남의 어려움을 내 일처럼 느끼는 정 깊은 상입니다.', care: '모두의 사정을 헤아리느라 결정이 늦어집니다.', help: '미룬 결정은 가장 작은 것부터 하루에 하나씩 정하면 도움이 됩니다.', act: '남의 부탁을 받지 않는 한 시간을 하루에 두십시오.' }
    ]
  },
  {
    key: 'eye', icon: '👁️', part: '안상(눈)', spot: '눈', axes: ['eyeLong', 'eyeTail'],
    types: [
      { name: '용안(龍眼)', at: [-1, 0.1], power: '멀리 보는 눈', look: '크고 시원하게 열린 눈입니다.', gift: '멀리 보고 큰 판을 읽어 윗사람의 신임이 빨리 붙습니다.', care: '큰 그림을 지키려다 작은 확인을 남에게 맡깁니다.', help: '맡긴 일은 날을 정해 한 번 돌아보면 도움이 됩니다.', act: '맡긴 일을 적은 목록을 저녁마다 훑으십시오.' },
      { name: '호안(虎眼)', at: [-0.5, 1.5], power: '물러서지 않는 눈빛', look: '둥글게 열리고 꼬리가 치켜 올라간 눈입니다.', gift: '승부 앞에서 눈이 살아나고, 제 사람을 끝까지 지킵니다.', care: '지키려는 마음이 앞서 눈빛이 사나워집니다.', help: '다툼 앞에서는 세 번 숨 쉬고 말하면 도움이 됩니다.', act: '거울 앞에서 눈가에 힘을 빼고 웃는 연습을 하루 열 번 하십시오.' },
      { name: '우안(牛眼)', at: [-0.8, -1.2], power: '끝까지 해내는 뚝심', look: '크게 열리고 꼬리가 순하게 내려온 눈입니다.', gift: '참을성이 깊어 맡은 일을 끝까지 해냅니다.', care: '참는 것이 버릇이 되어 지친 뒤에야 말합니다.', help: '힘든 일은 절반쯤 왔을 때 말하면 도움이 됩니다.', act: '쉬는 날을 일보다 먼저 달력에 적으십시오.' },
      { name: '서봉안(瑞鳳眼)', at: [0.1, 0.4], power: '치우치지 않는 눈길', look: '길이와 열림이 고르고 꼬리가 살짝 들린 눈입니다.', gift: '한쪽으로 치우치지 않게 보고, 웃음 속에 할 말을 담습니다.', care: '모두의 말을 듣느라 내 뜻이 늦게 나옵니다.', help: '점심 고르기 같은 작은 일에서 내 뜻을 먼저 말하면 도움이 됩니다.', act: '요즘 마음이 기우는 일 하나에 이름을 붙여 적으십시오.' },
      { name: '도화안(桃花眼)', at: [0.2, -0.7], power: '사람을 모으는 눈웃음', look: '길이가 알맞고 꼬리가 부드럽게 휘는 눈입니다.', gift: '웃을 때 사람이 모이고, 처음 만난 자리의 공기가 풀립니다.', care: '모두에게 다정해 진심을 오해받습니다.', help: '마음을 준 사람에게는 말로 한 번 더 전하면 도움이 됩니다.', act: '가장 아끼는 사람과 만날 날을 먼저 정해 알리십시오.' },
      { name: '봉황안(鳳凰眼)', at: [1, 1], power: '때를 가리는 기품', look: '가로로 길고 끝이 날아오른 눈입니다.', gift: '기품이 있고 때를 가려 움직입니다.', care: '품위를 지키려다 도움을 청하지 않습니다.', help: '혼자 사흘을 끈 일은 믿는 사람에게 나누면 도움이 됩니다.', act: '혼자 하던 일 하나를 골라 함께할 사람을 정하십시오.' },
      { name: '낙타안(駱駝眼)', at: [1, -2], power: '남의 짐을 함께 지는 정', look: '가늘게 열리고 꼬리가 깊이 내려온 눈입니다.', gift: '남의 짐을 함께 져서 먼 길을 갈수록 믿음이 쌓입니다.', care: '모두를 기다려 주느라 내 때를 놓칩니다.', help: '기다려 줄 날수를 먼저 정해 두면 도움이 됩니다.', act: '아침 첫 한 시간은 내 일에 쓰십시오.' },
      { name: '서안(鼠眼)', at: [2, 0], power: '작은 변화를 잡는 눈', look: '가늘고 곧게 뜬 눈입니다.', gift: '작은 변화를 남보다 먼저 알아채 사람과 살림을 지킵니다.', care: '속을 보이지 않으려다 벽이 생깁니다.', help: '생각한 것의 절반이라도 먼저 말하면 도움이 됩니다.', act: '눈치챈 일 하나를 믿는 사람에게 말로 확인하십시오.' },
      { name: '사안(蛇眼)', at: [2.2, 2], power: '끝까지 파고드는 집중', look: '가늘게 뜨고 꼬리가 높이 올라간 눈입니다.', gift: '한번 본 것을 잊지 않고 끝까지 파고듭니다.', care: '정확하려는 마음이 차갑게 보입니다.', help: '고칠 점을 말하기 전에 잘한 것을 먼저 짚으면 도움이 됩니다.', act: '파고들던 일을 저녁에 덮는 시각을 정하십시오.' },
      { name: '저안(猪眼)', at: [3.4, -1.2], power: '지금을 즐기는 여유', look: '반쯤 감긴 듯 낮게 뜬 눈입니다.', gift: '눈앞의 즐거움을 알아 곁에 있는 사람이 편안합니다.', care: '편한 쪽을 따르다 급한 일을 내일로 미룹니다.', help: '할 일을 하나로 줄여 아침에 끝내면 도움이 됩니다.', act: '내일 할 일 하나를 자기 전에 꺼내 놓으십시오.' },
      // 삼백안은 눈의 비율이 아니라 검은자 아래로 드러난 흰자로만 판정한다(at 없음).
      { name: '삼백안(三白眼)', at: null, power: '다시 일어서는 뜻', look: '검은자 아래로 흰자가 드러나는 눈입니다.', gift: '뜻이 높아 남들이 포기한 자리에서도 다시 일어섭니다.', care: '목표를 지키려는 눈빛이 강해 주변이 긴장합니다.', help: '말하기 전에 눈을 한 번 내려 쉬게 하면 도움이 됩니다.', act: '자기 전에 따뜻한 손으로 눈가를 덮어 쉬게 하십시오.' }
    ]
  },
  {
    key: 'nose', icon: '👃', part: '비상(코)', spot: '코', axes: ['noseLong', 'noseHigh'],
    types: [
      { name: '현담비(懸膽鼻)', at: [-0.9, 0.9], power: '벌고 지키는 힘', look: '콧방울이 넉넉하고 콧날이 솟아 쓸개를 매단 듯한 코입니다.', gift: '버는 힘과 지키는 힘이 함께 있어 살림의 중심을 잡습니다.', care: '쥔 것을 지키려다 쓸 때를 놓칩니다.', help: '쓸 일과 지킬 일을 따로 적어 두면 도움이 됩니다.', act: '한 달 지출에 나를 위해 쓰는 칸을 하나 만드십시오.' },
      { name: '절통비(截筒鼻)', at: [0.9, -0.9], power: '흔들림 없는 신용', look: '길고 곧으며 높이가 고른, 대나무 통을 자른 듯한 코입니다.', gift: '셈이 바르고 신용이 두터워 맡긴 사람이 안심합니다.', care: '원칙을 지키려다 기회를 오래 잽니다.', help: '기다릴 기한을 정해 두고 그날 정하면 도움이 됩니다.', act: '재기만 하던 일 하나를 가장 작은 크기로 시작하십시오.' },
      { name: '용비(龍鼻)', at: [0.9, 0.9], power: '굽히지 않는 자존심', look: '산근에서 코끝까지 길고 높게 뻗은 코입니다.', gift: '자존심이 곧아 한번 잡은 일을 놓지 않습니다.', care: '체면을 지키려다 어려운 말을 혼자 삼킵니다.', help: '믿는 한 사람에게 먼저 털어놓으면 도움이 됩니다.', act: '고맙다는 말을 하루에 한 번 먼저 건네십시오.' },
      { name: '사자코(獅鼻)', at: [-0.9, -0.9], power: '큰 배포', look: '콧방울이 넓고 콧날이 낮게 앉은 코입니다.', gift: '배포가 크고 사람을 편하게 모읍니다.', care: '베푸는 손이 커서 들어온 돈이 빨리 나갑니다.', help: '들어온 날 남길 몫을 먼저 떼어 두면 도움이 됩니다.', act: '지갑 속 영수증을 그날 저녁에 비우고 쓴 돈을 적으십시오.' }
    ]
  },
  {
    key: 'mouth', icon: '👄', part: '구상(입)', spot: '입', axes: ['mouthLift', 'mouthWide', 'lip'],
    types: [
      { name: '앙월구(仰月口)', at: [1.4, 0, 0], power: '사람을 부르는 말끝', look: '양 끝이 초승달처럼 올라간 입입니다.', gift: '말끝이 밝아 사람과 복이 함께 들어옵니다.', care: '웃음으로 넘기느라 속상한 일을 말하지 못합니다.', help: '서운한 일은 한 문장으로 짧게 말하면 도움이 됩니다.', act: '웃으며 넘긴 일이 있는 날에는 속마음을 한 줄 적으십시오.' },
      { name: '복선구(覆船口)', at: [-1.4, 0, 0], power: '새지 않는 입', look: '양 끝이 배를 엎은 듯 내려온 입입니다.', gift: '말이 무겁고, 들은 이야기를 밖으로 옮기지 않습니다.', care: '참고 지키려는 마음이 불만처럼 보입니다.', help: '고마운 일을 하루 한 번 소리 내어 말하면 도움이 됩니다.', act: '아침 첫인사를 먼저 건네십시오.' },
      { name: '대구(大口)', at: [0, 1.4, 0], power: '사람을 이끄는 말', look: '얼굴 폭에 견주어 넓은 입입니다.', gift: '말과 웃음이 시원해 사람을 이끕니다.', care: '모두를 챙기려 크게 약속하고 혼자 감당합니다.', help: '약속하기 전에 하루를 두고 재면 도움이 됩니다.', act: '한 달의 약속을 모두 적고 지킬 것에 동그라미를 치십시오.' },
      { name: '앵도구(櫻桃口)', at: [0, -1.4, 0], power: '가려 하는 말', look: '얼굴 폭에 견주어 작고 또렷한 입입니다.', gift: '말을 가려 하고 비밀을 지킵니다.', care: '실수를 피하려다 필요한 말까지 아낍니다.', help: '하고 싶은 말을 글로 먼저 적어 건네면 도움이 됩니다.', act: '하루 한 번은 묻지 않아도 내 이야기를 먼저 꺼내십시오.' },
      { name: '박순구(薄脣口)', at: [0, 0, -1.4], power: '군더더기 없는 말', look: '입술이 얇고 선이 가는 입입니다.', gift: '말이 정확하고 군더더기가 없습니다.', care: '바르게 전하려는 말이 차갑게 들립니다.', help: '상대가 애쓴 것을 먼저 짚고 말하면 도움이 됩니다.', act: '보낼 글을 다시 읽고 다정한 말 한 마디를 붙이십시오.' },
      { name: '우구(牛口)', at: [0, 0, 1.4], power: '나누는 정', look: '위아래 입술이 도톰한 입입니다.', gift: '정이 두터워 함께 먹고 나누는 자리에 사람이 모입니다.', care: '정에 이끌려 거절하지 못합니다.', help: '부탁을 받으면 내일 답하겠다고 말하면 도움이 됩니다.', act: '거절할 때 쓸 한 문장을 미리 만들어 두십시오.' },
      { name: '사자구(四字口)', at: [0, 0, 0], power: '어긋나지 않는 말', look: '너비와 두께가 고르고 양 끝이 반듯한 입입니다.', gift: '말과 행동이 어긋나지 않아 사람들이 믿고 맡깁니다.', care: '실수하지 않으려고 말이 늦게 나옵니다.', help: '할 말의 첫 문장만 정해 두고 시작하면 도움이 됩니다.', act: '덜 다듬은 생각 하나를 믿는 사람에게 먼저 보여 주십시오.' }
    ]
  },
  {
    key: 'ear', icon: '👂', part: '이상(귀)', spot: '귀', axes: ['earHigh'],
    types: [
      { name: '고이(高耳)', at: [1.3], power: '빠르게 알아듣는 귀', look: '귀가 눈선보다 높은 곳에서 시작합니다.', gift: '듣고 배우는 힘이 빨라 이른 나이에 이름이 납니다.', care: '빨리 알아듣는 만큼 남의 말을 중간에 끊습니다.', help: '끝까지 듣고 한 박자 쉰 뒤 답하면 도움이 됩니다.', act: '들은 이야기를 그날 한 줄로 적으십시오.' },
      { name: '평이(平耳)', at: [0], power: '함께 재어 보는 귀', look: '귀가 눈선과 나란히 시작합니다.', gift: '들은 말과 본 일을 함께 재어 치우치지 않습니다.', care: '양쪽을 다 헤아리다 답이 늦습니다.', help: '들은 말 가운데 따를 것 하나를 먼저 고르면 도움이 됩니다.', act: '조언을 구할 사람을 한 명으로 정하십시오.' },
      { name: '저이(低耳)', at: [-1.3], power: '오래 새겨듣는 귀', look: '귀가 눈선보다 낮은 곳에서 시작합니다.', gift: '오래 듣고 깊이 새겨, 나이 들수록 말에 무게가 실립니다.', care: '천천히 여무는 귀라 재촉을 받으면 제 길을 의심합니다.', help: '재촉하는 말에는 하룻밤 묵힌 뒤 답하면 도움이 됩니다.', act: '작년 이맘때의 나와 지금을 한 줄씩 적어 견주십시오.' }
    ]
  }
];

class AnalysisEngine {
  constructor() {
    this.faceApiModelsLoaded = false; // face-api.js 모델 로드 완료 여부
    this.animalDb = {
      animals: [
    {
        id: 'dog',
        name: '강아지상',
        emoji: '🐶',
        celebrities: ['박보영', '송중기', '강다니엘', '아이유', '백현', '수지'],
        description: `<strong>[성격 및 특징]</strong><br>
            둥글고 선한 눈매, 쳐진 눈꼬리를 가져 누구에게나 호감을 주는 인상입니다. 친근하고 다정다감한 성격으로 대인관계가 원만하며, 감정 표현에 솔직하고 애교가 많아 주변에 사람이 끊이지 않는 전형적인 인싸형 관상입니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            연애에 있어 헌신적이고 따뜻한 순애보 스타일입니다. 질투가 다소 있을 수 있으나 상대방에게 아낌없는 애정을 줍니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            사람의 이야기를 듣고 필요한 도움을 건네는 상담, 교육, 고객 응대에서 친근함이 장점이 될 수 있어요.<br><br>
            <strong>[재물운]</strong><br>
            약속을 성실히 지키며 얻은 신뢰가 새로운 일거리로 이어지는 흐름을 떠올릴 수 있어요.
        `,
        key_features: { 'jaw_shape': 'round', 'eye_slant': 'downward', 'eye_distance': 'wide' }
    },
    {
        id: 'cat',
        name: '고양이상',
        emoji: '🐱',
        celebrities: ['제니', '한소희', '강동원', '이준기', '이종석', '해린'],
        description: `<strong>[성격 및 특징]</strong><br>
            살짝 올라간 눈꼬리와 선명한 눈빛이 쿨하고 도도한 매력을 발산합니다. 첫인상은 차갑고 까칠해 보일 수 있으나 내면은 정이 많고 친해지면 애교가 터지는 '츤데레' 스타일입니다. 독립심이 강하고 자기 주관이 매우 뚜렷합니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            혼자 보내는 시간을 소중히 여긴다면 그 마음도 다정하게 전해 보세요. 다음에 만날 날을 함께 정해 두면 기다리는 시간도 편안해져요.<br><br>
            <strong>[진로 및 직업]</strong><br>
            패션, 뷰티, 디자인, 예술, 영업 등 자신의 철학과 개성을 마음껏 펼칠 수 있는 트렌디한 분야에서 두각을 나타냅니다.<br><br>
            <strong>[재물운]</strong><br>
            개성을 살린 작업에서 수익의 실마리를 찾기 쉬워요. 들인 시간과 비용을 함께 적어 두면 내 일의 값을 정하는 데 도움이 돼요.
        `,
        key_features: { 'jaw_shape': 'sharp', 'eye_slant': 'upward' }
    },
    {
        id: 'fox',
        name: '여우상',
        emoji: '🦊',
        celebrities: ['지코', '황민현', '육성재', '예지', '서인국'],
        description: `<strong>[성격 및 특징]</strong><br>
            가로로 긴 눈매와 날렵한 턱선이 세련된 인상을 줘요. 눈웃음을 지을 때 한층 부드러워지는 분위기가 매력으로 꼽혀요.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            상대의 작은 취향을 기억해 두었다가 뜻밖의 순간에 챙겨 주는 장면이 잘 어울려요.<br><br>
            <strong>[진로 및 직업]</strong><br>
            기획, 마케팅, 협상, 아이디어 사업이나 예술 분야, 말로 사람을 설득하는 세일즈에서 크게 기량을 발휘합니다.<br><br>
            <strong>[재물운]</strong><br>
            새로운 정보에 관심이 갈 때는 직접 확인한 내용과 주변의 기대를 구분해 보세요.
        `,
        key_features: { 'eye_distance': 'narrow', 'eye_slant': 'upward', 'jaw_shape': 'sharp' }
    },
    {
        id: 'deer',
        name: '사슴상',
        emoji: '🦌',
        celebrities: ['윤아', '차은우', '최민호', '고아라', '설윤'],
        description: `<strong>[성격 및 특징]</strong><br>
            유난히 맑고 큰 눈망울과 다소 긴 목을 가지고 있어 우아하고 청초한 분위기를 자아냅니다. 선하고 평화로운 성품을 지녔으며 감수성이 매우 풍부합니다. 불의를 싫어하고 지조가 있는 선비 같은 내면을 지녔습니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            보호본능을 자극해 이성에게 맹목적인 사랑을 받는 경우가 많습니다. 본인은 신중하게 사람을 골라 깊고 안정적인 관계를 추구합니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            학자, 연구원, 교육자, 순수 예술가, 공무원 등 안정적이고 깊이 있는 학구열을 요구하는 직업과 찰떡궁합입니다.<br><br>
            <strong>[재물운]</strong><br>
            일확천금보다는 안정적이고 꾸준한 재물의 흐름을 가지며, 명예가 높아짐에 따라 자연스레 부가 따라오는 운세입니다.
        `,
        key_features: { 'eye_distance': 'wide', 'nose_width': 'narrow', 'jaw_shape': 'sharp' }
    },
    {
        id: 'rabbit',
        name: '토끼상',
        emoji: '🐰',
        celebrities: ['나연', '도영', '정국', '수지', '바비'],
        description: `<strong>[성격 및 특징]</strong><br>
            동그랗고 맑은 눈매와 귀여운 앞니가 매력 포인트입니다. 하얗고 깨끗한 이미지를 가졌으며 긍정적이고 통통 튀는 에너지로 무장해 있습니다. 호기심이 많고 활동적이며 상상력이 뛰어납니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            귀엽고 사랑스러운 매력으로 남녀노소 가리지 않고 인기가 많습니다. 활기차고 알콩달콩한 연애를 선호합니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            방송이나 창작처럼 새 아이디어를 빠르게 시도해 볼 수 있는 일에서 활기를 찾을 수 있어요.<br><br>
            <strong>[재물운]</strong><br>
            새로운 활동이 작은 수입으로 이어질 수 있어요. 다시 부탁받는 일이 무엇인지 살펴보세요.
        `,
        key_features: { 'jaw_shape': 'round', 'nose_width': 'narrow' }
    },
    {
        id: 'bear',
        name: '곰상',
        emoji: '🐻',
        celebrities: ['마동석', '안재홍', '슬기', '조진웅', '고창석'],
        description: `<strong>[성격 및 특징]</strong><br>
            선이 굵거나 둥글고 듬직한 얼굴형으로 포근하고 푸근한 인상을 줍니다. 겉보기엔 무뚝뚝해 보이나 속은 매우 따뜻하고 인간미가 넘칩니다. 한 번 결심한 일은 끝까지 해내는 엄청난 끈기와 인내심의 소유자입니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            화려한 로맨스보다는 가족 같고 편안한 장기 연애에 강하며, 결혼 상대로 매우 훌륭하고 듬직한 배우자가 됩니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            건축이나 제조, 요식업처럼 반복해서 익힌 기술이 결과에 드러나는 일과 잘 어울려요.<br><br>
            <strong>[재물운]</strong><br>
            조금씩 모은 것이 시간이 지날수록 든든해지는 흐름이에요. 꾸준히 지킬 수 있는 생활 습관부터 살펴보세요.
        `,
        key_features: { 'jaw_shape': 'wide', 'nose_width': 'wide' }
    },
    {
        id: 'tiger',
        name: '호랑이상',
        emoji: '🐯',
        celebrities: ['뷔', '화사', '이정재', '김우빈', '세븐틴 호시'],
        description: `<strong>[성격 및 특징]</strong><br>
            뚜렷하고 굵은 T존과 깊고 강렬한 눈빛을 자랑하며, 존재만으로도 묵직한 카리스마와 압도적인 오라(Aura)를 내뿜습니다. 두려움이 없고 리더십이 뛰어나 무리의 우두머리가 되며 매사에 열정과 자신감이 넘칩니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            솔직하고 화끈한 직진 연애를 좋아합니다. 주도권을 쥐는 것을 선호하며 내 사람에게는 한없이 너그러운 순정파입니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            여러 사람이 함께 일할 때 방향을 제시하고 서로의 역할을 조율하는 자리에서 존재감이 살아날 수 있어요.<br><br>
            <strong>[재물운]</strong><br>
            큰 기회에 마음이 움직일 때 필요한 비용도 함께 커지기 쉬워요. 시작하기 전에 감당할 수 있는 범위를 정해 보세요.
        `,
        key_features: { 'jaw_shape': 'wide', 'eye_slant': 'upward', 'eye_distance': 'wide' }
    },
    {
        id: 'dinosaur',
        name: '공룡상',
        emoji: '🦖',
        celebrities: ['공유', '이민기', '황인엽', '탑', '김우빈'],
        description: `<strong>[성격 및 특징]</strong><br>
            윤곽과 골격이 강하게 도드라지며 큼직한 이목구비로 시원하고 남성적인(또는 걸크러시) 분위기가 납니다. 가만히 있으면 다소 무서워 보일 수 있으나 웃을 때 개구쟁이 같은 아이 얼굴이 나오는 엄청난 반전 매력이 있습니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            처음의 진지한 표정과 가까워진 뒤의 장난스러운 미소가 서로 다른 매력으로 다가갈 수 있어요.<br><br>
            <strong>[진로 및 직업]</strong><br>
            연기자, 패션모델, 스포츠 선수 혹은 현장을 누비고 직접 부딪혀 결과를 내는 자영업이나 사업 쪽에서 뛰어난 두각을 보입니다.<br><br>
            <strong>[재물운]</strong><br>
            일을 넓히고 싶은 마음이 들면 먼저 지금 하는 일에서 꾸준히 남는 몫을 확인해 보세요.
        `,
        key_features: { 'jaw_shape': 'wide', 'nose_width': 'wide', 'eye_slant': 'upward' }
    },
    {
        id: 'snake',
        name: '뱀상',
        emoji: '🐍',
        celebrities: ['승리', '카리나', '청하', '이수혁', '현아'],
        description: `<strong>[성격 및 특징]</strong><br>
            선명한 턱선과 가로로 긴 눈매가 차분하고 신비로운 인상을 줘요. 작은 차이를 유심히 살피는 모습과 잘 어울리는 상이에요.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            호감을 천천히 드러내는 편이라면 먼저 반가웠던 순간을 한마디로 전해 보세요.<br><br>
            <strong>[진로 및 직업]</strong><br>
            감각적인 디자인, 예술, 연예계, 패션계는 물론 치밀한 계획이 필요한 법조계나 투자 분석가로 일해도 크게 뻗어나갈 수 있습니다.<br><br>
            <strong>[재물운]</strong><br>
            기회를 알아보는 눈과 잠깐 멈추는 여유가 함께할 때 좋아요. 마음이 급해지면 처음 정한 기준부터 다시 꺼내 보세요.
        `,
        key_features: { 'jaw_shape': 'sharp', 'eye_slant': 'upward', 'eye_distance': 'narrow' }
    },
    {
        id: 'wolf',
        name: '늑대상',
        emoji: '🐺',
        celebrities: ['주지훈', '우도환', '세훈', '황인엽'],
        description: `<strong>[성격 및 특징]</strong><br>
            차가운 인상에 앙칼지면서도 성적인 매력미가 철철 넘치는 예리하고 강렬한 사백안 계열의 눈매를 가졌습니다. 무리에 충성하는 늑대처럼 차가운 겉모습 속에는 내 사람을 위한 의리와 거친 야성미가 동시에 공존합니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            한번 마음을 허락한 상대에게는 모든 것을 바치는 일편단심 지고지순한 사랑의 표본입니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            경찰, 군인, 운동선수 등 조직력이 강한 직단 혹은 끈질긴 추적과 집념이 요구되는 IT/기획 분야에 능합니다.<br><br>
            <strong>[재물운]</strong><br>
            한 분야에서 오래 쌓은 실력이 꾸준한 일감으로 이어지는 모습을 떠올릴 수 있어요.
        `,
        key_features: { 'jaw_shape': 'sharp', 'nose_width': 'narrow', 'eye_slant': 'upward' }
    },
    {
        id: 'monkey',
        name: '원숭이상',
        emoji: '🐵',
        celebrities: ['딘딘', '오마이걸 유아', 'MC몽', '신동엽'],
        description: `<strong>[성격 및 특징]</strong><br>
            입체적인 이목구비와 장난기 가득한 인상이 특징입니다. 눈치가 매우 빠르고 잔머리가 잘 돌며 어떤 무리에서든 시선을 사로잡는 재간둥이입니다. 습득력이 뛰어나고 다재다능하여 일명 '팔방미인'이라는 소리를 자주 듣습니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            지루할 틈이 없는 이벤트와 재치로 연인을 항상 즐겁게 해주는 낭만과 유머의 전도사입니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            임기응변이 뛰어난 예능인, 유튜버, 프로그래머, 언론인 및 서비스업 등 두뇌와 순발력을 쓰는 직업에 천부적입니다.<br><br>
            <strong>[재물운]</strong><br>
            여러 재주가 작은 수입원으로 이어질 수 있어요. 즐겁게 반복할 수 있는 일을 하나 골라 보세요.
        `,
        key_features: { 'jaw_shape': 'round', 'eye_distance': 'narrow' }
    },
    {
        id: 'horse',
        name: '말상',
        emoji: '🐴',
        celebrities: ['이광수', '최시원', '박완규', '유열'],
        description: `<strong>[성격 및 특징]</strong><br>
            다소 길고 선이 분명한 얼굴형에 시원시원한 이목구비를 가졌습니다. 마치 달리는 명마처럼 성격이 활달하고 개방적이며 에너지가 넘칩니다. 답답한 것을 싫어하고 늘 새로운 도전을 역동적으로 갈망하는 행동파입니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            열정적이고 쿨한 연애를 좋아하며 상대방과 여행이나 액티비티를 함께 즐기는 스포티한 커플형입니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            무역, 영업, 항공, 교통스튜어디스, 체육인 등 전 세계를 누비며 역동성을 요하는 필드워크에서 최고의 능력을 냅니다.<br><br>
            <strong>[재물운]</strong><br>
            활동하는 곳이 달라지면 새로운 일거리를 발견할 수도 있어요. 이동에 드는 시간과 비용도 함께 살펴보세요.
        `,
        key_features: { 'jaw_shape': 'wide', 'nose_width': 'narrow', 'eye_slant': 'downward' }
    },
    {
        id: 'pig',
        name: '돼지상',
        emoji: '🐷',
        celebrities: ['신동', '정형돈', '조세호'],
        description: `<strong>[성격 및 특징]</strong><br>
            둥근 얼굴선과 편안한 입매가 유쾌하고 넉넉한 인상을 줘요. 식탁에서 맛있는 음식을 함께 나누는 모습이 잘 어울려요.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            익숙한 일상에 다정함이 묻어나는 상이에요. 바쁜 하루 끝에 나누는 짧은 안부가 애정 표현이 될 수 있어요.<br><br>
            <strong>[진로 및 직업]</strong><br>
            음식을 정성껏 준비하거나 필요한 물건을 제때 건네는 일처럼 누군가의 생활을 돌보는 일과 잘 어울려요.<br><br>
            <strong>[재물운]</strong><br>
            함께 나누는 즐거움을 소중히 여기는 상이에요. 사람을 챙길 때 내 생활에 필요한 몫도 따로 남겨 두세요.
        `,
        key_features: { 'jaw_shape': 'round', 'nose_width': 'wide', 'eye_distance': 'wide' }
    },
    {
        id: 'eagle',
        name: '독수리상',
        emoji: '🦅',
        celebrities: ['신현준', '이적', '박명수'],
        description: `<strong>[성격 및 특징]</strong><br>
            크고 날카로운 코(매부리코 형태)와 예리한 눈빛이 특징으로 범접하기 힘든 아우라가 흐릅니다. 먼 곳을 내다보는 통찰력과 직관력이 엄청나게 뛰어나며, 기회를 포착하면 매섭게 낚아채는 매서운 승부사 기질의 소유자입니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            이상형의 기준이 높고 한 번 내 사람이다 싶으면 맹렬하게 쟁취해내는 상남자/상여자 스타일입니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            검찰, 경찰, 감사, 재무, 투자가, 평론가 등 남들이 보지 못하는 문제점을 찾아내고 예리한 판단이 요구되는 직업이 잘 맞습니다.<br><br>
            <strong>[재물운]</strong><br>
            좋은 때를 기다리는 감각을 살리려면 마음이 끌리는 제안과 그 이유를 먼저 기록해 보세요.
        `,
        key_features: { 'jaw_shape': 'sharp', 'nose_width': 'narrow', 'eye_distance': 'narrow' }
    },
    {
        id: 'sparrow',
        name: '참새상',
        emoji: '🐦',
        celebrities: ['최예나', '연우', '은하'],
        description: `<strong>[성격 및 특징]</strong><br>
            오밀조밀하고 작고 뚜렷한 이목구비, 특히 앙증맞은 입술이 매력적인 귀염상입니다. 언제나 쉴 새 없이 재잘거리며 이야기하는 것을 좋아하고 밝고 명랑하여 주변에 긍정적인 바이러스를 심어주는 해피바이러스입니다.<br><br>
            <strong>[연애 및 결혼]</strong><br>
            특유의 귀여움과 사랑스러운 애교로 연인의 마음을 살살 녹이며 늘 화기애애하고 즐거운 연애를 즐깁니다.<br><br>
            <strong>[진로 및 직업]</strong><br>
            방송인, 아나운서, 크리에이터, 서비스, 보육교사 등 언변과 공감 능력이 뛰어난 사람을 상대하는 직종에서 능력을 인정받습니다.<br><br>
            <strong>[재물운]</strong><br>
            사소한 기회들을 모아 알뜰살뜰하게 재물을 모으는 타고난 재테크의 달인입니다.
        `,
        key_features: { 'jaw_shape': 'round', 'nose_width': 'narrow', 'eye_distance': 'narrow' }
      },
      {
          id: 'crocodile',
          name: '악어상',
          emoji: '🐊',
          celebrities: ['김우빈', '류준열', '김진표'],
          description: `<strong>[성격 및 특징]</strong><br>강한 하관과 가로로 긴 입매, 무표정일 때 느껴지는 서늘한 아우라가 특징입니다. 인내심이 매우 강하며 목표를 정하면 여러 방법을 끈기 있게 검토하는 냉철한 전략가 타입입니다.<br><br><strong>[연애 및 결혼]</strong><br>쉽게 마음을 열지 않지만, 내 사람이라고 판단되면 끝까지 책임지고 보호하는 묵직한 의리를 보여줍니다.<br><br><strong>[진로 및 직업]</strong><br>정치, 금융, 대규모 프로젝트 관리, 전문 수사관 등 고도의 집중력과 압박감을 견뎌야 하는 분야에서 집중력을 발휘할 수 있어요.<br><br><strong>[재물운]</strong><br>기회를 포착하는 감각이 탁월하며, 마음에 드는 기회를 충분히 살펴본 뒤 움직이는 모습과 잘 어울려요.`,
          key_features: { 'jaw_shape': 'wide', 'eye_slant': 'neutral', 'nose_width': 'wide' }
      },
      {
          id: 'lynx',
          name: '시라소니상',
          emoji: '🐆',
          celebrities: ['현진(Stray Kids)', '예지(ITZY)', '지민(BTS)', '이재명'],
          description: `<strong>[성격 및 특징]</strong><br>고양이보다 날카롭고 표범보다 기민해 보이는 눈매가 특징입니다. 독립심이 극도로 강하며 타인의 간섭을 싫어하는 고고한 기질을 가졌습니다. 감각이 예민하고 직관력이 뛰어나 창의적인 발상을 자주 합니다.<br><br><strong>[연애 및 결혼]</strong><br>구속받는 것을 극도로 싫어하며, 서로의 사생활을 존중해주는 쿨하고 세련된 연애를 지향합니다.<br><br><strong>[진로 및 직업]</strong><br>예술가, 패션 디자이너, 프리랜서 전문가, 전문 기술직 등 자신만의 독보적인 영역을 구축할 수 있는 직업에서 성공합니다.<br><br><strong>[재물운]</strong><br>큰 조직에 의존하기보다 자신의 전문성을 바탕으로 수익을 창출하며, 자산의 독립성을 중요하게 여깁니다.`,
          key_features: { 'jaw_shape': 'sharp', 'eye_slant': 'upward', 'eye_distance': 'narrow' }
      },
      {
          id: 'lion',
          name: '사자상',
          emoji: '🦁',
          celebrities: ['최민식', '강호동', '고현정'],
          description: `<strong>[성격 및 특징]</strong><br>넓고 시원한 이마와 큼직한 이목구비, 전체적으로 중후하고 위엄 있는 골격을 가졌습니다. 타고난 지도자적 기질로 대중을 압도하는 카리스마를 발휘하며, 명예를 목숨처럼 소중히 여깁니다.<br><br><strong>[연애 및 결혼]</strong><br>배우자에게 든든한 버팀목이 되어주며, 가정을 지키려는 책임감이 매우 강한 가부장적/모성적 리더 스타일입니다.<br><br><strong>[진로 및 직업]</strong><br>고위 경영자, 정치 리더, 대형 조직의 장, 문화/예술계의 거장 등 권위와 명성이 따르는 자리에 적합합니다.<br><br><strong>[재물운]</strong><br>자신의 일에 대한 신뢰가 새로운 제안으로 이어질 수 있어요. 맡을 책임과 보상이 어울리는지도 살펴보세요.`,
          key_features: { 'jaw_shape': 'wide', 'nose_width': 'wide', 'mouth_size': 'large' }
      },
      {
          id: 'hamster',
          name: '햄스터상',
          emoji: '🐹',
          celebrities: ['호시(세븐틴)', '문별(마마무)', '정연(트와이스)', '민경훈'],
          description: `<strong>[성격 및 특징]</strong><br>통통한 볼살과 동그랗고 맑은 눈, 귀여운 입매를 가졌습니다. 에너지가 넘치고 부지런하며, 주변 사람들에게 즐거움을 주는 분위기 메이커입니다. 작아 보이지만 실속이 매우 알찬 타입입니다.<br><br><strong>[연애 및 결혼]</strong><br>보호본능을 자극하며 연인에게 끊임없는 귀여움과 활력을 제공합니다. 안정적이고 소소한 행복을 추구합니다.<br><br><strong>[진로 및 직업]</strong><br>크리에이터, 마케팅, 서비스 기획, 아동 교육 등 친근함과 창의성이 필요한 분야에서 두각을 나타냅니다.<br><br><strong>[재물운]</strong><br>돈을 모으는 재미를 아는 타입으로, 소액 저축부터 시작해 차곡차곡 자산을 불려 나가는 실속파 부자운입니다.`,
          key_features: { 'jaw_shape': 'round', 'eye_distance': 'wide', 'nose_width': 'narrow' }
      },
      {
          id: 'otter',
          name: '수달상',
          emoji: '🦦',
          celebrities: ['영재(GOT7)', '셔누(몬스타엑스)', '강민경'],
          description: `<strong>[성격 및 특징]</strong><br>부드러운 얼굴 선과 매끈한 피부, 친근한 미소가 특징입니다. 사교성이 매우 뛰어나 적이 없으며, 손재주나 감각이 영특하여 어떤 일이든 빠르게 습득하는 재주꾼입니다.<br><br><strong>[연애 및 결혼]</strong><br>연인과 친구처럼 편안하게 지내는 스타일이며, 다정다감하고 세심한 배려로 관계를 건강하게 유지합니다.<br><br><strong>[진로 및 직업]</strong><br>엔지니어링, 요리사, 수공예, 방송 기술 등 정교한 기술이나 감각적인 숙련도를 요하는 직업에서 대성합니다.<br><br><strong>[재물운]</strong><br>자신의 기술력과 재능이 곧 돈이 되는 구조이며, 인적 네트워크를 통해 유익한 경제 정보를 얻는 운세입니다.`,
          key_features: { 'jaw_shape': 'round', 'eye_slant': 'neutral', 'nose_width': 'narrow' }
      },
      {
          id: 'alpaca',
          name: '알파카상',
          emoji: '🦙',
          celebrities: ['진(BTS)', '임영웅', '임시완'],
          description: `<strong>[성격 및 특징]</strong><br>다소 긴 하관과 순한 눈망울, 깨끗한 인상이 돋보입니다. 성품이 온화하고 차분하며, 예의 바른 태도로 주변의 신망이 두텁습니다. 보기보다 고집이 있고 자기 신념이 확고한 외유내강형입니다.<br><br><strong>[연애 및 결혼]</strong><br>한결같은 마음으로 상대방을 대하며, 갈등을 대화로 해결하려는 평화주의적 연애 스타일입니다.<br><br><strong>[진로 및 직업]</strong><br>외교관, 상담사, 큐레이터, 화이트칼라 전문직 등 정돈된 환경에서 지적 능력을 발휘하는 직업이 최적입니다.<br><br><strong>[재물운]</strong><br>성실함을 바탕으로 한 정직한 수익을 선호하며, 장기적인 안목으로 안정적인 자산을 구축하는 운입니다.`,
          key_features: { 'jaw_shape': 'sharp', 'eye_distance': 'wide', 'nose_width': 'narrow' }
      },
      {
          id: 'koala',
          name: '코알라상',
          emoji: '🐨',
          celebrities: ['RM(BTS)', '최우식'],
          description: `<strong>[성격 및 특징]</strong><br>둥근 콧날과 살짝 처진 눈매, 여유로운 표정이 특징입니다. 매사에 서두르지 않는 침착함을 지녔으며, 본인만의 명확한 휴식과 일의 경계가 있습니다. 사색을 즐기는 지성미를 풍깁니다.<br><br><strong>[연애 및 결혼]</strong><br>포근하고 안정감 있는 연애를 선호하며, 상대방의 이야기를 잘 들어주는 훌륭한 리스너가 되어줍니다.<br><br><strong>[진로 및 직업]</strong><br>작가, 철학자, 연구원, 심리 치료사 등 깊은 사고와 분석이 필요한 학문적 영역에서 성과를 냅니다.<br><br><strong>[재물운]</strong><br>불필요한 지출을 싫어하는 검소한 생활 습관을 지녔으며, 노후 준비가 철저한 안정 지향적 재물운입니다.`,
          key_features: { 'jaw_shape': 'round', 'eye_slant': 'downward', 'nose_width': 'wide' }
      },
      {
          id: 'leopard',
          name: '표범상',
          emoji: '🐆',
          celebrities: ['원우(세븐틴)', '소연((여자)아이들)'],
          description: `<strong>[성격 및 특징]</strong><br>날렵한 턱선과 눈꼬리가 살짝 올라간 인상으로 카리스마와 세련미가 공존합니다. 주관이 뚜렷하고 자신감이 넘치며 어떤 상황에서도 굴하지 않는 당당함이 매력적인 관상입니다.<br><br><strong>[연애 및 결혼]</strong><br>연애에 있어서도 주도적이며, 쿨하고 열정적인 연애를 선호합니다. 상대방을 이끄는 강인한 리더십이 있습니다.<br><br><strong>[진로 및 직업]</strong><br>엔터테인먼트, 패션, 리더십을 발휘하는 관리직, 혹은 트렌드를 선도하는 마케터 등에 탁월한 재능이 있습니다.<br><br><strong>[재물운]</strong><br>새로운 일을 시작하는 데 마음이 끌린다면 작게 시험해 볼 방법을 먼저 찾아보세요.`,
          key_features: { 'jaw_shape': 'sharp', 'eye_slant': 'upward', 'eye_distance': 'wide' }
      },
      {
          id: 'giraffe',
          name: '기린상',
          emoji: '🦒',
          celebrities: ['이광수', '첸(EXO)'],
          description: `<strong>[성격 및 특징]</strong><br>다소 긴 얼굴형과 맑은 눈이 지적이고 우아한 느낌을 줍니다. 성품이 온화하고 평화주의적이며, 눈앞의 이익보다는 멀리 내다보는 혜안과 뛰어난 통찰력을 지녔습니다.<br><br><strong>[연애 및 결혼]</strong><br>안정적이고 배려심 깊은 연애를 선호합니다. 다툼을 싫어하여 상대방을 포용할 줄 아는 성숙한 사랑을 합니다.<br><br><strong>[진로 및 직업]</strong><br>학자, 연구원, 기획자, 컨설턴트 등 장기적 안목과 지적 능력이 요구되는 전략 분야에서 빛을 발합니다.<br><br><strong>[재물운]</strong><br>일확천금보다는 차곡차곡 쌓아올리는 안정적인 재물운을 지녔으며, 멀리 내다보고 계획을 짜는 모습과 잘 어울려요.`,
          key_features: { 'jaw_shape': 'sharp', 'eye_distance': 'wide', 'nose_width': 'narrow' }
      },
      {
          id: 'frog',
          name: '개구리상',
          emoji: '🐸',
          celebrities: ['김민희', '하연수'],
          description: `<strong>[성격 및 특징]</strong><br>미간이 다소 넓은 큰 눈과 시원시원하고 넓은 입매로 톡톡 튀는 존재감과 개성이 매력적입니다. 매사에 활발하고 유쾌하며 주변에 언제나 웃음을 전해주는 긍정 에너지의 소유자입니다.<br><br><strong>[연애 및 결혼]</strong><br>친구처럼 편안하고 즐거운 연애를 추구하며, 상대방에게 지루할 틈을 주지 않는 유머 감각이 있습니다.<br><br><strong>[진로 및 직업]</strong><br>방송인, 크리에이터, 영업직, 홍보 등 톡톡 튀는 매력과 뛰어난 언변을 적극적으로 활용하는 직업이 좋습니다.<br><br><strong>[재물운]</strong><br>자신의 넓은 대인 관계와 뛰어난 친화력을 무기로 다양한 인맥을 통해 뜻밖의 재물과 행운을 얻습니다.`,
          key_features: { 'jaw_shape': 'round', 'eye_distance': 'wide', 'mouth_size': 'large' }
      },
      {
          id: 'camel',
          name: '낙타상',
          emoji: '🐫',
          celebrities: ['안영미', '이적'],
          description: `<strong>[성격 및 특징]</strong><br>이국적이고 깊게 패인 눈매와 다소 긴 콧대를 가졌습니다. 어떠한 고난에도 굴하지 않는 인내심과 끈기를 지녔으며, 주변 환경에 흔들림 없이 묵묵히 자신의 길을 개척하는 스타일입니다.<br><br><strong>[연애 및 결혼]</strong><br>한 번 맺은 인연을 매우 소중히 여기며, 오랜 시간 동안 변치 않는 사랑을 유지하는 진정성 있는 순애보입니다.<br><br><strong>[진로 및 직업]</strong><br>무역, 해외 비즈니스, 중장기 프로젝트 관리자, 탐험가 등 고도의 지구력과 스케일이 큰 업무에 적합합니다.<br><br><strong>[재물운]</strong><br>초반의 더딘 성과에 지칠 때는 지금껏 차근차근 쌓아 온 기술과 인연을 돌아보세요.`,
          key_features: { 'nose_width': 'wide', 'jaw_shape': 'sharp', 'eye_slant': 'neutral' }
      },
      {
          id: 'turtle',
          name: '거북이상',
          emoji: '🐢',
          celebrities: ['하연수', '솔라(마마무)'],
          description: `<strong>[성격 및 특징]</strong><br>둥글고 부드러운 얼굴형에 가로로 넓게 퍼지는 환하고 온화한 미소가 가장 큰 매력입니다. 신중하고 차분하며 어떤 위기 상황에서도 쉽게 흔들리지 않는 굳건함을 지녀 타인에게 깊은 신뢰를 줍니다.<br><br><strong>[연애 및 결혼]</strong><br>마음을 열기까지 느리지만 매우 확실하게 키워가는 편이며, 믿음직하고 따뜻한 가정을 꾸리는 데 탁월합니다.<br><br><strong>[진로 및 직업]</strong><br>교육자, 공무원, 법조인, 재무 상담가 등 신뢰감과 성실함이 그 어떤 능력보다 중요하게 여겨지는 직업에서 존경받습니다.<br><br><strong>[재물운]</strong><br>위험한 투기보다는 꾸준한 저축과 안전 자산을 선호하며, 시간이 흐를수록 흔들리지 않는 탄탄한 재산을 굳힙니다.`,
          key_features: { 'jaw_shape': 'round', 'eye_slant': 'neutral', 'mouth_size': 'large' }
      }


]
    };
  }

  async loadDatabase() {
    return Promise.resolve();
  }

  calculateDistance(p1, p2) {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    const dz = p1.z - p2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  calculateAngle(p1, p2) {
    return Math.atan2(p2.y - p1.y, p2.x - p1.x) * (180 / Math.PI);
  }

  extractGeometricFeatures(landmarks, aspect) {
    // ── 종횡비 보정 ──
    // MediaPipe 랜드마크는 정규화 좌표(x=px/이미지폭, y=px/이미지높이)라, 비정사각형 이미지에서는
    // faceRatio = (실제 가로/세로) × (이미지높이/이미지폭) 으로 왜곡된다. 세로형 셀카(4:5)면 갸름한
    // 얼굴이 넓게(곰상으로) 측정됨. x·z에 (W/H)를 곱해 실제 기하비로 복원한다(정사각형이면 A=1, 무변화).
    const A = (typeof aspect === 'number' && isFinite(aspect) && aspect > 0) ? aspect : 1;
    if (A !== 1) {
      landmarks = landmarks.map((p) => ({ x: p.x * A, y: p.y, z: (p.z || 0) * A }));
    }

    const LEFT_EYE_OUT = landmarks[226];
    const LEFT_EYE_IN = landmarks[133];
    const LEFT_EYE_TOP = landmarks[159];
    const LEFT_EYE_BOTTOM = landmarks[145];
    const RIGHT_EYE_IN = landmarks[362];
    const RIGHT_EYE_OUT = landmarks[446];
    const RIGHT_EYE_TOP = landmarks[386];
    const RIGHT_EYE_BOTTOM = landmarks[374];
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    
    // 오관(五官)과 삼정(三停)을 구성하는 우주의 좌표점
    const NOSE_LEFT = landmarks[129];
    const NOSE_RIGHT = landmarks[358];
    const NOSE_TIP = landmarks[2];
    const GLABELLA = landmarks[168]; 
    const CHIN = landmarks[152];
    const JAW_LEFT = landmarks[149];
    const JAW_RIGHT = landmarks[378];
    // 얼굴 최대 폭(관골/귀 앞). FACE_OVAL 위상에서 149/378은 턱끝(152)에서 3칸 떨어진
    // 하관 점이라 "턱 폭"을 잰다. 아키타입 표(0.62~0.93)와 아래 임계값들은 전부
    // 광대폭/얼굴길이 기준이라, 턱 폭을 쓰면 모든 얼굴이 표 최솟값(기린 0.62)으로 붙었다.
    const FACE_LEFT = landmarks[234];
    const FACE_RIGHT = landmarks[454];
    const FOREHEAD = landmarks[10];
    const MOUTH_LEFT = landmarks[61];
    const MOUTH_RIGHT = landmarks[291];
    const MOUTH_TOP = landmarks[13];
    const MOUTH_BOTTOM = landmarks[14];
    const EAR_LEFT_TOP = landmarks[127];
    const EAR_LEFT_BOTTOM = landmarks[132];

    const faceLength = this.calculateDistance(FOREHEAD, CHIN);
    const jawWidth = this.calculateDistance(JAW_LEFT, JAW_RIGHT);
    const faceWidth = this.calculateDistance(FACE_LEFT, FACE_RIGHT);

    const leftEyeWidth = this.calculateDistance(LEFT_EYE_IN, LEFT_EYE_OUT);
    const rightEyeWidth = this.calculateDistance(RIGHT_EYE_IN, RIGHT_EYE_OUT);
    const eyeWidth = (leftEyeWidth + rightEyeWidth) / 2;
    const leftEyeHeight = this.calculateDistance(LEFT_EYE_TOP, LEFT_EYE_BOTTOM);
    const rightEyeHeight = this.calculateDistance(RIGHT_EYE_TOP, RIGHT_EYE_BOTTOM);
    const eyeHeight = (leftEyeHeight + rightEyeHeight) / 2;
    // 아래 6축은 phyCalibrateAxis 로 표 좌표계에 맞춘 값이다(파일 상단 PHY_AXIS_CALIBRATION).
    // 원시값을 그대로 쓰면 아키타입 표·임계값 217개와 스케일이 어긋난다.
    const eyeRatio = phyCalibrateAxis('eyeRatio', eyeWidth / (eyeHeight || 1));

    // 눈꼬리의 기울기 역학 (관상학적 음양의 균형을 수치화)
    // OUT.y가 작을수록(위로 올라갈수록) 기울기 상승.
    // 🔴 이 값은 각도가 아니라 정규화 y차다 — 얼굴이 사진에서 차지하는 크기에 비례한다.
    //    실측 폭이 1.11(중앙 -0.20)뿐이라 표의 -6.5~+4.5 대역에 닿지 못했고, eyeSlant 게이트
    //    49개 중 39개가 한 장도 발화하지 않았다. 보정으로 대역을 맞춘다.
    const leftSlant = (LEFT_EYE_OUT.y - LEFT_EYE_IN.y) * 100;
    const rightSlant = (RIGHT_EYE_OUT.y - RIGHT_EYE_IN.y) * 100;
    // 음수면 꼬리가 위로 솟구친 형상(음의 기운/호랑이·고양이상), 양수면 아래로 처진 형상(양의 기운/강아지·사슴상)
    const eyeSlantAngle = phyCalibrateAxis('eyeSlant', (leftSlant + rightSlant) / 2);
    const eyeAsymmetry = Math.abs(leftEyeWidth - rightEyeWidth) / (eyeWidth || 1);
    const eyeSlantDelta = Math.abs(leftSlant - rightSlant);

    // 미간(눈 사이)의 거리 계산 (관상학적 인당의 넓이)
    const interEyeDistance = this.calculateDistance(LEFT_EYE_IN, RIGHT_EYE_IN);
    const eyeDistRatio = phyCalibrateAxis('eyeDistRatio', interEyeDistance / (eyeWidth || 1));

    const noseWidth = this.calculateDistance(NOSE_LEFT, NOSE_RIGHT);
    const noseLength = this.calculateDistance(GLABELLA, NOSE_TIP);
    const noseRatio = noseLength / (noseWidth || 1); 
    const noseWidthRatio = phyCalibrateAxis('noseWidthRatio', noseWidth / (interEyeDistance || 1));
    const noseZ = Math.abs((NOSE_TIP.z || 0) - (JAW_LEFT.z || 0));

    const mouthWidth = this.calculateDistance(MOUTH_LEFT, MOUTH_RIGHT);
    const mouthCenterY = (MOUTH_TOP.y + MOUTH_BOTTOM.y) / 2;
    const mouthCornerY = (MOUTH_LEFT.y + MOUTH_RIGHT.y) / 2;
    // 앙월구(초승달) vs 복선구 (입꼬리의 고조를 결정짓는 운명의 곡선)
    const mouthCurve = mouthCenterY - mouthCornerY; 

    const earHeight = this.calculateDistance(EAR_LEFT_TOP, EAR_LEFT_BOTTOM);

    // ── 눈썹(眉相) 지표: 오관 정식 5부위(眉·眼·鼻·口·耳) 완성을 위해 추가 ──
    // MediaPipe FaceMesh 눈썹 하단 라인: 왼쪽 inner=55/outer=46/mid=52, 오른쪽 inner=285/outer=276/mid=282
    const LEFT_BROW_INNER = landmarks[55];
    const LEFT_BROW_OUTER = landmarks[46];
    const LEFT_BROW_MID   = landmarks[52];
    const RIGHT_BROW_INNER = landmarks[285];
    const RIGHT_BROW_OUTER = landmarks[276];
    const RIGHT_BROW_MID   = landmarks[282];
    // 눈썹 기울기: 바깥끝이 안끝보다 위(y작음)면 음수=검미(올라간 눈썹), 양수=팔자미(처진 눈썹)
    const browSlant = (((LEFT_BROW_OUTER.y - LEFT_BROW_INNER.y) + (RIGHT_BROW_OUTER.y - RIGHT_BROW_INNER.y)) / 2) * 100;
    // 눈썹 곡률(아치): 중앙이 양끝보다 위(y작음)면 양수=아치/초승달, 0에 가까우면 일자
    const leftBrowArch  = (((LEFT_BROW_INNER.y + LEFT_BROW_OUTER.y) / 2) - LEFT_BROW_MID.y) * 100;
    const rightBrowArch = (((RIGHT_BROW_INNER.y + RIGHT_BROW_OUTER.y) / 2) - RIGHT_BROW_MID.y) * 100;
    const browArch = (leftBrowArch + rightBrowArch) / 2;
    // 눈썹-눈 거리(눈 높이 대비): 넓으면 여유·부귀, 좁으면 성급
    const browEyeGap = ((Math.abs(LEFT_BROW_MID.y - LEFT_EYE_TOP.y) + Math.abs(RIGHT_BROW_MID.y - RIGHT_EYE_TOP.y)) / 2) / (eyeHeight || 1);

    const upper_len = this.calculateDistance(FOREHEAD, GLABELLA);
    const middle_len = this.calculateDistance(GLABELLA, NOSE_TIP);
    const lower_len = this.calculateDistance(NOSE_TIP, CHIN);
    const total_samjung = upper_len + middle_len + lower_len;
    const jawTilt = Math.abs((JAW_LEFT.y || 0) - (JAW_RIGHT.y || 0)) * 100;
    const faceCenterX = ((JAW_LEFT.x || 0) + (JAW_RIGHT.x || 0)) / 2;
    const noseCenterOffset = Math.abs((NOSE_TIP.x || 0) - faceCenterX) / (jawWidth || 1);
    const faceSizeScore = clamp((faceLength / 0.32) * 100, 45, 100);
    const frontalityPenalty = Math.min(25, eyeAsymmetry * 80 + noseCenterOffset * 20 + jawTilt * 1.2);
    const slantStabilityPenalty = Math.min(20, eyeSlantDelta * 2.5);
    const qualityScore = Math.round(clamp(faceSizeScore - frontalityPenalty - slantStabilityPenalty, 45, 100));

    const faceRatio = phyCalibrateAxis('faceRatio', faceWidth / (faceLength || 1));
    const mouthRatio = phyCalibrateAxis('mouthRatio', mouthWidth / (noseWidth || 1));

    return {
      faceRatio: faceRatio, // 0.72(Sharp) ~ 0.88(Wide)
      faceLength: faceLength,
      faceWidth: faceWidth,
      eyeRatio: eyeRatio, 
      eyeSlant: eyeSlantAngle, // -5(Upward) ~ +5(Downward)
      eyeDistRatio: eyeDistRatio, // 0.8(Narrow) ~ 1.2(Wide)
      eyeDistance: eyeDistRatio,
      eyeAsymmetry: eyeAsymmetry,
      eyeSlantDelta: eyeSlantDelta,
      eyeHeight: eyeHeight,
      eyeWidth: eyeWidth,
      leftEyeWidth: leftEyeWidth,
      rightEyeWidth: rightEyeWidth,
      noseRatio: noseRatio,
      noseWidthRatio: noseWidthRatio, // 0.7(Narrow) ~ 1.0(Wide)
      noseZ: noseZ,
      noseWidth: noseWidth,
      // 마의상법 해설에 쓰는 사진 비율. 동물상 점수용 보정값이나 각도가 아니다.
      noseFaceWidthRatio: faceWidth > 0 ? noseWidth / faceWidth : null,
      eyeTailOffsetRatio: eyeWidth > 0 ? (leftSlant + rightSlant) / (200 * eyeWidth) : null,
      browGapRatio: eyeWidth > 0 ? this.calculateDistance(LEFT_BROW_INNER, RIGHT_BROW_INNER) / eyeWidth : null,
      mouthCurve: mouthCurve,
      mouthRatio: mouthRatio, // 1.1(Small) ~ 1.6(Large)
      mouthWidth: mouthWidth,
      earRatio: earHeight / (faceLength||1),
      earPosition: EAR_LEFT_TOP.y < LEFT_EYE_OUT.y ? "high" : "normal",
      browSlant: browSlant,
      browArch: browArch,
      browEyeGap: browEyeGap,
      jawSquareness: faceRatio, // faceRatio 와 같은 식이라 보정본을 공유한다 (UI 턱선 문구가 0.86 을 읽는다)
      qualityScore: qualityScore,
      // 여성형 판별용 추가 수치
      // 하관 기준 유지 — detectFeminineFace(>=0.72)의 입력이라 분모를 얼굴 최대폭으로 바꾸면
      // 값이 ~1.2에서 ~0.75로 무너져 성별 분기가 대량으로 뒤집힌다.
      eyeToFaceRatio: (eyeWidth * 2 + interEyeDistance) / (jawWidth || 1), // 눈이 하관 대비 얼마나 큰지
      lipThickness: this.calculateDistance(MOUTH_TOP, MOUTH_BOTTOM),
      chinLength: lower_len / (total_samjung || 1), // 하정 비율 (털선 길이)
      samjung: {
        upper: upper_len / total_samjung,
        middle: middle_len / total_samjung,
        lower: lower_len / total_samjung
      }
    };
  }

  // ============================================
  // 여성형 얼굴 정밀 판별 함수 (0~100 점수)
  // 랜드마크 기하학적 특성으로 성별 구분 없이 자동 감지
  // ============================================
  detectFeminineFace(features) {
    let score = 0;

    // 1. 얼굴 대비 눈 크기 비율 (여성은 눈이 얼굴 대비 더 큼)
    if (features.eyeToFaceRatio >= 0.72) score += 20;
    else if (features.eyeToFaceRatio >= 0.65) score += 12;
    else if (features.eyeToFaceRatio >= 0.60) score += 5;

    // 2. 코 너비 (여성은 코가 좁고 작음)
    if (features.noseWidthRatio <= 0.82) score += 18;
    else if (features.noseWidthRatio <= 0.90) score += 12;
    else if (features.noseWidthRatio <= 0.95) score += 6;

    // 3. 눈 세로 비율 (여성은 눈이 더 둥글고 큼 - eyeRatio가 더 낮음)
    if (features.eyeRatio <= 2.3) score += 18;
    else if (features.eyeRatio <= 2.6) score += 12;
    else if (features.eyeRatio <= 2.9) score += 6;

    // 4. 입 크기 (여성은 입이 작고 단정)
    if (features.mouthRatio <= 1.25) score += 15;
    else if (features.mouthRatio <= 1.35) score += 10;
    else if (features.mouthRatio <= 1.42) score += 4;

    // 5. 하정(털선) 비율 (여성은 털이 짧고 갸름 → 하정 비율이 작음)
    if (features.chinLength <= 0.32) score += 15;
    else if (features.chinLength <= 0.35) score += 8;
    else if (features.chinLength <= 0.37) score += 3;

    // 6. 미간 거리 (여성은 미간이 넓음)
    if (features.eyeDistRatio >= 1.10) score += 14;
    else if (features.eyeDistRatio >= 1.02) score += 8;
    else if (features.eyeDistRatio >= 0.95) score += 3;

    return Math.min(100, score); // 0~100
  }

      // ============================================
    //  영혼의 그림자 (Karma Shadow) 비술 계산
    // ============================================
    calculateKarmaShadow(landmarks) {
      // 1. 재물 누수의 상 (노공/露孔)
      // 코끝(NOSE_TIP: 2)과 콧볼 하단(NOSE_BOTTOM: 164) 비교. 정면에서 기운이 새어나갈 각도 (들창코)
      const NOSE_TIP = landmarks[2];
      const NOSE_BOTTOM = landmarks[164];
      const NOSE_LEFT = landmarks[129];
      const NOSE_RIGHT = landmarks[358];
      const noseWidth = this.calculateDistance(NOSE_LEFT, NOSE_RIGHT);
      // 코끝이 위로 들릴수록(y값이 작을수록) 코 평수 대비 들린 비율 증가
      const upturnedRatio = (NOSE_BOTTOM.y - NOSE_TIP.y) / (noseWidth || 1);
      let karmaNose = 0;
      // Strict: 들창코 = upturnedRatio > 0.12 (정면 기준 콧구멍 30% 이상 노출 수준)
      if (upturnedRatio > 0.12) {
        karmaNose = Math.min(100, Math.pow((upturnedRatio - 0.12) * 120, 2));
      }

      // 2. 파멸과 투쟁의 상 (사백안/하백안)
      // 눈의 세로 폭이 가로에 비해 비정상적으로 크면 흰자위가 흉하게 드러남
      const LEFT_EYE_IN = landmarks[133];
      const LEFT_EYE_OUT = landmarks[226];
      const LEFT_EYE_TOP = landmarks[159];
      const LEFT_EYE_BOTTOM = landmarks[145];
      const eyeWidth = this.calculateDistance(LEFT_EYE_IN, LEFT_EYE_OUT);
      const eyeHeight = this.calculateDistance(LEFT_EYE_TOP, LEFT_EYE_BOTTOM);
      const eyeOpenness = eyeHeight / (eyeWidth || 1);
      let karmaEye = 0;
      if (eyeOpenness > 0.45) {
        // 백안이 드러나는 살기. 파란만장 지수 폭발
        karmaEye = Math.min(100, Math.pow((eyeOpenness - 0.45) * 45, 2));
      }

      // 3. 고독과 쇠퇴의 상 (극단적 복선구)
      // 입꼬리가 배가 뒤집힌 듯 깊게 쳐진 닫힌 입매
      const MOUTH_LEFT = landmarks[61];
      const MOUTH_RIGHT = landmarks[291];
      const MOUTH_TOP = landmarks[13];
      const MOUTH_BOTTOM = landmarks[14];
      const mouthCenterY = (MOUTH_TOP.y + MOUTH_BOTTOM.y) / 2;
      const mouthCornerY = (MOUTH_LEFT.y + MOUTH_RIGHT.y) / 2;
      const mouthCurve = mouthCenterY - mouthCornerY; // 음수(-) 일수록 깊게 쳐짐
      const lipThickness = this.calculateDistance(MOUTH_TOP, MOUTH_BOTTOM);
      const mouthWidth = this.calculateDistance(MOUTH_LEFT, MOUTH_RIGHT);
      const lipRatio = lipThickness / (mouthWidth || 1);
      let karmaMouth = 0;
      if (mouthCurve < 0) { // 쳐진 입매
        const curvePenalty = Math.pow(Math.abs(mouthCurve) * 200, 2); // 가파를수록 강력
        const thinPenalty = lipRatio < 0.15 ? Math.pow((0.15 - lipRatio) * 100, 2) : 0; // 얇은 입술
        karmaMouth = Math.min(100, curvePenalty + thinPenalty);
      }

      // 4. 편협과 막힘의 상 (명궁 협소)
      // 두 눈썹 사이 거리가 눈의 폭에 비해 억눌려 있음
      const RIGHT_EYE_IN = landmarks[362];
      const interEyeDist = this.calculateDistance(LEFT_EYE_IN, RIGHT_EYE_IN);
      const glabellaRatio = interEyeDist / (eyeWidth || 1);
      let karmaGlabella = 0;
      if (glabellaRatio < 1.0) { // 명궁이 좁음
        // 영적인 통로가 닫힌 고난 지수
        karmaGlabella = Math.min(100, Math.pow((1.0 - glabellaRatio) * 40, 2));
      }

      // 5. 말년 고독의 상 (빈약한 하관과 깎인 턱)
      // 턱선의 각도가 가파르고(삼각함수 y/x) 빈약하게 뒤로 밀림(z축 비율)
      const CHIN = landmarks[152];
      const JAW_LEFT = landmarks[149];
      const JAW_RIGHT = landmarks[378];
      const jawDropY = CHIN.y - JAW_LEFT.y;
      const jawStepX = Math.abs(CHIN.x - JAW_LEFT.x);
      const jawAngle = Math.atan2(jawDropY, jawStepX) * (180 / Math.PI); // 가파른 각도
      let karmaJaw = 0;
      if (jawAngle > 45) { // 하관 피라미드각이 예리하고 가파를 때
        karmaJaw = Math.min(100, Math.pow((jawAngle - 45) * 1.5, 2)); // 지지 기반 붕괴 지수
      }

      //  전체 업보(Karma Shadow Score) 집대성 (0~100)
      const totalKarma = Math.min(100, (karmaNose + karmaEye + karmaMouth + karmaGlabella + karmaJaw) / 5);

      // 운명 개운법 (심상 처방)
      let karmaAdvice = "부모가 물려준 음덕(陰德)이 훌륭하여 얼굴에 머무는 탁한 그림자가 거의 없습니다. 지금의 온화한 마음(心相)을 잃지 말고 베푸는 삶을 영위하십시오.";
      if (totalKarma >= 15 && totalKarma < 40) {
        karmaAdvice = "삶의 작은 풍파가 얼굴의 굴곡으로 서서히 흔적을 남기고 있습니다. 매사 너그러운 마음(寬心)과 유연한 태도로 얽힌 기운을 풀어낸다면 흉은 길로 바뀔 것입니다.";
      } else if (totalKarma >= 40) {
        karmaAdvice = "오만의 뿔과 투쟁의 그림자가 관상에 깊게 드리워 노년의 쇠퇴(고독, 재물 흩어짐)가 예견됩니다. 허나 <b>관상은 심상을 이기지 못하는 법(相不如心)</b>. 매일 거울 앞에서 하심(下心)하고 감사의 미소(笑門萬福來)를 연습한다면 운명의 거대한 중력장조차 끊어낼 수 있을 것입니다.";
      }

      return {
        score: totalKarma.toFixed(1),
        nose: karmaNose.toFixed(1),
        eye: karmaEye.toFixed(1),
        mouth: karmaMouth.toFixed(1),
        glabella: karmaGlabella.toFixed(1),
        jaw: karmaJaw.toFixed(1),
        advice: karmaAdvice
      };
    }

  // ============================================
  // 안좋은 관상(凶相) 정밀 감지 시스템
  // 전통 관상학 10대 흉상 종합 분석
  // ============================================
  detectNegativePhysiognomy(landmarks, features, aspect) {
    const negativeTraits = [];

    // ── 랜드마크 추출 ──
    const LEFT_EYE_IN = landmarks[133];
    const LEFT_EYE_OUT = landmarks[226];
    const LEFT_EYE_TOP = landmarks[159];
    const LEFT_EYE_BOTTOM = landmarks[145];
    const RIGHT_EYE_IN = landmarks[362];
    const RIGHT_EYE_OUT = landmarks[446];
    const RIGHT_EYE_TOP = landmarks[386];
    const RIGHT_EYE_BOTTOM = landmarks[374];
    const NOSE_TIP = landmarks[2];
    const NOSE_BOTTOM = landmarks[164];
    const NOSE_LEFT = landmarks[129];
    const NOSE_RIGHT = landmarks[358];
    const MOUTH_LEFT = landmarks[61];
    const MOUTH_RIGHT = landmarks[291];
    const MOUTH_TOP = landmarks[13];
    const CHIN = landmarks[152];
    const FOREHEAD = landmarks[10];

    const eyeWidth = this.calculateDistance(LEFT_EYE_IN, LEFT_EYE_OUT);
    const eyeHeight = this.calculateDistance(LEFT_EYE_TOP, LEFT_EYE_BOTTOM);
    const noseWidth = this.calculateDistance(NOSE_LEFT, NOSE_RIGHT);
    const faceLength = this.calculateDistance(FOREHEAD, CHIN);

    // ─── 1. 삼백안/사백안 (三白眼/四白眼) ───
    // 눈의 가로세로 비율이 아니라 검은자 아래로 드러난 흰자로 판정한다. 홍채 점이 없는 사진에서는 말하지 않는다.
    const whiteBelow = this.measureOrgans(landmarks, aspect).whiteBelow;
    const sanpakuSeverity = whiteBelow == null ? 0 : Math.max(0, Math.min(100, 25 + (whiteBelow - 0.02) * 900));
    negativeTraits.push({
      name: '삼백안/사백안', hanja: '三白眼/四白眼', icon: '👁️‍🗨️',
      severity: Math.round(sanpakuSeverity), detected: whiteBelow != null && whiteBelow >= 0.02,
      description: '눈의 세로 폭이 넓어 흰자위(白眼)가 세 방향 이상으로 드러나는 형상입니다. 관상학에서는 <b>충동적 기질, 예기치 못한 재난, 배은망덕의 기운</b>이 서린 징조로 봅니다.',
      advice: '매사 감정을 다스리고 은혜를 갚는 습관(報恩行)을 들이면 살기(殺氣)가 덕(德)으로 변합니다.'
    });

    // ─── 2. 삼각안 (三角眼) ───
    // 눈꼬리가 급격히 치켜올라가며 눈 전체가 삼각형 모양
    let triangleEyeSeverity = 0;
    const es = features.eyeSlant;
    const er = features.eyeRatio;
    if (es <= -5.0 && er <= 2.8) {
      triangleEyeSeverity = Math.min(100,
        ((-5.0 - es) / 5.0 * 50) + ((2.8 - er) / 0.8 * 50));
    } else if (es <= -4.0) {
      triangleEyeSeverity = Math.min(60, ((-4.0 - es) / 6.0) * 60);
    }
    negativeTraits.push({
      name: '삼각안', hanja: '三角眼', icon: '🔺',
      severity: Math.round(Math.max(0, triangleEyeSeverity)), detected: triangleEyeSeverity >= 25,
      description: '눈꼬리가 급격히 치켜올라가며 눈 전체가 삼각형 모양을 이루는 형상입니다. <b>의심이 많고 냉혹하며, 잔인한 성정</b>이 서린 흉상(凶相)으로 봅니다.',
      advice: '따뜻한 시선과 온화한 눈웃음을 의식적으로 연습하면 날카로운 기운이 누그러집니다.'
    });

    // ─── 3. 노공/들창코 (露孔) ───
    // 코끝이 위로 들려 콧구멍이 정면에서 노출 → 재물 누수
    const upturnedRatio = (NOSE_BOTTOM.y - NOSE_TIP.y) / (noseWidth || 1);
    let noseSeverity = 0;
    // Strict Definition: 들창코는 upturnedRatio > 0.12 이상에서만 인정
    // 단순히 들린 코(들중코/표준코)는 들창코로 오진하지 않는다
    if (upturnedRatio > 0.12) {
      noseSeverity = Math.min(100, ((upturnedRatio - 0.12) / 0.10) * 100);
    }
    negativeTraits.push({
      name: '노공(들창코)', hanja: '露孔', icon: '💸',
      severity: Math.round(noseSeverity), detected: noseSeverity >= 40,
      description: '코끝이 위로 들려 콧구멍이 정면에서 훤히 보이는 형상입니다. 재물의 기운이 콧구멍을 통해 줄줄 새어나가 <b>모은 재산을 지키기 어렵고 낭비벽</b>이 심해지는 흉상입니다.',
      advice: '저축 습관과 절약 의식을 키우고, 큰돈을 다룰 때 반드시 신뢰할 수 있는 조언자를 곁에 두십시오.'
    });

    // ─── 4. 인중 단소 (人中短小) ───
    // 인중(코 아래~윗입술)이 지나치게 짧거나 불분명
    const philtrumLength = this.calculateDistance(NOSE_TIP, MOUTH_TOP);
    const philtrumRatio = philtrumLength / (faceLength || 1);
    let philtrumSeverity = 0;
    if (philtrumRatio < 0.06) {
      philtrumSeverity = Math.min(100, ((0.06 - philtrumRatio) / 0.04) * 100);
    } else if (philtrumRatio < 0.09) {
      philtrumSeverity = Math.min(50, ((0.09 - philtrumRatio) / 0.05) * 50);
    }
    negativeTraits.push({
      name: '인중 단소', hanja: '人中短小', icon: '⏳',
      severity: Math.round(philtrumSeverity), detected: philtrumSeverity >= 25,
      description: '인중(코 아래에서 윗입술까지의 도랑)이 지나치게 짧거나 불분명한 형상입니다. <b>생명력과 정력이 약하고, 자녀운이 박하며, 말년의 건강</b>에 주의가 필요한 상입니다.',
      advice: '규칙적인 운동과 충분한 수면으로 정기(精氣)를 보충하고, 봉사활동으로 음덕(陰德)을 쌓으십시오.'
    });

    // ─── 5. 이마 협소/함몰 (額窄) ───
    // 상정(上停)의 이마가 지나치게 좁음 → 초년운 불리
    let foreheadSeverity = 0;
    const upperRatio = features.samjung ? features.samjung.upper : 0.333;
    if (upperRatio < 0.28) {
      foreheadSeverity = Math.min(100, ((0.28 - upperRatio) / 0.10) * 100);
    }
    negativeTraits.push({
      name: '이마 협소/함몰', hanja: '額窄', icon: '📐',
      severity: Math.round(foreheadSeverity), detected: foreheadSeverity >= 25,
      description: '상정(上停)의 이마가 지나치게 좁거나 뒤로 밀려 있는 형상입니다. <b>초년운(15~30세)이 험난하고, 부모 덕이 약하며, 학업에서 고비</b>가 많은 상입니다.',
      advice: '독립심을 일찍 키우고 자기 계발에 꾸준히 투자하면, 중년 이후 크게 성공합니다.'
    });

    // ─── 6. 구각하수 (口角下垂) ───
    // 입꼬리가 과도하게 아래로 처짐 → 고독, 불화
    let mouthDownSeverity = 0;
    if (features.mouthCurve < -0.002) {
      mouthDownSeverity = Math.min(100,
        ((Math.abs(features.mouthCurve) - 0.002) / 0.015) * 100);
    }
    negativeTraits.push({
      name: '구각하수(복선구)', hanja: '口角下垂', icon: '😞',
      severity: Math.round(mouthDownSeverity), detected: mouthDownSeverity >= 25,
      description: '입꼬리가 아래로 깊이 처져 불만족과 부정의 기운이 서린 형상입니다. <b>주위 사람과의 불화, 고독감, 말년의 쇠퇴</b>가 우려되는 상입니다.',
      advice: '의식적으로 미소를 짓는 연습(笑門萬福來)을 매일 하면 복선의 기운이 복록으로 전환됩니다.'
    });

    // ─── 7. 안면 비대칭 (面偏) ───
    // 좌우 얼굴의 눈·입 높낮이 불일치
    const leftEyeH = this.calculateDistance(LEFT_EYE_TOP, LEFT_EYE_BOTTOM);
    const rightEyeH = this.calculateDistance(RIGHT_EYE_TOP, RIGHT_EYE_BOTTOM);
    const eyeAsymmetry = Math.abs(leftEyeH - rightEyeH) / (Math.max(leftEyeH, rightEyeH) || 1);
    const mouthAsymmetry = Math.abs(MOUTH_LEFT.y - MOUTH_RIGHT.y) / (faceLength || 1);
    const asymmetryScore = (eyeAsymmetry * 60 + mouthAsymmetry * 200) / 2;
    let asymmetrySeverity = Math.min(100, asymmetryScore * 5);
    negativeTraits.push({
      name: '안면 비대칭', hanja: '面偏', icon: '↔️',
      severity: Math.round(asymmetrySeverity), detected: asymmetrySeverity >= 25,
      description: '좌우 안면의 균형이 무너져 눈·입의 높낮이가 어긋나는 형상입니다. <b>내면의 갈등, 이중적 성격, 대인관계의 마찰</b>이 잦아질 수 있는 상입니다.',
      advice: '명상과 자기 성찰을 통해 내면의 균형을 찾으면 외모에도 조화로운 기운이 깃듭니다.'
    });

    // ─── 8. 하관 빈약 (下顎薄) ───
    // 턱과 하관이 지나치게 빈약 → 만년운 쇠약
    let jawSeverity = 0;
    if (features.chinLength < 0.28) {
      jawSeverity = Math.min(100, ((0.28 - features.chinLength) / 0.10) * 100);
    }
    negativeTraits.push({
      name: '하관 빈약', hanja: '下顎薄', icon: '🍂',
      severity: Math.round(jawSeverity), detected: jawSeverity >= 25,
      description: '하정(下停)의 턱·하관이 지나치게 빈약하고 뒤로 밀린 형상입니다. <b>만년운(50세 이후)이 쇠약하고, 부하 복이 적으며, 노후 재산</b>이 얇아질 우려가 있는 상입니다.',
      advice: '미리 노후를 대비하는 재테크와 건강 관리에 힘쓰고, 후배와 아랫사람에게 덕을 베푸십시오.'
    });

    // ─── 9. 이소박 (耳小薄) ───
    // 귀가 얼굴 대비 지나치게 작고 얇음 → 건강 허약, 조상 덕 부족
    let earSeverity = 0;
    if (features.earRatio < 0.16) {
      earSeverity = Math.min(100, ((0.16 - features.earRatio) / 0.08) * 100);
    }
    negativeTraits.push({
      name: '이소박', hanja: '耳小薄', icon: '👂',
      severity: Math.round(earSeverity), detected: earSeverity >= 25,
      description: '귀가 얼굴에 비해 지나치게 작고 얇은 형상입니다. <b>건강 체질이 허약하고, 초년의 고생이 많으며, 조상 음덕</b>이 부족한 상입니다.',
      advice: '체력 단련과 영양 관리에 특별히 신경 쓰고, 적극적으로 인맥을 넓혀 인복을 보강하십시오.'
    });

    // ─── 10. 명궁 협소 (命宮狹) ───
    // 두 눈썹 사이(인당/명궁)가 지나치게 좁음 → 도량 협소, 편견
    const interEyeDist = this.calculateDistance(LEFT_EYE_IN, RIGHT_EYE_IN);
    const glabellaRatio = interEyeDist / (eyeWidth || 1);
    let glabellaSeverity = 0;
    if (glabellaRatio < 1.05) {
      glabellaSeverity = Math.min(100, ((1.05 - glabellaRatio) / 0.30) * 100);
    }
    negativeTraits.push({
      name: '명궁 협소', hanja: '命宮狹', icon: '⛓️',
      severity: Math.round(glabellaSeverity), detected: glabellaSeverity >= 25,
      description: '두 눈썹 사이(명궁/印堂)가 지나치게 좁아 기운의 흐름이 막힌 형상입니다. <b>도량이 좁고 편협하며, 스트레스에 취약하고, 대인관계에서 마찰</b>이 잦은 상입니다.',
      advice: '마음을 넓히는 수양(寬心修養)을 하고 미간을 찡그리지 않는 습관을 들이면 기운이 트입니다.'
    });

    // ── 종합 판정 ──
    const detectedTraits = negativeTraits.filter(t => t.detected);
    const totalSeverity = detectedTraits.reduce((sum, t) => sum + t.severity, 0);
    const overallScore = detectedTraits.length > 0
      ? Math.min(100, Math.round(totalSeverity / detectedTraits.length))
      : 0;

    let overallAdvice = '';
    if (detectedTraits.length === 0) {
      overallAdvice = '축하합니다! 얼굴에 뚜렷한 흉상(凶相)이 감지되지 않았습니다. 타고난 복상(福相)을 감사히 여기며, 겸손하게 심상(心相)을 가꾸어 가시기 바랍니다.';
    } else if (detectedTraits.length <= 2) {
      overallAdvice = '소수의 주의 징후가 감지되었으나, 대부분의 사람에게 하나둘은 나타나는 자연스러운 범위입니다. 해당 부분을 의식하고 개운법을 실천하면 충분히 보완됩니다.';
    } else if (detectedTraits.length <= 4) {
      overallAdvice = '여러 주의 징후가 복합적으로 나타나고 있습니다. 그러나 <b>관상은 심상을 이기지 못하는 법(相不如心)</b>입니다. 꾸준한 선행과 마음 수양으로 반드시 운명을 바꿀 수 있습니다.';
    } else {
      overallAdvice = '다수의 주의 징후가 감지되었습니다. 이는 선천적 조건일 뿐, 후천적 노력과 심상(心相) 수양으로 <b>얼마든지 극복 가능</b>합니다. 미소, 봉사, 감사의 삶을 실천하면 흉한 기운이 복으로 변합니다.';
    }

    return {
      traits: negativeTraits,
      detectedTraits: detectedTraits,
      detectedCount: detectedTraits.length,
      totalCount: negativeTraits.length,
      overallScore: overallScore,
      overallAdvice: overallAdvice
    };
  }

  // ============================================
  // 오관(五官) — 잰 값과 가장 가까운 상(相)
  // ============================================

  /**
   * 오관 유형을 가를 값을 잰다. 고개가 기운 만큼은 두 귀 앞점(234·454)을 잇는 선으로 되돌리고,
   * 길이는 그 부위나 얼굴의 크기로 나눠 사진 크기에 흔들리지 않게 한다.
   */
  measureOrgans(landmarks, aspect) {
    const A = Number(aspect) > 0 && Number.isFinite(Number(aspect)) ? Number(aspect) : 1;
    const raw = landmarks.map((p) => ({ x: p.x * A, y: p.y, z: (p.z || 0) * A }));
    const tilt = Math.atan2(raw[454].y - raw[234].y, raw[454].x - raw[234].x);
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    const p = raw.map((q) => ({ x: q.x * cos + q.y * sin, y: q.y * cos - q.x * sin, z: q.z }));
    const far = (a, b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y) || 1e-6;
    const mean = (a, b) => (a + b) / 2;
    // 안쪽 끝에서 바깥 끝으로 몇 도 올라가는가(내려가면 음수)
    const rise = (inner, outer) => -Math.atan2(p[outer].y - p[inner].y, Math.abs(p[outer].x - p[inner].x)) * 180 / Math.PI;
    // 양 끝을 이은 선에서 가운데가 솟은 높이(눈썹 길이의 %)
    const bow = (a, b, top) => {
      const t = (p[top].x - p[a].x) / ((p[b].x - p[a].x) || 1e-6);
      return (p[a].y + (p[b].y - p[a].y) * t - p[top].y) / far(a, b) * 100;
    };
    const face = far(10, 152), mouth = far(61, 291);
    const eyeLine = mean(mean(p[159].y, p[145].y), mean(p[386].y, p[374].y));
    // 검은자 아래로 드러난 흰자(검은자 지름에 대한 비). 홍채 점이 없거나 눈보다 지나치게 작게 잡히면 재지 않는다.
    const whiteUnder = (center, sideA, sideB, lid, corner, tail) => {
      if (!p[sideB]) return null;
      const wide = far(sideA, sideB);
      return wide < far(corner, tail) * 0.2 ? null : (p[lid].y - p[center].y) / wide - 0.5;
    };
    const left = whiteUnder(468, 469, 471, 145, 133, 226), right = whiteUnder(473, 474, 476, 374, 362, 446);
    return {
      browTail: mean(rise(55, 46), rise(285, 276)),
      browArch: mean(bow(55, 46, 52), bow(285, 276, 282)),
      eyeLong: (far(226, 133) + far(446, 362)) / (far(159, 145) + far(386, 374)),
      eyeTail: mean(rise(133, 226), rise(362, 446)),
      noseLong: far(168, 2) / far(129, 358),
      noseHigh: Math.abs(p[2].z - p[149].z) / face * 100,
      mouthLift: (mean(p[13].y, p[14].y) - mean(p[61].y, p[291].y)) / mouth * 100,
      mouthWide: mouth / far(234, 454) * 100,
      lip: (far(0, 13) + far(14, 17)) / mouth * 100,
      earHigh: (eyeLine - mean(p[127].y, p[356].y)) / face * 100,
      whiteBelow: left == null || right == null ? null : mean(left, right)
    };
  }

  /** 다섯 부위마다 가장 가까운 상, 닮은 정도, 잰 값, 보통 얼굴에서 떨어진 거리를 돌려준다. */
  readFiveOrgans(landmarks, aspect) {
    const measured = this.measureOrgans(landmarks, aspect);
    const steps = (key) => {
      const [usual, width] = PHY_ORGAN_RULER[key];
      // 눈의 가로÷세로는 가늘어질수록 크게 벌어지는 비라 로그로 편다.
      return (key === 'eyeLong' ? Math.log(measured[key] / usual) : measured[key] - usual) / width;
    };
    // 잰 값이 유형의 자리에서 떨어진 거리. 그 유형 쪽으로 더 나아간 얼굴은 오히려 그 상이 뚜렷한 것이라 3분의 1만 센다.
    const gapTo = (here, at) => {
      const reach = Math.hypot(...at), size = Math.hypot(...here);
      if (!reach) return size;
      const along = here.reduce((sum, value, index) => sum + value * at[index], 0) / reach;
      const past = along - reach;
      return Math.hypot(Math.sqrt(Math.max(0, size * size - along * along)), past > 0 ? past / 3 : past);
    };
    // 거리 0 이 100점이고 네 칸 멀어지면 50점이다.
    const alike = (gap) => Math.round(100 / (1 + gap / 4));
    const turn = (value) => Math.abs(value) < 0.5 ? '수평' : `${Math.abs(value).toFixed(1)}도 ${value > 0 ? '올라감' : '내려감'}`;
    const lift = (value) => Math.abs(value) < 0.5 ? '수평' : `입 너비의 ${Math.abs(value).toFixed(1)}% ${value > 0 ? '올라감' : '내려감'}`;
    const height = (value) => Math.abs(value) < 0.5 ? '눈선과 나란함' : `눈선보다 얼굴 길이의 ${Math.abs(value).toFixed(1)}% ${value > 0 ? '위' : '아래'}`;
    const m = measured, usual = (key) => PHY_ORGAN_RULER[key][0];
    const facts = {
      brow: [`바깥 끝 ${turn(m.browTail)}(보통 ${turn(usual('browTail'))})`, `휜 높이가 길이의 ${m.browArch.toFixed(1)}%(보통 ${usual('browArch')}%)`],
      eye: [`가로가 세로의 ${m.eyeLong.toFixed(1)}배(보통 ${usual('eyeLong').toFixed(1)}배)`, `꼬리 ${turn(m.eyeTail)}(보통 ${turn(usual('eyeTail'))})`],
      nose: [`길이가 콧방울 너비의 ${m.noseLong.toFixed(2)}배(보통 ${usual('noseLong')}배)`, `콧날 높이가 얼굴 길이의 ${m.noseHigh.toFixed(0)}%(보통 ${usual('noseHigh').toFixed(0)}%)`],
      mouth: [`입꼬리가 ${lift(m.mouthLift)}(보통 ${usual('mouthLift')}% 올라감)`, `너비가 얼굴 폭의 ${m.mouthWide.toFixed(0)}%(보통 ${usual('mouthWide').toFixed(0)}%)`, `입술 두께가 입 너비의 ${m.lip.toFixed(0)}%(보통 ${usual('lip').toFixed(0)}%)`],
      ear: [`귀 앞선이 ${height(m.earHigh)}(보통 ${Math.abs(usual('earHigh'))}% 아래)`]
    };
    return PHY_ORGANS.map((organ) => {
      const here = organ.axes.map(steps);
      const ranked = organ.types.filter((type) => type.at)
        .map((type) => ({ ...type, score: alike(gapTo(here, type.at)) }))
        .sort((a, b) => b.score - a.score);
      const notes = [...facts[organ.key]];
      if (organ.key === 'eye' && m.whiteBelow != null && m.whiteBelow >= 0.02) {
        // 검은자 아래 흰자가 검은자 지름의 2% 넘게 드러날 때만 삼백안으로 읽는다(실제 얼굴 157개 가운데 약 5%).
        ranked.unshift({ ...organ.types.find((type) => !type.at), score: alike(Math.max(0, (0.1 - m.whiteBelow) / 0.04)) });
        notes.push(`검은자 아래 흰자가 검은자 지름의 ${Math.round(m.whiteBelow * 100)}%`);
      }
      return { key: organ.key, icon: organ.icon, part: organ.part, spot: organ.spot, best: ranked[0], near: ranked.slice(1, 3), facts: notes, stand: Math.hypot(...here) / Math.sqrt(here.length) };
    });
  }

  // ============================================
  // 얼굴 점(點/痣) 위치별 관상학적 해석 시스템
  // 전통 관상학 12궁(十二宮) 기반 점 위치 분석
  // ============================================
  // ── 점(痣) 실검출 ────────────────────────────────────────────────────────
  // 예전에는 얼굴 비율의 해시를 시드로 Math.sin() 의사난수를 돌려 12구역의 점을 지어냈다.
  // 유료 섹션(오관·점 정밀 분석, 5,000원) 안에서 그러고 있었다.
  // 지금은 실제 화소를 읽는다. 읽을 화소가 없으면 지어내지 않고 '판독 불가'로 남긴다.
  //
  // analyze() 의 시그니처는 검증 스크립트가 문자열로 고정하고 있어 인자를 늘릴 수 없다.
  // 그래서 분석 직전에 이 메서드로 이미지를 따로 넘긴다.
  setMoleSource(source) {
    this._moleSample = null;
    if (!source) return false;
    try {
      const width = Number(source.naturalWidth || source.videoWidth || source.width || 0);
      const height = Number(source.naturalHeight || source.videoHeight || source.height || 0);
      if (!width || !height) return false;

      // 화소를 읽기만 하면 되므로 긴 변 640 이면 충분하다(점 하나가 여전히 수 px 이다).
      const scale = Math.min(1, 640 / Math.max(width, height));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
      if (!ctx) return false;
      ctx.drawImage(source, 0, 0, w, h);
      // 원본이 다른 출처면 getImageData 가 보안 오류로 막힌다 — 그때는 판독 불가로 간다.
      this._moleSample = { data: ctx.getImageData(0, 0, w, h).data, width: w, height: h };
      return true;
    } catch (error) {
      console.warn('점 분석용 화소를 읽지 못했습니다(판독 불가로 진행):', error);
      this._moleSample = null;
      return false;
    }
  }

  clearMoleSource() {
    this._moleSample = null;
  }

  // analyze() 의 시그니처는 검증 스크립트가 문자열로 고정하고 있어 인자를 늘릴 수 없다(위
  // setMoleSource 주석과 같은 이유). 사용자가 선택 화면에서 성별을 직접 고르면 분석 직전에
  // 이 메서드로 넘겨, detectFeminineFace() 의 얼굴 기하학 자동 추정을 대체한다.
  setGenderOverride(gender) {
    this._genderOverride = (gender === 'female' || gender === 'male') ? gender : null;
  }

  /**
   * 한 구역에서 점을 찾는다.
   *
   * 주변 피부보다 뚜렷하게 어두우면서, 작고, 뭉쳐 있고, 둥근 덩어리만 점으로 본다.
   * 문턱은 고정값이 아니라 그 구역 자체의 중앙값·MAD 로 잡는다 — 조명·피부톤이 사람마다
   * 다르고 같은 얼굴에서도 이마와 턱이 다르기 때문이다.
   *
   * @returns {{detected:boolean, confidence:number, darkness:number, warm:boolean, x:number, y:number}|null}
   *          x·y 는 찾은 점의 가운데(화소)다.
   *          null 이면 판독 불가(화소 없음 / 구역이 화면 밖 / 어두운 구조물이 구역을 덮음)
   */
  detectMoleInRegion(region, faceLengthPx) {
    const sample = this._moleSample;
    if (!sample || !region) return null;

    const { data, width, height } = sample;
    const cx = region.cx * width;
    const cy = region.cy * height;
    // region.radius 는 faceLength(주로 세로 성분) 기준 정규화 거리다.
    const radius = Math.max(4, region.radius * height);
    const x0 = Math.max(0, Math.floor(cx - radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const x1 = Math.min(width - 1, Math.ceil(cx + radius));
    const y1 = Math.min(height - 1, Math.ceil(cy + radius));
    if (x1 - x0 < 5 || y1 - y0 < 5) return null;

    const boxW = x1 - x0 + 1;
    const boxH = y1 - y0 + 1;
    const lum = new Float32Array(boxW * boxH);
    const inside = new Uint8Array(boxW * boxH);
    const warmth = new Float32Array(boxW * boxH);
    const values = [];
    const r2 = radius * radius;

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const i = (y - y0) * boxW + (x - x0);
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > r2) continue;
        const p = (y * width + x) * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const value = 0.299 * r + 0.587 * g + 0.114 * b;
        lum[i] = value;
        // 점은 갈색 계열(R>B)이고, 머리카락·그림자는 그 차이가 거의 없다.
        warmth[i] = (r - b) / 255;
        inside[i] = 1;
        values.push(value);
      }
    }
    if (values.length < 40) return null;

    values.sort((a, b) => a - b);
    const median = values[values.length >> 1];
    const deviations = [];
    for (let i = 0; i < values.length; i += 1) deviations.push(Math.abs(values[i] - median));
    deviations.sort((a, b) => a - b);
    const mad = deviations[deviations.length >> 1];
    // 완전히 평평한 구역(MAD 0)에서 문턱이 0 이 되면 화소 하나하나가 후보가 된다.
    const threshold = median - Math.max(6, 2.5 * mad);

    const dark = new Uint8Array(boxW * boxH);
    let darkCount = 0;
    for (let i = 0; i < dark.length; i += 1) {
      if (inside[i] && lum[i] < threshold) { dark[i] = 1; darkCount += 1; }
    }
    if (!darkCount) return { detected: false, confidence: 0, darkness: 0, warm: false };

    // 어두운 화소가 구역을 넓게 덮으면 그건 점이 아니라 머리카락·눈썹·콧구멍·그늘이다.
    // 그런 구역은 '없다'가 아니라 '판독 불가'로 돌려보낸다.
    if (darkCount / values.length > 0.25) return null;

    // 연결요소(4이웃)로 덩어리를 모은다.
    const seen = new Uint8Array(boxW * boxH);
    const stack = [];
    let best = null;
    for (let start = 0; start < dark.length; start += 1) {
      if (!dark[start] || seen[start]) continue;
      stack.length = 0;
      stack.push(start);
      seen[start] = 1;
      let area = 0;
      let sumLum = 0;
      let sumWarm = 0;
      let sumX = 0;
      let sumY = 0;
      let minX = boxW;
      let maxX = -1;
      let minY = boxH;
      let maxY = -1;
      while (stack.length) {
        const idx = stack.pop();
        const ix = idx % boxW;
        const iy = (idx - ix) / boxW;
        area += 1;
        sumLum += lum[idx];
        sumWarm += warmth[idx];
        sumX += ix;
        sumY += iy;
        if (ix < minX) minX = ix;
        if (ix > maxX) maxX = ix;
        if (iy < minY) minY = iy;
        if (iy > maxY) maxY = iy;
        const neighbours = [
          ix > 0 ? idx - 1 : -1,
          ix < boxW - 1 ? idx + 1 : -1,
          iy > 0 ? idx - boxW : -1,
          iy < boxH - 1 ? idx + boxW : -1
        ];
        for (let n = 0; n < 4; n += 1) {
          const next = neighbours[n];
          if (next >= 0 && dark[next] && !seen[next]) { seen[next] = 1; stack.push(next); }
        }
      }

      const blobW = maxX - minX + 1;
      const blobH = maxY - minY + 1;
      const diameter = Math.max(blobW, blobH);
      // 점의 크기: 얼굴 길이의 0.5%~4%. 이보다 작으면 잡티·노이즈, 크면 그림자·수염이다.
      if (diameter < faceLengthPx * 0.005 || diameter > faceLengthPx * 0.04) continue;
      // 둥글기: 가로세로가 크게 어긋나거나 바운딩박스를 성기게 채우면 선(주름·머리카락)이다.
      const aspect = blobW / blobH;
      if (aspect < 0.5 || aspect > 2) continue;
      if (area / (blobW * blobH) < 0.5) continue;

      const meanLum = sumLum / area;
      const contrast = median > 0 ? (median - meanLum) / median : 0;
      if (!best || contrast > best.darkness) {
        best = { detected: true, darkness: contrast, warm: sumWarm / area > 0.12, area: area, x: x0 + sumX / area, y: y0 + sumY / area };
      }
    }

    if (!best) return { detected: false, confidence: 0, darkness: 0, warm: false };
    // 주변보다 12% 어두우면 확신 0, 45% 이상이면 확신 1 로 본다.
    best.confidence = Math.max(0, Math.min(1, (best.darkness - 0.12) / 0.33));
    return best;
  }

  analyzeMolePositions(landmarks, features) {
    const faceLength = this.calculateDistance(landmarks[10], landmarks[152]);
    const at = (index, dy = 0) => ({ cx: landmarks[index].x, cy: landmarks[index].y + faceLength * dy });

    // ── 12궁 얼굴 영역 (랜드마크 좌표 기반) ──
    // points: 가운데 자리는 하나, 양쪽이 있는 자리는 [사진 왼쪽, 사진 오른쪽] 둘을 모두 읽는다.
    // live = 윤기 도는 갈색 점(활점), dark = 짙은 점(사점). 질병·출산·외도·소송·투자는 점으로 말하지 않는다.
    const zones = [
      {
        name: '이마 중앙 (관록궁)', icon: '👑', position: '천정(天庭), 이마의 한가운데', radius: 0.06, points: [at(10)],
        live: { title: '이름을 세우는 점', desc: '이마 한가운데 윤기 도는 점은 <b>앞에 서는 자리</b>와 인연이 깊습니다. 맡은 일에 이름이 남고 윗사람의 눈에 먼저 띕니다.', advice: '앞에 설 자리가 오면 미루지 말고 맡으십시오.' },
        dark: { title: '윗사람과 엇갈리기 쉬운 점', desc: '이마 한가운데 짙은 점은 <b>윗사람과 뜻이 엇갈리는 자리</b>입니다. 옳은 말을 먼저 꺼내다 오해를 삽니다.', advice: '바른말은 둘만 있을 때 꺼내면 도움이 됩니다.' }
      },
      {
        name: '이마 가장자리 (천이궁)', icon: '✈️', position: '천이궁(遷移宮), 이마의 바깥쪽', radius: 0.05,
        points: [{ cx: landmarks[70].x, cy: landmarks[10].y }, { cx: landmarks[300].x, cy: landmarks[10].y }],
        live: { title: '길을 나서면 열리는 점', desc: '천이궁에 윤기 도는 점이 있으면 <b>자리를 옮길수록 길이 열립니다</b>. 낯선 곳에서 사람과 기회를 먼저 만납니다.', advice: '익숙한 자리에서 막히면 장소부터 바꾸십시오.' },
        dark: { title: '자리가 자주 바뀌는 점', desc: '천이궁에 짙은 점이 있으면 <b>머무는 자리가 자주 바뀝니다</b>. 마음이 먼저 떠나고 짐이 뒤따릅니다.', advice: '옮기기 전에 남길 것 세 가지를 적으면 도움이 됩니다.' }
      },
      {
        name: '미간 (명궁·인당)', icon: '🔮', position: '명궁(命宮), 두 눈썹 사이', radius: 0.04, points: [at(168)],
        live: { title: '느낌이 먼저 오는 점', desc: '인당에 윤기 도는 점이 있으면 <b>말보다 느낌이 먼저 옵니다</b>. 사람의 속뜻을 빨리 읽고 한 가지를 깊이 파고듭니다.', advice: '처음 든 느낌을 적어 두십시오. 뒤에 길잡이가 됩니다.' },
        dark: { title: '속을 오래 태우는 점', desc: '인당에 짙은 점이 있으면 <b>마음을 혼자 오래 태웁니다</b>. 가까운 사람에게도 속을 늦게 보입니다.', advice: '서운한 일은 사흘 안에 말하면 도움이 됩니다.' }
      },
      {
        name: '눈꼬리 (처첩궁)', icon: '💕', position: '어미(魚尾), 눈의 바깥 끝', radius: 0.035, points: [at(226), at(446)],
        live: { title: '사람을 끌어당기는 점', desc: '눈 끝에 윤기 도는 점이 있으면 <b>처음 본 사람도 다시 돌아봅니다</b>. 마음을 여는 힘이 눈 끝에 있습니다.', advice: '마음을 준 사람에게는 말로 한 번 더 전하십시오.' },
        dark: { title: '정이 먼저 앞서는 점', desc: '눈 끝에 짙은 점이 있으면 <b>마음이 생각보다 먼저 움직입니다</b>. 좋아하는 마음이 커서 상대를 다 알기 전에 기댑니다.', advice: '중요한 약속은 계절이 한 번 바뀐 뒤에 하면 도움이 됩니다.' }
      },
      {
        name: '눈 아래 (누당)', icon: '🌙', position: '누당(淚堂), 눈 바로 아래', radius: 0.04, points: [at(133, 0.05), at(362, 0.05)],
        live: { title: '정이 깊은 점', desc: '누당에 윤기 도는 점이 있으면 <b>아끼는 사람을 깊이 돌봅니다</b>. 감수성이 풍부해 글과 노래, 아이의 마음을 잘 읽습니다.', advice: '돌본 만큼 나를 돌보는 시간도 하루에 남겨 두십시오.' },
        dark: { title: '눈물이 먼저 맺히는 점', desc: '누당에 짙은 점이 있으면 <b>남의 슬픔까지 오래 안습니다</b>. 다정해서 걱정도 많습니다.', advice: '걱정을 종이에 옮겨 적고 덮으면 도움이 됩니다.' }
      },
      {
        name: '콧대 (질액궁)', icon: '⛰️', position: '산근(山根), 두 눈 사이의 콧대', radius: 0.035, points: [at(6)],
        live: { title: '다시 일어서는 점', desc: '산근에 윤기 도는 점이 있으면 <b>넘어져도 제자리를 찾는 힘</b>이 있습니다. 고비에서 오히려 침착해집니다.', advice: '어려울 때 쓰던 방법을 적어 두십시오. 다음 고비가 가벼워집니다.' },
        dark: { title: '혼자 버티는 점', desc: '산근에 짙은 점이 있으면 <b>힘든 일을 혼자 버팁니다</b>. 지친 것을 남보다 늦게 압니다.', advice: '한 주에 하루는 일찍 자는 날로 정하면 도움이 됩니다.' }
      },
      {
        name: '코끝 (재백궁)', icon: '💰', position: '준두(準頭), 코끝의 가운데', radius: 0.035, points: [at(2)],
        live: { title: '살림이 모이는 점', desc: '코끝에 윤기 도는 점이 있으면 <b>쥔 것을 키우는 손끝</b>이 있습니다. 한 가지를 오래 할수록 살림이 두터워집니다.', advice: '가장 오래 한 일에 시간을 더 쓰십시오.' },
        dark: { title: '들어온 만큼 나가는 점', desc: '코끝에 짙은 점이 있으면 <b>들어온 돈이 금방 나갑니다</b>. 베푸는 손이 커서 쓸 곳이 먼저 보입니다.', advice: '큰 지출은 사흘 뒤에 정하면 도움이 됩니다.' }
      },
      {
        name: '콧볼 옆 (난대·정위)', icon: '💑', position: '난대(蘭臺)와 정위(廷尉), 콧볼의 옆', radius: 0.03, points: [at(129), at(358)],
        live: { title: '곁의 도움이 있는 점', desc: '콧볼 옆에 윤기 도는 점이 있으면 <b>가까운 사람이 살림을 거듭니다</b>. 짝과 함께할 때 일이 고르게 풀립니다.', advice: '고마운 일은 그날 말하십시오.' },
        dark: { title: '셈이 걸리는 점', desc: '콧볼 옆에 짙은 점이 있으면 <b>가까운 사이에 돈 이야기가 걸립니다</b>. 말하지 않은 셈이 서운함으로 남습니다.', advice: '함께 쓰는 돈을 한 장에 적으면 도움이 됩니다.' }
      },
      {
        name: '인중', icon: '🌿', position: '인중(人中), 코와 윗입술 사이', radius: 0.025, points: [at(164)],
        live: { title: '오래 이어지는 점', desc: '인중에 윤기 도는 점이 있으면 <b>맺은 인연이 오래 이어집니다</b>. 아랫사람과 아이가 잘 따릅니다.', advice: '오래된 사람에게 먼저 안부를 전하십시오.' },
        dark: { title: '인연이 천천히 여무는 점', desc: '인중에 짙은 점이 있으면 <b>인연이 천천히 여뭅니다</b>. 서두르면 어긋나고 기다리면 맞습니다.', advice: '남의 때와 견주지 않고 내 때를 정하면 도움이 됩니다.' }
      },
      {
        name: '윗입술 위 (식록궁)', icon: '🍽️', position: '식록궁(食祿宮), 윗입술 바로 위', radius: 0.03, points: [at(13, -0.01)],
        live: { title: '먹을 복이 있는 점', desc: '식록궁에 윤기 도는 점이 있으면 <b>가는 곳마다 밥상이 차려집니다</b>. 대접받고 대접하며 사람이 모입니다.', advice: '한 달에 한 번 밥을 사십시오. 복이 돌아옵니다.' },
        dark: { title: '말이 앞서는 점', desc: '식록궁에 짙은 점이 있으면 <b>말이 마음보다 앞서 나갑니다</b>. 웃자고 한 말이 오래 남습니다.', advice: '보내기 전에 세 번 읽으면 도움이 됩니다.' }
      },
      {
        name: '볼 (권골)', icon: '🏅', position: '권골(顴骨), 광대뼈 부근', radius: 0.06, points: [at(116), at(345)],
        live: { title: '믿고 맡기는 점', desc: '권골에 윤기 도는 점이 있으면 <b>사람들이 자리를 맡깁니다</b>. 신뢰가 쌓여 책임이 커집니다.', advice: '맡은 자리에서 먼저 고개를 숙이십시오. 자리가 단단해집니다.' },
        dark: { title: '힘겨루기가 따르는 점', desc: '권골에 짙은 점이 있으면 <b>힘겨루기에 자주 섭니다</b>. 물러서지 않아 다툼이 길어집니다.', advice: '이길 일과 넘길 일을 나누면 도움이 됩니다.' }
      },
      {
        name: '턱 중앙 (지각)', icon: '🏠', position: '지각(地閣), 턱의 가운데', radius: 0.04, points: [at(152)],
        live: { title: '뿌리를 내리는 점', desc: '턱 가운데 윤기 도는 점은 <b>한곳에 뿌리를 내리는 힘</b>입니다. 나이 들수록 집과 사람이 든든해집니다.', advice: '오래 머물 자리를 정하고 가꾸십시오.' },
        dark: { title: '머물 곳을 찾는 점', desc: '턱 가운데 짙은 점이 있으면 <b>마음 붙일 곳을 오래 찾습니다</b>. 집을 옮겨도 마음이 늦게 따라옵니다.', advice: '집 안에 내 자리 하나를 먼저 만들면 도움이 됩니다.' }
      }
    ].flatMap((zone) => zone.points.map((point, index) => ({
      ...zone,
      name: zone.points.length > 1 ? `${index ? '사진 오른쪽' : '사진 왼쪽'} ${zone.name}` : zone.name,
      region: { ...point, radius: faceLength * zone.radius }
    })));

    // ── 각 영역의 화소를 실제로 읽어 점을 찾는다 ──
    // 🔴 여기는 유료 섹션이다. 화소를 못 읽으면 점을 지어내지 않고 '판독 불가'로 돌려보낸다.
    //    (2026-08-13 이전에는 얼굴 비율 해시를 시드로 Math.sin() 난수를 돌려 약 15% 구역에
    //     점을 만들고 그중 65% 를 길점으로 찍었다. 사진과 아무 관계가 없었다.)
    const faceLengthPx = faceLength * (this._moleSample ? this._moleSample.height : 0);
    const moleReadings = [];
    const spots = [];
    let unreadableZones = 0;
    let readableZones = 0;

    zones.forEach((zone) => {
      const hit = this.detectMoleInRegion(zone.region, faceLengthPx);
      if (!hit) { unreadableZones += 1; return; }
      readableZones += 1;
      if (!hit.detected || hit.confidence < 0.25) return;
      const { width, height } = this._moleSample;
      spots.push({ zone, hit, away: Math.hypot(hit.x - zone.region.cx * width, hit.y - zone.region.cy * height) });
    });

    // 이웃한 자리는 조금씩 겹친다. 점 하나를 두 자리에서 읽었으면 가운데가 더 가까운 자리의 점으로 센다.
    spots.sort((a, b) => a.away - b.away);
    const seenSpots = [];
    spots.forEach(({ zone, hit }) => {
      if (seenSpots.some((other) => Math.hypot(other.x - hit.x, other.y - hit.y) < faceLengthPx * 0.015)) return;
      seenSpots.push(hit);

      // 활점(活痣)은 윤기 있는 갈색, 사점(死痣)은 검고 칙칙하다.
      // 가르는 축은 짙기가 아니라 색이다 — 실제 점은 활점이라도 피부보다 한참 어둡다.
      // 짙기는 "거의 새까맣다"를 걸러내는 상한으로만 쓴다.
      const isGood = hit.warm && hit.darkness < 0.75;
      const reading = isGood ? zone.live : zone.dark;

      moleReadings.push({
        zone: zone.name,
        icon: zone.icon,
        position: zone.position,
        type: isGood ? 'good' : 'bad',
        typeLabel: isGood ? '윤기 도는 점(活痣)' : '짙은 점(死痣)',
        title: reading.title,
        description: reading.desc,
        advice: reading.advice,
        confidence: Math.round(hit.confidence * 100)
      });
    });

    // 또렷한 것부터. 0개도 정상 결과 — 존재하지 않는 점은 만들지 않는다.
    moleReadings.sort((a, b) => b.confidence - a.confidence);
    if (moleReadings.length > 4) {
      moleReadings.splice(4);
    }
    // 읽을 수 있었던 구역이 하나도 없으면 "점이 없다"가 아니라 "판독하지 못했다"이다.
    const moleUnreadable = readableZones === 0;

    // 종합 판정 — 어느 자리에서 나온 말인지 이름으로 짚는다.
    const good = moleReadings.filter((mole) => mole.type === 'good');
    const bad = moleReadings.filter((mole) => mole.type === 'bad');
    const goodCount = good.length;
    const badCount = bad.length;
    const hidden = unreadableZones ? ` 머리카락이나 그늘에 가린 ${unreadableZones}곳은 밝은 곳에서 정면으로 다시 찍으면 이어서 읽어 드립니다.` : '';
    let overallVerdict = '';
    if (moleUnreadable) {
      overallVerdict = '얼굴이 화면에서 너무 작거나, 그림자와 머리카락이 자리를 덮었습니다. 밝은 곳에서 얼굴이 크게 나오도록 정면으로 다시 찍으면 읽힙니다. <b>점이 없다는 뜻이 아닙니다.</b>';
    } else if (moleReadings.length === 0) {
      overallVerdict = `점은 숨은 힘이 겉으로 비치는 자리입니다. 읽은 곳에 또렷한 점이 없는 얼굴은 <b>오관의 생김이 그대로 성정</b>이라, 위의 다섯 자리를 먼저 믿으십시오.${hidden}`;
    } else if (goodCount > badCount) {
      overallVerdict = `윤기 도는 점이 더 많습니다. <b>${phyJosa(good[0].zone, '</b>이', '</b>가')} 가장 먼저 힘이 나오는 자리입니다. 새 일을 시작할 때 이 자리가 가리키는 쪽부터 움직이십시오.${hidden}`;
    } else if (goodCount === badCount) {
      overallVerdict = `윤기 도는 점과 짙은 점이 나란히 있습니다. <b>${good[0].zone}</b>에서 얻은 힘으로 <b>${phyJosa(bad[0].zone, '</b>을', '</b>를')} 돌보십시오.${hidden}`;
    } else {
      overallVerdict = `짙은 점이 더 많습니다. 짙은 점은 힘이 몰려 단단해진 자리입니다. <b>${bad[0].zone}</b>부터 위에 적은 대로 풀면 도움이 됩니다.${hidden}`;
    }

    return {
      readings: moleReadings,
      totalDetected: moleReadings.length,
      goodCount,
      badCount,
      overallVerdict,
      unreadable: moleUnreadable,
      unreadableZones,
      readableZones
    };
  }

  // ─────────────────────────────────────────────
  // face-api.js 모델 로드 (CDN 기반, 최초 1회)
  // ─────────────────────────────────────────────
  async loadFaceApiModels() {
    if (this.faceApiModelsLoaded) return;
    try {
      // face-api.js 스크립트 동적 로드
      if (!window.faceapi) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js';
          s.onload = resolve;
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }
      const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights';
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
      ]);
      this.faceApiModelsLoaded = true;

      // 첫 추론은 TF.js WebGL 백엔드 초기화·셰이더 컴파일을 메인 스레드에서 동기로 치른다.
      // 촬영 직후(startCapture)가 아니라 여기서 미리 한 번 돌려, 사용자가 사진을 고르는 동안
      // 그 비용을 지불한다. 빈 캔버스엔 얼굴이 없어 detectSingleFace().withFaceExpressions()
      // 체인은 표정망을 아예 실행하지 않으므로 두 net을 각각 호출해야 한다.
      try {
        const warmCanvas = document.createElement('canvas');
        warmCanvas.width = 224;
        warmCanvas.height = 224;
        await faceapi.detectSingleFace(warmCanvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.3 }));
        await faceapi.nets.faceExpressionNet.predictExpressions(warmCanvas);
      } catch (warmErr) {
        console.warn('[AnalysisEngine] 표정 모델 예열 실패(무시):', warmErr);
      }

    } catch(e) {
      console.warn('[AnalysisEngine] face-api.js 로드 실패 (표정 분석 비활성화):', e);
    }
  }

  // ─────────────────────────────────────────────
  // face-api.js 표정 감지 (이미지 또는 비디오 엘리먼트)
  // 반환: { happy, sad, angry, fearful, disgusted, surprised, neutral } (합계 ≈ 1)
  // ─────────────────────────────────────────────
  async detectExpressions(mediaEl) {
    if (!this.faceApiModelsLoaded || !window.faceapi) return null;
    try {
      const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.3 });
      const detection = await faceapi
        .detectSingleFace(mediaEl, options)
        .withFaceExpressions();
      if (!detection) return null;
      return detection.expressions; // faceapi.FaceExpressions 객체
    } catch(e) {
      console.warn('[AnalysisEngine] 표정 감지 실패:', e);
      return null;
    }
  }

async analyze(landmarksData, expressionData, imageAspect) {
    const features = this.extractGeometricFeatures(landmarksData, imageAspect);
    const qualityScore = Math.max(45, Math.min(100, Number(features.qualityScore || 100)));
    
          // --- 6차원 유클리디안-중력장 거리 연산 (절대 좌표 매핑 복원 & 스케일 최적화) ---
      // 각 동물상 대표 연예인의 골격 주파수를 6차원(턱선,눈매각도,미간,코너비,입크기,눈비율)으로 완전 타겟팅
      const archetypes = {
          // 🔴 아래 표에서 "실측" 주석이 붙은 행은 라벨 사진 중앙값이다(npm run physio:measure -- --emit).
          // 나머지 행은 아직 손으로 적은 값이며, 그 동물상의 라벨 사진이 모이면 같은 방식으로 교체한다.
          // 실측 행과 손튜닝 행이 섞여 있는 동안에는 실측 행이 유리하다 — 남은 행을 채우는 것이
          // 다음 작업이다.
          // [강아지상] n=5 실측 (2026-08-16). 기존 손튜닝값은 slant +4.5(처진 눈매)였으나
          // 실측은 -4.0(올라간 눈매)로 부호가 반대였다. n 이 작아 표본 편향 가능 — 사진 보강 필요.
          'dog': { face: 0.711, slant: -0.635, dist: 0.983, nose: 0.97, mouth: 1.247, eye: 2.193 },  // n=14 강아지상 실측 (2026-08-21 재계측)
          // [고양이상] n=9 실측 (2026-08-16). 기존 slant -5.5 는 실측 대역(-0.8)에 닿지 않았다.
          'cat': { face: 0.743, slant: 0.719, dist: 1.141, nose: 0.863, mouth: 1.429, eye: 2.509 },  // n=15 고양이상 실측
          // [여우상] 지코, 김재원 - 갸름한 얼굴, 매우 찢어진 눈매, 좁은 미간
          'fox': { face: 0.845, slant: -1.673, dist: 1.169, nose: 0.815, mouth: 1.336, eye: 2.928 },  // n=7 여우상 실측
          // [사슴상] 아이유, 박신혜 - 길쭉한 얼굴, 순한 눈매, 작은 코
          'deer': { face: 0.756, slant: -1.082, dist: 1.043, nose: 0.951, mouth: 1.665, eye: 2.634 },  // n=3 사슴상 실측
          // [토끼상] 수지, 임수정 - 둥그스름하고 통통, 처진듯 순한 눈매
          'rabbit': { face: 0.779, slant: -0.235, dist: 1.099, nose: 0.865, mouth: 1.305, eye: 2.44 },  // n=5 토끼상 실측
          // [곰상] n=9 실측 (2026-08-16). 기존 주석의 기준 인물(이광수·조정석)은 animalDb 의
          // 곰상 대표(마동석·안재홍·슬기·조진웅·고창석)와 달랐다 — 이광수는 animalDb 에서 말상이다.
          'bear': { face: 0.951, slant: 2.572, dist: 1.055, nose: 0.895, mouth: 1.303, eye: 2.722 },  // n=9 곰상 실측
          // [호랑이상] 이병헌, 공유 - 넓고 다부진 얼굴, 강하게 내리뜨는 눈매
          'tiger': { face: 0.869, slant: 2.197, dist: 1, nose: 0.982, mouth: 1.481, eye: 3.178 },  // n=6 호랑이상 실측 (2026-08-21 재계측)
          // [공룡상] 강호동, 이경규 - 강한 얼굴 넓이, 입이 매우 큼
          'dinosaur': { face: 0.912, slant: -4.392, dist: 1.134, nose: 0.952, mouth: 1.509, eye: 2.781 },  // n=12 공룡상 실측 (2026-08-21 재계측)
          // [뱀상] n=8 실측 (2026-08-16). 기존 eye 3.00 이 실측 2.52 와 어긋나 뱀상 라벨 8장이
          // 전원 곰상·수달상·원숭이상으로 샜다(이 축 하나가 페널티 104 중 대부분).
          'snake': { face: 0.875, slant: -3, dist: 1.178, nose: 0.879, mouth: 1.379, eye: 2.481 },  // n=11 뱀상 실측
          // [늑대상] 송중기, 남주혁 - 길쭉한 얼굴, 강하게 찢어진 눈매, 좁은 미간
          'wolf': { face: 0.683, slant: 2.188, dist: 0.934, nose: 1, mouth: 1.438, eye: 2.641 },  // n=6 늑대상 실측
          // [원숭이상] 이특, 오나라 - 넓고 쳐지는 광대, 평평한 눈매, 큰 코
          'monkey': { face: 0.718, slant: 0.882, dist: 1.125, nose: 0.982, mouth: 1.518, eye: 2.786 },  // n=10 원숭이상 실측 (2026-08-21 재계측)
          // [말상] 신동엽 - 세로로 매우 긴 얼굴
          'horse': { face: 1.103, slant: -5.374, dist: 1.201, nose: 1.077, mouth: 1.386, eye: 2.305 },  // n=6 말상 실측 (2026-08-21 재계측)
          // [돼지상] 뚱뚱한 둥근얼굴, 가장 넓은 코, 통통한
          'pig': { face: 0.908, slant: 0.337, dist: 1.195, nose: 1, mouth: 1.337, eye: 3.178 },  // n=12 돼지상 실측 (2026-08-21 재계측)
          // [독수리상] 카리스마 있고 날카로운 코, 좁은 미간
          'eagle': { face: 0.681, slant: 4, dist: 0.94, nose: 0.928, mouth: 1.2, eye: 2.238 },
          // [참새상] 작고 통통하고 귀여운 얼굴, 처진 눈매
          'sparrow': { face: 1.001, slant: 4.985, dist: 1.181, nose: 0.683, mouth: 1.441, eye: 2.64 },
          // [악어상] 윤석열 등 - 세로로 긴 얼굴, 매우 넓은 턱·입, 두꺼운 하관
          'crocodile': { face: 0.886, slant: -4.183, dist: 1.394, nose: 1.042, mouth: 1.567, eye: 2.796 },
          // [스라소니상] 강렬한 눈매와 조각 같은 얼굴
          'lynx': { face: 0.682, slant: -6.21, dist: 1, nose: 0.866, mouth: 1.283, eye: 2.848 },
          // [사자상] 넓고 위엄있는 얼굴, 두꺼운 코·입
          'lion': { face: 0.974, slant: 0.978, dist: 0.988, nose: 1, mouth: 1.578, eye: 2.207 },
          // [햄스터상] 볼살 통통하고 귀여운 얼굴
          'hamster': { face: 0.817, slant: -7.675, dist: 0.991, nose: 0.66, mouth: 1.006, eye: 2.593 },
          // [수달상] 강다니엘 - 통통하고 친근한 얼굴
          'otter': { face: 0.871, slant: -6.7, dist: 1.148, nose: 0.872, mouth: 1.378, eye: 2.289 },  // n=11 수달상 실측
          // [알파카상] 길고 독특한 얼굴형
          'alpaca': { face: 0.625, slant: 0, dist: 1.156, nose: 0.951, mouth: 1.382, eye: 2.546 },
          // [코알라상] 넓고 귀여운 코, 통통한 볼
          'koala': { face: 1.17, slant: -1.712, dist: 1.142, nose: 1.27, mouth: 1.132, eye: 2.642 },
          // [레오파드상] 표범처럼 날렵하고 섹시한 얼굴, 고양이상과 매우 유사
          'leopard': { face: 0.736, slant: -4.438, dist: 1, nose: 0.786, mouth: 1.308, eye: 2.741 },  // n=3 표범상 실측
          // [기린상] 매우 길쭉한 얼굴
          'giraffe': { face: 0.898, slant: 1.945, dist: 1, nose: 0.876, mouth: 1.469, eye: 2.61 },  // n=3 기린상 실측
          // [개구리상] 가장 넓은 얼굴, 매우 넓은 미간
          'frog': { face: 0.766, slant: -3.672, dist: 1.117, nose: 0.894, mouth: 1.464, eye: 2.592 },  // n=9 개구리상 실측 (2026-08-21 재계측)
          // [낙타상] 길쭉하고 광대가 도드라진 얼굴
          'camel': { face: 0.809, slant: 4.726, dist: 1.128, nose: 1, mouth: 1.417, eye: 2.182 },
          // [거북이상] 고개 내밀듯 넓은 얼굴, 위로 찢어진 눈매
          'turtle': { face: 1, slant: -2.935, dist: 1.244, nose: 0.841, mouth: 1.534, eye: 2.479 },  // n=4 거북이상 실측 (2026-08-21 재계측)
      };

      let candidates = [];
      this.animalDb.animals.forEach(animal => {
          let arch = archetypes[animal.id] || { face: 0.8, slant: 0, dist: 1.0, nose: 0.9, mouth: 1.3, eye: 2.8 };

          let diffF = features.faceRatio - arch.face;
          let diffS = features.eyeSlant - arch.slant;
          let diffD = features.eyeDistRatio - arch.dist;
          let diffN = features.noseWidthRatio - arch.nose;
          let diffM = features.mouthRatio - arch.mouth;
          let diffE = features.eyeRatio - arch.eye;

          // ── 축 가중치 (2026-08-16 실측 재배분, n=150 / 라벨 24종) ──
          // w ∝ 판별력 / (집단내 산포)². 판별력 = 라벨 중심점 간 폭 / 집단내 IQR 중앙값.
          // 이전 값 faceRatio 1800 · eyeRatio 150 은 근거 기록이 없던 값이다.
          // 🔴 소표본 튜닝을 믿지 말 것: 31장(라벨 4종)일 때 eyeRatio 단독 LOO 가 67.7% 로
          //    최강이었는데 150장으로 늘리자 6.0% 로 무너졌다. 곰상 표본이 눈이 접힌 사진에
          //    몰려 eyeRatio 가 얼굴형이 아니라 사진 스타일을 맞히고 있었다.
          // 🔴 여기의 페널티에 이득을 곱해도 순위는 안 바뀐다 — 뒤의 억제가 baseScore 에
          //    비례해 같이 커지기 때문이다(3·6·10·16배 전부 적중률 동일, 2026-08-16 실측).
          // 🔴 사진이 늘면 다시 재라: npm run physio:measure → npm run physio:replay
          let penalty = (Math.pow(diffF, 2) * 2392) +
                        (Math.pow(diffS, 2) * 2) +
                        (Math.pow(diffD, 2) * 1678) +
                        (Math.pow(diffN, 2) * 2454) +
                        (Math.pow(diffM, 2) * 809) +
                        (Math.pow(diffE, 2) * 403);

          // 확률 계산을 나중으로 미루고 정확한 유클리디안 거리를 먼저 기록 (중요)
          let geoScore = Math.max(0, 2000 - penalty);
          candidates.push({ animal, penalty, geoScore });
      });

      // (특수 조건 보정은 위 점수 산출 블록에서 처리됨)

      // ── face-api.js 표정 기반 동물상 부스트 맵핑 ──
      const EXPR_BOOST = {
        happy:     { dog:40, rabbit:35, hamster:35, otter:30, koala:25, cat:5,  deer:15, bear:20, sparrow:30, alpaca:15, monkey:20, pig:15, turtle:10 },
        neutral:   { cat:30, fox:25, snake:20, wolf:20, leopard:25, eagle:15, tiger:10, turtle:15, giraffe:15, monkey:10 },
        angry:     { tiger:40, crocodile:35, lion:30, eagle:25, wolf:25, dinosaur:20, leopard:15, horse:15, lynx:20 },
        surprised: { deer:35, rabbit:25, hamster:20, koala:20, alpaca:30, frog:25, monkey:20, sparrow:15 },
        fearful:   { rabbit:30, hamster:25, deer:25, sparrow:30, otter:15, alpaca:15, giraffe:15, turtle:10 },
        disgusted: { cat:30, snake:25, leopard:25, fox:20, crocodile:15, eagle:15, lynx:15 },
        sad:       { dog:30, deer:35, bear:20, rabbit:15, camel:25, giraffe:20, horse:15, alpaca:10, pig:10 }
      };

      // 표정 점수 보정 및 최종 totalScore 산출 (기하 82% + 표정 8% + 프로파일 보정 10%)
      candidates.forEach(c => {
        let exprScore = 0;
        if (expressionData && typeof expressionData === 'object') {
          Object.keys(EXPR_BOOST).forEach(expr => {
            const prob = expressionData[expr] || 0; // 0~1
            const boost = (EXPR_BOOST[expr][c.animal.id] || 0);
            exprScore += prob * boost * 20;
          });
        }
        c.exprScore = Math.min(220, exprScore);
        c.baseScore = Math.max(0, c.geoScore * 0.82 + c.exprScore * 0.08);
        c.totalScore = c.baseScore;
      });

      // 특수 조건 보정 반영 (기존 penalty 조정 → totalScore 직접 가감)
      candidates.forEach(c => {
        // ── 여우상 ──
        if (c.animal.id === 'fox') {
          let foxBonus = 0;
          if (features.faceRatio <= 0.78) foxBonus += 180;
          else if (features.faceRatio <= 0.82) foxBonus += 115;
          else if (features.faceRatio <= 0.85) foxBonus += 54;
          if (features.eyeSlant <= -4.0) foxBonus += 151;
          else if (features.eyeSlant <= -2.0) foxBonus += 90;
          else if (features.eyeSlant <= -1.0) foxBonus += 43;
          if (features.eyeDistRatio <= 0.95) foxBonus += 65;
          else if (features.eyeDistRatio <= 1.00) foxBonus += 32;
          if (features.noseWidthRatio >= 0.83 && features.noseWidthRatio <= 0.92) foxBonus += 43;
          if (features.faceRatio <= 0.82 && features.eyeSlant <= -2.0) foxBonus += 101;
          if (features.faceRatio <= 0.83 && features.eyeSlant <= -1.5 && features.eyeDistRatio <= 1.00) foxBonus += 72;
          foxBonus += 54; // 기본 여우상 베이스 부스트
          c.totalScore += foxBonus;
        }
        // ── 고양이상 ──
        if (c.animal.id === 'cat') {
          let catBonus = 0;
          if (features.eyeSlant <= -4.0) catBonus += 500;
          else if (features.eyeSlant <= -2.5) catBonus += 300;
          if (features.faceRatio <= 0.86) catBonus += 300;   // 하한 제거: 갸름할수록 고양이 우대(기존 >=0.79 게이트가 갸름 얼굴을 배제하던 역설 제거)
          if (features.faceRatio <= 0.80) catBonus += 150;   // 매우 갸름한 얼굴 추가 보강
          if (features.eyeRatio <= 2.6) catBonus += 200;
          c.totalScore += catBonus;
        }
        // ── 뱀상 ──
        if (c.animal.id === 'snake') {
          if (features.eyeSlant <= -2.0 && features.mouthRatio >= 1.38) c.totalScore += 400;
        }
        // ── 호랑이상 ──
        if (c.animal.id === 'tiger') {
          let tigerBonus = 0;
          if (features.faceRatio >= 0.84) tigerBonus += 300;
          if (features.eyeSlant <= -2.5) tigerBonus += 350;
          if (features.noseWidthRatio >= 0.95) tigerBonus += 200;
          if (features.faceRatio >= 0.84 && features.eyeSlant <= -2.0) tigerBonus += 250;
          c.totalScore += tigerBonus;
        }
        // ── 늑대상 ──
        if (c.animal.id === 'wolf') {
          let wolfBonus = 0;
          if (features.faceRatio <= 0.82) wolfBonus += 350;
          if (features.eyeSlant <= -3.0) wolfBonus += 400;
          else if (features.eyeSlant <= -1.5) wolfBonus += 200;
          if (features.eyeDistRatio <= 1.00) wolfBonus += 200;
          if (features.mouthRatio >= 1.38) wolfBonus += 150;
          c.totalScore += wolfBonus;
        }
        // ── 사슴상 ──
        if (c.animal.id === 'deer') {
          let deerBonus = 0;
          if (features.eyeRatio <= 2.4) deerBonus += 500;
          else if (features.eyeRatio <= 2.6) deerBonus += 250;
          if (features.faceRatio <= 0.80) deerBonus += 300;
          if (features.eyeSlant >= 0.0 && features.eyeSlant <= 3.0) deerBonus += 200;
          if (features.noseWidthRatio <= 0.84) deerBonus += 200;
          c.totalScore += deerBonus;
        }
        // ── 토끼상 ──
        if (c.animal.id === 'rabbit') {
          let rabbitBonus = 0;
          if (features.eyeSlant >= 0.5) rabbitBonus += 250;
          if (features.noseWidthRatio <= 0.88) rabbitBonus += 200;
          if (features.mouthRatio <= 1.30) rabbitBonus += 200;
          if (features.faceRatio >= 0.82 && features.faceRatio <= 0.87) rabbitBonus += 200;
          c.totalScore += rabbitBonus;
        }
        // ── 원숭이상 ──
        if (c.animal.id === 'monkey') {
          let monkeyBonus = 0;
          if (features.eyeDistRatio <= 0.96) monkeyBonus += 350;
          else if (features.eyeDistRatio <= 1.02) monkeyBonus += 150;
          if (features.noseWidthRatio >= 0.98) monkeyBonus += 300;
          else if (features.noseWidthRatio >= 0.92) monkeyBonus += 150;
          if (Math.abs(features.eyeSlant) <= 1.5) monkeyBonus += 250;
          if (features.faceRatio >= 0.80 && features.faceRatio <= 0.87) monkeyBonus += 200;
          c.totalScore += monkeyBonus;
        }
        // ── 말상 ──
        if (c.animal.id === 'horse') {
          let horseBonus = 0;
          if (features.faceRatio <= 0.70) horseBonus += 600;
          else if (features.faceRatio <= 0.76) horseBonus += 350;
          else if (features.faceRatio <= 0.80) horseBonus += 150;
          if (features.mouthRatio >= 1.45) horseBonus += 300;
          else if (features.mouthRatio >= 1.38) horseBonus += 150;
          c.totalScore += horseBonus;
        }
        // ── 표범상 ──
        if (c.animal.id === 'leopard') {
          let leopardBonus = 0;
          if (features.eyeSlant <= -3.5) leopardBonus += 400;
          else if (features.eyeSlant <= -2.0) leopardBonus += 200;
          if (features.faceRatio >= 0.79 && features.faceRatio <= 0.85) leopardBonus += 250;
          if (features.eyeRatio <= 2.7) leopardBonus += 150;
          c.totalScore += leopardBonus;
        }
        // ── 스라소니상 ──
        if (c.animal.id === 'lynx') {
          let lynxBonus = 0;
          if (features.eyeSlant <= -4.0) lynxBonus += 500;
          else if (features.eyeSlant <= -2.5) lynxBonus += 300;
          else if (features.eyeSlant <= -1.5) lynxBonus += 120;
          if (features.faceRatio <= 0.82) lynxBonus += 300;
          else if (features.faceRatio <= 0.85) lynxBonus += 150;
          // 고양이와 차별화: 좁은 미간이면 스라소니 가산
          if (features.eyeDistRatio <= 1.02) lynxBonus += 250;
          c.totalScore += lynxBonus;
        }
        // ── 햄스터상 ──
        if (c.animal.id === 'hamster') {
          let hamsterBonus = 0;
          if (features.faceRatio >= 0.86) hamsterBonus += 350;
          else if (features.faceRatio >= 0.83) hamsterBonus += 150;
          if (features.eyeSlant >= 0.5) hamsterBonus += 300;
          if (features.mouthRatio <= 1.20) hamsterBonus += 250;
          else if (features.mouthRatio <= 1.30) hamsterBonus += 100;
          c.totalScore += hamsterBonus;
        }
        // ── 참새상 ──
        if (c.animal.id === 'sparrow') {
          let sparrowBonus = 0;
          if (features.faceRatio >= 0.80 && features.faceRatio <= 0.86) sparrowBonus += 300;
          if (features.eyeSlant >= 1.0) sparrowBonus += 350;
          if (features.mouthRatio <= 1.18) sparrowBonus += 300;
          else if (features.mouthRatio <= 1.25) sparrowBonus += 150;
          if (features.noseWidthRatio <= 0.84) sparrowBonus += 200;
          c.totalScore += sparrowBonus;
        }
        // ── 수달상 ──
        if (c.animal.id === 'otter') {
          let otterBonus = 0;
          if (features.faceRatio >= 0.84) otterBonus += 400;
          else if (features.faceRatio >= 0.81) otterBonus += 200;
          if (features.eyeDistRatio >= 1.10) otterBonus += 350;
          else if (features.eyeDistRatio >= 1.05) otterBonus += 180;
          if (features.mouthRatio >= 1.35) otterBonus += 300;
          else if (features.mouthRatio >= 1.28) otterBonus += 150;
          if (Math.abs(features.eyeSlant) <= 1.5) otterBonus += 250;
          if (features.noseWidthRatio >= 0.90 && features.noseWidthRatio <= 0.98) otterBonus += 200;
          c.totalScore += otterBonus;
        }
        // ── 코알라상 ──
        if (c.animal.id === 'koala') {
          let koalaBonus = 0;
          if (features.faceRatio >= 0.85) koalaBonus += 300;
          if (features.noseWidthRatio >= 1.08) koalaBonus += 300;
          else if (features.noseWidthRatio >= 1.00) koalaBonus += 150;
          if (features.eyeSlant >= 0.5) koalaBonus += 250;
          c.totalScore += koalaBonus;
        }
        // ── 기린상 ──
        if (c.animal.id === 'giraffe') {
          let giraffeBonus = 0;
          if (features.faceRatio <= 0.68) giraffeBonus += 600;
          else if (features.faceRatio <= 0.74) giraffeBonus += 350;
          else if (features.faceRatio <= 0.78) giraffeBonus += 150;
          if (features.eyeDistRatio >= 1.05) giraffeBonus += 200;
          if (features.noseWidthRatio >= 0.90 && features.noseWidthRatio <= 1.00) giraffeBonus += 150;
          c.totalScore += giraffeBonus;
        }
        // ── 개구리상 ──
        if (c.animal.id === 'frog') {
          let frogBonus = 0;
          if (features.eyeDistRatio >= 1.25) frogBonus += 500;
          else if (features.eyeDistRatio >= 1.18) frogBonus += 250;
          if (features.faceRatio >= 0.88) frogBonus += 300;
          else if (features.faceRatio >= 0.85) frogBonus += 150;
          if (features.mouthRatio >= 1.55) frogBonus += 300;
          else if (features.mouthRatio >= 1.45) frogBonus += 150;
          c.totalScore += frogBonus;
        }
        // ── 거북이상 ──
        if (c.animal.id === 'turtle') {
          let turtleBonus = 0;
          if (features.faceRatio >= 0.87) turtleBonus += 300;
          else if (features.faceRatio >= 0.84) turtleBonus += 150;
          if (features.eyeSlant >= 1.5) turtleBonus += 350;
          if (features.eyeDistRatio >= 1.20) turtleBonus += 300;
          else if (features.eyeDistRatio >= 1.12) turtleBonus += 150;
          c.totalScore += turtleBonus;
        }
        // ── 낙타상 ──
        if (c.animal.id === 'camel') {
          let camelBonus = 0;
          if (features.faceRatio <= 0.72) camelBonus += 450;
          else if (features.faceRatio <= 0.78) camelBonus += 200;
          if (features.noseWidthRatio >= 0.96) camelBonus += 250;
          else if (features.noseWidthRatio >= 0.90) camelBonus += 100;
          if (features.eyeDistRatio >= 1.10) camelBonus += 150;
          c.totalScore += camelBonus;
        }
        // ── 알파카상 ──
        if (c.animal.id === 'alpaca') {
          let alpacaBonus = 0;
          if (features.faceRatio <= 0.74) alpacaBonus += 450;
          else if (features.faceRatio <= 0.80) alpacaBonus += 200;
          if (features.eyeSlant >= 1.0) alpacaBonus += 250;
          if (features.eyeDistRatio >= 1.10) alpacaBonus += 200;
          c.totalScore += alpacaBonus;
        }
        // ── 돼지상 ──
        if (c.animal.id === 'pig') {
          let pigBonus = 0;
          if (features.faceRatio >= 0.90) pigBonus += 400;
          else if (features.faceRatio >= 0.87) pigBonus += 200;
          if (features.noseWidthRatio >= 1.12) pigBonus += 350;
          else if (features.noseWidthRatio >= 1.02) pigBonus += 180;
          if (features.eyeSlant >= 0.0) pigBonus += 200;
          c.totalScore += pigBonus;
        }
        // ── 사자상 ──
        if (c.animal.id === 'lion') {
          let lionBonus = 0;
          if (features.faceRatio >= 0.86) lionBonus += 300;
          if (features.noseWidthRatio >= 1.05) lionBonus += 250;
          if (features.mouthRatio >= 1.50) lionBonus += 200;
          c.totalScore += lionBonus;
        }
        // ── 독수리상 ──
        if (c.animal.id === 'eagle') {
          let eagleBonus = 0;
          if (features.eyeDistRatio <= 0.92) eagleBonus += 350;
          if (features.eyeSlant <= -2.0) eagleBonus += 250;
          if (features.noseWidthRatio >= 0.94) eagleBonus += 200;
          c.totalScore += eagleBonus;
        }
        // ── 곰상 ──
        if (c.animal.id === 'bear') {
          let bearBonus = 0;
          if (features.faceRatio >= 0.88) bearBonus += 220;
          if (features.noseWidthRatio >= 1.05) bearBonus += 180;
          if (features.faceRatio >= 0.85 && Math.abs(features.eyeSlant) <= 1.5) bearBonus += 140; // 넓은 얼굴에만: 갸름+중립눈매가 곰으로 새는 경로 차단
          c.totalScore += bearBonus;
        }
        // ── 악어상 ──
        if (c.animal.id === 'crocodile') {
          let crocBonus = 0;
          if (features.faceRatio >= 0.86) crocBonus += 300;
          if (features.mouthRatio >= 1.55) crocBonus += 350;
          if (features.eyeDistRatio >= 1.20) crocBonus += 200;
          c.totalScore += crocBonus;
        }
        // ── 공룡상 ──
        if (c.animal.id === 'dinosaur') {
          let dinoBonus = 0;
          if (features.mouthRatio >= 1.50) dinoBonus += 350;
          if (features.noseWidthRatio >= 1.00) dinoBonus += 250;
          c.totalScore += dinoBonus;
        }

        c.totalScore = Math.max(0, c.totalScore);
      });

      // ── 여성형 얼굴 정밀 감지 (detectFeminineFace) → 동물상 부스트/페널티 ──
      // 사용자가 선택 화면에서 성별을 직접 골랐으면 그 값을 그대로 쓴다(자동 추정보다 신뢰도가
      // 높다) — 아래 40점 기준 분기와 보너스/억제 로직은 그대로 재사용한다.
      const femininityScore = this._genderOverride === 'female' ? 100
        : this._genderOverride === 'male' ? 0
        : this.detectFeminineFace(features);
      // 40점 이상이면 여성형으로 판단
      if (femininityScore >= 40) {
        // 여성성 강도 배율: 40→×1.0, 60→×1.5, 80→×2.0, 100→×2.5
        const femPower = 1.0 + (femininityScore - 40) / 40;

        candidates.forEach(c => {
          let bonus = 0;

          // 1) 갸름한 턱선 + 큰 눈 → 고양이상
          if (c.animal.id === 'cat') {
            if (features.faceRatio <= 0.763) bonus += 199;
            else if (features.faceRatio <= 0.8) bonus += 264;
            else if (features.faceRatio <= 1) bonus += 103;
            if (features.eyeRatio <= 2.768) bonus += 1623;
            else if (features.eyeRatio <= 3.745) bonus += 358;
            if (features.eyeSlant <= -8.718) bonus += 215;
            else if (features.eyeSlant <= -4) bonus += 168;
            if (features.noseWidthRatio <= 0.778) bonus += 354;
            bonus += 269; // 기본 여성 부스트
          }
          // 2) 둥근 얼굴 + 큰 눈 + 순한 인상 → 강아지상
          if (c.animal.id === 'dog') {
            if (features.faceRatio >= 0.753) bonus += 1708;
            else if (features.faceRatio >= 0.699) bonus += 695;
            else if (features.faceRatio >= 0.65) bonus += 672;
            if (features.eyeRatio <= 2.236) bonus += 478;
            else if (features.eyeRatio <= 2.764) bonus += 320;
            if (features.eyeSlant >= 2) bonus += 60;
            else if (features.eyeSlant >= -9) bonus += 558;
            if (features.mouthCurve > 0) bonus += 561;
            bonus += 2538; // 기본 여성 부스트
          }
          // 3) 토끼상 (작은 코, 순한 눈매, 작은 입)
          if (c.animal.id === 'rabbit') {
            if (features.noseWidthRatio <= 0.954) bonus += 83;
            else if (features.noseWidthRatio <= 0.958) bonus += 60;
            if (features.mouthRatio <= 1.602) bonus += 140;
            if (features.eyeSlant >= -9.759) bonus += 189;
            bonus += 423;
          }
          // 4) 전체적으로 둥글면 → 곰상/햄스터상
          if (c.animal.id === 'bear' || c.animal.id === 'hamster') {
            if (features.faceRatio >= 0.991) bonus += 80;
            else if (features.faceRatio >= 0.96) bonus += 235;
            if (features.faceRatio >= 0.672) bonus += 158; // floor를 넓은 얼굴에만: 갸름 얼굴이 곰으로 새는 것 방지
          }
          // 5) 눈이 매우 크면 → 사슴상
          if (c.animal.id === 'deer') {
            if (features.eyeRatio <= 2.17) bonus += 115;
            else if (features.eyeRatio <= 2.546) bonus += 136;
            bonus += 103;
          }
          // 6) 여우상 — 갸름한 얼굴 + 날카로운 눈매 + 좁은 미간
          if (c.animal.id === 'fox') {
            if (features.faceRatio <= 0.61) bonus += 97;
            else if (features.faceRatio <= 0.613) bonus += 39;
            else if (features.faceRatio <= 0.875) bonus += 15;
            if (features.eyeSlant <= -4.336) bonus += 23;
            else if (features.eyeSlant <= -1) bonus += 179;
            if (features.eyeDistRatio <= 1) bonus += 63;
            else if (features.eyeDistRatio <= 1.035) bonus += 19;
            if (features.mouthRatio >= 1.351 && features.mouthRatio <= 1.199) bonus += 103;
            bonus += 146; // 기본 여성 부스트
          }
          // 7) 표범상 — 날렵하고 섹시한 눈매
          if (c.animal.id === 'leopard') {
            if (features.eyeSlant <= -5.106) bonus += 112;
            else if (features.eyeSlant <= -4) bonus += 111;
            if (features.faceRatio >= 0.919 && features.faceRatio <= 0.715) bonus += 95;
            bonus += 76;
          }
          // 8) 스라소니상
          if (c.animal.id === 'lynx') {
            if (features.eyeSlant <= -4.024) bonus += 209;
            if (features.faceRatio <= 0.646) bonus += 597;
            bonus += 240;
          }
          // 9) 기타 여성 호감 동물상
          if (c.animal.id === 'otter') bonus += 512;
          if (c.animal.id === 'sparrow') bonus += 371;
          if (c.animal.id === 'koala') bonus += 82;
          if (c.animal.id === 'alpaca') bonus += 179;

          if (bonus > 0) c.totalScore += bonus * femPower;

          // ─ 여성에게 거의 안 나와야 할 동물상: 점수를 비율로 깎아 확실히 차단 ─
          // 🔴 이 배율이 승자를 정하는 실질 손잡이다. 보너스는 뒤에서 +70 으로 잘리는데
          // (profileBonus 상한) 억제는 baseScore 의 비율이라 -460~-770 까지 간다. 기하 격차가
          // 100~200 뿐이라 얼굴 형태를 통째로 덮어쓴다. 그래서 목록에 든 동물상은 여성 얼굴에서
          // 사실상 나올 수 없다 — 대상 선정이 곧 판정이다.
          const crushList = ['eagle', 'crocodile', 'dinosaur', 'lion', 'horse', 'camel'];
          if (crushList.includes(c.animal.id)) {
            // femPower가 높을수록 더 강하게 억제 (60%~95% 감소)
            const crushRate = Math.min(1, 0.7 + (femPower - 1.0) * 0.177);
            c.totalScore *= (1.0 - crushRate);
          }
          // 약한 페널티 동물상 (30%~50% 감소)
          // 🔴 snake 를 뺐다 — animalDb 의 뱀상 대표 연예인이 승리·카리나·청하·이수혁·현아로
          // 5명 중 3명이 여성이다(AnalysisEngine.js 뱀상 항목). 앱이 스스로 "여성 뱀상"을
          // 등록해 두고 여성이면 뱀상을 깎는 모순이었고, 실측에서 뱀상 라벨 8장이 전원
          // 곰상·수달상·원숭이상으로 샜다. tiger 도 화사가 등록돼 있어 같은 이유로 제외한다.
          // wolf 만 남긴다 — animalDb 늑대상 대표(주지훈·우도환·세훈·황인엽)가 전원 남성이라
          // 정책과 데이터가 어긋나지 않는다.
          const mildCrush = ['wolf'];
          if (mildCrush.includes(c.animal.id)) {
            const mildRate = Math.min(0.707, 0.174 + (femPower - 1.0) * 0.079);
            c.totalScore *= (1.0 - mildRate);
          }
        });
      }

      // ── 남성형 얼굴 (femininityScore < 40) → 남성 대표 동물상 부스트 ──
      if (femininityScore < 40) {
        const mascPower = 1.0 + (40 - femininityScore) / 40; // 0→×2.0, 20→×1.5, 39→×1.025

        candidates.forEach(c => {
          let bonus = 0;

          // 1) 강아지상 — 둥근 얼굴 + 순한 눈매
          if (c.animal.id === 'dog') {
            if (features.faceRatio >= 0.951) bonus += 364;
            else if (features.faceRatio >= 0.674) bonus += 328;
            if (features.eyeSlant >= 2.982) bonus += 629;
            else if (features.eyeSlant >= 1.285) bonus += 130;
            if (features.mouthCurve > 0) bonus += 57;
            bonus += 170;
          }
          // 1-b) 고양이상 — 갸름한 얼굴 + 올라간/중립 눈매 (남성형 블록에 cat 분기가 누락돼 갸름한 남성 얼굴이 곰으로 오판되던 문제 보완, dog와 대칭)
          if (c.animal.id === 'cat') {
            if (features.faceRatio <= 1) bonus += 216;
            else if (features.faceRatio <= 1.164) bonus += 172;
            if (features.eyeSlant <= 3) bonus += 702;
            else if (features.eyeSlant <= 7.344) bonus += 87;
            if (features.eyeRatio <= 2.438) bonus += 462;
            bonus += 455;
          }
          // 2) 곰상 — 넓고 큰 얼굴, 두꺼운 코
          if (c.animal.id === 'bear') {
            if (features.faceRatio >= 1) bonus += 175;
            else if (features.faceRatio >= 0.63) bonus += 74;
            if (features.noseWidthRatio >= 1) bonus += 64;
            else if (features.noseWidthRatio >= 0.946) bonus += 34;
            if (features.faceRatio >= 0.677) bonus += 77; // floor를 넓은 얼굴에만: 갸름 얼굴이 곰으로 새는 것 방지
          }
          // 3) 악어상 — 넓은 하관 + 큰 입 + 넓은 미간
          if (c.animal.id === 'crocodile') {
            if (features.faceRatio >= 1.019) bonus += 1723;
            else if (features.faceRatio >= 0.963) bonus += 237;
            if (features.mouthRatio >= 1.53) bonus += 156;
            else if (features.mouthRatio >= 1.325) bonus += 217;
            if (features.eyeDistRatio >= 0.951) bonus += 200;
            bonus += 32;
          }
          // 4) 공룡상 — 강한 턱선 + 매우 큰 입
          if (c.animal.id === 'dinosaur') {
            if (features.mouthRatio >= 1.655) bonus += 266;
            else if (features.mouthRatio >= 1.497) bonus += 653;
            if (features.noseWidthRatio >= 0.974) bonus += 80;
            else if (features.noseWidthRatio >= 0.695) bonus += 792;
            bonus += 121;
          }
          // 5) 호랑이/사자상
          if (c.animal.id === 'tiger') {
            if (features.faceRatio >= 0.721 && features.eyeSlant <= 8) bonus += 453;
            bonus += 192;
          }
          if (c.animal.id === 'lion') {
            if (features.faceRatio >= 0.93 && features.noseWidthRatio >= 1) bonus += 582;
            bonus += 201;
          }
          // 6) 여우상 — 남성형 갸름한 얼굴 + 날카로운 눈매
          if (c.animal.id === 'fox') {
            if (features.faceRatio <= 0.757) bonus += 10;
            else if (features.faceRatio <= 0.898) bonus += 266;
            else if (features.faceRatio <= 1) bonus += 32;
            if (features.eyeSlant <= 2) bonus += 8;
            else if (features.eyeSlant <= 6.907) bonus += 41;
            if (features.eyeDistRatio <= 0.934) bonus += 74;
            else if (features.eyeDistRatio <= 1) bonus += 6;
            if (features.faceRatio <= 1.125 && features.eyeSlant <= -8) bonus += 285;
            bonus += 11; // 기본 남성 부스트
          }
          // 7) 늑대상 — 갸름하고 날카로운 눈매
          if (c.animal.id === 'wolf') {
            if (features.faceRatio <= 0.748) bonus += 210;
            if (features.eyeSlant <= -2.604) bonus += 85;
            else if (features.eyeSlant <= 5) bonus += 367;
            if (features.eyeDistRatio <= 1) bonus += 54;
          }
          // 8) 뱀상
          if (c.animal.id === 'snake') {
            if (features.eyeSlant <= -5) bonus += 197;
            if (features.mouthRatio >= 1.58) bonus += 234;
          }
          // 9) 독수리상
          if (c.animal.id === 'eagle') {
            if (features.eyeDistRatio <= 0.878) bonus += 164;
            if (features.eyeSlant <= 2) bonus += 215;
            if (features.noseWidthRatio >= 0.695) bonus += 117;
          }

          if (bonus > 0) c.totalScore += bonus * mascPower;
        });
      }

      candidates.forEach(c => {
        const baseScore = c.baseScore || 0;
        const adjustedSignal = Math.max(0, c.totalScore || 0);
        const profileRaw = Math.max(0, adjustedSignal - baseScore);
        const suppressionRaw = Math.max(0, baseScore - adjustedSignal);
        // ── PHY_PROFILE_BONUS_WEIGHT: 동물별 보정 450줄이 최종 점수에 미치는 영향 ──
        // 이 값이 0 인 이유는 보정을 믿지 않아서가 아니라, 그 임계값 217개가 보정 전 스케일로
        // 적혀 있어 지금은 잡음이기 때문이다(2026-08-16 실측에서 73개가 한 장도 발화 못 함).
        // 게다가 상한 700 이 포화 지점이라, 여성 부스트를 받는 동물은 전원 만점을 먹고
        // 그렇지 않은 동물만 손해를 본다 — 뱀상이 geo 1위인 사진 4장이 전부 이 격차로 뒤집혔다.
        //
        // 라벨 사진 31장 실측 (npm run physio:replay):
        //     ×0.10  1위 22.6%  TOP3 48.4%   ← 종전 값
        //     ×0.04  1위 32.3%  TOP3 58.1%
        //     ×0.02  1위 38.7%  TOP3 67.7%
        //     ×0.00  1위 45.2%  TOP3 64.5%   ← 채택 (뱀상 재현 0/8 → 4/8)
        // 단조 개선이라 "덜 반영할수록 정확"하다. 사다리는 지우지 않는다 — 임계값을 보정
        // 스케일로 다시 쓰면(다음 작업) 다시 올릴 수 있다. 올릴 때는 반드시 위 표를 다시 재라.
        const profileBonus = Math.min(profileRaw, 700) * PHY_PROFILE_BONUS_WEIGHT;
        const suppressionPenalty = Math.min(suppressionRaw, baseScore * 0.72);
        const qualityPenalty = (100 - qualityScore) * 2.4;
        c.rawTotalScore = adjustedSignal;
        c.profileBonus = profileBonus;
        c.suppressionPenalty = suppressionPenalty;
        c.qualityPenalty = qualityPenalty;
        c.totalScore = Math.max(0, baseScore + profileBonus - suppressionPenalty - qualityPenalty);
      });

      // ── 점수 압축 (극단적 격차 완화) ──
      // 1위 점수가 지나치게 높으면 분포가 한 동물에 쏠리므로
      // 일정 임계값 이상 점수를 로그 스케일로 압축
      const COMPRESS_THRESHOLD = 1800;
      candidates.forEach(c => {
        if (c.totalScore > COMPRESS_THRESHOLD) {
          const excess = c.totalScore - COMPRESS_THRESHOLD;
          // 초과분의 40%만 반영 (대수적 감쇄)
          c.totalScore = COMPRESS_THRESHOLD + excess * 0.4;
        }
      });

      // 내림차순 정렬 (높은 점수가 1위)
      candidates.sort((a, b) => b.totalScore - a.totalScore);

      // ── 후보 간 격차 기반 퍼센트 계산 ──
      const TOP_K = candidates.slice(0, 6);
      let bestMatch = candidates[0].animal;
      const runnerUpScore = candidates[1] ? candidates[1].totalScore : 0;
      const scoreGap = Math.max(0, candidates[0].totalScore - runnerUpScore);
      const qualityFactor = Math.max(0.55, Math.min(1, qualityScore / 100));
      let matchProb = Math.max(42, Math.min(96, 52 + scoreGap / 18)) * qualityFactor;
      matchProb = Math.max(38, Math.min(96, matchProb));

      const top3Source = TOP_K.slice(0, 3);
      const top3Total = top3Source.reduce((sum, c) => sum + Math.max(1, c.totalScore), 0) || 1;
      const top3 = top3Source.map((c, i) => {
        const pct = (Math.max(1, c.totalScore) / top3Total) * 100;
        return {
          animal: c.animal,
          pct: pct.toFixed(1),
          isTop: i === 0
        };
      });
      const bestCandidate = candidates[0] || {};

    // 오관 다섯 자리의 상 — 유형·닮은 정도·잰 값이 모두 여기서 나온다.
    const organs = this.readFiveOrgans(landmarksData, imageAspect);

      // 점(痣) 위치별 관상학적 해석
      const moleData = this.analyzeMolePositions(landmarksData, features);
      const moleLead = moleData.unreadable
        ? '이 사진에서는 점이 앉은 자리를 읽지 못했습니다.'
        : moleData.totalDetected === 0
          ? `읽은 ${moleData.readableZones}곳에 또렷한 점이 없습니다.`
          : `읽은 ${moleData.readableZones}곳에서 점 ${moleData.totalDetected}개를 찾았습니다. 윤기 도는 점 ${moleData.goodCount}개, 짙은 점 ${moleData.badCount}개입니다.`;
      const moleReadingsHtml = moleData.readings.map(m => `
        <div style="margin-bottom:10px; padding:12px; background:${m.type === 'good' ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)'}; border-radius:8px; border-left:3px solid ${m.type === 'good' ? '#10b981' : '#ef4444'};">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <span style="font-weight:700; font-size:0.95rem; color:${m.type === 'good' ? '#065f46' : '#991b1b'};">${m.icon} ${m.zone}</span>
            <span style="font-weight:700; font-size:0.78rem; padding:2px 8px; border-radius:12px; color:#fff; background:${m.type === 'good' ? '#10b981' : '#ef4444'};">${m.typeLabel}</span>
          </div>
          <div style="font-size:0.8rem; color:#64748b; margin-bottom:4px;">📍 위치: ${m.position}</div>
          <div style="font-weight:600; font-size:0.88rem; color:${m.type === 'good' ? '#047857' : '#b91c1c'}; margin-bottom:4px;">${m.title}</div>
          <div style="font-size:0.85rem; color:#374151; margin-bottom:5px; line-height:1.5;">${m.description}</div>
          <div style="font-size:0.82rem; color:#065f46; background:#ecfdf5; padding:6px 8px; border-radius:5px;">💡 ${m.advice}</div>
        </div>`).join('');

      // 총평용 한 줄 요약: description의 [성격 및 특징] 첫 문장만 추출
      // (총평 박스에 description 전체를 넣으면 아래 "상세 성격 분석"과 중복 인상을 주므로 분리)
      const phySummary = (() => {
        const marker = '<strong>[성격 및 특징]</strong><br>';
        const d = String(bestMatch.description || '');
        const s = d.indexOf(marker);
        const fallback = `${bestMatch.name}의 기운이 이번 분석에서 가장 선명하게 감지되었습니다.`;
        if (s < 0) return fallback;
        const rest = d.slice(s + marker.length);
        const e = rest.indexOf('<br><br><strong>');
        const chunk = e >= 0 ? rest.slice(0, e) : rest;
        const plain = chunk.replace(/<br\s*\/?\s*>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const first = (plain.match(/^[^.!?。]*[.!?。]/) || [plain])[0].trim();
        return first || fallback;
      })();

      // 오관 항목: 상의 이름과 닮은 정도 → 타고난 힘 → 약점과 도움 → 잰 값 → 다음으로 가까운 상
      const plainName = (type) => type.name.replace(/\(.*\)$/, '');
      const renderOgwanLi = ({ icon, part, best, near, facts }) => `
            <li style="margin-bottom: 12px; background: #f8fafc; padding: 12px; border-radius: 8px; border-left: 3px solid #3b82f6;">
               <div style="font-weight:700; color:#1d4ed8; margin-bottom:4px; font-size: 1rem; line-height:1.5;">${icon} ${part} · ${best.name} <span style="display:inline-block; font-size:0.8rem; font-weight:600; padding:1px 8px; border-radius:10px; background:#dbeafe; color:#1d4ed8;">닮은 정도 ${best.score}점</span></div>
               <div style="font-size:0.9rem; color:#334155; line-height:1.6;">${best.look} ${best.gift}</div>
               <div style="font-size:0.88rem; color:#065f46; background:#ecfdf5; padding:8px 10px; border-radius:6px; margin-top:6px; line-height:1.6;">${best.care} ${best.help}</div>
               <div style="font-size:0.8rem; color:#475569; margin-top:6px; line-height:1.6;">${facts.join(' · ')}</div>
               <div style="font-size:0.8rem; color:#475569; line-height:1.6;">다음으로 가까운 상 · ${near.map((type) => `${type.name} ${type.score}점`).join(', ')}</div>
            </li>`;
      // 보통 얼굴에서 멀리 나온 자리일수록 첫인상을 정한다 — 맨 앞 두 자리를 엮어 읽고, 세 자리로 할 일을 정한다.
      const standing = [...organs].sort((a, b) => b.stand - a.stand);
      const ogwanTogether = `이번 사진에서 기준값과 차이가 가장 뚜렷한 두 곳은 ${standing[0].spot}의 <b>${phyJosa(plainName(standing[0].best), '</b>과', '</b>와')} ${standing[1].spot}의 <b>${plainName(standing[1].best)}</b>입니다. ${phyJosa(standing[0].best.power, '과', '와')} ${phyJosa(standing[1].best.power, '이', '가')} 어떤 순간에 함께 드러나는지 떠올려 보세요.`;
      const ogwanPractice = standing.slice(0, 3).map((organ, index) => `
              <tr><th scope="row" style="width:64px; padding:9px 6px 9px 0; border-bottom:1px solid #e2e8f0; text-align:left; vertical-align:top; color:#1d4ed8; white-space:nowrap;">${['이번 주', '이번 달', '석 달'][index]}</th><td style="padding:9px 0; border-bottom:1px solid #e2e8f0; line-height:1.6;">${organ.best.act}<div style="font-size:0.8rem; color:#475569;">${organ.spot}의 ${phyJosa(plainName(organ.best), '을', '를')} 살리는 일</div></td></tr>`).join('');

      const expertReportHtml = `
      <div style="font-family: var(--font-body, 'Pretendard', sans-serif); color: #333; line-height: 1.6;">
        
        <div style="margin-bottom: 15px; background: #f0fdf4; padding: 15px; border-radius: 10px; border-left: 4px solid #10b981;">
            <div style="font-weight: 800; font-size: 1.1rem; color: #065f46; margin-bottom: 5px;"> 👑 ${bestMatch.emoji} ${bestMatch.name} 관상 총평</div>
            <div style="font-size: 0.95rem; color: #1e293b; line-height: 1.6;">${phySummary}</div>
        </div>

        <div style="margin-bottom: 15px; background: #ffffff; padding: 15px; border-radius: 10px; border: 1px solid #d1fae5;">
            <div style="font-weight: 800; font-size: 1.05rem; color: #065f46; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;"> 📖 ${bestMatch.name} 상세 성격 분석</div>
            <div style="font-size: 0.95rem; color: #1e293b; line-height: 1.6;">${bestMatch.description}</div>
        </div>

        <div style="margin-bottom: 15px; padding: 12px; background: #f8fafc; border-radius: 10px;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #0f172a; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;"> 오관(五官) 정밀 분석</div>
          <p style="font-size: 0.95rem; color: #1e293b; line-height: 1.7; margin: 0 0 12px; word-break: keep-all;">${ogwanTogether}</p>
          <ul style="padding-left: 0; list-style: none; font-size: 0.95rem; color: #475569; margin: 0; word-break: keep-all;">
            ${organs.map(renderOgwanLi).join('')}
          </ul>
          <div style="font-weight: 800; font-size: 0.98rem; color: #0f172a; margin: 14px 0 2px;">석 달 동안 할 일</div>
          <table style="width:100%; border-collapse:collapse; font-size:0.9rem; color:#334155; word-break:keep-all;"><tbody>${ogwanPractice}
          </tbody></table>
          <p style="font-size: 0.8rem; color: #475569; line-height: 1.6; margin: 10px 0 0;">닮은 정도는 사진 속 고개를 바로 세운 뒤 잰 값이 그 상의 자리에서 얼마나 떨어졌는지로 매깁니다.</p>
        </div>

        <div style="margin-bottom: 15px; background: #fffbeb; padding: 15px; border-radius: 10px; border: 1px solid #fde68a;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #d97706; margin-bottom: 5px;"> 📜 삶의 지혜 · 연이의 한마디</div>
          <p style="font-size: 0.95rem; color: #78350f; margin: 0;">사진을 찍던 날 어떤 마음이었나요? 오늘 풀이에서 <b>당신의 이야기처럼 느껴진 한 대목</b>을 골라 보세요. 그 모습이 가장 편하게 드러났던 사람과 장소를 떠올려도 좋아요.</p>
        </div>

        <div style="margin-bottom: 15px; background: #f0f9ff; padding: 15px; border-radius: 10px; border-left: 4px solid #0ea5e9;">
           <div style="font-weight: 800; font-size: 1.05rem; color: #0c4a6e; margin-bottom: 8px; border-bottom: 1px solid #bfdbfe; padding-bottom: 5px;"> 🐾 이면의 현대적 동물상 매칭</div>
           <!-- Top3 동물상 퍼센트 표시 -->
           <div style="margin-bottom:14px;">
             <div style="font-weight:700; font-size:0.9rem; color:#0c4a6e; margin-bottom:10px;">💫 동물상 매칭 순위 (TOP 3)</div>
             ${top3.map((t, i) => `
             <div style="margin-bottom:${i<2?'10':'0'}px;">
               <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                 <span style="font-weight:${t.isTop?'800':'600'};font-size:${t.isTop?'1.05':'0.88'}rem;color:${t.isTop?'#0f172a':'#475569'};">${i+1}위 ${t.animal.emoji} ${t.animal.name}</span>
                 <span style="font-weight:800;color:${t.isTop?'#0ea5e9':'#64748b'};font-size:${t.isTop?'1rem':'0.85'}rem;">${t.pct}%</span>
               </div>
               <div style="background:#dbeafe;height:${t.isTop?'10':'6'}px;border-radius:9px;overflow:hidden;">
                 <div style="height:100%;width:${t.pct}%;background:${t.isTop?'linear-gradient(90deg,#38bdf8,#0ea5e9)':'#94a3b8'};border-radius:9px;"></div>
               </div>
               ${t.isTop ? `<div style="font-size:0.75rem;color:#0c4a6e;margin-top:3px;font-weight:600;">대표 연예인: ${t.animal.celebrities.slice(0,3).join(', ')}</div>` : ''}
             </div>`).join('')}
           </div>
           <p style="font-size: 0.95rem; color: #0c4a6e; margin: 0;"><b>[${bestMatch.name} ${bestMatch.emoji}]</b>의 매력이 당신을 특징짓는 대표 기운입니다. (대표 연예인: ${bestMatch.celebrities.join(", ")})</p>
        </div>

        <!-- 점(痣) 위치별 관상 해석 섹션 -->
        <div style="margin-bottom:15px; background:linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); padding:15px; border-radius:10px; border:1px solid #a7f3d0;">
            <div style="font-weight:800; font-size:1rem; color:#065f46; margin-bottom:8px;">
              ✨ 피부와 점(痣) 분석 <span style="font-size:0.8rem; color:#059669;">(面痣 분석)</span>
            </div>
            <div style="font-size:0.9rem; color:#047857; margin-bottom:10px; line-height:1.5;">
              ${moleLead}
            </div>
            ${moleData.totalDetected > 0 ? `<div style="margin-bottom:10px;">${moleReadingsHtml}</div>` : ''}
            <div style="background:#ecfdf5; padding:10px; border-radius:8px; border-left:3px solid #10b981;">
              <div style="font-weight:700; color:#065f46; margin-bottom:3px; font-size:0.9rem;">💎 종합 평가</div>
              <p style="font-size:0.85rem; color:#047857; margin:0; line-height:1.5;">${moleData.overallVerdict}</p>
            </div>
        </div>

        <div style="margin-bottom: 15px; background: #f8fafc; padding: 12px; border-radius: 10px;">
            <div style="font-weight: 800; font-size: 0.95rem; color: #334155; margin-bottom: 6px;">참고사항 · 사진을 읽는 기준</div>
            <p style="font-size:0.9rem; color:#475569; margin:0;">사진 속 비율은 표정과 카메라 각도에 따라 달라져요. 동물상 비율은 세 후보의 점수를 나눠 표시한 값이에요. 전통 관상 풀이는 자신을 돌아보는 이야기로 가볍게 읽어 주세요.</p>
        </div>

      </div>
    `;

    return {
      primaryAnimal: bestMatch.name,
      emoji: bestMatch.emoji,
      celebrities: bestMatch.celebrities.join(", "),
      description: bestMatch.description,
      expertReportHtml: expertReportHtml,
      confidence: matchProb.toFixed(1),
      top3,
      qualityScore: qualityScore,
      scoreBreakdown: {
        geometry: Math.round(bestCandidate.geoScore || 0),
        expression: Math.round(bestCandidate.exprScore || 0),
        profileBonus: Math.round(bestCandidate.profileBonus || 0),
        qualityPenalty: Math.round(bestCandidate.qualityPenalty || 0),
        suppressionPenalty: Math.round(bestCandidate.suppressionPenalty || 0),
        total: Math.round(bestCandidate.totalScore || 0)
      },
      extractedFeatures: features
    };
  }

  // ============================================
  // 얼굴형 오행 분류 (圓/方/長/逆三角)
  // ============================================
  classifyFaceShape(features) {
    const fr = features.faceRatio;
    const chin = features.chinLength;
    const sj = features.samjung;

    let scores = { round: 0, square: 0, long: 0, triangle: 0 };

    // 원형 (土·水): 넓은 faceRatio, 짧은 턱, 균형 삼정
    if (fr >= 0.85) scores.round += 35;
    else if (fr >= 0.82) scores.round += 18;
    if (chin <= 0.32) scores.round += 20;
    else if (chin <= 0.34) scores.round += 10;
    if (Math.abs(sj.upper - sj.middle) < 0.04 && Math.abs(sj.middle - sj.lower) < 0.04) scores.round += 15;

    // 방형 (金): 중간~넓은 faceRatio, 발달된 하정
    if (fr >= 0.80 && fr <= 0.88) scores.square += 15;
    if (chin >= 0.36) scores.square += 30;
    else if (chin >= 0.34) scores.square += 18;
    if (sj.lower >= 0.36) scores.square += 15;

    // 장형 (木): 좁은 faceRatio, 긴 중정
    if (fr <= 0.77) scores.long += 40;
    else if (fr <= 0.80) scores.long += 20;
    if (sj.middle >= 0.37) scores.long += 15;
    if (chin >= 0.34) scores.long += 8;

    // 역삼각형 (火): 상정>하정, 짧은 턱, 중간 faceRatio
    if (sj.upper > sj.lower + 0.04) scores.triangle += 25;
    if (chin <= 0.30) scores.triangle += 25;
    else if (chin <= 0.32) scores.triangle += 12;
    if (fr >= 0.78 && fr <= 0.85) scores.triangle += 10;

    const types = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const topType = types[0][0];

    const info = {
      round:    { name: '원형(圓型)', element: '土·水', emoji: '🟤', desc: '원만하고 포용력 넘치는 상', fortune: '재물복·인복 풍부' },
      square:   { name: '방형(方型)', element: '金',    emoji: '🔶', desc: '의지가 강하고 실행력 뛰어난 상', fortune: '직업운·관록 왕성' },
      long:     { name: '장형(長型)', element: '木',    emoji: '🌿', desc: '지적이고 이성적인 상', fortune: '학업운·명예운 양호' },
      triangle: { name: '역삼각형(逆三角型)', element: '火', emoji: '🔺', desc: '창의적이고 감각적인 상', fortune: '예술적 재능·직관력 출중' }
    };

  return { type: topType, ...info[topType], score: types[0][1] };
  }

  /**
   * 얼굴 비율을 보통 얼굴 기준으로 다시 놓는다 — 전생 관상과 전생 궁합이 함께 쓴다.
   *
   * 🔴 이 함수가 전생 신분 편중(도장의 장인 62.5%)의 해법이다.
   * classifyFaceShape 와 삼정 우세 판정은 "절대값이 얼마인가"를 묻는데, 실제 MediaPipe 측정값은 그 대역에 있지 않다.
   *   · 하정(코끝→턱끝)이 체계적으로 가장 길다 → 삼정 생 argmax 가 사실상 항상 'lower'
   *   · chinLength(= samjung.lower 와 같은 식)가 거의 항상 0.36 을 넘고, 분류기가 그 하나의 숫자를
   *     chin·sj.lower 로 두 번 세어 방형에만 +45 를 준다
   * 축의 순서는 그대로 두고 중심만 옮기면 판정이 "절대적으로 긴가"에서 "보통 얼굴보다 긴가"로 바뀐다.
   * 기준값은 실사진 측정으로 갱신할 수 있게 여기 한 곳에만 둔다(npm run physio:measure).
   */
  centerFaceProportions(features) {
    const src = features || {};
    const usual = { faceRatio: 0.850, upper: 0.310, middle: 0.290, lower: 0.400 };
    const target = { faceRatio: 0.825, third: 1 / 3 };
    const samjung = src.samjung || usual;
    const shift = (key) => {
      const value = Number(samjung[key]);
      return Number.isFinite(value) ? target.third + (value - usual[key]) : target.third;
    };
    // 편차를 그대로 더하므로 합은 1 로 유지된다(Σ기준 = Σ목표 = 1).
    const centered = { upper: shift('upper'), middle: shift('middle'), lower: shift('lower') };
    const faceRatio = src.faceRatio == null ? NaN : Number(src.faceRatio);
    return {
      ...src,
      faceRatio: Number.isFinite(faceRatio) ? target.faceRatio + (faceRatio - usual.faceRatio) : target.faceRatio,
      chinLength: centered.lower,
      samjung: centered
    };
  }

  /**
   * 《마의상법》 권1 오관·오악·삼재삼정론, 권5 상형기색부의 부위와 시기만 풀이한다.
   * https://www.tianyashuku.com/yijing/9620/813364.html
   * https://8s8s.com/text/literature/80/18744.932414.html
   * 수치와 구간은 사진 관찰용이고, 성향과 실천 제안은 연이의 현대적 해석이다.
   * 예전 저장본처럼 측정치가 없으면 결과를 추정해 채우지 않는다.
   */
  readMayi(features) {
    const { samjung, faceRatio, noseFaceWidthRatio, eyeTailOffsetRatio, browGapRatio } = features || {};
    const { upper, middle, lower } = samjung || {};
    const thirds = [upper, middle, lower];
    if (![...thirds, faceRatio, noseFaceWidthRatio, eyeTailOffsetRatio, browGapRatio].every(Number.isFinite)
      || thirds.some(v => v <= 0 || v >= 1) || Math.abs(upper + middle + lower - 1) > 0.001
      || faceRatio <= 0 || noseFaceWidthRatio <= 0 || noseFaceWidthRatio >= 1
      || Math.abs(eyeTailOffsetRatio) >= 1 || browGapRatio <= 0) return null;

    // 157개 좌표 표본의 하위·상위 사분위수. 사진의 상대적인 폭과 높이를 설명하는 데만 사용한다.
    const band = (v, q1, q3) => v < q1 ? 0 : v > q3 ? 2 : 1;
    const brow = band(browGapRatio, 0.732, 0.806);
    const nose = band(noseFaceWidthRatio, 0.292, 0.322);
    const tail = band(eyeTailOffsetRatio, -0.071, -0.005);
    const centered = this.centerFaceProportions(features);
    const { type, name: shape } = this.classifyFaceShape(centered);
    const outline = {
      round: '둥근 윤곽에서는 양옆으로 이어지는 부드러운 선이 먼저 보여요.',
      square: '방형에 가까운 윤곽에서는 턱 쪽의 무게감이 눈에 들어와요.',
      long: '긴 윤곽에서는 이마와 코, 턱을 잇는 세로선이 또렷해요.',
      triangle: '역삼각형에 가까운 윤곽에서는 얼굴 위쪽에서 턱으로 갈수록 선이 모여요.'
    }[type];

    // 원본 비율로 수치를 보여 주고, 기준을 옮긴 값으로만 강조할 구간을 고른다.
    const { upper: u, middle: m, lower: l } = centered.samjung;
    const ordered = [u, m, l].map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
    const close = ordered[0].v - ordered[1].v < 0.01;
    const phase = close ? 3 : ordered[0].i;
    const balance = ['상정 중심', '중정 중심', '하정 중심', '두 구간 이상이 비슷한 흐름'][phase];
    const title = ['시작할 때 길이 보이는 상', '손수 다듬으며 길을 내는 상', '끝맺음에 힘이 실리는 상', '때에 맞춰 보폭을 바꾸는 상'][phase];
    const firstStep = ['한 가지에 시선을 모아', '주변의 반응과 내 뜻을 함께 살피며', '서로 다른 가능성을 펼쳐 놓고'][brow];
    const summary = `${firstStep} ${[
      '첫 방향을 정하는 데 강점이 보여요.',
      '직접 해 본 결과를 다음 선택에 반영할 때 힘이 나요.',
      '손에 남길 결과를 미리 그려 보면 마음이 한결 가벼워질 거예요.',
      '계획과 실행 사이를 오갈 때 당신만의 속도를 찾기 쉬워요.'
    ][phase]}`;
    const upperNote = u > m + 0.01 ? 0 : m > u + 0.01 ? 2 : 1;
    const lowerNote = l > m + 0.01 ? 0 : m > l + 0.01 ? 2 : 1;
    const pct = v => `${(v * 100).toFixed(1)}%`;
    const browNote = ['좁은 편이에요', '중간 범위에 들어요', '넓은 편이에요'][brow];
    const tailNote = ['뚜렷하게 올라가는 선', '완만히 올라가는 선',
      eyeTailOffsetRatio > 0.005 ? '바깥쪽으로 내려가는 선' : '수평에 가까운 선'][tail];

    return {
      title, summary, shape, balance,
      topics: [
        {
          key: 'overview', title: '선택 앞에서 마음이 움직이는 방식', place: '명궁 · 두 눈썹 사이',
          observation: `${outline} 눈썹 안쪽 끝 사이의 거리는 한쪽 눈 너비의 약 ${browGapRatio.toFixed(2)}배로, 비교한 사진들 중에서는 ${browNote}.`,
          tradition: '명궁은 두 눈썹 사이의 인당을 가리켜요. 《마의상법》에서는 이 자리를 이마와 눈썹에 이어서 살펴요.',
          reading: [
            '미간에 시선이 모이는 인상을 선택의 순간에 빗대 볼게요. 중요한 조건 하나를 빨리 알아보는 만큼, 처음 세운 기준에 마음이 오래 머물 수도 있어요.',
            '눈썹 사이에 적당한 여백이 보이는 상이에요. 내 생각과 다른 의견을 함께 살필 때 강점이 살아나요. 다만 여러 사람의 말이 다 일리 있게 들리면 결정을 미루기 쉽겠어요.',
            '미간의 여백처럼 생각을 펼칠 공간을 넉넉히 두는 모습으로 읽어요. 뜻밖의 대안을 찾는 재미가 커질수록 처음에 왜 이 일을 시작했는지 놓치기 쉬워요.'
          ][brow],
          advice: [
            '결정 전에 “이 조건이 달라져도 같은 선택을 할까?” 하고 한 번만 더 물어보세요.',
            '다른 사람에게 의견을 묻기 전에 당신이 고른 답을 적어 두세요. 마음이 움직인 이유가 더 잘 보여요.',
            '마음에 드는 선택지 두 개만 남기고, 각각 이번 주에 해 볼 수 있는 일을 하나씩 적어 보세요.'
          ][brow]
        },
        {
          key: 'work', title: '일에서 내 몫을 찾는 법', place: '관록궁 · 이마',
          observation: `이마 위쪽부터 미간까지가 세 구간을 합친 길이의 ${pct(upper)}, 미간부터 코 아래까지가 ${pct(middle)}예요. 구간별 기준에 맞춰 비교하면 ${['상정 쪽이 더 두드러져요.', '두 구간의 비중이 비슷해요.', '중정 쪽이 더 두드러져요.'][upperNote]}`,
          tradition: '관록궁은 예전의 관직과 맡은 일을 살피던 자리예요. 이마는 오악, 곧 얼굴의 다섯 산 중 남쪽 산에 해당해요.',
          reading: [
            '상정에 힘이 실리면 일이 막 시작될 때 방향을 잡는 모습으로 읽어요. 모두가 세부 일정부터 정하려 할 때, 어떤 결과를 원하는지 되묻는 사람이 되어 보세요.',
            '이마에서 코로 이어지는 흐름이 고르면 계획을 실제 일로 옮기는 역할을 떠올릴 수 있어요. 좋은 생각을 실행할 사람과 시기가 분명한 계획으로 바꿔 주는 게 당신의 몫일 수 있어요.',
            '중정이 돋보이면 직접 해 보며 막힌 곳을 찾아내는 힘에 주목해요. 누구보다 먼저 불편을 알아채고도 묵묵히 고치기만 하면 그 수고가 가려질 수 있어요.'
          ][upperNote],
          advice: [
            '다음 회의 전에 “이번에 꼭 해결할 한 가지”를 적어 보세요. 꼭 당신이 맡아야 하는 일도 함께 골라 보세요.',
            '다음에 일을 넘길 때는 “여기까지 해 봤고 이 부분을 같이 정하고 싶어요”라고 말해 보세요.',
            '이번 주에 손본 일 하나를 골라, 바꾸기 전과 후가 어떻게 달라졌는지 두 줄로 공유해 보세요.'
          ][upperNote]
        },
        {
          key: 'money', title: '돈을 쓰고 남기는 기준', place: '재백궁 · 코와 콧방울',
          observation: `양 콧방울 사이의 너비는 얼굴 폭의 약 ${pct(noseFaceWidthRatio)}로 ${['좁은 편이에요.', '중간 범위에 들어요.', '넓은 편이에요.'][nose]} 중정과 하정을 보정해 견주면 ${['턱 쪽에 무게가 실려요.', '두 구간이 비슷해요.', '코 쪽이 더 도드라져요.'][lowerNote]}`,
          tradition: '재백궁에서 살피는 자리 중 하나가 준두, 곧 코끝이에요. 오악에서는 코를 가운데 산으로 보고 양쪽 광대와 어울리는지도 살펴요.',
          reading: [
            '폭이 좁게 모이는 모습에서 한 곳에 집중해 쓰는 방식을 떠올려요. 작은 지출을 꼼꼼히 챙기면서도 유독 좋아하는 취미 앞에서만 기준이 느슨해지곤 하죠.',
            '코가 얼굴 가운데 자연스럽게 자리한 모습에서 쓰는 즐거움과 남기는 보람을 함께 생각해 봐요. 평소 지출은 잘 맞아도 약속이 몰리는 달에는 균형이 흔들릴 수 있어요.',
            '넓게 펼쳐진 선은 사람과 경험에 넉넉히 쓰는 장면에 빗댈 수 있어요. 함께하는 자리가 즐거워 내 몫을 넘겨 맡는 일도 있는지 돌아보세요.'
          ][nose],
          advice: [
            '다음 달에도 남기고 싶은 돈이나 물건을 먼저 정해 보세요. 지난달에 산 것 중 지금도 잘 쓰는 게 좋은 단서예요.',
            '다음 달 달력에 꼭 필요한 지출과 기꺼이 쓰고 싶은 지출을 나란히 표시해 보세요.',
            '오늘 눈길이 가는 물건이 있다면, 내일 다시 봐도 필요한지 한 번 더 살펴보세요.'
          ][lowerNote]
        },
        {
          key: 'love', title: '가까운 사이에서 전하는 마음', place: '부부궁 · 눈꼬리 주변',
          observation: `양쪽 눈 안팎의 높이를 평균해 보니 ${tailNote}이 보여요. 눈썹 사이 간격은 ${browNote}. 표정에 따라 눈꼬리 높이도 달라져요.`,
          tradition: '옛 관상서에서는 눈꼬리 주변을 배우자와의 인연을 살피는 자리로 보았어요. 지금은 가까운 사람과 마음을 주고받는 방식에 비춰 볼게요.',
          reading: [
            '위로 뻗는 눈매의 또렷함을 대화에 빗대면, 원하는 걸 먼저 말하는 장면이 떠올라요. 만날 날짜를 선뜻 정하는 모습이 누군가에겐 반갑고, 누군가에겐 조금 이르게 느껴지기도 해요.',
            '완만한 눈매처럼 말을 부드럽게 이어 가는 모습이에요. 서로 기분을 살피다 보면 정작 당신이 원하는 게 무엇인지는 뒤로 밀릴 수 있어요.',
            '눈끝이 편안하게 이어지는 인상에서는 상대가 말을 마칠 때까지 기다려 주는 모습을 떠올려요. 조용히 들을 때도 반가운 마음만큼은 말로 들려주면 좋아요.'
          ][tail],
          advice: [
            '답을 빨리 듣고 싶은 날엔 “오늘 결정하지 않아도 괜찮아. 넌 어떤 게 좋아?”라고 물어보세요.',
            '약속을 잡을 때 “난 산책하고 싶어. 너는 어때?”처럼 내 바람과 질문을 한 문장씩 건네 보세요.',
            '여러 가지를 제안하기 전에 “네가 먼저 연락해 줘서 기뻤어”처럼 지금 마음 하나만 먼저 전해 보세요.'
          ][brow]
        },
        {
          key: 'life', title: '초년부터 말년까지 이어지는 힘', place: '삼정 · 이마에서 턱까지',
          observation: `상정 ${pct(upper)}, 중정 ${pct(middle)}, 하정 ${pct(lower)}예요. 사진에서는 코 아래부터 턱까지가 길게 잡히기 쉬워 각 구간을 같은 방식으로 잰 기준값과 따로 비교했어요.`,
          tradition: '삼정은 얼굴을 위·가운데·아래로 나눈 세 자리예요. 상정은 초년의 배움, 중정은 중년의 활동, 하정은 말년의 생활 기반에 연결해 읽어요.',
          reading: [
            '상정이 돋보이는 상은 초년에 익힌 방식이 중년의 일에 실마리가 되고, 나중에는 누군가에게 전해 줄 경험이 되는 흐름이에요. 오래전 즐겨 하던 일을 하나 떠올려 보세요.',
            '중정이 돋보이는 상은 일찍 배운 것이 현장에서 사람을 만나며 쓰임을 찾는 흐름이에요. 중년에 거듭 풀어낸 문제가 훗날 다른 사람을 도울 지혜가 될 수 있어요.',
            '하정이 돋보이는 상에서는 배운 것을 일로 옮긴 뒤 무엇이 생활에 남는지에 주목해요. 한 번의 큰 성과보다 오랜 시간 쌓은 습관과 관계가 후반의 든든한 바탕이 될 수 있어요.',
            '두 구간 이상이 비슷하게 드러나 한 시기에만 무게를 두기 어려워요. 배운 걸 일에 쓰고, 일을 하다 알게 된 것을 다시 일상에 들이는 순환을 떠올려 보세요.'
          ][phase],
          advice: [
            '예전에 시간 가는 줄 모르고 하던 일을 이번 주 일정에 잠깐 넣어 보세요. 지금 하는 일과 닿는 점을 찾을 수 있어요.',
            '요즘 자주 받는 질문 하나에 답을 적어 두세요. 다음번엔 당신의 경험이 담긴 작은 안내서가 될 거예요.',
            '바쁜 날에도 이어 가고 싶은 습관을 하나만 고르세요. 오늘부터 지킬 수 있을 만큼 작게 시작해도 충분해요.',
            '이번 달에 새로 배운 것, 써 본 것, 계속할 것을 한 줄씩 적어 보세요. 다음에 힘을 쓸 자리가 보여요.'
          ][phase]
        }
      ]
    };
  }

  calculatePastLifePhysiognomy(result) {
    const animalName = String(result && result.primaryAnimal || '');
    const animal = this.animalDb.animals.find(a => a.name === animalName) || {};
    const features = result && result.extractedFeatures ? result.extractedFeatures : {};
    const shape = this.classifyFaceShape(features);
    const samjung = features.samjung || { upper: 0.333, middle: 0.333, lower: 0.334 };
    const dominantEntry = Object.entries(samjung).sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))[0] || ['middle'];
    const dominant = dominantEntry[0] || 'middle';
    const dominantText = {
      upper: '하늘의 뜻과 명예를 먼저 좇던 전생의 흔적',
      middle: '사람과 사람 사이의 신뢰를 업으로 삼던 전생의 흔적',
      lower: '현실을 일구고 재물을 지키던 전생의 흔적'
    }[dominant];

    const profiles = {
      dog: ['마을을 지키던 충직한 수호자', '한 번 맺은 인연을 끝까지 책임지는 서약의 업', '이번 생에서는 마음을 다 주기 전에 자신의 경계를 먼저 세워야 합니다.'],
      cat: ['달빛 아래 기록을 남기던 은둔의 예술가', '혼자 있을 때 더욱 선명해지는 감각의 업', '이번 생에서는 독립성과 친밀함을 동시에 허락하는 법을 배워야 합니다.'],
      fox: ['왕실의 비밀을 읽던 책략가', '말과 눈빛으로 흐름을 바꾸던 지혜의 업', '이번 생에서는 설득보다 진심을 먼저 드러낼 때 운이 열립니다.'],
      deer: ['숲의 제단을 돌보던 치유자', '상처 입은 사람을 조용히 품던 연민의 업', '이번 생에서는 남을 살피는 만큼 자신의 소망도 귀하게 대해야 합니다.'],
      rabbit: ['봄의 정원을 가꾸던 길상 전령', '부드러운 태도로 닫힌 마음을 여는 화합의 업', '이번 생에서는 망설임보다 선택의 속도를 조금 더 믿어야 합니다.'],
      tiger: ['변방을 지키던 장수', '두려움 앞에서 물러서지 않던 결단의 업', '이번 생에서는 강함을 증명하기보다 필요한 순간에만 꺼내는 절제가 복입니다.'],
      lion: ['태양 신전의 지도자', '사람들을 한 방향으로 모으던 위엄의 업', '이번 생에서는 인정 욕구를 사명감으로 바꿀 때 큰 문이 열립니다.'],
      bear: ['겨울 창고를 지키던 큰 살림꾼', '느리지만 무너지지 않는 축적의 업', '이번 생에서는 익숙한 안전지대 밖에서도 자신의 무게를 믿어야 합니다.'],
      eagle: ['높은 탑에서 별을 읽던 감시자', '멀리 보고 정확히 판단하던 통찰의 업', '이번 생에서는 날카로운 판단 뒤에 따뜻한 언어를 더해야 합니다.'],
      snake: ['비밀 의식을 전하던 약초술사', '보이지 않는 흐름을 읽는 직감의 업', '이번 생에서는 의심을 통찰로, 집착을 집중력으로 바꾸는 것이 과제입니다.'],
      wolf: ['밤길의 동료를 이끌던 순례대장', '외로움 속에서도 의리를 지키던 결속의 업', '이번 생에서는 혼자 버티는 습관을 내려놓고 도움을 받아야 합니다.']
    };
    const fallback = ['오래된 문양을 해석하던 운명의 관찰자', '사람의 표정 너머 흐름을 읽던 직관의 업', '이번 생에서는 타고난 감각을 현실의 선택으로 옮길 때 복이 깊어집니다.'];
    const profile = profiles[animal.id] || fallback;

    return {
      title: `${shape.name} ${animalName || '관상'}에 남은 전생의 문장`,
      archetype: profile[0],
      pastKarma: profile[1],
      currentTask: profile[2],
      faceSeal: `${shape.element} 기운의 ${shape.desc}`,
      dominantText,
      relationEcho: '오래된 인연은 처음부터 편안하거나 이상하게 신경 쓰이는 방식으로 다가옵니다. 서두르지 말고 반복되는 감정의 결을 살피세요.',
      wealthEcho: '전생의 재물 감각은 한 번에 크게 얻는 운보다 꾸준히 지키고 키우는 운으로 이어집니다.',
      talisman: `${animal.emoji || '✦'} ${animalName || '운명'}의 표정을 부드럽게 열 때, 이번 생의 길도 함께 밝아집니다.`
    };
  }

  /**
   * 전생 궁합 — 점수마다 어느 얼굴 자리에서 몇 점이 움직였는지 reasons 로 남긴다(value = base + 합).
   *   전생 끌림 = 얼굴 오행의 생극 + 눈매의 음양 / 업장 부채 = 얼굴 오행의 극 + 인당의 너비
   *   말투 궁합 = 두 입매 / 현실 궁합 = 두 코 + 하정 / 재회 자력 = 삼정을 겹친 균형 + 인당
   * 얼굴형과 삼정은 보통 얼굴과 견준 값(centerFaceProportions)으로 본다. 전생 관상 화면의 신분과 같은 판정이다.
   * 점수 폭과 등급 칸은 실제 얼굴 157개에서 뽑은 1,000쌍으로 맞췄다.
   */
  calculatePastLifeCompatibility(result1, result2) {
    const name = (result, fallback) => String((result && result.primaryAnimal) || fallback);
    const animal1 = name(result1, '첫 번째 얼굴');
    const animal2 = name(result2, '두 번째 얼굴');
    const emoji1 = String((result1 && result1.emoji) || '✦');
    const emoji2 = String((result2 && result2.emoji) || '✦');
    const feat1 = (result1 && result1.extractedFeatures) || {};
    const feat2 = (result2 && result2.extractedFeatures) || {};
    const centered1 = this.centerFaceProportions(feat1);
    const centered2 = this.centerFaceProportions(feat2);
    const samjung1 = centered1.samjung;
    const samjung2 = centered2.samjung;
    const shape1 = this.classifyFaceShape(centered1);
    const shape2 = this.classifyFaceShape(centered2);
    const num = (features, key, middle) => (features[key] != null && Number.isFinite(Number(features[key])) ? Number(features[key]) : middle);
    const clamp = (value, low, high) => Math.round(Math.max(low, Math.min(high, value)));
    const longest = (samjung) => ['upper', 'middle', 'lower'].reduce((top, key) => (samjung[key] > samjung[top] ? key : top), 'middle');
    const dom1 = longest(samjung1);
    const dom2 = longest(samjung2);
    const DOM = {
      upper: { part: '이마 쪽 상정', and: '먼 앞날을 먼저 그리고', ends: '먼 앞날을 먼저 그립니다', again: '떨어져 지내도 함께 그린 앞날 앞에서 다시 만납니다' },
      middle: { part: '눈썹에서 코끝까지의 중정', and: '곁의 사람을 먼저 살피고', ends: '곁의 사람을 먼저 살핍니다', again: '떨어져 지내도 서로의 안부에서 다시 이어집니다' },
      lower: { part: '코끝에서 턱까지의 하정', and: '오늘의 살림을 먼저 챙기고', ends: '오늘의 살림을 먼저 챙깁니다', again: '떨어져 지내도 함께 지내던 자리로 돌아옵니다' }
    };

    // 얼굴 오행의 생극. 원형은 토와 수를 함께 지니므로 두 기운을 모두 본다.
    const elements1 = shape1.element.split('·');
    const elements2 = shape2.element.split('·');
    const FEEDS = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
    const CURBS = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
    const joins = (map, from, to) => from.some((one) => to.includes(map[one]));
    const same = shape1.type === shape2.type;
    const gives = !same && joins(FEEDS, elements1, elements2);
    const takes = !same && joins(FEEDS, elements2, elements1);
    const curbs = !same && joins(CURBS, elements1, elements2);
    const flow = same ? 'same' : gives && !takes ? 'gives' : takes && !gives ? 'takes' : gives ? 'both' : curbs ? 'curbs' : 'curbed';
    // 오행 이름은 우리말로 읽고 그 받침에 조사를 맞춘다.
    const SPOKEN = { 木: ['나무(木)', false], 火: ['불(火)', true], 金: ['쇠(金)', false], '土·水': ['흙과 물(土·水)', true] };
    const spoken = (shape) => SPOKEN[shape.element] || [shape.element, false];
    const [word1, closed1] = spoken(shape1);
    const [word2, closed2] = spoken(shape2);
    const pair = word1 + (closed1 ? '과 ' : '와 ') + word2;
    const pairMeets = pair + (closed2 ? '이' : '가') + ' 만나면';
    const FLOW = {
      same: { bond: 10, debt: 2, type: ['같은 문을 지키던 동료', '거울처럼 닮은 인연'], text: '두 얼굴이 같은 ' + word1 + ' 기운입니다. 전생에 같은 일을 나눠 하던 사이라 첫날부터 말이 통합니다.', clash: '닮은 만큼 물러설 줄 모르는 순간도 닮았습니다. 말다툼이 시작되면 먼저 멈추는 사람을 미리 정해 두면 도움이 됩니다.' },
      gives: { bond: 20, debt: -10, type: ['길을 내주던 스승의 인연', '서로의 이름을 기억한 인연'], text: pairMeets + ' 당신의 기운이 상대를 살립니다. 전생에 당신이 먼저 손을 내밀었고, 그 손을 상대가 기억하고 있습니다.', clash: '당신이 먼저 주고 먼저 지칩니다. 받고 싶은 것을 한 가지씩 말하면 도움이 됩니다.' },
      takes: { bond: 18, debt: -4, type: ['빚을 갚으러 돌아온 인연', '등불을 들어 주던 인연'], text: pairMeets + ' 상대의 기운이 당신을 살립니다. 전생에 받은 도움을 이번에는 당신이 돌려주러 왔습니다.', clash: '받는 일이 익숙해지면 고마움이 말이 되지 못합니다. 고마운 일을 그날 바로 말하면 도움이 됩니다.' },
      both: { bond: 16, debt: 0, type: ['다시 만난 서약의 짝', '번갈아 길을 열던 인연'], text: pair + (closed2 ? '은' : '는') + ' 서로를 번갈아 살립니다. 한 생은 당신이, 한 생은 상대가 앞에 섰던 사이입니다.', clash: '둘 다 앞에 서려 할 때 걸음이 엉킵니다. 일마다 앞장설 사람을 정하면 도움이 됩니다.' },
      curbs: { bond: -8, debt: 20, type: ['업장을 정리하러 온 인연', '고삐를 쥐었던 인연'], text: pairMeets + ' 당신의 기운이 상대를 누릅니다. 전생에 당신이 정하고 상대가 따랐던 자리의 흔적입니다.', clash: '당신의 바른말이 상대에게는 명령으로 들립니다. 결론보다 이유를 먼저 말하면 도움이 됩니다.' },
      curbed: { bond: -8, debt: 18, type: ['서로를 깨우는 시험의 인연', '갚을 말이 남은 인연'], text: pairMeets + ' 상대의 기운이 당신을 조입니다. 전생에 삼켰던 말이 이번 생의 긴장으로 남았습니다.', clash: '참다가 한꺼번에 터뜨리기 쉽습니다. 불편한 일을 그 주 안에 하나씩 꺼내면 도움이 됩니다.' }
    }[flow];
    const relationType = FLOW.type[dom1 === dom2 ? 1 : 0];

    // 두 얼굴이 다를 때는 누가 어느 쪽인지 이름을 붙인다.
    const [me, you] = [{ of: '당신의', is: '당신은', who: '당신이' }, { of: '상대의', is: '상대는', who: '상대가' }];
    const split = (first) => (first ? [me, you] : [you, me]);

    // 눈매의 음양: 올라간 눈과 내려온 눈이 만나면 서로 당긴다.
    const eye = (features) => { const slant = num(features, 'eyeSlant', -0.5); return slant <= -1.5 ? 'up' : slant >= 0.5 ? 'down' : 'level'; };
    const eyes = [eye(feat1), eye(feat2)].sort().join(':');
    const [raised, other] = split(eye(feat1) === 'up');
    const [level, moved] = split(eye(feat1) === 'level');
    const [eyePoint, eyeText] = {
      'down:up': [20, raised.of + ' 올라간 눈꼬리와 ' + other.of + ' 내려온 눈꼬리가 마주 봅니다. 음과 양이 맞물려 첫눈에 서로를 알아봅니다.'],
      'level:up': [8, level.of + ' 수평한 눈매가 ' + moved.of + ' 앞서 나가는 기세를 고르게 받아 줍니다. 볼수록 편해지는 끌림입니다.'],
      'down:level': [8, level.of + ' 수평한 눈매가 ' + moved.of + ' 여린 마음을 고르게 받쳐 줍니다. 조용히 깊어지는 끌림입니다.'],
      'up:up': [0, '두 사람 모두 눈꼬리가 올라가 있습니다. 같은 것을 동시에 알아보고 같은 순간에 먼저 나섭니다.'],
      'level:level': [2, '두 사람 모두 눈매가 수평합니다. 서두르지 않는 눈빛이 닮아 오래 볼수록 깊어집니다.'],
      'down:down': [0, '두 사람 모두 눈꼬리가 내려와 있습니다. 서로를 먼저 살피느라 속마음을 늦게 꺼냅니다. 반가운 날 반갑다고 바로 말하면 도움이 됩니다.']
    }[eyes];

    // 인당(미간)의 너비: 넓을수록 풀고 넘기고, 좁을수록 오래 쥔다.
    const isWide = (features) => num(features, 'eyeDistRatio', 1.1) >= 1.1;
    const wide = [feat1, feat2].filter(isWide).length;
    const [open, holding] = split(isWide(feat1));
    const browDebt = [16, 4, -12][wide];
    const browText = ['두 사람 모두 인당이 좁아 서운함을 오래 쥡니다. 서운한 일은 사흘 안에 꺼내면 도움이 됩니다.', open.is + ' 인당이 넓어 금방 풀고, ' + holding.is + ' 인당이 좁아 오래 기억합니다.', '두 사람 모두 인당이 넓어 묵은 감정을 잘 흘려보냅니다.'][wide];

    // 입매: 입꼬리와 입의 크기
    const lifts = (features) => num(features, 'mouthCurve', 0) >= 0.002;
    const droops = (features) => num(features, 'mouthCurve', 0) <= -0.002;
    const lift = [feat1, feat2].filter(lifts).length;
    const droop = [feat1, feat2].filter(droops).length;
    const mouthGap = num(feat1, 'mouthRatio', 1.36) - num(feat2, 'mouthRatio', 1.36);
    const alike = Math.abs(mouthGap) <= 0.12;
    const [smiling, quiet] = split(lifts(feat1));
    const [talker, listener] = split(mouthGap > 0);
    const mouthText = (lift === 2 ? '두 사람 모두 입꼬리가 올라가 있어 말이 둥글게 오갑니다. '
      : lift && droop ? smiling.is + ' 웃으며 말을 꺼내고, ' + quiet.is + ' 할 말을 안으로 삼킵니다. '
        : lift ? smiling.of + ' 올라간 입꼬리가 ' + quiet.of + ' 무거운 말끝을 풀어 줍니다. '
          : droop === 2 ? '두 사람 모두 입꼬리가 아래로 닫혀 할 말을 안으로 삼킵니다. '
            : droop ? split(droops(feat1))[0].is + ' 입꼬리가 아래로 닫혀 할 말을 안으로 삼킵니다. ' : '두 입매가 가지런해 말의 무게를 압니다. ')
      + (alike ? '입의 크기도 비슷해 말하는 양이 맞습니다.' : talker.is + ' 말로 풀고 ' + listener.is + ' 침묵으로 푸니, 답을 기다리는 시간을 정해 두면 도움이 됩니다.');

    // 코(재백)와 하정(지각): 살림과 끈기의 자리
    const isFull = (features) => num(features, 'noseWidthRatio', 0.93) >= 0.93;
    const fullNose = [feat1, feat2].filter(isFull).length;
    const [keeper, guide] = split(isFull(feat1));
    const nosePoint = [0, 16, 10][fullNose];
    const basePoint = clamp(((samjung1.lower + samjung2.lower) / 2 - 1 / 3) * 300, -12, 12);
    const homeText = ['두 사람 모두 코가 갸름해 돈보다 뜻을 먼저 봅니다. 매달 모을 금액을 정해 두면 도움이 됩니다.', keeper.of + ' 두툼한 코가 살림을 지키고, ' + guide.of + ' 갸름한 코가 방향을 잡습니다.', '두 사람 모두 코가 두툼해 쥔 것을 지키는 힘이 셉니다. 큰돈은 각자 맡을 몫을 나누면 도움이 됩니다.'][fullNose]
      + (basePoint >= 4 ? ' 턱 쪽 하정도 든든해 함께 사는 날이 길수록 자리가 단단해집니다.' : basePoint <= -4 ? ' 턱 쪽 하정은 짧은 편이라, 저녁마다 그날 쓴 돈을 함께 적으면 도움이 됩니다.' : '');

    // 두 얼굴의 삼정을 겹쳐 한 얼굴로 보았을 때의 균형
    const uneven = ['upper', 'middle', 'lower'].reduce((sum, key) => sum + Math.abs((samjung1[key] + samjung2[key]) / 2 - 1 / 3), 0);
    const samjungPoint = clamp(32 - uneven * 500, -14, 30);
    const samjungText = dom1 === dom2
      ? '두 사람 모두 보통 얼굴보다 ' + DOM[dom1].part + '이 길어 ' + DOM[dom1].ends + '. 마음 쓰는 곳이 같으니 ' + DOM[dom1].again + '.'
      : '당신은 ' + DOM[dom1].part + '이 길어 ' + DOM[dom1].and + ', 상대는 ' + DOM[dom2].part + '이 길어 ' + DOM[dom2].ends + '. 서로 비어 있는 자리를 채우는 사이입니다.';

    const metric = (label, base, text, reasons) => ({ label, base, text, reasons, value: clamp(reasons.reduce((sum, [, point]) => sum + point, base), 5, 97) });
    const metrics = [
      metric('전생 끌림', 50, eyeText, [['얼굴 오행 ' + pair, FLOW.bond], ['눈매의 음양', eyePoint]]),
      metric('업장 부채', 50, browText, [['얼굴 오행 ' + pair, FLOW.debt], ['인당의 너비', browDebt]]),
      metric('말투 궁합', 50, mouthText, [['입꼬리', lift * 12 - droop * 12], ['입의 크기', alike ? 12 : -4]]),
      metric('현실 궁합', 50, homeText, [['코의 너비', nosePoint], ['턱 쪽 하정', basePoint]]),
      metric('재회 자력', 50, samjungText, [['삼정을 겹친 균형', samjungPoint], ['인당의 너비', Math.round(-browDebt / 2)]])
    ];
    // 업장 부채는 무거울수록 깎는다.
    const score = Math.round((metrics[0].value + (100 - metrics[1].value) + metrics[2].value + metrics[3].value + metrics[4].value) / 5);
    const grade = score >= 67 ? '운명 재회' : score >= 60 ? '깊은 카르마' : score >= 52 ? '이어지는 인연' : '풀어낼 인연';
    const mission = {
      same: '닮은 두 사람이 서로 다른 일을 하나씩 맡는 것',
      gives: '당신이 준 만큼 받을 자리를 만드는 것',
      takes: '받은 도움을 이번에는 먼저 갚는 것',
      both: '번갈아 앞에 서는 약속을 지키는 것',
      curbs: '정해 주던 자리에서 내려와 물어보는 것',
      curbed: '삼켰던 말을 제때 꺼내는 것'
    }[flow];

    return {
      score,
      grade,
      relationType,
      title: emoji1 + ' ' + animal1 + ' × ' + emoji2 + ' ' + animal2,
      subtitle: shape1.name + '과 ' + shape2.name + ', ' + relationType,
      summary: FLOW.text,
      sections: [
        { title: '첫눈에 끌리는 이유', body: eyeText },
        { title: '서운함이 남는 자리', body: browText },
        { title: '말이 오가는 길', body: mouthText },
        { title: '함께 사는 살림', body: homeText },
        { title: '다시 이어지는 힘', body: samjungText }
      ],
      metrics,
      practice: [
        { period: '이번 주', action: {
          same: '다음 다툼에서 먼저 멈출 사람을 정해 두 사람 모두 휴대폰에 적으십시오.',
          gives: '상대에게 바라는 것 하나를 골라 부탁의 말로 전하십시오.',
          takes: '받은 도움 하나를 골라 같은 크기로 돌려주십시오.',
          both: '이번 주에 함께할 일을 둘로 나눠 앞장설 사람을 하나씩 정하십시오.',
          curbs: '정해 놓고 알려 주던 일 하나를 상대에게 먼저 물어보십시오.',
          curbed: '삼켜 둔 말 하나를 짧은 글로 적어 건네십시오.'
        }[flow], why: '얼굴 오행 ' + pair },
        { period: '이번 달', action: ['서운한 일을 적어 두고 한 달에 한 번 함께 읽고 지우십시오.', '금방 푸는 ' + open.who + ' 먼저 말을 걸고, 오래 쥐는 ' + holding.who + ' 이야기할 날짜를 정하십시오.', '풀린 일은 다시 꺼내지 않기로 약속하십시오.'][wide], why: '인당의 너비' },
        { period: '석 달', action: dom1 === dom2 ? '두 사람이 함께 쉬는 날을 달마다 하루씩 정하십시오.' : '서로 잘하는 때에 맞춰 할 일을 나누십시오.', why: '삼정의 균형' }
      ],
      closing: '두 사람의 과제는 ' + mission + '입니다. ' + FLOW.clash
    };
  }

  // ============================================
  // 관상 궁합 분석 (두 사람의 분석 결과를 받아 궁합 산출)
  // ============================================
  calculateCompatibility(result1, result2) {
    const animal1 = result1.primaryAnimal;
    const animal2 = result2.primaryAnimal;
    const emoji1 = result1.emoji;
    const emoji2 = result2.emoji;
    const id1 = (this.animalDb.animals.find(a => a.name === animal1) || {}).id || '';
    const id2 = (this.animalDb.animals.find(a => a.name === animal2) || {}).id || '';

    // 방어적 null 체크
    const feat1 = result1.extractedFeatures || {};
    const feat2 = result2.extractedFeatures || {};
    if (!feat1.samjung) feat1.samjung = { upper: 0.333, middle: 0.333, lower: 0.334 };
    if (!feat2.samjung) feat2.samjung = { upper: 0.333, middle: 0.333, lower: 0.334 };
    if (feat1.faceRatio === undefined) feat1.faceRatio = 0.82;
    if (feat2.faceRatio === undefined) feat2.faceRatio = 0.82;
    if (feat1.chinLength === undefined) feat1.chinLength = 0.33;
    if (feat2.chinLength === undefined) feat2.chinLength = 0.33;
    if (feat1.eyeToFaceRatio === undefined) feat1.eyeToFaceRatio = 0.65;
    if (feat2.eyeToFaceRatio === undefined) feat2.eyeToFaceRatio = 0.65;

    // ── 동물상 궁합 매트릭스 (상생/상극/보통) ──
    const compatMap = {
      // 최상 궁합 (95+)
      'dog-cat': { score: 96, type: '천생연분', desc: '순하고 다정한 강아지상과 도도하고 독립적인 고양이상은 서로의 빈자리를 완벽하게 메워주는 최고의 짝입니다. 강아지상의 따뜻한 애정이 고양이상의 마음을 녹이고, 고양이상의 쿨함이 강아지상에게 적절한 공간을 만들어줍니다.' },
      'dog-rabbit': { score: 97, type: '천생연분', desc: '두 사람 모두 순하고 애정이 넘치는 관상으로, 만나는 순간부터 마치 오래된 연인처럼 자연스럽게 어울립니다. 서로를 향한 헌신과 따뜻한 배려가 끊이지 않아 영원한 사랑을 약속하는 궁합입니다.' },
      'tiger-deer': { score: 95, type: '천생연분', desc: '호랑이상의 강렬한 카리스마가 사슴상의 순수하고 우아한 내면을 보호하며, 사슴상의 고결한 품성이 호랑이상의 거친 기운을 정화시켜 줍니다. 가장 이상적인 음양 조화의 궁합입니다.' },
      'bear-rabbit': { score: 95, type: '천생연분', desc: '듬직하고 묵직한 곰상이 활발하고 귀여운 토끼상을 감싸 안아 최강의 안정감을 선사합니다. 토끼상의 밝은 에너지가 곰상의 무뚝뚝함을 녹여 서로가 없으면 안 되는 궁합입니다.' },
      'wolf-deer': { score: 95, type: '천생연분', desc: '차갑고 의리 있는 늑대상과 순수하고 맑은 사슴상의 만남은 소설 속 같은 드라마틱한 사랑입니다. 늑대상이 사슴상을 세상 누구보다 지켜주고 사슴상이 늑대상의 상처를 치유해주는 운명적 궁합입니다.' },
      'lion-hamster': { score: 93, type: '천생연분', desc: '위엄 넘치는 사자상이 귀엽고 부지런한 햄스터상을 사랑스럽게 보호하며, 햄스터상의 활력이 사자상에게 무한한 활력을 제공합니다. 권력과 사랑이 동시에 꽃피는 궁합입니다.' },

      // 좋은 궁합 (80-94)
      'fox-rabbit': { score: 90, type: '상생궁합', desc: '영리한 여우상이 순수한 토끼상을 이끌어주며, 토끼상의 진심이 여우상의 변덕을 잡아줍니다. 서로의 부족한 점을 채워주는 이상적인 파트너십입니다.' },
      'dog-bear': { score: 88, type: '상생궁합', desc: '다정한 강아지상과 듬직한 곰상은 따뜻하고 안정적인 가정을 꾸리기에 최적의 궁합입니다. 둘 다 진심을 담아 사람을 대하는 성향이라 신뢰가 매우 깊습니다.' },
      'cat-fox': { score: 87, type: '상생궁합', desc: '도도한 고양이상과 영리한 여우상은 세련되고 감각적인 커플입니다. 서로의 독립성을 인정하면서도 묘한 끌림으로 강하게 연결되어 있습니다.' },
      'tiger-lion': { score: 86, type: '상생궁합', desc: '두 맹수의 만남! 서로의 카리스마를 존중하면서 거대한 시너지를 만들어냅니다. 권력과 성공을 함께 쥐는 최강의 파워커플 궁합입니다.' },
      'otter-dog': { score: 89, type: '상생궁합', desc: '사교적인 수달상과 다정한 강아지상은 함께 있으면 웃음이 끊이지 않는 최고의 짝입니다. 서로를 편안하게 해주며 오래 갈수록 깊어지는 궁합입니다.' },
      'hamster-rabbit': { score: 91, type: '상생궁합', desc: '귀여움의 대결! 두 사람의 밝고 긍정적인 에너지가 만나면 주변까지 행복하게 만드는 힐링 커플이 됩니다.' },
      'eagle-snake': { score: 85, type: '상생궁합', desc: '날카로운 통찰력의 독수리상과 치밀한 전략가 뱀상의 만남은 비즈니스 파트너로도 최강이며, 서로의 야망을 이해하고 밀어주는 궁합입니다.' },
      'koala-alpaca': { score: 87, type: '상생궁합', desc: '느긋하고 사려 깊은 코알라상과 온화하고 신념 있는 알파카상은 잔잔하지만 깊은 사랑을 나누는 궁합입니다. 서로에게 가장 편안한 안식처가 됩니다.' },
      'monkey-sparrow': { score: 88, type: '상생궁합', desc: '재주 많은 원숭이상과 명랑한 참새상의 만남은 활기차고 즐거운 관계를 만듭니다. 서로의 다재다능함이 시너지를 이루어 어떤 상황에서도 웃음을 잃지 않습니다.' },
      'horse-dog': { score: 85, type: '상생궁합', desc: '활달한 말상과 충직한 강아지상은 함께 여행하고 모험을 즐기며 깊은 유대를 형성합니다. 서로의 자유를 존중하면서도 끈끈한 정으로 이어진 궁합입니다.' },

      // 보통 궁합 (65-79)
      'cat-cat': { score: 72, type: '동류궁합', desc: '두 고양이상의 만남은 서로의 독립성을 극도로 존중하지만, 때로는 서로 관심을 표현하지 않아 냉전에 빠지기 쉽습니다. 먼저 다가가는 용기가 필요합니다.' },
      'tiger-tiger': { score: 68, type: '동류궁합', desc: '두 호랑이의 만남은 강렬하지만 주도권 다툼이 잦을 수 있습니다. 서로 양보하는 미덕을 배우면 천하무적의 커플이 됩니다.' },
      'fox-fox': { score: 70, type: '동류궁합', desc: '두 여우상은 서로의 속내를 너무 잘 알기에 밀당이 끝없이 이어집니다. 진심을 솔직하게 표현하면 최고의 전략적 파트너가 됩니다.' },
      'snake-wolf': { score: 73, type: '팽팽궁합', desc: '뱀상의 치밀함과 늑대상의 의리가 만나면 강렬한 긴장감 속에서도 묘한 끌림이 있습니다. 서로를 완전히 신뢰하기까지 시간이 걸리지만, 한 번 인정하면 평생입니다.' },
      'dinosaur-bear': { score: 75, type: '보통궁합', desc: '공룡상의 거친 매력과 곰상의 포근함이 어울리며, 서로 다른 방식으로 상대를 보호하려는 마음이 통합니다.' },
      'horse-eagle': { score: 74, type: '보통궁합', desc: '활동적인 말상과 날카로운 독수리상은 각자의 방식으로 세상을 누비며, 서로의 자유를 존중하는 관계를 형성합니다.' },

      // 상극 궁합 (50-64)
      'cat-dog': { score: 96, type: '천생연분', desc: '순하고 다정한 강아지상과 도도하고 독립적인 고양이상은 서로의 빈자리를 완벽하게 메워주는 최고의 짝입니다.' }, // mirror
      'tiger-rabbit': { score: 58, type: '상극궁합', desc: '호랑이상의 강렬한 기세가 여린 토끼상을 압도하기 쉽습니다. 호랑이상이 부드러움을 배우고, 토끼상이 용기를 내면 의외의 좋은 궁합으로 발전할 수 있습니다.' },
      'snake-rabbit': { score: 55, type: '상극궁합', desc: '뱀상의 치명적 매력과 토끼상의 순수함은 극과 극의 만남입니다. 초반의 강렬한 끌림 뒤에 서로의 가치관 차이를 극복해야 하는 시련이 옵니다.' },
      'eagle-sparrow': { score: 52, type: '상극궁합', desc: '독수리상의 날카로운 기운이 참새상의 밝은 에너지를 위축시킬 수 있습니다. 서로의 세계를 이해하려는 노력이 절실히 필요한 궁합입니다.' },
      'crocodile-hamster': { score: 50, type: '상극궁합', desc: '악어상의 냉철함과 햄스터상의 귀여움은 물과 기름처럼 섞이기 어렵습니다. 그러나 악어상이 마음을 열면 햄스터상이 최고의 활력소가 됩니다.' },
    };

    // 궁합 키 생성 (양방향 검색)
    let compKey = `${id1}-${id2}`;
    let compData = compatMap[compKey];
    if (!compData) {
      compKey = `${id2}-${id1}`;
      compData = compatMap[compKey];
    }

    // 매트릭스에 없는 경우 기본 궁합 산출 (알고리즘 기반)
    if (!compData) {
      compData = this._generateDefaultCompatibility(id1, id2, result1, result2);
    }

    // ── ① 얼굴형 오행(五行) 궁합 ──
    const shape1 = this.classifyFaceShape(feat1);
    const shape2 = this.classifyFaceShape(feat2);

    const faceShapeCompatMap = {
      'round-square':    { score: 92, label: '土生金 상생', desc: '원형의 부드러운 포용력과 방형의 단단한 의지가 만나 土生金의 상생을 이룹니다. 서로의 빈자리를 완벽하게 채우는 최고의 조합입니다.' },
      'round-long':      { score: 87, label: '水生木 상생', desc: '원형의 따뜻한 감성과 장형의 이성적 사고가 水生木의 상생으로 어우러집니다. 감정과 논리의 균형이 탁월합니다.' },
      'round-triangle':  { score: 89, label: '火生土 상생', desc: '역삼각형의 날카로운 창의성을 원형의 안정감이 감싸주는 火生土의 상생입니다. 서로를 자극하면서도 편안한 관계입니다.' },
      'square-long':     { score: 64, label: '金克木 주의', desc: '방형의 원칙과 장형의 이론이 부딪히는 金克木의 기운이 있습니다. 서로의 방식을 존중하는 유연함이 필요합니다.' },
      'square-triangle': { score: 60, label: '火克金 주의', desc: '방형의 안정 추구와 역삼각형의 변화 추구가 대립하는 火克金의 기운입니다. 공통의 목표를 세우면 강력한 팀이 됩니다.' },
      'long-triangle':   { score: 84, label: '木生火 상생', desc: '장형의 깊은 사고와 역삼각형의 직관이 만나 木生火의 상생을 이룹니다. 지적이면서도 감각적인 관계입니다.' },
    };

    let faceShapeKey = `${shape1.type}-${shape2.type}`;
    let shapeCompat = faceShapeCompatMap[faceShapeKey];
    if (!shapeCompat) {
      faceShapeKey = `${shape2.type}-${shape1.type}`;
      shapeCompat = faceShapeCompatMap[faceShapeKey];
    }
    if (!shapeCompat) {
      shapeCompat = { score: 73, label: '동형 안정', desc: `같은 ${shape1.name}끼리의 만남은 편안하고 자연스럽지만, 성장과 자극이 부족할 수 있습니다. 새로운 경험을 함께 추구하면 관계가 깊어집니다.` };
    }
    const faceShapeScore = shapeCompat.score;

    // ── ② 삼정(三停) 시차 보완 궁합 ──
    const sj1 = feat1.samjung;
    const sj2 = feat2.samjung;
    const upperDiff = Math.abs(sj1.upper - sj2.upper);
    const middleDiff = Math.abs(sj1.middle - sj2.middle);
    const lowerDiff = Math.abs(sj1.lower - sj2.lower);
    const avgDiff = (upperDiff + middleDiff + lowerDiff) / 3;

    // 두 사람의 삼정 평균이 이상적 균형(0.333)에 가까운지
    const combinedUpper = (sj1.upper + sj2.upper) / 2;
    const combinedMiddle = (sj1.middle + sj2.middle) / 2;
    const combinedLower = (sj1.lower + sj2.lower) / 2;
    const balanceDeviation = Math.abs(combinedUpper - 0.333) + Math.abs(combinedMiddle - 0.333) + Math.abs(combinedLower - 0.333);

    let samjungScore = 70;
    if (avgDiff >= 0.02 && avgDiff <= 0.07) samjungScore += 18;
    else if (avgDiff < 0.02) samjungScore += 5;
    else samjungScore -= Math.min(15, (avgDiff - 0.07) * 200);
    samjungScore += Math.max(0, (0.15 - balanceDeviation) * 60);
    samjungScore = Math.max(40, Math.min(98, Math.round(samjungScore)));

    // 삼정 시기별 보완 분석 텍스트
    let samjungAnalysis = '';
    if (sj1.upper >= 0.35 && sj2.upper < 0.32) samjungAnalysis += '첫 번째 분의 초년 기운이 두 번째 분의 초년 부족을 보완합니다. ';
    else if (sj2.upper >= 0.35 && sj1.upper < 0.32) samjungAnalysis += '두 번째 분의 초년 기운이 첫 번째 분의 초년 부족을 보완합니다. ';
    else if (sj1.upper >= 0.34 && sj2.upper >= 0.34) samjungAnalysis += '두 분 모두 초년운이 강해 젊은 시절 활력이 넘칩니다. ';
    if (sj1.middle >= 0.36 && sj2.middle < 0.32) samjungAnalysis += '첫 번째 분의 중년 기운이 두 번째 분의 중년 운을 끌어올립니다. ';
    else if (sj2.middle >= 0.36 && sj1.middle < 0.32) samjungAnalysis += '두 번째 분의 중년 기운이 첫 번째 분의 중년 운을 끌어올립니다. ';
    if (sj1.lower >= 0.36 && sj2.lower < 0.32) samjungAnalysis += '첫 번째 분의 노년 복이 두 번째 분의 노후를 든든하게 받쳐줍니다.';
    else if (sj2.lower >= 0.36 && sj1.lower < 0.32) samjungAnalysis += '두 번째 분의 노년 복이 첫 번째 분의 노후를 든든하게 받쳐줍니다.';
    if (!samjungAnalysis) samjungAnalysis = '두 분의 삼정 비율이 비슷하여 인생 리듬이 안정적으로 어울립니다.';

    // ── ③ 오관(五官) 정밀 궁합 ──

    // 👁️ 눈 궁합 — 관상학적 눈매 페어링
    const slant1 = feat1.eyeSlant;
    const slant2 = feat2.eyeSlant;
    const eyeDiff = Math.abs(slant1 - slant2);
    let eyeCompat = 0;
    let eyeComment = '';
    const isSharpEye1 = slant1 < -1.5;
    const isSharpEye2 = slant2 < -1.5;
    const isGentleEye1 = slant1 > 1.0;
    const isGentleEye2 = slant2 > 1.0;

    if ((isSharpEye1 && isGentleEye2) || (isSharpEye2 && isGentleEye1)) {
      eyeCompat = 95;
      eyeComment = '날카로운 눈매와 온화한 눈매의 조합! 기운이 완벽한 음양 균형을 이룹니다.';
    } else if (isSharpEye1 && isSharpEye2) {
      eyeCompat = 58;
      eyeComment = '두 분 모두 날카로운 눈매로 강한 기운이 부딪힐 수 있습니다. 부드러운 소통으로 보완하세요.';
    } else if (isGentleEye1 && isGentleEye2) {
      eyeCompat = 80;
      eyeComment = '두 분 모두 온화한 눈매로 평화로운 관계를 형성합니다. 결단이 필요할 때 서로 밀어주세요.';
    } else if (eyeDiff >= 2 && eyeDiff <= 5) {
      eyeCompat = 88;
      eyeComment = '적당히 다른 눈매가 흥미로운 긴장과 균형을 만듭니다.';
    } else if (eyeDiff < 2) {
      eyeCompat = 75;
      eyeComment = '비슷한 눈매로 감정 파장이 자연스레 동기화됩니다.';
    } else {
      eyeCompat = Math.max(50, 88 - (eyeDiff - 5) * 8);
      eyeComment = '눈매 차이가 크지만, 서로의 시각을 통해 세계가 확장됩니다.';
    }
    // 눈 크기 보완 보너스
    const eyeRatioDiff = Math.abs(feat1.eyeToFaceRatio - feat2.eyeToFaceRatio);
    if (eyeRatioDiff >= 0.05 && eyeRatioDiff <= 0.12) eyeCompat = Math.min(98, eyeCompat + 5);

    // 👃 코 궁합 — 재물·자존심 페어링
    const nw1 = feat1.noseWidthRatio;
    const nw2 = feat2.noseWidthRatio;
    const noseDiff = Math.abs(nw1 - nw2);
    let noseCompat = 0;
    let noseComment = '';
    const isHighNose1 = nw1 <= 0.78;
    const isHighNose2 = nw2 <= 0.78;
    const isRoundNose1 = nw1 >= 0.90;
    const isRoundNose2 = nw2 >= 0.90;

    if ((isHighNose1 && isRoundNose2) || (isHighNose2 && isRoundNose1)) {
      noseCompat = 93;
      noseComment = '높은 코(리더형)와 둥근 코(조화형)의 만남! 자존심과 포용력이 균형을 이루어 재물운이 상승합니다.';
    } else if (isHighNose1 && isHighNose2) {
      noseCompat = 60;
      noseComment = '두 분 모두 자존심이 강한 코상입니다. 재물 주도권을 나누고 서로의 자율성을 인정해야 합니다.';
    } else if (isRoundNose1 && isRoundNose2) {
      noseCompat = 82;
      noseComment = '두 분 모두 넉넉한 코상으로 물질적 풍요와 인정이 넘칩니다. 함께할수록 재물이 모입니다.';
    } else {
      noseCompat = Math.max(50, Math.min(92, 88 - noseDiff * 150));
      noseComment = noseDiff <= 0.05 ? '코 폭이 비슷하여 가치관과 재물관이 잘 맞습니다.' : noseDiff <= 0.10 ? '적당한 코 차이가 재물 운용에 상보적 역할을 합니다.' : '재물 관점이 다를 수 있으니 경제적 대화를 자주 나누세요.';
    }

    // 👄 입 궁합 — 소통·가정운 페어링
    const mc1 = feat1.mouthCurve;
    const mc2 = feat2.mouthCurve;
    const mr1 = feat1.mouthRatio;
    const mr2 = feat2.mouthRatio;
    let mouthCompat = 70;
    let mouthComment = '';
    const isBigMouth1 = mr1 >= 1.4;
    const isBigMouth2 = mr2 >= 1.4;
    const isSmallMouth1 = mr1 <= 1.2;
    const isSmallMouth2 = mr2 <= 1.2;

    if ((isBigMouth1 && isSmallMouth2) || (isBigMouth2 && isSmallMouth1)) mouthCompat += 12;

    if (mc1 > 0 && mc2 > 0) {
      mouthCompat = Math.max(mouthCompat, 95);
      mouthComment = '두 분 모두 올라간 입꼬리! 가정에 웃음이 끊이지 않는 만복(萬福)의 궁합입니다.';
    } else if (mc1 > 0 || mc2 > 0) {
      mouthCompat = Math.max(mouthCompat, 82);
      mouthComment = '한 분의 올라간 입꼬리가 가정에 밝은 기운을 불어넣습니다. 웃는 입이 복을 부릅니다.';
    } else {
      mouthCompat = Math.max(mouthCompat, 58);
      mouthComment = '두 분 모두 과묵한 입상이지만 깊은 속마음은 진실합니다. 함께 웃는 연습이 운을 끌어올립니다.';
    }
    if ((isBigMouth1 && isSmallMouth2) || (isBigMouth2 && isSmallMouth1)) {
      mouthComment += ' 큰 입과 작은 입의 조합이 자연스러운 대화 균형을 만듭니다.';
    }
    mouthCompat = Math.min(98, mouthCompat);

    // 🧑 얼굴형 세부 궁합 (오행 + faceRatio 미세 보정)
    const faceRatioDiff = Math.abs(feat1.faceRatio - feat2.faceRatio);
    let faceCompat = faceShapeScore;
    if (faceRatioDiff >= 0.03 && faceRatioDiff <= 0.12) faceCompat = Math.min(98, faceCompat + 5);
    else if (faceRatioDiff > 0.15) faceCompat = Math.max(45, faceCompat - 8);

    // ── ④ 종합 궁합 산출 ──
    // 동물매트릭스 40% + 얼굴형오행 15% + 삼정보완 15% + 오관평균 30%
    const ogwanAvg = (eyeCompat + noseCompat + mouthCompat) / 3;
    const finalScore = Math.round(
      compData.score * 0.40 +
      faceShapeScore * 0.15 +
      samjungScore * 0.15 +
      ogwanAvg * 0.30
    );

    // 궁합 등급 산출
    let grade = '';
    let gradeEmoji = '';
    if (finalScore >= 90) { grade = '천생연분 💕'; gradeEmoji = '💕'; }
    else if (finalScore >= 80) { grade = '상생궁합 💛'; gradeEmoji = '💛'; }
    else if (finalScore >= 70) { grade = '무난궁합 💚'; gradeEmoji = '💚'; }
    else if (finalScore >= 60) { grade = '노력궁합 🧡'; gradeEmoji = '🧡'; }
    else { grade = '상극궁합 💔'; gradeEmoji = '💔'; }

    // 궁합 조언 생성 (오행 + 삼정 반영)
    let advice = '';
    if (finalScore >= 90) {
      advice = `두 분은 하늘이 맺어준 최고의 인연입니다! ${shape1.element}과 ${shape2.element}의 기운이 상생하며, 삼정의 흐름도 완벽히 보완됩니다. 서로를 향한 마음을 소중히 간직하세요.`;
    } else if (finalScore >= 80) {
      advice = `${shape1.name}과 ${shape2.name}의 조합이 서로의 장점을 빛나게 합니다. 작은 배려와 관심으로 더 깊은 사랑을 꽃피우세요.`;
    } else if (finalScore >= 70) {
      advice = '무난하면서도 성장 가능성이 큰 궁합입니다. 서로의 다름을 인정하고 존중하면 시간이 갈수록 더 좋아집니다. 삼정의 시차를 이용해 서로를 보완하세요.';
    } else if (finalScore >= 60) {
      advice = '서로 다른 매력이 있지만 노력이 필요한 궁합입니다. 오행의 기운이 충돌할 수 있으니, 대화와 이해로 극복하면 인생의 소중한 파트너가 됩니다.';
    } else {
      advice = '첫인상은 어렵게 느껴질 수 있지만, 관상은 심상(心相)을 이기지 못합니다. 진심을 담은 소통으로 운명도 바꿀 수 있습니다.';
    }

    // ── ⑤ 결핍과 장점 분석 ──
    // 각 사람의 관상 장점·결핍을 파악하고, 상대가 어떻게 보완하는지 분석
    const buildTraitProfile = (feat, shape, label) => {
      const strengths = [];
      const deficits = [];

      // 눈매 분석
      if (feat.eyeSlant < -1.5) {
        strengths.push({ trait: '날카로운 눈매', desc: '결단력과 추진력이 뛰어나며, 상황 판단이 빠릅니다.' });
        deficits.push({ trait: '강한 눈매', desc: '상대에게 위압감을 줄 수 있고, 감정 표현이 서툴 수 있습니다.' });
      } else if (feat.eyeSlant > 1.0) {
        strengths.push({ trait: '온화한 눈매', desc: '포용력이 크며, 사람들에게 편안한 인상을 줍니다.' });
        deficits.push({ trait: '부드러운 눈매', desc: '우유부단하거나, 단호한 결정이 필요할 때 어려움을 겪을 수 있습니다.' });
      } else {
        strengths.push({ trait: '균형 잡힌 눈매', desc: '감성과 이성의 밸런스가 좋아 대인관계가 원만합니다.' });
      }

      // 눈 크기 분석
      if (feat.eyeToFaceRatio > 0.30) {
        strengths.push({ trait: '큰 눈', desc: '감수성이 풍부하고 공감 능력이 뛰어납니다.' });
        deficits.push({ trait: '큰 눈', desc: '감정에 쉽게 흔들릴 수 있으며, 비밀 유지가 어려울 수 있습니다.' });
      } else if (feat.eyeToFaceRatio < 0.22) {
        strengths.push({ trait: '단정한 눈', desc: '집중력이 강하고 분석적 사고에 능합니다.' });
        deficits.push({ trait: '작은 눈', desc: '감정을 잘 드러내지 않아 오해를 받을 수 있습니다.' });
      }

      // 코 분석
      if (feat.noseWidthRatio <= 0.78) {
        strengths.push({ trait: '높고 날렵한 코', desc: '자존심이 강하고 리더십이 뛰어나 목표 달성 능력이 탁월합니다.' });
        deficits.push({ trait: '좁은 코', desc: '타인의 의견을 수용하기 어려울 수 있고, 고집이 셀 수 있습니다.' });
      } else if (feat.noseWidthRatio >= 0.90) {
        strengths.push({ trait: '넉넉한 코', desc: '재물운이 좋고 인정이 많아 주변 사람들을 잘 챙깁니다.' });
        deficits.push({ trait: '넓은 코', desc: '거절을 잘 못해 손해를 볼 수 있으며, 지나친 베풂이 약점이 될 수 있습니다.' });
      } else {
        strengths.push({ trait: '균형 잡힌 코', desc: '재물 관리와 대인관계 모두 안정적입니다.' });
      }

      // 입 분석
      if (feat.mouthCurve > 0) {
        strengths.push({ trait: '올라간 입꼬리', desc: '긍정적 에너지가 넘치고, 주변에 활력을 줍니다. 복을 부르는 입상입니다.' });
      } else if (feat.mouthCurve < -0.5) {
        strengths.push({ trait: '굳은 입매', desc: '신중하고 깊이 있는 사고를 하며, 쉽게 흔들리지 않는 내면의 힘이 있습니다.' });
        deficits.push({ trait: '내려간 입꼬리', desc: '불만이나 피로가 얼굴에 드러나기 쉬워, 주변에 냉소적 인상을 줄 수 있습니다.' });
      }

      if (feat.mouthRatio >= 1.4) {
        strengths.push({ trait: '큰 입', desc: '사교적이고 표현력이 뛰어나 리더형 소통가입니다.' });
      } else if (feat.mouthRatio <= 1.2) {
        strengths.push({ trait: '작은 입', desc: '섬세하고 신중한 소통 방식으로 깊은 관계를 형성합니다.' });
        deficits.push({ trait: '작은 입', desc: '속마음을 표현하지 못해 소통 단절이 올 수 있습니다.' });
      }

      // 얼굴형 분석
      if (feat.faceRatio >= 0.88) {
        strengths.push({ trait: '넓은 얼굴형', desc: '안정감과 신뢰감을 주며 책임감이 강합니다.' });
        deficits.push({ trait: '넓은 얼굴형', desc: '변화에 적응이 느릴 수 있고 고집이 강할 수 있습니다.' });
      } else if (feat.faceRatio <= 0.76) {
        strengths.push({ trait: '좁은 얼굴형', desc: '감각적이고 유연한 사고방식을 가졌습니다.' });
        deficits.push({ trait: '좁은 얼굴형', desc: '끈기가 부족하거나 집중력이 분산될 수 있습니다.' });
      }

      // 삼정 분석
      if (feat.samjung) {
        if (feat.samjung.upper >= 0.36) {
          strengths.push({ trait: '넓은 이마(상정)', desc: '초년 지혜운이 강하고 학업·아이디어에 뛰어납니다.' });
        } else if (feat.samjung.upper <= 0.28) {
          deficits.push({ trait: '좁은 이마(상정)', desc: '초년기 어려움이 있을 수 있으나, 중년 이후 빛을 발합니다.' });
        }
        if (feat.samjung.lower >= 0.36) {
          strengths.push({ trait: '발달된 턱(하정)', desc: '말년복이 풍부하고 실행력·의지력이 강합니다.' });
        } else if (feat.samjung.lower <= 0.28) {
          deficits.push({ trait: '짧은 턱(하정)', desc: '말년 안정감이 부족할 수 있으니, 노후 계획이 중요합니다.' });
        }
      }

      return { strengths, deficits, label };
    };

    const profile1 = buildTraitProfile(feat1, shape1, '첫 번째 분');
    const profile2 = buildTraitProfile(feat2, shape2, '두 번째 분');

    // 상대가 보완해주는 분석 생성
    const buildComplementAnalysis = (myProfile, partnerProfile, myLabel, partnerLabel) => {
      const complements = [];
      for (const deficit of myProfile.deficits) {
        for (const strength of partnerProfile.strengths) {
          // 같은 trait 카테고리의 반대되는 특성 매칭
          if (
            (deficit.trait.includes('눈') && strength.trait.includes('눈')) ||
            (deficit.trait.includes('코') && strength.trait.includes('코')) ||
            (deficit.trait.includes('입') && strength.trait.includes('입')) ||
            (deficit.trait.includes('얼굴') && strength.trait.includes('얼굴')) ||
            (deficit.trait.includes('이마') && strength.trait.includes('턱')) ||
            (deficit.trait.includes('턱') && strength.trait.includes('이마'))
          ) {
            complements.push({
              deficit: deficit.desc,
              complement: `${partnerLabel}의 ${strength.trait}이(가) 이를 보완합니다: ${strength.desc}`
            });
            break; // 하나만 매칭
          }
        }
      }
      // 직접 매칭이 안 된 결핍도 포함 (보완 없이)
      if (complements.length === 0 && myProfile.deficits.length > 0) {
        complements.push({
          deficit: myProfile.deficits[0].desc,
          complement: `${partnerLabel}의 전반적인 기운이 부드럽게 중화시켜 줍니다.`
        });
      }
      return complements;
    };

    const comp1to2 = buildComplementAnalysis(profile1, profile2, '첫 번째 분', '두 번째 분');
    const comp2to1 = buildComplementAnalysis(profile2, profile1, '두 번째 분', '첫 번째 분');

    // 결핍/장점 HTML 요소 생성 함수
    const renderStrengths = (profile) => profile.strengths.slice(0, 4).map(s =>
      `<div style="display:flex; align-items:flex-start; gap:6px; margin-bottom:5px;">
        <span style="color:#16a34a; font-weight:800; font-size:0.9rem; flex-shrink:0;">✦</span>
        <span style="font-size:0.82rem; color:#14532d;"><b>${s.trait}</b> — ${s.desc}</span>
      </div>`
    ).join('');

    const renderDeficits = (profile) => profile.deficits.slice(0, 3).map(d =>
      `<div style="display:flex; align-items:flex-start; gap:6px; margin-bottom:5px;">
        <span style="color:#dc2626; font-weight:800; font-size:0.9rem; flex-shrink:0;">▾</span>
        <span style="font-size:0.82rem; color:#7f1d1d;"><b>${d.trait}</b> — ${d.desc}</span>
      </div>`
    ).join('');

    const renderComplements = (comps) => comps.slice(0, 3).map(c =>
      `<div style="margin-bottom:8px; padding:8px 10px; background:rgba(255,255,255,0.6); border-radius:8px; border-left:3px solid #8b5cf6;">
        <div style="font-size:0.8rem; color:#991b1b; margin-bottom:3px;">⚠️ ${c.deficit}</div>
        <div style="font-size:0.8rem; color:#5b21b6;">→ ${c.complement}</div>
      </div>`
    ).join('');

    // 궁합 HTML 생성
    const compatHtml = `
      <div style="font-family: var(--font-body, 'Pretendard', sans-serif); color: #333; line-height: 1.6;">
        
        <!-- 궁합 메인 헤더 -->
        <div style="text-align:center; margin-bottom:20px;">
          <div style="font-size: 4rem; margin-bottom: 10px;">${emoji1} ${gradeEmoji} ${emoji2}</div>
          <div style="font-weight: 900; font-size: 1.4rem; color: #0f172a; margin-bottom: 5px;">${animal1} × ${animal2}</div>
          <div style="font-weight: 800; font-size: 1.2rem; color: #e11d48; margin-bottom: 8px;">${grade}</div>
        </div>

        <!-- 궁합 점수 게이지 -->
        <div style="margin-bottom: 20px; background: #f8fafc; padding: 18px; border-radius: 14px; border: 1px solid #e2e8f0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span style="font-weight:800; font-size:1rem; color:#0f172a;">💘 종합 궁합 점수</span>
            <span style="font-weight:900; font-size:1.5rem; color:${finalScore >= 80 ? '#e11d48' : finalScore >= 60 ? '#f59e0b' : '#64748b'};">${finalScore}점</span>
          </div>
          <div style="background:#e2e8f0; height:14px; border-radius:10px; overflow:hidden;">
            <div style="height:100%; width:${finalScore}%; background:linear-gradient(90deg, ${finalScore >= 80 ? '#f472b6, #e11d48' : finalScore >= 60 ? '#fbbf24, #f59e0b' : '#94a3b8, #64748b'}); border-radius:10px; transition: width 1.5s ease;"></div>
          </div>
        </div>

        <!-- 궁합 유형 설명 -->
        <div style="margin-bottom: 18px; background: linear-gradient(135deg, #fdf2f8, #fce7f3); padding: 18px; border-radius: 14px; border: 1px solid #fbcfe8;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #9d174d; margin-bottom: 8px;">💑 ${compData.type} 분석</div>
          <p style="font-size: 0.95rem; color: #831843; margin: 0; line-height: 1.6;">${compData.desc}</p>
        </div>

        <!-- ★ 얼굴형 오행 궁합 (신규) -->
        <div style="margin-bottom: 18px; background: linear-gradient(135deg, #fefce8, #fef9c3); padding: 18px; border-radius: 14px; border: 1px solid #fde047;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #854d0e; margin-bottom: 12px;">🔥 얼굴형 오행(五行) 궁합</div>
          <div style="display: grid; grid-template-columns: 1fr auto 1fr; gap: 8px; align-items: center; margin-bottom: 12px;">
            <div style="text-align:center; background:#fffbeb; padding:10px; border-radius:10px;">
              <div style="font-size:1.8rem;">${shape1.emoji}</div>
              <div style="font-weight:800; color:#92400e; font-size:0.9rem;">${shape1.name}</div>
              <div style="font-size:0.75rem; color:#a16207;">${shape1.element} · ${shape1.fortune}</div>
            </div>
            <div style="font-size:1.5rem; font-weight:900; color:#d97706;">⚡</div>
            <div style="text-align:center; background:#fffbeb; padding:10px; border-radius:10px;">
              <div style="font-size:1.8rem;">${shape2.emoji}</div>
              <div style="font-weight:800; color:#92400e; font-size:0.9rem;">${shape2.name}</div>
              <div style="font-size:0.75rem; color:#a16207;">${shape2.element} · ${shape2.fortune}</div>
            </div>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
            <span style="font-weight:700; color:#92400e;">${shapeCompat.label || '오행 궁합'}</span>
            <span style="font-weight:800; color:#d97706;">${faceShapeScore}점</span>
          </div>
          <div style="background:#fef3c7; height:8px; border-radius:6px; overflow:hidden; margin-bottom:6px;">
            <div style="height:100%; width:${faceShapeScore}%; background:linear-gradient(90deg,#fbbf24,#d97706); border-radius:6px;"></div>
          </div>
          <div style="font-size:0.85rem; color:#78350f; line-height:1.5;">${shapeCompat.desc}</div>
        </div>

        <!-- ★ 삼정(三停) 보완 궁합 (신규) -->
        <div style="margin-bottom: 18px; background: linear-gradient(135deg, #f0fdf4, #dcfce7); padding: 18px; border-radius: 14px; border: 1px solid #86efac;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #166534; margin-bottom: 12px;">⏳ 삼정(三停) 시차 보완 궁합</div>
          <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
            <span style="font-weight:700; color:#166534;">인생 리듬 보완도</span>
            <span style="font-weight:800; color:#16a34a;">${samjungScore}점</span>
          </div>
          <div style="background:#bbf7d0; height:8px; border-radius:6px; overflow:hidden; margin-bottom:10px;">
            <div style="height:100%; width:${samjungScore}%; background:linear-gradient(90deg,#4ade80,#16a34a); border-radius:6px;"></div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:10px;">
            <div style="background:#ecfdf5; padding:8px; border-radius:8px; text-align:center;">
              <div style="font-size:0.7rem; color:#065f46; font-weight:700;">첫 번째 분</div>
              <div style="font-size:0.72rem; color:#047857;">상정 ${Math.round(sj1.upper*100)}% · 중정 ${Math.round(sj1.middle*100)}% · 하정 ${Math.round(sj1.lower*100)}%</div>
            </div>
            <div style="background:#ecfdf5; padding:8px; border-radius:8px; text-align:center;">
              <div style="font-size:0.7rem; color:#065f46; font-weight:700;">두 번째 분</div>
              <div style="font-size:0.72rem; color:#047857;">상정 ${Math.round(sj2.upper*100)}% · 중정 ${Math.round(sj2.middle*100)}% · 하정 ${Math.round(sj2.lower*100)}%</div>
            </div>
          </div>
          <div style="font-size:0.85rem; color:#14532d; line-height:1.5;">${samjungAnalysis}</div>
          <div style="font-size:0.75rem; color:#64748b; margin-top:6px;">※ 상정(上停)=초년운, 중정(中停)=중년운, 하정(下停)=말년운</div>
        </div>

        <!-- 오관별 궁합 세부 분석 (강화) -->
        <div style="margin-bottom: 18px; background: #f0f9ff; padding: 18px; border-radius: 14px; border: 1px solid #bae6fd;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #0c4a6e; margin-bottom: 12px;">🔍 오관(五官) 정밀 궁합 분석</div>
          
          <div style="margin-bottom: 10px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="font-weight:700; color:#1e40af;">👁️ 눈 궁합 (감정·기운 교류)</span>
              <span style="font-weight:800; color:#2563eb;">${Math.round(eyeCompat)}점</span>
            </div>
            <div style="background:#dbeafe; height:8px; border-radius:6px; overflow:hidden;">
              <div style="height:100%; width:${eyeCompat}%; background:linear-gradient(90deg,#60a5fa,#2563eb); border-radius:6px;"></div>
            </div>
            <div style="font-size:0.8rem; color:#475569; margin-top:3px;">${eyeComment}</div>
          </div>

          <div style="margin-bottom: 10px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="font-weight:700; color:#7c3aed;">👃 코 궁합 (재물·자존심)</span>
              <span style="font-weight:800; color:#7c3aed;">${Math.round(noseCompat)}점</span>
            </div>
            <div style="background:#ede9fe; height:8px; border-radius:6px; overflow:hidden;">
              <div style="height:100%; width:${noseCompat}%; background:linear-gradient(90deg,#a78bfa,#7c3aed); border-radius:6px;"></div>
            </div>
            <div style="font-size:0.8rem; color:#475569; margin-top:3px;">${noseComment}</div>
          </div>

          <div style="margin-bottom: 10px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="font-weight:700; color:#db2777;">👄 입 궁합 (소통·가정운)</span>
              <span style="font-weight:800; color:#db2777;">${Math.round(mouthCompat)}점</span>
            </div>
            <div style="background:#fce7f3; height:8px; border-radius:6px; overflow:hidden;">
              <div style="height:100%; width:${mouthCompat}%; background:linear-gradient(90deg,#f472b6,#db2777); border-radius:6px;"></div>
            </div>
            <div style="font-size:0.8rem; color:#475569; margin-top:3px;">${mouthComment}</div>
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
              <span style="font-weight:700; color:#059669;">🧑 얼굴형 궁합 (오행 조화)</span>
              <span style="font-weight:800; color:#059669;">${Math.round(faceCompat)}점</span>
            </div>
            <div style="background:#d1fae5; height:8px; border-radius:6px; overflow:hidden;">
              <div style="height:100%; width:${faceCompat}%; background:linear-gradient(90deg,#34d399,#059669); border-radius:6px;"></div>
            </div>
            <div style="font-size:0.8rem; color:#475569; margin-top:3px;">${faceCompat >= 85 ? '오행이 상생하여 라이프스타일이 자연스럽게 조화됩니다.' : faceCompat >= 70 ? '오행의 기운이 무난하게 어울립니다.' : faceCompat >= 60 ? '오행 차이를 서로 맞춰가는 과정에서 성장이 옵니다.' : '오행의 충돌이 있으나, 의식적인 조율로 극복할 수 있습니다.'}</div>
          </div>
        </div>

        <!-- ★ 결핍과 장점 · 상호 보완 분석 (신규) -->
        <div style="margin-bottom: 18px; background: linear-gradient(135deg, #faf5ff, #f3e8ff); padding: 18px; border-radius: 14px; border: 1px solid #d8b4fe;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #6b21a8; margin-bottom: 14px;">🔮 결핍과 장점 · 상호 보완 분석</div>
          
          <!-- 첫 번째 분 장점 -->
          <div style="margin-bottom: 14px;">
            <div style="font-weight:800; color:#065f46; font-size:0.9rem; margin-bottom:6px;">${emoji1} 첫 번째 분의 관상 강점</div>
            <div style="background:rgba(240,253,244,0.7); padding:10px; border-radius:10px;">
              ${renderStrengths(profile1)}
            </div>
          </div>

          <!-- 첫 번째 분 결핍 -->
          ${profile1.deficits.length > 0 ? `
          <div style="margin-bottom: 14px;">
            <div style="font-weight:800; color:#991b1b; font-size:0.9rem; margin-bottom:6px;">${emoji1} 첫 번째 분의 보완 필요 영역</div>
            <div style="background:rgba(254,242,242,0.7); padding:10px; border-radius:10px;">
              ${renderDeficits(profile1)}
            </div>
          </div>` : ''}

          <!-- 두 번째 분 장점 -->
          <div style="margin-bottom: 14px;">
            <div style="font-weight:800; color:#065f46; font-size:0.9rem; margin-bottom:6px;">${emoji2} 두 번째 분의 관상 강점</div>
            <div style="background:rgba(240,253,244,0.7); padding:10px; border-radius:10px;">
              ${renderStrengths(profile2)}
            </div>
          </div>

          <!-- 두 번째 분 결핍 -->
          ${profile2.deficits.length > 0 ? `
          <div style="margin-bottom: 14px;">
            <div style="font-weight:800; color:#991b1b; font-size:0.9rem; margin-bottom:6px;">${emoji2} 두 번째 분의 보완 필요 영역</div>
            <div style="background:rgba(254,242,242,0.7); padding:10px; border-radius:10px;">
              ${renderDeficits(profile2)}
            </div>
          </div>` : ''}

          <!-- 상호 보완 관계 -->
          <div style="margin-bottom: 6px;">
            <div style="font-weight:800; color:#5b21b6; font-size:0.9rem; margin-bottom:8px;">💜 서로를 채워주는 상호 보완 관계</div>
            
            ${comp1to2.length > 0 ? `
            <div style="margin-bottom:10px;">
              <div style="font-size:0.78rem; font-weight:700; color:#7c3aed; margin-bottom:5px;">${emoji1} → ${emoji2} 보완 포인트</div>
              ${renderComplements(comp1to2)}
            </div>` : ''}

            ${comp2to1.length > 0 ? `
            <div>
              <div style="font-size:0.78rem; font-weight:700; color:#7c3aed; margin-bottom:5px;">${emoji2} → ${emoji1} 보완 포인트</div>
              ${renderComplements(comp2to1)}
            </div>` : ''}
          </div>

          <div style="font-size:0.78rem; color:#7c3aed; background:rgba(139,92,246,0.08); padding:8px 10px; border-radius:8px; margin-top:10px; line-height:1.5;">
            💡 <b>보완도 총평:</b> ${
              (comp1to2.length + comp2to1.length) >= 4 ? '두 분은 서로의 빈 곳을 절묘하게 채워주는 최고의 상보적 관계입니다! 함께할수록 각자의 약점이 사라지고 장점이 극대화됩니다.' :
              (comp1to2.length + comp2to1.length) >= 2 ? '서로의 결핍을 일부 보완해주는 좋은 관계입니다. 의식적으로 상대의 장점을 인정하면 시너지가 더욱 커집니다.' :
              '비슷한 기질을 공유하여 편안하지만, 같은 영역이 부족할 수 있습니다. 함께 성장하는 방향으로 노력하면 단단한 팀이 됩니다.'
            }
          </div>
        </div>

        <!-- 궁합 조언 -->
        <div style="margin-bottom: 15px; background: #fffbeb; padding: 18px; border-radius: 14px; border: 1px solid #fde68a;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #d97706; margin-bottom: 5px;">💝 궁합 개운 조언</div>
          <p style="font-size: 0.95rem; color: #78350f; margin: 0; line-height: 1.6;">${advice}</p>
        </div>

        <!-- 각 관상 요약 비교 -->
        <div style="margin-bottom: 15px; background: #f0fdf4; padding: 18px; border-radius: 14px; border: 1px solid #bbf7d0;">
          <div style="font-weight: 800; font-size: 1.05rem; color: #065f46; margin-bottom: 10px;">📊 두 관상 비교 요약</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <div style="text-align:center; background:#ecfdf5; padding:12px; border-radius:10px;">
              <div style="font-size:2.5rem; margin-bottom:5px;">${emoji1}</div>
              <div style="font-weight:800; color:#065f46; font-size:0.95rem;">${animal1}</div>
              <div style="font-size:0.75rem; color:#047857; margin-top:2px;">${shape1.name} · ${shape1.element}</div>
              <div style="font-size:0.8rem; color:#047857; margin-top:3px;">첫 번째 분석</div>
            </div>
            <div style="text-align:center; background:#ecfdf5; padding:12px; border-radius:10px;">
              <div style="font-size:2.5rem; margin-bottom:5px;">${emoji2}</div>
              <div style="font-weight:800; color:#065f46; font-size:0.95rem;">${animal2}</div>
              <div style="font-size:0.75rem; color:#047857; margin-top:2px;">${shape2.name} · ${shape2.element}</div>
              <div style="font-size:0.8rem; color:#047857; margin-top:3px;">두 번째 분석</div>
            </div>
          </div>
        </div>

        <div style="text-align: center; font-size: 0.8rem; color: #94a3b8; padding: 10px;">
          ※ AI 관상 궁합은 재미를 위한 참고용이며, 실제 인간관계는 서로를 향한 진심과 노력으로 만들어집니다.
        </div>
      </div>
    `;

    return {
      score: finalScore,
      grade,
      type: compData.type,
      compatHtml
    };
  }

  // 매트릭스에 없는 조합의 기본 궁합 산출 (오행 반영)
  _generateDefaultCompatibility(id1, id2, result1, result2) {
    // 동일 동물상
    if (id1 === id2) {
      return {
        score: 72,
        type: '동류궁합',
        desc: `같은 ${result1.primaryAnimal}끼리의 만남은 서로를 거울처럼 비추어 장점과 단점을 정확히 알 수 있습니다. 동일한 성향이 편안함을 주지만, 변화와 자극이 부족할 수 있으니 새로운 경험을 함께 시도해보세요.`
      };
    }

    const feat1 = result1.extractedFeatures;
    const feat2 = result2.extractedFeatures;
    const shape1 = this.classifyFaceShape(feat1);
    const shape2 = this.classifyFaceShape(feat2);

    let baseScore = 70;

    // 오행 상생 보너스
    const ohangPairs = ['round-square', 'round-long', 'round-triangle', 'long-triangle'];
    const ohangKey1 = `${shape1.type}-${shape2.type}`;
    const ohangKey2 = `${shape2.type}-${shape1.type}`;
    if (ohangPairs.includes(ohangKey1) || ohangPairs.includes(ohangKey2)) baseScore += 10;
    // 오행 상극 패널티
    const clashPairs = ['square-long', 'square-triangle'];
    if (clashPairs.includes(ohangKey1) || clashPairs.includes(ohangKey2)) baseScore -= 5;

    // 눈매 음양 조화
    const slantDiff = Math.abs(feat1.eyeSlant - feat2.eyeSlant);
    if (slantDiff >= 3 && slantDiff <= 7) baseScore += 10;
    else if (slantDiff >= 1 && slantDiff < 3) baseScore += 4;
    else if (slantDiff > 7) baseScore -= 4;

    // 코 보완 (높은코+둥근코)
    const nw1 = feat1.noseWidthRatio; const nw2 = feat2.noseWidthRatio;
    if ((nw1 <= 0.78 && nw2 >= 0.90) || (nw2 <= 0.78 && nw1 >= 0.90)) baseScore += 8;

    // 입꼬리 조화
    if (feat1.mouthCurve > 0 && feat2.mouthCurve > 0) baseScore += 6;
    else if (feat1.mouthCurve > 0 || feat2.mouthCurve > 0) baseScore += 3;

    // 삼정 보완
    const sjDiff = (Math.abs(feat1.samjung.upper - feat2.samjung.upper) + Math.abs(feat1.samjung.middle - feat2.samjung.middle) + Math.abs(feat1.samjung.lower - feat2.samjung.lower)) / 3;
    if (sjDiff >= 0.02 && sjDiff <= 0.07) baseScore += 5;

    baseScore = Math.max(45, Math.min(95, baseScore));

    let typeStr = '보통궁합';
    let descStr = '';
    if (baseScore >= 85) {
      typeStr = '상생궁합';
      descStr = `${result1.primaryAnimal}(${shape1.name})과 ${result2.primaryAnimal}(${shape2.name})은 서로의 기운이 자연스럽게 어우러지는 좋은 조화를 이룹니다. 오행의 상생 기운이 두 사람의 인연을 뒷받침합니다.`;
    } else if (baseScore >= 70) {
      typeStr = '보통궁합';
      descStr = `${result1.primaryAnimal}과 ${result2.primaryAnimal}은 각자의 매력이 뚜렷한 조합입니다. 서로의 다름을 존중하며 배워나가면 점점 깊어지는 관계를 만들 수 있습니다.`;
    } else {
      typeStr = '도전궁합';
      descStr = `${result1.primaryAnimal}과 ${result2.primaryAnimal}은 성향과 기운의 차이가 크지만, 그만큼 서로에게서 배울 점이 많습니다. 관상은 심상(心相)을 이기지 못하니, 진심을 담은 소통이 열쇠입니다.`;
    }

    return { score: baseScore, type: typeStr, desc: descStr };
  }
} // end class AnalysisEngine

window.FaceAnalysisEngine = AnalysisEngine;
window.faceAnalysisEngine = new AnalysisEngine();
