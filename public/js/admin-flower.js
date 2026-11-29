/* 관리자 진입은 지연 스크립트와 독립적인 기본 링크다. */
(function () {
  function injectLink() {
    if (document.getElementById("cdAdminFlowerBtn")) return;
    var footer = document.querySelector('footer[role="contentinfo"]') || document.querySelector("footer");
    if (!footer) return;
    var wrap = document.createElement("div");
    wrap.id = "cdAdminFlowerWrap";
    wrap.style.cssText = "margin-top:16px;display:flex;justify-content:center";
    var link = document.createElement("a");
    link.id = "cdAdminFlowerBtn";
    link.href = "/admin/login/";
    link.setAttribute("aria-label", "관리자 로그인 열기");
    link.style.cssText = "min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;font-size:18px;text-decoration:none";
    link.textContent = "🌸";
    wrap.appendChild(link);
    footer.appendChild(wrap);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectLink, { once: true });
  else injectLink();
})();
