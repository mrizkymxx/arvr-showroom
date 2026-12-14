/* Perilaku bersama: tema terang/gelap dan penanda halaman aktif. */
(function () {
  "use strict";
  var root = document.documentElement, saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  root.setAttribute("data-theme", saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("theme");
    if (b) b.addEventListener("click", function () {
      var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", t);
      try { localStorage.setItem("theme", t); } catch (e) {}
    });
    var page = document.body.dataset.page;
    Array.prototype.forEach.call(document.querySelectorAll(".top nav a"), function (a) {
      if (a.dataset.page === page) a.setAttribute("aria-current", "page");
    });
  });
})();
