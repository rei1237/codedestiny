/* ═══════════════════════════════════════════════
   거북점(龜卜) 인터랙티브 엔진
   State Machine: IDLE → CHARGING → CRACKING → REVEALING → RESULT
═══════════════════════════════════════════════ */
(function() {
  'use strict';

  /* ── 64괘 데이터 ── */
  var TRIGRAMS = [
    {sym:'☰',name:'건(天)',nat:'강건함과 끝없는 추진력',elem:'하늘',love:'강렬한 이끌림',career:'거침없는 돌파',wealth:'크게 벌고 크게 쓰는 기운',exam:'때를 만난 기세',doc:'확실하고 명백한 조건'},
    {sym:'☱',name:'태(澤)',nat:'유연한 기쁨과 소통',elem:'연못',love:'언변으로 통하는 마음',career:'원만한 소통과 타협',wealth:'흐르는 물처럼 모이는 재물',exam:'면접과 구술에서 빛남',doc:'화기애애한 합의'},
    {sym:'☲',name:'리(火)',nat:'밝고 뜨거운 통찰력',elem:'불',love:'눈부시게 타오르는 열정',career:'빛나는 타이밍과 조명',wealth:'빠르고 강렬한 이익',exam:'핵심을 꿰뚫는 눈',doc:'유리하게 작성된 빛나는 계약'},
    {sym:'☳',name:'진(雷)',nat:'강렬한 시작과 놀람',elem:'우레',love:'우연히 다가온 운명적 설렘',career:'새로운 분야의 파격적 개척',wealth:'뜻밖의 문으로 들어오는 재물',exam:'막판에 판을 뒤집는 힘',doc:'번개처럼 빠르게 성사됨'},
    {sym:'☴',name:'손(風)',nat:'스미는 듯한 부드러움',elem:'바람',love:'서서히 젖어드는 인연',career:'유연한 대처로 쌓아가는 성공',wealth:'안정적이고 지속적인 수익',exam:'착실한 노력의 결실',doc:'작은 조항까지 살피는 손길'},
    {sym:'☵',name:'감(水)',nat:'깊고 아득한 지혜',elem:'물',love:'비밀스럽고 깊어지는 애정',career:'위기를 기회로 바꾸는 책략',wealth:'지킬 것과 덜어낼 것을 가르는 때',exam:'어려움 속의 한 줄기 빛',doc:'숨은 조항을 찾아내는 눈'},
    {sym:'☶',name:'간(山)',nat:'침착함과 묵직한 안정',elem:'산',love:'쉽게 변하지 않는 우직함',career:'내실을 다지는 든든한 휴식기',wealth:'차곡차곡 쌓아 지키는 재물',exam:'흔들림 없는 평정심',doc:'보수적이고 묵직한 서명'},
    {sym:'☷',name:'곤(地)',nat:'만물을 포용하는 평온',elem:'땅',love:'다 퍼주는 헌신적 사랑',career:'서포트하며 때를 기다림',wealth:'멀리 보고 모으는 재물',exam:'성실함이 여는 문',doc:'모두가 상생하는 윈윈 결과'}
  ];
  var HEXAGRAM_NAMES = [
    '중천건','중지곤','수뢰둔','산수몽','수천수','천수송','지수사','수지비',
    '풍천소축','천택리','지천태','천지비','천화동인','화천대유','지산겸','뇌지예',
    '택뢰수','산풍고','지림','풍지관','화뢰서합','산화비','산지박','지뢰복',
    '천뢰무망','산천대축','산뢰이','택풍대과','감위수','리위화','택산함','뇌풍항',
    '천산둔','뇌천대장','화지진','지화명이','풍화가인','화택규','수산건','뇌수해',
    '산택손','풍뢰익','택천쾌','천풍구','택지췌','지풍승','택수곤','수풍정',
    '택화혁','화풍정','진위뢰','간위산','풍산점','뇌택귀매','뇌화풍','화산려',
    '손위풍','태위택','풍수환','수택절','풍택중부','뇌산소과','수화기제','화수미제'
  ];

  // 문왕괘서 번호(1~64). 행=상괘, 열=하괘; TRIGRAMS의 건·태·리·진·손·감·간·곤 순서.
  var HEXAGRAM_NUMBERS = [
    [1, 10, 13, 25, 44, 6, 33, 12],
    [43, 58, 49, 17, 28, 47, 31, 45],
    [14, 38, 30, 21, 50, 64, 56, 35],
    [34, 54, 55, 51, 32, 40, 62, 16],
    [9, 61, 37, 42, 57, 59, 53, 20],
    [5, 60, 63, 3, 48, 29, 39, 8],
    [26, 41, 22, 27, 18, 4, 52, 23],
    [11, 19, 36, 24, 46, 7, 15, 2]
  ];

  /* ── 괘별 상세 지혜 메시지 ── */
  var HEXAGRAM_WISDOM = {
    '중천건': {summary:'순양(純陽)의 기운이 충만합니다. 강한 의지로 전진하면 크게 성취합니다.', advice:'과유불급(過猶不及). 강함 속에 유연함을 잃지 마십시오.'},
    '중지곤': {summary:'대지처럼 만물을 품는 운입니다. 묵묵히 때를 기다리면 큰 복이 옵니다.', advice:'서두르지 말고 주변의 의견에 귀 기울이십시오.'},
    '수뢰둔': {summary:'수뢰둔은 씨앗이 흙을 뚫는 모습에 빗댑니다. 새 일을 시작했는데 늦어진다면 무엇이 막고 있는지 살펴볼 때입니다.', advice:'혼자 풀기 어려운 단계 한 곳을 골라 경험 있는 사람에게 물어보세요.'},
    '산수몽': {summary:'배움과 성장의 시기입니다. 스승을 찾거나 새로운 지식을 쌓을 때입니다.', advice:'모르는 것을 부끄러워 말고 겸손히 물으십시오.'},
    '수천수': {summary:'기다림과 인내의 운입니다. 무리하게 서두르면 오히려 일을 그르칩니다.', advice:'때가 되면 자연스럽게 열립니다. 내실을 다지십시오.'},
    '천수송': {summary:'분쟁과 대립의 기운이 있습니다. 소송이나 다툼은 피하는 것이 상책입니다.', advice:'양보와 타협으로 갈등을 해결하십시오.'},
    '지수사': {summary:'통솔과 조직의 운입니다. 강한 리더십이 요구되는 시기입니다.', advice:'원칙과 신뢰를 바탕으로 사람들을 이끄십시오.'},
    '수지비': {summary:'좋은 동반자나 협력자를 만날 운입니다. 인연을 소중히 여기십시오.', advice:'편을 가르지 말고 포용하는 자세를 가지십시오.'},
    '풍천소축': {summary:'작은 것을 쌓아 큰 것을 이루는 운입니다. 꾸준함이 핵심입니다.', advice:'사소한 것에도 최선을 다하면 큰 결실이 옵니다.'},
    '천택리': {summary:'신중하게 한 발씩 내딛는 운입니다. 호랑이 꼬리를 밟더라도 슬기롭게 처신하면 무사합니다.', advice:'예의와 절제를 잃지 마십시오.'},
    '지천태': {summary:'태평성대의 운입니다. 음양이 조화롭게 어울려 만사가 순조롭게 풀립니다.', advice:'좋은 운이 찾아왔을 때 더욱 겸손해야 합니다.'},
    '천지비': {summary:'막힘과 정체의 시기입니다. 억지로 밀어붙이기보다 때를 기다리는 것이 현명합니다.', advice:'소인(小人)을 멀리하고 내면을 단단히 다지십시오.'},
    '천화동인': {summary:'뜻이 맞는 사람들과 함께하면 큰일을 이룰 수 있습니다.', advice:'공동의 선을 위해 나의 사욕을 내려놓으십시오.'},
    '화천대유': {summary:'풍요롭고 밝은 대운입니다. 크게 소유하고 크게 나눌 수 있는 시기입니다.', advice:'재물과 명예가 모일수록 더욱 베풀고 덕을 쌓으십시오.'},
    '지산겸': {summary:'겸손이 최고의 덕목인 운입니다. 자신을 낮출수록 더 높은 곳에 오릅니다.', advice:'공을 독차지하지 말고 주변 사람들에게 나누십시오.'},
    '뇌지예': {summary:'기쁨과 열정이 넘치는 운입니다. 사람들을 즐겁게 이끄는 카리스마가 있습니다.', advice:'즉흥적인 흥에 치우쳐 본질을 잃지 마십시오.'},
    '택뢰수': {summary:'상황에 따라 유연하게 변화에 따르는 운입니다. 강한 것보다 부드러운 것이 이깁니다.', advice:'고집을 버리고 순리에 따르십시오.'},
    '산풍고': {summary:'오래된 폐단을 개혁하고 새롭게 시작할 때입니다.', advice:'과거의 잘못을 솔직히 인정하고 새 출발을 하십시오.'},
    '지림': {summary:'적극적으로 나아갈 때입니다. 좋은 기세를 타고 전진하면 성과가 따라옵니다.', advice:'기세가 오른 지금 일의 순서를 먼저 적고 첫 번째부터 밀고 가십시오.'},
    '풍지관': {summary:'멀리 내다보고 관찰하는 시기입니다. 서두르지 말고 상황을 정확히 분석하십시오.', advice:'사소한 것에 집착하지 말고 큰 그림을 보십시오.'},
    '화뢰서합': {summary:'가로막힌 것을 깨부수고 출구를 찾는 운입니다. 결단이 필요한 시기입니다.', advice:'우물쭈물하지 말고 과감하게 결단을 내리십시오.'},
    '산화비': {summary:'아름다운 문채(文彩)로 빛나는 운입니다. 겉모습보다 내실을 갖추면 진정한 빛을 발합니다.', advice:'꾸밈보다 본질에 집중하십시오.'},
    '산지박': {summary:'소인의 득세, 군자의 후퇴 시기입니다. 과감하게 나서기보다 몸을 낮추고 때를 기다리십시오.', advice:'욕심을 버리고 현상 유지에 힘쓰십시오.'},
    '지뢰복': {summary:'지뢰복은 돌아온다는 뜻을 품은 괘입니다. 멈췄던 일을 다시 시작하고 싶다면 지난번에 도움이 된 습관 하나를 떠올려 보세요.', advice:'과거의 실수에서 진심으로 배우고 새로 시작하십시오.'},
    '천뢰무망': {summary:'진실하고 올곧은 마음으로 행하면 하늘이 돕습니다.', advice:'사사로운 계산 없이 정직하게 행동하십시오.'},
    '산천대축': {summary:'큰 것을 쌓아가는 운입니다. 힘을 길러 때를 기다리면 크게 쓰일 날이 옵니다.', advice:'지금은 급격한 행동보다 자기 계발에 집중하십시오.'},
    '산뢰이': {summary:'올바른 음식과 언어 사용에 주의하는 시기입니다. 건강과 말조심이 중요합니다.', advice:'먹는 것과 말하는 것을 신중히 가리십시오.'},
    '택풍대과': {summary:'대들보가 휠 만큼 큰 짐을 진 운입니다. 짐을 나누는 순간 집이 바로 섭니다.', advice:'오늘 맡은 일 가운데 하나를 다른 사람에게 넘기십시오.'},
    '감위수': {summary:'어려움이 겹치는 시기지만, 물처럼 흐르면 결국 빠져 나옵니다.', advice:'신뢰를 잃지 말고 진실되게 돌파하십시오.'},
    '리위화': {summary:'문명과 지성이 빛나는 운입니다. 지혜로운 판단이 성공의 열쇠입니다.', advice:'의존하되, 내 중심을 잃지 마십시오.'},
    '택산함': {summary:'감응과 교감의 운입니다. 인연이 서로 마음을 열면 큰 화합을 이룹니다.', advice:'마음을 솔직하게 말하되 한 번에 하나씩만 꺼내십시오.'},
    '뇌풍항': {summary:'변함없는 항상성의 운입니다. 꾸준함과 지속함으로 성취를 이룹니다.', advice:'처음의 마음을 끝까지 잃지 마십시오.'},
    '천산둔': {summary:'물러날 때를 아는 것이 덕(德)입니다. 후퇴가 전략이 되는 시기입니다.', advice:'소인과의 불필요한 대립을 피하여 몸을 보전하십시오.'},
    '뇌천대장': {summary:'왕성한 기운으로 뻗어나가는 운입니다. 힘과 에너지가 넘칩니다.', advice:'힘에만 의지하지 말고, 올바른 방향을 먼저 설정하십시오.'},
    '화지진': {summary:'밝은 태양이 지평선 위로 솟아오르는 기운입니다. 발전하고 전진할 때입니다.', advice:'최전선에 서서 빛을 발할 준비를 하십시오.'},
    '지화명이': {summary:'빛이 어둠 속에 숨겨진 시기입니다. 지금은 재능을 숨기고 때를 기다리십시오.', advice:'역경 속에서도 내면의 밝음을 꺼뜨리지 마십시오.'},
    '풍화가인': {summary:'가정과 조직의 화합이 중요한 운입니다. 가까운 사람과의 관계가 만사의 근본입니다.', advice:'올바른 말과 성실한 행동으로 가정을 이끄십시오.'},
    '화택규': {summary:'서로 어긋나고 반목하는 기운입니다. 갈등을 억지로 봉합하지 마십시오.', advice:'작은 일부터 신뢰를 쌓고 점진적으로 화합을 도모하십시오.'},
    '수산건': {summary:'어렵고 험난한 길 앞에 선 운입니다. 혼자서는 가기 힘든 고난의 시기입니다.', advice:'신뢰할 수 있는 조력자와 함께 난관을 헤쳐나가십시오.'},
    '뇌수해': {summary:'오랫동안 쌓인 어둠이 해소되는 운입니다. 묵은 매듭이 하나씩 풀립니다.', advice:'과거의 원망을 내려놓고 용서와 화해로 새 출발을 하십시오.'},
    '산택손': {summary:'자신을 줄여 타인에게 덕을 베풀면 결국 자신에게 돌아오는 운입니다.', advice:'지금은 줄이고 덜어낼 때입니다. 욕심을 비우면 더 큰 것이 옵니다.'},
    '풍뢰익': {summary:'이익을 나누고 베푸는 운입니다. 윗사람이 희생하면 아랫사람이 득을 봅니다.', advice:'도움이 필요한 곳에 손을 내미십시오.'},
    '택천쾌': {summary:'소인의 세력을 몰아내는 결단의 운입니다. 악습과 구태를 과감하게 끊어낼 때입니다.', advice:'결단에 앞서 도덕적 명분을 먼저 세우십시오.'},
    '천풍구': {summary:'아래에서 뻗어오르는 새로운 기운과의 만남의 운입니다. 뜻밖의 인연이나 기회가 찾아옵니다.', advice:'첫 만남의 인연을 가벼이 여기지 마십시오.'},
    '택지췌': {summary:'사람과 물자가 한 곳으로 모이는 운입니다. 결집하고 뭉칠 때입니다.', advice:'모임의 중심에서 공정하고 중립적인 역할을 하십시오.'},
    '지풍승': {summary:'씨앗이 땅속을 뚫고 올라오듯 서서히 상승하는 운입니다.', advice:'조급함을 버리고 한 걸음씩 꾸준히 나아가십시오.'},
    '택수곤': {summary:'연못의 물이 땅 아래로 새어 나간 운입니다. 비었음을 인정하는 사람이 가장 먼저 새 물길을 찾습니다.', advice:'하던 일 하나를 덜어낼 수 있는지 살펴보고, 혼자 맡기 어려운 몫은 구체적으로 도움을 청하세요.'},
    '수풍정': {summary:'퍼내도 마르지 않는 우물의 운입니다. 당신이 쌓아 온 실력은 나눌수록 더 맑게 솟습니다.', advice:'두레박이 닿지 않으면 물은 소용이 없습니다. 하던 일을 끝까지 길어 올리십시오.'},
    '택화혁': {summary:'혁명과 변혁의 운입니다. 낡은 것을 과감히 버리고 새로운 것을 받아들일 때입니다.', advice:'개혁은 때와 명분이 맞아야 합니다. 신속하고 결단력 있게 하십시오.'},
    '화풍정': {summary:'날것을 익혀 귀한 음식으로 바꾸는 솥의 운입니다. 흩어져 있던 재료가 당신의 손에서 하나의 작품이 됩니다.', advice:'새것을 담기 전에 솥 바닥의 묵은 찌꺼기부터 비우십시오.'},
    '진위뢰': {summary:'벼락이 치는 놀라움의 운입니다. 두려움 속에서도 중심을 잃지 않으면 안전합니다.', advice:'소란과 변화에 과도하게 반응하지 말고 평상심을 유지하십시오.'},
    '간위산': {summary:'그칠 때를 아는 지혜의 운입니다. 더 나아가는 것보다 잠시 멈추는 것이 현명한 시기입니다.', advice:'행동을 멈추고 침묵 속에서 내면의 소리를 들어보십시오.'},
    '풍산점': {summary:'천천히, 단계적으로 나아가는 운입니다. 급격한 변화보다 순서대로 착실하게 진행하십시오.', advice:'돌다리도 두드려 보며 안전하게 전진하십시오.'},
    '뇌택귀매': {summary:'서로 다른 처지에서 맺어지는 관계의 운입니다. 진심과 의리를 지키는 것이 중요합니다.', advice:'외양보다 내면의 신뢰를 쌓는 데 집중하십시오.'},
    '뇌화풍': {summary:'풍요롭고 찬란한 운입니다. 빛과 힘이 넘치는 최전성기입니다.', advice:'풍요는 오래 지속되지 않습니다. 지금을 현명하게 사용하십시오.'},
    '화산려': {summary:'나그네처럼 낯선 곳에서의 삶을 상징합니다. 예의와 신중함이 몸을 지킵니다.', advice:'새로운 곳에서는 말을 절반으로 줄이고 인사를 두 배로 하십시오.'},
    '손위풍': {summary:'손위풍은 바람이 스며드는 모습입니다. 뜻을 전할 때에도 한 번에 설득하려 하기보다 상대가 생각할 틈을 두는 쪽으로 읽습니다.', advice:'부탁할 일 하나를 짧게 말하고 상대가 어떻게 이해했는지 들어보세요.'},
    '태위택': {summary:'기쁨과 화합이 충만한 운입니다. 즐거운 인연과 기회들이 모여드는 시기입니다.', advice:'기쁨을 홀로 독점하지 말고 함께 나누십시오.'},
    '풍수환': {summary:'흩어진 것들이 다시 한 데 모이는 운입니다. 뿔뿔이 흩어진 것을 다시 모을 기회입니다.', advice:'소통과 화합으로 멀어진 관계를 회복하십시오.'},
    '수택절': {summary:'절제와 균형의 운입니다. 지나침과 모자람 없이 중도를 지키는 것이 관건입니다.', advice:'욕망을 적절히 제어하고 규칙적인 생활을 하십시오.'},
    '풍택중부': {summary:'진심으로 믿고 교감하는 운입니다. 내면의 성실함이 상대에게 전달됩니다.', advice:'말보다 진심 어린 행동으로 신뢰를 쌓으십시오.'},
    '뇌산소과': {summary:'작은 허물, 작은 실수의 운입니다. 큰 일은 함부로 벌이지 말고 작은 일에 충실하십시오.', advice:'사소한 것도 소홀히 하지 않는 정성이 당신을 지킵니다.'},
    '수화기제': {summary:'이미 이루어진 완성의 운입니다. 목표를 달성했지만 방심하면 무너집니다.', advice:'성취 후에 더욱 조심하고 관리를 소홀히 하지 마십시오.'},
    '화수미제': {summary:'아직 완성되지 않았지만 희망이 있는 운입니다. 끝까지 최선을 다하면 이루어집니다.', advice:'마지막 고비에서 포기하지 마십시오. 완성이 눈앞에 있습니다.'}
  };

  /* ── 팔괘 → 오행 배속 (상괘=표면, 하괘=뿌리의 체용 관계 판별용) ── */
  var TRIGRAM_ELEMENT = {
    '하늘': 'metal', '연못': 'metal', '불': 'fire', '우레': 'wood',
    '바람': 'wood', '물': 'water', '산': 'earth', '땅': 'earth'
  };
  var ELEMENT_LABEL = { wood: '목(木)', fire: '화(火)', earth: '토(土)', metal: '금(金)', water: '수(水)' };
  var ELEMENT_SHENG = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
  var ELEMENT_KE = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };

  function _tcElementRelation(upper, lower) {
    var up = TRIGRAM_ELEMENT[upper.elem];
    var lo = TRIGRAM_ELEMENT[lower.elem];
    if (!up || !lo) return null;
    var upName = ELEMENT_LABEL[up];
    var loName = ELEMENT_LABEL[lo];
    // '목(木)이·을'과 '화(火)가·를'을 가른다(괄호 앞 글자의 받침으로 본다).
    function ga(name) { return '</strong>' + (/^[목금]/.test(name) ? '이' : '가'); }
    function eul(name) { return '</strong>' + (/^[목금]/.test(name) ? '을' : '를'); }

    if (up === lo) {
      return {
        title: '비화(比和) · 안팎이 한 기운으로 맞물립니다',
        text: '상괘와 하괘가 모두 <strong>' + upName + '</strong>의 기운입니다. 겉으로 드러나는 형세와 속에서 밀어 올리는 힘이 어긋나지 않으니, 지금 당신이 밖으로 하는 말과 안으로 품은 뜻이 같습니다. 이런 국면에서는 설득이 빨리 되고 일이 순하게 붙습니다. 다만 같은 기운끼리는 서로를 견제하지 못해 <strong>한쪽으로 치우칩니다</strong>. 반대 의견을 말해 줄 사람 하나를 일부러 곁에 두면 도움이 됩니다. 오늘 그 사람에게 먼저 물으십시오.'
      };
    }
    if (ELEMENT_SHENG[lo] === up) {
      return {
        title: '하생상(下生上) · 뿌리가 표면을 밀어 올립니다',
        text: '하괘의 <strong>' + loName + ga(loName) + ' 상괘의 <strong>' + upName + eul(upName) + ' 낳아 올리는 형세입니다. 안에 쌓인 것이 바깥의 결과로 흘러나가는 때이니, 지금 드러나는 성과는 요행이 아니라 <strong>그동안 쌓아 둔 것의 이자</strong>입니다. 나서기를 주저하지 마십시오. 다만 생(生)하는 쪽은 동시에 덜어내는 쪽이기도 하니, 안을 다시 채우는 일 — 쉼과 공부와 사람 — 을 함께 잡아 두어야 이 흐름이 오래 갑니다.'
      };
    }
    if (ELEMENT_SHENG[up] === lo) {
      return {
        title: '상생하(上生下) · 바깥의 기운이 속을 기릅니다',
        text: '상괘의 <strong>' + upName + ga(upName) + ' 하괘의 <strong>' + loName + eul(loName) + ' 기르는 형세입니다. 주변의 조건과 사람의 도움이 당신의 내실로 흘러들어오고 있습니다. 지금은 성과를 뽑아내는 국면이 아니라 <strong>받아서 채우는 국면</strong>이니, 도움을 사양하지 말고 배우는 자리에 앉으십시오. 이 시기에 채운 것이 다음 국면에서 그대로 밖으로 나옵니다.'
      };
    }
    if (ELEMENT_KE[lo] === up) {
      return {
        title: '하극상(下剋上) · 속뜻이 지금의 겉모습을 밀어냅니다',
        text: '하괘의 <strong>' + loName + ga(loName) + ' 상괘의 <strong>' + upName + eul(upName) + ' 치는 형세입니다. 속으로 품은 뜻이 지금의 자리·직함·관계의 틀을 이미 견디지 못하고 있습니다. 이 어긋남은 참는다고 사라지지 않으니, 무너뜨리기 전에 <strong>먼저 말로 꺼내 조건을 고쳐 쓰는 편</strong>이 낫습니다. 감정이 앞선 상태에서의 통보만 피하면, 이 극(剋)은 파국이 아니라 자리를 바꾸는 힘이 됩니다.'
      };
    }
    return {
      title: '상극하(上剋下) · 바깥의 조건이 속을 누릅니다',
      text: '상괘의 <strong>' + upName + ga(upName) + ' 하괘의 <strong>' + loName + eul(loName) + ' 누르는 형세입니다. 일정과 사람과 돈, 남의 기대가 당신의 본심보다 앞에 서 있습니다. 지금 정면으로 맞서면 힘만 상하니, <strong>끝까지 지킬 것과 내어줄 것을 종이에 나누어 적으십시오</strong>. 이렇게 하면 도움이 됩니다. 눌리는 때는 오래가지 않고, 그 사이 지켜낸 한 가지가 다음 판의 밑천이 됩니다.'
    };
  }

  /* ── 질문 분석 → 맞춤 동양 지혜 ── */
  function _analyzeQuestion(qStr) {
    if (!qStr) return null;
    var q = qStr.toLowerCase();
    var keyword = null;
    var advice = '';
    if (/연애|사랑|남자|여자|이성|결혼|헤어|관계/.test(q)) {
      keyword = '💕 연애·관계';
      advice = '함(咸)괘는 산 위에 연못이 놓여 두 기운이 서로 스미는 모습입니다. 마음은 밀어붙일 때가 아니라 <strong>먼저 비워 둔 자리로</strong> 들어옵니다. 상대의 속을 짐작으로 채울수록 길이 좁아집니다. 이렇게 하면 도움이 됩니다. 오늘 상대에게 묻고 싶은 것 하나를 골라 짧게 묻고, 답이 올 때까지 다른 말을 덧붙이지 마십시오.';
    } else if (/직장|취업|이직|회사|업무|사업|커리어|일|직업/.test(q)) {
      keyword = '💼 진로·커리어';
      advice = '건(乾)괘의 첫 자리에는 물에 잠긴 용이 있습니다. 힘이 없어서가 아니라 <strong>뛰어오를 물길을 고르는 중</strong>입니다. 자리가 열리지 않는 동안 남의 속도를 따라가면 힘이 흩어집니다. 이렇게 하면 도움이 됩니다. 가고 싶은 자리가 요구하는 일 세 가지를 적고, 그중 빠진 것 하나를 이번 주에 채우십시오.';
    } else if (/돈|투자|재물|수입|빚|부동산|주식/.test(q)) {
      keyword = '💰 재물·돈';
      advice = '곤(坤)괘는 두터운 땅이 만물을 싣는 모습입니다. 재물은 좇는 발걸음보다 <strong>담을 그릇이 넓은 쪽</strong>으로 모입니다. 급히 불리려는 마음이 앞서면 그릇에 금이 갑니다. 이렇게 하면 도움이 됩니다. 이번 달에 나간 돈을 꼭 쓸 돈과 새어 나간 돈 둘로 나누어 적고, 새는 구멍 하나를 막으십시오.';
    } else if (/건강|병|아프|몸|다이어트|운동/.test(q)) {
      keyword = '⚕️ 몸과 마음';
      advice = '이(頤)괘는 위턱과 아래턱이 맞물려 먹고 말하는 모습입니다. <strong>무엇을 들이고 무엇을 내보내는가</strong>가 몸의 길을 정합니다. 이렇게 하면 도움이 됩니다. 오늘 한 끼는 천천히 먹고, 잠들기 한 시간 전에는 화면을 끄십시오. 아픈 곳이 있으면 병원에서 먼저 살피십시오.';
    } else if (/시험|합격|공부|성적|대학|고시/.test(q)) {
      keyword = '📚 학업·시험';
      advice = '몽(蒙)괘는 산 아래에서 처음 솟는 샘입니다. 샘은 길을 몰라 헤매도 <strong>멈추지 않아서</strong> 강이 됩니다. 모르는 것을 덮어 두면 그 자리에서 물이 고입니다. 이렇게 하면 도움이 됩니다. 틀린 문제 다섯 개만 골라 왜 틀렸는지 한 줄씩 적고, 막힌 것은 오늘 안에 물으십시오.';
    } else if (/이사|여행|이민|이동|해외/.test(q)) {
      keyword = '✈️ 이동·변화';
      advice = '려(旅)괘는 산 위의 불이 옮겨 붙듯 길 위에 선 나그네입니다. 낯선 땅에서는 <strong>가볍게 들고 바르게 처신하는 사람</strong>이 환영받습니다. 짐을 다 안고 가려 하면 길이 무거워집니다. 이렇게 하면 도움이 됩니다. 가져갈 것과 두고 갈 것을 먼저 나누고, 도착해서 처음 도움을 청할 사람 한 명을 정하십시오.';
    }
    if (!keyword) return null;
    return {keyword: keyword, advice: advice};
  }

  /* ── Canvas 균열 알고리즘 ── */
  function drawCracks(canvas, seed) {
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // 색상 레이어 초기화
    ctx.save();
    ctx.beginPath();
    ctx.arc(W/2, H/2, W/2 - 2, 0, Math.PI*2);
    ctx.clip();

    // 열기 그라디언트
    var heat = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, W/2);
    heat.addColorStop(0, 'rgba(255,100,0,0.35)');
    heat.addColorStop(0.5, 'rgba(200,60,0,0.15)');
    heat.addColorStop(1, 'rgba(100,20,0,0.05)');
    ctx.fillStyle = heat;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();

    // 균열 생성 (재귀 가지치기)
    var rng = (function(s) {
      return function() { s = (s * 1664525 + 1013904223) & 0xFFFFFFFF; return (s >>> 0) / 0xFFFFFFFF; };
    })(seed);

    function drawBranch(x, y, angle, length, depth, alpha) {
      if (depth <= 0 || length < 4) return;
      var ex = x + Math.cos(angle) * length;
      var ey = y + Math.sin(angle) * length;

      // 원 바깥 클리핑
      var cx = W/2, cy = H/2, r = W/2 - 3;
      var distEx = Math.sqrt((ex-cx)*(ex-cx) + (ey-cy)*(ey-cy));
      if (distEx > r) { ex = cx + (ex-cx)/distEx*r; ey = cy + (ey-cy)/distEx*r; }

      // 균열선
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(40,20,5,' + (alpha * 0.9) + ')';
      ctx.lineWidth = Math.max(0.5, depth * 0.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // 금빛 발광 (lighter 합성)
      ctx.globalCompositeOperation = 'lighter';
      var grd = ctx.createLinearGradient(x, y, ex, ey);
      grd.addColorStop(0, 'rgba(255,210,50,' + (alpha * 0.5) + ')');
      grd.addColorStop(0.5, 'rgba(255,160,20,' + (alpha * 0.8) + ')');
      grd.addColorStop(1, 'rgba(255,80,0,' + (alpha * 0.3) + ')');
      ctx.strokeStyle = grd;
      ctx.lineWidth = Math.max(0.3, depth * 0.25);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();

      // 가지치기
      var numBranch = depth > 2 ? (rng() < 0.7 ? 2 : 1) : (rng() < 0.4 ? 2 : 1);
      for (var i = 0; i < numBranch; i++) {
        var spread = (rng() - 0.5) * 1.1;
        var lenRatio = 0.55 + rng() * 0.3;
        drawBranch(ex, ey, angle + spread, length * lenRatio, depth - 1, alpha * 0.75);
      }
    }

    // 중앙에서 4~6방향 균열 시작
    var numRoots = 4 + Math.floor(rng() * 3);
    for (var i = 0; i < numRoots; i++) {
      var angle = (Math.PI * 2 / numRoots) * i + (rng() - 0.5) * 0.8;
      var len = 24 + rng() * 20;
      drawBranch(W/2, H/2, angle, len, 5 + Math.floor(rng()*2), 1.0);
    }
  }

  /* ── 오디오 합성 (Web Audio API) ── */
  var _audioCtx = null;
  function _getAudioCtx() {
    if (!_audioCtx) {
      try { _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
    }
    return _audioCtx;
  }
  function _playGong(vol) {
    var ac = _getAudioCtx(); if (!ac) return;
    try {
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.connect(gain); gain.connect(ac.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 2.5);
      gain.gain.setValueAtTime(vol * 0.35, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 2.5);
      osc.start(ac.currentTime);
      osc.stop(ac.currentTime + 2.6);
    } catch(e) {}
  }
  function _playCrack() {
    var ac = _getAudioCtx(); if (!ac) return;
    try {
      var bufLen = Math.floor(ac.sampleRate * 0.12);
      var buf = ac.createBuffer(1, bufLen, ac.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
      var src = ac.createBufferSource();
      src.buffer = buf;
      var gain = ac.createGain();
      gain.gain.setValueAtTime(0.55, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
      src.connect(gain); gain.connect(ac.destination);
      src.start(ac.currentTime);
    } catch(e) {}
  }

  /* ── 상태 머신 ── */
  var _TC_STATE = 'IDLE';
  var _pressTimer = null;
  var _pressStart = null;
  var _pressInterval = null;
  var _heatPct = 0;
  var _PRESS_DURATION = 2200; // ms
  var _TC_COIN_COST = 30;
  var _TC_FEATURE_KEY = 'openJuyukModal';
  var TC_TEXT_TRANSLATIONS = {
    ko: {
      paymentReason: '주역 거북점 리딩',
      gateUnavailable: '결제 게이트를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.',
      paymentChecking: '결제를 확인 중입니다...',
      loginConfirm: '로그인이 필요합니다. 로그인 페이지로 이동할까요?',
      scrollTopTitle: '맨 위로',
      scrollTopButton: '↑ 맨 위로',
      shareButton: '📜 신탁 공유하기',
      redoButton: '⟳ 다시 불을 지피다',
      homeButton: '← 홈으로 돌아가기',
      oracleFallback: '신탁',
      sharePrefix: '거북점 신탁: ',
      shareSuffix: 'Code Destiny에서 확인하세요: https://code-destiny.com',
      shareTitle: '거북점 신탁 · ',
      copied: '✓ 복사됨',
    },
    en: {
      paymentReason: 'I Ching Turtle Oracle Reading',
      gateUnavailable: 'The payment gate could not be loaded. Please refresh and try again.',
      paymentChecking: 'Checking your payment...',
      loginConfirm: 'Login is required. Go to the login page?',
      scrollTopTitle: 'Back to top',
      scrollTopButton: '↑ Back to top',
      shareButton: '📜 Share Oracle',
      redoButton: '⟳ Kindle the fire again',
      homeButton: '← Return home',
      oracleFallback: 'Oracle',
      sharePrefix: 'Turtle Oracle: ',
      shareSuffix: 'See it on Code Destiny: https://code-destiny.com',
      shareTitle: 'Turtle Oracle · ',
      copied: '✓ Copied',
    },
    ja: {
      paymentReason: '易経・亀甲占いリーディング',
      gateUnavailable: '決済ゲートを読み込めませんでした。更新してもう一度お試しください。',
      paymentChecking: '決済を確認しています...',
      loginConfirm: 'ログインが必要です。ログインページへ移動しますか？',
      scrollTopTitle: '一番上へ',
      scrollTopButton: '↑ 一番上へ',
      shareButton: '📜 神託を共有する',
      redoButton: '⟳ もう一度火を灯す',
      homeButton: '← ホームへ戻る',
      oracleFallback: '神託',
      sharePrefix: '亀甲占いの神託: ',
      shareSuffix: 'Code Destinyで確認してください: https://code-destiny.com',
      shareTitle: '亀甲占いの神託 · ',
      copied: '✓ コピー済み',
    }
  };

  function _tcLocale() {
    var value = '';
    try { if (window.cdGetCurrentLanguage) value = String(window.cdGetCurrentLanguage() || ''); } catch (_) {}
    if (!value) {
      try { value = String(localStorage.getItem('cd_lang') || localStorage.getItem('cd_locale') || localStorage.getItem('codeDestinyLocale') || localStorage.getItem('lang') || ''); } catch (_) { value = ''; }
    }
    value = String(value || '').trim().replace('_', '-').toLowerCase();
    if (value.indexOf('ja') === 0) return 'ja';
    if (value.indexOf('en') === 0) return 'en';
    return 'ko';
  }

  function _tcText(key) {
    var copy = TC_TEXT_TRANSLATIONS[_tcLocale()] || TC_TEXT_TRANSLATIONS.ko;
    return copy[key] || TC_TEXT_TRANSLATIONS.ko[key] || '';
  }

  function _tcEl(id) { return document.getElementById(id); }

  function _tcConsumePerUseCoin(question) {
    var qStr = String(question || '').trim();
    return new Promise(function(resolve) {
      if (_TC_COIN_COST <= 0) { resolve(true); return; }
      if (typeof window.__cdIsAdminLikeUser === 'function' && window.__cdIsAdminLikeUser()) {
        resolve(true);
        return;
      }

      if (typeof window._cdCoinGatePerUse === 'function') {
        try {
          window._cdCoinGatePerUse(
            _TC_COIN_COST,
            _tcText('paymentReason'),
            function() { resolve(true); },
            function() { resolve(false); },
            {
              featureKey: _TC_FEATURE_KEY,
              action: 'openJuyukModal',
              requestId: 'juyuk:' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9),
              resume: _tcBuildResumeDescriptor(qStr)
            }
          );
        } catch (_err) {
          alert(_tcText('gateUnavailable'));
          resolve(false);
        }
        return;
      }

      // 결제 게이트가 없으면(주로 미로그인) 로그인 유도, 그 외에는 로드 실패 안내
      var hasAuthToken = false;
      try { hasAuthToken = !!localStorage.getItem('fortune_auth_token'); } catch (_) { hasAuthToken = false; }
      if (!hasAuthToken) {
        if (window.confirm(_tcText('loginConfirm'))) {
          window.location.href = '/login?next=%2F';
        }
        resolve(false);
        return;
      }

      alert(_tcText('gateUnavailable'));
      resolve(false);
      return;
    });
  }

  window.tcStartPress = function(e) {
    // touch-action:none (CSS에 설정)으로 스크롤 방지 — 여기서 preventDefault 제거하여 모달 스크롤 허용
    if (_TC_STATE !== 'IDLE') return;
    _TC_STATE = 'CHARGING';
    _pressStart = Date.now();
    _heatPct = 0;

    var btn = _tcEl('tcShellBtn');
    var bar = _tcEl('tcHeatBar');
    var barWrap = _tcEl('tcHeatBarWrap');
    var msg = _tcEl('tcStatusMsg');
    var ring = _tcEl('tcPressRing');

    if (btn) btn.classList.add('heating');
    if (barWrap) barWrap.style.display = 'block';
    if (ring) { ring.classList.remove('animate'); requestAnimationFrame(function(){requestAnimationFrame(function(){ring.classList.add('animate');});}); }

    _playGong(0.3);

    _pressInterval = setInterval(function() {
      if (_TC_STATE !== 'CHARGING') { clearInterval(_pressInterval); return; }
      _heatPct = Math.min(100, ((Date.now() - _pressStart) / _PRESS_DURATION) * 100);
      if (bar) bar.style.width = _heatPct + '%';
      if (msg) {
        if (_heatPct < 33) msg.textContent = '불이 지펴지고 있습니다...';
        else if (_heatPct < 66) msg.textContent = '등껍질이 뜨거워지고 있습니다...';
        else msg.textContent = '균열이 시작되려 합니다... 조금만 더!';
      }

      if (_heatPct >= 100) {
        clearInterval(_pressInterval);
        // 충전 완료 → 결제 확인 단계. 여기서 상태를 CHARGING에서 VERIFYING으로 바꿔야
        // 결제창을 조작하려 손을 뗄 때 발생하는 touchend/mouseup(tcEndPress)·
        // mouseleave(tcCancelPress)가 흐름을 리셋하지 않는다(둘 다 CHARGING만 처리).
        _TC_STATE = 'VERIFYING';
        if (bar) bar.style.width = '100%';
        if (msg) msg.textContent = _tcText('paymentChecking');
        var _qInput = _tcEl('ichingQuestion');
        _tcConsumePerUseCoin(_qInput ? _qInput.value : '').then(function(ok) {
          if (!ok) {
            _TC_STATE = 'IDLE';
            _resetShell();
            return;
          }
          _TC_STATE = 'CRACKING';
          _doCrack();
        });
      }
    }, 40);
  };

  window.tcEndPress = function(e) {
    if (_TC_STATE === 'CHARGING') {
      clearInterval(_pressInterval);
      _TC_STATE = 'IDLE';
      _resetShell();
    }
  };

  window.tcCancelPress = function(e) {
    if (_TC_STATE === 'CHARGING') {
      clearInterval(_pressInterval);
      _TC_STATE = 'IDLE';
      _resetShell();
    }
  };

  /* ── 결제 후 자동 재개(모바일 리다이렉트 복귀) ────────────────────────────
     모바일 PortOne 은 상위 프레임을 리다이렉트하므로 위 _tcConsumePerUseCoin 의 then 이 페이지와
     함께 죽는다 — 복귀 문서는 돈만 냈고 등껍질이 갈라진 적이 없다. 질문을 서술자에 실어 두고,
     복귀 문서에서 runPaidResume 이 딥링크(openJuyukModal)로 모달을 연 뒤 아래 핸들러를 부른다.
     🔴 표면을 여는 책임은 runPaidResume 하나다 — 핸들러에서 모달을 다시 열지 않는다.
     🔴 openJuyukModal 이 tcReset 으로 질문 입력을 비우므로 args.question 으로 되돌린다
     (_doReveal 이 #ichingQuestion 을 그대로 읽어 괘 해석 문장을 만든다). */
  var _TC_RESUME_KIND = 'iching-turtle';
  var _TC_RESUME_WAIT_MS = 8000;
  var _TC_RESUME_POLL_MS = 200;

  function _tcBuildResumeDescriptor(question) {
    return {
      kind: _TC_RESUME_KIND,
      action: 'openJuyukModal',
      args: { question: String(question || '') }
    };
  }

  function _tcWaitForResumeTarget(limitMs) {
    return new Promise(function(resolve) {
      var deadline = Date.now() + (Number(limitMs) || _TC_RESUME_WAIT_MS);
      (function poll() {
        if (_tcEl('tcShellBtn') && _tcEl('tcCrackCanvas')) { resolve(true); return; }
        if (Date.now() >= deadline) { resolve(false); return; }
        setTimeout(poll, _TC_RESUME_POLL_MS);
      })();
    });
  }

  function _tcRunResume(descriptor) {
    var args = (descriptor && descriptor.args && typeof descriptor.args === 'object') ? descriptor.args : {};
    return _tcWaitForResumeTarget(_TC_RESUME_WAIT_MS).then(function(ready) {
      if (!ready) return false;
      var qInput = _tcEl('ichingQuestion');
      if (qInput) qInput.value = String(args.question || '');
      clearInterval(_pressInterval);
      _heatPct = 100;
      _TC_STATE = 'CRACKING';
      _doCrack();
      return true;
    });
  }

  (function _tcRegisterResumeHandler() {
    var entry = null;
    try { entry = window.__cdCheckoutEntry || null; } catch (_) { entry = null; }
    if (!entry || typeof entry.registerPaidResumeHandler !== 'function') return;
    try { entry.registerPaidResumeHandler(_TC_RESUME_KIND, _tcRunResume); } catch (_) {}
  })();

  function _resetShell() {
    var btn = _tcEl('tcShellBtn');
    var barWrap = _tcEl('tcHeatBarWrap');
    var bar = _tcEl('tcHeatBar');
    var msg = _tcEl('tcStatusMsg');
    if (btn) btn.classList.remove('heating');
    if (barWrap) barWrap.style.display = 'none';
    if (bar) bar.style.width = '0%';
    if (msg) msg.textContent = '거북 등껍질을 길게 누르고 있으면 열기가 전해집니다';
  }

  function _doCrack() {
    var btn = _tcEl('tcShellBtn');
    var canvas = _tcEl('tcCrackCanvas');
    var msg = _tcEl('tcStatusMsg');

    if (btn) { btn.classList.remove('heating'); btn.classList.add('cracked'); }
    if (msg) msg.textContent = '균열이 새겨지고 있습니다...';

    // 진동
    if (navigator.vibrate) { try { navigator.vibrate([30, 20, 80, 10, 50]); } catch(ev) {} }
    _playCrack();

    // 균열 그리기
    var seed = (Date.now() ^ (Math.random() * 0xFFFF)) >>> 0;
    if (canvas) drawCracks(canvas, seed);

    _TC_STATE = 'REVEALING';
    setTimeout(function() { _doReveal(seed); }, 900);
  }

  function _doReveal(seed) {
    var msg = _tcEl('tcStatusMsg');
    if (msg) msg.textContent = '신탁이 내려집니다...';
    _TC_STATE = 'RESULT';

    var qInput = _tcEl('ichingQuestion');
    var qStr = qInput ? qInput.value.trim() : '';

    // 괘 선택 (seed 기반)
    var rng2 = (function(s) {
      return function() { s = (s * 1664525 + 1013904223) & 0xFFFFFFFF; return (s >>> 0) / 0x100000000; };
    })(seed ^ 0xCAFEBABE);

    var upIdx = Math.floor(rng2() * 8);
    var dnIdx = Math.floor(rng2() * 8);
    var hexIdx = HEXAGRAM_NUMBERS[upIdx][dnIdx] - 1;
    var upper = TRIGRAMS[upIdx];
    var lower = TRIGRAMS[dnIdx];
    var hexChar = String.fromCharCode(0x4DC0 + hexIdx);
    var hexName = HEXAGRAM_NAMES[hexIdx];
    var wisdom = HEXAGRAM_WISDOM[hexName] || {
      summary: upper.nat + '과 ' + lower.nat + '이 교차하는 시기입니다. 두 기운의 조화를 살피십시오.',
      advice: '음양(陰陽)의 균형을 잃지 않는 것이 지혜입니다.'
    };

    var qAnalysis = _analyzeQuestion(qStr);

    setTimeout(function() {
      _renderResult(upper, lower, hexChar, hexName, wisdom, qStr, qAnalysis);
    }, 600);
  }

  /* 공용 AI 프롬프트 카드 모듈(compat-llm-prompts.js)은 사주 코어 로드 체인에만 들어 있다.
     거북점만 단독으로 연 경우엔 window.cdEnsureCompatLlmReady 자체가 없어 카드가 조용히 사라지므로,
     여기서 한 번만 주입한다. 이미 실린 태그가 있으면 그 로드를 기다리고 새로 넣지 않는다. */
  function _tcEnsureLlmReady(done) {
    if (window.cdEnsureCompatLlmReady) { window.cdEnsureCompatLlmReady(done); return; }
    var tag = document.querySelector('script[src*="compat-llm-prompts"]');
    if (!tag) {
      tag = document.createElement('script');
      tag.src = '/js/compat-llm-prompts.js';
      tag.async = true;
      document.head.appendChild(tag);
    }
    tag.addEventListener('load', function () {
      if (window.cdEnsureCompatLlmReady) window.cdEnsureCompatLlmReady(done);
    });
  }

  function _renderResult(upper, lower, hexChar, hexName, wisdom, qStr, qAnalysis) {
    var resultEl = _tcEl('tcResult');
    if (!resultEl) return;

    var msg = _tcEl('tcStatusMsg');
    if (msg) msg.textContent = '고산(高山)의 신탁이 내려졌습니다';

    // ── Section 1: 질문의 메아리 — 에너지 매핑 ──
    var echoRules = [
      { pat: /연애|사랑|남자|여자|이성|결혼|헤어|재회|고백|짝사랑/, word: '이 마음', image: '<strong>연못(澤)</strong>의 물음입니다. 수면은 잔잔한데 바닥에서는 이미 물이 움직이고 있습니다. 당신의 마음도 그렇게 먼저 움직였습니다.' },
      { pat: /직장|취업|이직|회사|업무|사업|커리어|승진|프로젝트/, word: '이 나아감', image: '<strong>우레(雷)</strong>의 물음입니다. 땅속에서 오래 웅크린 소리가 하늘로 솟을 자리를 찾고 있습니다. 당신이 고르는 것은 답이 아니라 때입니다.' },
      { pat: /돈|투자|재물|수입|빚|부동산|주식|재테크/, word: '이 재물', image: '<strong>물(水)</strong>의 물음입니다. 물은 깊은 곳을 먼저 채우고 나서야 다음 골짜기로 넘어갑니다. 당신의 재물도 같은 길을 따릅니다.' },
      { pat: /시험|합격|공부|성적|대학|자격증|고시|수능/, word: '이 성취', image: '<strong>하늘(天)</strong>의 물음입니다. 하늘은 하루도 쉬지 않고 돌기에 계절을 만듭니다. 당신이 매일 쌓은 시간도 그렇게 철을 바꿉니다.' },
      { pat: /건강|병|아프|몸|운동|다이어트/, word: '이 몸', image: '<strong>산(山)</strong>의 물음입니다. 산이 제자리를 지켜야 숲과 짐승이 깃듭니다. 당신의 몸도 먼저 멈추어 쉴 자리를 달라고 합니다.' },
      { pat: /이사|여행|이동|해외|이민|유학/, word: '이 이동', image: '<strong>바람(風)</strong>의 물음입니다. 바람은 벽을 부수지 않고 열린 틈으로 들어갑니다. 당신이 옮겨 갈 길도 이미 어딘가 열려 있습니다.' }
    ];
    var echoHit = { word: '이 물음', image: '<strong>불(火)</strong>의 물음입니다. 어두운 방에 켠 등불은 먼 길이 아니라 바로 앞 한 걸음을 비춥니다. 오늘의 괘가 그 한 걸음을 보여 줍니다.' };
    if (qStr) {
      for (var ri = 0; ri < echoRules.length; ri++) {
        if (echoRules[ri].pat.test(qStr)) { echoHit = echoRules[ri]; break; }
      }
    }
    var echoText = '<strong style="color:#f5d060;">\'' + (qStr || echoHit.word) + '\'</strong> — ' + echoHit.image;

    // ── Section 3: 나아감/멈춤 방향 판별 ──
    var advanceElems = ['하늘','우레','불','연못'];
    var isAdvance = advanceElems.indexOf(upper.elem) > -1;
    var biStrategy = isAdvance
      ? '겉에 선 <strong style="color:#f5d060;">' + upper.elem + '</strong>의 기운은 <strong style="color:#f5d060;">나아감(進)</strong>입니다. 당신은 벌써 한 발을 내디뎠습니다. 이 힘은 앞에서 받은 괘의 가르침을 따라 쓸 때 온전히 당신 것이 됩니다.'
      : '겉에 선 <strong style="color:#82ccdd;">' + upper.elem + '</strong>의 기운은 <strong style="color:#82ccdd;">멈춤(止)</strong>입니다. 멈춤은 물러남이 아니라 힘을 모으는 일입니다. 지금 고른 한 자리가 다음 걸음의 발판이 됩니다.';
    // 아래에서 받치는 하괘마다 오늘 할 일 하나. 동효(변효)는 뽑지 않으므로 변효라고 부르지 않는다.
    var lowerAction = {
      '하늘': '끝낼 날짜를 먼저 적고 첫 단추 하나를 오늘 끼우십시오.',
      '연못': '고마웠던 사람 한 명에게 오늘 먼저 말을 거십시오.',
      '불': '아는 것과 모르는 것을 종이에 둘로 나누어 적으십시오.',
      '우레': '미뤄 둔 일을 지금 십 분만 시작하십시오.',
      '바람': '부탁할 일을 한 번에 말하지 말고 세 번에 나누어 전하십시오.',
      '물': '가장 마음에 걸리는 것 하나를 골라 막을 방법을 하나 적으십시오.',
      '산': '새로 들어온 일 하나를 거절하고 하던 일을 끝내십시오.',
      '땅': '곁에서 묵묵히 도운 사람의 몫을 먼저 챙기십시오.'
    }[lower.elem];
    var changingNote = '<strong>안에서 받치는 힘:</strong> 하괘의 <span style="color:#e2b14e;">' + lower.elem + '</span> — ' + lower.nat + '. 이 힘이 아래에서 당신을 받치고 있습니다. 이렇게 하면 도움이 됩니다. ' + lowerAction;

    // ── Section 4: 격언 (괘 이름 기반 결정론적 선택) ──
    var aphorisms = [
      '화이부동(和而不同) — 어울리되 똑같아지지 않는 사람이 오래 빛난다.',
      '수기이안인(修己以安人) — 스스로를 닦은 사람이 세상을 편안하게 한다.',
      '천행건 군자이자강불식(天行健 君子以自强不息) — 하늘의 운행은 쉬지 않으니, 군자도 스스로를 쉬지 않고 기른다.',
      '군자표변(君子豹變) — 군자는 때가 되면 표범의 무늬처럼 또렷하게 바뀐다.',
      '물극필반(物極必反) — 모든 것은 끝에 닿으면 반드시 돌아온다.'
    ];

    // ── Section 5: 체용(體用) — 상·하괘 오행 관계 ──
    var relation = _tcElementRelation(upper, lower);
    var aIdx = relation ? ['비화', '하생상', '상생하', '하극상', '상극하'].indexOf(relation.title.split('(')[0]) : 2;

    // ── Section 6: 분야별 통변(通變) — 상괘가 그리는 형세 / 하괘가 받치는 힘 ──
    var catRows = [
      { label: '💕 연애·인연', up: upper.love, lo: lower.love },
      { label: '💼 진로·성취', up: upper.career, lo: lower.career },
      { label: '💰 재물·거래', up: upper.wealth, lo: lower.wealth },
      { label: '📚 시험·심사', up: upper.exam, lo: lower.exam },
      { label: '📜 문서·계약', up: upper.doc, lo: lower.doc }
    ];

    // ── Section 7: 물음에 답하는 옛 지혜 (질문 분류 실패 시 일반 지침) ──
    var qWisdom = qAnalysis || {
      keyword: '🌗 한 문장으로 좁힐 물음',
      advice: '주역은 묻는 만큼 답합니다. 물음이 넓으면 답도 안개처럼 퍼집니다. 이렇게 하면 도움이 됩니다. 얻고 싶은 것 대신 <strong>끝내 놓지 못하는 것</strong>을 한 문장으로 적고, 위의 괘를 그 문장에 대고 다시 읽으십시오.'
    };

    function _tcPlain(html) {
      return String(html || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    }

    // ── AI 심층 상담용 주역 전문가 프롬프트 (무료 · 결제 게이트 없음) ──
    var _tcAiPrompt = [
      '[역할]',
      '당신은 30년 경력의 주역(周易)·64괘 해석 전문가입니다. 괘상(卦象)과 상·하괘의 오행 관계를 읽어, 점술의 언어를 현실의 언어로 번역해 질문자가 오늘 실제로 움직일 수 있도록 돕는 것이 당신의 일입니다.',
      '',
      '[나의 질문]',
      qStr || '(구체적 질문 없이 오늘의 길을 물었습니다)',
      '',
      '[거북점으로 뽑힌 괘]',
      '대성괘: ' + hexName,
      '상괘(현재의 표면): ' + upper.name + ' ' + upper.sym + ' — ' + upper.nat + ' / ' + upper.elem,
      '하괘(내면의 뿌리): ' + lower.name + ' ' + lower.sym + ' — ' + lower.nat + ' / ' + lower.elem,
      '괘의 핵심: ' + wisdom.summary,
      '전해진 조언: ' + wisdom.advice,
      '',
      '[체용(體用)의 형세 — 상·하괘 오행 관계]',
      relation ? relation.title : '(판별 불가)',
      relation ? _tcPlain(relation.text) : '',
      '',
      '[기운의 방향]',
      (isAdvance ? '나아감(進)' : '멈춤(止)') + ' — ' + _tcPlain(biStrategy),
      _tcPlain(changingNote),
      '',
      '[분야별 통변]',
      catRows.map(function(r) {
        return '- ' + r.label + ': ' + (r.up === r.lo ? '겉과 속이 모두 ' + r.up : '겉은 ' + r.up + ', 속은 ' + r.lo);
      }).join('\n'),
      '',
      '[물음에 대한 옛 지혜]',
      qWisdom.keyword + ' — ' + _tcPlain(qWisdom.advice),
      '',
      '[갈무리 격언]',
      aphorisms[aIdx],
      '',
      '[답변 지침]',
      '위에 적힌 내용만을 근거로, 다음 순서와 원칙으로 답해 주세요.',
      '1. 첫 문단에서 내 질문에 대한 답을 결론부터 분명하게 말해 주세요. 얼버무리거나 양쪽을 다 열어두는 화법은 쓰지 마세요.',
      '2. 상괘와 하괘를 따로 나열하지 말고, 두 기운이 맞물려 만드는 하나의 형세로 읽어 내 상황에 비추어 해석해 주세요. 위 문구를 그대로 옮겨 적지 마세요.',
      '3. 체용의 오행 관계가 이 질문에서 구체적으로 어떤 장면으로 나타나는지 예를 들어 설명해 주세요.',
      '4. 지금이 나아갈 때인지 멈출 때인지 한쪽을 골라 말하고, 그 판단의 근거와 조심할 점을 함께 짚어 주세요.',
      '5. 오늘 바로 실행할 수 있는 행동 한 가지와, 지금 하지 말아야 할 행동 한 가지를 각각 명확하게 제시해 주세요.',
      '6. 마지막은 이 괘를 한 문장으로 갈무리하는 말로 맺어 주세요.',
      '문체: 따뜻한 존댓말로, 돌려 말하지 않는 직설적인 조언체를 쓰세요. 고전의 무게는 지키되 뜬구름 잡는 추상적 표현 대신 현실의 단어를 쓰세요. 분량은 1500~2000자 내외.',
      '없는 사실·수치·날짜는 지어내지 말고, 의학·법률·투자를 단정하지 마세요. 마지막에 전통 주역 관점의 참고 해석임을 한 문장으로 밝혀 주세요.'
    ].join('\n');

    var html = ''
      + '<div class="tc-ink-bloom-wrap">'
        + '<div class="tc-ink-hex" style="filter:url(#inkFilter) drop-shadow(0 0 12px rgba(255,200,40,.6))">' + hexChar + '</div>'
        + '<div class="tc-ink-name">『 ' + hexName + ' 』</div>'
        + '<div style="text-align:center;font-size:.8rem;color:rgba(200,160,50,.6);letter-spacing:2px;margin-top:2px;">六十四卦 · 高山 神託 · 고산의 신탁</div>'
      + '</div>'
      + '<div class="tc-divider"></div>'

      // 🎋 Section 1: 질문의 메아리
      + '<div class="tc-section" style="border-left:3px solid #8db87a;animation-delay:.05s">'
        + '<div class="tc-section-title" style="color:#a8d8a8;">🎋 질문의 메아리: 기운의 갈래</div>'
        + '<div style="font-size:0.9rem;color:#ddf0dd;line-height:1.85;font-style:italic;word-break:keep-all;">'
          + echoText
        + '</div>'
      + '</div>'

      // 🔮 Section 2: 대성괘
      + '<div class="tc-section" style="border-left:3px solid #ffd700;animation-delay:.15s">'
        + '<div class="tc-section-title" style="color:#ffd700;">🔮 오늘의 대성괘(大成卦): 하늘의 답</div>'
        + '<div style="display:flex;justify-content:center;gap:24px;margin:10px 0 14px;font-size:0.9rem;">'
          + '<div style="text-align:center;"><div style="font-size:0.72rem;color:#888;margin-bottom:3px;">상괘(上卦) · 현재의 표면</div><strong style="color:#FFA500;">' + upper.sym + ' ' + upper.name + '</strong></div>'
          + '<div style="width:1px;background:rgba(255,215,0,0.3);height:32px;"></div>'
          + '<div style="text-align:center;"><div style="font-size:0.72rem;color:#888;margin-bottom:3px;">하괘(下卦) · 내면의 뿌리</div><strong style="color:#FFA500;">' + lower.sym + ' ' + lower.name + '</strong></div>'
        + '</div>'
        + '<div style="font-size:0.9rem;color:#D1D5DB;line-height:1.85;word-break:keep-all;">' + wisdom.summary + '</div>'
        + '<div class="tc-oracle-quote">"' + wisdom.advice + '"</div>'
      + '</div>'

      // ☯️ Section 3: 체용(體用)의 형세
      + (relation
        ? '<div class="tc-section" style="border-left:3px solid #82ccdd;animation-delay:.25s">'
          + '<div class="tc-section-title" style="color:#a9dce8;">☯️ 체용(體用)의 형세: 겉과 속의 관계</div>'
          + '<div style="font-size:0.88rem;color:#cfe6ee;line-height:1.8;margin-bottom:10px;font-weight:700;word-break:keep-all;">' + relation.title + '</div>'
          + '<div style="font-size:0.9rem;color:#D1D5DB;line-height:1.85;word-break:keep-all;">' + relation.text + '</div>'
        + '</div>'
        : '')

      // 🔥 Section 4: 비책
      + '<div class="tc-section" style="border-left:3px solid #f08080;animation-delay:.35s">'
        + '<div class="tc-section-title" style="color:#f08080;">🔥 집중된 통찰: 비책(秘策)</div>'
        + '<div style="font-size:0.9rem;color:#D1D5DB;line-height:1.85;margin-bottom:12px;word-break:keep-all;">' + biStrategy + '</div>'
        + '<div style="background:rgba(255,200,80,0.06);border:1px dashed rgba(255,200,80,0.3);border-radius:9px;padding:12px 14px;font-size:0.87rem;color:#e8d090;line-height:1.75;word-break:keep-all;">'
          + '⚡ ' + changingNote
        + '</div>'
      + '</div>'

      // 📊 Section 5: 분야별 통변
      + '<div class="tc-section" style="border-left:3px solid #e8b840;animation-delay:.45s">'
        + '<div class="tc-section-title" style="color:#f0c95c;">📊 분야별 통변(通變): 다섯 갈래의 형세</div>'
        + '<div style="font-size:0.85rem;color:#b9a887;line-height:1.7;word-break:keep-all;">겉은 지금 눈에 보이는 모습이고, 속은 그것을 떠받치는 힘입니다. 묻는 일에 맞는 칸을 읽으십시오.</div>'
        + '<div class="tc-cat-grid">'
          + catRows.map(function(r) {
            if (r.up === r.lo) return _tcCat(r.label, '겉과 속이 하나: <strong style="color:#e8c98a;">' + r.up + '</strong>');
            return _tcCat(r.label, '겉: <strong style="color:#e8c98a;">' + r.up + '</strong><br>속: <strong style="color:#e8c98a;">' + r.lo + '</strong>');
          }).join('')
        + '</div>'
      + '</div>'

      // 🧭 Section 6: 물음에 답하는 옛 지혜
      + '<div class="tc-section" style="border-left:3px solid #d9b38c;animation-delay:.55s">'
        + '<div class="tc-section-title" style="color:#e8c9a0;">🧭 물음에 답하는 옛 지혜</div>'
        + '<div style="font-size:0.86rem;color:#c9b493;font-weight:700;margin-bottom:8px;">' + qWisdom.keyword + '</div>'
        + '<div style="font-size:0.9rem;color:#D1D5DB;line-height:1.85;word-break:keep-all;">' + qWisdom.advice + '</div>'
      + '</div>'

      // 📿 Section 7: 갈무리
      + '<div class="tc-section" style="border-left:3px solid #c792ea;animation-delay:.65s">'
        + '<div class="tc-section-title" style="color:#c792ea;">📿 갈무리: 운명의 한 줄</div>'
        + '<div style="background:rgba(199,146,234,0.07);border-left:3px solid rgba(199,146,234,0.5);padding:14px 16px;border-radius:0 10px 10px 0;font-size:0.9rem;color:#e8d8f0;line-height:1.85;font-style:italic;word-break:keep-all;">'
          + '&ldquo;' + aphorisms[aIdx] + '&rdquo;'
        + '</div>'
      + '</div>'

      + '<div id="tcAiPrompt" style="margin-top:4px;"></div>'

      + '<button class="tc-scroll-top-btn" onclick="(function(){var o=document.getElementById(\u0027juyukModalOverlay\u0027);if(o)window.scrollTo({top:o.offsetTop,behavior:\u0027smooth\u0027});})()" title="' + _tcText('scrollTopTitle') + '">' + _tcText('scrollTopButton') + '</button>'
      + '<button class="tc-share-btn" id="tcShareBtn" onclick="tcShareResult()">' + _tcText('shareButton') + '</button>'
      + '<button class="tc-redo-btn" onclick="tcReset()">' + _tcText('redoButton') + '</button>'
      + '<button class="tc-home-btn" onclick="closeJuyukModal()">' + _tcText('homeButton') + '</button>';

    resultEl.innerHTML = html;
    resultEl.classList.add('show');
    resultEl.scrollTop = 0;

    // 공용 AI 프롬프트 카드(복사 + ChatGPT·제미나이·클로드·그록 열기) 마운트 — 무료, 결제 게이트 미호출
    _tcEnsureLlmReady(function () {
      var host = _tcEl('tcAiPrompt');
      if (host && window.CompatLlm && window.CompatLlm.mountCard) {
        window.CompatLlm.mountCard(host, {
          idPrefix: 'cdLlmJuyuk',
          title: '🔮 이 괘를 AI에게 더 깊이 물어보기 (ChatGPT · 제미나이 · 클로드 · 그록)',
          getPrompt: function () { return _tcAiPrompt; }
        });
      }
    });

    // 결과 표시 후 shell 버튼 touch-action 해제 → CSS 클래스 + inline style 이중으로 완전 보장
    var shellBtn = _tcEl('tcShellBtn');
    var wrap = _tcEl('tcWrap');
    if (shellBtn) {
      shellBtn.style.touchAction = 'pan-y';
      shellBtn.style.pointerEvents = 'none';
    }
    if (wrap) wrap.classList.add('tc-wrap--answered');

    // 결과 표시 후 결과 상단으로 스크롤
    setTimeout(function() {
      resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  function _tcCat(label, desc) {
    return '<div class="tc-cat-item"><div class="tc-cat-badge">' + label + '</div><div class="tc-cat-desc">' + desc + '</div></div>';
  }

  window.tcReset = function() {
    var resultEl = _tcEl('tcResult');
    var btn = _tcEl('tcShellBtn');
    var canvas = _tcEl('tcCrackCanvas');
    if (resultEl) { resultEl.classList.remove('show'); resultEl.innerHTML = ''; }
    if (btn) {
      btn.classList.remove('cracked');
      // touch-action 복구: pan-y로 수직 스크롤 허용 유지
      btn.style.touchAction = 'pan-y';
      btn.style.pointerEvents = '';
    }
    var wrap = _tcEl('tcWrap');
    if (wrap) wrap.classList.remove('tc-wrap--answered');
    if (canvas) { var ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height); }
    _resetShell();
    _TC_STATE = 'IDLE';
  };

  window.tcShareResult = function() {
    var hexName = document.querySelector('.tc-ink-name');
    var name = hexName ? hexName.textContent.replace(/[『』\s]/g, '') : _tcText('oracleFallback');
    var qEl = document.getElementById('ichingQuestion');
    var q = qEl && qEl.value.trim() ? '"' + qEl.value.trim() + '" — ' : '';
    var text = _tcText('sharePrefix') + q + name + '\n' + _tcText('shareSuffix');
    if (navigator.share) {
      navigator.share({ title: _tcText('shareTitle') + name, text: text }).catch(function(){});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function() {
        var btn = document.getElementById('tcShareBtn');
        if (btn) { btn.textContent = _tcText('copied'); setTimeout(function(){ btn.textContent = _tcText('shareButton'); }, 2000); }
      }).catch(function(){});
    }
  };

})();
