// arvr-api — analitik interaksi AR/VR dan permintaan penawaran untuk showroom Rizky Atelier.
// Muhammad Rizky (231250000522), Proyek Akhir Teknologi AR/VR, UNISNU Jepara.
// Penyimpanan: Cloudflare D1 (tabel events dan requests). Tidak ada data pribadi di events.

const ORIGINS = ["https://arvr.muhammadrizky.tech", "http://localhost:8000", "http://127.0.0.1:8000"];
const TYPES = new Set(["page_view", "product_view", "ar_start", "ar_place", "tour_scene", "tour_info", "wish_add", "wish_remove", "quote_submit"]);
const ID = /^[a-z0-9-]{1,60}$/;

function cors(req) {
  const o = req.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,X-Owner-Key",
    "Vary": "Origin",
  };
}
const json = (req, o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", ...cors(req) } });
const clip = (v, n) => String(v == null ? "" : v).slice(0, n);

const HIT = new Map();
function limited(key, max) {
  const now = Date.now(), w = (HIT.get(key) || []).filter((t) => now - t < 60000);
  w.push(now); HIT.set(key, w); return w.length > max;
}

async function stats(env, days) {
  const since = Date.now() - days * 86400000;
  const q = (sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results);
  const [byType, sessions, funnel, top, daily, tour, device, reqs, reqCount] = await Promise.all([
    q("SELECT type, COUNT(*) n FROM events WHERE ts>=? GROUP BY type", since),
    q("SELECT COUNT(DISTINCT sid) n FROM events WHERE ts>=?", since),
    q(`SELECT type, COUNT(DISTINCT sid) n FROM events WHERE ts>=? AND type IN ('page_view','product_view','ar_start','wish_add','quote_submit') GROUP BY type`, since),
    q(`SELECT product,
         SUM(type='product_view') views, SUM(type='ar_start') ar, SUM(type='ar_place') placed, SUM(type='wish_add') wish
       FROM events WHERE ts>=? AND product IS NOT NULL GROUP BY product ORDER BY views DESC, ar DESC LIMIT 10`, since),
    q(`SELECT date((ts/1000)+25200,'unixepoch') d, COUNT(DISTINCT sid) sesi, SUM(type='ar_start') ar, SUM(type='product_view') views
       FROM events WHERE ts>=? GROUP BY d ORDER BY d`, since),
    q("SELECT extra scene, COUNT(*) n FROM events WHERE ts>=? AND type='tour_scene' GROUP BY extra", since),
    q("SELECT device, COUNT(DISTINCT sid) n FROM events WHERE ts>=? GROUP BY device", since),
    q("SELECT id, ts, nama, kota, items, status FROM requests WHERE ts>=? ORDER BY id DESC LIMIT 10", since),
    q("SELECT COUNT(*) n FROM requests WHERE ts>=?", since),
  ]);
  return {
    days, generated: Date.now(),
    sessions: sessions[0]?.n || 0,
    requestCount: reqCount[0]?.n || 0,
    byType: Object.fromEntries(byType.map((r) => [r.type, r.n])),
    funnel: Object.fromEntries(funnel.map((r) => [r.type, r.n])),
    top, daily, tour,
    device: Object.fromEntries(device.map((r) => [r.device || "?", r.n])),
    requests: reqs.map((r) => {
      const items = JSON.parse(r.items || "[]");
      return { id: r.id, ts: r.ts, nama: r.nama.slice(0, 1) + "***", kota: r.kota, produk: items.length, unit: items.reduce((a, b) => a + b.qty, 0), status: r.status };
    }),
  };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
    const ip = req.headers.get("cf-connecting-ip") || "x";

    if (req.method === "POST" && url.pathname === "/e") {
      if (limited("e" + ip, 120)) return json(req, { ok: false }, 429);
      let b = {}; try { b = JSON.parse(await req.text()); } catch {}
      const list = (Array.isArray(b) ? b : [b]).slice(0, 20);
      const stmts = [];
      for (const e of list) {
        if (!TYPES.has(e.type) || !/^[a-z0-9]{8,32}$/.test(e.sid || "")) continue;
        const product = e.product && ID.test(e.product) ? e.product : null;
        stmts.push(env.DB.prepare("INSERT INTO events (ts,sid,type,product,extra,device) VALUES (?,?,?,?,?,?)")
          .bind(Date.now(), e.sid, e.type, product, clip(e.extra, 40) || null, e.device === "mobile" ? "mobile" : "desktop"));
      }
      if (stmts.length) await env.DB.batch(stmts);
      return json(req, { ok: true, n: stmts.length });
    }

    if (req.method === "POST" && url.pathname === "/quote") {
      if (limited("q" + ip, 5)) return json(req, { ok: false, error: "Terlalu banyak permintaan. Coba lagi sebentar." }, 429);
      let b = {}; try { b = await req.json(); } catch {}
      const nama = clip(b.nama, 60).trim(), kota = clip(b.kota, 60).trim(), kontak = clip(b.kontak, 80).trim(), catatan = clip(b.catatan, 400).trim();
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 30)
        .filter((i) => i && ID.test(i.id || "")).map((i) => ({ id: i.id, qty: Math.max(1, Math.min(99, parseInt(i.qty) || 1)) }));
      if (!nama || !kota) return json(req, { ok: false, error: "Nama dan kota wajib diisi." }, 400);
      if (!items.length) return json(req, { ok: false, error: "Daftar pilihan masih kosong." }, 400);
      const r = await env.DB.prepare("INSERT INTO requests (ts,sid,nama,kota,kontak,items,catatan) VALUES (?,?,?,?,?,?,?) RETURNING id")
        .bind(Date.now(), clip(b.sid, 32) || "x", nama, kota, kontak || null, JSON.stringify(items), catatan || null).first();
      return json(req, { ok: true, id: r.id });
    }

    if (req.method === "GET" && url.pathname === "/stats") {
      const days = Math.max(1, Math.min(90, parseInt(url.searchParams.get("days")) || 30));
      return json(req, await stats(env, days));
    }

    if (req.method === "GET" && url.pathname === "/requests") {
      if (!env.OWNER_KEY || req.headers.get("X-Owner-Key") !== env.OWNER_KEY) return json(req, { ok: false, error: "Kunci pemilik salah." }, 401);
      const r = await env.DB.prepare("SELECT * FROM requests ORDER BY id DESC LIMIT 100").all();
      return json(req, { ok: true, requests: r.results.map((x) => ({ ...x, items: JSON.parse(x.items) })) });
    }

    if (req.method === "GET" && url.pathname === "/") return json(req, { service: "arvr-api", endpoints: ["POST /e", "POST /quote", "GET /stats", "GET /requests (pemilik)"] });
    return json(req, { error: "not found" }, 404);
  },
};
