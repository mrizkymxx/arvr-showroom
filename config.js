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
    { t: "Tur VR web: pindah ruang lewat hotspot dan buka titik info (Chrome desktop, ketukan mouse)", s: "ok" },
    { t: "Tur VR web: ketukan sentuh pada hotspot (emulasi layar ponsel 390 × 844)", s: "ok" },
    { t: "Mode Cardboard: tampilan dua mata muncul (Chrome desktop)", s: "ok" },
    { t: "Tur VR web di ponsel sungguhan dengan sensor gerak", s: "pending" },
    { t: "Mode Cardboard pada headset sungguhan", s: "pending" },
    { t: "Tombol AR web (Scene Viewer / Quick Look) di ponsel sungguhan", s: "pending" },
    { t: "Proyek VR MilleaLab dibuka di Viewer", s: "pending" }
  ],
  statusLabel: { ok: "Berhasil", pending: "Belum diuji", issue: "Ada kendala" }
};
