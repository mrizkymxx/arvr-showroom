/* Tur VR 360°: A-Frame + panorama equirectangular buatan sendiri.
   Koordinat hotspot ditulis sebagai bujur (lon, derajat, 0 = pusat gambar, positif = ke kanan)
   dan lintang (el, derajat, positif = ke atas), langsung dibaca dari gambar panorama. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };

  var ROOMS = {
    tamu: {
      name: "Ruang Tamu",
      pano4k: "assets/pano/tamu-4k.jpg", pano2k: "assets/pano/tamu-2k.jpg",
      start: { lon: 5, el: -4 }, arrive: { makan: { lon: -40, el: -4 } },
      spots: [
        { type: "portal", to: "makan", label: "Ruang Makan", lon: 135, el: -4 },
        { type: "info", id: "kursi", label: "Kursi Lounge", lon: 32, el: -15,
          title: "Kursi Lounge Nantes", sku: "50377.0", dims: "1090 × 920 × 780 mm",
          text: "Kursi lounge dengan sandaran melengkung, jok krem, dan rangka kayu gelap berornamen emas." },
        { type: "info", id: "kopi", label: "Meja Kopi", lon: -25, el: -18,
          title: "Meja Kopi Persegi Nantes", sku: "50378.0", dims: "1300 × 1300 × 470 mm",
          text: "Meja kopi persegi dengan permukaan kaca dan rangka kayu cokelat." }
      ]
    },
    makan: {
      name: "Ruang Makan",
      pano4k: "assets/pano/makan-4k.jpg", pano2k: "assets/pano/makan-2k.jpg",
      start: { lon: 5, el: -6 }, arrive: { tamu: { lon: 56, el: -6 } },
      spots: [
        { type: "portal", to: "tamu", label: "Ruang Tamu", lon: -124, el: -4 },
        { type: "info", id: "makan", label: "Meja Makan", lon: 0, el: -15,
          title: "Meja Makan Persegi Panjang", sku: "50339.0", dims: "2500 × 1300 × 760 mm",
          text: "Meja makan kayu cokelat, dikelilingi kursi makan berbantalan biru keabuan." },
        { type: "info", id: "bulat", label: "Meja Bulat", lon: 177, el: -22,
          title: "Meja Makan Bulat (Lazy Susan)", sku: "50340.0", dims: "1600 × 1600 × 810 mm",
          text: "Meja makan bulat dengan piringan putar (lazy susan) di tengah." }
      ]
    }
  };
  var ORDER = ["tamu", "makan"];
  var R = 4;

  var scene, sky, camEl, hotEl, panelEl, gazeEl, fadeEl;
  var cur = null, stereo = false, ready = false, active = false, reqId = 0;

  function dir(lon, el, r) {
    var a = lon * Math.PI / 180, b = el * Math.PI / 180;
    return { x: r * Math.cos(b) * Math.sin(a), y: r * Math.sin(b), z: -r * Math.cos(b) * Math.cos(a) };
  }
  function place(e, lon, el, r) {
    var d = dir(lon, el, r);
    e.object3D.position.set(d.x, d.y, d.z);
    e.object3D.lookAt(0, 0, 0);
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrap(ctx, text, maxW) {
    var words = text.split(" "), lines = [], line = "";
    words.forEach(function (w) {
      var t = line ? line + " " + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  }
  var FONT = "-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif";

  function hotCanvas(sp) {
    var c = document.createElement("canvas"); c.width = 640; c.height = 180;
    var g = c.getContext("2d");
    g.font = "700 54px " + FONT;
    var tw = Math.min(g.measureText(sp.label).width, 440);
    var w = 150 + tw + 40;
    var x0 = (640 - w) / 2;
    g.fillStyle = "rgba(10,24,17,.82)"; rr(g, x0, 20, w, 140, 70); g.fill();
    g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.35)"; g.stroke();
    var cx = x0 + 70, cy = 90;
    g.fillStyle = sp.type === "portal" ? "#2f9d63" : "#ffffff";
    g.beginPath(); g.arc(cx, cy, 46, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    if (sp.type === "portal") {
      g.lineWidth = 10; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#fff";
      g.beginPath(); g.moveTo(cx - 14, cy); g.lineTo(cx + 14, cy); g.moveTo(cx + 2, cy - 14); g.lineTo(cx + 16, cy); g.lineTo(cx + 2, cy + 14); g.stroke();
    } else { g.font = "800 60px Georgia,serif"; g.fillStyle = "#0e1411"; g.fillText("i", cx, cy + 3); }
    g.fillStyle = "#fff"; g.font = "700 54px " + FONT; g.textAlign = "left";
    g.fillText(sp.label, x0 + 140, 92, 440);
    return c.toDataURL("image/png");
  }
  function panelCanvas(sp) {
    var c = document.createElement("canvas"); c.width = 1040; c.height = 600;
    var g = c.getContext("2d");
    g.fillStyle = "rgba(9,20,14,.92)"; rr(g, 4, 4, 1032, 592, 44); g.fill();
    g.lineWidth = 4; g.strokeStyle = "rgba(127,214,166,.8)"; g.stroke();
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.fillStyle = "#7fd6a6"; g.font = "700 34px " + FONT; g.fillText("INFO PRODUK", 56, 88);
    g.fillStyle = "#fff"; g.font = "700 58px " + FONT;
    var y = 164;
    wrap(g, sp.title, 920).forEach(function (l) { g.fillText(l, 56, y); y += 66; });
    g.fillStyle = "#9fd8b8"; g.font = "600 38px " + FONT;
    g.fillText("Kode " + sp.sku + "  ·  " + sp.dims, 56, y + 4); y += 66;
    g.fillStyle = "#e5ece7"; g.font = "400 38px " + FONT;
    wrap(g, sp.text, 920).forEach(function (l) { g.fillText(l, 56, y); y += 52; });
    g.fillStyle = "rgba(255,255,255,.55)"; g.font = "400 30px " + FONT;
    g.fillText("Ketuk panel ini untuk menutup", 56, 560);
    return c.toDataURL("image/png");
  }

  function clearHot() {
    while (hotEl.firstChild) hotEl.removeChild(hotEl.firstChild);
    closePanel();
  }
  function closePanel() { if (panelEl && panelEl.parentNode) panelEl.parentNode.removeChild(panelEl); panelEl = null; }

  function addSpot(sp) {
    var e = document.createElement("a-entity");
    e.setAttribute("class", "hot");
    place(e, sp.lon, sp.el, R);
    var p = document.createElement("a-plane");
    p.setAttribute("class", "hot");
    p.setAttribute("width", "1.6"); p.setAttribute("height", "0.45");
    p.setAttribute("material", { shader: "flat", transparent: true, src: hotCanvas(sp) });
    p.setAttribute("animation", "property:scale;dir:alternate;dur:1100;from:1 1 1;to:1.07 1.07 1.07;loop:true;easing:easeInOutSine");
    p.addEventListener("click", function () {
      if (sp.type === "portal") go(sp.to, { from: cur }); else openInfo(sp);
    });
    e.appendChild(p);
    hotEl.appendChild(e);
  }

  function openInfo(sp) {
    if (window.RA) RA.track("tour_info", null, sp.id);
    closePanel();
    var e = document.createElement("a-entity");
    place(e, sp.lon, sp.el + 12, 3.2);
    var p = document.createElement("a-plane");
    p.setAttribute("class", "hot");
    p.setAttribute("width", "2.6"); p.setAttribute("height", "1.5");
    p.setAttribute("material", { shader: "flat", transparent: true, src: panelCanvas(sp) });
    p.addEventListener("click", closePanel);
    e.appendChild(p);
    scene.appendChild(e);
    panelEl = e;
  }

  function look(lon, el) {
    var lc = camEl.components && camEl.components["look-controls"];
    if (!lc) return;
    lc.yawObject.rotation.y = -lon * Math.PI / 180;
    lc.pitchObject.rotation.x = el * Math.PI / 180;
  }

  function buildUI(id) {
    var rb = $("#roombar");
    rb.innerHTML = "";
    ORDER.forEach(function (k) {
      var b = document.createElement("button");
      b.className = "btn " + (k === id ? "sel" : "alt");
      b.textContent = ROOMS[k].name;
      b.addEventListener("click", function () { if (k !== cur) go(k, { from: cur }); });
      rb.appendChild(b);
    });
    $("#roomname").textContent = "Sedang di: " + ROOMS[id].name;
    var il = $("#infolist");
    il.innerHTML = "";
    ROOMS[id].spots.forEach(function (sp) {
      if (sp.type !== "info") return;
      var b = document.createElement("button");
      b.className = "infoitem";
      b.innerHTML = "<b></b><span></span>";
      b.firstChild.textContent = sp.title;
      b.lastChild.textContent = sp.dims;
      b.addEventListener("click", function () { look(sp.lon, sp.el); openInfo(sp); });
      il.appendChild(b);
    });
  }

  function go(id, opt) {
    opt = opt || {};
    var room = ROOMS[id];
    if (!room) return;
    var my = ++reqId;
    fadeEl.classList.add("on");
    closePanel();
    var small = window.innerWidth < 900 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    var url = small ? room.pano2k : room.pano4k;
    var done = false;
    function finish() {
      if (done || my !== reqId) return;
      done = true;
      clearHot();
      room.spots.forEach(addSpot);
      cur = id;
      var st = (opt.from && room.arrive[opt.from]) || room.start;
      look(st.lon, st.el);
      buildUI(id);
      fadeEl.classList.remove("on");
      if (window.RA) RA.track("tour_scene", null, id);
    }
    var img = new Image();
    img.onload = function () {
      if (my !== reqId) return;
      sky.setAttribute("material", { shader: "flat", side: "back", src: url });
      setTimeout(finish, 700);
    };
    img.onerror = function () { finish(); };
    img.src = url;
    setTimeout(finish, 15000);
  }

  /* ---------- stereo sederhana untuk Cardboard ---------- */
  var eyeCam = null;
  function patchRenderer() {
    var r = scene.renderer;
    if (r.__patched) return;
    r.__patched = true;
    var orig = r.render.bind(r);
    var v2 = new THREE.Vector2(), m = new THREE.Matrix4(), t = new THREE.Matrix4();
    r.render = function (s, c) {
      if (!stereo || r.xr.isPresenting) return orig(s, c);
      if (!eyeCam) eyeCam = new THREE.PerspectiveCamera(80, 1, 0.05, 200);
      r.getSize(v2);
      var w = v2.x, h = v2.y, half = w / 2;
      c.updateMatrixWorld(true);
      eyeCam.aspect = half / h;
      eyeCam.updateProjectionMatrix();
      r.setScissorTest(true);
      [-1, 1].forEach(function (sg, i) {
        t.makeTranslation(sg * 0.032, 0, 0);
        m.copy(c.matrixWorld).multiply(t);
        m.decompose(eyeCam.position, eyeCam.quaternion, eyeCam.scale);
        r.setViewport(i * half, 0, half, h);
        r.setScissor(i * half, 0, half, h);
        orig(s, eyeCam);
      });
      r.setScissorTest(false);
      r.setViewport(0, 0, w, h);
    };
  }

  function setStereo(on) {
    stereo = on;
    var box = $("#tourbox");
    box.classList.toggle("cardboard", on);
    $("#exitvr").hidden = !on;
    $("#cardboard").textContent = on ? "Keluar Cardboard" : "Mode Cardboard (layar terbelah)";
    document.body.style.overflow = on ? "hidden" : "";
    gazeEl.setAttribute("visible", on);
    gazeEl.setAttribute("raycaster", "enabled", on);
    if (on) {
      (box.requestFullscreen || box.webkitRequestFullscreen || function () {}).call(box);
      try { screen.orientation.lock("landscape").catch(function () {}); } catch (e) {}
    } else {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      try { screen.orientation.unlock(); } catch (e) {}
    }
    setTimeout(function () { if (scene.resize) scene.resize(); window.dispatchEvent(new Event("resize")); }, 150);
  }

  var Tour = {
    init: function () {
      if (ready) return;
      ready = true;
      var host = $("#tourhost");
      host.innerHTML =
        "<a-scene embedded vr-mode-ui='enabled:false' loading-screen='enabled:false' device-orientation-permission-ui='enabled:false' " +
        "cursor='rayOrigin:mouse' raycaster='objects:.hot;far:60' renderer='antialias:true;colorManagement:true'>" +
        "<a-sky id='sky' radius='60' rotation='0 -90 0' material='shader:flat;color:#fff'></a-sky>" +
        "<a-entity id='cam' camera='fov:78' look-controls='touchEnabled:true;magicWindowTrackingEnabled:true' wasd-controls='enabled:false'>" +
        "<a-entity id='gaze' visible='false' position='0 0 -3' cursor='fuse:true;fuseTimeout:1400' raycaster='objects:.hot;far:20;enabled:false' " +
        "geometry='primitive:ring;radiusInner:0.03;radiusOuter:0.05' material='shader:flat;opacity:.9;transparent:true' " +
        "animation__fuse='property:scale;startEvents:fusing;from:1 1 1;to:.4 .4 .4;dur:1400;easing:linear' " +
        "animation__reset='property:scale;startEvents:mouseleave;to:1 1 1;dur:150'></a-entity></a-entity>" +
        "<a-entity id='hot'></a-entity></a-scene>";
      scene = $("a-scene", host);
      sky = $("#sky", host); camEl = $("#cam", host); hotEl = $("#hot", host); gazeEl = $("#gaze", host);
      fadeEl = $("#fade");
      var start = function () {
        patchRenderer();
        go("tamu");
      };
      if (scene.hasLoaded) start(); else scene.addEventListener("loaded", start);

      /* A-Frame menyimpan posisi kanvas saat init; perbarui sebelum tiap sentuhan agar ketukan tepat sasaran. */
      var refreshBounds = function () {
        var c = scene.components && scene.components.cursor;
        if (c && c.updateCanvasBounds) c.updateCanvasBounds();
      };
      ["mousemove", "mousedown", "touchstart", "pointerdown"].forEach(function (ev) { host.addEventListener(ev, refreshBounds, true); });
      window.addEventListener("resize", refreshBounds);
      window.addEventListener("scroll", refreshBounds, { passive: true });

      $("#cardboard").addEventListener("click", function () { setStereo(!stereo); });
      $("#exitvr").addEventListener("click", function () { setStereo(false); });
      document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement && stereo) setStereo(false); });

      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        var gb = $("#gyro"); gb.hidden = false;
        gb.addEventListener("click", function () {
          DeviceOrientationEvent.requestPermission().then(function (s) { if (s === "granted") gb.hidden = true; }).catch(function () {});
        });
      }
    },
    setActive: function (on) {
      active = on;
      if (!scene || !scene.hasLoaded) return;
      if (on) { scene.play(); if (scene.resize) scene.resize(); } else { if (stereo) setStereo(false); scene.pause(); }
    },
    go: go, look: look, rooms: ROOMS, _state: function () { return { cur: cur, stereo: stereo }; }
  };
  window.Tour = Tour;
})();
