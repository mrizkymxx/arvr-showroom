/* Konfigurasi situs. Ubah nilai di sini lalu push; tidak perlu menyentuh kode lain. */
window.SITE = {
  links: {
    ar: "https://asblr.com/kHcr4vY",
    millealab: "",          // tautan atau kode kelas MilleaLab
    youtube: ""             // contoh: "https://www.youtube.com/watch?v=XXXXXXXXXXX"
  },
  tests: [
    { t: "Marker AR (Assemblr) terdeteksi di ponsel; marker ditampilkan pada layar monitor", s: "ok" },
    { t: "Objek 3D Assemblr muncul stabil saat sudut kamera berubah", s: "ok" },
    { t: "Marker dicetak pada kertas lalu dipindai", s: "pending" },
    { t: "Label teks melayang pada objek AR Assemblr terbaca", s: "pending" },
    { t: "Tur 360°: pindah ruang lewat hotspot dan buka info produk (Chrome desktop)", s: "ok" },
    { t: "Tur 360°: ketukan sentuh pada hotspot (emulasi layar ponsel 390 × 844)", s: "ok" },
    { t: "Mode Cardboard: tampilan dua mata muncul (Chrome desktop)", s: "ok" },
    { t: "Tur 360° di ponsel sungguhan dengan sensor gerak", s: "pending" },
    { t: "Mode Cardboard pada headset sungguhan", s: "pending" },
    { t: "Coba di ruanganmu: penempatan beberapa furnitur lewat WebXR di Android sungguhan", s: "pending" },
    { t: "Coba di ruanganmu: AR Quick Look satu produk di iPhone sungguhan", s: "pending" },
    { t: "Proyek VR MilleaLab dibuka di Viewer", s: "pending" }
  ],
  statusLabel: { ok: "Berhasil", pending: "Belum diuji", issue: "Ada kendala" }
};
