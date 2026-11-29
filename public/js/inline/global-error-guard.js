/**
 * global-error-guard.js
 * 레거시 정적 페이지 전역 에러 안전망.
 * 미처리 예외/프로미스 거부를 잡아 콘솔에만 남던 침묵 실패 대신
 * 사용자에게 친절한 한국어 토스트를 1회성으로 안내한다.
 */
(function () {
  var lastShownAt = 0;
  var shownCount = 0;
  var THROTTLE_MS = 15000;
  var MAX_PER_PAGE = 2;

  function showFriendlyToast() {
    var now = Date.now();
    if (now - lastShownAt < THROTTLE_MS || shownCount >= MAX_PER_PAGE) return;
    lastShownAt = now;
    shownCount += 1;
    try {
      var el = document.getElementById("cdGlobalErrorToast");
      if (!el) {
        el = document.createElement("div");
        el.id = "cdGlobalErrorToast";
        el.setAttribute("role", "alert");
        el.className = "cd-error-note";
        var portrait = document.createElement("img");
        portrait.src = "/images/home/yeoni-pass-mascot-240.webp";
        portrait.alt = "";
        portrait.width = 64;
        portrait.height = 64;
        var content = document.createElement("div");
        var title = document.createElement("strong");
        title.textContent = "화면을 불러오는 중 문제가 생겼어요";
        var message = document.createElement("p");
        message.textContent = "잠시 후 다시 확인해 주세요. 작성 중인 내용이 있다면 먼저 복사해 두세요.";
        var actions = document.createElement("div");
        actions.className = "cd-error-note__actions";
        var retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = "새로고침";
        retry.addEventListener("click", function () { window.location.reload(); });
        var close = document.createElement("button");
        close.type = "button";
        close.textContent = "닫기";
        close.addEventListener("click", function () { el.hidden = true; });
        actions.appendChild(retry);
        actions.appendChild(close);
        content.appendChild(title);
        content.appendChild(message);
        content.appendChild(actions);
        el.appendChild(portrait);
        el.appendChild(content);
        (document.body || document.documentElement).appendChild(el);
      }
      el.hidden = false;
    } catch (e) {
      /* 안전망 자체가 죽으면 조용히 무시 */
    }
  }

  function isIgnorableReason(reason) {
    if (!reason) return true;
    var name = reason.name || "";
    if (name === "AbortError" || name === "TimeoutError") return true;
    var message = String(reason.message || reason);
    return /abort|cancell?ed/i.test(message);
  }

  window.addEventListener("error", function (event) {
    // event.error 없는 케이스(리소스 로드 실패, cross-origin "Script error.")는 제외
    if (!event || !event.error || event.error.name === "AbortError") return;
    showFriendlyToast();
  });

  window.addEventListener("unhandledrejection", function (event) {
    if (!event || isIgnorableReason(event.reason)) return;
    showFriendlyToast();
  });
})();
