(function () {
  var KEY = "rqr-theme", root = document.documentElement, mq = window.matchMedia("(prefers-color-scheme: dark)");
  function saved() { try { var v = localStorage.getItem(KEY); return v === "light" || v === "dark" ? v : null; } catch (e) { return null; } }
  function system() { return mq.matches ? "dark" : "light"; }
  function apply(t) {
    root.setAttribute("data-theme", t);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", t === "dark" ? "#7F0000" : "#ffffff");
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
      b.textContent = t === "dark" ? "\u2600\uFE0F" : "\uD83C\uDF19";
      var next = t === "dark" ? "Light" : "Dark";
      b.setAttribute("aria-label", "Switch to " + next + " mode"); b.title = "Switch to " + next + " mode";
    });
  }
  apply(saved() || system());
  document.addEventListener("DOMContentLoaded", function () {
    apply(root.getAttribute("data-theme"));
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.classList.add("theme-flash"); apply(t);
        try { localStorage.setItem(KEY, t); } catch (e) {}
        setTimeout(function () { root.classList.remove("theme-flash"); }, 400);
      });
    });
  });
  var onSys = function () { if (!saved()) apply(system()); };
  if (mq.addEventListener) mq.addEventListener("change", onSys); else if (mq.addListener) mq.addListener(onSys);
})();
