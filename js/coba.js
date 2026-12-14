/* Halaman Coba: pratinjau 3D, lalu penempatan banyak furnitur lewat WebXR hit-test.
   Cadangan: AR satu produk lewat <model-viewer> (Quick Look di iPhone, Scene Viewer di Android). */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var THREE = AFRAME.THREE;
  var PRODUCTS = window.PRODUCTS;
  var byId = {};
  PRODUCTS.forEach(function (p) { byId[p.id] = p; p.asset = "#m-" + p.id; p.m = p.dims.map(function (v) { return v / 1000; }); });

  var q = new URLSearchParams(location.search).get("p");
  var sel = byId[q] || PRODUCTS[0];
  var scene = $("#scene"), reticle = $("#reticle"), preview = $("#preview"), placedRoot = $("#placed"), cam = $("#cam");
  var placed = [], session = null, hitSource = null, lastHit = null, inAR = false;
  var sizes = {}, spinYaw = 0.62, dragging = false, lastInput = 0;

  /* ---------- pilihan produk ---------- */
  function buildPicks(box, labelOnly) {
    box.innerHTML = "";
    PRODUCTS.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = box.id === "picker" ? "pick" : "";
      b.dataset.id = p.id;
      b.setAttribute("aria-pressed", p === sel ? "true" : "false");
      b.setAttribute("aria-label", p.name);
      b.innerHTML = "<img alt='' src='" + p.thumb + "'><span>" + p.name + "</span>";
      b.addEventListener("click", function () { select(p); });
      box.appendChild(b);
    });
  }
  function refresh() {
    Array.prototype.forEach.call(document.querySelectorAll("#picker button,#xrpick button"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.id === sel.id ? "true" : "false");
    });
    $("#mname").textContent = sel.name;
    $("#mdims").textContent = sel.dimText + " (L × D × T)";
    $("#xrinfo").textContent = sel.name + " · " + sel.dimText + " · " + placed.length + " di ruangan";
  }
  function select(p) {
    sel = p;
    refresh();
    if (!inAR) showPreview();
    var mv = $("#mv");
    if (mv) mv.setAttribute("src", p.src);
  }

  /* ---------- pratinjau ---------- */
  function showPreview() {
    preview.innerHTML = "";
    var e = document.createElement("a-entity");
    e.setAttribute("gltf-model", sel.asset);
    e.addEventListener("model-loaded", function () {
      var box = new THREE.Box3().setFromObject(e.object3D);
      var size = box.getSize(new THREE.Vector3());
      sizes[sel.id] = { x: +size.x.toFixed(3), y: +size.y.toFixed(3), z: +size.z.toFixed(3), minY: +box.min.y.toFixed(3) };
      var span = Math.max(size.x, size.z * 1.2, size.y * 1.6);
      var dist = span * 1.5 + 0.35, camY = size.y * 0.7 + 0.2, tY = size.y * 0.4;
      cam.object3D.position.set(0, camY, dist);
      cam.object3D.rotation.set(-Math.atan2(camY - tY, dist), 0, 0);   // pitch ke bawah; lookAt pada pembungkus kamera membalik arah
      e.object3D.rotation.y = spinYaw;
    });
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
    e.setAttribute("gltf-model", sel.asset);
    e.object3D.position.set(pos.x, pos.y, pos.z);
    var yaw = yawDeg == null ? yawToward(pos) : yawDeg;
    e.object3D.rotation.set(0, yaw * Math.PI / 180, 0);
    placedRoot.appendChild(e);
    placed.push({ el: e, yaw: yaw });
    refresh();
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
    refresh();
  });
  $("#b-clear").addEventListener("click", function () {
    placed.forEach(function (it) { if (it.el.parentNode) it.el.parentNode.removeChild(it.el); });
    placed = [];
    refresh();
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
    refresh();
    msg("Arahkan kamera ke lantai dan gerakkan ponsel pelan-pelan.");
  });

  /* ---------- tombol utama menyesuaikan perangkat ---------- */
  var go = $("#go"), hint = $("#hint"), mv = $("#mv");
  function setMode(mode) {
    go.disabled = false;
    if (mode === "multi") {
      go.textContent = "Mulai kamera";
      hint.textContent = "Ketuk layar untuk menaruh. Tambahkan beberapa furnitur untuk melihat apakah semuanya muat.";
      go.onclick = function () { scene.enterAR().catch(function (e) { hint.textContent = "Kamera tidak bisa dibuka: " + (e && e.message || e); }); };
    } else if (mode === "single") {
      go.textContent = "Lihat di ruanganmu";
      hint.textContent = "Perangkat ini menampilkan satu furnitur per sesi AR. Pilih produk, lalu ketuk tombol ini.";
      go.onclick = function () { mv.activateAR(); };
    } else {
      go.textContent = "Butuh ponsel";
      go.disabled = true;
      hint.textContent = "Kamera AR hanya tersedia di ponsel.";
      $("#qrbox").hidden = false;
    }
  }
  function init() {
    buildPicks($("#picker"));
    buildPicks($("#xrpick"));
    select(sel);
    var xr = navigator.xr && navigator.xr.isSessionSupported ? navigator.xr.isSessionSupported("immersive-ar") : Promise.resolve(false);
    Promise.resolve(xr).catch(function () { return false; }).then(function (ok) {
      if (ok) return setMode("multi");
      var tries = 0;
      (function wait() {
        if (mv.canActivateAR) return setMode("single");
        if (++tries > 20) return setMode("none");
        setTimeout(wait, 250);
      })();
    });
  }
  if (scene.hasLoaded) init(); else scene.addEventListener("loaded", init);

  window.Coba = { place: place, select: select, products: PRODUCTS, sizes: function () { return sizes; }, placed: function () { return placed.length; }, mode: function () { return go.textContent; } };
})();
