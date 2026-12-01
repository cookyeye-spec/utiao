function syncChart() {
  var filing = location.hash === "#filing";
  var radio = document.getElementById(filing ? "chart-filing" : "chart-final");
  if (radio) radio.checked = true;
}

document.querySelectorAll('input[name="chart"]').forEach(function (input) {
  input.addEventListener("change", function () {
    if (!input.checked) return;
    var next = input.id === "chart-filing" ? "#filing" : "#final";
    if (location.hash !== next) history.replaceState(null, "", next);
  });
});

var countries = document.getElementById("all-countries");
var desktopAll = document.body.classList.contains("countries-desktop-all");

function desktop() {
  return window.matchMedia("(min-width: 1024px)").matches && desktopAll;
}

function readIntent() {
  if (!countries) return "compact";
  if (desktop()) return countries.checked ? "compact" : "all";
  return countries.checked ? "all" : "compact";
}

function applyIntent(intent) {
  if (!countries) return;
  countries.checked = desktop() ? intent === "compact" : intent === "all";
}

if (countries) {
  try {
    var saved = localStorage.getItem("utiao-countries");
    if (saved === "all" || saved === "compact") applyIntent(saved);
  } catch (error) {
    /* 无存储时沿用 CSS 默认 */
  }
  countries.addEventListener("change", function () {
    try {
      localStorage.setItem("utiao-countries", readIntent());
    } catch (error) {
      /* 忽略 */
    }
  });
}

var details = document.querySelector(".nav-details");
if (details) {
  var summary = details.querySelector("summary");
  details.addEventListener("toggle", function () {
    if (summary) summary.setAttribute("aria-expanded", details.open ? "true" : "false");
    document.body.classList.toggle("nav-open", details.open);
    if (details.open) {
      var first = details.querySelector(".drawer a");
      if (first) first.focus();
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && details.open) {
      details.open = false;
      if (summary) summary.focus();
    }
  });
  document.addEventListener("click", function (event) {
    if (!details.open) return;
    if (event.target === details) {
      details.open = false;
    }
  });
}

window.addEventListener("hashchange", syncChart);
syncChart();
