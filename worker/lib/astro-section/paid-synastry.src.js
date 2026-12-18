// 점성술 시나스트리 궁합(유명인 compat-astro-synastry · 직접 입력 compat-astro-direct-synastry) 유료 본문 — 서버 전용 정본.
// js/saju-engine.js renderAstroInsightLegacyNeon 의 시나스트리 계산(_sy*)·포함 프롬프트 카드와
// _astroPickCelebCore/_astroDirectSynastryCore 본문 줄을 그대로 옮겼다. 브라우저에는 무료 목록·입력 칸과 결제 게이트만 남는다.
// 바뀐 것은 셋뿐이다: ① 차트는 인자로 받는다(서버 Swiss 계산), ② DOM 쓰기 대신 본문·결과·프롬프트 payload 를 돌려준다,
// ③ 직접 입력 상대 이름을 HTML 에 넣을 때 이스케이프한다(보통 이름은 결과가 같다).
// 유명인 자료(CELEBS·COUNTRY_CONFIG)와 _sajuEngineText 는 scripts/extract-astro-section-runtime.mjs 가 원본에서 복사한다.
// 모듈이 아닌 조각이라 아래 이름들은 synastry-runtime.generated.mjs 안에서 같은 함수 스코프로 묶인다(verify-worker-no-undef 용 선언).
/* global window, CELEBS, COUNTRY_CONFIG, _sajuEngineText */
    function _syNorm(v){ var n = v % 360; return n < 0 ? n + 360 : n; }
    function _syDiff(a,b){ var d = Math.abs(_syNorm(a)-_syNorm(b)); return d > 180 ? 360 - d : d; }
    function _syLonFromSignObj(s){ return (s && s.idx != null && s.deg != null) ? _syNorm(s.idx * 30 + s.deg) : null; }
    function _syPlanetLon(chartObj, key){
      if(key === 'Sun') return _syLonFromSignObj(chartObj.sun);
      if(key === 'Moon') return _syLonFromSignObj(chartObj.moon);
      var p = chartObj.planets && chartObj.planets[key] ? chartObj.planets[key].sign : null;
      return _syLonFromSignObj(p);
    }
    function _sySignIdx(chartObj, key){
      if(key === 'Sun') return (chartObj.sun && chartObj.sun.idx != null) ? chartObj.sun.idx : null;
      if(key === 'Moon') return (chartObj.moon && chartObj.moon.idx != null) ? chartObj.moon.idx : null;
      return (chartObj.planets && chartObj.planets[key] && chartObj.planets[key].sign && chartObj.planets[key].sign.idx != null)
        ? chartObj.planets[key].sign.idx : null;
    }
    function _sySignName(chartObj, key){
      if(key === 'Sun') return chartObj.sun ? chartObj.sun.sign : '?';
      if(key === 'Moon') return chartObj.moon ? chartObj.moon.sign : '?';
      return (chartObj.planets && chartObj.planets[key] && chartObj.planets[key].sign) ? chartObj.planets[key].sign.sign : '?';
    }
    function _syAspect(diff){
      var defs = [
        {deg:0, name:'합(Conjunction)', symbol:'☌', maxOrb:8, base:10, color:'#fbbf24'},
        {deg:60, name:'육합(Sextile)', symbol:'⚹', maxOrb:4, base:5, color:'#34d399'},
        {deg:90, name:'직각(Square)', symbol:'□', maxOrb:6, base:-6, color:'#f87171'},
        {deg:120, name:'삼합(Trine)', symbol:'△', maxOrb:6, base:8, color:'#b4bfff'},
        {deg:150, name:'퀸컨스(Quincunx)', symbol:'⚻', maxOrb:3, base:-2, color:'#fb923c'},
        {deg:180, name:'충(Opposition)', symbol:'☍', maxOrb:7, base:-5, color:'#fb923c'}
      ];
      for(var i=0;i<defs.length;i++){
        var orb = Math.abs(diff - defs[i].deg);
        if(orb <= defs[i].maxOrb){
          return {
            name: defs[i].name,
            symbol: defs[i].symbol,
            orb: orb,
            maxOrb: defs[i].maxOrb,
            base: defs[i].base,
            color: defs[i].color
          };
        }
      }
      return null;
    }
    function _syPairWeight(a,b){
      var k = [a,b].sort().join('-');
      var map = {
        'Moon-Sun':1.55,
        'Mars-Venus':1.45,
        'Sun-Sun':1.2,
        'Moon-Moon':1.2,
        'Moon-Venus':1.2,
        'Moon-Mars':1.15,
        'Sun-Venus':1.1,
        'Sun-Mars':1.1,
        'Mars-Mars':1.0,
        'Venus-Venus':1.0
      };
      return map[k] || 0.9;
    }
    function _syScore(myChart, otherChart){
      function _syOverlayTuning(){
        var mode = (typeof window !== 'undefined' && window._SY_OV_TUNE) ? String(window._SY_OV_TUNE) : 'balanced';
        var preset = {
          soft:{ posMul:0.72, negMul:0.68, scale:0.75, maxPerDir:2.2, mode:'soft' },
          balanced:{ posMul:0.90, negMul:0.82, scale:0.85, maxPerDir:2.4, mode:'balanced' },
          aggressive:{ posMul:1.12, negMul:1.00, scale:1.00, maxPerDir:2.8, mode:'aggressive' }
        };
        return preset[mode] || preset.balanced;
      }
      var ovTune = _syOverlayTuning();
      var keys = ['Sun','Moon','Venus','Mars'];
      var labels = {Sun:'☀ 태양',Moon:'☽ 달',Venus:'♀ 금성',Mars:'♂ 화성'};
      var rows = [];
      var score = 0;
      var maxAbs = 0;
      for(var i=0;i<keys.length;i++){
        for(var j=0;j<keys.length;j++){
          var mk = keys[i], ok = keys[j];
          var ml = _syPlanetLon(myChart, mk), ol = _syPlanetLon(otherChart, ok);
          if(ml == null || ol == null) continue;
          var d = _syDiff(ml, ol);
          var asp = _syAspect(d);
          var w = _syPairWeight(mk, ok);
          maxAbs += 10 * w;
          if(!asp) continue;
          var tightness = 1 - (asp.orb / asp.maxOrb) * 0.35;
          var s = asp.base * w * tightness;
          score += s;
          rows.push({
            mk: mk, ok: ok,
            pair: '내 ' + labels[mk] + ' × 상대 ' + labels[ok],
            asp: asp,
            weighted: s
          });
        }
      }
      function _ovBonus(h, pn){
        var t = {
          Sun:{5:1.6,7:2.4,8:2.0,11:1.2,12:-0.8},
          Moon:{4:1.4,5:1.2,7:2.6,8:2.2,12:-1.0},
          Venus:{2:1.0,5:2.0,7:2.8,8:2.4,12:-0.9},
          Mars:{5:1.2,6:-0.8,7:1.2,8:1.8,12:-1.1}
        };
        var base = (t[pn] && t[pn][h]) ? t[pn][h] : 0;
        if(base === 0) return 0;
        var mul = base > 0 ? ovTune.posMul : ovTune.negMul;
        return base * mul * ovTune.scale;
      }
      var ovPlanets = ['Sun','Moon','Venus','Mars'];
      var ovScore = 0;
      var ovMax = 0;
      var ascMy = (myChart.asc && myChart.asc.idx != null) ? myChart.asc.idx : null;
      var ascOt = (otherChart.asc && otherChart.asc.idx != null) ? otherChart.asc.idx : null;
      for(var oi=0; oi<ovPlanets.length; oi++){
        var pn = ovPlanets[oi];
        var myIdx = _sySignIdx(myChart, pn);
        var otIdx = _sySignIdx(otherChart, pn);
        var hMyToOt = _syWsHouseOf(myIdx, ascOt);
        var hOtToMy = _syWsHouseOf(otIdx, ascMy);
        var b1 = _ovBonus(hMyToOt, pn);
        var b2 = _ovBonus(hOtToMy, pn);
        ovScore += b1 + b2;
        ovMax += ovTune.maxPerDir * 2;
      }

      score += ovScore;
      maxAbs += ovMax;

      rows.sort(function(a,b){ return a.asp.orb - b.asp.orb; });
      var syn = maxAbs > 0 ? Math.round(50 + (score / maxAbs) * 50) : 50;
      syn = Math.max(0, Math.min(100, syn));
      var ovNorm = ovMax > 0 ? (ovScore / ovMax) : 0;
      return { score: syn, rows: rows, rawScore: score, maxAbs: maxAbs, overlayScore: ovScore, overlayNorm: ovNorm, overlayMode: ovTune.mode };
    }
    function _syElementOfSignIdx(idx){
      var arr = ['불','흙','공기','물','불','흙','공기','물','불','흙','공기','물'];
      return arr[idx % 12];
    }
    function _syWsHouseOf(planetSignIdx, ascIdx){
      if(planetSignIdx == null || ascIdx == null) return null;
      return ((planetSignIdx - ascIdx + 12) % 12) + 1;
    }
    function _syHouseTheme(h){
      var map = {
        1:'정체성/첫인상',2:'가치/재정',3:'소통/이동',4:'가정/정서기반',
        5:'연애/창조성',6:'일상/건강',7:'파트너십',8:'친밀감/공동자원',
        9:'신념/확장',10:'사회적 목표',11:'우정/커뮤니티',12:'무의식/치유'
      };
      return map[h] || '해석 불가';
    }
    function _syTopAspectText(rows, positive){
      var arr = (rows || []).filter(function(r){ return positive ? r.weighted > 0 : r.weighted < 0; })
        .sort(function(a,b){ return Math.abs(b.weighted) - Math.abs(a.weighted); });
      if(!arr.length) return positive ? '강한 조화각 없음' : '강한 긴장각 없음';
      var r0 = arr[0];
      return r0.pair + ' · ' + r0.asp.name + ' · 오차 ' + r0.asp.orb.toFixed(2) + '°';
    }
    function _syTopAspect(rows, positive){
      var arr = (rows || []).filter(function(r){ return positive ? r.weighted > 0 : r.weighted < 0; })
        .sort(function(a,b){ return Math.abs(b.weighted) - Math.abs(a.weighted); });
      return arr.length ? arr[0] : null;
    }
    // 열두 방 이름. 프롬프트 payload 는 _syHouseTheme 을 그대로 쓴다.
    var _syRooms = ['첫인상의 방','돈과 취향의 방','대화의 방','집의 방','연애의 방','일상의 방','짝의 방','비밀의 방','여행과 배움의 방','일과 명예의 방','친구의 방','꿈과 잠의 방'];
    // 금성이 든 방 — 사랑이 자라는 자리.
    var _syVenusRoom = [
      '첫눈에 얼굴과 분위기로 마음을 빼앗는 자리예요. 만날 때마다 오늘 달라진 점을 알아봐 주세요.',
      '맛있는 것, 좋은 물건, 함께 쓰는 돈에서 애정이 자라요. 작은 선물 하나가 긴 고백보다 깊이 남아요.',
      '끝없이 이어지는 대화가 곧 사랑이에요. 짧은 안부 한 줄이 하루의 설렘을 만들어요.',
      '같이 밥을 짓고 한 소파에 기대는 시간에 사랑이 깊어져요. 서로의 집이 가장 좋은 데이트 장소예요.',
      '연애의 불꽃이 가장 화려하게 피는 자리예요. 놀고 웃고 춤추는 날마다 첫날처럼 설레요.',
      '챙겨 주는 손길로 사랑을 말하는 자리예요. 약을 사다 주고 일정을 맞춰 주는 사소한 일이 가장 로맨틱해요.',
      '서로를 짝으로 알아보는 자리예요. 나란히 서면 한 쌍으로 보이고, 약속을 맺고 싶은 마음도 빨리 자라요.',
      '깊은 밤의 끌림이 켜지는 자리예요. 남에게 못 할 이야기를 나누며 사이가 단단해져요.',
      '낯선 도시와 새로운 배움에서 사랑이 자라요. 함께 떠나는 여행마다 서로에게 다시 반해요.',
      '서로의 꿈과 일을 존경하며 반하는 자리예요. 성취를 함께 축하하는 날이 가장 달콤해요.',
      '친구처럼 편한 웃음에서 사랑이 시작돼요. 같은 모임과 같은 취미가 두 사람을 오래 묶어 줘요.',
      '말보다 눈빛과 침묵으로 통하는 자리예요. 둘만 아는 조용한 시간이 사랑을 지켜 줘요.'
    ];
    // 태양이 든 방 — 함께 일할 때 빛나는 무대.
    var _sySunRoom = [
      '함께 일하면 앞에 나서는 힘이 살아나요. 첫 미팅과 발표를 같이 맡으세요.',
      '함께 일하면 돈이 되는 감각이 살아나요. 예산과 가격 정하는 일을 같이 맡으세요.',
      '함께 일하면 말과 글이 빨라져요. 기획과 소개 글을 같이 쓰세요.',
      '함께 일하면 바탕을 다지는 힘이 나와요. 사람을 돌보고 공간을 꾸리는 일이 잘 맞아요.',
      '함께 일하면 아이디어가 춤을 춰요. 만들고 보여 주는 일에서 손발이 맞아요.',
      '함께 일하면 하루의 순서가 잡혀요. 할 일 목록을 나누고 끝낸 것을 같이 지우세요.',
      '함께 일하면 정식 파트너가 돼요. 역할을 종이에 적고 이름을 나란히 올리세요.',
      '함께 일하면 돈과 책임을 나누는 큰일까지 손을 대요. 정산 날짜와 몫을 처음에 적어 두세요.',
      '함께 일하면 판이 넓어져요. 공부, 출판, 해외처럼 멀리 뻗는 일을 꺼내 보세요.',
      '함께 일하면 이름이 알려져요. 목표와 마감일을 정하고 앞으로 나서는 일을 맡으세요.',
      '함께 일하면 사람이 모여요. 소개하고 연결하는 일에서 가장 큰 힘이 나요.',
      '함께 일하면 보이지 않는 곳에서 힘이 나요. 조사하고 다듬는 일을 조용히 함께 하세요.'
    ];
    // 태양 별자리 원소 짝. 열쇠는 [내 원소, 상대 원소].sort().join('-') 순서다.
    var _syElementPair = {
      '공기-공기': { light:'바람과 바람이 만났어요. 대화가 끊이지 않고, 같이 있으면 생각이 높이 날아올라요.', shadow:'말은 많은데 속마음은 뒤로 밀려요. 중요한 감정을 농담으로 넘기다 서운함이 쌓여요.', remedy:'일주일에 한 번은 휴대폰을 내려놓고 요즘 힘든 일 하나를 털어놓으면 도움이 돼요.' },
      '공기-물': { light:'바람이 물결을 일으켜요. 한 사람은 생각을 열어 주고 한 사람은 마음을 열어 줘요.', shadow:'바람은 말로 풀고 물은 느낌으로 풀어요. 설명을 다 듣고도 위로받지 못한 쪽이 외로워져요.', remedy:'해결책보다 “그랬구나” 한마디를 먼저 건네면 도움이 돼요.' },
      '공기-불': { light:'바람이 불꽃을 키워요. 한 사람이 떠올린 생각을 다른 한 사람이 바로 저질러서, 만나면 늘 새로운 일이 생겨요.', shadow:'불이 번지듯 계획이 커져 둘 다 지쳐요.', remedy:'새 일을 벌이기 전에 하던 일 하나를 먼저 끝내면 도움이 돼요.' },
      '공기-흙': { light:'바람이 씨앗을 나르고 흙이 받아 키워요. 떠올리는 사람과 이루는 사람이 만났어요.', shadow:'바람은 새것을 찾고 흙은 확실한 것을 찾아요. 한쪽은 답답하고 한쪽은 불안해요.', remedy:'새로운 시도는 기한을 정해 작게 해 보면 도움이 돼요.' },
      '물-물': { light:'두 강물이 만나 한 바다가 돼요. 말하지 않아도 서로의 기분을 알아채요.', shadow:'한 사람이 가라앉으면 함께 가라앉아 마음이 지쳐요.', remedy:'마음이 무거운 날에는 나란히 걷거나 집을 치우며 몸을 움직이면 도움이 돼요.' },
      '물-불': { light:'물과 불이 만나 하얀 김이 피어올라요. 나에게 없는 온도라서 눈을 뗄 수 없어요.', shadow:'불은 곧바로 말하고 물은 속으로 앓아요. 센 말 한마디에 물이 식고 오해가 남아요.', remedy:'화가 난 날의 이야기는 하룻밤 자고 나서 꺼내면 도움이 돼요.' },
      '물-흙': { light:'강물이 흙을 적셔 꽃을 피워요. 한 사람은 기댈 언덕이 되고 한 사람은 마음을 촉촉하게 적셔 줘요.', shadow:'흙이 무뚝뚝해지면 물은 사랑이 식었다고 오해해요.', remedy:'고마운 마음을 하루 한 번 말로 꺼내면 도움이 돼요.' },
      '불-불': { light:'두 불꽃이 만나 밤하늘이 환해져요. 열정도 용기도 두 배가 돼요.', shadow:'둘 다 앞장서려 해서 주도권을 두고 부딪혀요.', remedy:'맡을 일을 반씩 나누고, 맡긴 일에는 참견하지 않으면 도움이 돼요.' },
      '불-흙': { light:'불이 흙을 구워 단단한 그릇을 빚어요. 열정과 끈기가 만나 오래 남는 것을 만들어요.', shadow:'불은 벌써 뛰는데 흙은 아직 신발 끈을 매요. 빠른 쪽은 답답하고 느린 쪽은 압박을 느껴요.', remedy:'큰 결정은 하루 묵힌 뒤에 정하면 도움이 돼요.' },
      '흙-흙': { light:'두 산이 나란히 서 있어요. 약속을 지키고 천천히 쌓아 올리는 사이예요.', shadow:'편한 길만 고르다 사이가 심심해지고, 둘 다 고집을 꺾지 않아요.', remedy:'한 달에 한 번은 처음 가 보는 곳을 고르면 도움이 돼요.' }
    };
    var _syWho = { me:{ sub:'내가', top:'나는', obj:'나를', poss:'내' }, you:{ sub:'상대가', top:'상대는', obj:'상대를', poss:'상대의' } };
    // 행성 짝 읽기. x 는 앞 행성의 주인, y 는 뒤 행성의 주인. tag 는 각도표의 짧은 이름.
    var _syPair = {
      'Sun-Sun': { tag:['같은 박자','주인공이 둘'], soft:function(){ return '두 태양이 같은 박자로 떠올라요. 하고 싶은 것과 자랑스러워하는 것이 닮아, 함께 있으면 서로의 어깨가 펴져요.'; }, hard:function(){ return '두 태양이 한 하늘에서 자리를 다퉈요. 둘 다 주인공이라 작은 결정에서도 고집이 맞서요.'; }, help:'결정할 일을 나눠서 한 번씩 번갈아 정하면 도움이 돼요.' },
      'Sun-Moon': { tag:['마음이 놓이는 빛','뜻과 기분의 엇갈림'], soft:function(x,y){ return x.poss+' 태양이 '+y.poss+' 달을 비춰요. '+x.sub+' 방향을 잡으면 '+y.top+' 마음을 놓고, '+y.sub+' 건네는 다정함이 '+x.obj+' 다시 빛나게 해요.'; }, hard:function(x,y){ return x.poss+' 태양과 '+y.poss+' 달이 등을 지고 떠 있어요. '+x.sub+' 뜻을 세우는 순간 '+y.top+' 마음이 밀려난 듯 서운해요.'; }, help:'결정을 꺼내기 전에 서로의 기분부터 한마디씩 나누면 도움이 돼요.' },
      'Sun-Venus': { tag:['반하는 눈빛','빛에 가린 애정'], soft:function(x,y){ return x.poss+' 태양이 '+y.poss+' 금성을 환하게 비춰요. '+y.top+' '+x.poss+' 당당함에 반하고, '+x.top+' '+y.poss+' 애정 속에서 더 빛나요.'; }, hard:function(x,y){ return x.poss+' 태양이 너무 밝아 '+y.poss+' 금성이 빛을 잃어요. '+x.sub+' 앞장서 이끌수록 '+y.poss+' 마음에는 서운함이 남아요.'; }, help:'고마웠던 일을 하루에 하나씩 말로 남기면 도움이 돼요.' },
      'Sun-Mars': { tag:['일이 붙는 불씨','자존심 대결'], soft:function(x,y){ return y.poss+' 화성이 '+x.poss+' 태양에 불을 붙여요. '+x.sub+' 마음먹은 일을 '+y.sub+' 바로 움직이게 만들어, 둘이 나서면 일이 빨라져요.'; }, hard:function(x,y){ return y.poss+' 화성이 '+x.poss+' 태양과 칼끝을 맞대요. 승부욕이 같은 자리에서 켜져 사소한 말도 갈등으로 번져요.'; }, help:'이기는 말 대신 원하는 것 한 가지만 부탁하면 도움이 돼요.' },
      'Moon-Moon': { tag:['같은 물결','엇갈린 밤'], soft:function(){ return '두 달이 같은 물결로 차올라요. 말하지 않아도 기운 없는 날을 알아보고, 쉬는 방식까지 닮았어요.'; }, hard:function(){ return '두 달이 서로 다른 밤에 차올라요. 한 사람이 안기고 싶은 날 다른 한 사람은 혼자 있고 싶어, 서운함이 쌓여요.'; }, help:'위로가 필요한 날인지 혼자 쉴 날인지 먼저 말해 주면 도움이 돼요.' },
      'Moon-Venus': { tag:['달콤한 손길','빗나간 애정'], soft:function(x,y){ return y.poss+' 금성이 '+x.poss+' 달을 어루만져요. '+y.poss+' 말투와 손길이 '+x.poss+' 마음에 곧장 닿아, 함께 있는 시간이 편안하고 달콤해요.'; }, hard:function(x,y){ return y.poss+' 금성이 '+x.poss+' 달을 비껴가요. '+y.top+' 사랑을 건넸는데, '+x.sub+' 바라던 모양이 아니라 서운함이 남아요.'; }, help:'받고 싶은 애정 표현을 한 가지씩 구체적으로 알려 주면 도움이 돼요.' },
      'Moon-Mars': { tag:['든든한 방패','찌르는 한마디'], soft:function(x,y){ return y.poss+' 화성이 '+x.poss+' 달을 지켜요. '+x.sub+' 움츠러들 때 '+y.sub+' 먼저 나서고, 그 든든함에 '+x.poss+' 마음이 풀려요.'; }, hard:function(x,y){ return y.poss+' 화성이 '+x.poss+' 달을 찔러요. '+y.poss+' 짧고 센 한마디가 '+x.poss+' 마음에 오래 남아 불안을 키워요.'; }, help:'목소리가 높아지면 십 분만 떨어져 있다가 첫마디를 다시 고르면 도움이 돼요.' },
      'Venus-Venus': { tag:['같은 취향','다른 꽃'], soft:function(){ return '두 금성이 같은 향기를 좋아해요. 먹는 것도 떠나는 곳도 선물 취향도 겹쳐, 만나는 날이 늘 즐거워요.'; }, hard:function(){ return '두 금성이 서로 다른 꽃을 골라요. 애정 표현도 돈 쓰는 기준도 달라, 작은 선물 하나에서 오해가 생겨요.'; }, help:'기념일과 데이트 비용의 기준을 함께 정해 두면 도움이 돼요.' },
      'Venus-Mars': { tag:['타오르는 끌림','엇갈린 속도'], soft:function(x,y){ return y.poss+' 화성이 '+x.poss+' 금성 곁에서 타올라요. '+y.sub+' 먼저 다가서고 '+x.sub+' 매력으로 답하면서, 둘 사이에 금세 불이 붙어요.'; }, hard:function(x,y){ return y.poss+' 화성이 '+x.poss+' 금성을 스치며 불똥을 튀겨요. 끌리는 만큼 속도가 달라서, '+y.top+' 조급하고 '+x.top+' 한 걸음 물러나요.'; }, help:'만나는 횟수와 연락하는 시간을 미리 정하면 도움이 돼요.' },
      'Mars-Mars': { tag:['같은 북소리','같은 문 앞'], soft:function(){ return '두 화성이 같은 북소리에 움직여요. 일을 벌이는 속도와 쉬는 때가 맞아, 함께 시작한 일에 힘이 붙어요.'; }, hard:function(){ return '두 화성이 같은 문 앞에서 부딪혀요. 화가 나는 순간도 화를 푸는 방식도 달라 다툼이 길어져요.'; }, help:'다툰 날에는 다시 이야기할 시간을 정해 두면 도움이 돼요.' }
    };
    var _syPlanetOrder = ['Sun','Moon','Venus','Mars'];
    function _syPairOf(row){
      var meFirst = _syPlanetOrder.indexOf(row.mk) <= _syPlanetOrder.indexOf(row.ok);
      return { def:_syPair[(meFirst ? row.mk+'-'+row.ok : row.ok+'-'+row.mk)], x:meFirst ? _syWho.me : _syWho.you, y:meFirst ? _syWho.you : _syWho.me };
    }
    function _syPairTag(row){ return _syPairOf(row).def.tag[row.weighted > 0 ? 0 : 1]; }
    function _syRoomLine(who, host, planet, house){ return who.poss+' '+planet+'은 '+host.poss+' '+house+'번째 방, '+_syRooms[house-1]+'에 들어 있어요. '; }
    function _syBuildNarrative(meta){
      var score = meta.score || 50;
      var rel;
      if(score >= 85) rel = '같은 별을 보는 인연 - 마음과 취향과 걸음이 한 방향으로 흘러요.';
      else if(score >= 70) rel = '함께 자라는 인연 - 바탕이 단단하고, 다투어도 금세 제자리로 돌아와요.';
      else if(score >= 55) rel = '불꽃이 튀는 인연 - 당기는 힘도 밀어내는 힘도 커서, 함께 있으면 심심할 틈이 없어요.';
      else if(score >= 40) rel = '박자를 맞추는 인연 - 서로 다른 별 아래 태어났어요. 말로 맞춘 만큼 가까워져요.';
      else rel = '숙제를 안은 인연 - 서로 다른 규칙을 들고 만났어요. 지킬 선을 먼저 정하면 도움이 돼요.';

      var love = '두 하늘 사이에 저절로 이어지는 각도는 없어요. 함께 보낸 시간이 하나씩 별이 되어 두 사람만의 별자리를 만들어요.';
      if(meta.support){ var s0 = _syPairOf(meta.support); love = s0.def.soft(s0.x, s0.y); }
      // 상대의 태어난 시각을 모르면 상대의 방은 읽지 않고, 내 하늘에 들어온 상대의 별로 읽는다.
      var venusHouse = meta.myVenusHouse || meta.theirVenusHouse, venusMine = !!meta.myVenusHouse;
      if(venusHouse) love += ' ' + _syRoomLine(venusMine ? _syWho.me : _syWho.you, venusMine ? _syWho.you : _syWho.me, '금성', venusHouse) + _syVenusRoom[venusHouse-1];

      var sunHouse = meta.mySunHouse || meta.theirSunHouse, sunMine = !!meta.mySunHouse;
      var busi = sunHouse
        ? _syRoomLine(sunMine ? _syWho.me : _syWho.you, sunMine ? _syWho.you : _syWho.me, '태양', sunHouse) + _sySunRoom[sunHouse-1]
        : '두 태양이 저마다의 자리에서 빛나요. 맡은 일을 나누어 각자 끝내고, 마지막에 합치세요.';

      var spirit = meta.overlayNorm == null ? '' : (meta.overlayNorm > 0.14)
        ? '서로의 하늘에서 사랑을 맡은 방에 별이 들어 있어요. 만날수록 깊이 빠져드는 인연이에요. '
        : (meta.overlayNorm < -0.08)
          ? '서로의 하늘에서 일하는 방과 쉬는 방에 별이 몰려 있어요. 오래 붙어 있으면 지치니, 일주일에 하루는 각자 보내면 도움이 돼요. '
          : '사랑의 방과 생활의 방에 별이 고르게 나뉘어 있어요. 설레는 날도 평범한 날도 함께 보내는 인연이에요. ';
      if(meta.challenge){ var c0 = _syPairOf(meta.challenge); spirit += c0.def.hard(c0.x, c0.y) + ' ' + c0.def.help; }
      else spirit += '두 하늘 사이에 날을 세우는 각도가 없어요. 잔잔한 사이일수록 한 달에 한 번은 처음 해 보는 일을 함께 하세요.';

      return { relType: rel, loveDesc: love, busDesc: busi, spiritDesc: spirit };
    }
    function _syScoreBasis(rows, best, worst, noHouses){
      var good = rows.filter(function(r){ return r.weighted > 0; }).length;
      return '태양·달·금성·화성을 서로 겹치면 별의 짝이 열여섯 개 나와요. 두 사람은 그중 <b>'+rows.length+'쌍</b>이 각도를 맺었고, 끌어당기는 짝이 <b>'+good+'쌍</b>, 엇갈리는 짝이 <b>'+(rows.length-good)+'쌍</b>이에요. '+(noHouses ? '두 사람 모두 태어난 시각을 몰라 방은 더하지 않고 이 각도로만 점수를 냈어요.' : '여기에 서로의 방에 든 별을 더해 점수를 냈어요.')+'<br>'
        +'가장 강한 조화: '+best+'<br>가장 강한 긴장: '+worst;
    }
    function _syOverlayLines(list){
      return list.filter(function(item){ return item[2]; }).map(function(item){ return item[0]+' → '+item[1]+' <b>'+item[2]+'번째 방</b> · '+_syRooms[item[2]-1]; }).join('<br>');
    }
    // ── 4판(honestHouses) 전용. 옛 판은 이 함수들을 부르지 않거나, 불러도 옛 값 그대로를 돌려준다 ──
    // 태어난 시각을 모르는 사람의 상승궁은 정오로 둔 값이라 방(하우스)을 정하지 않는다.
    function _syWithoutAsc(chartObj){ var out = {}; for (var k in chartObj) { if (Object.prototype.hasOwnProperty.call(chartObj, k)) out[k] = chartObj[k]; } out.asc = null; return out; }
    function _syCelebTimeExact(rec){ return !!(rec && (rec.timeKnown === true || ((rec.hour != null && rec.minute != null) && (rec.hour !== 12 || rec.minute !== 0)))); }
    function _syOverlayOr(lines, honest){
      return lines || !honest ? lines : '두 사람 모두 태어난 시각을 몰라 방(하우스)은 정할 수 없어요. 서로의 별이 맺은 위의 각도가 두 사람 사이를 말해 줘요.';
    }
    function _syHouseNote(noMine, noTheirs){
      if (noMine && noTheirs) return '두 사람 모두 태어난 시각을 몰라 하우스는 쓰지 않고, 행성끼리의 각도로만 계산했습니다.';
      if (noTheirs) return '상대의 태어난 시각이 입력되지 않아(기본값 12:00) 상대의 하우스는 쓰지 않았습니다. 내 하우스는 내 태어난 시각으로 계산했습니다.';
      if (noMine) return '내 태어난 시각을 몰라 내 하우스는 쓰지 않았습니다. 상대의 하우스는 상대의 태어난 시각으로 계산했습니다.';
      return '하우스는 두 사람의 태어난 시각으로 계산했습니다.';
    }
    function _syTimeMeta(noMine, noTheirs, celeb){
      var text = noMine && noTheirs ? (celeb ? '태어난 시각이 전해지지 않는 사람이고 내 태어난 시각도 몰라, 서로의 방(하우스)은 읽지 않고 별끼리 맺은 각도로만 읽어요.' : '두 사람 모두 태어난 시각을 몰라 서로의 방(하우스)은 읽지 않고, 별끼리 맺은 각도로만 읽어요.')
        : noTheirs ? (celeb ? '태어난 시각이 전해지지 않는 사람이에요. 상대의 방은 읽지 않고, 상대의 별이 내 하늘의 방에 들어온 모습으로 읽어요.' : '태어난 시각이 입력되지 않아(기본값 12:00) 상대의 방은 읽지 않았어요. 상대의 별이 내 하늘의 방에 들어온 모습으로 읽어요.')
          : noMine ? '내 태어난 시각을 몰라 내 하늘의 방은 읽지 않았어요. 내 별이 상대의 방에 들어간 모습으로 읽어요.' : '';
      // 여러 줄 안내라 짧은 메타용 둥근 알약(.astro-syn-meta)이 아니라 머리 칸 한 줄 전체를 쓰는 글로 둔다.
      return text ? '<div data-astro-synastry-time-note style="flex:1 1 100%;font-size:13px;line-height:1.6;color:#cbd5e1;word-break:keep-all;overflow-wrap:break-word;">'+text+'</div>' : '';
    }
    var _syOverlayTip = '방은 태어난 순간 동쪽 지평선에서 하나씩 열려요. 태양이 든 방은 함께 활약하는 무대이고, 금성이 든 방은 사랑이 자라는 자리예요.';
    var _syOpening = '두 사람이 태어난 순간의 하늘을 한 장으로 겹쳤어요. 별빛이 모이는 곳과 엇갈리는 곳을 짚어 드릴게요.';

    function _astroHouseLabel(value) {
      var n = Number(value);
      if (!Number.isFinite(n) || n <= 0) return '-';
      return String(Math.trunc(n)) + 'H';
    }

    function _astroPromptEscapeHtml(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function _astroBuildIncludedSynastryPrompt(result) {
      var rel = result && typeof result === 'object' ? result : {};
      var partner = rel.partner || {};
      var overlay = rel.houseOverlay || {};
      var accuracyNotes = Array.isArray(rel.accuracyNotes) ? rel.accuracyNotes.filter(Boolean) : [];
      var partnerName = String(partner.name || '상대방');
      var score = Number.isFinite(Number(rel.score)) ? Math.round(Number(rel.score)) + '/100' : '점수 미확인';
      var sourceLabel = rel.source === 'celebrity' ? '셀럽 시나스트리' : (rel.source === 'direct' ? '직접 입력 시나스트리' : '시나스트리');
      var lines = [
        '당신은 상담 경험이 풍부한 서양 점성술사입니다. 아래 시나스트리 궁합 결과를 바탕으로 두 사람의 관계를 깊고 신중하게 분석해 주세요.',
        '근거 없는 단정은 피하고, 차트 근거 -> 관계 장면 -> 조율 행동 순서로 설명해 주세요.',
        '궁합 점수는 결론이 아니라 관계 지도의 압축값으로만 사용하고, 상대를 운명/악연으로 단정하지 마세요.',
        '',
        '[관계 기본값]',
        '- 분석 출처: ' + sourceLabel,
        '- 대상: 나와 ' + partnerName,
        '- 궁합 점수: ' + score,
        '- 관계 타입: ' + String(rel.relationType || '미확인'),
        '- 강점 각도: ' + String(rel.bestSupport || '강점 각도 미확인'),
        '- 보완 포인트: ' + String(rel.bestChallenge || '보완 포인트 미확인'),
        '',
        '[해석 우선순위]',
        '- 달: 정서 안정감, 불안 반응, 관계 회복 속도를 봅니다.',
        '- 금성: 호감 표현, 애정 언어, 서로에게 매력으로 느껴지는 방식을 봅니다.',
        '- 화성: 욕망, 행동 속도, 갈등이 켜지는 지점과 화해 에너지를 봅니다.',
        '- 하우스 오버레이: 두 사람이 서로의 삶에서 어느 무대를 자극하는지 봅니다.',
        '',
        '[상대 주요 배치]',
        '- 태양: ' + String(partner.sun || '-'),
        '- 달: ' + String(partner.moon || '-'),
        '- 금성: ' + String(partner.venus || '-'),
        '- 화성: ' + String(partner.mars || '-'),
        '',
        '[하우스 오버레이]',
        '- 내 태양이 상대 차트에서 놓이는 집: ' + String(overlay.mySunInPartnerHouse || '-'),
        '- 상대 태양이 내 차트에서 놓이는 집: ' + String(overlay.partnerSunInMyHouse || '-'),
        '- 내 달이 상대 차트에서 놓이는 집: ' + String(overlay.myMoonInPartnerHouse || '-'),
        '- 상대 달이 내 차트에서 놓이는 집: ' + String(overlay.partnerMoonInMyHouse || '-'),
        '- 내 금성이 상대 차트에서 놓이는 집: ' + String(overlay.myVenusInPartnerHouse || '-'),
        '- 상대 금성이 내 차트에서 놓이는 집: ' + String(overlay.partnerVenusInMyHouse || '-'),
        '- 내 화성이 상대 차트에서 놓이는 집: ' + String(overlay.myMarsInPartnerHouse || '-'),
        '- 상대 화성이 내 차트에서 놓이는 집: ' + String(overlay.partnerMarsInMyHouse || '-'),
        '',
        '[이미 나온 해석]',
        '- 연애 흐름: ' + String(rel.loveDesc || '-'),
        '- 협업 흐름: ' + String(rel.workDesc || '-'),
        '- 성장 과제: ' + String(rel.spiritDesc || '-'),
        '',
        '[정확도 메모]',
        ...(accuracyNotes.length ? accuracyNotes.map(function(note) { return '- ' + String(note); }) : ['- 출생시간·좌표가 불확실하면 달·상승궁·하우스 해석은 보수적으로 표현해 주세요.']),
        '',
        '[답변 형식]',
        '1) 첫 끌림의 방식: 태양·금성·화성 근거',
        '2) 정서 안정감: 달과 하우스 오버레이 근거',
        '3) 갈등 패턴: 긴장 각도와 화성 작동 방식',
        '4) 장기 가능성: 관계 타입과 반복 조율 가능성',
        '5) 오늘부터 할 대화법: 바로 쓸 수 있는 문장 3개',
        '',
        '[금지할 표현]',
        '- “무조건 헤어진다”, “반드시 결혼한다”, “운명의 상대다”처럼 선택권을 닫는 단정',
        '- 점수만으로 관계의 가치를 판단하는 표현',
        '- 상대의 성격을 낙인찍거나 책임을 한쪽에만 몰아가는 표현',
        '',
        '전문 용어는 쉬운 한국어로 풀어 쓰고, 상대를 낙인찍지 말며, 두 사람이 조율할 수 있는 선택지로 마무리해 주세요.'
      ];
      return lines.join('\n');
    }

    function _astroBuildIncludedSynastryPromptCard(result) {
      if (!result || typeof result !== 'object') return '';
      var prompt = _astroBuildIncludedSynastryPrompt(result);
      return ''
        + '<div class="astro-syn-prompt-card" data-astro-synastry-prompt-card="included-v20260615-quality-v2" style="margin-top:14px;border:1px solid rgba(125,211,252,.34);background:linear-gradient(145deg,rgba(8,13,32,.94),rgba(20,34,58,.9));border-radius:14px;padding:13px;box-shadow:0 16px 34px rgba(8,47,73,.26);">'
        + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap;margin-bottom:8px;">'
        + '<div><div style="font-size:13px;color:#a5f3fc;font-weight:900;letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px;">Synastry Prompt Included</div><strong style="display:block;color:#fef3c7;font-size:0.96rem;">궁합 결과 기반 AI 상담 프롬프트</strong></div>'
        + '<span style="border:1px solid rgba(134,239,172,.35);background:rgba(22,101,52,.22);color:#bbf7d0;border-radius:999px;padding:4px 8px;font-size:13px;font-weight:900;">궁합 5,000원에 포함</span>'
        + '</div>'
        + '<p style="margin:0 0 8px 0;color:#cbd5e1;font-size:14px;line-height:1.65;">방금 계산한 시나스트리 결과를 달·금성·화성·하우스 오버레이 중심의 깊은 관계 상담 흐름으로 이어갈 수 있습니다.</p>'
        + '<textarea data-astro-synastry-prompt-output readonly style="width:100%;min-height:178px;border-radius:10px;border:1px solid rgba(125,211,252,.3);background:rgba(2,6,23,.74);color:#e0f2fe;padding:10px;font-size:13px;line-height:1.66;box-sizing:border-box;resize:vertical;">' + _astroPromptEscapeHtml(prompt) + '</textarea>'
        + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;">'
        + '<span data-astro-synastry-prompt-status style="color:#93c5fd;font-size:13px;">궁합 결제에 포함된 기본 프롬프트입니다.</span>'
        + '<button type="button" data-astro-copy-synastry-prompt style="border:1px solid rgba(125,211,252,.42);background:linear-gradient(135deg,#0f172a,#0ea5e9);color:#fff;border-radius:10px;padding:9px 12px;font-size:13px;font-weight:800;cursor:pointer;">프롬프트 복사</button>'
        + '</div>'
        + '</div>';
    }

    // 서버 확인용: 목록이 보낸 (이름, 생년월일) 쌍이 이 서버 사본에 실제로 있는 유명인인지.
    function _astroSynastryCelebFind(name, birth) {
      for (var i = 0; i < CELEBS.length; i++) if (CELEBS[i].name === name && CELEBS[i].birth === birth) return CELEBS[i];
      return null;
    }

    // _astroPickCelebCore 가 calcAstroSwissChartOrThrow 에 넘기던 출생 순간(같은 줄로 고른다).
    function _astroSynastryCelebMoment(name, birth, hour) {
                var p = birth.split('-');
                var celebRec = (typeof CELEBS !== 'undefined') ? (CELEBS.find(function(x){ return x.name === name; }) || null) : null;
                var geoByNat = {
                  KR:{lat:37.5665, lon:126.9780, tz:9},
                  JP:{lat:35.6762, lon:139.6503, tz:9},
                  CN:{lat:39.9042, lon:116.4074, tz:8},
                  US:{lat:40.7128, lon:-74.0060, tz:-5},
                  IN:{lat:28.6139, lon:77.2090, tz:5.5},
                  EU:{lat:48.8566, lon:2.3522, tz:1}
                };
                var nat = celebRec && celebRec.nationality ? celebRec.nationality : 'KR';
                var hasExactGeo = !!(celebRec && celebRec.birthGeo && celebRec.birthGeo.lat != null && celebRec.birthGeo.lon != null && celebRec.birthGeo.tz != null);
                var g = hasExactGeo ? celebRec.birthGeo : (geoByNat[nat] || geoByNat.KR);
                var hC = (celebRec && celebRec.hour != null) ? celebRec.hour : hour;
                var mC = (celebRec && celebRec.minute != null) ? celebRec.minute : 0;
                return { year: +p[0], month: +p[1], day: +p[2], hour: (hC || 12), minute: (mC || 0), lat: g.lat, lon: g.lon, tz: g.tz };
    }

    // _astroPickCelebCore 본문(차트 계산 줄만 인자로 바뀜). 반환: 화면 HTML + 보관함/상담 프롬프트가 쓰는 결과.
    function _astroSynastryCelebBodies(ctx) {
                var chart = ctx.chart, celebChart = ctx.celebChart, name = ctx.name, birth = ctx.birth, hour = ctx.hour;
                var syHonest = ctx.honestHouses === true, syNoMyAsc = syHonest && ctx.myTimeKnown === false;
                var sunIndex  = (chart.sun  && chart.sun.idx  != null) ? chart.sun.idx  : 0;
                var ascIndex  = (chart.asc  && chart.asc.idx  != null) ? chart.asc.idx  : 0;
                var astroLatestCompatibilityResult = null;
                var p = birth.split('-');
                var celebRec = (typeof CELEBS !== 'undefined') ? (CELEBS.find(function(x){ return x.name === name; }) || null) : null;
                var geoByNat = {
                  KR:{lat:37.5665, lon:126.9780, tz:9},
                  JP:{lat:35.6762, lon:139.6503, tz:9},
                  CN:{lat:39.9042, lon:116.4074, tz:8},
                  US:{lat:40.7128, lon:-74.0060, tz:-5},
                  IN:{lat:28.6139, lon:77.2090, tz:5.5},
                  EU:{lat:48.8566, lon:2.3522, tz:1}
                };
                var nat = celebRec && celebRec.nationality ? celebRec.nationality : 'KR';
                var hasExactGeo = !!(celebRec && celebRec.birthGeo && celebRec.birthGeo.lat != null && celebRec.birthGeo.lon != null && celebRec.birthGeo.tz != null);
                var g = hasExactGeo ? celebRec.birthGeo : (geoByNat[nat] || geoByNat.KR);
                var hC = (celebRec && celebRec.hour != null) ? celebRec.hour : hour;
                var mC = (celebRec && celebRec.minute != null) ? celebRec.minute : 0;
                var celebSunIdx   = _sySignIdx(celebChart, 'Sun') || 0;
                var celebMoonIdx  = _sySignIdx(celebChart, 'Moon') || 0;
                var celebVenusIdx = _sySignIdx(celebChart, 'Venus') || 0;
                var celebMarsIdx  = _sySignIdx(celebChart, 'Mars') || 0;
                var celebSunSign  = _sySignName(celebChart, 'Sun');
                var celebMoonSign = _sySignName(celebChart, 'Moon');
                var celebVSign    = _sySignName(celebChart, 'Venus');
                var celebMSign    = _sySignName(celebChart, 'Mars');

                var synRes = _syScore(syNoMyAsc ? _syWithoutAsc(chart) : chart, syHonest && !_syCelebTimeExact(celebRec) ? _syWithoutAsc(celebChart) : celebChart);
                var aspectRows = synRes.rows;
                var synScore = synRes.score;
                var scoreColor = synScore >= 80 ? '#2ed573' : synScore >= 55 ? '#f39c12' : '#ff4757';

                /* ── 빛과 그림자 키워드 ── */
                var myElem = _syElementOfSignIdx(sunIndex);
                var theirElem = _syElementOfSignIdx(celebSunIdx);
                var shadowInfo = _syElementPair[[myElem, theirElem].sort().join('-')];

                var hasExactTime = _syCelebTimeExact(celebRec);
                var isUnknownTime = !hasExactTime;
                var flag = (typeof COUNTRY_CONFIG !== 'undefined' && COUNTRY_CONFIG[(celebRec || {}).nationality]) ? COUNTRY_CONFIG[(celebRec || {}).nationality].flag + ' ' : '';
                var geoMetaText = hasExactGeo
                  ? ('📍 ' + (g.label || '출생도시') + ' 좌표 적용')
                  : ('📍 ' + ((COUNTRY_CONFIG[nat] && COUNTRY_CONFIG[nat].label) ? COUNTRY_CONFIG[nat].label : _sajuEngineText("se_11721_prop_label")) + ' 대표도시 좌표 적용');
                var myAscIdx = syNoMyAsc ? null : (_sySignIdx(chart, 'Sun') != null ? ascIndex : null);
                var celebAscIdx = celebChart.asc && celebChart.asc.idx != null ? celebChart.asc.idx : null;
                var overlayMySunToTheir = _syWsHouseOf(sunIndex, celebAscIdx);
                var overlayTheirSunToMy = _syWsHouseOf(celebSunIdx, myAscIdx);
                var myMoonIdx = _sySignIdx(chart, 'Moon');
                var celebMoonIdx2 = _sySignIdx(celebChart, 'Moon');
                var overlayMyMoonToTheir = _syWsHouseOf(myMoonIdx, celebAscIdx);
                var overlayTheirMoonToMy = _syWsHouseOf(celebMoonIdx2, myAscIdx);
                var myVenusIdx = _sySignIdx(chart, 'Venus');
                var celebVenusIdx2 = _sySignIdx(celebChart, 'Venus');
                var overlayMyVenusToTheir = _syWsHouseOf(myVenusIdx, celebAscIdx);
                var overlayTheirVenusToMy = _syWsHouseOf(celebVenusIdx2, myAscIdx);
                var myMarsIdx = _sySignIdx(chart, 'Mars');
                var overlayMyMarsToTheir = _syWsHouseOf(myMarsIdx, celebAscIdx);
                var overlayTheirMarsToMy = _syWsHouseOf(celebMarsIdx, myAscIdx);
                var synRaw = synRes.rawScore || 0;
                var synMax = synRes.maxAbs || 0;
                var overlayScore = synRes.overlayScore || 0;
                var overlayNorm = synRes.overlayNorm || 0;
                var overlayMode = synRes.overlayMode || 'balanced';
                var synConfidence = synMax > 0 ? Math.min(99, Math.round((Math.abs(synRaw) / synMax) * 100)) : 0;
                var bestSupport = _syTopAspectText(aspectRows, true);
                var bestChallenge = _syTopAspectText(aspectRows, false);
                var topSupportRow = _syTopAspect(aspectRows, true);
                var topChallengeRow = _syTopAspect(aspectRows, false);
                var synNarr = _syBuildNarrative({
                  score: synScore,
                  support: topSupportRow,
                  challenge: topChallengeRow,
                  mySunHouse: isUnknownTime ? null : overlayMySunToTheir,
                  myVenusHouse: isUnknownTime ? null : overlayMyVenusToTheir,
                  theirSunHouse: overlayTheirSunToMy,
                  theirVenusHouse: overlayTheirVenusToMy,
                  overlayScore: overlayScore,
                  overlayNorm: (isUnknownTime || syNoMyAsc) ? null : overlayNorm,
                  myElem: myElem,
                  theirElem: theirElem
                });
                var relType = synNarr.relType;
                var loveDesc = synNarr.loveDesc;
                var busDesc = synNarr.busDesc;
                var spiritDesc = synNarr.spiritDesc;

                astroLatestCompatibilityResult = {
                  source: 'celebrity',
                  score: synScore,
                  relationType: relType,
                  loveDesc: loveDesc,
                  workDesc: busDesc,
                  spiritDesc: spiritDesc,
                  bestSupport: bestSupport,
                  bestChallenge: bestChallenge,
                  partner: {
                    name: name,
                    gender: celebRec && celebRec.gender ? celebRec.gender : 'OTHER',
                    sun: celebSunSign,
                    moon: celebMoonSign,
                    venus: celebVSign,
                    mars: celebMSign
                  },
                  houseOverlay: {
                    mySunInPartnerHouse: isUnknownTime ? '' : _astroHouseLabel(overlayMySunToTheir),
                    partnerSunInMyHouse: _astroHouseLabel(overlayTheirSunToMy),
                    myMoonInPartnerHouse: isUnknownTime ? '' : _astroHouseLabel(overlayMyMoonToTheir),
                    partnerMoonInMyHouse: _astroHouseLabel(overlayTheirMoonToMy),
                    myVenusInPartnerHouse: isUnknownTime ? '' : _astroHouseLabel(overlayMyVenusToTheir),
                    partnerVenusInMyHouse: _astroHouseLabel(overlayTheirVenusToMy),
                    myMarsInPartnerHouse: isUnknownTime ? '' : _astroHouseLabel(overlayMyMarsToTheir),
                    partnerMarsInMyHouse: _astroHouseLabel(overlayTheirMarsToMy)
                  },
                  accuracyNotes: [
                    isUnknownTime ? '상대 출생시간이 알려지지 않아 정오 하늘로 계산했고, 상대의 하우스는 쓰지 않았습니다.' : '상대 출생시간을 반영했습니다.',
                    hasExactGeo ? '상대 출생도시 좌표를 반영했습니다.' : '상대 국적 기준 대표도시 좌표로 계산했습니다.'
                  ].concat(syNoMyAsc ? ['내 출생시간을 몰라 내 하우스는 쓰지 않았습니다.'] : [])
                };

                /* ── HTML 렌더 ── */
                var html2 = '<div class="astro-neon-syn-wrap"><div class="astro-neon-syn-top"><div class="astro-neon-syn-title">🌌 셀럽 시나스트리 리포트</div><span class="astro-neon-syn-chip">별자리 궁합 모드</span></div><p class="astro-neon-mz-tip">'+_syOpening+'</p>';
                html2 += '<div class="astro-syn-quick"><div class="astro-syn-quick-title">한눈에 보기</div><ul><li><b>현재 관계 결:</b> '+relType+'</li><li><b>강점 각도:</b> '+bestSupport+'</li><li><b>보완 포인트:</b> '+bestChallenge+'</li></ul></div>';

                /* 헤더 */
                html2 += '<div class="astro-syn-header">'
                    +'<div class="astro-syn-name">' + flag + name + '</div>'
                    +'<div class="astro-syn-pill">'+ celebSunSign + ' ☀</div>'
                  +'<div class="astro-syn-meta">'+geoMetaText+'</div>'
                    + (syHonest ? _syTimeMeta(syNoMyAsc, isUnknownTime, true) : (isUnknownTime ? '<div class="astro-syn-meta">태어난 시각이 전해지지 않는 사람이에요. 내 하늘의 방에 들어온 별로 읽어요.</div>' : ''))
                    +'</div>';

                /* 스코어 + 상대 나탈 */
                html2 += '<div class="astro-syn-score-row">'
                  +'<div class="astro-syn-score-card">'
                  +'<div class="astro-syn-score-label">시나스트리</div>'
                  +'<div class="astro-syn-score-val" style="color:'+scoreColor+';">'+synScore+'</div>'
                  +'<div class="astro-syn-score-unit">/100</div>'
                    +'</div>'
                  +'<div class="astro-syn-summary">'
                  +'<div class="astro-syn-type">'+relType.split(' - ')[0]+'</div>'
                  +'<div class="astro-syn-sign-grid">'
                  +'<div class="astro-syn-sign-item sun"><span style="color:#94a3b8;">☀</span> '+celebSunSign+'</div>'
                  +'<div class="astro-syn-sign-item moon"><span style="color:#94a3b8;">☽</span> '+celebMoonSign+'</div>'
                  +'<div class="astro-syn-sign-item venus"><span style="color:#94a3b8;">♀</span> '+celebVSign+'</div>'
                  +'<div class="astro-syn-sign-item mars"><span style="color:#94a3b8;">♂</span> '+celebMSign+'</div>'
                    +'</div>'
                    +'</div>'
                    +'</div></div>';

                /* 관계 분석 3종 */
                html2 += '<div class="astro-syn-triple">'
                  +'<div class="astro-syn-card love"><h5>💕 연애 궁합</h5><p>'+loveDesc+'</p></div>'
                  +'<div class="astro-syn-card work"><h5>🤝 비즈니스 궁합</h5><p>'+busDesc+'</p></div>'
                  +'<div class="astro-syn-card spirit"><h5>✨ 영적 궁합</h5><p>'+spiritDesc+'</p></div>'
                    +'</div>';

                html2 += '<div class="astro-syn-data">'
                  +'<div class="astro-syn-data-title">📊 점수는 이렇게 계산돼요</div>'
                  +'<div class="astro-syn-data-copy">'
                  +_syScoreBasis(aspectRows, bestSupport, bestChallenge, syNoMyAsc && isUnknownTime)
                  +'</div>'
                  +'</div>';

                /* 결정적 각도 테이블 */
                if (aspectRows.length > 0) {
                    html2 += '<div style="margin-bottom:12px;">'
                      +'<div class="astro-syn-aspects-title">⚡ 두 하늘이 맞물린 각도</div>'
                      +'<div class="astro-syn-aspects">';
                    aspectRows.slice(0, 8).forEach(function(r) {
                      html2 += '<div class="astro-syn-aspect">'
                            +'<span style="font-size:1rem;color:'+r.asp.color+';">'+r.asp.symbol+'</span>'
                        +'<span class="astro-syn-aspect-main">'+r.pair+' · '+_syPairTag(r)+'</span>'
                      +'<span style="font-size:13px;background:rgba('+( r.weighted>0?'52,211,153':'239,68,68' )+',0.15);color:'+r.asp.color+';padding:2px 7px;border-radius:10px;">'+r.asp.name+' · 오차 '+r.asp.orb.toFixed(2)+'°</span>'
                            +'</div>';
                    });
                    html2 += '</div></div>';
                }

                html2 += '<div class="astro-syn-overlay">'
                  +'<div class="astro-syn-overlay-title">🏠 서로의 방에 들어간 별</div>'
                  +'<div class="astro-syn-overlay-copy">'
                  +_syOverlayOr(_syOverlayLines([].concat(isUnknownTime ? [] : [['내 태양(☀)','상대의',overlayMySunToTheir],['내 달(☽)','상대의',overlayMyMoonToTheir],['내 금성(♀)','상대의',overlayMyVenusToTheir]]).concat([['상대 태양(☀)','내',overlayTheirSunToMy],['상대 달(☽)','내',overlayTheirMoonToMy],['상대 금성(♀)','내',overlayTheirVenusToMy]])), syHonest)
                  +'</div>'
                  +'<div class="astro-syn-overlay-tip">'+_syOverlayTip+'</div>'
                  +'</div>';

                /* 빛과 그림자 */
                html2 += '<div class="astro-syn-shadow">'
                  +'<div class="astro-syn-shadow-title">⚖️ 빛과 그림자</div>'
                  +'<div class="astro-syn-shadow-good">'+shadowInfo.light+'</div>'
                  +'<div class="astro-syn-shadow-bad">'+shadowInfo.shadow+'</div>'
                  +'<div class="astro-syn-shadow-remedy">'
                    +'🌿 <b>개선의 길</b>: '+shadowInfo.remedy
                    +'</div>'
                    +'</div>'
                    +'</div>';
                html2 += _astroBuildIncludedSynastryPromptCard(astroLatestCompatibilityResult);
                return { html: html2, result: astroLatestCompatibilityResult };
    }

    // _astroDirectSynastryCore 본문. 상대 좌표·시간대·도시 이름은 브라우저가 무료 도시 선택으로 풀어 보낸 값이다.
    function _astroSynastryDirectBodies(ctx) {
                var chart = ctx.chart, partnerChart = ctx.partnerChart;
                var nameVal = ctx.nameVal, dateVal = ctx.dateVal, timeVal = ctx.timeVal, genderVal = ctx.genderVal;
                var tzVal = ctx.tzVal, latVal = ctx.latVal, lonVal = ctx.lonVal, cityLabelWest = ctx.cityLabelWest;
                var syHonest = ctx.honestHouses === true, syNoMyAsc = syHonest && ctx.myTimeKnown === false, syNoTheirAsc = syHonest && ctx.partnerTimeKnown === false;
                var sunIndex  = (chart.sun  && chart.sun.idx  != null) ? chart.sun.idx  : 0;
                var ascIndex  = (chart.asc  && chart.asc.idx  != null) ? chart.asc.idx  : 0;
                var astroLatestCompatibilityResult = null;
                var pSunIdx   = _sySignIdx(partnerChart, 'Sun') || 0;
                var pMoonIdx  = _sySignIdx(partnerChart, 'Moon') || 0;
                var pVenusIdx = _sySignIdx(partnerChart, 'Venus') || pSunIdx;
                var pMarsIdx  = _sySignIdx(partnerChart, 'Mars') || pSunIdx;
                var pSunSign  = _sySignName(partnerChart, 'Sun');
                var pMoonSign = _sySignName(partnerChart, 'Moon');
                var pVSign    = _sySignName(partnerChart, 'Venus');
                var pMSign    = _sySignName(partnerChart, 'Mars');

                var synRes2 = _syScore(syNoMyAsc ? _syWithoutAsc(chart) : chart, syNoTheirAsc ? _syWithoutAsc(partnerChart) : partnerChart);
                var aspectRows2 = synRes2.rows;
                var synScore2 = synRes2.score;
                var scoreColor2 = synScore2 >= 80 ? '#2ed573' : synScore2 >= 55 ? '#f39c12' : '#ff4757';

                var myElem2 = _syElementOfSignIdx(sunIndex);
                var theirElem2 = _syElementOfSignIdx(pSunIdx);
                var shadowInfo2 = _syElementPair[[myElem2, theirElem2].sort().join('-')];

                var myAscIdx2 = syNoMyAsc ? null : ascIndex;
                var pAscIdx2 = syNoTheirAsc ? null : (partnerChart.asc && partnerChart.asc.idx != null ? partnerChart.asc.idx : null);
                var ovMySunToPartner = _syWsHouseOf(sunIndex, pAscIdx2);
                var ovPartnerSunToMy = _syWsHouseOf(pSunIdx, myAscIdx2);
                var myMoonIdx2 = _sySignIdx(chart, 'Moon');
                var pMoonIdx2 = _sySignIdx(partnerChart, 'Moon');
                var ovMyMoonToPartner = _syWsHouseOf(myMoonIdx2, pAscIdx2);
                var ovPartnerMoonToMy = _syWsHouseOf(pMoonIdx2, myAscIdx2);
                var myVenusIdx2 = _sySignIdx(chart, 'Venus');
                var pVenusIdx2 = _sySignIdx(partnerChart, 'Venus');
                var ovMyVenusToPartner = _syWsHouseOf(myVenusIdx2, pAscIdx2);
                var ovPartnerVenusToMy = _syWsHouseOf(pVenusIdx2, myAscIdx2);
                var myMarsIdx2 = _sySignIdx(chart, 'Mars');
                var pMarsIdx2 = _sySignIdx(partnerChart, 'Mars');
                var ovMyMarsToPartner = _syWsHouseOf(myMarsIdx2, pAscIdx2);
                var ovPartnerMarsToMy = _syWsHouseOf(pMarsIdx2, myAscIdx2);
                var synRaw2 = synRes2.rawScore || 0;
                var synMax2 = synRes2.maxAbs || 0;
                var overlayScore2 = synRes2.overlayScore || 0;
                var overlayNorm2 = synRes2.overlayNorm || 0;
                var overlayMode2 = synRes2.overlayMode || 'balanced';
                var synConfidence2 = synMax2 > 0 ? Math.min(99, Math.round((Math.abs(synRaw2) / synMax2) * 100)) : 0;
                var bestSupport2 = _syTopAspectText(aspectRows2, true);
                var bestChallenge2 = _syTopAspectText(aspectRows2, false);
                var topSupportRow2 = _syTopAspect(aspectRows2, true);
                var topChallengeRow2 = _syTopAspect(aspectRows2, false);
                var softAspSample2 = (aspectRows2 || []).filter(function (r) { return r.weighted > 0; })
                  .sort(function (a, b) { return Math.abs(b.weighted) - Math.abs(a.weighted); }).slice(0, 5)
                  .map(function (r) {
                    return { pair: r.pair, aspect: r.asp && r.asp.name, symbol: r.asp && r.asp.symbol, orbDeg: r.asp && r.asp.orb != null ? r.asp.orb : null, weighted: r.weighted };
                  });
                var hardAspSample2 = (aspectRows2 || []).filter(function (r) { return r.weighted < 0; })
                  .sort(function (a, b) { return Math.abs(b.weighted) - Math.abs(a.weighted); }).slice(0, 5)
                  .map(function (r) {
                    return { pair: r.pair, aspect: r.asp && r.asp.name, symbol: r.asp && r.asp.symbol, orbDeg: r.asp && r.asp.orb != null ? r.asp.orb : null, weighted: r.weighted };
                  });
                var synNarr2 = _syBuildNarrative({
                  score: synScore2,
                  support: topSupportRow2,
                  challenge: topChallengeRow2,
                  mySunHouse: ovMySunToPartner,
                  myVenusHouse: ovMyVenusToPartner,
                  theirSunHouse: ovPartnerSunToMy,
                  theirVenusHouse: ovPartnerVenusToMy,
                  overlayScore: overlayScore2,
                  overlayNorm: (syNoMyAsc || syNoTheirAsc) ? null : overlayNorm2,
                  myElem: myElem2,
                  theirElem: theirElem2
                });
                var relType2 = synNarr2.relType;
                var loveDesc2 = synNarr2.loveDesc;
                var busDesc2 = synNarr2.busDesc;
                var spiritDesc2 = synNarr2.spiritDesc;

                astroLatestCompatibilityResult = {
                  source: 'direct',
                  score: synScore2,
                  relationType: relType2,
                  loveDesc: loveDesc2,
                  workDesc: busDesc2,
                  spiritDesc: spiritDesc2,
                  bestSupport: bestSupport2,
                  bestChallenge: bestChallenge2,
                  partner: {
                    name: nameVal,
                    gender: genderVal,
                    sun: pSunSign,
                    moon: pMoonSign,
                    venus: pVSign,
                    mars: pMSign
                  },
                  houseOverlay: {
                    mySunInPartnerHouse: _astroHouseLabel(ovMySunToPartner),
                    partnerSunInMyHouse: _astroHouseLabel(ovPartnerSunToMy),
                    myMoonInPartnerHouse: _astroHouseLabel(ovMyMoonToPartner),
                    partnerMoonInMyHouse: _astroHouseLabel(ovPartnerMoonToMy),
                    myVenusInPartnerHouse: _astroHouseLabel(ovMyVenusToPartner),
                    partnerVenusInMyHouse: _astroHouseLabel(ovPartnerVenusToMy),
                    myMarsInPartnerHouse: _astroHouseLabel(ovMyMarsToPartner),
                    partnerMarsInMyHouse: _astroHouseLabel(ovPartnerMarsToMy)
                  },
                  accuracyNotes: [
                    '직접 입력한 상대 출생정보와 선택 도시 좌표를 기준으로 계산했습니다.',
                    _syHouseNote(syNoMyAsc, syNoTheirAsc)
                  ]
                };

                /* ── 렌더 ── */
                var h = '<div class="astro-neon-syn-wrap"><div class="astro-neon-syn-top"><div class="astro-neon-syn-title">💫 직접 입력 시나스트리 리포트</div><span class="astro-neon-syn-chip">실전 궁합 맵</span></div><p class="astro-neon-mz-tip">'+_syOpening+'</p>';
                h += '<div class="astro-syn-quick"><div class="astro-syn-quick-title">한눈에 보기</div><ul><li><b>현재 관계 결:</b> '+relType2+'</li><li><b>강점 각도:</b> '+bestSupport2+'</li><li><b>보완 포인트:</b> '+bestChallenge2+'</li></ul></div>';

                h += '<div class="astro-syn-header">'
                  +'<div class="astro-syn-name" style="color:#fde68a;">'+_astroPromptEscapeHtml(nameVal)+'</div>'
                  +'<div class="astro-syn-pill gold">'+ pSunSign + ' ☀</div>'
                  +'<div class="astro-syn-meta">'+(genderVal === 'M' ? '남성' : (genderVal === 'F' ? '여성' : '기타'))+' · UTC+'+tzVal+'</div>'
                  +_syTimeMeta(syNoMyAsc, syNoTheirAsc)
                    +'</div>';

                h += '<div class="astro-syn-score-row">'
                  +'<div class="astro-syn-score-card">'
                  +'<div class="astro-syn-score-label" style="color:#f59e0b;">시나스트리</div>'
                  +'<div class="astro-syn-score-val" style="color:'+scoreColor2+';">'+synScore2+'</div>'
                  +'<div class="astro-syn-score-unit">/100</div>'
                    +'</div>'
                  +'<div class="astro-syn-summary">'
                  +'<div class="astro-syn-type">'+relType2.split(' - ')[0]+'</div>'
                  +'<div class="astro-syn-sign-grid">'
                  +'<div class="astro-syn-sign-item sun"><span style="color:#94a3b8;">☀</span> '+pSunSign+'</div>'
                  +'<div class="astro-syn-sign-item moon"><span style="color:#94a3b8;">☽</span> '+pMoonSign+'</div>'
                  +'<div class="astro-syn-sign-item venus"><span style="color:#94a3b8;">♀</span> '+pVSign+'</div>'
                  +'<div class="astro-syn-sign-item mars"><span style="color:#94a3b8;">♂</span> '+pMSign+'</div>'
                    +'</div>'
                    +'</div>'
                    +'</div></div>';

                h += '<div class="astro-syn-triple">'
                  +'<div class="astro-syn-card love"><h5>💕 연애 궁합</h5><p>'+loveDesc2+'</p></div>'
                  +'<div class="astro-syn-card work"><h5>🤝 비즈니스 궁합</h5><p>'+busDesc2+'</p></div>'
                  +'<div class="astro-syn-card spirit"><h5>✨ 영적 궁합</h5><p>'+spiritDesc2+'</p></div>'
                    +'</div>';

                if (aspectRows2.length > 0) {
                    h += '<div style="margin-bottom:12px;">'
                      +'<div class="astro-syn-aspects-title">⚡ 두 하늘이 맞물린 각도</div>'
                      +'<div class="astro-syn-aspects">';
                    aspectRows2.slice(0, 8).forEach(function(r) {
                      h += '<div class="astro-syn-aspect">'
                            +'<span style="font-size:1rem;color:'+r.asp.color+';">'+r.asp.symbol+'</span>'
                        +'<span class="astro-syn-aspect-main">'+r.pair+' · '+_syPairTag(r)+'</span>'
                      +'<span style="font-size:13px;background:rgba('+(r.weighted>0?'52,211,153':'239,68,68')+',0.15);color:'+r.asp.color+';padding:2px 7px;border-radius:10px;">'+r.asp.name+' · 오차 '+r.asp.orb.toFixed(2)+'°</span>'
                            +'</div>';
                    });
                    h += '</div></div>';
                }

                h += '<div class="astro-syn-data" style="background:rgba(245,158,11,.1);border-color:rgba(245,158,11,.3);">'
                  +'<div class="astro-syn-data-title" style="color:#fbbf24;">📊 점수는 이렇게 계산돼요</div>'
                  +'<div class="astro-syn-data-copy">'
                  +_syScoreBasis(aspectRows2, bestSupport2, bestChallenge2, syNoMyAsc && syNoTheirAsc)
                  +'</div>'
                  +'</div>';

                h += '<div class="astro-syn-overlay" style="border-color:rgba(245,158,11,.3);">'
                  +'<div class="astro-syn-overlay-title" style="color:#f59e0b;">🏠 서로의 방에 들어간 별</div>'
                  +'<div class="astro-syn-overlay-copy">'
                  +_syOverlayOr(_syOverlayLines([['내 태양(☀)','상대의',ovMySunToPartner],['내 달(☽)','상대의',ovMyMoonToPartner],['내 금성(♀)','상대의',ovMyVenusToPartner],['상대 태양(☀)','내',ovPartnerSunToMy],['상대 달(☽)','내',ovPartnerMoonToMy],['상대 금성(♀)','내',ovPartnerVenusToMy]]), syHonest)
                  +'</div>'
                  +'<div class="astro-syn-overlay-tip">'+_syOverlayTip+'</div>'
                  +'</div>';

                h += '<div class="astro-syn-shadow">'
                  +'<div class="astro-syn-shadow-title">⚖️ 빛과 그림자</div>'
                  +'<div class="astro-syn-shadow-good">'+shadowInfo2.light+'</div>'
                  +'<div class="astro-syn-shadow-bad">'+shadowInfo2.shadow+'</div>'
                  +'<div class="astro-syn-shadow-remedy" style="background:rgba(245,158,11,.1);border-left-color:#f59e0b;color:#fde68a;">'
                    +'🌿 <b>개선의 길</b>: '+shadowInfo2.remedy
                    +'</div>'
                    +'</div></div>';
                h += _astroBuildIncludedSynastryPromptCard(astroLatestCompatibilityResult);

                    var mySunN = _sySignName(chart, 'Sun');
                    var myMoonN = _sySignName(chart, 'Moon');
                    var myVenN = _sySignName(chart, 'Venus');
                    var myMarN = _sySignName(chart, 'Mars');
                    var llmPayload = {
                      engine: 'western_synastry',
                      calculationNotes: {
                        houseSystem: (window.ASTRO_HOUSE_SYSTEM || 'P') + ' (Swiss/API; 하우스 오버레이는 상대·본인 상승궁 기준 Whole Sign 스타일 투사)',
                        overlayBasis: '상대 본인 ascendant idx가 있을 때만 하우스 번호 산출; asc 미상이면 일부 오버레이가 비거나 부정확할 수 있음'
                      },
                      partnerName: nameVal,
                      partnerInput: {
                        birthDate: dateVal,
                        birthTimeLocal: timeVal,
                        cityLabel: cityLabelWest,
                        latitude: latVal,
                        longitude: lonVal,
                        tzOffsetHours: tzVal
                      },
                      synastryScore: synScore2,
                      personA: { label: '나', sun: mySunN, moon: myMoonN, venus: myVenN, mars: myMarN },
                      personB: { label: nameVal, sun: pSunSign, moon: pMoonSign, venus: pVSign, mars: pMSign },
                      sunElementPair: { a: myElem2, b: theirElem2 },
                      narrativeFromEngine: {
                        relationType: relType2,
                        loveSynopsis: loveDesc2,
                        workSynopsis: busDesc2,
                        spiritSynopsis: spiritDesc2,
                        shadowLight: shadowInfo2.light,
                        shadowTension: shadowInfo2.shadow,
                        shadowRemedy: shadowInfo2.remedy,
                        strongestHarmonyLine: bestSupport2,
                        strongestTensionLine: bestChallenge2
                      },
                      majorAspects: (aspectRows2 || []).slice(0, 16).map(function (r) {
                        return {
                          pair: r.pair,
                          aspect: r.asp && r.asp.name,
                          symbol: r.asp && r.asp.symbol,
                          orbDeg: r.asp && r.asp.orb != null ? r.asp.orb : null,
                          weighted: r.weighted
                        };
                      }),
                      aspectHighlights: { softTop: softAspSample2, hardTop: hardAspSample2 },
                      houseOverlay: {
                        mySunInPartnerHouse: ovMySunToPartner,
                        partnerSunInMyHouse: ovPartnerSunToMy,
                        myMoonInPartnerHouse: ovMyMoonToPartner,
                        partnerMoonInMyHouse: ovPartnerMoonToMy,
                        myVenusInPartnerHouse: ovMyVenusToPartner,
                        partnerVenusInMyHouse: ovPartnerVenusToMy,
                        myMarsInPartnerHouse: ovMyMarsToPartner,
                        partnerMarsInMyHouse: ovPartnerMarsToMy
                      },
                      houseOverlayThemes: {
                        mySunInPartnerHouse: ovMySunToPartner ? ovMySunToPartner + 'H — ' + _syHouseTheme(ovMySunToPartner) : null,
                        partnerSunInMyHouse: ovPartnerSunToMy ? ovPartnerSunToMy + 'H — ' + _syHouseTheme(ovPartnerSunToMy) : null,
                        myMoonInPartnerHouse: ovMyMoonToPartner ? ovMyMoonToPartner + 'H — ' + _syHouseTheme(ovMyMoonToPartner) : null,
                        partnerMoonInMyHouse: ovPartnerMoonToMy ? ovPartnerMoonToMy + 'H — ' + _syHouseTheme(ovPartnerMoonToMy) : null,
                        myVenusInPartnerHouse: ovMyVenusToPartner ? ovMyVenusToPartner + 'H — ' + _syHouseTheme(ovMyVenusToPartner) : null,
                        partnerVenusInMyHouse: ovPartnerVenusToMy ? ovPartnerVenusToMy + 'H — ' + _syHouseTheme(ovPartnerVenusToMy) : null,
                        myMarsInPartnerHouse: ovMyMarsToPartner ? ovMyMarsToPartner + 'H — ' + _syHouseTheme(ovMyMarsToPartner) : null,
                        partnerMarsInMyHouse: ovPartnerMarsToMy ? ovPartnerMarsToMy + 'H — ' + _syHouseTheme(ovPartnerMarsToMy) : null
                      },
                      metrics: {
                        synRaw: synRaw2,
                        synMax: synMax2,
                        overlayScore: overlayScore2,
                        overlayNorm: overlayNorm2,
                        overlayMode: overlayMode2,
                        angleDataConfidencePct: synConfidence2
                      }
                    };
                if (syHonest) llmPayload.partnerInput.birthTimeKnown = !syNoTheirAsc;
                if (syNoMyAsc) llmPayload.personA.birthTimeKnown = false;
                return { html: h, result: astroLatestCompatibilityResult, llmPayload: llmPayload };
    }
