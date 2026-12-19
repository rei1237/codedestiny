/**
 * 결제창(체크아웃) 진입·복귀·계측 단일 정본.
 *
 * 🔴 정적 셸(index.html 인라인) · React(app/_lib/billing-client.ts) · 독립 정적 페이지
 * (js/destiny-profile.js) 세 렌더러가 같은 "이용권으로 구매" 카드를 그리고, 같은 세션 스토리지 키로
 * 복귀 지점을 주고받는다. 사본을 만들면 한쪽만 앱 분기를 놓쳐 /points 404 로 떨어지거나(아래 참고)
 * 복귀 키가 어긋나 이용권을 사고도 원래 화면으로 못 돌아온다. 새 사본을 만들지 말고 여기를 고칠 것.
 *
 * 🔴 앱(Android WebView)에서 /points 로 프로그래매틱 이동하면 404 다.
 * scripts/app-payment-guard.js 의 PRUNED_ROUTES 는 **앵커 클릭만** 가로채고(click 리스너 + 링크 스크럽),
 * location.assign 은 걸리지 않는다. 게다가 scripts/build-mobile-app.mjs 가 앱 번들에서 /points 파일을
 * 지운다. 앱에서는 반드시 window.__cdOpenChargeModal()(가드가 /app/store/ 로 고정) 을 타야 한다 —
 * shouldUseAppStoreEntry() 가 그 판정이며, 애매하면 앱 쪽으로 폴백한다(웹에서 잘못 걸리면 상점 모달이
 * 열릴 뿐이지만, 앱에서 잘못 걸리면 빈 화면이다).
 *
 * 로딩 방식(번들러 없이 3런타임 공유 — js/core/pass-verdict.js 와 같은 패턴):
 *   - 브라우저 classic script: `globalThis.__cdCheckoutEntry`
 *   - webpack/Node(require): `module.exports` (package.json type=commonjs)
 *
 * 🔴 "누가 실행하는가"는 이미 다른 곳에서 정리돼 있다 — 여기서 다시 만들지 말 것.
 * 정적 셸(index.html) · 독립 정적(js/destiny-profile.js) · React(app/_lib/billing-client.ts) 셋 다
 * window._cdChooseServicePaymentMode 에 자기 렌더러를 등록하려 시도하지만, 실제로 뜨는 것은 하나뿐이다 —
 * 셸이 항상 우선하고(non-deferred 스크립트라 사실상 먼저 실행되며, 셸 등록에는 __cdReactFallback 이
 * 없다), 셸이 없으면 독립 정적이, 그마저 없으면 React 가 자기 모달을 여는 최후 폴백(fn.__cdReactFallback
 * = true 로 스스로를 표시)만 등록한다. 이 순서는 세 플래그로 지켜진다: fn.__cdSupportsPassChoice(정본
 * 자격 마크) · window.__cdChooseServicePaymentModeCanonical(지금 정본으로 뽑힌 렌더러 참조) ·
 * window.__cdRestoreCanonicalPaymentMode(독립 정적/React 가 먼저 떠도 셸이 나중에 로드되면 그 자리에서
 * 인수하는 복구 훅 — verify-payment-choice-single-instance.mjs 의 "셸이 인수한다" 테스트가 이 훅을 검증).
 * 실제 등록 코드는 index.html · js/destiny-profile.js · app/_lib/billing-client.ts
 * installReactPaymentChoiceBridge 세 곳에 각자 있다. 이 파일이 공유하는 것은 "무엇을 그리는가"(카드
 * 마크업·CSS, buildPaymentChoiceCardsHtml/PAYMENT_CHOICE_CSS_RULES)뿐이고, 세 렌더러가 동시에 뜨는 일은
 * 저 레지스트리가 이미 막는다 — DOM 부착 자체를 여기로 합치려 하지 말 것(리뷰·롤백 단위가 다른 별개
 * 트랙이다).
 */
(function (factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof globalThis !== "undefined") globalThis.__cdCheckoutEntry = api;
  // Existing confirmation callers can queue before afterInteractive analytics loads.
  if (typeof window !== "undefined" && typeof window.cdTrackConfirmedPurchase !== "function") window.cdTrackConfirmedPurchase = api.trackConfirmedPurchase;
})(function () {
  "use strict";

  var PASS_STORE_PLAN_ORDER = ["standard", "premium", "vvip", "family"];

  // 결제 선택창(이용권/단건/월정석 카드) 공용 CSS 규칙 — 정본. 셸(index.html)·React(billing-client.ts)·
  // 독립 정적(destiny-profile.js) 세 렌더러가 각자 배열을 복붙해 유지하던 것을 여기 하나로 모았다.
  // 세 곳 모두 이 배열을 참조만 하고 각자 <style id="cdDirectPaymentStyles"> 부착은 그대로 소유한다.
  var PAYMENT_CHOICE_CSS_RULES = [
      '.cd-direct-payment-modal{--pay-paper:var(--cd-welcome-paper);--pay-soft:color-mix(in srgb,var(--cd-welcome-rose) 24%,var(--cd-welcome-paper));--pay-ink:var(--cd-welcome-ink);--pay-muted:var(--cd-welcome-muted);--pay-gold:var(--cd-welcome-gold);--pay-rose:var(--cd-welcome-rose);--pay-on-gold:var(--cd-welcome-ink);--pay-shadow:var(--cd-welcome-ink);position:fixed;inset:0;z-index:2147483004;display:none;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top,0px)) 16px max(16px,env(safe-area-inset-bottom,0px));background:color-mix(in srgb,var(--pay-shadow) 86%,transparent);overflow:auto}',
      '.cd-direct-payment-modal.is-open{display:flex}',
      '.cd-direct-payment-modal[data-yn-night]{--pay-paper:var(--yn-night);--pay-soft:var(--yn-surface);--pay-ink:var(--yn-ivory);--pay-muted:var(--yn-muted);--pay-gold:var(--yn-gold);--pay-rose:var(--yn-violet);--pay-shadow:var(--yn-deep);--pay-on-gold:var(--yn-deep)}',
      '.cd-direct-payment-dialog{outline:1px solid color-mix(in srgb,var(--pay-gold) 30%,transparent);outline-offset:-6px}',
      '.cd-direct-payment-dialog::after{content:"";position:absolute;right:16px;top:12px;width:72px;height:60px;background:var(--pay-gold);mask:var(--yn-yehwa-mask-branch-spray,var(--cd-yehwa-mask-branch-spray,linear-gradient(transparent,transparent))) center/contain no-repeat;opacity:.16;pointer-events:none;z-index:-1}',
      '.cd-direct-payment-dialog ::selection{background:var(--pay-rose);color:var(--pay-ink)}',
      '.cd-direct-payment-dialog{width:min(520px,100%);max-height:calc(100dvh - 32px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));border:1px solid color-mix(in srgb,var(--pay-gold) 28%,transparent);border-radius:20px;background:linear-gradient(180deg,color-mix(in srgb,var(--pay-paper) 4%,transparent),color-mix(in srgb,var(--pay-paper) 0%,transparent) 30%),linear-gradient(160deg,var(--pay-paper),var(--pay-paper) 52%,var(--pay-paper));color:var(--pay-ink);box-shadow:0 26px 78px color-mix(in srgb,var(--pay-shadow) 55%,transparent),inset 0 1px 0 color-mix(in srgb,var(--pay-paper) 10%,transparent);padding:0 20px 20px;position:relative;z-index:1;overflow:auto;overflow-x:hidden;scrollbar-width:thin;isolation:isolate}',
      '.cd-direct-payment-hairline{display:block;position:relative;container-type:inline-size;height:2px;margin:0 -20px 18px;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--pay-gold) 85%,transparent) 50%,transparent)}',
      '.cd-direct-payment-guide{display:flex;align-items:center;gap:14px;margin:0 0 16px}',
      '.cd-direct-payment-guide__pig{flex:0 0 auto;width:88px;height:auto;border-radius:22px;filter:drop-shadow(0 0 16px color-mix(in srgb,var(--pay-rose) 38%,transparent))}',
      '.cd-direct-payment-guide__copy{min-width:0}',
      '.cd-direct-payment-title{margin:0 0 5px;font-family:var(--font-display);font-size:20px;font-weight:700;letter-spacing:-.01em;line-height:1.32;color:var(--pay-ink);word-break:keep-all}',
      '.cd-direct-payment-sub{margin:0;font-size:13px;line-height:1.5;color:color-mix(in srgb,var(--pay-ink) 82%,transparent);word-break:keep-all}',
      '.cd-direct-payment-sub--reason{margin:10px 0 0;padding:9px 11px;border-radius:10px;border:1px solid color-mix(in srgb,var(--pay-gold) 22%,transparent);background:var(--pay-soft);color:var(--pay-ink);font-size:12.5px}',
      '.cd-direct-payment-note{position:relative;margin:0 0 14px;padding:12px 14px;border-radius:12px;border:1px solid color-mix(in srgb,var(--pay-gold) 16%,transparent);background:var(--pay-soft);color:var(--pay-muted);font-size:12.5px;line-height:1.5}',
      '.cd-direct-payment-note strong{display:block;margin-bottom:4px;color:var(--pay-ink);font-size:15px;font-weight:700;line-height:1.32;word-break:keep-all}',
      '.cd-direct-payment-note span{display:block}',
      '.cd-direct-payment-choice-grid{display:grid;grid-template-columns:1fr;gap:9px}',
      // 2단계(결제수단) 그리드. 🔴 1단계 그리드와 클래스를 나눈다 — verify-checkout-pass-card 가
      // `.cd-direct-payment-choice-grid [data-mode]` 의 첫 요소를 이용권 카드로 단언하므로,
      // 같은 클래스를 재사용하면 2단계 버튼이 그 단언에 끼어든다.
      '.cd-direct-payment-method-grid{display:grid;grid-template-columns:1fr;gap:9px}',
      '.cd-direct-payment-method-prompt{margin:0 0 10px;font-size:13px;line-height:1.5;color:color-mix(in srgb,var(--pay-ink) 82%,transparent);word-break:keep-all}',
      '.cd-direct-payment-method-back{display:inline-flex;align-items:center;margin:0 0 10px;padding:10px 13px;min-height:44px;border:1px solid color-mix(in srgb,var(--pay-gold) 20%,transparent);border-radius:999px;background:transparent;color:color-mix(in srgb,var(--pay-ink) 82%,transparent);font-size:12.5px;font-weight:700;line-height:1.35;cursor:pointer;transition:border-color 170ms ease,color 170ms ease}',
      '.cd-direct-payment-method-back:hover{border-color:color-mix(in srgb,var(--pay-gold) 40%,transparent);color:var(--pay-ink)}',
      '.cd-direct-payment-method-back:focus-visible{outline:2px solid var(--pay-gold);outline-offset:2px}',
      '.cd-direct-payment-option{width:100%;margin:0;padding:14px;border:1px solid color-mix(in srgb,var(--pay-gold) 16%,transparent);border-radius:14px;background:linear-gradient(180deg,color-mix(in srgb,var(--pay-paper) 4%,transparent),color-mix(in srgb,var(--pay-paper) 0%,transparent) 55%),var(--pay-paper);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--pay-ink) 6%,transparent);color:inherit;text-align:left;cursor:pointer;position:relative;overflow:hidden;transition:border-color 170ms ease,filter 170ms ease,transform 170ms ease}',
      '.cd-direct-payment-option::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,color-mix(in srgb,var(--pay-ink) 10%,transparent) 46%,color-mix(in srgb,var(--pay-gold) 20%,transparent) 50%,color-mix(in srgb,var(--pay-ink) 10%,transparent) 54%,transparent 70%);transform:translateX(-120%);transition:transform 520ms ease;pointer-events:none}',
      '.cd-direct-payment-option:hover::before{transform:translateX(120%)}',
      '.cd-direct-payment-option:hover{border-color:color-mix(in srgb,var(--pay-gold) 44%,transparent);filter:brightness(1.04)}',
      '.cd-direct-payment-option:focus{outline:0}',
      '.cd-direct-payment-option:focus-visible{outline:2px solid var(--pay-gold);outline-offset:3px}',
      '.cd-direct-payment-option:active{transform:scale(.986)}',
      '.cd-direct-payment-option[data-mode="pass-store"]{border-color:color-mix(in srgb,var(--pay-gold) 30%,transparent)}',
      '.cd-direct-payment-option[data-mode="direct"]{border-color:color-mix(in srgb,var(--pay-gold) 18%,transparent)}',
      '.cd-direct-payment-option[data-mode="monthly"]{border-color:color-mix(in srgb,var(--pay-gold) 18%,transparent)}',
      '.cd-direct-payment-moonstone-icon{display:block;width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
      '.cd-direct-payment-option strong{display:block;margin:0 0 4px;font-size:15px;font-weight:700;line-height:1.32;color:var(--pay-ink);word-break:keep-all}',
      '.cd-direct-payment-option span{display:block;font-size:12.5px;line-height:1.45;color:var(--pay-muted)}',
      '.cd-direct-payment-option br{display:none}',
      '.cd-direct-payment-option .cd-direct-payment-desc{display:block;font-size:12.5px;line-height:1.45;color:var(--pay-muted);word-break:keep-all}',
      '.cd-direct-payment-reward{display:flex;align-items:flex-start;gap:9px;margin-top:11px;padding:10px 11px;border:1px solid color-mix(in srgb,var(--pay-gold) 26%,transparent);border-radius:12px;background:linear-gradient(115deg,color-mix(in srgb,var(--pay-gold) 14%,transparent),color-mix(in srgb,var(--pay-rose) 8%,transparent));box-shadow:inset 0 1px 0 color-mix(in srgb,var(--pay-paper) 10%,transparent)}',
      '.cd-direct-payment-reward__mark{display:flex;align-items:center;justify-content:center;flex:0 0 auto;width:46px;height:46px;margin-top:-2px;color:var(--pay-ink)}',
      '.cd-direct-payment-reward__mark .cd-direct-payment-moonstone-icon{width:15px;height:15px}',
      '.cd-direct-payment-reward__mascot{display:block;width:42px;height:42px;object-fit:contain;filter:drop-shadow(0 4px 7px color-mix(in srgb,var(--pay-shadow) 35%,transparent))}',
      '.cd-direct-payment-reward__copy{min-width:0}',
      '.cd-direct-payment-reward__eyebrow{font-size:12px!important;font-weight:800;letter-spacing:.04em;color:var(--pay-ink)!important}',
      '.cd-direct-payment-reward__title{margin-top:1px;font-size:12.5px!important;font-weight:800;line-height:1.4!important;color:var(--pay-ink)!important;word-break:keep-all}',
      '.cd-direct-payment-reward__detail{margin-top:2px;font-size:12px!important;line-height:1.45!important;color:color-mix(in srgb,var(--pay-ink) 82%,transparent)!important;word-break:keep-all}',
      // 🔴 헤드는 줄바꿈이 가능해야 한다 — 배지(등급 접두가 붙는 es 에서 가장 길다)와 추천 리본이
      // 한 줄에 못 들어가면 다이얼로그의 overflow-x:hidden 이 스크롤바 없이 조용히 잘라 낸다.
      // gap:8px 이 줄 간격도 겸한다.
      '.cd-direct-payment-option .cd-direct-payment-cardhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 9px}',
      // 🔴 배지는 축소만 허용하고(flex:0 1) 확장은 막는다 — 이 선택자는 배지가 유일한 자식인
      // 2단계 카드에도 걸려서, flex-grow 를 주면 배지가 헤드 폭까지 늘어나 clip-path 화살촉이
      // 뭉개진다. min-width 는 auto(=min-content) 로 둬야 글자가 배지 안에서 안 잘린다.
      '.cd-direct-payment-cardhead .cd-direct-payment-badge{flex:0 1 auto;display:inline-flex;align-items:center;min-height:22px;padding:0 11px 0 15px;border-radius:6px;border:1px solid color-mix(in srgb,var(--pay-gold) 32%,transparent);background:var(--pay-soft);font-size:12px;font-weight:700;letter-spacing:.01em;color:var(--pay-ink);clip-path:polygon(0% 50%,9% 0%,100% 0%,100% 100%,9% 100%);-webkit-clip-path:polygon(0% 50%,9% 0%,100% 0%,100% 100%,9% 100%)}',
      '.cd-direct-payment-badge .cd-direct-payment-glyph{display:inline;margin-right:5px;font-size:12px;line-height:1}',
      '.cd-direct-payment-cardhead .cd-direct-payment-recommend{margin-left:auto;flex:0 0 auto;display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;border:1px solid color-mix(in srgb,var(--pay-rose) 55%,transparent);background:var(--pay-gold);color:var(--pay-on-gold);font-size:12px;font-weight:800;letter-spacing:.01em;box-shadow:0 0 10px color-mix(in srgb,var(--pay-rose) 35%,transparent)}',
      '.cd-direct-payment-option strong .cd-direct-payment-amount{display:inline;color:var(--pay-ink);font-size:17px;font-weight:800;letter-spacing:.01em}',
      '.cd-direct-payment-option--recommended{padding:16px;border-color:color-mix(in srgb,var(--pay-gold) 55%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--pay-paper) 5%,transparent),color-mix(in srgb,var(--pay-paper) 0%,transparent) 45%),linear-gradient(150deg,var(--pay-soft),var(--pay-paper));box-shadow:0 0 34px color-mix(in srgb,var(--pay-gold) 20%,transparent),inset 0 1px 0 color-mix(in srgb,var(--pay-paper) 12%,transparent)}',
      '.cd-direct-payment-option--recommended:hover{border-color:color-mix(in srgb,var(--pay-gold) 78%,transparent)}',
      '.cd-direct-payment-option--recommended strong{font-size:17px}',
      '.cd-direct-payment-option--recommended strong .cd-direct-payment-amount{font-size:19px}',
      '.cd-direct-payment-option--recommended .cd-direct-payment-desc{color:color-mix(in srgb,var(--pay-ink) 82%,transparent)}',
      '.cd-direct-payment-go{display:flex;align-items:center;justify-content:center;margin-top:12px;padding:10px 14px;border-radius:999px;background:var(--pay-gold);color:var(--pay-on-gold);font-size:13.5px;font-weight:800;letter-spacing:.01em}',
      '.cd-direct-payment-option--secondary{padding:11px 13px}',
      '.cd-direct-payment-option--secondary .cd-direct-payment-cardhead{margin-bottom:6px}',
      '.cd-direct-payment-option--secondary strong{font-size:13.5px;margin-bottom:2px}',
      '.cd-direct-payment-option--secondary strong .cd-direct-payment-amount{font-size:14.5px}',
      '.cd-direct-payment-option--secondary .cd-direct-payment-desc{font-size:12px;color:color-mix(in srgb,var(--pay-muted) 85%,transparent);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}',
      '.cd-direct-payment-option[disabled]{cursor:not-allowed}',
      '.cd-direct-payment-option.is-disabled{cursor:not-allowed;filter:saturate(.4) brightness(.86);border-color:color-mix(in srgb,var(--pay-gold) 10%,transparent)}',
      '.cd-direct-payment-option.is-disabled:hover{filter:saturate(.4) brightness(.86);border-color:color-mix(in srgb,var(--pay-gold) 10%,transparent);transform:none}',
      '.cd-direct-payment-option.is-loading{pointer-events:none;filter:saturate(.7)}',
      '.cd-direct-payment-option.is-loading::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;pointer-events:none;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--pay-gold) 90%,transparent),transparent);will-change:transform;animation:cdCheckoutOptionProgress 1100ms ease-in-out infinite}',
      // 상품권 묶음 카드. 🔴 컨테이너에 .cd-direct-payment-option 을 **붙이지 않는다** — 그 클래스의
      // `.cd-direct-payment-option span{display:block}` 가 (0,1,1) 이라 칩 라벨 클래스 (0,1,0) 을 이겨
      // 칩이 세로로 쌓인다. 카드 외형은 아래에서 직접 그린다(값은 --secondary 와 동일).
      // 🔴 컨테이너는 <button> 이 아니다(버튼 중첩 금지). 누를 수 있는 건 칩뿐이고, 칩이
      // data-pay-method 를 들고 있어 렌더러 3종의 closest('[data-pay-method]') 델리게이션을 그대로 탄다.
      '.cd-direct-payment-giftgroup{width:100%;margin:0;padding:11px 13px;border:1px solid color-mix(in srgb,var(--pay-gold) 16%,transparent);border-radius:14px;background:linear-gradient(180deg,color-mix(in srgb,var(--pay-paper) 4%,transparent),color-mix(in srgb,var(--pay-paper) 0%,transparent) 55%),var(--pay-paper);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--pay-ink) 6%,transparent);color:inherit;text-align:left}',
      '.cd-direct-payment-giftgroup .cd-direct-payment-cardhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 6px}',
      '.cd-direct-payment-giftgroup-title{display:block;margin:0 0 2px;font-size:13.5px;font-weight:700;line-height:1.32;color:var(--pay-ink);word-break:keep-all}',
      '.cd-direct-payment-giftgroup-desc{display:block;margin:0 0 8px;font-size:12px;line-height:1.45;color:color-mix(in srgb,var(--pay-muted) 85%,transparent);word-break:keep-all}',
      '.cd-direct-payment-giftchips{display:flex;flex-wrap:wrap;gap:6px}',
      '.cd-direct-payment-giftchip{display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:1 1 auto;min-width:0;margin:0;padding:8px 10px;border:1px solid color-mix(in srgb,var(--pay-gold) 22%,transparent);border-radius:999px;background:var(--pay-soft);color:color-mix(in srgb,var(--pay-ink) 90%,transparent);font-size:12px;font-weight:700;line-height:1.3;cursor:pointer;transition:border-color 170ms ease,background 170ms ease,transform 170ms ease}',
      '.cd-direct-payment-giftchip:hover{border-color:color-mix(in srgb,var(--pay-gold) 50%,transparent);background:var(--pay-paper)}',
      '.cd-direct-payment-giftchip:focus{outline:0}',
      '.cd-direct-payment-giftchip:focus-visible{outline:2px solid var(--pay-gold);outline-offset:2px}',
      '.cd-direct-payment-giftchip:active{transform:scale(.97)}',
      '.cd-direct-payment-giftchip-glyph{flex:0 0 auto}',
      '.cd-direct-payment-giftchip-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.cd-direct-payment-giftchip.is-disabled{cursor:not-allowed;filter:saturate(.4) brightness(.86);border-color:color-mix(in srgb,var(--pay-gold) 10%,transparent)}',
      '.cd-direct-payment-giftchip.is-disabled:hover{filter:saturate(.4) brightness(.86);border-color:color-mix(in srgb,var(--pay-gold) 10%,transparent);background:var(--pay-soft)}',
      '@media(max-width:760px){.cd-direct-payment-giftgroup{padding:10px 12px}.cd-direct-payment-giftchip{padding:7px 9px;font-size:12px}}',
      '@media(prefers-reduced-motion:reduce){.cd-direct-payment-giftchip,.cd-direct-payment-option,.cd-direct-payment-option::before,.cd-direct-payment-method-back{transition:none}.cd-direct-payment-giftchip:active,.cd-direct-payment-option:active{transform:none}}',
      '.cd-direct-payment-balance-check{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin:0;padding:9px 12px;border:1px solid color-mix(in srgb,var(--pay-gold) 30%,transparent);border-radius:999px;background:color-mix(in srgb,var(--pay-gold) 6%,transparent);color:var(--pay-ink);font-size:12.5px;font-weight:700;line-height:1.35;cursor:pointer;transition:border-color 170ms ease,background 170ms ease}',
      '.cd-direct-payment-balance-check:hover{border-color:color-mix(in srgb,var(--pay-gold) 55%,transparent);background:color-mix(in srgb,var(--pay-gold) 12%,transparent)}',
      '.cd-direct-payment-balance-check[disabled]{opacity:.6;cursor:default}',
      '.cd-direct-payment-balance-value{display:block;margin:6px 2px 0;color:color-mix(in srgb,var(--pay-ink) 86%,transparent);font-size:12.5px;line-height:1.45;text-align:center;word-break:keep-all}',
      '.cd-direct-payment-balance-value.is-error{color:var(--cd-error)}',
      '.cd-direct-payment-status{min-height:16px;margin:10px 0 0;color:var(--pay-ink);font-size:12px;line-height:1.45}',
      '.cd-direct-payment-legal{margin:12px 0 0;padding:0;color:color-mix(in srgb,var(--pay-muted) 72%,transparent);font-size:12px;line-height:1.5;word-break:keep-all}',
      // 정책 링크 줄(data-policy-links). 본문과 같은 .cd-direct-payment-legal 을 쓰고 링크만
      // 금색으로 들어올린다 — 결제 임계화면에서 눌러야 할 것이 어디인지 보여야 한다.
      '.cd-direct-payment-legal a{color:color-mix(in srgb,var(--pay-gold) 82%,transparent);text-decoration:underline;text-underline-offset:2px}',
      '.cd-direct-payment-legal a:hover{color:var(--pay-ink)}',
      // 단건 결제 환불·청약철회 동의 체크박스(data-refund-consent). 카드 그리드 **위**에 놓여
      // 체크 전에는 단건 카드가 진짜 disabled 다 — 이용권 모달(app/points/PointsClient.tsx)의
      // 동의 줄과 같은 계약이고 시각 언어도 그쪽(금색 테두리 + 옅은 금색 배경)을 따른다.
      '.cd-direct-payment-consent{display:flex;align-items:flex-start;gap:8px;margin:0 0 9px;padding:11px 13px;border:1px solid color-mix(in srgb,var(--pay-gold) 35%,transparent);border-radius:14px;background:color-mix(in srgb,var(--pay-gold) 10%,transparent);color:var(--pay-ink);font-size:12px;font-weight:700;line-height:1.5;cursor:pointer;word-break:keep-all}',
      '.cd-direct-payment-consent input{flex:0 0 auto;width:16px;height:16px;margin:2px 0 0;accent-color:var(--pay-ink);cursor:pointer}',
      '.cd-direct-payment-consent input:focus-visible{outline:2px solid var(--pay-gold);outline-offset:2px}',
      '.cd-direct-payment-consent-hint{display:block;margin-top:6px;font-size:12px;font-weight:700;line-height:1.45;color:var(--pay-ink);word-break:keep-all}',
      '.cd-direct-payment-consent-hint::before{content:"↑ "}',
      '.cd-direct-payment-consent-hint[hidden]{display:none}',
      '.cd-direct-payment-pass-from{display:block;margin-top:8px;font-size:12.5px;font-weight:800;line-height:1.45;color:var(--pay-ink);word-break:keep-all}',
      '.cd-direct-payment-method-prompt[hidden]{display:none}',
      '.cd-direct-payment-actions{display:flex;justify-content:flex-end;margin-top:12px}',
      '.cd-direct-payment-cancel{border:1px solid color-mix(in srgb,var(--pay-gold) 20%,transparent);border-radius:999px;background:transparent;color:color-mix(in srgb,var(--pay-ink) 82%,transparent);padding:10px 18px;min-height:44px;cursor:pointer;font-size:13px;font-weight:700;transition:border-color 170ms ease,color 170ms ease}',
      '.cd-direct-payment-cancel:hover{border-color:color-mix(in srgb,var(--pay-gold) 40%,transparent);color:var(--pay-ink)}',
      '.cd-direct-payment-cancel:focus-visible{outline:2px solid var(--pay-gold);outline-offset:2px}',
      '@keyframes cdCheckoutOptionProgress{from{transform:translateX(-100%)}to{transform:translateX(100%)}}',
      '@media(max-width:760px){.cd-direct-payment-dialog{padding:0 14px 14px}.cd-direct-payment-hairline{margin:0 -14px 14px}.cd-direct-payment-guide{gap:11px;margin-bottom:13px}.cd-direct-payment-guide__pig{width:64px}.cd-direct-payment-title{font-size:18px}.cd-direct-payment-sub{font-size:12.5px}.cd-direct-payment-note{padding:11px 12px;margin-bottom:11px}.cd-direct-payment-note strong{font-size:14px}.cd-direct-payment-choice-grid,.cd-direct-payment-method-grid{gap:8px}.cd-direct-payment-option{padding:12px}.cd-direct-payment-option--recommended{padding:14px}.cd-direct-payment-option--recommended strong{font-size:15.5px}.cd-direct-payment-option--recommended strong .cd-direct-payment-amount{font-size:17px}.cd-direct-payment-go{margin-top:10px;padding:9px 12px;font-size:13px}.cd-direct-payment-option--secondary{padding:10px 12px}.cd-direct-payment-option--secondary strong{font-size:13px}.cd-direct-payment-reward{gap:8px;margin-top:9px;padding:9px 10px}.cd-direct-payment-reward__title{font-size:12px!important}.cd-direct-payment-reward__detail{font-size:12px!important}.cd-direct-payment-legal{font-size:12px}}',
      // 모바일 결제창은 아래에서 올라오는 시트다. [취소] 줄은 스크롤해도 바닥에 붙어 있어 첫 화면에서 늘 보인다
      // (세 렌더러 모두 .cd-direct-payment-actions 가 다이얼로그의 마지막 직계 자식이라 sticky 가 다이얼로그 스크롤에 붙는다).
      // padding-bottom 0 의 !important 는 styles/mobile-lite.css 의 시트 규칙(padding-bottom:20px+safe-area !important)을 이기기 위함 — sticky 는 스크롤 컨테이너 패딩 안쪽에 붙어 그만큼 바닥이 뜬다.
      '@media(max-width:760px){.cd-direct-payment-modal{align-items:flex-end;padding:max(12px,env(safe-area-inset-top,0px)) 0 0}.cd-direct-payment-dialog{width:100%;max-height:calc(100dvh - 12px - env(safe-area-inset-top,0px));border-radius:20px 20px 0 0;border-bottom:0;padding-bottom:0!important}.cd-direct-payment-actions{position:sticky;bottom:0;z-index:3;margin:12px -14px 0;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));background:var(--pay-paper);border-top:1px solid color-mix(in srgb,var(--pay-gold) 18%,transparent)}.cd-direct-payment-cancel{flex:1 1 auto}}',
  ];
  var RETURN_KEY = "cd_checkout_return_v1";
  // 이용권을 사고 돌아오기까지의 현실적 상한. 이 시간을 넘긴 복귀 지점은 사용자가 이미 다른 일을
  // 하고 있다는 뜻이라 조용히 버린다(엉뚱한 화면으로 튕기는 게 안 돌아가는 것보다 나쁘다).
  var RETURN_TTL_MS = 30 * 60 * 1000;
  var FUNNEL_PATH = "/api/billing/funnel-event";
  // 서버 화이트리스트와 같은 목록. 여기서 한 번 거르면 오타 난 이벤트가 네트워크를 타지 않는다.
  var FUNNEL_EVENTS = {
    checkout_opened: true,
    checkout_option_click: true,
    pass_verified_free: true,
    pass_store_entered: true,
    checkout_dismissed: true,
    // 🔴 "PG 결제창이 느리다"를 추측 없이 판정하기 위한 단계 계측(2026-08-15).
    // 셸·dp 는 예전부터 checkout/sdk/config/customer 소요를 재고 있었지만 console.info 로만 남겨,
    // 사용자가 DevTools 를 열어 복사해 주지 않으면 아무도 볼 수 없었다 — 그래서 한 번도 측정되지
    // 않았다. 같은 값을 이미 있는 퍼널 채널로 흘려보내 프로덕션에서 저절로 모이게 한다.
    checkout_pg_opened: true,
  };

  // cdGetCurrentLanguage() 가 돌려주는 언어코드 → 숫자 표기용 BCP-47 로케일.
  // 목록에 없는 언어는 en-US 로 떨어진다(사전에 없는 언어도 한국식 표기보다는 낫다).
  var DISPLAY_LOCALE_BY_LANG = {
    ko: "ko-KR",
    en: "en-US",
    ja: "ja-JP",
    "zh-CN": "zh-CN",
    "zh-TW": "zh-TW",
    es: "es-ES",
    fr: "fr-FR",
    de: "de-DE",
    nl: "nl-NL",
    vi: "vi-VN",
    ms: "ms-MY",
    hi: "hi-IN",
  };

  function text(value) {
    return String(value === null || value === undefined ? "" : value).trim();
  }

  /**
   * 🔴 게이트 진입 1회짜리 멱등키 스코프. **requestId 와 멱등키를 떼어내는 지점이다.**
   *
   * requestId 는 결정적이어야 하는 값이다 — 연타 디듀프(js/core/payment-service.js commandKey)와
   * 서버 증빙 조회(worker/lib/nakshatra-paid-access.js findPaidPayment 의 {requestId} 절)가 그
   * 안정성에 기대고 있고, 정적 셸의 숙요점·사주 AI 상담은 실제로 영구 고정값을 넘긴다
   * (js/saju-engine-tarot-sukuyo-quantum.js 의 'sukuyo-paid:'·'sukuyo-yearly:', js/saju-engine.js 의
   * 'saju-ai-prompt:').
   *
   * 그런데 셸은 거기서 **멱등키까지** 파생했다. 서버 merchantUid 는 (userId, 멱등키)의 순수 파생이라
   * (worker/payments/orders.js deriveOrderId) 같은 사용자·같은 기능이 영원히 같은 주문 문서를 가리키고,
   * 그 문서가 pending 을 벗어나면 createPayableOrder 가 고정 세대를 태우다가 409 를 낸다. 결제·취소를
   * 세 번 겪은 사용자는 이후 **모든 결제가 409 로 시작**했다(클라가 새 키로 복구하지만 그 복구가
   * 결제창 앞 checkout 왕복 하나다 = "PG 결제창이 늦게 뜬다").
   *
   * 409 가 나지 않는 두 환경(React·독립 정적)이 정확히 이 동작이다 — 게이트에 들어올 때마다 새 값.
   * 동시·연타 클릭은 게이트 진입 **앞의** 단일비행(_cdJoinPaidServiceSingleFlight 45s)과 payment-service
   * commandKey(60s)가 이미 하나로 합치므로 스코프도 하나이고, 이중결제 방어는 그대로다.
   */
  function mintPaymentAttemptScope() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function interpolate(template, vars) {
    var source = String(template === null || template === undefined ? "" : template);
    if (!vars) return source;
    return source.replace(/\{(\w+)\}/g, function (match, name) {
      return Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match;
    });
  }

  /**
   * 결제창 문구 조회. 🔴 세 렌더러(정적 셸 · React · 독립 정적)가 **같은 키와 같은 사전**을 보게 하는
   * 지점이다. 예전에는 셸만 i18n 헬퍼를 쓰고 React·독립은 한국어 리터럴을 박아 두어, 문구가 서로
   * 어긋나도 아무도 몰랐고 비한국어 사용자에게는 한국어가 그대로 나갔다.
   *
   * 사전은 public/i18n/<lang>.json 이고 조회기는 js/cd-lang-native.js 의 cdTranslate 다.
   * ⚠ cdTranslate 는 lang==='ko' 일 때 딕셔너리를 무시하고 fallback 을 그대로 돌려준다 —
   * 즉 여기 넘기는 한국어 fallback 이 ko 정본이므로 ko.json 과 항상 같이 맞춰야 한다.
   * 조회기가 없는 환경(React 단독 페이지 등)에서도 fallback 보간으로 안전하게 동작한다.
   */
  function checkoutText(key, fallback, vars) {
    try {
      if (typeof globalThis !== "undefined" && typeof globalThis.cdTranslate === "function") {
        return globalThis.cdTranslate(key, vars || {}, fallback);
      }
    } catch (_translateError) { /* 조회 실패는 폴백으로 흡수한다 */ }
    return interpolate(fallback, vars);
  }

  /**
   * 결제창 숫자 표기에 쓸 BCP-47 로케일. 🔴 금액·잔량을 `toLocaleString("ko-KR")` 로 굳히면
   * 비한국어 사용자에게도 한국식 자릿수 표기가 나간다. 정본을 여기 한 곳에 두는 이유는
   * 세 렌더러가 이미 이 모듈을 함께 쓰기 때문이다 — 렌더러마다 사본을 만들면 다시 갈라진다.
   * 조회기가 없는 환경(React 단독 페이지 등)에서는 ko-KR 로 떨어져 기존 동작을 유지한다.
   */
  function displayLocale() {
    try {
      var win = runtimeWindow();
      var lang = win && typeof win.cdGetCurrentLanguage === "function" ? text(win.cdGetCurrentLanguage()) : "ko";
      return DISPLAY_LOCALE_BY_LANG[lang] || (lang ? "en-US" : "ko-KR");
    } catch (_localeError) {
      return "ko-KR";
    }
  }

  /**
   * 결제창을 띄우는 기기가 **확실한 데스크톱**인지.
   *
   * 🔴 이 판정의 유일한 용도는 pgWindowLocale() 의 중국어 분기다. 이니시스는 PC 결제창에서만
   *    중국어를 지원하므로(아래 pgWindowLocale 주석), "우리가 데스크톱이라 부르는 집합"이
   *    "포트원이 PC 결제창으로 보내는 집합"의 **부분집합**이어야 한다.
   *
   * 🔴 그래서 5개 조건을 전부 논리곱으로 걸고 **미상은 전부 false 로 떨군다.**
   *    거짓 음성(진짜 PC 를 모바일로 봄)의 결과는 EN_US = 오늘과 동일이라 회귀가 0 이다.
   *    위험한 것은 거짓 양성뿐이므로 판정을 한쪽으로만 기울인다.
   *
   * 조건 4 는 any-pointer 가 아니라 pointer(주 입력장치)다 — 마우스가 달린 Windows 터치
   * 노트북은 pointer:fine 이라 PC 로 남는다(터치를 지원한다고 모바일이 아니다).
   * 조건 5 는 iPadOS 데스크톱 모드 봉합이다 — 터치되는 Macintosh 는 존재하지 않으므로
   * Macintosh + maxTouchPoints > 0 은 정의상 위장이다.
   */
  function isDesktopPgWindow() {
    try {
      var win = runtimeWindow();
      var nav = win && win.navigator;
      if (!nav) return false;
      var ua = text(nav.userAgent);
      if (!ua) return false;
      if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile|webOS/i.test(ua)) return false;
      if (typeof win.matchMedia !== "function") return false;
      if (win.matchMedia("(pointer: coarse)").matches) return false;
      if (/Macintosh/i.test(ua) && Number(nav.maxTouchPoints) > 0) return false;
      return true;
    } catch (_desktopError) {
      return false;
    }
  }

  /**
   * PG 결제창(이니시스)의 UI 언어.
   *
   * 🔴 쓸 수 있는 값은 우리가 아니라 **PG 가 정한다.** KG이니시스는 PC 결제창에서
   *    한국어·영어·중국어(간체)를, 모바일 결제창에서 **한국어·영어만** 지원한다.
   *    인용 가능한 정본은 npm 배포 아티팩트다 — `@portone/browser-sdk@0.1.9` 의
   *    `dist/v2/entity/Locale.d.ts` 가 중국어 값에만 "KG이니시스 (PC)" 한정자를
   *    달아 두었다(2026-08-31 확인). 문서 사이트의 표는 리라이트로 사라진 적이 있으나
   *    배포된 npm 버전은 고정된다.
   *
   * 🔴 지원 밖 값을 보냈을 때의 동작은 **어디에도 문서화돼 있지 않다.** 가장 가까운 선례인
   *    모바일 빌링키 발급이 "해당 파라미터를 지원하지 않고 항상 한국어로 노출됩니다" 이므로,
   *    모바일에 중국어를 무조건 보내면 지금(영어)보다 나빠질 수 있다. 그래서 중국어는
   *    isDesktopPgWindow() 가 참일 때만 나간다 — 거짓 음성은 오늘과 동일한 EN_US 다.
   *
   * 🔴 zh-TW 는 데스크톱에서도 EN_US 다 — 이니시스가 지원하는 중국어는 간체이고
   *    이 레포는 간체/번체를 엄격히 분리해 왔다(번체 사용자에게 간체 결제창을 띄우지 않는다).
   *
   * 🔴 리터럴 `return "X"` 형태를 유지할 것 — 가드가 소스에서 정규식으로 전수 추출해
   *    허용 집합과 대조한다(scripts/verify-portone-single-payment-regression.mjs).
   *    룩업 테이블로 리팩터하면 그 추출이 조용히 빈 집합이 된다.
   *
   * 🔴 windowType 은 이 설계에 등장하지 않는다 — PC/모바일 결제창 선택은 PG 가 하고,
   *    우리가 지정하면 결제창이 아예 안 뜬다(PR #104 회귀).
   */
  function pgWindowLocale() {
    try {
      var win = runtimeWindow();
      var lang = win && typeof win.cdGetCurrentLanguage === "function" ? text(win.cdGetCurrentLanguage()) : "";
      if (!lang || lang.toLowerCase().indexOf("ko") === 0) return "KO_KR";
      if (lang === "zh-CN" && isDesktopPgWindow()) return "ZH_CN";
      return "EN_US";
    } catch (_pgLocaleError) {
      return "KO_KR";
    }
  }

  /**
   * 이니시스 결제창에 넘길 bypass 파라미터.
   *
   * 🔴 서버 판정이 열린 주문에만 준다(fail-closed). decision 은 prepare 응답의 order.foreignCard
   *    (worker/payments/foreign-card-policy.js 판정을 주문 스냅숏과 좁힌 값)다. 판정 없음·닫힘·
   *    truthy 위조(offered:"true"·1)와 무인자 호출은 undefined — PG 해외카드 특약 승인 전에는
   *    global_visa3d=Y 를 보내지 않는다.
   *
   * 🔴 `global_visa3d=Y` 는 **모바일 결제창 전용** 해외카드 노출 옵션이고
   *    bypass.inicis_v2.P_RESERVED 밖에는 실을 자리가 없다. 이걸 안 보내면 해외카드
   *    특약이 승인돼도 모바일 결제창에 해외카드 탭이 안 뜰 수 있다.
   *
   * 🔴 P_RESERVED 는 배열이므로 옵션을 늘릴 때 **append** 한다 — 통째로 갈아끼우면
   *    기존 플래그가 조용히 사라진다.
   *
   * 🔴 이니시스 채널일 때만 붙인다 — 다른 PG 채널에 inicis_v2 키를 실었을 때의 동작은
   *    미문서이고, 거절이라면 결제창이 아예 안 뜬다. 그 게이팅은 호출부에 있다
   *    (셸·독립은 directPayFields.channelKeyName 이 비어 있을 때만 부착).
   */
  function portoneBypass(decision) {
    if (!decision || decision.offered !== true) return undefined;
    return { inicis_v2: { P_RESERVED: ["global_visa3d=Y"] } };
  }
  /** 금액을 현재 로케일 자릿수 + 통화 문구로 그린다(정적 셸 formatWon 과 같은 계약). */
  function formatKrwAmount(value, fallbackText) {
    var amount = Math.max(0, Math.floor(Number(value) || 0)).toLocaleString(displayLocale());
    return checkoutText("payment.currency.krw", fallbackText || "{amount}원", { amount: amount });
  }

  // ── 해외카드 결제 — 참고 환산과 원화 청구 고지 ───────────────────────────────────────
  //
  // 🔴 **지원 통화는 KRW 하나다.** KG이니시스 해외카드결제 특약은 승인·정산이 모두 원화다
  //    (help.portone.io/content/inicis-international, 2026-08-28 확인). 아래 표는 화면에 괄호로
  //    개산가를 보여 주기 위한 것이고, **결제 금액 계산에 쓰지 않는다.** 환산값이
  //    totalAmount·paymentAmount·currency 로 흘러들어가면 화면 금액 ≠ 승인 금액이 되어 PG 심사에서
  //    걸린다 — 그걸 scripts/verify-overseas-payment-notice.mjs 가 막는다.
  //
  // 🔴 실시간 환율 API 를 부르지 않는다. 환율이 움직일 때마다 표시가가 바뀌면 그것만으로 가격
  //    정책이 되어 버리고, 실제 청구는 여전히 KRW 라 사용자에게 두 숫자가 어긋난다.
  //    값은 app/nakshatra/_lib/copy.ts 의 기존 표와 같은 2026-08 기준이다.
  var REFERENCE_FX_AS_OF = "2026-08";
  /** 통화 1단위당 원. 로케일에 해당 항목이 없으면 보조 표기를 아예 그리지 않는다. */
  var REFERENCE_FX_BY_LANG = {
    en: { code: "USD", symbol: "$", krwPerUnit: 1350 },
    ja: { code: "JPY", symbol: "¥", krwPerUnit: 9.2 },
    "zh-CN": { code: "CNY", symbol: "¥", krwPerUnit: 188 },
    "zh-TW": { code: "TWD", symbol: "NT$", krwPerUnit: 43 },
    de: { code: "EUR", symbol: "€", krwPerUnit: 1460 },
    fr: { code: "EUR", symbol: "€", krwPerUnit: 1460 },
    nl: { code: "EUR", symbol: "€", krwPerUnit: 1460 },
    es: { code: "EUR", symbol: "€", krwPerUnit: 1460 },
    vi: { code: "VND", symbol: "₫", krwPerUnit: 0.0551 },
    hi: { code: "INR", symbol: "₹", krwPerUnit: 16.2 },
    ms: { code: "MYR", symbol: "RM", krwPerUnit: 288 },
  };

  function currentLang() {
    try {
      var win = runtimeWindow();
      return win && typeof win.cdGetCurrentLanguage === "function" ? text(win.cdGetCurrentLanguage()) : "";
    } catch (_langError) {
      return "";
    }
  }

  /** 한국어 화면인가. 고지·보조 표기를 통째로 생략하는 유일한 조건이다. */
  function isKoreanSurface() {
    var lang = currentLang();
    return !lang || lang.toLowerCase().indexOf("ko") === 0;
  }

  /**
   * 개산가는 **유효숫자 2자리**로 자른다. 그래야 $7.41 처럼 확정가로 보이지 않고, 환율 표가
   * 조금 낡아도 표시가가 틀렸다고 읽힐 여지가 줄어든다.
   */
  function roundToTwoSignificantDigits(value) {
    var n = Number(value);
    if (!isFinite(n) || n <= 0) return 0;
    var magnitude = Math.pow(10, Math.floor(Math.log10(n)) - 1);
    return Math.round(n / magnitude) * magnitude;
  }

  /**
   * 원화 금액의 현지통화 **참고** 표기(예: "$7.4"). 한국어거나 환산표에 없는 로케일이면
   * 빈 문자열을 돌려 호출부가 보조 표기를 통째로 생략하게 한다.
   * 🔴 리턴값은 **표시 전용**이다 — 결제 요청 필드에 실으면 안 된다.
   */
  function formatReferenceAmount(krwAmount) {
    var krw = Number(krwAmount);
    if (!isFinite(krw) || krw <= 0) return "";
    if (isKoreanSurface()) return "";
    var fx = REFERENCE_FX_BY_LANG[currentLang()];
    if (!fx) return "";
    var converted = roundToTwoSignificantDigits(krw / fx.krwPerUnit);
    if (converted <= 0) return "";
    var digits = Math.max(0, 1 - Math.floor(Math.log10(converted)));
    return fx.symbol + converted.toLocaleString(displayLocale(), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  /**
   * 결제창 하단에 붙는 원화 청구 고지 한 줄. 한국어 화면에서는 빈 문자열이다
   * (국내 사용자에게는 자명한 사실이라 결제 임계화면의 노이즈다).
   *
   * 🔴 세 렌더러(정적 셸·React·독립 정적)가 문구를 각자 적지 않고 이 하나를 부른다 — 사본을
   *    만들면 한 렌더러만 고지가 낡는다(buildDirectPayMethodStepHtml 과 같은 계약).
   * 🔴 기존 .cd-direct-payment-legal 스타일을 그대로 상속한다 — CSS 를 늘리면
   *    PAYMENT_CHOICE_CSS_RULES 가 바뀌고 verify:payment-choice-parity 가 세 곳을 다시 맞춰야 한다.
   * 🔴 data-mode 를 붙이지 않는다(세 렌더러가 "누르면 닫는" 노드로 일괄 처리한다).
   */
  function buildOverseasChargeNoticeHtml(input) {
    var opts = input || {};
    if (isKoreanSurface()) return "";
    var escape = opts.escape || function (value) { return String(value === null || value === undefined ? "" : value); };
    var approx = formatReferenceAmount(opts.amountKrw);
    var approxHtml = approx
      ? escape(checkoutText("payment.overseas.approx", "약 {amount} 상당", { amount: approx })) + " · "
      : "";
    return (
      '<p class="cd-direct-payment-legal" data-overseas-notice>'
      + approxHtml
      + escape(checkoutText(
        "payment.overseas.chargedInKrw",
        "결제는 원화(KRW)로 승인됩니다. 해외 발급 카드 결제는 준비 중이며 아직 이용이 보장되지 않습니다. 환전은 카드사 환율로 이루어집니다.",
      ))
      + "</p>"
    );
  }

  // ── 결제창 정책 링크 ─────────────────────────────────────────────────────────────────
  //
  // 🔴 결제 임계화면에서 이용약관·환불(청약철회)·개인정보처리방침·결제 문의처에 **그 자리에서**
  //    닿을 수 있어야 한다. 지금까지 결제창에는 provisionTiming 고지문만 있었고 링크가 없어
  //    비한국어 사용자는 결제 문제를 들고 갈 곳을 찾지 못했다.
  //
  // 🔴 표를 이 파일에 두는 이유: 이 파일은 classic script(UMD)라 lib/i18n/routes.ts 를 import
  //    할 수 없다. REFERENCE_FX_BY_LANG 과 같은 선례다. 대신 사본이 생기지 않도록 세 렌더러는
  //    <a> 를 직접 적지 않고 아래 빌더 하나를 부른다(verify:payment-choice-parity 가 참조 강제).
  //
  // 🔴 값은 lib/i18n/routes.ts 의 I18N_POLICY_ROUTE_MAP 과 같아야 한다. 정책 URL 은 로케일
  //    접두사만 다른 것이 아니다 — ko 는 /terms·/refund-policy·/privacy 이고 나머지는
  //    /{locale}/terms-of-service·refund-policy·privacy-policy 다. 접두사만 붙이면 전부 404 다.
  var POLICY_LINKS_BY_LANG = {
    ko: { terms: "/terms", refund: "/refund-policy", privacy: "/privacy", support: "/contact#payment-help" },
    en: { terms: "/en/terms-of-service", refund: "/en/refund-policy", privacy: "/en/privacy-policy", support: "/en/contact#payment-help" },
    ja: { terms: "/ja/terms-of-service", refund: "/ja/refund-policy", privacy: "/ja/privacy-policy", support: "/ja/contact#payment-help" },
    "zh-CN": { terms: "/zh/terms-of-service", refund: "/zh/refund-policy", privacy: "/zh/privacy-policy", support: "/zh/contact#payment-help" },
    // 🔴 zh-TW 만 문의처가 /en 이다. 번체 신뢰 페이지가 없어(TRUST_LOCALES = ja·en·zh)
    //    /zh-tw/contact 라우트 자체가 존재하지 않는다 — 적으면 결제 임계화면에서 404 다.
    //    번체 contact 가 생기면 이 한 줄만 바꾼다.
    "zh-TW": { terms: "/zh-tw/terms-of-service", refund: "/zh-tw/refund-policy", privacy: "/zh-tw/privacy-policy", support: "/en/contact#payment-help" },
  };

  /** 화면 언어의 정책 URL 묶음. 표에 없는 로케일은 영어를 쓴다(사전 폴백과 같은 규칙). */
  function policyLinkTargets() {
    var lang = currentLang();
    if (POLICY_LINKS_BY_LANG[lang]) return POLICY_LINKS_BY_LANG[lang];
    return isKoreanSurface() ? POLICY_LINKS_BY_LANG.ko : POLICY_LINKS_BY_LANG.en;
  }

  /**
   * 결제창 하단 정책 링크 한 줄.
   *
   * 🔴 한국어 화면에서도 렌더된다 — buildOverseasChargeNoticeHtml 과 다른 점이다. 저쪽은
   *    국내 사용자에게 자명한 원화 고지라 생략하지만, 약관·환불·문의처 표시는 국내 결제에도
   *    요구된다.
   * 🔴 data-mode 를 붙이지 않는다. 세 렌더러가 [data-mode] 를 "누르면 모달을 닫는" 노드로
   *    일괄 처리하므로, 붙이면 약관을 누를 때 결제창이 닫힌다.
   * 🔴 target="_blank" 다 — 같은 탭에서 떠나면 진행 중인 결제 요청이 죽는다.
   */
  function buildPaymentPolicyLinksHtml(input) {
    var opts = input || {};
    var escape = opts.escape || function (value) { return String(value === null || value === undefined ? "" : value); };
    var targets = policyLinkTargets();
    var items = [
      ["terms", checkoutText("payment.directModal.legal.terms", "이용약관")],
      ["refund", checkoutText("payment.directModal.legal.refund", "환불·청약철회")],
      ["privacy", checkoutText("payment.directModal.legal.privacy", "개인정보처리방침")],
      ["support", checkoutText("payment.directModal.legal.support", "결제 문의")],
    ];
    var parts = [];
    for (var i = 0; i < items.length; i += 1) {
      parts.push(
        '<a href="' + escape(targets[items[i][0]]) + '" target="_blank" rel="noopener noreferrer">'
        + escape(items[i][1]) + "</a>",
      );
    }
    return '<p class="cd-direct-payment-legal" data-policy-links>' + parts.join(" · ") + "</p>";
  }

  // ── 단건 결제 환불·청약철회 동의 ─────────────────────────────────────────────────────
  //
  // 🔴 전자상거래법 제17조 청약철회 제한을 **결제 전에** 고지하고 동의받았다는 증빙이고, 다투는
  //    자리는 제22조(사업자 입증책임)다. 서버 기록은 worker/payments/orders.js 의 createOrder 가
  //    `refundConsent`(policy-versions.js buildRefundConsentRecord, source "direct_modal")로 남긴다.
  //    이용권 레일이 먼저 같은 계약을 갖췄고(source "pass_modal"), 여기가 남은 절반이다.
  // 🔴 서버는 동의 없는 주문을 거절하지 않는다(fail-open — 구버전 앱 보호). 그 근거를 지키는 것이
  //    이 UI 다: 체크 전에는 단건 카드가 **진짜 disabled** 여야 한다(aria-disabled 가 아니다).
  //    그래서 마크업 빌더와 잠금 배선을 둘 다 여기 하나에 두고 세 렌더러가 부른다.
  // 🔴 data-mode 를 붙이지 않는다 — 세 렌더러가 [data-mode] 를 "누르면 모달을 닫는" 노드로
  //    일괄 처리하므로, 체크박스나 그 래퍼에 붙이면 동의하려다 결제창이 닫힌다.
  var REFUND_CONSENT_KEY = "__cdDirectRefundConsent";
  var REFUND_CONSENT_TTL_MS = 600000;

  /**
   * 단건 결제 동의 체크박스 한 줄. 카드 그리드 **위**에 놓는다 — 잠기는 대상(단건 카드)이
   * 바로 아래에 보여야 "왜 안 눌리는지"가 설명된다.
   */
  function buildRefundConsentCheckboxHtml(input) {
    var opts = input || {};
    var escape = opts.escape || function (value) { return String(value === null || value === undefined ? "" : value); };
    return (
      '<label class="cd-direct-payment-consent" data-refund-consent>'
      + '<input type="checkbox" data-refund-consent-input>'
      + "<span>" + escape(checkoutText(
        "payment.directModal.legal.refundConsent",
        "단건 결제한 콘텐츠는 결제 완료 즉시 열리며, 열람이 시작된 뒤에는 환불·청약철회가 제한될 수 있음을 확인했습니다.",
      )) + "</span></label>"
    );
  }

  /** 지금 동의 상태. TTL 이 지났으면 false — 결제창을 오래 열어 둔 채 보낸 주문에 동의를 붙이지 않는다. */
  function refundConsentAgreed() {
    var win = runtimeWindow();
    if (!win) return false;
    var record = win[REFUND_CONSENT_KEY];
    if (!record || record.agreed !== true) return false;
    if (Date.now() - Number(record.at || 0) > REFUND_CONSENT_TTL_MS) {
      win[REFUND_CONSENT_KEY] = null;
      return false;
    }
    return true;
  }

  function setRefundConsentAgreed(agreed) {
    var win = runtimeWindow();
    if (!win) return false;
    win[REFUND_CONSENT_KEY] = agreed === true ? { agreed: true, at: Date.now() } : null;
    return agreed === true;
  }

  /**
   * 체크박스 ↔ 단건 카드 잠금 배선. 세 렌더러가 결제창을 DOM 에 붙인 직후 한 번 부른다.
   *
   * 🔴 잠그는 것은 `[data-mode="direct"]` **하나뿐**이다. 이용권·월정석 카드와 취소는 환불 동의와
   *    무관하고(이용권은 자기 모달에서 따로 동의를 받는다), 여기서 같이 잠그면 결제 없이 열리는
   *    경로까지 막는다.
   * 🔴 `disabled` 속성으로 잠근다. aria-disabled 는 클릭·키보드 활성화를 막지 않아 동의 없는
   *    주문이 그대로 나간다 — 그러면 서버 fail-open 의 근거가 사라진다.
   * 🔴 체크박스가 없는 렌더(코어가 없거나 단건이 불가한 경우)에서는 아무것도 잠그지 않는다 —
   *    종전 동작 그대로다.
   */
  function bindRefundConsentGate(input) {
    var opts = input || {};
    var root = opts.root;
    if (!root || typeof root.querySelector !== "function") return false;
    var box = root.querySelector("[data-refund-consent-input]");
    var card = root.querySelector('[data-mode="direct"]');
    setRefundConsentAgreed(false);
    if (!box) return false;
    box.checked = false;
    // 잠긴 단건 카드가 "왜 안 눌리는지" 카드 안에서 바로 말한다(동의 상자는 카드 그리드 위에 있다).
    var hint = null;
    if (card && card.ownerDocument && typeof card.ownerDocument.createElement === "function") {
      hint = card.querySelector("[data-refund-consent-hint]");
      if (!hint) {
        hint = card.ownerDocument.createElement("span");
        hint.className = "cd-direct-payment-consent-hint";
        hint.setAttribute("data-refund-consent-hint", "");
        hint.textContent = checkoutText("payment.directModal.legal.refundConsentHint", "위 환불 안내에 동의하면 단건 결제를 고를 수 있어요");
        var go = card.querySelector(".cd-direct-payment-go");
        if (go) card.insertBefore(hint, go);
        else card.appendChild(hint);
      }
    }
    var apply = function () {
      var agreed = box.checked === true;
      setRefundConsentAgreed(agreed);
      if (!card) return;
      card.disabled = !agreed;
      if (agreed) card.classList.remove("is-disabled");
      else card.classList.add("is-disabled");
      if (hint) hint.hidden = agreed;
    };
    apply();
    box.addEventListener("change", apply);
    return true;
  }

  function runtimeWindow() {
    try {
      return typeof window !== "undefined" ? window : null;
    } catch (_windowError) {
      return null;
    }
  }

  // 등급 사다리의 정본은 pass-verdict.js 하나다(PASS_LIMIT_BY_TIER). 여기서 30/50/100 을 다시 적으면
  // 한도가 바뀔 때 결제창 추천 플랜만 옛 값으로 남는다. 셸·독립은 script 순서로, React 는
  // billing-client 의 import 부수효과로 이 시점에 이미 globalThis 에 올라와 있다.
  function passVerdictApi() {
    try {
      if (typeof globalThis !== "undefined" && globalThis.__cdPassVerdict) return globalThis.__cdPassVerdict;
    } catch (_verdictError) { /* noop */ }
    return null;
  }

  /**
   * 이 금액을 덮는 가장 낮은 이용권 등급. 이미 가진 등급 이하는 후보에서 뺀다(업그레이드 유도).
   * 판정 근거를 못 구하면 빈 문자열을 돌려준다 — 상점은 그냥 하이라이트 없이 열린다.
   * (여기서 임의로 family 를 고르면 300,000원 플랜을 들이미는 셈이라 절대 폴백으로 쓰지 않는다.)
   */
  function resolveStorePlan(costCoins, currentTier) {
    var verdict = passVerdictApi();
    if (!verdict || typeof verdict.passLimitForTier !== "function") return "";
    // 상점은 새로 사는 이용권을 권하므로 현행 정책 상한으로 잰다(legacy 표는 큰 꿀단지를 200으로 본다).
    var limitFor = typeof verdict.passLimitForPolicy === "function" && verdict.CURRENT_PASS_POLICY_VERSION
      ? function (tier) { return verdict.passLimitForPolicy(tier, verdict.CURRENT_PASS_POLICY_VERSION); }
      : verdict.passLimitForTier;
    var cost = Math.max(0, Math.floor(Number(costCoins || 0)));
    var owned = typeof verdict.normalizeTier === "function" ? verdict.normalizeTier(currentTier) : text(currentTier).toLowerCase();
    var ownedIndex = PASS_STORE_PLAN_ORDER.indexOf(owned);
    for (var i = 0; i < PASS_STORE_PLAN_ORDER.length; i += 1) {
      var tier = PASS_STORE_PLAN_ORDER[i];
      if (i <= ownedIndex) continue;
      if (cost <= Number(limitFor(tier) || 0)) return tier;
    }
    return PASS_STORE_PLAN_ORDER[PASS_STORE_PLAN_ORDER.length - 1];
  }

  /**
   * 월정석 카드를 **서버 정책상** 아예 빼야 하는지. 🔴 세 렌더러 공유 순수 함수(서버 호출 없음).
   * 서버 정본은 worker/lib/paid-feature-registry.js getPaidFeaturePaymentPolicy().monthlyExcluded 이고
   * 거기서 제외된 상품에 월정석을 보내면 402 MONTHLY_NOT_ALLOWED 가 난다 — 그 카드를 띄우지 않는 것이 목적이다.
   * 판정 순서: ① paymentOptions.hiddenMethods 에 MOONLIGHT_STONE ② allowedPaymentMethods 가 있는데 빠짐
   * ③ 정가(할인 전 amountKRW) < MOONSTONE_MIN_PRODUCT_KRW ④ 정가 모름 → 제외(fail-closed; 이용권·단건은 그대로).
   * 잔량 부족은 여기서 다루지 않는다(그건 회색 비활성으로 남긴다).
   */
  var MOONSTONE_MIN_PRODUCT_KRW = 10000;
  function normalizeMonthlyMethodList(value) {
    var list = Array.isArray(value) ? value : (value == null ? [] : String(value).split(","));
    return list.map(function (method) {
      var normalized = String(method || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
      if (normalized === "MONTHLY_CREDIT" || normalized === "MEMBERSHIP_CREDIT" || normalized === "MOONLIGHTSTONE") return "MOONLIGHT_STONE";
      return normalized;
    }).filter(Boolean);
  }
  function isMonthlyChoiceExcluded(input) {
    var opts = input || {};
    var paymentOptions = opts.paymentOptions && typeof opts.paymentOptions === "object" ? opts.paymentOptions : {};
    if (normalizeMonthlyMethodList(paymentOptions.hiddenMethods).indexOf("MOONLIGHT_STONE") >= 0) return true;
    if (paymentOptions.allowedPaymentMethods != null) {
      var allowed = normalizeMonthlyMethodList(paymentOptions.allowedPaymentMethods);
      if (allowed.indexOf("MOONLIGHT_STONE") < 0) return true;
    }
    var amount = Number(opts.amountKRW);
    if (!Number.isFinite(amount) || amount <= 0) return true;
    return amount < MOONSTONE_MIN_PRODUCT_KRW;
  }

  /**
   * 결제창에서 어느 선택지를 '추천'으로 올릴지. 🔴 세 렌더러가 같은 답을 내야 하므로 여기 하나만 둔다
   * (분기를 3벌 복제하면 어느 한쪽만 고쳐질 때 같은 사용자가 기기마다 다른 추천을 본다).
   *
   * 🔴 순수 함수다 — 서버를 부르지 않는다. 입력은 전부 렌더러가 결제창을 여는 시점에 **이미 갖고 있는**
   * 값이라 API 왕복이 늘지 않는다. 이용권 최종 판정은 여전히 카드를 눌렀을 때 서버가 한다
   * (verify-pass-recovery-path·verify-checkout-pass-card 가 그 클릭 시 1회 조회를 강제한다).
   * 여기서 나오는 것은 '표시 우선순위'일 뿐 접근 권한 판정이 아니다.
   *
   * 규칙 1 은 종전 passStoreFirst 와 같다 — 등급 미상(대다수)에게는 지금과 똑같이 이용권이 추천이라
   * 회귀 면적이 작다. 실제로 순서가 달라지는 것은 '등급은 있는데 이 가격을 못 덮고 + 월정석이 충분한'
   * 경우뿐이고, 그때 월정석을 올리는 이유는 그 사용자에게 추가 지출이 0 이기 때문이다.
   */
  // 마지막 추천 계산이 '보유 이용권 없음'이었는지. 이용권 카드의 "○○원부터 · 상점 안내" 줄은 이 경우에만
  // 붙인다(보유자에게 판매가를 보여 주면 이미 산 상품을 다시 사라는 뜻으로 읽힌다). 표시 전용이다.
  var lastRecommendationPassStore = false;

  function resolveCheckoutRecommendation(input) {
    var opts = input || {};
    lastRecommendationPassStore = opts.allowPass !== false && opts.hasActivePassTier !== true;
    var allowPass = opts.allowPass !== false;
    var allowDirect = opts.allowDirect !== false;
    var allowMonthly = opts.allowMonthly !== false;
    var monthlyBalance = Number(opts.monthlyBalance);
    var requiredMonthlyCredits = Number(opts.requiredMonthlyCredits);
    var monthlyCovers = opts.monthlyBalanceFresh === true
      && Number.isFinite(monthlyBalance)
      && Number.isFinite(requiredMonthlyCredits)
      && requiredMonthlyCredits > 0
      && monthlyBalance >= requiredMonthlyCredits;

    var recommended = "";
    if (allowDirect && Number(opts.amountKRW) === 1000) recommended = "direct";
    else if (allowPass && opts.hasActivePassTier !== true) recommended = "pass";
    else if (allowMonthly && monthlyCovers) recommended = "monthly";
    else if (allowDirect) recommended = "direct";
    else if (allowMonthly) recommended = "monthly";
    else if (allowPass) recommended = "pass";

    // 추천이 맨 앞, 나머지는 종전 비추천 순서(direct → monthly → pass)를 그대로 지킨다.
    var rest = [];
    if (allowDirect && recommended !== "direct") rest.push("direct");
    if (allowMonthly && recommended !== "monthly") rest.push("monthly");
    if (allowPass && recommended !== "pass") rest.push("pass");

    return {
      recommended: recommended,
      order: recommended ? [recommended].concat(rest) : rest,
      monthlyCovers: monthlyCovers,
    };
  }

  /**
   * 결제 선택 카드 한 장의 HTML. 🔴 세 렌더러(정적 셸·React·독립 정적)가 각자 손으로 유지하던 카드
   * 뼈대(배지·추천 리본·go 스트립·variant 클래스)를 여기 하나로 모은다. 조건 계산(무엇을 보여줄지,
   * 비활성 여부, 문구)은 옮기지 않는다 — 렌더러마다 실제 정보량이 다르기 때문이다(React 만의
   * aria-label, 셸/독립정적의 이용권 한도 문구 등). 호출부는 이미 계산·이스케이프된 조각만 넘긴다.
   *
   * spec 필드: allow(false면 빈 문자열) · dataMode · extraDataAttrs(예: ' data-monthly-option disabled
   * aria-disabled="true"') · extraClass(예: ' is-store') · ariaLabel(있으면 escape 후 부착) · glyph
   * (이모지; 월정석은 공통 SVG로 대체) · badgeLabel(escape 대상) · titleHtml/descHtml(호출부가 이미 조립·이스케이프한 HTML) ·
   * descAttr(예: ' data-monthly-hint') · afterHtml(카드 형제로 붙는 조각 — <button> 중첩 금지라 월정석
   * 잔량 확인 버튼이 여기로 온다) · rewardHtml(월정석 보상 안내; 호출부가 이스케이프한 HTML).
   */
  function buildMoonstoneIconHtml() {
    return '<svg class="cd-direct-payment-moonstone-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.7 3.3a8.8 8.8 0 1 0 5 15.9A8 8 0 1 1 15.7 3.3Z"></path><path d="m17.4 6.4.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5.5-1.2Z"></path></svg>';
  }

  function buildPaymentChoiceOptionHtml(option, spec, ctx) {
    if (!spec || spec.allow === false) return "";
    var escape = ctx.escape || function (value) { return String(value === null || value === undefined ? "" : value); };
    var isRecommended = option === ctx.recommendedOption;
    var variantClass = isRecommended ? " cd-direct-payment-option--recommended" : " cd-direct-payment-option--secondary";
    var recommendHtml = isRecommended
      ? '<span class="cd-direct-payment-recommend">' + escape(ctx.recommendLabel) + "</span>"
      : "";
    var goHtml = isRecommended
      ? '<span class="cd-direct-payment-go">' + escape(ctx.goLabel) + "</span>"
      : "";
    var ariaAttr = spec.ariaLabel ? ' aria-label="' + escape(spec.ariaLabel) + '"' : "";
    var passFromHtml = option === "pass" && isRecommended ? buildPassStartingPriceHtml(escape) : "";
    var glyphHtml = option === "monthly" ? buildMoonstoneIconHtml() : escape(spec.glyph);
    var rewardHtml = spec.rewardHtml
      ? '<span class="cd-direct-payment-reward" data-monthly-reward-info><span class="cd-direct-payment-reward__mark" aria-hidden="true">'
        + '<img class="cd-direct-payment-reward__mascot" src="/assets/mascot/yeoni-moonstone-reward-v1-320.webp" alt="" aria-hidden="true" loading="lazy">' + "</span>" + spec.rewardHtml + "</span>"
      : "";
    return (
      '<button type="button" class="cd-direct-payment-option' + (spec.extraClass || "") + variantClass
      + '" data-mode="' + spec.dataMode + '"' + (spec.extraDataAttrs || "") + ariaAttr + ">"
      + '<span class="cd-direct-payment-cardhead"><span class="cd-direct-payment-badge"><span class="cd-direct-payment-glyph" aria-hidden="true">'
      + glyphHtml + "</span>" + escape(spec.badgeLabel) + "</span>" + recommendHtml + "</span>"
      + "<strong>" + spec.titleHtml + "</strong>"
      + '<span class="cd-direct-payment-desc"' + (spec.descAttr || "") + ">" + spec.descHtml + "</span>"
      + passFromHtml
      + rewardHtml
      + goHtml
      + "</button>"
    );
  }

  /**
   * 추천 이용권 카드의 "이용권 ○○원부터 · 없으면 상점에서 골라요" 한 줄. 가격은 pass-verdict.js 의 현행
   * 정책 표(가드: verify-pass-tier-policy)에서 읽는다 — 여기 숫자를 적지 않는다. 이용권은 기간 상품이
   * 아니라 "월" 을 붙이지 않는다. 표가 없거나(구 캐시) 해외 PayPal 지역(USD 결제)이거나 앱(스토어 가격이 따로 있다)이면 그리지 않는다.
   */
  function buildPassStartingPriceHtml(escape) {
    if (!lastRecommendationPassStore || paypalOnlyRegion() || shouldUseAppStoreEntry()) return "";
    var api = passVerdictApi();
    var won = api && typeof api.startingPassWonPrice === "function" ? Number(api.startingPassWonPrice()) : 0;
    if (!Number.isFinite(won) || won <= 0) return "";
    return '<span class="cd-direct-payment-pass-from" data-pass-starting-price>'
      + escape(checkoutText("payment.passCard.startingPrice", "이용권 {price}부터 · 없으면 이용권 상점에서 골라요", { price: formatKrwAmount(won) }))
      + "</span>";
  }

  /**
   * 이용권/단건/월정석 카드를 checkoutRecommendation.order 순서대로 이어 붙인다. input.cards 는
   * { pass, direct, monthly } 형태로 각 값은 buildPaymentChoiceOptionHtml 의 spec 이다.
   */
  function buildPaymentChoiceCardsHtml(input) {
    var opts = input || {};
    var order = Array.isArray(opts.order) ? opts.order : [];
    var cards = opts.cards || {};
    var ctx = {
      escape: opts.escape,
      recommendedOption: opts.recommendedOption,
      recommendLabel: opts.recommendLabel,
      goLabel: opts.goLabel,
    };
    return order.map(function (option) {
      var spec = cards[option];
      var cardHtml = buildPaymentChoiceOptionHtml(option, spec, ctx);
      var afterHtml = cardHtml && spec && spec.afterHtml ? spec.afterHtml : "";
      return cardHtml + afterHtml;
    }).join("");
  }

  // ── 단건결제 결제수단(2단계) ────────────────────────────────────────────────────────
  //
  // 🔴 **PG 승인이 떨어지면 고치는 곳은 아래 enabled 한 줄뿐이다**(이미 있는 수단이라면). 이 표
  // 하나가 ① 준비중 배지 렌더 ② 선택 허용 여부 ③ 실제 요청에 실리는 payMethod 셋을 동시에 정한다.
  //
  // 🔴 결제수단은 이니시스 상점(MID)에 **수단별로 계약·등록**돼 있어야 결제창에 뜬다. 등록 전에
  // enabled 를 켜면 PG 가 결제창을 그리기 전에 거절해 "결제창이 아예 안 뜬다"가 된다(PR #104 의
  // windowType 회귀와 같은 증상). 승인 근거 없이 켜지 말 것.
  //
  // 🔴 **키는 카드 id 이고 PortOne 의 payMethod 는 항목 안에 있다**(2026-08-29). 예전에는 키가 곧
  // payMethod enum 이라 매핑이 없었는데, 상품권 3종이 같은 payMethod("GIFT_CERTIFICATE")를 공유하면서
  // 그 1:1 이 깨졌다 — PortOne V2 는 상품권에 giftCertificateType 을 **필수**로 요구하고 그 값을 창을
  // 열기 전에 정해야 하므로, 상품권은 종류 수만큼 카드가 필요하다. 카드 id 를 PG 로 보내면 안 되고
  // 반드시 resolveDirectPayFields() 를 거친다.
  var DIRECT_PAY_METHOD_ORDER = [
    "CARD",
    "TRANSFER",
    "KAKAOPAY",
    "PAYPAL",
    "MOBILE",
    "GIFT_CULTURELAND",
    "GIFT_BOOKNLIFE",
    "GIFT_SMART_MUNSANG",
  ];
  var DIRECT_PAY_METHODS = {
    CARD: { enabled: true, payMethod: "CARD", glyph: "💳" },
    TRANSFER: { enabled: true, payMethod: "TRANSFER", orderMethod: "transfer", glyph: "🏦" },
    // 🔴 카카오페이만 **채널이 다르다**. 나머지 수단은 전부 이니시스 채널 하나를 공유하지만,
    // PortOne V2 는 requestPayment 호출당 채널키를 하나만 받으므로 카카오페이는 자기 채널키를
    // 써야 한다. 표에는 값이 아니라 **서버 config 의 필드 이름**을 둔다 — 값을 두려면 이 코어에
    // 서버 config 를 주입해야 하고, 그러면 resolveDirectPayFields 시그니처가 바뀐다.
    // easyPayProvider 는 넣지 않는다 — 카카오페이는 PG사 자체가 간편결제사라 채워도 무시된다
    // (PortOne V2 카카오페이 연동 문서, 2026-08-31 확인).
    // 🔴 orderMethod 는 **주문에 기록될 결제수단 코드**이지 PortOne 의 payMethod 가 아니다. EASY_PAY 를
    // 그대로 기록하거나 기본값 card_general 로 두면 결제내역·환불 화면이 카카오페이 결제를 "카드 결제"로
    // 표시한다. 값은 서버 라벨표(worker/routes/payments.js resolvePaymentMethodLabel)가 아는 코드와 맞춘다 —
    // 모르는 값을 보내면 그 화면이 코드 원문을 그대로 노출한다.
    KAKAOPAY: { enabled: true, payMethod: "EASY_PAY", channelKeyName: "kakaopayChannelKey", orderMethod: "kakaopay", glyph: "💛" },
    PAYPAL: { enabled: true, payMethod: "EASY_PAY", channelKeyName: "paypalChannelKey", orderMethod: "paypal", glyph: "P" },
    MOBILE: { enabled: false, payMethod: "MOBILE", glyph: "📱" },
    // 🔴 KG이니시스가 PortOne V2 로 태울 수 있는 상품권은 이 3종뿐이다. 해피머니·CULTURE_GIFT 는
    // 이니시스 상점에 등록돼 있어도 이 경로에 대응 값이 없어 넣을 수 없다.
    GIFT_CULTURELAND: { enabled: true, payMethod: "GIFT_CERTIFICATE", giftCertificateType: "CULTURELAND", orderMethod: "gift_cultureland", glyph: "🎁" },
    GIFT_BOOKNLIFE: { enabled: true, payMethod: "GIFT_CERTIFICATE", giftCertificateType: "BOOKNLIFE", orderMethod: "gift_booknlife", glyph: "📚" },
    GIFT_SMART_MUNSANG: { enabled: true, payMethod: "GIFT_CERTIFICATE", giftCertificateType: "SMART_MUNSANG", orderMethod: "gift_smart_munsang", glyph: "🎮" },
  };
  var DEFAULT_DIRECT_PAY_METHOD = "CARD";

  // ── 결제수단 런타임 가용성 ──────────────────────────────────────────────────────────
  //
  // 위 표는 **정적 정책**이다 — "이 수단을 우리가 열기로 했는가". 그런데 카카오페이처럼 자기 채널키를
  // 쓰는 수단은 그 키가 그 환경에 실제로 있어야 결제가 된다. 서버는 이미 /api/payments/config 로
  // 그 사실을 공개하는데(kakaopayChannelKey · kakaopayConfigured) **소비하는 곳이 하나도 없어서**,
  // 키가 없는 환경에서도 타일이 멀쩡히 보이고 사용자가 누르면 checkout POST 로 **주문을 만든 뒤**에야
  // 조립부가 던졌다 — 화면에는 막다른 오류가 뜨고 서버에는 PENDING 주문이 남았다(2026-09-06 신고).
  //
  // 그래서 표에 곱할 런타임 신호를 여기 하나 둔다. 판정은 `정적 enabled AND 런타임 가용` 이고,
  // 비가용은 새 UI 가 아니라 기존 '준비 중' 규격을 그대로 탄다.
  //
  // 🔴 **모르면 막지 않는다.** config 가 아직 안 왔거나 그 필드를 안 실어 보냈으면 종전대로 활성이다.
  // 여기서 fail-closed 로 가면 config 왕복이 느린 환경에서 멀쩡한 카드 결제까지 '준비 중'이 된다 —
  // 이 층이 막는 것은 "서버가 그 키가 비었다고 **말한** 경우" 하나뿐이다.
  //
  // 🔴 상태는 모듈 클로저가 아니라 window 에 둔다(아래 SELECTED_PAY_METHOD_KEY 와 같은 이유). 이 파일은
  // classic script 와 webpack import 두 경로로 로드돼 인스턴스가 둘이라, 클로저에 두면 React 결제창이
  // 주입한 신호를 셸의 조립부가 못 본다.
  var METHOD_AVAILABILITY_KEY = "__cdDirectPayMethodAvailability";

  function methodAvailabilityMap() {
    var win = runtimeWindow();
    if (!win) return null;
    var map = win[METHOD_AVAILABILITY_KEY];
    return map && typeof map === "object" ? map : null;
  }

  /** 표의 정적 정책과 런타임 신호를 곱한 최종 판정. 표를 읽는 모든 곳이 이걸 거친다. */
  function directPayMethodOpen(id, entry) {
    if (!entry || entry.enabled !== true) return false;
    if (id !== "PAYPAL" && paypalOnlyRegion()) return false;
    var map = methodAvailabilityMap();
    if (id === "PAYPAL") return !!(map && map[id] === true) && !shouldUseAppStoreEntry();
    if (!map) return true;
    return map[id] !== false;
  }

  function paypalOnlyRegion() {
    var win = runtimeWindow();
    if (!win || shouldUseAppStoreEntry()) return false;
    if (win.__cdPaymentRegion && typeof win.__cdPaymentRegion.paypalOnly === "boolean") return win.__cdPaymentRegion.paypalOnly;
    var match = String(win.document && win.document.cookie || "").match(/(?:^|;\s*)cd_geo_country=([^;]+)/);
    return !!(match && match[1] !== "KR");
  }

  /**
   * 서버 결제 config 를 받아, 표가 전용 채널키를 요구하는 수단 중 **서버가 비었다고 말한** 것을
   * 런타임 비가용으로 기록한다. 결제창을 여는 세 렌더러가 config 를 손에 넣는 지점에서 부른다.
   *
   * 🔴 수단 목록을 손으로 적지 않는다 — 표에서 channelKeyName 이 있는 항목을 전수로 발견한다.
   * 새 전용 채널 수단이 늘어도 이 함수는 그대로다.
   *
   * @returns {string[]} 이번 호출로 **닫힌** 카드 id 목록(호출부가 "고른 수단이 방금 막혔다"를 안다).
   */
  function setDirectPayMethodAvailability(config) {
    var win = runtimeWindow();
    if (!win) return [];
    var source = config && typeof config === "object" ? config : null;
    if (!source) return [];
    if (source.paymentRegion && source.paymentRegion.country && typeof source.paymentRegion.paypalOnly === "boolean") win.__cdPaymentRegion = source.paymentRegion;
    var map = methodAvailabilityMap() || {};
    var closed = [];
    for (var i = 0; i < DIRECT_PAY_METHOD_ORDER.length; i += 1) {
      var id = DIRECT_PAY_METHOD_ORDER[i];
      var entry = DIRECT_PAY_METHODS[id];
      // 해외에서는 공용 카드 채널도 닫고, 국내에서는 기존 채널 설정을 따른다.
      if (!entry) continue;
      if (paypalOnlyRegion() && id !== "PAYPAL") {
        map[id] = false;
        closed.push(id);
        continue;
      }
      if (!entry.channelKeyName) { delete map[id]; continue; }
      // 서버가 말하지 않은 필드는 건드리지 않는다(구 워커 응답과의 호환).
      if (!(entry.channelKeyName in source)) continue;
      var available = !!text(source[entry.channelKeyName]);
      var was = directPayMethodOpen(id, entry);
      map[id] = available;
      if (was && !available) closed.push(id);
    }
    win[METHOD_AVAILABILITY_KEY] = map;
    if (paypalOnlyRegion() && win.document) {
      Array.prototype.forEach.call(win.document.querySelectorAll('[data-pay-method]'), function (tile) {
        if (tile.getAttribute('data-pay-method') === 'PAYPAL') return;
        tile.classList.add('is-disabled');
        tile.setAttribute('aria-disabled', 'true');
        if (tile.tagName === 'BUTTON') tile.disabled = true;
      });
    }
    // PayPal starts closed until the server explicitly publishes its live configuration.
    if (win.document && (paypalOnlyRegion() || directPayMethodOpen("PAYPAL", DIRECT_PAY_METHODS.PAYPAL))) {
      Array.prototype.forEach.call(win.document.querySelectorAll("[data-paypal-guide][hidden]"), function (guide) {
        guide.removeAttribute("hidden");
      });
    }
    if (map.PAYPAL === true && win.document) {
      var paypalTiles = win.document.querySelectorAll('[data-pay-method="PAYPAL"].is-disabled');
      Array.prototype.forEach.call(paypalTiles, function (tile) {
        if (!isDirectPayMethodEnabled("PAYPAL")) return;
        tile.classList.remove("is-disabled");
        tile.removeAttribute("aria-disabled");
        tile.setAttribute("aria-label", "PayPal");
        var badge = tile.querySelector(".cd-direct-payment-badge");
        if (badge) badge.innerHTML = '<span class="cd-direct-payment-glyph" aria-hidden="true">P</span>';
        var desc = tile.querySelector(".cd-direct-payment-desc");
        if (desc) desc.textContent = paypalUsdHint();
      });
    }
    // 방금 닫힌 수단이 지금 고른 값이면 선택을 비운다 — 안 그러면 resolveDirectPayFields 가 계속
    // 그 수단을 돌려줘 조립부가 다시 채널키 결손으로 던진다.
    if (closed.length) {
      var picked = peekSelectedDirectPayMethod();
      if (picked && closed.indexOf(picked) >= 0) clearSelectedDirectPayMethod();
    }
    return closed;
  }

  /**
   * 조립부가 채널키 결손으로 실제로 막혔을 때의 안전망. config 주입이 어떤 이유로 빗나가도
   * 두 번째 사용자부터는 그 타일이 '준비 중'으로 보인다.
   */
  function markDirectPayMethodUnavailable(id) {
    var win = runtimeWindow();
    var key = text(id).toUpperCase();
    if (!win || !DIRECT_PAY_METHODS[key]) return false;
    var map = methodAvailabilityMap() || {};
    map[key] = false;
    win[METHOD_AVAILABILITY_KEY] = map;
    if (peekSelectedDirectPayMethod() === key) clearSelectedDirectPayMethod();
    return true;
  }

  var METHOD_AVAILABILITY_PENDING_KEY = "__cdDirectPayMethodAvailabilityPending";

  /**
   * 결제창을 여는 렌더러가 부르는 1회성 워밍업. config 왕복은 **페이지당 한 번**이고 세 렌더러가 그
   * 하나를 나눠 쓴다(원칙 6 — 렌더러마다 사전검사를 새로 붙이지 않는다). 모달 오픈을 막지 않는다:
   * 결과가 도착하면 호출부가 이미 그려진 타일만 내린다.
   *
   * 🔴 실패는 캐시하지 않는다 — 로그인 전 401 한 번이 그 페이지 내내 신호를 죽이면 안 된다.
   *
   * @param {() => Promise<any>} loadConfig 렌더러의 인증 fetch 로 결제 config 를 받아 오는 함수.
   * @returns {Promise<string[]>} 닫힌 카드 id 목록.
   */
  function ensureDirectPayMethodAvailability(loadConfig) {
    var win = runtimeWindow();
    if (!win || typeof loadConfig !== "function") return Promise.resolve([]);
    var pending = win[METHOD_AVAILABILITY_PENDING_KEY];
    if (pending && typeof pending.then === "function") return pending;
    pending = Promise.resolve()
      .then(loadConfig)
      .then(function (config) {
        return setDirectPayMethodAvailability(config);
      })
      .catch(function () {
        try {
          win[METHOD_AVAILABILITY_PENDING_KEY] = null;
        } catch (_availabilityResetError) {
          /* noop */
        }
        return [];
      });
    win[METHOD_AVAILABILITY_PENDING_KEY] = pending;
    return pending;
  }

  /**
   * 이미 그려진 2단계 패널의 타일을 '준비 중'으로 내린다. 세 렌더러 모두 모달을 먼저 띄우고 config 는
   * 뒤늦게 받으므로, 패널을 다시 그리지 않고 이 함수로 같은 규격을 입힌다 — 마크업 규칙을
   * buildDirectPayMethodStepHtml 과 같은 파일에 두어 렌더러마다 갈라지지 않게 한다.
   *
   * @param {Element|Document|null} root 타일을 찾을 범위(보통 결제창 모달 노드).
   * @param {string[]} ids 내릴 카드 id 목록(setDirectPayMethodAvailability 의 반환값).
   * @returns {number} 실제로 내린 타일 수.
   */
  function markDirectPayMethodTilesUnavailable(root, ids) {
    var scope = root && typeof root.querySelector === "function" ? root : null;
    if (!scope || !ids || !ids.length) return 0;
    var comingSoon = directPayMethodComingSoonText();
    var applied = 0;
    for (var i = 0; i < ids.length; i += 1) {
      var id = text(ids[i]).toUpperCase();
      if (!id) continue;
      var tile = null;
      try {
        tile = scope.querySelector('[data-pay-method="' + id + '"]');
      } catch (_tileSelectorError) {
        tile = null;
      }
      if (!tile || (tile.classList && tile.classList.contains("is-disabled"))) continue;
      if (tile.classList) tile.classList.add("is-disabled");
      tile.setAttribute("aria-disabled", "true");
      tile.setAttribute("aria-label", directPayMethodLabel(id) + " (" + comingSoon + ")");
      // 배지에는 글리프 <span> 이 들어 있어 textContent 를 덮으면 아이콘이 사라진다 — 뒤에 붙인다.
      var badge = tile.querySelector(".cd-direct-payment-badge");
      if (badge && typeof badge.insertAdjacentText === "function" && badge.textContent.indexOf(comingSoon) < 0) {
        badge.insertAdjacentText("beforeend", comingSoon);
      }
      // 상품권 칩에는 설명 줄이 없다(마크업 규격).
      var desc = tile.querySelector(".cd-direct-payment-desc");
      if (desc) desc.textContent = comingSoon;
      applied += 1;
    }
    return applied;
  }

  /**
   * 결제수단 라벨.
   *
   * 🔴 **키와 폴백을 문자열 리터럴로 적는다.** 표에 labelKey 를 넣고 checkoutText(entry.labelKey, …)
   * 로 부르면 verify-payment-copy-dictionary / verify-payment-choice-parity 의 추출 정규식
   * (리터럴만 매칭)에 안 잡혀 **12로케일 검사를 조용히 통과**한다 — 그러면 비한국어 사용자만
   * "Translation pending" 을 보게 되고 가드는 초록이다.
   */
  function directPayMethodLabel(id) {
    if (id === "PAYPAL") return checkoutText("payment.paypal.internationalLabel", "PayPal · 해외 결제 (USD)");
    if (id === "CARD") return checkoutText("payment.directModal.method.card", "신용카드 · 간편결제");
    if (id === "TRANSFER") return checkoutText("payment.directModal.method.transfer", "실시간 계좌이체");
    if (id === "KAKAOPAY") return checkoutText("payment.directModal.method.kakaopay", "카카오페이");
    if (id === "MOBILE") return checkoutText("payment.directModal.method.mobile", "휴대폰 소액결제");
    if (id === "GIFT_CULTURELAND") return checkoutText("payment.directModal.method.giftCultureland", "컬쳐랜드 문화상품권");
    if (id === "GIFT_BOOKNLIFE") return checkoutText("payment.directModal.method.giftBooknlife", "도서문화상품권");
    if (id === "GIFT_SMART_MUNSANG") return checkoutText("payment.directModal.method.giftSmartMunsang", "스마트문상");
    return "";
  }

  /**
   * 상품권 묶음 카드의 제목. 개별 상품권 이름은 directPayMethodLabel 이 그대로 담당하므로
   * 새로 만드는 로케일 키는 이것 하나뿐이다.
   * 🔴 위 directPayMethodLabel 과 같은 이유로 키·폴백을 문자열 리터럴로 적는다.
   */
  function directPayGiftGroupLabel() {
    return checkoutText("payment.directModal.method.giftGroup", "상품권");
  }

  /** 아직 열리지 않은 수단의 상태 문구. 렌더러가 상태줄에 그대로 쓴다. */
  function directPayMethodComingSoonText() {
    return checkoutText("payment.directModal.method.comingSoon", "준비 중");
  }

  /**
   * 카드 id("KAKAOPAY")와 주문 기록 코드("kakaopay") 둘 다 받아 표의 키로 맞춘다.
   * 대기 문구는 **결제가 끝난 뒤**(주문에 남은 orderMethod 만 아는 시점)에도 불려야 해서, 두 표기를
   * 호출부마다 삼항으로 바꾸던 것(PointsClient 의 `method === "card_general" ? "CARD" : …`)을 여기 모은다.
   */
  function normalizeDirectPayMethodId(value) {
    var id = text(value).toUpperCase();
    if (id === "CARD_GENERAL") return "CARD";
    return id;
  }

  /**
   * 결제창을 띄운 뒤 사용자가 **그 수단에서 무엇을 해야 하는지** 알려주는 한 줄. 모바일은 PG 가 상위
   * 프레임을 리다이렉트하거나(카드·계좌이체) 아예 다른 앱으로 이탈하므로(카카오페이), 이 안내가 없으면
   * 사용자가 "멈췄다"고 판단해 창을 닫는다 — 그 순간 결제는 승인되고 화면만 사라진다.
   * 🔴 위 directPayMethodLabel 과 같은 이유로 키·폴백을 문자열 리터럴로 적는다.
   */
  function directPayMethodWaitText(id) {
    var key = normalizeDirectPayMethodId(id);
    if (key === "PAYPAL") return checkoutText("payment.paypal.wait", "PayPal에서 결제를 승인한 뒤 이 화면에서 결제 상태를 확인합니다.");
    if (key === "CARD") return checkoutText("payment.directModal.wait.card", "카드사·간편결제 앱에서 인증을 마친 뒤 이 브라우저로 돌아오면 자동으로 이어집니다.");
    if (key === "TRANSFER") return checkoutText("payment.directModal.wait.transfer", "출금 계좌 인증을 마치면 이 화면으로 자동으로 돌아옵니다.");
    if (key === "KAKAOPAY") return checkoutText("payment.directModal.wait.kakaopay", "카카오톡에서 결제를 승인한 뒤, 이 브라우저로 돌아오면 자동으로 이어집니다.");
    if (key === "MOBILE") return checkoutText("payment.directModal.wait.mobile", "휴대폰 본인 인증을 마치면 이 화면으로 자동으로 돌아옵니다.");
    if (key === "GIFT_CULTURELAND" || key === "GIFT_BOOKNLIFE" || key === "GIFT_SMART_MUNSANG") {
      return checkoutText("payment.directModal.wait.gift", "상품권 핀번호 인증을 마치면 이 화면으로 자동으로 돌아옵니다.");
    }
    return "";
  }

  /**
   * "{수단 이름} · {그 수단에서 할 일}" 한 줄. 대기 오버레이를 그리는 세 런타임이 각자 라벨과 안내를
   * 이어 붙이지 않게 한다(붙이는 순서가 갈리면 로케일 검사가 문장 단위로 못 잡는다).
   * 알 수 없는 수단이면 빈 문자열 — 호출부는 이 값이 비면 안내줄을 아예 그리지 않는다.
   */
  function directPayMethodWaitLine(id) {
    var label = directPayMethodLabel(normalizeDirectPayMethodId(id));
    var wait = directPayMethodWaitText(id);
    if (!label) return wait;
    if (!wait) return label;
    return label + " · " + wait;
  }

  function isDirectPayMethodEnabled(id) {
    var key = text(id).toUpperCase();
    return directPayMethodOpen(key, DIRECT_PAY_METHODS[key]);
  }

  /**
   * 표의 표시용 메타(아이콘·상품권 여부). 자기 마크업을 직접 그리는 렌더러 — 결제창 CSS 를 쓰지 않는
   * /points 의 이용권 결제수단 그리드 — 가 buildDirectPayMethodStepHtml 을 못 쓰면서도 표를 정본으로
   * 삼을 수 있게 한다.
   *
   * 🔴 **표 객체 자체를 내보내지 않는다.** 참조를 넘기면 소비자가 항목을 고쳐 정본이 조용히 갈라지고,
   * payMethod·channelKeyName 을 직접 읽어 resolveDirectPayFields 를 우회하는 조립부가 생긴다
   * (그러면 상품권의 giftCertificateType 이 빠져 창이 안 뜬다). 복사본만, 표시에 필요한 값만 돌려준다.
   */
  function directPayMethodMeta(id) {
    var key = text(id).toUpperCase();
    var entry = DIRECT_PAY_METHODS[key];
    if (!entry) return null;
    return {
      glyph: entry.glyph || "",
      isGiftCertificate: !!entry.giftCertificateType,
      // 🔴 정적 enabled 가 아니라 런타임 판정이다 — 이 값을 그대로 쓰는 /points 그리드가
      // isDirectPayMethodEnabled 와 다른 답을 그리면 안 된다.
      enabled: directPayMethodOpen(key, entry),
    };
  }

  /**
   * 2단계(결제수단 고르기) 패널 HTML. 세 렌더러(정적 셸·React·독립 정적)가 각자 그리지 않고
   * 이 하나를 부른다 — 사본을 만들면 한 렌더러만 준비중 목록이 낡는다.
   *
   * 🔴 **data-mode 를 쓰지 않는다.** 세 렌더러 모두 [data-mode] 를 "누르면 모달을 닫는" 노드로
   * 일괄 처리하므로(index.html · billing-client.ts · destiny-profile.js 의 클릭 델리게이션),
   * 붙이는 순간 결제수단을 고르는 게 아니라 창이 닫힌다. 월정석 잔량 확인 버튼이 같은 이유로
   * data-mode 를 안 쓴다. 선택은 data-pay-method, 복귀는 data-pay-step="back" 이다.
   */
  function buildDirectPayMethodStepHtml(input) {
    var opts = input || {};
    var escape = opts.escape || function (value) { return String(value === null || value === undefined ? "" : value); };
    var comingSoon = directPayMethodComingSoonText();
    var activeHint = checkoutText("payment.directModal.directHint", "지금 보고 있는 콘텐츠 하나만 바로 열려요.");
    function renderMethodCard(id, entry) {
      var enabled = directPayMethodOpen(id, entry);
      var label = directPayMethodLabel(id);
      return (
        '<button type="button" class="cd-direct-payment-option cd-direct-payment-option--secondary'
        + (enabled ? "" : " is-disabled") + '" data-pay-method="' + id + '"'
        // 🔴 disabled 속성이 아니라 aria-disabled 다. 진짜 disabled 인 <button> 은 click 이벤트를
        // 아예 발화하지 않아 "왜 못 누르는지"를 말해 줄 수 없다.
        + (enabled ? "" : ' aria-disabled="true"')
        + ' aria-label="' + escape(enabled ? label : label + " (" + comingSoon + ")") + '">'
        + '<span class="cd-direct-payment-cardhead"><span class="cd-direct-payment-badge">'
        + '<span class="cd-direct-payment-glyph" aria-hidden="true">' + entry.glyph + "</span>"
        + (enabled ? "" : escape(comingSoon)) + "</span></span>"
        + "<strong>" + escape(label) + "</strong>"
        + '<span class="cd-direct-payment-desc">' + escape(enabled ? (id === "PAYPAL" ? paypalUsdHint() : activeHint) : comingSoon) + "</span>"
        + "</button>"
      );
    }

    // 상품권 칩. 카드와 같은 data-pay-method 를 들고 있어 선택 경로는 완전히 동일하다.
    function renderGiftChip(id, entry) {
      var enabled = directPayMethodOpen(id, entry);
      var label = directPayMethodLabel(id);
      return (
        '<button type="button" class="cd-direct-payment-giftchip'
        + (enabled ? "" : " is-disabled") + '" data-pay-method="' + id + '"'
        + (enabled ? "" : ' aria-disabled="true"')
        + ' aria-label="' + escape(enabled ? label : label + " (" + comingSoon + ")") + '">'
        + '<span class="cd-direct-payment-giftchip-glyph" aria-hidden="true">' + entry.glyph + "</span>"
        + '<span class="cd-direct-payment-giftchip-label">' + escape(label) + "</span>"
        + "</button>"
      );
    }

    // 🔴 상품권은 카드 3칸이 아니라 **묶음 카드 1칸 + 칩 3개**로 그린다. PortOne V2 가
    // giftCertificateType 을 창 열기 전에 요구해서 창 하나로 3사를 못 덮으므로 선택지 자체는 3개로
    // 남지만, 결제창에서 3칸을 먹을 이유는 없다(2026-08-31 사용자 요청).
    // 🔴 묶음 대상은 표에서 전수 발견한다 — id 를 손으로 나열하면 상품권이 하나 늘 때 조용히 빠진다.
    // 🔴 DOM 상 [data-pay-method] 의 **개수와 순서는 그대로 7개**여야 한다. 묶음은 첫 상품권이 있던
    // 자리에 통째로 들어가고 칩 순서는 표 순서를 따른다 — verify-checkout-pass-card 가 렌더 결과의
    // id 목록을 DIRECT_PAY_METHOD_ORDER 와 deepEqual 로 대조한다.
    var giftIds = DIRECT_PAY_METHOD_ORDER.filter(function (id) {
      var entry = DIRECT_PAY_METHODS[id];
      return !!(entry && entry.giftCertificateType);
    });
    var giftGroupRendered = false;
    var cards = DIRECT_PAY_METHOD_ORDER.map(function (id) {
      var entry = DIRECT_PAY_METHODS[id];
      if (!entry) return "";
      if (!entry.giftCertificateType) return renderMethodCard(id, entry);
      if (giftGroupRendered) return "";
      giftGroupRendered = true;
      var groupLabel = directPayGiftGroupLabel();
      var anyEnabled = giftIds.some(function (giftId) {
        return directPayMethodOpen(giftId, DIRECT_PAY_METHODS[giftId]);
      });
      return (
        '<div class="cd-direct-payment-giftgroup" role="group" aria-label="' + escape(groupLabel) + '">'
        + '<span class="cd-direct-payment-cardhead"><span class="cd-direct-payment-badge">'
        + '<span class="cd-direct-payment-glyph" aria-hidden="true">🎁</span>'
        + (anyEnabled ? "" : escape(comingSoon)) + "</span></span>"
        + '<strong class="cd-direct-payment-giftgroup-title">' + escape(groupLabel) + "</strong>"
        + '<span class="cd-direct-payment-giftgroup-desc">' + escape(anyEnabled ? activeHint : comingSoon) + "</span>"
        + '<span class="cd-direct-payment-giftchips">'
        + giftIds.map(function (giftId) { return renderGiftChip(giftId, DIRECT_PAY_METHODS[giftId]); }).join("")
        + "</span></div>"
      );
    }).join("");
    return (
      '<button type="button" class="cd-direct-payment-method-back" data-pay-step="back">'
      + escape(checkoutText("payment.directModal.method.back", "뒤로")) + "</button>"
      + '<p class="cd-direct-payment-method-prompt" id="cdDirectPaymentMethodPrompt">'
      + escape(checkoutText("payment.directModal.method.prompt", "어떤 방법으로 결제할까요?")) + "</p>"
      // PayPal 안내는 PayPal 이 실제로 열리는 경우(해외 접속 또는 서버가 PayPal 을 연 경우)에만 보인다.
      // 렌더 뒤 서버 config 로 열리면 setDirectPayMethodAvailability 가 hidden 을 푼다.
      + '<p class="cd-direct-payment-method-prompt" data-paypal-guide'
      + (paypalOnlyRegion() || directPayMethodOpen("PAYPAL", DIRECT_PAY_METHODS.PAYPAL) ? "" : " hidden") + ">"
      + escape(checkoutText("payment.paypal.internationalGuide", "해외 접속에서는 PayPal로 단건 상담과 이용권을 구매할 수 있어요. 승인 전에 USD 금액을 확인해 주세요. 보유 이용권·월정석은 기존 조건대로 사용할 수 있어요.")) + "</p>"
      + '<div class="cd-direct-payment-method-grid" role="group" aria-labelledby="cdDirectPaymentMethodPrompt">'
      + cards + "</div>"
    );
  }

  // ── 고른 결제수단 보관 ──────────────────────────────────────────────────────────────
  //
  // 🔴 상태는 모듈 클로저가 아니라 window 에 둔다. 이 파일은 classic script(globalThis.__cdCheckoutEntry)
  // 와 webpack import 두 경로로 로드돼 인스턴스가 둘이므로(CHOICE_LOCK_KEY 와 같은 이유), 클로저에
  // 두면 React 결제창이 고른 값을 셸의 _cdRunDirectKrwCheckout 이 못 본다.
  //
  // 🔴 여기 담기는 값은 **카드 id** 다(payMethod 가 아니다). PG 로 나가는 값은 반드시
  // resolveDirectPayFields() 를 거쳐야 한다 — 상품권 카드 id 를 그대로 보내면 PortOne 이 거절한다.
  var SELECTED_PAY_METHOD_KEY = "__cdSelectedDirectPayMethod";
  var SELECTED_PAY_METHOD_TTL_MS = 120000;

  function setSelectedDirectPayMethod(id) {
    var win = runtimeWindow();
    if (!win) return "";
    var normalized = text(id).toUpperCase();
    if (!isDirectPayMethodEnabled(normalized)) return "";
    win[SELECTED_PAY_METHOD_KEY] = { method: normalized, at: Date.now() };
    return normalized;
  }

  function clearSelectedDirectPayMethod() {
    var win = runtimeWindow();
    if (win) win[SELECTED_PAY_METHOD_KEY] = null;
  }

  /** TTL·활성 여부를 다시 확인해 돌려준다. 🔴 **소비하지 않는다** — 아래 resolve 머리주석 참고. */
  function peekSelectedDirectPayMethod() {
    var win = runtimeWindow();
    if (!win) return "";
    var picked = win[SELECTED_PAY_METHOD_KEY];
    if (!picked) return "";
    if (Date.now() - Number(picked.at || 0) > SELECTED_PAY_METHOD_TTL_MS) {
      win[SELECTED_PAY_METHOD_KEY] = null;
      return "";
    }
    if (!isDirectPayMethodEnabled(picked.method)) return "";
    return text(picked.method).toUpperCase();
  }

  /**
   * 고른 수단의 표시 이름. 아직 안 골랐거나 TTL 이 지났으면 "". 결제 대기 오버레이가 제목에 끼운다.
   * 🔴 peek 이라 소비하지 않는다 — 재귀 진입에서 값이 사라지면 안 되는 이유는 아래 resolve 머리주석.
   */
  function selectedDirectPayMethodLabel() {
    var picked = peekSelectedDirectPayMethod();
    return picked ? directPayMethodLabel(picked) : "";
  }

  /**
   * 고른 수단에서 **지금 무엇을 해야 하는지**. 대기 오버레이 본문줄이 끼운다(제목은 위 라벨).
   * 아직 안 골랐거나 TTL 이 지났으면 "" — 호출부는 그때 종전 범용 문구를 그대로 쓴다.
   * 🔴 peek 이라 소비하지 않는다(위 라벨과 같은 이유).
   */
  function selectedDirectPayMethodWaitText() {
    var picked = peekSelectedDirectPayMethod();
    return picked ? directPayMethodWaitText(picked) : "";
  }

  /**
   * PortOne 요청에 실을 payMethod. 결제수단 요청 조립부(셸 _cdRunDirectKrwCheckout · 독립 정적
   * _dpRunDirectKrwCheckout)가 `config.payMethod || 'CARD'` 대신 이걸 부른다.
   *
   * 🔴 **읽고 지우지 않는다(take 아님).** 두 조립부는 전화번호 입력·멱등키 충돌에서 자기 자신을
   * 재귀 호출하는데, 소비형이면 재귀 진입에서 값이 사라져 사용자가 고른 수단이 조용히 CARD 로
   * 되돌아간다. 수명은 TTL 과 "결제창을 열 때 / direct 아닌 값으로 닫을 때 clear" 로 닫는다.
   */
  function resolveDirectPayMethod(configPayMethod) {
    return resolveDirectPayFields(configPayMethod).payMethod;
  }

  /**
   * PortOne 요청에 병합할 결제수단 필드 묶음. 요청 조립부(셸 _cdRunDirectKrwCheckout · 독립 정적
   * _dpRunDirectKrwCheckout)가 payMethod 하나 대신 이걸 받아 통째로 얹는다.
   *
   * 🔴 상품권은 payMethod 만으로 부족하다 — PortOne V2 가 giftCertificate.giftCertificateType 을
   * 요구하고, 없으면 **결제창을 그리기 전에** 거절해 "그 카드만 창이 안 뜬다"가 된다. 그래서 표에
   * 상품권 항목을 늘릴 때 giftCertificateType 을 빠뜨리지 못하도록 verify:checkout-pass-card ⑬ 이
   * 활성 카드를 전수 순회해 이 함수의 반환을 확인한다.
   */
  function resolveDirectPayFields(configPayMethod) {
    var picked = peekSelectedDirectPayMethod();
    var entry = picked ? DIRECT_PAY_METHODS[picked] : null;
    if (entry) {
      var fields = { payMethod: text(entry.payMethod).toUpperCase() || DEFAULT_DIRECT_PAY_METHOD };
      if (entry.giftCertificateType) fields.giftCertificate = { giftCertificateType: entry.giftCertificateType };
      // 🔴 값이 아니라 서버 config 의 **필드 이름**이다. 조립부가 config[channelKeyName] 로 꺼내고,
      // 비어 있으면 config.channelKey 로 폴백하지 말고 던져야 한다 — 폴백하면 "카카오페이를 눌렀는데
      // 이니시스 카드창"이 뜬다(giftCertificateType 누락과 같은 실패 모드).
      if (entry.channelKeyName) fields.channelKeyName = entry.channelKeyName;
      // 🔴 주문에 기록할 결제수단 코드. 선언하지 않은 카드는 조립부가 지금대로 card_general 을 쓴다 —
      // 이미 살아 있는 수단(카드·계좌이체·상품권)의 기록 값을 이 변경으로 흔들지 않기 위해서다.
      if (entry.orderMethod) fields.orderMethod = entry.orderMethod;
      return fields;
    }
    return { payMethod: text(configPayMethod).toUpperCase() || DEFAULT_DIRECT_PAY_METHOD };
  }

  /**
   * 이용권 상점 진입 URL. plan 프리셋은 /points 가 해당 플랜을 강조만 한다 — 결제 확인 모달을 자동으로
   * 열지 않는다(cdco=1 자동 오픈은 2026-09-03 제거, 사용자 결정: 상점 화면에서 다른 플랜·기간을 먼저
   * 볼 수 있어야 한다).
   */
  function buildPassStoreUrl(options) {
    var opts = options || {};
    var plan = text(opts.plan) || resolveStorePlan(opts.costCoins, opts.currentTier);
    var params = [];
    if (plan) params.push("plan=" + encodeURIComponent(plan));
    params.push("source=" + encodeURIComponent(text(opts.source) || "payment-choice-pass-store"));
    return "/points?" + params.join("&");
  }

  function shouldUseAppStoreEntry() {
    // 🔴 앱 판별 정본은 js/core/app-context.js 하나다. 여기서 자체 판정을 되살리지 말 것 —
    // 예전에는 "가드 설치 여부"만 봐서, 주입이 어긋나면 앱인데도 /points(앱 번들에 없음)로 갔다.
    try {
      var ctx = typeof globalThis !== "undefined" ? globalThis.__cdAppContext : null;
      if (ctx && typeof ctx.isApp === "function") return ctx.isApp();
    } catch (_ctxError) { /* noop */ }

    // 정본 미로딩 폴백. 정본과 같은 신호만 보되 Capacitor 존재 여부로 넓히지 않는다.
    var win = runtimeWindow();
    if (!win) return false;
    try {
      if (win.__cdAppPaymentGuard && win.__cdAppPaymentGuard.installed === true) return true;
      if (text(win.__CODE_DESTINY_RUNTIME_TARGET) === "mobile-app") return true;
      if (typeof document !== "undefined" && document.documentElement
        && text(document.documentElement.getAttribute("data-runtime-target")) === "mobile-app") return true;
      var capacitor = win.Capacitor;
      if (capacitor && typeof capacitor.isNativePlatform === "function" && capacitor.isNativePlatform() === true) return true;
    } catch (_appError) { /* noop */ }
    return false;
  }

  // ── 결제창 단일 인스턴스 락 ────────────────────────────────────────────────────────
  // 🔴 세 렌더러(정적 셸 · React · 독립 정적)가 각자 자기 락만 갖고 있어 서로를 못 봤다. 그래서
  // ① 셸이 12초 붙잡아 둔 handoff 모달 위에 재제안 결제창이 덧붙고(index.html _cdHoldHandoffChoiceModal)
  // ② 독립 정적은 고정 id 를 확인 없이 append 해 같은 id 오버레이가 2개 생기고
  // ③ React 가드는 DOM 결합이라 셸/독립 모달을 아예 못 봤다.
  // 셸에만 있던 싱글턴(__cdDirectPaymentChoiceActive, TTL 120초)을 여기로 올려 정본으로 삼는다.
  // 새 계층을 얹는 게 아니라 흩어진 같은 장치를 한 곳으로 모으는 것이다.
  //
  // 🔴 상태는 모듈 클로저가 아니라 window 에 둔다. 이 파일은 classic script(globalThis.__cdCheckoutEntry)
  // 와 webpack import 두 경로로 로드돼 인스턴스가 둘이므로, 클로저에 두면 React 와 셸이 서로를 못 본다.
  var CHOICE_LOCK_KEY = "__cdPaymentChoiceLock";
  var CHOICE_LOCK_TTL_MS = 120000;
  // 세 렌더러가 붙이는 결제창 노드를 모두 잡는 선택자. 새 렌더러를 만들지 말 것(정본은 셸 인라인).
  var CHOICE_MODAL_SELECTOR = ".cd-direct-payment-modal, [data-cd-react-payment-choice], #cdStandalonePaymentChoice";

  function removeNode(node) {
    try {
      if (node && node.parentNode) node.parentNode.removeChild(node);
    } catch (_removeError) { /* noop */ }
  }

  function nodeAttached(node) {
    try {
      return !!(node && typeof document !== "undefined" && document.body && document.body.contains(node));
    } catch (_attachedError) {
      return false;
    }
  }

  /** 만료됐거나 노드가 사라진 락은 스스로 비운다(형제 단일비행 가드들과 같은 계약). */
  function readChoiceLock() {
    var win = runtimeWindow();
    if (!win) return null;
    var active = win[CHOICE_LOCK_KEY];
    if (!active) return null;
    var expired = Date.now() - Number(active.startedAt || 0) > CHOICE_LOCK_TTL_MS;
    // 노드를 아직 달지 않은 락(획득 직후 ~ appendChild 사이)은 노드 부재로 버리지 않는다.
    var orphaned = active.node && !nodeAttached(active.node);
    if (expired || orphaned) {
      removeNode(active.node);
      win[CHOICE_LOCK_KEY] = null;
      return null;
    }
    return active;
  }

  /**
   * 결제창을 열 권리를 얻는다. 이미 열려 있으면 null 을 돌려주고, 호출부는 기존 모달에 포커스를 주고
   * 'cancel' 을 반환한다(셸이 이미 쓰던 계약 그대로).
   */
  function acquirePaymentChoiceLock(owner) {
    var win = runtimeWindow();
    if (!win) return null;
    if (readChoiceLock()) return null;
    var token = { owner: text(owner) || "anonymous", startedAt: Date.now(), node: null };
    win[CHOICE_LOCK_KEY] = token;
    return token;
  }

  /** 결제창 노드가 실제로 붙은 뒤 락에 연결한다. 스윕이 '살려둘 노드'로 인식하게 하는 지점. */
  function applyPaymentChoiceTheme(node) {
    var win = runtimeWindow();
    if (!node || !win) return;
    if (/^\/(yeongnyangi|checkout)(\/|$)/.test(win.location && win.location.pathname || '')) {
      node.setAttribute('data-yn-night', '');
      var guide = node.querySelector('.cd-direct-payment-guide__pig');
      if (guide) guide.src = '/images/brand/yeongnyangi-meditating-v2.webp';
    }
  }

  function attachPaymentChoiceNode(token, node) {
    var win = runtimeWindow();
    if (!win || !token) return false;
    if (win[CHOICE_LOCK_KEY] !== token) return false;
    token.node = node || null;
    if (node && node.ownerDocument && typeof node.addEventListener === "function") {
      var doc = node.ownerDocument;
      var previousFocus = doc.activeElement;
      var dialog = node.querySelector(".cd-direct-payment-dialog") || node;
      dialog.tabIndex = -1;
      function onChoiceKey(event) {
        if (event.defaultPrevented) return;
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          stepBackOpenPaymentChoice(node);
        } else if (event.key === "Tab") {
          var controls = Array.prototype.filter.call(dialog.querySelectorAll("a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex='0']"), function (item) {
            return item.tabIndex >= 0 && item.getClientRects().length > 0 && !item.closest("[hidden],[inert]");
          });
          var first = controls[0], last = controls[controls.length - 1];
          if (!first) event.preventDefault();
          else if (event.shiftKey && (doc.activeElement === dialog || doc.activeElement === first)) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }
      node.addEventListener("keydown", onChoiceKey);
      Promise.resolve().then(function () {
        if (token.node === node && win[CHOICE_LOCK_KEY] === token && node.isConnected && !node.contains(doc.activeElement)) dialog.focus({ preventScroll: true });
      });
      token.restoreChoiceFocus = function () {
        node.removeEventListener("keydown", onChoiceKey);
        if (previousFocus && previousFocus.isConnected && (doc.activeElement === doc.body || node.contains(doc.activeElement))) previousFocus.focus({ preventScroll: true });
      };
    }
    return true;
  }

  function releasePaymentChoiceLock(token) {
    var win = runtimeWindow();
    if (!win || !token) return false;
    if (win[CHOICE_LOCK_KEY] !== token) return false;
    win[CHOICE_LOCK_KEY] = null;
    if (token.restoreChoiceFocus) token.restoreChoiceFocus();
    return true;
  }

  function getPaymentChoiceLockNode() {
    var active = readChoiceLock();
    return active ? active.node || null : null;
  }

  /**
   * 지금 살아 있는 락이 붙든 노드와 keepNode 를 제외한 결제창 노드를 전부 걷어낸다.
   * 새 결제창을 body 에 붙이기 직전에 호출한다 — 여기가 "옛 결제창이 아래 깔려 있다"를 끝내는 자리다.
   */
  function sweepOrphanChoiceModals(keepNode) {
    if (typeof document === "undefined" || !document.body) return 0;
    var lockNode = getPaymentChoiceLockNode();
    var removed = 0;
    try {
      var nodes = document.querySelectorAll(CHOICE_MODAL_SELECTOR);
      for (var i = 0; i < nodes.length; i += 1) {
        var node = nodes[i];
        if (node === keepNode || node === lockNode) continue;
        removeNode(node);
        removed += 1;
      }
    } catch (_sweepError) { /* noop */ }
    return removed;
  }

  function hasOpenPaymentChoiceModal() {
    if (readChoiceLock()) return true;
    if (typeof document === "undefined") return false;
    try {
      return !!document.querySelector(CHOICE_MODAL_SELECTOR);
    } catch (_queryError) {
      return false;
    }
  }

  /**
   * 뒤로가기 = 결제창의 [뒤로]/[취소]. 2단계(결제수단)가 보이면 1단계로 돌리고, 아니면 취소로 닫는다.
   * 세 렌더러가 같은 마크업 계약([data-choice-step]·[data-pay-step="back"]·[data-mode="cancel"])을 쓰므로
   * 버튼을 눌러 각자의 close 경로를 그대로 탄다. 고른 뒤 잠긴(disabled) 버튼은 누르지 않는다.
   * 결제창이 떠 있었으면 true — 누를 버튼이 잠겨 있어도 이번 뒤로가기는 결제창이 소비한 것이다.
   */
  function stepBackOpenPaymentChoice(root) {
    if (typeof document === "undefined") return false;
    var modal = root || null;
    if (!modal) {
      try {
        var nodes = document.querySelectorAll(CHOICE_MODAL_SELECTOR);
        modal = nodes.length ? nodes[nodes.length - 1] : null;
      } catch (_queryError) {
        modal = null;
      }
    }
    if (!modal || !modal.querySelector) return false;
    var methods = modal.querySelector('[data-choice-step="methods"]');
    var button = methods && !methods.hidden
      ? methods.querySelector('[data-pay-step="back"]')
      : modal.querySelector('[data-mode="cancel"]');
    if (button && !button.disabled) button.click();
    return true;
  }

  function sessionStore() {
    try {
      if (typeof sessionStorage === "undefined" || !sessionStorage) return null;
      return sessionStorage;
    } catch (_sessionError) {
      return null;
    }
  }

  function localStore() {
    try {
      if (typeof localStorage === "undefined" || !localStorage) return null;
      return localStorage;
    } catch (_localError) {
      return null;
    }
  }

  /* ── PG 리다이렉트 복귀 티켓 ───────────────────────────────────────────────
     모바일은 PortOne 이 상위 프레임을 리다이렉트해 requestPayment 프로미스가 페이지와 함께 죽는다.
     그래서 확정은 "복귀한 문서가 티켓을 읽어 스스로 재개"하는 것 하나에 달려 있다.

     🔴 저장은 **localStorage** 다. 예전에는 셸·destiny-profile 이 각자 sessionStorage 에 썼는데,
     카카오페이처럼 다른 앱으로 이탈했다 돌아오는 수단은 안드로이드가 **새 탭으로 복귀**시키는 일이
     흔하고 그러면 sessionStorage 가 통째로 비어 티켓이 사라진다 — 결제는 승인됐는데 화면은 아무
     것도 안 하는 상태가 정확히 이것이다(재조정 크론이 최대 20분 뒤에야 정산한다).
     읽기는 localStorage → sessionStorage 순으로 폴백한다: 배포 시점에 구 코드가 sessionStorage 에
     남긴 티켓으로 결제 중인 사용자가 있다. */
  // HTTP success is not a completed grant. All browser return paths share this predicate.
  function isPaymentConfirmationPending(result) {
    var response = result || {};
    var payload = response.payload || {};
    var data = payload.data && typeof payload.data === 'object' ? payload.data : {};
    var pending = function (value) {
      var code = text(value.code || (value.error && value.error.code)).toUpperCase();
      return code === 'GRANT_PENDING' || code === 'PENDING_CONFIRMATION' || value.recoveryRequired === true;
    };
    return Number(response.status) === 202 || pending(payload) || pending(data);
  }

  var DIRECT_RESUME_KEY = "cd_direct_payment_resume";
  var DIRECT_RESUME_TTL_MS = 30 * 60 * 1000;

  function saveDirectPaymentResumeTicket(ticket) {
    var store = localStore() || sessionStore();
    if (!store || !ticket) return false;
    try {
      var serialized = JSON.stringify({
        at: Number(ticket.at) || Date.now(),
        merchantUid: text(ticket.merchantUid),
        paymentMethod: text(ticket.paymentMethod || (ticket.confirmBody && ticket.confirmBody.paymentMethod)),
        confirmBody: ticket.confirmBody || null,
        // 복귀한 문서가 "무엇을 다시 열어야 하는지" — 없으면 종전대로 완료 안내까지만 한다.
        resume: sanitizePaidResumeDescriptor(ticket.resume),
      });
      // 주문별 키가 정본이다. 단일 키는 이미 결제 중인 이전 클라이언트 호환용이다.
      store.setItem(DIRECT_RESUME_KEY + ':' + text(ticket.merchantUid), serialized);
      store.setItem(DIRECT_RESUME_KEY, serialized);
      return true;
    } catch (_writeError) {
      return false;
    }
  }

  /** TTL 이 지난 티켓은 없는 것으로 본다(회수까지 하지는 않는다 — 회수는 확정·실패가 결정한다). */
  function readDirectPaymentResumeTicket(paymentId) {
    var stores = [localStore(), sessionStore()];
    for (var i = 0; i < stores.length; i += 1) {
      if (!stores[i]) continue;
      var raw = "";
      try {
        raw = String((paymentId && stores[i].getItem(DIRECT_RESUME_KEY + ':' + text(paymentId))) || stores[i].getItem(DIRECT_RESUME_KEY) || "");
      } catch (_readError) { continue; }
      if (!raw) continue;
      var parsed = null;
      try { parsed = JSON.parse(raw); } catch (_parseError) { continue; }
      if (!parsed || typeof parsed !== "object") continue;
      if (paymentId && text(parsed.merchantUid) !== text(paymentId)) continue;
      if (Date.now() - (Number(parsed.at) || 0) > DIRECT_RESUME_TTL_MS) continue;
      return parsed;
    }
    return null;
  }

  /** 두 저장소를 모두 지운다 — 한쪽만 지우면 구 티켓이 남아 죽은 결제를 다시 확정하려 든다. */
  function clearDirectPaymentResumeTicket(paymentId) {
    var stores = [localStore(), sessionStore()];
    for (var i = 0; i < stores.length; i += 1) {
      if (!stores[i]) continue;
      try {
        var legacy = JSON.parse(stores[i].getItem(DIRECT_RESUME_KEY) || 'null');
        var target = text(paymentId || (legacy && legacy.merchantUid));
        if (target) stores[i].removeItem(DIRECT_RESUME_KEY + ':' + target);
        if (!paymentId || (legacy && text(legacy.merchantUid) === text(paymentId))) stores[i].removeItem(DIRECT_RESUME_KEY);
      } catch (_clearError) { /* 지우기 실패는 삼킨다 */ }
    }
  }

  /* ── 재개 서술자 ─────────────────────────────────────────────────────────
     결제 전 화면 상태를 **직렬화 가능한 값**으로만 적어 둔 쪽지다. 복귀한 문서는 새 문서라
     클로저·DOM·모듈 인스턴스가 전부 사라져 있으므로, 콜백을 저장할 수는 없고 "어떤 종류의 재개를,
     어떤 딥링크에서, 어떤 인자로" 만 남긴다. 실제 동작은 그 기능 파일이 registerPaidResumeHandler
     로 등록한 핸들러가 한다.

     🔴 함수·DOM 노드는 담지 않는다 — JSON.stringify 가 조용히 버리거나 통째로 던져서 티켓 자체가
     저장되지 않는다(그러면 결제 확정도 못 한다). args 는 원시값만 통과시킨다. */
  function sanitizePaidResumeDescriptor(input) {
    if (!input || typeof input !== "object") return null;
    var kind = text(input.kind);
    if (!kind) return null;
    var args = {};
    var source = input.args && typeof input.args === "object" ? input.args : {};
    var keys = Object.keys(source);
    for (var i = 0; i < keys.length; i += 1) {
      var value = source[keys[i]];
      var type = typeof value;
      if (value === null || type === "string" || type === "boolean") args[keys[i]] = value;
      else if (type === "number" && isFinite(value)) args[keys[i]] = value;
    }
    var locale = text(input.locale);
    if (!locale) {
      var win = runtimeWindow();
      try { locale = win && typeof win.cdGetCurrentLanguage === "function" ? text(win.cdGetCurrentLanguage()) : ""; } catch (_) {}
    }
    var descriptor = { kind: kind, action: text(input.action), args: args };
    if (DISPLAY_LOCALE_BY_LANG[locale]) descriptor.locale = locale;
    return descriptor;
  }

  /* ── 재개 핸들러 레지스트리 ────────────────────────────────────────────────
     🔴 상태는 window 에 둔다(가용성 맵과 같은 이유 — 인스턴스가 둘이다). 기능 파일은 자기 스크립트가
     로드될 때 등록하고, 복귀 처리는 destiny-profile 이 한다. 이 둘이 다른 모듈 인스턴스를 봐도
     같은 레지스트리에 닿아야 한다. */
  var RESUME_HANDLER_KEY = "__cdPaidResumeHandlers";

  /** @returns {boolean} 등록 성공 여부. 같은 kind 를 다시 등록하면 마지막 것이 이긴다(스크립트 재주입). */
  function registerPaidResumeHandler(kind, handler) {
    var win = runtimeWindow();
    var key = text(kind);
    if (!win || !key || typeof handler !== "function") return false;
    var registry = win[RESUME_HANDLER_KEY];
    if (!registry || typeof registry !== "object") registry = {};
    registry[key] = handler;
    win[RESUME_HANDLER_KEY] = registry;
    return true;
  }

  // Unmount cleanup must not remove a newer screen's handler for the same kind.
  function unregisterPaidResumeHandler(kind, handler) {
    var win = runtimeWindow();
    var registry = win && win[RESUME_HANDLER_KEY];
    var key = text(kind);
    if (!registry || registry[key] !== handler) return false;
    delete registry[key];
    return true;
  }

  /**
   * 서술자에 맞는 핸들러를 실행한다.
   *
   * 🔴 **핸들러가 없거나 실패하면 false 를 돌려준다** — 호출부는 그때 "지금 열기" 카드를 그려
   * 사용자가 직접 열게 한다. 여기서 던지면 결제 확정 뒤 처리가 통째로 멈춰 영수증도 안 남는다.
   *
   * @returns {Promise<boolean>} 재개가 실제로 일어났는지.
   */
  var RESUME_HANDLER_WAIT_MS = 8000;
  var RESUME_HANDLER_POLL_MS = 200;

  function readPaidResumeHandler(kind) {
    var win = runtimeWindow();
    var registry = win ? win[RESUME_HANDLER_KEY] : null;
    var handler = registry && typeof registry === "object" ? registry[kind] : null;
    return typeof handler === "function" ? handler : null;
  }

  /* 서술자의 딥링크로 그 기능의 표면을 연다. 🔴 앵커 타일(`<a href>`)을 그냥 click 하면 기본 이동이
     살아나 페이지가 통째로 바뀌고 재개가 사라진다 — 셸의 액션 디스패처가 있으면 그쪽을 먼저 쓴다. */
  function openPaidResumeSurface(action) {
    var win = runtimeWindow();
    var name = text(action);
    if (!win || !name || typeof document === "undefined") return false;
    var node = null;
    try { node = document.querySelector('[data-action="' + name.replace(/"/g, '\\"') + '"]'); } catch (_resumeNodeError) { node = null; }
    if (!node) return false;
    try {
      if (typeof win.__cdInvokeAction === "function") { win.__cdInvokeAction(name, node, null); return true; }
    } catch (_resumeInvokeError) { /* 아래 click 폴백 */ }
    try {
      if (typeof node.click === "function") { node.click(); return true; }
    } catch (_resumeClickError) { /* noop */ }
    return false;
  }

  function waitForPaidResumeHandler(kind, limitMs) {
    return new Promise(function (resolve) {
      var win = runtimeWindow();
      var deadline = Date.now() + limitMs;
      // 🔴 win.setTimeout 을 변수에 떼어내 호출하면 브라우저가 Illegal invocation 을 던진다 — win 을 통해 부른다.
      var canSchedule = !!(win && typeof win.setTimeout === "function");
      (function poll() {
        var handler = readPaidResumeHandler(kind);
        if (handler) { resolve(handler); return; }
        if (!canSchedule || Date.now() >= deadline) { resolve(null); return; }
        win.setTimeout(poll, RESUME_HANDLER_POLL_MS);
      })();
    });
  }

  function invokePaidResumeHandler(handler, resume, grant) {
    var result;
    try {
      var win = runtimeWindow();
      // Restore the existing locale sources before the first resumed request.
      // Locale is display context only; the grant and operation key stay intact.
      if (win && resume.locale) {
        if (win.__cdNativeLangBound && typeof win.changeLanguage === "function") {
          // 🔴 changeLanguage 를 부르지 않는다. 사용자 언어 전환용이라 홈에서는 문서를 다시 연다 —
          // 재개가 끊겨 티켓이 남고 다음 문서가 같은 일을 반복한다("10분째 새로고침", 2026-11-05).
          var currentLocale = typeof win.cdGetCurrentLanguage === "function" ? win.cdGetCurrentLanguage() : "";
          if (currentLocale !== resume.locale) {
            win.dispatchEvent(new CustomEvent("cd:locale-ready", { detail: { lang: resume.locale, source: "paid-resume" } }));
          }
        } else if (win.history && win.location) {
          var url = new URL(win.location.href);
          url.searchParams.set("lang", resume.locale);
          win.history.replaceState(win.history.state, "", url.toString());
          win.dispatchEvent(new CustomEvent("cd:locale-ready", { detail: { lang: resume.locale } }));
        }
      }
      result = handler(resume, grant);
    } catch (_handlerError) {
      return Promise.resolve(false);
    }
    return Promise.resolve(result).then(
      function (value) { return value !== false; },
      function () { return false; }
    );
  }

  /* ── 재개 시점의 결제 증빙 ──────────────────────────────────────────────────
     인페이지 경로의 핸들러는 onGranted(gateResult) 로 **서버 응답 그대로**를 받아, 그것을 결제 증빙으로
     다시 서버에 싣는다(AI 상담 프롬프트·인연 레이더 아카이브 쓰기가 그 유형이다). 리다이렉트 복귀는 그
     응답이 죽은 문서에서 왔으므로, 증빙을 넘기지 않으면 핸들러가 빈손으로 요청해 **402 가 난다** —
     화면은 열렸는데 서버 기록이 없어 다음에 또 결제되는 상태가 정확히 이것이다.

     🔴 영수증→증빙 변환은 여기 하나다. 기능 파일이 영수증을 직접 읽어 조립하면 같은 로직이 둘로 갈린다
     (원칙 6). 🔴 peek 이라 **소비하지 않는다** — 소비 시점은 재개 성공 판정 뒤(호출부)로 그대로 둔다.
     requestId 가 비면 merchantUid 로 대신한다: 서버가 결제 문서를 찾을 때 requestId|idempotencyKey|
     merchantUid|impUid 를 함께 보므로(worker/lib/nakshatra-paid-access.js findPaidPayment) 둘 중
     하나만 있어도 증빙이 성립한다. */
  function buildPaidResumeGrant(proof) {
    var input = proof && typeof proof === "object" ? proof : null;
    if (!input) return null;
    var featureKey = text(input.featureKey);
    var contentKey = text(input.contentKey);
    var profileId = text(input.profileId);
    var requestId = text(input.requestId);
    var merchantUid = text(input.merchantUid);
    if (featureKey && (!requestId || !merchantUid)) {
      var receipt = peekPaidGrantReceipt({ featureKey: featureKey, contentKey: contentKey, profileId: profileId });
      if (receipt) {
        if (!requestId) requestId = text(receipt.requestId);
        if (!merchantUid) merchantUid = text(receipt.merchantUid);
      }
    }
    if (!requestId) requestId = merchantUid;
    if (!requestId && !featureKey) return null;
    return {
      ok: true,
      source: "redirect-resume",
      featureKey: featureKey,
      contentKey: contentKey,
      profileId: profileId,
      requestId: requestId,
      merchantUid: merchantUid,
      /* 서버 확정 응답 그대로. 인페이지 gateResult 와 **같은 자리**에 accessGrant·consume 이 들어 있어
         기능 파일의 기존 증빙 조립기(syPastLifeGateEvidence 등)가 고칠 것 없이 그대로 읽는다. */
      payload: input.payload && typeof input.payload === "object" ? input.payload : null,
    };
  }

  function runPaidResumeOnce(descriptor, proof) {
    var win = runtimeWindow();
    var resume = sanitizePaidResumeDescriptor(descriptor);
    if (!win || !resume) return Promise.resolve(false);
    /* 🔴 증빙은 핸들러를 **기다리기 전에** 한 번만 만든다 — 아래 8초 폴링 사이에 같은 기능을 다시 눌러
       영수증이 소비되면, 늦게 등록된 핸들러가 빈손으로 열린다. */
    var grant = buildPaidResumeGrant(proof);
    var handler = readPaidResumeHandler(resume.kind);
    if (handler) return invokePaidResumeHandler(handler, resume, grant);
    /* 🔴 핸들러가 없다 ≠ 이 기능이 재개를 지원하지 않는다. 기능 스크립트가 지연 로드라 아직 안 온
       것뿐이다(숙요 엔진은 숙요 모달을 열 때 로드된다 — index-inline-runtime 의 엔진 체인).
       그래서 딥링크로 그 표면을 열어 스크립트를 불러오고, 등록될 때까지 상한을 두고 기다린다.
       열 곳이 없거나 기다려도 안 오면 false — 호출부가 '지금 열기' 카드를 그린다. */
    openPaidResumeSurface(resume.action);
    return waitForPaidResumeHandler(resume.kind, RESUME_HANDLER_WAIT_MS).then(function (lateHandler) {
      if (!lateHandler) return false;
      return invokePaidResumeHandler(lateHandler, resume, grant);
    });
  }

  // classic script와 React import가 같은 실행을 합류한다. 실패는 동일 증빙으로
  // 재시도할 수 있다. 서버의 소비/결과 멱등성은 이 문서 내 락과 별도로 필요하다.
  function runPaidResume(descriptor, proof) {
    var win = runtimeWindow();
    var resume = sanitizePaidResumeDescriptor(descriptor);
    if (!win || !resume) return Promise.resolve(false);
    var grant = buildPaidResumeGrant(proof);
    var operation = text(grant && (grant.merchantUid || grant.requestId));
    if (!operation) return runPaidResumeOnce(resume, proof);
    var key = JSON.stringify([operation, resume.kind]);
    var runs = win.__cdPaidResumeRuns || (win.__cdPaidResumeRuns = Object.create(null));
    if (runs[key]) return runs[key];
    // microtask에서 시작하여 동기 핸들러 재진입에도 먼저 락이 보이게 한다.
    runs[key] = Promise.resolve().then(function () {
      return runPaidResumeOnce(resume, proof);
    }).then(function (opened) {
      if (!opened) delete runs[key];
      return opened;
    }, function () {
      delete runs[key];
      return false;
    });
    return runs[key];
  }

  /* ── 유료 개방 영수증 ──────────────────────────────────────────────────────
     "이 기능은 방금 돈을 냈다"는 로컬 증거다. 리다이렉트로 돌아온 사용자가 재개에 실패해 기능을 다시
     누를 때 **또 결제되는 것**을 막는다 — 회당 결제 키(compat-sukuyo-compatibility 등)는 서버 보유
     목록에 남지 않으므로(worker/lib/access-state.js 가 회당 키를 걸러낸다) 서버에 물어봐도 "없음"이다.

     🔴 이것은 **로컬 스냅샷**이지 이용권 판정이 아니다. 게이트 진입에서 서버 왕복 없이 통과시키는
     용도로만 쓴다(게이팅 절대 순서 1). 여기에 서버 조회를 붙이지 말 것.
     🔴 **소비는 1회**다. 회당 결제가 영구 무료가 되면 안 된다. */
  var GRANT_RECEIPT_KEY = "cd_paid_grant_receipt";
  var GRANT_RECEIPT_TTL_MS = 24 * 60 * 60 * 1000;
  var GRANT_RECEIPT_MAX = 20;

  function readGrantReceipts() {
    var stores = [localStore(), sessionStore()];
    for (var i = 0; i < stores.length; i += 1) {
      if (!stores[i]) continue;
      var raw = "";
      try { raw = String(stores[i].getItem(GRANT_RECEIPT_KEY) || ""); } catch (_readError) { continue; }
      if (!raw) continue;
      var parsed = null;
      try { parsed = JSON.parse(raw); } catch (_parseError) { continue; }
      if (!Array.isArray(parsed)) continue;
      var now = Date.now();
      var live = parsed.filter(function (item) {
        return item && typeof item === "object" && now - (Number(item.at) || 0) <= GRANT_RECEIPT_TTL_MS;
      });
      if (live.length) return { store: stores[i], list: live };
    }
    return { store: localStore() || sessionStore(), list: [] };
  }

  function writeGrantReceipts(store, list) {
    if (!store) return false;
    try {
      if (!list.length) store.removeItem(GRANT_RECEIPT_KEY);
      else store.setItem(GRANT_RECEIPT_KEY, JSON.stringify(list.slice(-GRANT_RECEIPT_MAX)));
      return true;
    } catch (_writeError) {
      return false;
    }
  }

  /** 매칭은 featureKey|contentKey|profileId 3중 일치다 — 느슨하면 결제 안 한 기능이 열린다. */
  function grantReceiptMatches(item, query) {
    return text(item.featureKey) === text(query.featureKey)
      && text(item.contentKey) === text(query.contentKey)
      && text(item.profileId) === text(query.profileId);
  }

  /** 확정된 결제 하나를 영수증으로 남긴다. 같은 3중 키의 옛 영수증은 대체한다. */
  function savePaidGrantReceipt(receipt) {
    var input = receipt || {};
    if (!text(input.featureKey)) return false;
    var record = {
      featureKey: text(input.featureKey),
      contentKey: text(input.contentKey),
      profileId: text(input.profileId),
      requestId: text(input.requestId),
      merchantUid: text(input.merchantUid),
      at: Number(input.at) || Date.now(),
    };
    var current = readGrantReceipts();
    var next = current.list.filter(function (item) { return !grantReceiptMatches(item, record); });
    next.push(record);
    return writeGrantReceipts(current.store, next);
  }

  /** 있는지만 본다(소비하지 않는다). 안내 문구를 그릴 때 쓴다. */
  function peekPaidGrantReceipt(query) {
    var input = query || {};
    if (!text(input.featureKey)) return null;
    var list = readGrantReceipts().list;
    for (var i = list.length - 1; i >= 0; i -= 1) {
      if (grantReceiptMatches(list[i], input)) return list[i];
    }
    return null;
  }

  /** 있으면 돌려주고 **지운다**. 게이트 진입에서 딱 한 번 무료 통과시키는 지점이다. */
  function consumePaidGrantReceipt(query) {
    var input = query || {};
    if (!text(input.featureKey)) return null;
    var current = readGrantReceipts();
    var hit = null;
    var next = [];
    for (var i = 0; i < current.list.length; i += 1) {
      if (!hit && grantReceiptMatches(current.list[i], input)) { hit = current.list[i]; continue; }
      next.push(current.list[i]);
    }
    if (!hit) return null;
    writeGrantReceipts(current.store, next);
    return hit;
  }

  /** 이용권을 사러 떠나기 직전에 남기는 복귀 지점. 이동 전에 호출한다.
   *
   *  🔴 저장은 **localStorage** 다(위 단건 재개 티켓과 같은 이유). 이용권 결제도 카카오페이처럼
   *  다른 앱으로 이탈했다 돌아오는 수단은 **새 탭으로 복귀**하는 일이 흔해, sessionStorage 에만 두면
   *  /points 에 돌아와도 복귀 지점이 사라져 원래 화면으로 못 돌아간다(pending 주문은 localStorage 라
   *  살아 있어 결제는 확정되는데 사용자는 /points 에 머무는 상태가 정확히 이것이다). */
  function buildPaidResumeContext(options) {
    var opts = options || {};
    var resume = sanitizePaidResumeDescriptor(opts.resume);
    var win = runtimeWindow();
    if (!resume || !win || !win.location) return null;
    var gate = {};
    ['featureKey', 'productId', 'categoryKey', 'subFeatureKey', 'contentKey', 'profileId', 'selectedProfileId', 'requestId', 'reason', 'coinPrice', 'cost', 'mode', 'reportMode', 'reportType'].forEach(function (key) {
      var value = opts[key];
      if (typeof value === 'string' || (typeof value === 'number' && isFinite(value))) gate[key] = value;
    });
    gate.requestId = text(gate.requestId || resume.args.requestId || resume.args.idempotencyKey || resume.args.attemptId)
      || ('resume-' + mintPaymentAttemptScope());
    return { version: 1, originPath: win.location.pathname + win.location.search + win.location.hash, resume: resume, gate: gate };
  }

  function rememberCheckoutReturn(options) {
    var store = localStore() || sessionStore();
    if (!store) return false;
    var opts = options || {};
    var url = text(opts.url);
    if (!url) return false;
    try {
      store.setItem(RETURN_KEY, JSON.stringify({
        url: url,
        label: text(opts.label),
        featureKey: text(opts.featureKey),
        paidResume: opts.paidResume || null,
        savedAt: Date.now(),
      }));
      return true;
    } catch (_writeError) {
      return false;
    }
  }

  /**
   * 복귀 지점을 읽고 **즉시 지운다**. 지우고 나서 이동해야 목적지에서 같은 지점을 다시 읽어
   * 왕복하는 루프가 생기지 않는다.
   */
  function consumeCheckoutReturn(keep) {
    // localStorage → sessionStorage 순으로 읽고 **둘 다 지운다** — 배포 시점에 구 코드가 sessionStorage 에
    // 남긴 복귀 지점으로 결제 중인 사용자가 있고, 한쪽만 지우면 그 티켓이 다음 결제 때 되살아난다.
    var stores = [localStore(), sessionStore()];
    var raw = null;
    for (var i = 0; i < stores.length; i += 1) {
      if (!stores[i]) continue;
      try {
        var candidate = stores[i].getItem(RETURN_KEY);
        if (!keep) stores[i].removeItem(RETURN_KEY);
        if (raw == null && candidate) raw = candidate;
      } catch (_readError) { /* 한 저장소가 막혀도 다른 쪽은 읽는다 */ }
    }
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || !text(parsed.url)) return null;
      var age = Date.now() - Number(parsed.savedAt || 0);
      if (!(age >= 0) || age > RETURN_TTL_MS) return null;
      var returnPoint = { url: text(parsed.url), label: text(parsed.label), featureKey: text(parsed.featureKey) };
      if (parsed.paidResume) returnPoint.paidResume = parsed.paidResume;
      return returnPoint;
    } catch (_parseError) {
      return null;
    }
  }

  function funnelEndpoint() {
    var win = runtimeWindow();
    var base = "";
    try {
      base = text(win && win.__CD_API_BASE_URL);
    } catch (_baseError) { /* noop */ }
    return (base ? base.replace(/\/+$/, "") : "") + FUNNEL_PATH;
  }

  /**
   * 결제 퍼널 계측. 개인식별자는 보내지 않는다(userId·프로필·생년 정보 없음).
   * 🔴 결제 경로에서 불리므로 어떤 실패도 밖으로 새면 안 된다 — 전 구간 try/catch, 응답도 보지 않는다.
   *
   * 🔴 반드시 application/json 으로 보낸다. /api/billing/* 은 enforceSensitiveEndpointSecurity 의
   * requireJson 가드가 걸려 있어 다른 content-type 은 400(INVALID_CONTENT_TYPE)일 뿐 아니라
   * **addAbuseScore 까지 올린다** — 즉 계측 요청이 공격 트래픽으로 집계돼 실제 사용자가 차단될 수 있다.
   * (첫 배포에서 sendBeacon 의 text/plain 으로 나가 전 이벤트가 400 을 맞았다.)
   *
   * sendBeacon 대신 keepalive fetch 를 쓴다 — 화면 전환·언로드에서 살아남는 보장은 같으면서,
   * 교차 출처(앱 런타임의 __CD_API_BASE_URL)에서 프리플라이트가 필요할 때도 정상 동작한다.
   * sendBeacon 은 프리플라이트를 못 해 그 경우 조용히 유실된다. 본문은 200바이트 남짓이라
   * keepalive 의 64KB 상한과 무관하다.
   */
  function trackCheckoutEvent(name, payload) {
    try {
      var eventName = text(name);
      if (!FUNNEL_EVENTS[eventName]) return false;
      if (typeof fetch !== "function") return false;
      var body = JSON.stringify({
        name: eventName,
        featureKey: text(payload && payload.featureKey),
        option: text(payload && payload.option),
        renderer: text(payload && payload.renderer),
        coinPrice: Math.max(0, Math.floor(Number((payload && payload.coinPrice) || 0))),
        hasPassHint: text(payload && payload.hasPassHint),
        dwellMs: Math.max(0, Math.floor(Number((payload && payload.dwellMs) || 0))),
        // 클릭→PG창 단계 소요. "checkout=812ms sdk=3ms config=0ms customer=0ms" 형태의 짧은 문자열이고
        // 개인식별자가 없다(이 채널의 계약 그대로). 총합은 dwellMs 로 따로 싣는다.
        steps: text(payload && payload.steps).slice(0, 120),
        runtime: shouldUseAppStoreEntry() ? "app" : "web",
      });
      // 같은 이벤트를 GA4 로도 흘려보낸다. 1st-party 적재(위 fetch)는 읽는 경로가 아직 없어
      // 퍼널을 눈으로 볼 수 없었다. cdTrack 은 측정 ID 가 없으면 no-op 이고 내부에서 삼킨다.
      var trackWin = runtimeWindow();
      if (trackWin && typeof trackWin.cdTrack === "function") {
        trackWin.cdTrack(eventName, {
          feature_key: text(payload && payload.featureKey),
          option: text(payload && payload.option),
          coin_price: Math.max(0, Math.floor(Number((payload && payload.coinPrice) || 0))),
        });
      }
      void fetch(funnelEndpoint(), {
        method: "POST",
        body: body,
        keepalive: true,
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
      }).catch(function () { /* 계측 실패는 삼킨다 */ });
      return true;
    } catch (_trackError) {
      return false;
    }
  }

  function paypalUsdHint() {
    return checkoutText("payment.paypal.usdHint", "해외 결제 · 결제 전 USD 금액 확인");
  }

  // SPB is an embedded UI. Its callback only starts the existing server confirmation.
  // Closing also confirms the same order: an approval can still arrive asynchronously.
  function requestPaypalPayment(request, charge) {
    var win = runtimeWindow();
    var doc = win && win.document;
    if (!doc || !win.PortOne || typeof win.PortOne.loadPaymentUI !== "function") {
      return Promise.reject(new Error("PayPal SDK is unavailable."));
    }
    if (!charge || charge.currency !== "USD" || !Number.isSafeInteger(charge.totalAmount)
        || charge.totalAmount <= 0 || Number(charge.priceKRW) !== Number(request.totalAmount)
        || !request.channelKey || !(request.customer && (request.customer.customerId || request.customer.email)) || shouldUseAppStoreEntry()) {
      return Promise.reject(new Error("PayPal order is unavailable."));
    }
    if (doc.getElementById("cdPaypalCheckout")) return Promise.reject(new Error("PayPal checkout is already open."));
    if (!doc.getElementById("cdPaypalCheckoutStyle")) {
      var style = doc.createElement("style");
      style.id = "cdPaypalCheckoutStyle";
      style.textContent = PAYMENT_CHOICE_CSS_RULES.join("\n");
      doc.head.appendChild(style);
    }
    var previousFocus = doc.activeElement;
    var modal = doc.createElement("div");
    modal.id = "cdPaypalCheckout";
    modal.className = "cd-direct-payment-modal is-open";
    var dialog = doc.createElement("div");
    dialog.className = "cd-direct-payment-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "cdPaypalAmount");
    dialog.style.paddingTop = "24px";
    var title = doc.createElement("h2");
    title.id = "cdPaypalAmount";
    title.className = "cd-direct-payment-title";
    title.textContent = "PayPal · " + new Intl.NumberFormat(displayLocale(), { style: "currency", currency: "USD" }).format(charge.totalAmount / 100) + " USD";
    var name = doc.createElement("p");
    name.className = "cd-direct-payment-sub";
    name.textContent = text(request.orderName);
    var notice = doc.createElement("p");
    notice.className = "cd-direct-payment-note";
    notice.textContent = checkoutText("payment.paypal.rateNotice", "기존 원화 가격을 환산한 결제 금액입니다. 환율 기준일: {date} (ECB).", { date: charge.rateDate });
    var container = doc.createElement("div");
    container.className = "portone-ui-container";
    container.style.minHeight = "48px";
    var close = doc.createElement("button");
    close.type = "button";
    close.className = "cd-direct-payment-method-back";
    close.style.minHeight = "44px";
    close.style.marginTop = "12px";
    close.textContent = checkoutText("payment.paypal.close", "닫고 결제 상태 확인");
    dialog.appendChild(title);
    dialog.appendChild(name);
    dialog.appendChild(notice);
    // Keep the selected language's terms, refund policy and support reachable
    // while the embedded provider UI is open, without navigating this order away.
    var policies = doc.createElement("div");
    policies.innerHTML = buildPaymentPolicyLinksHtml({ escape: function (value) {
      var node = doc.createElement("span");
      node.textContent = String(value);
      return node.innerHTML.replace(/"/g, "&quot;");
    } });
    dialog.appendChild(policies);
    dialog.appendChild(container);
    dialog.appendChild(close);
    modal.appendChild(dialog);
    doc.body.appendChild(modal);
    close.focus();
    var data = Object.assign({}, request, { uiType: "PAYPAL_SPB", currency: "USD", totalAmount: charge.totalAmount,
      products: [{ id: text(request.paymentId), name: text(request.orderName), amount: charge.totalAmount, quantity: 1, type: "DIGITAL" }] });
    delete data.payMethod;
    delete data.windowType;
    delete data.giftCertificate;
    // Digital-goods STC uses the same buyer identifiers already sent to PayPal.
    // Do not infer a country, split a name, or reuse the domestic PG bypass.
    var additionalData = [];
    if (request.customer.customerId) additionalData.push({ key: "sender_account_id", value: String(request.customer.customerId) });
    if (request.customer.email) additionalData.push({ key: "sender_email", value: String(request.customer.email) });
    data.bypass = { paypal_v2: { additional_data: additionalData } };
    return new Promise(function (resolve, reject) {
      var settled = false;
      function finish(response, error) {
        if (settled) return;
        settled = true;
        doc.removeEventListener("keydown", onKey);
        modal.remove();
        if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === "function") previousFocus.focus();
        if (error) reject(error); else resolve(response);
      }
      function checkStatus() { finish({ paymentId: request.paymentId }); }
      function onKey(event) {
        if (event.key === "Escape") { event.preventDefault(); checkStatus(); }
        if (event.key === "Tab") {
          var controls = Array.prototype.slice.call(dialog.querySelectorAll('button,iframe,a[href],[tabindex="0"]'));
          var first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }
      close.addEventListener("click", checkStatus);
      doc.addEventListener("keydown", onKey);
      Promise.resolve().then(function () {
        if (settled) return;
        return win.PortOne.loadPaymentUI(data, {
          onPaymentSuccess: function (response) { finish(response); },
          onPaymentFail: function (response) { finish(response); },
        });
      }).then(function (result) {
        if (result && result.code) finish(result);
      }).catch(function (error) { finish(null, error); });
    });
  }

  // Called only after server confirmation. The PG popup callback is not purchase evidence.
  // Bounded, minimal in-memory receipts survive delayed analytics initialization.
  function trackConfirmedPurchase(payload) {
    try {
      var win = typeof window !== 'undefined' ? window : null;
      if (!win || !payload || payload.ok === false) return false;
      if (typeof win.cdTrackConfirmedPurchase === 'function' && win.cdTrackConfirmedPurchase !== trackConfirmedPurchase) return win.cdTrackConfirmedPurchase(payload);
      var payment = payload.payment || payload.order;
      if (!payment || payment.analyticsChannel !== 'LIVE' || !/^(paid|success|fulfilled)$/i.test(payment.status || '')) return false;
      var id = String(payment.merchantUid || payment.orderId || '');
      var amount = Number(payment.paymentAmount == null ? payment.amountKRW : payment.paymentAmount);
      if (!/^[a-zA-Z0-9_-]{1,160}$/.test(id) || !Number.isSafeInteger(amount) || amount <= 0) return false;
      var item = String(payload.featureKey || (payload.accessGrant && payload.accessGrant.featureKey) || payment.featureKey || payment.productId || 'fortune');
      var receipt = {ok:true,code:payload.code,activationPending:payload.activationPending === true,recoveryRequired:payload.recoveryRequired === true,
        featureKey:/^[a-zA-Z0-9_-]{1,100}$/.test(item) ? item : 'fortune',
        payment:{merchantUid:id,paymentAmount:amount,status:'paid',analyticsChannel:'LIVE',entitlementGranted:payment.entitlementGranted}};
      var queue = win.__cdPendingConfirmedPurchases || (win.__cdPendingConfirmedPurchases = []);
      var index = queue.findIndex(function (entry) { return entry.payment.merchantUid === id; });
      if (index >= 0) {
        if (!receipt.recoveryRequired && !receipt.activationPending && !/^(GRANT_PENDING|PENDING_CONFIRMATION)$/i.test(receipt.code || '')) queue[index] = receipt;
      } else if (queue.length < 32) queue.push(receipt);
      return false;
    } catch (_) { return false; }
  }

  return {
    VERSION: 1,
    trackConfirmedPurchase: trackConfirmedPurchase,
    requestPaypalPayment: requestPaypalPayment,
    buildPaidResumeContext: buildPaidResumeContext,
    peekCheckoutReturn: function () { return consumeCheckoutReturn(true); },
    RETURN_KEY: RETURN_KEY,
    RETURN_TTL_MS: RETURN_TTL_MS,
    FUNNEL_PATH: FUNNEL_PATH,
    PASS_STORE_PLAN_ORDER: PASS_STORE_PLAN_ORDER,
    PAYMENT_CHOICE_CSS_RULES: PAYMENT_CHOICE_CSS_RULES,
    CHOICE_MODAL_SELECTOR: CHOICE_MODAL_SELECTOR,
    CHOICE_LOCK_TTL_MS: CHOICE_LOCK_TTL_MS,
    acquirePaymentChoiceLock: acquirePaymentChoiceLock,
    attachPaymentChoiceNode: attachPaymentChoiceNode,
    applyPaymentChoiceTheme: applyPaymentChoiceTheme,
    releasePaymentChoiceLock: releasePaymentChoiceLock,
    getPaymentChoiceLockNode: getPaymentChoiceLockNode,
    sweepOrphanChoiceModals: sweepOrphanChoiceModals,
    hasOpenPaymentChoiceModal: hasOpenPaymentChoiceModal,
    stepBackOpenPaymentChoice: stepBackOpenPaymentChoice,
    text: checkoutText,
    displayLocale: displayLocale,
    isDesktopPgWindow: isDesktopPgWindow,
    pgWindowLocale: pgWindowLocale,
    portoneBypass: portoneBypass,
    formatKrwAmount: formatKrwAmount,
    REFERENCE_FX_AS_OF: REFERENCE_FX_AS_OF,
    formatReferenceAmount: formatReferenceAmount,
    buildOverseasChargeNoticeHtml: buildOverseasChargeNoticeHtml,
    buildPaymentPolicyLinksHtml: buildPaymentPolicyLinksHtml,
    buildRefundConsentCheckboxHtml: buildRefundConsentCheckboxHtml,
    bindRefundConsentGate: bindRefundConsentGate,
    refundConsentAgreed: refundConsentAgreed,
    // FLOW_V2 결제 시트(app/consultations/[slug]/_flow-v2)가 자기 동의 줄을 같은 window 슬롯에 기록한다(2026-12-19).
    setRefundConsentAgreed: setRefundConsentAgreed,
    mintPaymentAttemptScope: mintPaymentAttemptScope,
    resolveCheckoutRecommendation: resolveCheckoutRecommendation,
    MOONSTONE_MIN_PRODUCT_KRW: MOONSTONE_MIN_PRODUCT_KRW,
    isMonthlyChoiceExcluded: isMonthlyChoiceExcluded,
    buildPaymentChoiceCardsHtml: buildPaymentChoiceCardsHtml,
    DIRECT_PAY_METHOD_ORDER: DIRECT_PAY_METHOD_ORDER,
    DEFAULT_DIRECT_PAY_METHOD: DEFAULT_DIRECT_PAY_METHOD,
    isDirectPayMethodEnabled: isDirectPayMethodEnabled,
    setDirectPayMethodAvailability: setDirectPayMethodAvailability,
    markDirectPayMethodUnavailable: markDirectPayMethodUnavailable,
    ensureDirectPayMethodAvailability: ensureDirectPayMethodAvailability,
    markDirectPayMethodTilesUnavailable: markDirectPayMethodTilesUnavailable,
    directPayMethodMeta: directPayMethodMeta,
    directPayMethodLabel: directPayMethodLabel,
    directPayGiftGroupLabel: directPayGiftGroupLabel,
    selectedDirectPayMethodLabel: selectedDirectPayMethodLabel,
    selectedDirectPayMethodWaitText: selectedDirectPayMethodWaitText,
    directPayMethodComingSoonText: directPayMethodComingSoonText,
    normalizeDirectPayMethodId: normalizeDirectPayMethodId,
    directPayMethodWaitText: directPayMethodWaitText,
    directPayMethodWaitLine: directPayMethodWaitLine,
    isPaymentConfirmationPending: isPaymentConfirmationPending,
    DIRECT_RESUME_KEY: DIRECT_RESUME_KEY,
    DIRECT_RESUME_TTL_MS: DIRECT_RESUME_TTL_MS,
    saveDirectPaymentResumeTicket: saveDirectPaymentResumeTicket,
    readDirectPaymentResumeTicket: readDirectPaymentResumeTicket,
    clearDirectPaymentResumeTicket: clearDirectPaymentResumeTicket,
    GRANT_RECEIPT_KEY: GRANT_RECEIPT_KEY,
    GRANT_RECEIPT_TTL_MS: GRANT_RECEIPT_TTL_MS,
    savePaidGrantReceipt: savePaidGrantReceipt,
    peekPaidGrantReceipt: peekPaidGrantReceipt,
    consumePaidGrantReceipt: consumePaidGrantReceipt,
    registerPaidResumeHandler: registerPaidResumeHandler,
    unregisterPaidResumeHandler: unregisterPaidResumeHandler,
    runPaidResume: runPaidResume,
    buildDirectPayMethodStepHtml: buildDirectPayMethodStepHtml,
    setSelectedDirectPayMethod: setSelectedDirectPayMethod,
    clearSelectedDirectPayMethod: clearSelectedDirectPayMethod,
    peekSelectedDirectPayMethod: peekSelectedDirectPayMethod,
    resolveDirectPayMethod: resolveDirectPayMethod,
    resolveDirectPayFields: resolveDirectPayFields,
    resolveStorePlan: resolveStorePlan,
    buildPassStoreUrl: buildPassStoreUrl,
    shouldUseAppStoreEntry: shouldUseAppStoreEntry,
    rememberCheckoutReturn: rememberCheckoutReturn,
    consumeCheckoutReturn: consumeCheckoutReturn,
    trackCheckoutEvent: trackCheckoutEvent,
  };
});
