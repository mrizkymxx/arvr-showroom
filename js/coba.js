/* Halaman Coba: katalog 94 furnitur, pratinjau 3D, lalu penempatan banyak furnitur lewat WebXR hit-test.
   Cadangan: AR satu produk lewat <model-viewer> (Quick Look di iPhone, Scene Viewer di Android). Model dimuat saat dipilih. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var THREE = AFRAME.THREE;
  var PRODUCTS = window.PRODUCTS, COLLECTIONS = window.COLLECTIONS, CATEGORIES = window.CATEGORIES;
  var byId = {};
  PRODUCTS.forEach(function (p) { byId[p.id] = p; });

  var params = new URLSearchParams(location.search);
  var filter = { col: COLLECTIONS.some(function (c) { return c.id === params.get("k"); }) ? params.get("k") : "all", cat: "all" };
  var sel = byId[params.get("p")] || PRODUCTS.filter(function (p) { return filter.col === "all" || p.col === filter.col; })[0] || PRODUCTS[0];
  var scene = $("#scene"), reticle = $("#reticle"), preview = $("#preview"), placedRoot = $("#placed"), cam = $("#cam"), mv = $("#mv");
  var placed = [], session = null, hitSource = null, lastHit = null, inAR = false, mode = "none";
  var sizes = {}, spinYaw = 0.62, dragging = false, lastInput = 0;

  function list() {
    return PRODUCTS.filter(function (p) { return (filter.col === "all" || p.col === filter.col) && (filter.cat === "all" || p.cat === filter.cat); });
  }

  /* ---------- filter dan katalog ---------- */
  function buildFilters() {
    var cs = $("#colsel");
    cs.innerHTML = "<option value='all'>Semua koleksi (" + PRODUCTS.length + ")</option>" +
      COLLECTIONS.map(function (c) { return "<option value='" + c.id + "'>" + c.name + " (" + c.count + ")</option>"; }).join("");
    cs.value = filter.col;
    cs.addEventListener("change", function () { filter.col = cs.value; renderCatalog(); });
    [$("#chips"), $("#xrchips")].forEach(function (box) {
      box.innerHTML = "";
      [{ id: "all", name: "Semua" }].concat(CATEGORIES).forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button"; b.className = box.id === "chips" ? "chip" : ""; b.dataset.cat = c.id; b.textContent = c.name;
        b.addEventListener("click", function () { filter.cat = c.id; renderCatalog(); });
        box.appendChild(b);
      });
    });
  }
  function renderCatalog() {
    var L = list();
    Array.prototype.forEach.call(document.querySelectorAll("#chips button,#xrchips button"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.cat === filter.cat ? "true" : "false");
    });
    $("#count").textContent = L.length + " furnitur";
    var g = $("#grid");
    g.innerHTML = L.length ? "" : "";
    if (!L.length) { g.innerHTML = "<div class='empty'>Tidak ada furnitur di kategori ini pada koleksi terpilih. Coba pilih \"Semua\" atau koleksi lain.</div>"; }
    L.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "card"; b.dataset.id = p.id;
      b.setAttribute("aria-pressed", p === sel ? "true" : "false");
      b.innerHTML = "<div class='tile'><img loading='lazy' decoding='async' width='480' height='360' alt='' src='" + p.thumb + "'></div><h3></h3><p></p>";
      b.querySelector("h3").textContent = p.name;
      b.querySelector("p").textContent = p.dimText;
      b.addEventListener("click", function () { select(p, true); });
      g.appendChild(b);
    });
    var st = $("#xrstrip");
    st.innerHTML = "";
    L.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button"; b.dataset.id = p.id; b.setAttribute("aria-label", p.name); b.setAttribute("aria-pressed", p === sel ? "true" : "false");
      b.innerHTML = "<img alt='' src='" + p.thumb + "'><span></span>";
      b.querySelector("span").textContent = p.name;
      b.addEventListener("click", function () { select(p, false); });
      st.appendChild(b);
    });
  }
  function markSelected() {
    Array.prototype.forEach.call(document.querySelectorAll("#grid .card,#xrstrip button"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.id === sel.id ? "true" : "false");
    });
    $("#mname").textContent = sel.name;
    $("#mdims").textContent = sel.dimText + " (L × D × T)";
    $("#xrinfo").textContent = sel.name + " · " + sel.dimText + " · " + placed.length + " di ruangan";
    wishBtn();
  }
  function wishBtn() {
    var on = RA.wish.has(sel.id);
    $("#wish").setAttribute("aria-pressed", on ? "true" : "false");
    $("#wish").textContent = on ? "Tersimpan di daftar" : "Simpan ke daftar";
    $("#b-wish").textContent = on ? "Tersimpan" : "Simpan";
  }
  $("#wish").addEventListener("click", function () { RA.wish.toggle(sel.id); wishBtn(); });
  $("#b-wish").addEventListener("click", function () { if (!RA.wish.has(sel.id)) RA.wish.add(sel.id); wishBtn(); msg(sel.name + " disimpan ke Daftar pilihan."); });
  function select(p, scrollUp) {
    sel = p;
    markSelected();
    RA.track("product_view", p.id, inAR ? "ar" : "katalog");
    if (!inAR) showPreview();
    if (mode === "single") mv.setAttribute("src", p.src);
    if (scrollUp && !inAR) window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  }

  /* ---------- pratinjau ---------- */
  function showPreview() {
    preview.innerHTML = "";
    $("#mdims").textContent = "Memuat model…";
    var mine = sel, e = document.createElement("a-entity");
    e.setAttribute("gltf-model", sel.src);
    e.addEventListener("model-loaded", function () {
      if (mine !== sel) return;
      $("#mdims").textContent = sel.dimText + " (L × D × T)";
      var box = new THREE.Box3().setFromObject(e.object3D);
      var size = box.getSize(new THREE.Vector3());
      sizes[sel.id] = { x: +size.x.toFixed(3), y: +size.y.toFixed(3), z: +size.z.toFixed(3), minY: +box.min.y.toFixed(3) };
      var span = Math.max(size.x, size.z * 1.2, size.y * 1.6);
      var dist = span * 1.5 + 0.35, camY = size.y * 0.7 + 0.2, tY = size.y * 0.4;
      cam.object3D.position.set(0, camY, dist);
      cam.object3D.rotation.set(-Math.atan2(camY - tY, dist), 0, 0);   // pitch ke bawah; lookAt pada pembungkus kamera membalik arah
      e.object3D.rotation.y = spinYaw;
    });
    e.addEventListener("model-error", function () { $("#mdims").textContent = "Model gagal dimuat. Coba pilih lagi."; });
    preview.appendChild(e);
  }
  AFRAME.registerComponent("spin", {
    tick: function (t, dt) {
      if (inAR || !preview.children[0]) return;
      if (!dragging && Date.now() - lastInput > 1500) spinYaw += dt * 0.00035;
      preview.children[0].object3D.rotation.y = spinYaw;
    }
  });
  scene.setAttribute("spin", "");
  var box = $("#stagebox"), px = 0;
  box.addEventListener("pointerdown", function (e) { dragging = true; px = e.clientX; lastInput = Date.now(); });
  window.addEventListener("pointermove", function (e) { if (dragging) { spinYaw += (e.clientX - px) * 0.01; px = e.clientX; lastInput = Date.now(); } });
  window.addEventListener("pointerup", function () { dragging = false; lastInput = Date.now(); });

  /* ---------- menaruh furnitur ---------- */
  function msg(t) { $("#xrmsg").textContent = t; }
  function yawToward(pos) {
    var c = new THREE.Vector3();
    scene.camera.getWorldPosition(c);
    return Math.atan2(c.x - pos.x, c.z - pos.z) * 180 / Math.PI;
  }
  function place(pos, yawDeg) {
    var e = document.createElement("a-entity");
    e.setAttribute("gltf-model", sel.src);
    e.object3D.position.set(pos.x, pos.y, pos.z);
    var yaw = yawDeg == null ? yawToward(pos) : yawDeg;
    e.object3D.rotation.set(0, yaw * Math.PI / 180, 0);
    placedRoot.appendChild(e);
    placed.push({ el: e, yaw: yaw });
    RA.track("ar_place", sel.id, String(placed.length));
    markSelected();
    msg(sel.name + " ditaruh. Ketuk lagi untuk menambah.");
    return e;
  }
  $("#b-rot").addEventListener("click", function () {
    var it = placed[placed.length - 1];
    if (!it) return;
    it.yaw += 45;
    it.el.object3D.rotation.y = it.yaw * Math.PI / 180;
  });
  $("#b-undo").addEventListener("click", function () {
    var it = placed.pop();
    if (it && it.el.parentNode) it.el.parentNode.removeChild(it.el);
    markSelected();
  });
  $("#b-clear").addEventListener("click", function () {
    placed.forEach(function (it) { if (it.el.parentNode) it.el.parentNode.removeChild(it.el); });
    placed = [];
    markSelected();
  });
  $("#b-done").addEventListener("click", function () { if (session) session.end(); });
  $("#xrui").addEventListener("beforexrselect", function (e) { e.preventDefault(); });

  /* ---------- WebXR hit-test ---------- */
  AFRAME.registerComponent("room-hit", {
    tick: function () {
      if (!inAR || !hitSource || !scene.frame) return;
      var ref = scene.renderer.xr.getReferenceSpace();
      var res = scene.frame.getHitTestResults(hitSource);
      if (res.length && ref) {
        var pose = res[0].getPose(ref);
        if (pose) {
          var p = pose.transform.position;
          lastHit = { x: p.x, y: p.y, z: p.z };
          reticle.object3D.position.set(p.x, p.y, p.z);
          reticle.object3D.visible = true;
          if (!this.seen) { this.seen = true; msg("Lantai terdeteksi. Ketuk layar untuk menaruh."); }
          return;
        }
      }
      lastHit = null;
      reticle.object3D.visible = false;
    }
  });
  scene.setAttribute("room-hit", "");
  function onSelect() {
    if (lastHit) place(lastHit);
    else msg("Lantai belum terdeteksi. Gerakkan ponsel pelan-pelan ke arah lantai.");
  }
  scene.addEventListener("enter-vr", function () {
    if (!scene.is("ar-mode")) return;
    session = scene.renderer.xr.getSession();
    if (!session) return;
    inAR = true;
    $("#xrui").hidden = false;
    preview.object3D.visible = false;
    session.addEventListener("select", onSelect);
    session.requestReferenceSpace("viewer").then(function (vs) { return session.requestHitTestSource({ space: vs }); })
      .then(function (src) { hitSource = src; })
      .catch(function (e) { msg("Hit-test gagal: " + e.message); });
    session.addEventListener("end", function () {
      if (hitSource && hitSource.cancel) hitSource.cancel();
      hitSource = null; lastHit = null; inAR = false; session = null;
      $("#xrui").hidden = true;
      reticle.object3D.visible = false;
      preview.object3D.visible = true;
    });
    markSelected();
    msg("Arahkan kamera ke lantai dan gerakkan ponsel pelan-pelan.");
  });

  /* ---------- tombol utama menyesuaikan perangkat ---------- */
  var go = $("#go"), hint = $("#hint");
  function setMode(m) {
    mode = m;
    go.disabled = false;
    if (m === "multi") {
      go.textContent = "Mulai kamera";
      hint.textContent = "Ketuk layar untuk menaruh. Tambahkan beberapa furnitur untuk melihat apakah semuanya muat.";
      go.onclick = function () { RA.track("ar_start", sel.id, "webxr"); scene.enterAR().catch(function (e) { hint.textContent = "Kamera tidak bisa dibuka: " + (e && e.message || e); }); };
    } else if (m === "single") {
      go.textContent = "Lihat di ruanganmu";
      hint.textContent = "Perangkat ini menampilkan satu furnitur per sesi AR.";
      mv.setAttribute("src", sel.src);
      go.onclick = function () { RA.track("ar_start", sel.id, "model-viewer"); mv.activateAR(); };
    } else {
      go.textContent = "Butuh ponsel";
      go.disabled = true;
      hint.textContent = "Kamera AR hanya tersedia di ponsel.";
      $("#qrbox").hidden = false;
    }
  }
  function init() {
    buildFilters();
    renderCatalog();
    markSelected();
    showPreview();
    var xr = navigator.xr && navigator.xr.isSessionSupported ? navigator.xr.isSessionSupported("immersive-ar") : Promise.resolve(false);
    Promise.resolve(xr).catch(function () { return false; }).then(function (ok) {
      if (ok) return setMode("multi");
      mv.setAttribute("src", sel.src);          // model-viewer perlu src untuk menilai dukungan AR
      var tries = 0;
      (function wait() {
        if (mv.canActivateAR) return setMode("single");
        if (++tries > 24) return setMode("none");
        setTimeout(wait, 250);
      })();
    });
  }
  if (scene.hasLoaded) init(); else scene.addEventListener("loaded", init);

  window.Coba = { place: place, select: select, products: PRODUCTS, byId: byId, sizes: function () { return sizes; }, placed: function () { return placed.length; }, mode: function () { return go.textContent; } };
})();
