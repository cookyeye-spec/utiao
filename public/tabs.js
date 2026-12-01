function syncTabs() {
  var filing = location.hash === "#filing";
  document.querySelectorAll("[data-tab]").forEach(function (el) {
    var on = el.getAttribute("data-tab") === (filing ? "filing" : "final");
    if (on) el.setAttribute("aria-current", "true");
    else el.removeAttribute("aria-current");
  });
}

window.addEventListener("hashchange", syncTabs);
syncTabs();
