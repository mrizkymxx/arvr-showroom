(function () {
  "use strict";
  var S = window.SITE || { links: {}, tests: [], statusLabel: {} };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- tema ---------- */
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  root.setAttribute("data-theme", saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("#theme").addEventListener("click", function () {
    var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("theme", t); } catch (e) {}
  });

  /* ---------- pemuat skrip malas ---------- */
  var loaded = {};
  function loadScript(src, module) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = src;
      if (module) s.type = "module";
      s.onload = ok;
      s.onerror = function () { fail(new Error("Gagal memuat " + src)); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }

  /* ---------- tautan konfigurasi ---------- */
  $("#ar-link").href = S.links.ar || "#";
  if (S.links.millealab) {
    var m = $("#mil-link");
    m.hidden = false;
    m.href = /^https?:/.test(S.links.millealab) ? S.links.millealab : "#";
    if (!/^https?:/.test(S.links.millealab)) m.textContent = "Kode kelas MilleaLab: " + S.links.millealab;
  }

  /* ---------- AR ---------- */
  var PRODUCTS = [
    { id: "kursi-lounge", name: "Kursi Lounge", sku: "50377.0", dims: "1090 × 920 × 780 mm", src: "assets/models/kursi-lounge.glb",
      note: "Kursi lounge bersandaran melengkung dengan rangka gelap berornamen emas." },
    { id: "meja-kopi", name: "Meja Kopi", sku: "50378.0", dims: "1300 × 1300 × 470 mm", src: "assets/models/meja-kopi.glb",
      note: "Meja kopi persegi dengan permukaan kaca." },
    { id: "sofa", name: "Sofa 3 Dudukan", sku: "50375.0", dims: "2500 × 920 × 780 mm", src: "assets/models/sofa-tiga-dudukan.glb",
      note: "Sofa tiga dudukan dengan bantal dan rangka berornamen." },
    { id: "meja-makan", name: "Meja Makan", sku: "50339.0", dims: "2500 × 1300 × 760 mm", src: "assets/models/meja-makan.glb",
      note: "Meja makan persegi panjang, ditata dengan enam kursi samping dan dua kursi berlengan di ruang makan." }
  ];
  var arReady = false, mv = null, curProd = PRODUCTS[0];

  function showProduct(p) {
    curProd = p;
    $$("#chips button").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.id === p.id ? "true" : "false"); });
    $("#prod").innerHTML = "<span class='tag'>Produk</span><h3>" + p.name + "</h3><p class='muted'>" + p.note + "</p>" +
      "<dl class='spec'><dt>Kode</dt><dd>" + p.sku + "</dd><dt>Ukuran (L × D × T)</dt><dd>" + p.dims + "</dd><dt>Skala AR</dt><dd>Ukuran sebenarnya</dd></dl>" +
      "<p class='muted small'>Model 3D adalah rekonstruksi visual, bukan CAD pabrikan.</p>";
    if (mv) mv.setAttribute("src", p.src);
  }
  function initAR() {
    if (arReady) return;
    arReady = true;
    var chips = $("#chips");
    PRODUCTS.forEach(function (p) {
      var b = document.createElement("button");
      b.textContent = p.name;
      b.dataset.id = p.id;
      b.setAttribute("role", "tab");
      b.addEventListener("click", function () { showProduct(p); });
      chips.appendChild(b);
    });
    loadScript("vendor/model-viewer.min.js", true).then(function () {
      var host = $("#mvhost");
      host.innerHTML = "<model-viewer alt='Model 3D produk' camera-controls touch-action='pan-y' ar ar-modes='webxr scene-viewer quick-look' ar-scale='fixed' " +
        "shadow-intensity='1' exposure='1.1' environment-image='neutral' auto-rotate interaction-prompt='auto' style='position:relative'>" +
        "<button slot='ar-button' class='arbtn'>Lihat di ruanganmu (AR)</button></model-viewer>";
      mv = $("model-viewer", host);
      mv.setAttribute("src", curProd.src);
      mv.addEventListener("error", function () { host.insertAdjacentHTML("beforeend", "<p class='muted center pad'>Model gagal dimuat.</p>"); });
    }).catch(function () { $("#mvhost").innerHTML = "<p class='muted center pad'>Penampil 3D gagal dimuat. Periksa koneksi.</p>"; });
    showProduct(curProd);
  }

  /* ---------- VR ---------- */
  var vrState = "idle";
  function initVR() {
    if (vrState !== "idle") { if (window.Tour) window.Tour.setActive(true); return; }
    vrState = "loading";
    loadScript("vendor/aframe.min.js").then(function () { return loadScript("js/tour.js"); })
      .then(function () { vrState = "ready"; window.Tour.init(); window.Tour.setActive(true); })
      .catch(function (e) { vrState = "idle"; $("#tourhost").innerHTML = "<p class='muted center pad' style='color:#ccc'>Gagal memuat mesin VR. " + e.message + "</p>"; });
  }

  /* ---------- video ---------- */
  function initVideo() {
    var host = $("#videohost");
    var u = S.links.youtube || "";
    var m = u.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
    if (m) {
      host.innerHTML = "<iframe src='https://www.youtube-nocookie.com/embed/" + m[1] + "' title='Video demonstrasi' allow='accelerometer; encrypted-media; gyroscope; picture-in-picture' allowfullscreen loading='lazy'></iframe>" +
        "<p class='muted small'><a href='" + u + "' target='_blank' rel='noopener'>Buka di YouTube</a></p>";
    } else {
      host.innerHTML = "<div class='ph'>Video demonstrasi belum diunggah.</div>";
    }
  }

  /* ---------- bukti ---------- */
  function initBukti() {
    var tb = $("#tests tbody");
    tb.innerHTML = S.tests.map(function (r) {
      return "<tr><td>" + r.t + "</td><td><span class='pill " + r.s + "'>" + (S.statusLabel[r.s] || r.s) + "</span></td></tr>";
    }).join("");
  }

  /* ---------- rute ---------- */
  var TABS = ["beranda", "ar", "vr", "video", "bukti"];
  function route() {
    var h = (location.hash || "#beranda").slice(1);
    if (TABS.indexOf(h) < 0) h = "beranda";
    $$(".panel").forEach(function (p) { p.hidden = p.dataset.panel !== h; });
    $$("#nav a").forEach(function (a) { a.classList.toggle("on", a.dataset.tab === h); });
    if (window.Tour) window.Tour.setActive(h === "vr");
    if (h === "ar") initAR();
    if (h === "vr") initVR();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  initVideo();
  initBukti();
  route();
})();
