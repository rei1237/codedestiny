import { gardenMoments, mountYeoni } from './yeoni-stage.mjs';

// Isolate the approved garden artwork and controls from the shared header and bottom navigation.
// This template contains only static UI. Dialogue is assigned through textContent below.
const template = document.createElement('template');
template.innerHTML = `<style>
*{box-sizing:border-box}dialog{color-scheme:light;background:#faf5eb;color:#442731;font-family:var(--font-body, system-ui),"Malgun Gothic",system-ui,sans-serif;word-break:keep-all;line-height:1.65;letter-spacing:-.022em;-webkit-font-smoothing:antialiased}
button{font:inherit;cursor:pointer;color:inherit;letter-spacing:inherit;touch-action:manipulation;border:0;background:transparent;padding:0;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:3px solid #803548;outline-offset:3px}
header,footer{display:flex;align-items:center;justify-content:space-between;max-width:1280px;margin:0 auto;padding:22px 4vw}
header{border-bottom:1px solid #8b643431}b,h1,h2,.serif{font-family:"Batang","Songti SC","Noto Serif KR",serif}
b{font-weight:700;display:flex;align-items:center;gap:12px;font-size:20px}
svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.45;stroke-linejoin:round;stroke-linecap:round}
b svg{width:35px;height:34px;color:#a14a55}
#pause{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border:1px solid #b69978a1;border-radius:28px;font-size:14px;font-weight:640;height:44px}
#pause svg{width:18px;stroke-width:1.9}
#pause[aria-pressed=false] .resume,#pause[aria-pressed=true] .stop{display:none}
main{max-width:1280px;margin:auto}
.scene{isolation:isolate;position:relative;display:grid;grid-template-columns:.95fr 1.05fr;grid-template-areas:"info image";align-items:center;min-height:610px;overflow:hidden}
.scene::before{content:"";position:absolute;z-index:-2;inset:0;background:center right/cover no-repeat url("/images/home/illustrated/yeoni-moon-garden-1280.webp")}
.scene::after{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(90deg,#fff5eaf5 0%,#fff2e4e8 27%,#fff2e599 45%,transparent 71%),linear-gradient(0deg,#5c202521,transparent 21%)}
.image{display:grid;place-items:center;position:relative;align-self:stretch;grid-area:image;margin-top:12%;margin-right:5%}
#tap{position:absolute;display:block;width:min(100%,570px);aspect-ratio:1;bottom:0;border-radius:50%}
canvas{display:block;width:100%;height:100%;pointer-events:none;contain:strict}
#still{position:absolute;inset:8%;width:84%}[hidden]{display:none!important}
.info{grid-area:info;padding:35px 0 34px clamp(42px,6vw,98px);z-index:1}
.label{display:flex;align-items:center;gap:12px;color:#884453;font-size:15px;letter-spacing:.14em;font-weight:680}
.label:before,.label:after{content:"";display:inline-block;background:#ac775580;height:1px;width:30px}.label:before{display:none}
h1{font-size:clamp(44px,4.4vw,64px);font-weight:600;letter-spacing:-.075em;line-height:1.32;margin:12px 0 35px}
#words{min-height:145px;white-space:pre-line;}
h2{font-size:clamp(23px,2.22vw,31px);letter-spacing:-.06em;color:#733141;font-weight:700;margin:0 0 9px;line-height:1.55}
p{margin:0;font-size:clamp(16px,1.53vw,21px);line-height:1.8;color:#563942}
nav{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;max-width:450px;margin-top:20px}
nav button{border-radius:15px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:86px;font-size:15px;font-weight:690;min-width:0;border:1px solid #b99075a8;background:#fffaf1cc;transition:color .24s,background .25s,transform .25s;box-shadow:0 4px 15px #8040230a}
nav button[aria-pressed=true]{color:#ffe8be;background:#68293b;border-color:#68293b;box-shadow:0 6px 18px #76384822}
nav button:active{transform:translateY(2px)}
nav button svg{color:#a45158}nav button[aria-pressed=true] svg{color:#ffe1ab}
footer{font-size:14px;color:#735357;padding-block:22px 28px;gap:14px;border-top:1px solid #ba936a50}
footer button{display:inline-flex;align-items:center;gap:8px;font-weight:650;color:#673944;min-height:44px;flex-shrink:0}
footer button i{background:#cdb2a1;border-radius:1em;width:34px;height:20px;display:inline-flex;align-items:center;padding:3px}
footer button i:before{content:"";height:14px;width:14px;display:block;border-radius:50%;background:#fff8ea;transition:transform .18s}
footer button[aria-pressed=true] i{background:#853550}footer button[aria-pressed=true] i:before{transform:translateX(14px)}
@media (min-width:1000px) and (min-height:840px){.scene{min-height:min(74vh,750px)}#tap{bottom:4%}}
@media (max-width:849px){header{padding:10px 20px}b{font-family:var(--font-body, system-ui),sans-serif;font-size:18px;gap:8px}b svg{width:27px}#pause{font-size:13px;padding:7px 11px;gap:5px}
.scene{display:flex;flex-direction:column;min-height:0}
.scene::before{background-position:84% 40%;bottom:268px}
.scene::after{background:linear-gradient(0deg,#fff8ee 0px,#fff8ee 273px,#fff8eeeb 300px,#fff2e74a 355px,transparent 420px)}
.image{margin:0;min-height:0;height:clamp(268px,43svh,440px);display:flex;align-items:flex-end;justify-content:center}
#tap{width:auto;height:100%;bottom:-3%;max-width:104vw}
.info{text-align:center;width:100%;padding:0 17px 22px;background:linear-gradient(transparent,#fff8ee 20%);}
.label{display:none}h1{font-family:var(--font-body, system-ui),sans-serif;font-size:15px;letter-spacing:.05em;color:#915057;margin:4px auto 11px}
h2{font-family:var(--font-body, system-ui),sans-serif;font-weight:740;font-size:clamp(21px,5.7vw,30px);margin-bottom:7px}p{font-size:clamp(15px,3.85vw,18px);line-height:1.68}
#words{min-height:106px}nav{margin:13px auto 0;gap:7px}nav button{min-height:74px;border-radius:13px;font-size:14px;gap:5px}
footer{font-size:13px;padding:10px 20px max(12px,env(safe-area-inset-bottom));background:#faf5eb}
}
@media(max-width:360px){.info{padding-inline:12px}p{font-size:14px}nav button{font-size:13px}footer{font-size:12px;gap:8px;padding-inline:14px}#words{min-height:98px}#pause{font-size:12px}}
#tap{touch-action:pan-y pinch-zoom;-webkit-user-select:none;user-select:none}
#tap:focus-visible{outline-color:#fffaf3;box-shadow:0 0 0 5px #975264}
#tap:disabled,footer button:disabled,#pause:disabled{cursor:default}
#tap:disabled{pointer-events:none}
#still{inset:6.38% auto auto 7.45%;width:85.1%}
#hint{display:flex;align-items:center;gap:8px;color:#7b4148;font-weight:580}
#hint svg{color:#ac5960;width:19px;height:19px}
#hint[data-pet] svg{fill:#cc6874;color:#b95864}
.settings{display:flex;gap:clamp(20px,3vw,42px);align-items:center}
footer button i{order:1}
footer button:disabled{opacity:.6}
@media(max-width:849px){
 #tap{height:min(100%,100vw);width:auto;max-width:100vw;bottom:-1%}
 .image{height:min(100vw,clamp(256px,43svh,440px))}
 footer{display:grid;justify-content:center;grid-template-columns:1fr;gap:1px;padding:14px 16px max(12px,env(safe-area-inset-bottom))}
 #hint{justify-content:center;font-size:13px}
 .settings{justify-content:center;gap:clamp(20px,10vw,58px);font-size:13px}
 footer button{gap:7px}
}
@media(max-height:760px) and (max-width:849px){
 .image{height:min(100vw,clamp(230px,39svh,300px))}
 nav{margin-top:7px}nav button{min-height:65px}
 h1{margin-top:0;margin-bottom:6px}
 #words{min-height:97px}
 .info{padding-bottom:15px}
 footer{padding-block:9px max(6px,env(safe-area-inset-bottom))}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}

dialog{padding:0;border:0;margin:auto;width:min(100%,1280px);max-width:100%;max-height:100dvh;overscroll-behavior:contain;border-radius:22px}
dialog::backdrop{background:rgba(36,15,29,.62)}
.actions,#close{display:flex;align-items:center;justify-content:center}
.actions{gap:8px}#close{width:44px;height:44px;border-radius:50%}
@media(max-width:849px){dialog{border-radius:0;min-height:100dvh}header{padding: max(10px,env(safe-area-inset-top)) 12px 10px 16px;position:sticky;top:0;z-index:4;background:#faf5eb}.actions{gap:4px}}
@media(max-width:360px){header{padding-inline:10px 4px}b{font-size:16px;gap:5px}#pause{padding-inline:8px}}

/* Garden controls share a continuous paper rail. */
dialog { --garden-title: "CodeDestinySerifKR", "Nanum Myeongjo", Batang, serif; }
b,h1,h2,.serif { font-family:var(--garden-title); letter-spacing:-.03em; }
#pause { border-radius:8px; }
nav { gap:0; padding:4px 0; border-block:1px solid #c6a67c; }
nav button { position:relative; border-radius:4px; border:none; background:transparent; font-weight:600; }
nav button + button::before { content:""; position:absolute; left:0; top:20%; bottom:20%; width:1px; background:#d9c4ac; }
nav button[aria-pressed=true] { box-shadow:inset 0 0 0 3px #68293b, inset 0 0 0 4px #bc9359; }
nav button[aria-pressed=true]::before,nav button[aria-pressed=true]+button::before { display:none; }
nav button:focus-visible { z-index:1; }
</style><dialog aria-labelledby="title" lang="ko">
<header><b><svg viewBox="0 0 32 32"><path d="M16 26Q5 18 16 4Q27 18 16 26M16 26Q3 28 3 10Q10 11 12 15M16 26Q29 28 29 10Q22 11 20 15M2 23Q16 34 30 23"/><path d="M16 24v-7"/></svg>꿀꿀운세</b>
<div class="actions"><button type="button" id="pause" aria-pressed="false"><svg viewBox="0 0 24 24"><path class="stop" d="M8 5v14m8-14v14"/><path class="resume" d="M7 4l12 8-12 8z"/></svg><span>동작 멈추기</span></button><button type="button" id="close" aria-label="꽃정원 닫기" autofocus><svg viewBox="0 0 24 24"><path d="M6 6l12 12M6 18L18 6"/></svg></button></div></header>
<main><div class="scene">
<div class="image"><button type="button" aria-label="연이 쓰다듬기" id="tap"><img id="still" alt="" src="/images/home/illustrated/yeoni-character-800.webp"></button></div>
<div class="info"><div class="label">달빛 아래, 오늘의 한 잔</div><h1 id="title">연이의 꽃정원</h1>
<div id="words" aria-live="off" aria-atomic="true"><h2></h2><p></p></div>
<nav aria-label="연이와 함께하기">
<button type="button" aria-pressed="true"><svg viewBox="0 0 28 28"><path d="M11 14 8 6a1.7 1.7 0 0 0-3 1.2l3.8 11C12 28 26 24 23 14L20 5a1.5 1.5 0 0 0-3 1l1.3 5-3.5-8a1.6 1.6 0 0 0-3 1l2.6 8-4-8a1.6 1.6 0 0 0-3 1M10 18c4-6-5-8-7-5l4.6 8a10 10 0 0 0 11 4M23 3l2 4"/></svg>인사하기</button>
<button type="button" aria-pressed="false"><svg viewBox="0 0 28 28"><path d="M9 22 4 25l1-8C-.5 8 7 3 14 3s12 5 12 10-5 10-12 10a15 15 0 0 1-5-1Z"/><path d="M14 18c-1-1-8-6-4-8q2-1 4 1 2-2 4-1c4 2-3 7-4 8Z"/></svg>이야기하기</button>
<button type="button" aria-pressed="false"><svg viewBox="0 0 28 28"><path d="M4 11h17v3q-1 8-8.5 8T4 14zM21 12q5-2 5 2t-6 4M3 24h20M9 8c2-2-2-3 0-6m5 6c2-2-2-3 0-6"/></svg>차 한 잔</button>
<button type="button" aria-pressed="false"><svg viewBox="0 0 28 28"><path d="M14 7Q9 4 2 6v16q7-2 12 1 5-3 12-1V6q-7-2-12 1v16M6 11l4 1m-4 3 4 1m12-5-4 1m4 3-4 1"/></svg>책 펼치기</button>
</nav></div></div></main>
<footer>
 <span id="hint" role="status"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3A5.5 5.5 0 0 1 22 8c0 6-7 10-10 13Z"/></svg><span>연이를 살짝 쓰다듬어 보세요.</span></span>
 <div class="settings">
  <button type="button" id="slow" aria-pressed="false" title="한 장면을 12초에서 16초로 늘려요">더 천천히<i aria-hidden="true"></i></button>
  <button type="button" id="auto" aria-pressed="true">장면 이어보기<i aria-hidden="true"></i></button>
 </div>
</footer>

</dialog>`;

export function openGarden({ paused, onClose }) {
  const host = document.createElement('div');
  host.dataset.yeoniGarden = '';
  const view = host.attachShadow({ mode: 'open' });
  view.append(template.content.cloneNode(true));
  document.body.appendChild(host);
  const get = (selector) => view.querySelector(selector);
  const modal = get('dialog'),
    tap = get('#tap'),
    slow = get('#slow'),
    auto = get('#auto'),
    pause = get('#pause');
  const buttons = [...view.querySelectorAll('nav button')];
  const hint = get('#hint'),
    words = get('#words');
  let current = -1,
    stopped = paused,
    failed = false;
  const overflow = document.documentElement.style.overflow;
  function update(state) {
    stopped = state.paused;
    pause.setAttribute('aria-pressed', String(stopped));
    get('#pause span').textContent = stopped ? '동작 켜기' : '동작 멈추기';
    auto.setAttribute('aria-pressed', String(state.auto));
    slow.setAttribute('aria-pressed', String(state.slow));
    tap.disabled = failed || stopped || !state.playing;
    hint.toggleAttribute('data-pet', state.petting && !stopped);
    get('#hint span').textContent = failed
      ? '아래에서 장면을 골라 보세요.'
      : stopped
        ? '동작을 켜면 연이를 쓰다듬을 수 있어요.'
        : state.petting
          ? '헤헤, 손이 따뜻해요.'
          : '연이를 살짝 쓰다듬어 보세요.';
    words.setAttribute('aria-live', state.auto ? 'off' : 'polite');
    if (current === state.scene) return;
    const initial = current === -1;
    current = state.scene;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)));
    const [title, body] = gardenMoments[current];
    get('h2').textContent = title;
    get('p').textContent = body;
    if (!initial && !stopped && words.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      words.getAnimations().forEach((anim) => anim.cancel());
      words.animate(
        [
          { opacity: 0.38, transform: 'translateY(3px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 470, easing: 'ease-out' },
      );
    }
  }
  function fallback() {
    failed = true;
    pause.disabled = auto.disabled = slow.disabled = true;
    update({ scene: Math.max(0, current), paused: true, auto: false, slow: false });
  }
  let controller;
  modal.addEventListener(
    'close',
    () => {
      controller?.dispose();
      document.documentElement.style.overflow = overflow;
      host.remove();
      onClose();
    },
    { once: true },
  );
  get('#close').onclick = () => modal.close();
  update({ scene: 0, paused, auto: !paused, slow: false });
  modal.showModal();
  document.documentElement.style.overflow = 'hidden';
  controller = mountYeoni({ tap, poster: get('#still'), paused, onChange: update, onError: fallback });
  buttons.forEach((btn, i) => (btn.onclick = () => controller.select(i)));
  slow.onclick = controller.changeSpeed;
  auto.onclick = controller.changeAuto;
  pause.onclick = () => controller.pause(!stopped);
  return { close: () => modal.close(), stop: () => controller.pause(true) };
}
