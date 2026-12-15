/* -----------------------------------------------------------
   ASTRAL SOUL ENGINE (Meta-Psychologist)
   ----------------------------------------------------------- */
const ASTRAL_SOUL_TEXT_TRANSLATIONS = {
  ko: {
    "astralSoul.001": "상세 보기",
    "astralSoul.002": "지혜로운 부엉이",
    "astralSoul.003": "호기심 많은 고양이",
    "astralSoul.004": "카리스마 사자",
    "astralSoul.005": "영리한 여우",
    "astralSoul.006": "신비로운 사슴",
    "astralSoul.007": "꿈꾸는 토끼",
    "astralSoul.008": "다정한 돌고래",
    "astralSoul.009": "활기찬 수달",
    "astralSoul.010": "성실한 거북이",
    "astralSoul.011": "온화한 코끼리",
    "astralSoul.012": "엄격한 늑대",
    "astralSoul.013": "사교적인 펭귄",
    "astralSoul.014": "날카로운 매",
    "astralSoul.015": "예술적인 나비",
    "astralSoul.016": "용맹한 호랑이",
    "astralSoul.017": "화려한 공작",
    "astralSoul.018": "상세보기",
    "astralSoul.019": "종합 상성률",
    "astralSoul.020": "감정/가치관 공명 (T/F)",
    "astralSoul.021": "행동/생활패턴 (J/P)",
    "astralSoul.022": "대화/관심사 티키타카 (S/N)",
    "astralSoul.023": "완벽한 평행우주 도플갱어",
    "astralSoul.024": "우주가 맺어준 마스터피스",
    "astralSoul.025": "경이로운 지적 탐구의 동반자",
    "astralSoul.026": "화성에서 온 T, 금성에서 온 F",
    "astralSoul.027": "서로를 물들이는 다채로운 프리즘",
  },
};

function _astralSoulText(key) {
  var ko = ASTRAL_SOUL_TEXT_TRANSLATIONS.ko[key] || "";
  try {
    if (typeof window !== "undefined" && window && typeof window.cdTranslate === "function") {
      return window.cdTranslate(key, {}, ko);
    }
  } catch (_) {}
  return ko || "Translation pending";
}
const ASTRAL_DATA = {
    'INTJ': { animal:'🦉', name:'Owl', title:_astralSoulText("astralSoul.002"), code:'INTJ', 
        desc:'전략적 통찰과 고독한 지성',
        layer1: '당신은 높은 탑 위에서 밤하늘을 지키는 부엉이예요. 남들이 오늘을 볼 때 당신은 다섯 수 뒤를 봅니다. 말이 적은 까닭은 마음이 식어서가 아니라, 가장 짧은 답을 찾고 있기 때문이에요.',
        layer2: '당신의 자리는 전략가, 시스템 설계자, 연구원이에요. 얽힌 실타래 앞에서 어디부터 풀지 한눈에 보는 힘이 있습니다. 혼자 완성한 설계도는 초안일 때 한 사람에게 먼저 보여 주세요.',
        layer3: '당신은 침묵이 편한 영혼의 동반자를 찾습니다. 아무에게나 문을 열지 않지만, 한 번 연 문은 닫지 않아요. 좋아하는 마음은 계획표가 아니라 말로 건네세요.' },
    
    'INTP': { animal:'🐈', name:'Cat', title:_astralSoulText("astralSoul.003"), code:'INTP', 
        desc:'독립적인 사고와 논리적 탐구',
        layer1: '당신은 지붕 위를 혼자 걷는 고양이예요. 모두가 고개를 끄덕일 때 당신만 "왜?"를 묻습니다. 겉은 무심해 보여도 머릿속에서는 밤새 별이 터지고 있어요.',
        layer2: '당신의 자리는 연구자, 프로그래머, 철학자예요. 아무도 의심하지 않던 규칙에서 빈틈을 찾아냅니다. 생각이 마음에 들면 칠십 점일 때 밖으로 꺼내세요.',
        layer3: '당신은 혼자 있는 시간을 건드리지 않는 스마트한 파트너에게 끌립니다. 재미있는 질문 하나가 꽃다발보다 당신을 설레게 해요. 궁금한 것이 생기면 먼저 연락하세요.' },

    'ENTJ': { animal:'🦁', name:'Lion', title:_astralSoulText("astralSoul.004"), code:'ENTJ', 
        desc:'단호한 결단과 압도적 리더십',
        layer1: '당신은 무리의 맨 앞에서 길을 여는 사자예요. 모두가 머뭇거리는 순간 당신의 한마디가 방향이 됩니다. 멈춰 있는 것을 못 견디는 피가 당신을 앞으로 밀어요.',
        layer2: '당신의 자리는 경영자, 지휘관, 컨설턴트예요. 흩어진 사람과 일을 하나의 목표로 묶어 냅니다. 회의 끝에는 다른 사람의 말을 한 번 더 듣고 정하세요.',
        layer3: '당신은 뒤에서 따라오는 사람보다 옆에서 함께 뛰는 성장형 파트너를 원합니다. 강한 사람 앞에서 오히려 편안해져요. 사랑하는 사람에게는 해결책보다 안부를 먼저 물으세요.' },

    'ENTP': { animal:'🦊', name:'Fox', title:_astralSoulText("astralSoul.005"), code:'ENTP', 
        desc:'기발한 발상과 유연한 변칙',
        layer1: '당신은 정해진 길을 뒤집어 놓고 웃는 여우예요. 말 한마디로 굳은 자리를 흔들고, 남이 닫은 문에서 손잡이를 찾아냅니다. 지루함이 당신의 가장 큰 적이에요.',
        layer2: '당신의 자리는 발명가, 변호사, 크리에이티브 디렉터예요. 설명서 없는 일을 맡을 때 눈이 빛납니다. 벌인 일 가운데 하나는 끝까지 이름을 붙여 남기세요.',
        layer3: '당신은 장난을 받아치는 지적인 스파링 파트너를 원합니다. 말이 통하는 순간 마음도 함께 넘어가요. 이긴 말싸움 뒤에는 꼭 다정한 말 한마디를 남기세요.' },

    'INFJ': { animal:'🦌', name:'Deer', title:_astralSoulText("astralSoul.006"), code:'INFJ', 
        desc:'깊은 직관과 고결한 영혼',
        layer1: '당신은 안개 낀 숲에서 먼저 귀를 세우는 사슴이에요. 겉은 부드러운데 속에는 꺾이지 않는 뼈가 있습니다. 상대가 말하기도 전에 그 슬픔이 당신에게 먼저 닿아요.',
        layer2: '당신의 자리는 상담가, 작가, 활동가예요. 사람의 마음속 매듭을 찾아 천천히 풉니다. 남을 돌본 날 저녁에는 자기 자신에게도 같은 시간을 주세요.',
        layer3: '당신은 영혼의 공명이 있는 사람에게만 문을 엽니다. 예쁜 칭찬보다 알아봐 주는 한마디에 마음이 녹아요. 서운한 일은 하루가 지나기 전에 말하세요.' },

    'INFP': { animal:'🐇', name:'Rabbit', title:_astralSoulText("astralSoul.007"), code:'INFP', 
        desc:'부드러운 감수성과 내면의 이상',
        layer1: '당신은 달빛 정원을 가꾸는 토끼예요. 세상의 속도보다 자기 발걸음이 먼저입니다. 작은 말에도 잎이 떨리지만, 사랑을 받으면 하룻밤 사이에 꽃을 피워요.',
        layer2: '당신의 자리는 예술가, 시인, 치유자예요. 남이 못 보고 간 장면에서 이야기를 건져 올립니다. 마음속 그림은 다듬기 전에 한 장이라도 밖에 내놓으세요.',
        layer3: '당신은 꿈을 비웃지 않는 순수한 사랑을 찾습니다. 엉뚱한 상상에 맞장구쳐 주는 사람에게 전부를 내줘요. 바라는 것은 눈치로 알리지 말고 짧게 말하세요.' },

    'ENFJ': { animal:'🐬', name:'Dolphin', title:_astralSoulText("astralSoul.008"), code:'ENFJ', 
        desc:'조화로운 연결과 이타적 에너지',
        layer1: '당신은 거친 바다에서 배를 이끄는 돌고래예요. 방 안의 공기가 바뀌는 순간을 가장 먼저 느낍니다. 사람들이 당신 곁에서 숨을 고르는 데에는 까닭이 있어요.',
        layer2: '당신의 자리는 교육자, 멘토, 사회운동가예요. 본인도 모르던 재능을 먼저 알아보고 불러냅니다. 부탁을 받으면 바로 답하지 말고 하루 뒤에 답하세요.',
        layer3: '당신은 감정의 교류가 오가는 관계에서 살아납니다. 고맙다는 한마디가 당신의 밥이에요. 당신이 받고 싶은 것도 상대에게 알려 주세요.' },

    'ENFP': { animal:'🦦', name:'Otter', title:_astralSoulText("astralSoul.009"), code:'ENFP', 
        desc:'멈추지 않는 열정과 창의적 유희',
        layer1: '당신은 돌멩이 하나로도 하루를 노는 수달이에요. 당신이 웃으면 옆 사람의 얼굴도 풀립니다. 가슴이 뛰는 쪽이 곧 당신의 길이에요.',
        layer2: '당신의 자리는 크리에이터, 여행 작가, 기획자예요. 아무도 못 본 연결을 순식간에 찾아냅니다. 새 일을 시작하기 전에 지난 일 하나를 마무리하세요.',
        layer3: '당신은 모험을 같이 떠날 사람을 원합니다. "재밌겠다!"라는 대답 하나에 마음이 기울어요. 들뜬 날의 약속은 달력에 적어 지키세요.' },

    'ISTJ': { animal:'🐢', name:'Turtle', title:_astralSoulText("astralSoul.010"), code:'ISTJ', 
        desc:'흔들리지 않는 원칙과 책임감',
        layer1: '당신은 비가 와도 같은 길을 걷는 거북이예요. 당신이 한 약속에는 확인 전화가 필요 없습니다. 요란한 이들이 쉬어 갈 때 결승선에는 당신이 서 있어요.',
        layer2: '당신의 자리는 회계사, 공무원, 관리자예요. 남들이 넘긴 한 줄의 오류를 찾아냅니다. 처음 보는 방식은 거절하기 전에 일주일만 써 보세요.',
        layer3: '당신은 변덕 없는 안정감을 주는 사람에게 기댑니다. 뜨거운 고백보다 지킨 약속을 믿어요. 마음은 행동으로 다 보였다고 여기지 말고 말로도 전하세요.' },

    'ISFJ': { animal:'🐘', name:'Elephant', title:_astralSoulText("astralSoul.011"), code:'ISFJ', 
        desc:'헌신적인 돌봄과 따뜻한 기억',
        layer1: '당신은 무리의 길을 모두 기억하는 코끼리예요. 누가 무엇을 좋아하는지, 언제 아팠는지 당신은 잊지 않습니다. 조용한 손길이 집 한 채를 떠받치고 있어요.',
        layer2: '당신의 자리는 간호사, 교사, 사회복지사예요. 사람이 말하지 않은 불편을 먼저 채웁니다. 혼자 맡은 일은 오늘 하나를 골라 나누세요.',
        layer3: '당신은 마음을 알아주는 따뜻한 보호자를 찾습니다. 작은 기념일을 기억하는 사람에게 마음이 열려요. 괜찮지 않은 날에는 괜찮다고 하지 마세요.' },

    'ESTJ': { animal:'🐺', name:'Wolf', title:_astralSoulText("astralSoul.012"), code:'ESTJ', 
        desc:'체계적인 질서와 집단의 규율',
        layer1: '당신은 무리의 질서를 세우는 늑대예요. 흐트러진 자리를 보면 손이 먼저 나갑니다. 당신이 서 있는 곳에서는 일이 제시간에 끝나요.',
        layer2: '당신의 자리는 관리자, 장교, 법조인이에요. 누가 무엇을 언제까지 할지 바로 정리합니다. 지적할 일이 있으면 잘한 점 하나를 먼저 말하세요.',
        layer3: '당신은 약속을 지키는 책임감 있는 사람을 믿습니다. 말보다 시간을 지키는 모습에 마음이 놓여요. 집에 들어설 때는 지휘봉을 내려놓으세요.' },

    'ESFJ': { animal:'🐧', name:'Penguin', title:_astralSoulText("astralSoul.013"), code:'ESFJ', 
        desc:'공동체의 결속과 다정한 협력',
        layer1: '당신은 추운 날 서로를 품는 펭귄이에요. 당신이 들어서면 어색하던 자리에 불이 켜집니다. 모두가 밥은 먹었는지 챙기는 사람이 당신이에요.',
        layer2: '당신의 자리는 행사 기획자, 간호사, 상담원이에요. 사람과 사람 사이를 매끄럽게 이어 줍니다. 모두의 칭찬을 기다리지 말고 스스로에게 먼저 건네세요.',
        layer3: '당신은 표현을 아끼지 않는 다정한 사람에게 머뭅니다. 하루에 한 번 듣는 사랑한다는 말이 약이에요. 서운함이 쌓이면 세 번째가 되기 전에 꺼내세요.' },

    'ISTP': { animal:'🦅', name:'Hawk', title:_astralSoulText("astralSoul.014"), code:'ISTP', 
        desc:'냉철한 관찰과 정교한 기술',
        layer1: '당신은 높은 하늘에서 소리 없이 도는 매예요. 말 대신 눈으로 재고, 때가 오면 한 번에 내려꽂힙니다. 큰일이 터질수록 당신의 손은 더 차분해져요.',
        layer2: '당신의 자리는 기술자, 파일럿, 분석가예요. 고장 난 것을 보면 원리부터 읽어 냅니다. 혼자 고친 일은 한 줄이라도 적어 남기세요.',
        layer3: '당신은 날개를 묶지 않는 쿨한 파트너를 원합니다. 조르지 않는 사람 곁에 오히려 오래 앉아 있어요. 혼자 있고 싶을 때는 언제 돌아올지 함께 말해 주세요.' },

    'ISFP': { animal:'🦋', name:'Butterfly', title:_astralSoulText("astralSoul.015"), code:'ISFP', 
        desc:'현재의 미학을 즐기는 자유로운 영혼',
        layer1: '당신은 바람의 결을 따라 나는 나비예요. 색과 소리와 냄새가 남보다 두 배로 들어옵니다. 다투기보다 조용히 자리를 옮기지만, 싫은 곳에는 다시 앉지 않아요.',
        layer2: '당신의 자리는 디자이너, 음악가, 공예가예요. 설명할 수 없는 느낌을 손끝으로 보여 줍니다. 마감이 있는 일은 날짜를 반으로 나눠 먼저 끝내세요.',
        layer3: '당신은 말없이 옆에 있어 주는 편안한 사람을 찾습니다. 같은 노을을 보는 시간이 고백이에요. 싫은 것은 표정으로 두지 말고 말로 하세요.' },

    'ESTP': { animal:'🐯', name:'Tiger', title:_astralSoulText("astralSoul.016"), code:'ESTP', 
        desc:'거침없는 실행과 야성적 본능',
        layer1: '당신은 생각보다 먼저 뛰어오르는 호랑이예요. 남들이 지도를 펴는 동안 당신은 이미 강을 건넜습니다. 급한 순간에 눈이 가장 맑아져요.',
        layer2: '당신의 자리는 사업가, 운동선수, 영업 전문가예요. 현장의 공기를 읽고 바로 손을 씁니다. 큰돈이 걸린 일은 하룻밤 자고 정하세요.',
        layer3: '당신은 함께 뛰어 주는 화끈한 파트너에게 끌립니다. 심심한 평화보다 살아 있는 하루를 원해요. 진지한 이야기는 농담으로 넘기지 말고 끝까지 들으세요.' },

    'ESFP': { animal:'🦚', name:'Peacock', title:_astralSoulText("astralSoul.017"), code:'ESFP', 
        desc:'무대의 주인공, 빛나는 표현력',
        layer1: '당신은 날개를 펴는 순간 무대가 되는 공작이에요. 당신이 있는 자리에는 음악이 없어도 리듬이 생깁니다. 지금 이 순간을 가장 진하게 사는 사람이에요.',
        layer2: '당신의 자리는 배우, 진행자, 이벤트 기획자예요. 낯선 사람도 십 분이면 웃게 만듭니다. 통장은 즐기는 돈과 지킬 돈으로 나눠 두세요.',
        layer3: '당신은 아낌없이 환호해 주는 열정적인 사람을 원합니다. 눈을 맞추고 웃어 주는 것이 최고의 선물이에요. 속상한 날에는 웃음 뒤에 숨지 말고 털어놓으세요.' }
};

let selectedTotems = [];
let __mbtiBodyLocked = false;
let mbtiPickStep = 0;
let mbtiCompatibilityMap = null;

const RITUAL_PHASE_TIMINGS = {
    init: 0,
    surge: 120,
    merge: 240,
    burst: 360,
    complete: 500,
    finish: 640
};

const RITUAL_PARTICLE_COLORS = ['#FFD700', '#FDB931', '#b44fff', '#fff', '#a0f0ff'];

function setTokenBorderColor(tokenEl, code) {
    tokenEl.style.borderColor = code ? getMbtiColor(code) : 'rgba(255,255,255,0.1)';
}

function setRitualButtonReady(btn) {
    btn.disabled = false;
    btn.innerHTML = '궁합 보기';
    btn.removeEventListener('click', revealAstralSynergy);
    btn.addEventListener('click', revealAstralSynergy);
    btn.style.background = '#17181c';
    btn.style.color = '#fff';
    btn.style.cursor = 'pointer';
    btn.style.opacity = '1';
}

function setRitualButtonPending(btn) {
    btn.disabled = true;
    btn.innerHTML = selectedTotems.length === 0 ? '본캐를 먼저 선택하세요' : '부캐를 선택하면 궁합 보기 가능';
    btn.removeEventListener('click', revealAstralSynergy);
    btn.style.background = '#d7d9de';
    btn.style.color = '#8f949f';
    btn.style.cursor = 'not-allowed';
    btn.style.opacity = '0.7';
}

function getRitualElements() {
    return {
        stage: document.getElementById('astralRitualStage'),
        t1El: document.getElementById('ritualToken1'),
        t2El: document.getElementById('ritualToken2'),
        msg: document.getElementById('ritualMessage'),
        subMsg: document.getElementById('ritualSubMsg'),
        glow: document.getElementById('ritualBgGlow'),
        flash: document.getElementById('ritualFlash'),
        mirror: document.getElementById('soulMirror'),
        mirrorInner: document.getElementById('mirrorInner'),
        particles: document.getElementById('ritualParticles')
    };
}

function resetRitualTokens(t1El, t2El, a1, a2) {
    t1El.style.transition = 'none';
    t2El.style.transition = 'none';

    t1El.innerHTML = a1.animal;
    t1El.classList.add('ritual-token--left');
    t1El.classList.remove('ritual-token--right');
    t1El.style.left = '8%';
    t1El.style.top = '45%';
    t1El.style.opacity = '1';
    t1El.style.fontSize = '4.5rem';
    t1El.style.transform = 'translate(-50%,-50%)';

    t2El.innerHTML = a2.animal;
    t2El.classList.add('ritual-token--right');
    t2El.classList.remove('ritual-token--left');
    t2El.style.left = '92%';
    t2El.style.top = '45%';
    t2El.style.opacity = '1';
    t2El.style.fontSize = '4.5rem';
    t2El.style.transform = 'translate(-50%,-50%)';
}

function resetRitualVisualState(el) {
    el.msg.style.opacity = '0';
    el.msg.innerHTML = '';
    el.subMsg.style.opacity = '0';
    el.subMsg.innerHTML = '';
    el.flash.style.opacity = '0';
    el.mirror.classList.remove('explode');
    el.mirrorInner.classList.remove('active');
    el.glow.classList.remove('active');
    el.particles.innerHTML = '';
}

function setRitualMessage(msgEl, text, opacity) {
    msgEl.innerHTML = text;
    msgEl.style.opacity = opacity;
}

function phaseInit(el) {
    el.glow.classList.add('active');
    el.mirrorInner.classList.add('active');
    setRitualMessage(el.msg, '영혼을 소환하는 중...', '1');
}

function phaseSurge(el) {
    el.t1El.style.transition = 'all 0.8s cubic-bezier(0.55, 0, 1, 0.45)';
    el.t2El.style.transition = 'all 0.8s cubic-bezier(0.55, 0, 1, 0.45)';
    el.t1El.style.left = '35%';
    el.t1El.style.top = '38%';
    el.t1El.style.fontSize = '3rem';
    el.t2El.style.left = '65%';
    el.t2El.style.top = '38%';
    el.t2El.style.fontSize = '3rem';
    setRitualMessage(el.msg, '파동이 충돌한다...', '1');
}

function phaseMerge(el) {
    el.t1El.style.transition = 'all 0.6s ease-in';
    el.t2El.style.transition = 'all 0.6s ease-in';
    el.t1El.style.left = '50%';
    el.t1El.style.top = '40%';
    el.t1El.style.opacity = '0';
    el.t1El.style.transform = 'translate(-50%,-50%) scale(0.2)';
    el.t2El.style.left = '50%';
    el.t2El.style.top = '40%';
    el.t2El.style.opacity = '0';
    el.t2El.style.transform = 'translate(-50%,-50%) scale(0.2)';
    setRitualMessage(el.msg, '공명이 시작된다···', '1');
}

function createRitualParticle(index, count) {
    const p = document.createElement('div');
    p.className = 'ritual-particle';

    const size = Math.random() * 10 + 4;
    const angle = (index / count) * 360;
    const distance = 80 + Math.random() * 180;
    const tx = Math.cos(angle * Math.PI / 180) * distance;
    const ty = Math.sin(angle * Math.PI / 180) * distance;
    const color = RITUAL_PARTICLE_COLORS[Math.floor(Math.random() * RITUAL_PARTICLE_COLORS.length)];

    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    p.style.background = color;
    p.style.boxShadow = `0 0 ${size * 2}px ${color}`;
    p.style.left = `calc(50% - ${size / 2}px)`;
    p.style.top = '38%';
    p.style.setProperty('--tx', `${tx}px`);
    p.style.setProperty('--ty', `${ty}px`);
    p.style.animationDelay = `${Math.random() * 0.3}s`;
    p.style.animationDuration = `${0.8 + Math.random() * 0.6}s`;

    return p;
}

function spawnRitualParticles(container, count) {
    container.innerHTML = '';
    for (let i = 0; i < count; i++) {
        container.appendChild(createRitualParticle(i, count));
    }
    setTimeout(() => {
        container.innerHTML = '';
    }, 1500);
}

function phaseBurst(el) {
    el.mirror.classList.add('explode');
    el.msg.style.opacity = '0';

    el.flash.style.transition = 'opacity 0.15s';
    el.flash.style.opacity = '0.9';
    setTimeout(() => {
        el.flash.style.opacity = '0';
    }, 200);

    spawnRitualParticles(el.particles, 40);
}

function phaseComplete(el) {
    el.mirror.classList.remove('explode');
    setRitualMessage(el.msg, '✦ 공명 완료 ✦', '1');
    el.msg.style.color = '#fff';
    el.subMsg.innerHTML = '두 영혼의 궤적이 하나의 운명으로 수렴했다';
    el.subMsg.style.opacity = '1';
}

function runRitualTimeline(el, onFinish) {
    setTimeout(() => phaseInit(el), RITUAL_PHASE_TIMINGS.init);
    setTimeout(() => phaseSurge(el), RITUAL_PHASE_TIMINGS.surge);
    setTimeout(() => phaseMerge(el), RITUAL_PHASE_TIMINGS.merge);
    setTimeout(() => phaseBurst(el), RITUAL_PHASE_TIMINGS.burst);
    setTimeout(() => phaseComplete(el), RITUAL_PHASE_TIMINGS.complete);
    setTimeout(() => {
        el.stage.style.display = 'none';
        if (typeof onFinish === 'function') onFinish();
    }, RITUAL_PHASE_TIMINGS.finish);
}

function bindTotemCardEvents(card, code) {
    card.addEventListener('click', () => selectTotem(card, code));
    card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            selectTotem(card, code);
        }
    });
    const infoBtn = card.querySelector('.totem-info-btn');
    if (infoBtn) {
        infoBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            openMbtiDetail(code);
        });
    }
}

function buildMbtiCompatibilityMap() {
    const map = {};
    const codes = Object.keys(ASTRAL_DATA);
    const goodThreshold = 72;
    const badThreshold = 42;

    for (let i = 0; i < codes.length; i++) {
        const base = codes[i];
        map[base] = { good: [], soso: [], bad: [] };
        for (let j = 0; j < codes.length; j++) {
            const target = codes[j];
            if (base === target) {
                map[base].soso.push(target);
                continue;
            }
            const score = getPairScore(base, target);
            if (score >= goodThreshold) map[base].good.push(target);
            else if (score <= badThreshold) map[base].bad.push(target);
            else map[base].soso.push(target);
        }
    }

    return map;
}

function applyCompatibilityPalette(baseCode) {
    const cards = document.querySelectorAll('.totem-card');
    cards.forEach((card) => {
        card.classList.remove('totem-card--good', 'totem-card--soso', 'totem-card--bad');
        card.classList.add('totem-card--soso');
    });

    if (!baseCode) return;
    if (!mbtiCompatibilityMap) mbtiCompatibilityMap = buildMbtiCompatibilityMap();
    const map = mbtiCompatibilityMap[baseCode];
    if (!map) return;

    map.good.forEach((code) => {
        const node = document.querySelector(`.totem-card[data-code="${code}"]`);
        if (!node) return;
        node.classList.remove('totem-card--soso', 'totem-card--bad');
        node.classList.add('totem-card--good');
    });
    map.bad.forEach((code) => {
        const node = document.querySelector(`.totem-card[data-code="${code}"]`);
        if (!node) return;
        node.classList.remove('totem-card--soso', 'totem-card--good');
        node.classList.add('totem-card--bad');
    });
}

function updateSelectionGuide() {
    const titleEl = document.querySelector('.astral-title');
    const guideMain = document.getElementById('mbtiSelectionGuideMain');
    const guideSub = document.getElementById('mbtiSelectionGuideSub');
    if (!guideMain || !guideSub) return;

    if (selectedTotems.length === 0) {
        if (titleEl) titleEl.textContent = 'MBTI 궁합표';
        guideMain.textContent = '본캐 MBTI를 먼저 선택해 주세요';
        guideSub.textContent = 'GOOD, SOSO, BAD 색상으로 궁합 힌트를 먼저 볼 수 있어요.';
        return;
    }

    if (selectedTotems.length === 1) {
        if (titleEl) titleEl.textContent = `${selectedTotems[0]}와 다른 MBTI 궁합`;
        guideMain.textContent = `본캐 ${selectedTotems[0]} 선택 완료`;
        guideSub.textContent = '부캐 MBTI를 선택하면 궁합 보기 버튼이 활성화됩니다.';
        return;
    }

    if (titleEl) titleEl.textContent = `${selectedTotems[0]}와 ${selectedTotems[1]} 궁합 결과`;
    guideMain.textContent = `본캐 ${selectedTotems[0]}, 부캐 ${selectedTotems[1]}`;
    guideSub.textContent = '궁합 보기 버튼을 눌러 결과를 확인하세요.';
}

function bindMbtiDetailEvents(sheet, code, isSelected) {
    const closeBtn = sheet.querySelector('.mbti-sheet-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => sheet.remove());
    }

    const tabs = sheet.querySelectorAll('.mbti-sheet-tab');
    tabs.forEach((tab) => {
        const panelId = tab.getAttribute('data-panel');
        tab.addEventListener('click', () => switchMbtiTab(tab, panelId));
    });

    const selectBtn = sheet.querySelector('.mbti-select-btn');
    if (selectBtn) {
        selectBtn.addEventListener('click', () => {
            if (isSelected) {
                sheet.remove();
                return;
            }
            selectTotemFromDetail(code);
        });
    }
}

function __lockMbtiBody() {
    if (__mbtiBodyLocked) return;
    __mbtiBodyLocked = true;
}

function __unlockMbtiBody() {
    if (!__mbtiBodyLocked) return;
    __mbtiBodyLocked = false;
}

function openMbtiModalCore() {
    // 직접 링크에서는 첫 탭을 기다리는 지연 스타일이 아직 연결되지 않을 수 있다.
    // 궁합 보기 버튼을 활성화하는 규칙은 전체 운세 스타일시트에 있다.
    const featureStyle = document.querySelector('link[data-cd-noncritical-style-src^="/styles/fortune-ui.css"]');
    if (featureStyle && featureStyle.media !== 'all') {
        featureStyle.rel = 'stylesheet';
        if (!featureStyle.getAttribute('href')) featureStyle.href = featureStyle.getAttribute('data-cd-noncritical-style-src');
        featureStyle.media = 'all';
    }
    const modal = document.getElementById('astralModal');
    // 다른 모달/오류로 body가 fixed 상태로 남았을 때 스크롤 잠김 방지
    if (window._perf && typeof window._perf.unlockBody === 'function') {
        window._perf.unlockBody();
    }
    __lockMbtiBody();
    modal.style.display = 'block';
    modal.scrollTop = 0;
    
    // Build Grid
    const grid = document.getElementById('astralGrid');
    grid.innerHTML = '';
    
    Object.keys(ASTRAL_DATA).forEach(code => {
        const item = ASTRAL_DATA[code];
        const card = document.createElement('div');
                const temperament = code.includes('NF') ? 'nf'
                    : code.includes('NT') ? 'nt'
                    : code.includes('SJ') ? 'sj'
                    : 'sp';
                card.className = 'totem-card totem-card--soso totem-card--' + temperament;
        card.setAttribute('data-code', code);
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        
        // Card: tap to select, info-btn to view detail
        card.innerHTML = `
            <div class="totem-icon">${item.animal}</div>
                        <div class="totem-code">${item.code}</div>
                        <div class="totem-title">${item.title}</div>
                        <button class="totem-info-btn" type="button" title="${_astralSoulText("astralSoul.018")}" aria-label="${item.code} ${_astralSoulText("astralSoul.001")}">
                            <span class="totem-info-glyph">i</span>
                        </button>
        `;
        bindTotemCardEvents(card, code);
        grid.appendChild(card);
    });
    
    resetSelection();
    applyCompatibilityPalette('');
    updateSelectionGuide();
    
    // Reset Ritual Stage if exists
    const ritualStage = document.getElementById('astralRitualStage');
    if(ritualStage) ritualStage.style.display = 'none';
    document.getElementById('astralGrid').style.display = 'grid';
    document.querySelector('.astral-header').style.display = 'block';
}

function openMbtiModal() {
    if (typeof window._cdOpenPaidServiceGate !== 'function') {
        window.alert('결제 모듈을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
        return;
    }
    let opened = false;
    const finish = () => {
        if (opened) return;
        opened = true;
        openMbtiModalCore();
    };
    return Promise.resolve(window._cdOpenPaidServiceGate({
        title: 'MBTI 동물 궁합',
        reason: 'MBTI 동물 궁합 티저 해석',
        featureKey: 'mbti-animal-compat',
        coinPrice: 30,
        cost: 30,
        amountKRW: 3000,
        requestId: 'mbti-animal-compat:' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9),
        resume: { kind: 'mbti-animal-compat', action: 'openMbtiModal', args: {} },
        onGranted: finish,
        onPassApplied: finish
    })).then(result => {
        if (result && (result.status === 'granted' || result.ok === true || result.payload)) finish();
    }).catch(() => {});
}

if (window.__cdCheckoutEntry && typeof window.__cdCheckoutEntry.registerPaidResumeHandler === 'function') {
    window.__cdCheckoutEntry.registerPaidResumeHandler('mbti-animal-compat', function () {
        openMbtiModalCore();
        return true;
    });
}

function closeMbtiModal() {
    const detail = document.getElementById('mbtiDetailSheet');
    if (detail) detail.remove();
    const resultLayer = document.getElementById('astralResult');
    if (resultLayer) resultLayer.style.display = 'none';
    document.getElementById('astralModal').style.display = 'none';
    __unlockMbtiBody();
}

function selectTotem(card, code) {
    const currentIdx = selectedTotems.indexOf(code);

    if (currentIdx !== -1) {
        selectedTotems.splice(currentIdx, 1);
        card.classList.remove('selected');
        if (selectedTotems.length === 0) {
            mbtiPickStep = 0;
            applyCompatibilityPalette('');
        } else {
            mbtiPickStep = 1;
            applyCompatibilityPalette(selectedTotems[0]);
        }
        updateSelectionGuide();
        updateRitualBar();
        return;
    }

    if (selectedTotems.length === 0) {
        selectedTotems.push(code);
        card.classList.add('selected');
        mbtiPickStep = 1;
        applyCompatibilityPalette(code);
        updateSelectionGuide();
        updateRitualBar();
        return;
    }

    if (selectedTotems.length === 1) {
        selectedTotems.push(code);
        card.classList.add('selected');
        mbtiPickStep = 2;
        updateSelectionGuide();
        updateRitualBar();
        return;
    }

    const oldSecond = selectedTotems[1];
    const oldSecondCard = document.querySelector(`.totem-card[data-code="${oldSecond}"]`);
    if (oldSecondCard) oldSecondCard.classList.remove('selected');

    selectedTotems[1] = code;
    card.classList.add('selected');
    mbtiPickStep = 2;
    updateSelectionGuide();
    updateRitualBar();
}

function updateRitualBar() {
    const bar = document.getElementById('astralRitualBar');
    const container = document.querySelector('.astral-container');
    const t1 = document.getElementById('token1');
    const t2 = document.getElementById('token2');
    const btn = bar.querySelector('.ritual-btn');
    
    // Show/Hide Bar Logic with Animation
    if (selectedTotems.length > 0) {
        bar.style.display = 'flex'; // Ensure visible
        // double-rAF: display 적용 후 다음 프레임에서 transition 트리거 (void offsetWidth 제거)
        requestAnimationFrame(function () { requestAnimationFrame(function () { bar.classList.add('active'); }); });
        if (container) container.classList.add('ritual-bar-visible');
    } else {
        bar.classList.remove('active');
        if (container) container.classList.remove('ritual-bar-visible');
        // Wait for animation to finish before hiding (0.4s)
        setTimeout(() => {
            if (!bar.classList.contains('active')) {
                bar.style.display = 'none';
            }
        }, 400); 
    }

    // Update Token 1
    t1.className = 'mini-token ' + (selectedTotems[0] ? 'filled' : 'empty');
    if (selectedTotems[0]) {
        t1.innerHTML = ASTRAL_DATA[selectedTotems[0]].animal;
        setTokenBorderColor(t1, selectedTotems[0]);
    } else {
        t1.innerHTML = '';
        setTokenBorderColor(t1, '');
    }
    
    // Update Token 2
    t2.className = 'mini-token ' + (selectedTotems[1] ? 'filled' : 'empty');
    if (selectedTotems[1]) {
        t2.innerHTML = ASTRAL_DATA[selectedTotems[1]].animal;
        setTokenBorderColor(t2, selectedTotems[1]);
    } else {
        t2.innerHTML = '';
        setTokenBorderColor(t2, '');
    }
    
    // Update Button State
    if (selectedTotems.length === 2) {
        setRitualButtonReady(btn);
    } else {
        setRitualButtonPending(btn);
    }
}

function openMbtiDetail(code) {
    const item = ASTRAL_DATA[code];
    const container = document.getElementById('astralModal').querySelector('.astral-container');
    
    // Remove existing sheet if any
    const existing = document.getElementById('mbtiDetailSheet');
    if (existing) existing.remove();
    
    const isSelected = selectedTotems.includes(code);
    const sheet = document.createElement('div');
    sheet.id = 'mbtiDetailSheet';
    sheet.className = 'mbti-detail-sheet';
    sheet.innerHTML = `
        <div class="mbti-sheet-hero mbti-sheet-hero--aurora">
            <button class="mbti-sheet-close" type="button">←</button>
            <span class="mbti-sheet-icon">${item.animal}</span>
            <div class="mbti-sheet-code">${item.code}</div>
            <div class="mbti-sheet-title">${item.title}</div>
            <div class="mbti-sheet-desc">${item.desc}</div>
        </div>
        
        <div class="mbti-sheet-tabs">
            <div class="mbti-sheet-tab active" data-panel="soul">🧠 성격</div>
            <div class="mbti-sheet-tab" data-panel="path">🎯 진로</div>
            <div class="mbti-sheet-tab" data-panel="heart">💘 연애</div>
        </div>
        
        <div class="mbti-sheet-panel active" data-panel="soul">${item.layer1}</div>
        <div class="mbti-sheet-panel" data-panel="path">${item.layer2}</div>
        <div class="mbti-sheet-panel" data-panel="heart">${item.layer3}</div>
        
        <button class="mbti-select-btn${isSelected ? ' already' : ''}" type="button">
            ${isSelected ? '✓ 이미 선택됨 (닫기)' : '이 유형 선택하기'}
        </button>
    `;
    container.appendChild(sheet);
    bindMbtiDetailEvents(sheet, code, isSelected);
}

function switchMbtiTab(tabEl, panelId) {
    const sheet = document.getElementById('mbtiDetailSheet');
    if (!sheet) return;
    sheet.querySelectorAll('.mbti-sheet-tab').forEach(t => t.classList.remove('active'));
    sheet.querySelectorAll('.mbti-sheet-panel').forEach(p => p.classList.remove('active'));
    tabEl.classList.add('active');
    const panel = sheet.querySelector(`.mbti-sheet-panel[data-panel="${panelId}"]`);
    if (panel) panel.classList.add('active');
}

function selectTotemFromDetail(code) {
    // Select the totem programmatically
    const card = document.querySelector(`.totem-card[data-code="${code}"]`);
    if (card) selectTotem(card, code);
    document.getElementById('mbtiDetailSheet').remove();
}

function resetSelection() {
    selectedTotems = [];
    mbtiPickStep = 0;
    updateRitualBar();
    document.querySelectorAll('.totem-card').forEach(c => c.classList.remove('selected'));
    applyCompatibilityPalette('');
    updateSelectionGuide();
    
    // UI Reset
    document.getElementById('astralGrid').style.display = 'grid';
    document.querySelector('.astral-header').style.display = 'block';
    document.getElementById('astralRitualStage').style.display = 'none';
    document.getElementById('astralResult').style.display = 'none';
}

function closeResultLayer() {
    const resLayer = document.getElementById('astralResult');
    resLayer.style.display = 'none';
}

function revealAstralSynergy() {
    if (selectedTotems.length !== 2) return;

    // Close detail sheet if open
    const ds = document.getElementById('mbtiDetailSheet');
    if (ds) ds.remove();

    // Hide grid and bar
    document.getElementById('astralGrid').style.display = 'none';
    const bar = document.getElementById('astralRitualBar');
    bar.classList.remove('active');
    setTimeout(() => { bar.style.display = 'none'; }, 400);
    document.querySelector('.astral-header').style.display = 'none';

    // Show Ritual Stage
    const ritual = getRitualElements();
    ritual.stage.style.display = 'flex';

    const a1 = ASTRAL_DATA[selectedTotems[0]];
    const a2 = ASTRAL_DATA[selectedTotems[1]];
    const synergy = getSynergyText(a1, a2);

    resetRitualTokens(ritual.t1El, ritual.t2El, a1, a2);
    resetRitualVisualState(ritual);
    runRitualTimeline(ritual, () => showSynergyResult(synergy));
}

function createNode(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
}

function createSynergyStatsBody(statsItems) {
    const root = createNode('div', 'synergy-stats');
    statsItems.forEach((item) => {
        const row = createNode('div', 'synergy-stat-row');
        const label = createNode('span', 'synergy-stat-label', item.label);
        const valueClass = item.highlight
            ? 'synergy-stat-value synergy-stat-value--match'
            : 'synergy-stat-value';
        const value = createNode('span', valueClass, item.value);
        row.appendChild(label);
        row.appendChild(value);
        root.appendChild(row);
    });
    return root;
}

function createSynergySection(kind, icon, title, bodyContent) {
    const section = createNode('div', `res-section-card res-section-card--${kind}`);

    if (kind === 'key') {
        const watermark = createNode('div', 'res-watermark', '🔑');
        watermark.setAttribute('aria-hidden', 'true');
        section.appendChild(watermark);
    }

    const head = createNode('div', 'res-section-head');
    head.appendChild(createNode('span', 'res-section-icon', icon));
    head.appendChild(createNode('span', '', title));
    section.appendChild(head);

    const body = createNode('div', 'res-section-body');
    if (typeof bodyContent === 'string') {
        body.innerHTML = bodyContent;
    } else if (bodyContent instanceof Node) {
        body.appendChild(bodyContent);
    }
    section.appendChild(body);

    return section;
}

function createSynergyResultHeader(c1, c2) {
    const header = createNode('header', 'res-header res-header--compact');
    const tokenRow = createNode('div', 'res-token-row');

    const col1 = createNode('div', 'res-token-col');
    col1.appendChild(createNode('div', 'res-token-animal', c1.animal));
    col1.appendChild(createNode('div', 'res-token-code', c1.code));

    const vs = createNode('div', 'res-token-vs', 'X');

    const col2 = createNode('div', 'res-token-col');
    col2.appendChild(createNode('div', 'res-token-animal', c2.animal));
    col2.appendChild(createNode('div', 'res-token-code', c2.code));

    tokenRow.appendChild(col1);
    tokenRow.appendChild(vs);
    tokenRow.appendChild(col2);
    header.appendChild(tokenRow);

    header.appendChild(createNode('h2', 'res-title res-title--bright', `${c1.code}와 다른 MBTI 궁합`));

    const mbtiBadge = createNode('div', 'res-mbti res-mbti--badge');
    mbtiBadge.appendChild(document.createTextNode(`본캐 ${c1.code}, 부캐 ${c2.code}`));
    header.appendChild(mbtiBadge);

    return header;
}

function createSynergyKeywordBox(title) {
    const box = createNode('div', 'synergy-box synergy-box--premium');
    box.appendChild(createNode('div', 'res-label res-label--center', '핵심 케미 요약'));
    box.appendChild(createNode('div', 'res-text res-text--keyword', `"${title}"`));
    return box;
}

function createSynergySectionGrid(synergy) {
    const grid = createNode('div', 'res-grid-stack');
    grid.appendChild(createSynergySection('stats', '📊', '궁합 점수', createSynergyStatsBody(synergy.statsItems)));
    grid.appendChild(createSynergySection('light', '🟢', 'GOOD 포인트', synergy.pros));
    grid.appendChild(createSynergySection('shadow', '🔴', '주의 포인트', synergy.cons));
    grid.appendChild(createSynergySection('key', '🟡', '관계 유지 팁', synergy.advice));
    return grid;
}

function showSynergyResult(precomputedSynergy) {
    const c1 = ASTRAL_DATA[selectedTotems[0]];
    const c2 = ASTRAL_DATA[selectedTotems[1]];
    
    const resLayer = document.getElementById('astralResult');
    
    // Set Back Button to Selection
    const backBtn = resLayer.querySelector('.back-btn');
    backBtn.removeEventListener('click', closeMbtiModal);
    backBtn.addEventListener('click', closeMbtiModal);
    backBtn.innerHTML = "← 다시 선택하기";

    const resContent = document.getElementById('astralResultContent');
    const synergy = precomputedSynergy || getSynergyText(c1, c2);

    resContent.replaceChildren();

    const fragment = document.createDocumentFragment();
    fragment.appendChild(createSynergyResultHeader(c1, c2));
    fragment.appendChild(createSynergyKeywordBox(synergy.title));
    fragment.appendChild(createSynergySectionGrid(synergy));

    const resetBtn = createNode('button', 'ritual-btn ritual-btn--reset', '다른 조합 다시 보기');
    resetBtn.type = 'button';
    fragment.appendChild(resetBtn);
    fragment.appendChild(createNode('div', 'res-spacer'));
    resContent.appendChild(fragment);

    if (resetBtn) {
        resetBtn.addEventListener('click', resetSelection);
    }
    
    resLayer.style.display = 'block';
}

function getMbtiColor(id) {
    if (id.includes('NF')) return '#A5D6A7'; 
    if (id.includes('NT')) return '#90CAF9'; 
    if (id.includes('SJ')) return '#B0BEC5'; 
    if (id.includes('SP')) return '#FFCC80'; 
    return '#8B5CF6';
}

function getPairScore(code1, code2) {
    if (code1 === code2) return 66;
    let score = 50;
    for (let i = 0; i < 4; i++) {
        if (code1[i] === code2[i]) score += 8;
    }
    if (code1[0] !== code2[0]) score += 4;
    if (code1[2] === code2[2]) score += 6;
    if (code1[3] !== code2[3]) score += 4;
    if (score > 95) score = 95;
    if (score < 30) score = 30;
    return score;
}

function getSynergyText(t1, t2) {
    // Calculate difference vector
    let same = [];
    let diff = [];
    ['E/I','S/N','T/F','J/P'].forEach((type, idx) => {
        if(t1.code[idx] === t2.code[idx]) same.push(type);
        else diff.push(type);
    });

    let title, pros, cons, advice, statsItems;
    
    // Create Dynamic Stats
    const matchScore = getPairScore(t1.code, t2.code);
    const empathyScore = t1.code[2] === t2.code[2] ? '★★★★★' : '★★★☆☆';
    const actionScore = t1.code[3] === t2.code[3] ? '★★★★★' : '★★★☆☆';
    const convoScore = t1.code[1] === t2.code[1] ? '★★★★☆' : '★★☆☆☆';

    statsItems = [
        { label: _astralSoulText("astralSoul.019"), value: `${matchScore}%`, highlight: true },
        { label: _astralSoulText("astralSoul.020"), value: empathyScore, highlight: false },
        { label: _astralSoulText("astralSoul.021"), value: actionScore, highlight: false },
        { label: _astralSoulText("astralSoul.022"), value: convoScore, highlight: false }
    ];

    // Special Combinations (Best Matches)
    const isIdeal = (
        (t1.code === 'INTJ' && t2.code === 'ENFP') || (t1.code === 'ENFP' && t2.code === 'INTJ') ||
        (t1.code === 'INFJ' && t2.code === 'ENTP') || (t1.code === 'ENTP' && t2.code === 'INFJ') ||
        (t1.code === 'ISFJ' && t2.code === 'ESFP') || (t1.code === 'ESFP' && t2.code === 'ISFJ') ||
        (t1.code === 'ISTJ' && t2.code === 'ESTP') || (t1.code === 'ESTP' && t2.code === 'ISTJ')
    );

    const isConflict = (
        (t1.code.includes('ST') && t2.code.includes('NF')) || 
        (t1.code.includes('NF') && t2.code.includes('ST'))
    );

    // 글자 네 자리를 하나씩 견준 근거. 같은 자리는 장점, 다른 자리는 고비와 방법이 된다.
    const AXES = {
        'E/I': {
            same: t1.code[0] === 'E' ? '둘 다 밖에서 힘을 얻으니(E) 주말 약속을 정할 때 손발이 맞아요.' : '둘 다 혼자 있어야 힘이 차오르니(I) 말없이 같은 방에 있는 시간이 쉼이 돼요.',
            diff: '한 사람은 사람들 속에서 기운이 나고(E), 한 사람은 혼자 있어야 기운이 돌아와요(I). 쉬는 날마다 한쪽은 답답하고 한쪽은 지칩니다.',
            help: '쉬는 날을 반으로 나누면 도움이 돼요. 오전은 함께 나가고 저녁은 각자 보내세요.',
        },
        'S/N': {
            same: t1.code[1] === 'S' ? '눈앞의 사실부터 보는 눈(S)이 같아서 살림과 돈 이야기가 빨리 끝나요.' : '보이지 않는 뜻을 좇는 눈(N)이 같아서 밤새 이야기해도 주제가 마르지 않아요.',
            diff: '한 사람은 지금 있는 사실을 말하고(S), 한 사람은 앞으로의 그림을 말해요(N). 같은 일을 두고도 서로 딴소리를 한다고 느낍니다.',
            help: '이야기를 꺼낼 때 사실인지 상상인지 먼저 밝히면 도움이 돼요. "지금 이야기야", "나중 이야기야"라고 한마디만 붙이세요.',
        },
        'T/F': {
            same: t1.code[2] === 'T' ? '둘 다 옳고 그름을 먼저 따지니(T) 다퉈도 뒤끝이 남지 않아요.' : '둘 다 마음을 먼저 살피니(F) 표정만 보고도 서로의 하루를 알아차려요.',
            diff: '속상한 일이 생기면 한 사람은 해결책을 내놓고(T), 한 사람은 위로를 기다려요(F). 도우려던 말이 상처가 됩니다.',
            help: '답을 주기 전에 먼저 물어보면 도움이 돼요. "들어 줄까, 같이 풀어 볼까?"라고 물으세요.',
        },
        'J/P': {
            same: t1.code[3] === 'J' ? '둘 다 정해 놓아야 편하니(J) 약속 시간과 계획으로 싸울 일이 없어요.' : '둘 다 그날의 바람을 따르니(P) 갑자기 떠난 길이 가장 좋은 추억이 돼요.',
            diff: '한 사람은 정해 놓아야 편하고(J), 한 사람은 열어 두어야 편해요(P). 한쪽은 무책임하다고, 한쪽은 숨이 막힌다고 느낍니다.',
            help: '예약은 J가, 현장은 P가 맡으면 도움이 돼요. 다음 나들이부터 하루에 빈칸 두 시간을 남겨 두세요.',
        },
    };
    // 다툼이 깊어지는 순서로 고비를 고른다.
    const hardest = ['T/F', 'S/N', 'J/P', 'E/I'].filter((axis) => diff.includes(axis)).slice(0, 2);
    let opening;
    if (t1.code === t2.code) {
        title = _astralSoulText("astralSoul.023");
        opening = `네 글자가 모두 같은 <b>${t1.code}</b> 두 사람이에요. 거울 앞에 선 것처럼, 설명하지 않아도 서로의 속을 압니다.`;
    } else if (isIdeal) {
        title = _astralSoulText("astralSoul.024");
        opening = '한 사람의 빈 곳에 다른 사람의 힘이 꼭 맞게 들어가는 짝이에요. 자물쇠와 열쇠처럼 만나야 문이 열립니다.';
    } else if (same.includes('S/N') && diff.includes('J/P')) {
        title = _astralSoulText("astralSoul.025");
        opening = '같은 별을 보면서 다른 길로 걷는 두 사람이에요. 생각은 통하고 움직이는 법이 달라, 함께 일을 벌이면 빈틈이 없습니다.';
    } else if (isConflict) {
        title = _astralSoulText("astralSoul.026");
        opening = '서로 다른 나라에서 온 두 사람이에요. 혼자였다면 평생 열지 않았을 문을 상대가 열어 줍니다.';
    } else {
        title = _astralSoulText("astralSoul.027");
        opening = '닮은 빛과 다른 빛이 한 유리 안에서 섞이는 사이예요. 편안함과 설렘이 번갈아 찾아옵니다.';
    }
    pros = [opening].concat(same.map((axis) => AXES[axis].same)).join(' ');
    if (!same.length) pros += ' 네 글자가 모두 다르니, 둘이 합치면 못 보는 쪽이 없어요.';
    if (hardest.length) {
        cons = hardest.map((axis) => AXES[axis].diff).join(' ');
        advice = hardest.map((axis) => AXES[axis].help).join(' ');
    } else {
        cons = '약점까지 똑같아요. 한 사람이 피하는 일은 다른 사람도 피하니, 집안에 아무도 손대지 않는 일이 쌓입니다.';
        advice = '둘 다 미루는 일을 하나씩 나눠 맡으면 도움이 돼요. 오늘 종이에 두 가지를 적고 하나씩 고르세요.';
    }

    return { title, pros, cons, advice, statsItems };
}
