/* Lapisan bisnis: analitik interaksi (tanpa data pribadi) dan Daftar pilihan.
   Event dikirim ke arvr-api.muhammadrizky.tech lalu disimpan di Cloudflare D1. */
(function () {
  "use strict";
  var API = "https://arvr-api.muhammadrizky.tech";
  var sid;
  try { sid = sessionStorage.getItem("ra-sid"); } catch (e) {}
  if (!sid) {
    sid = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    try { sessionStorage.setItem("ra-sid", sid); } catch (e) {}
  }
  var device = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? "mobile" : "desktop";
  var q = [], timer = null;
  function flush() {
    timer = null;
    if (!q.length) return;
    var body = JSON.stringify(q.splice(0, 20));
    // text/plain agar tidak memicu preflight CORS; sendBeacon tetap terkirim saat halaman ditutup
    if (!(navigator.sendBeacon && navigator.sendBeacon(API + "/e", new Blob([body], { type: "text/plain" })))) {
      fetch(API + "/e", { method: "POST", body: body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(function () {});
    }
  }
  function track(type, product, extra) {
    q.push({ sid: sid, type: type, product: product || null, extra: extra || null, device: device });
    if (!timer) timer = setTimeout(flush, 800);
  }
  addEventListener("pagehide", flush);

  /* ---------- Daftar pilihan (localStorage) ---------- */
  var KEY = "ra-wish";
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function write(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} badge(); dispatchEvent(new Event("wishchange")); }
  var wish = {
    list: read,
    has: function (id) { return read().some(function (x) { return x.id === id; }); },
    add: function (id) { var l = read(); if (!l.some(function (x) { return x.id === id; })) { l.push({ id: id, qty: 1 }); write(l); track("wish_add", id); } },
    remove: function (id) { write(read().filter(function (x) { return x.id !== id; })); track("wish_remove", id); },
    toggle: function (id) { if (wish.has(id)) wish.remove(id); else wish.add(id); return wish.has(id); },
    setQty: function (id, n) { var l = read(); l.forEach(function (x) { if (x.id === id) x.qty = Math.max(1, Math.min(99, n | 0)); }); write(l); },
    clear: function () { write([]); },
    count: function () { return read().length; }
  };
  function badge() {
    var n = wish.count();
    Array.prototype.forEach.call(document.querySelectorAll(".wishcount"), function (el) { el.textContent = n ? n : ""; el.hidden = !n; });
  }
  document.addEventListener("DOMContentLoaded", function () {
    badge();
    track("page_view", null, document.body.dataset.page || location.pathname.slice(1, 30));
  });
  window.RA = { api: API, sid: sid, track: track, wish: wish };
})();
