-- Skema analitik dan permintaan penawaran showroom AR/VR Rizky Atelier
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,            -- epoch ms
  sid TEXT NOT NULL,              -- id sesi acak per tab, tanpa data pribadi
  type TEXT NOT NULL,             -- page_view, product_view, ar_start, ar_place, tour_scene, tour_info, wish_add, wish_remove, quote_submit
  product TEXT,                   -- id produk bila relevan
  extra TEXT,                     -- detail kecil (halaman, mode AR, nama scene)
  device TEXT                     -- mobile / desktop
);
CREATE INDEX IF NOT EXISTS ix_events_type ON events(type);
CREATE INDEX IF NOT EXISTS ix_events_ts ON events(ts);
CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  sid TEXT NOT NULL,
  nama TEXT NOT NULL,
  kota TEXT NOT NULL,
  kontak TEXT,
  items TEXT NOT NULL,            -- JSON [{id, qty}]
  catatan TEXT,
  status TEXT NOT NULL DEFAULT 'baru'
);
