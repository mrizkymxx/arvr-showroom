/* Sumber data tunggal untuk semua halaman. Ukuran dalam milimeter (L x D x T), dari products.json proyek Rizky Atelier. */
window.PRODUCTS = [
  { id: "kursi-lounge", name: "Kursi Lounge", sku: "50377.0", dims: [1090, 920, 780], src: "assets/models/kursi-lounge.glb",
    note: "Sandaran melengkung, jok krem, rangka kayu gelap berornamen emas." },
  { id: "meja-kopi", name: "Meja Kopi", sku: "50378.0", dims: [1300, 1300, 470], src: "assets/models/meja-kopi.glb",
    note: "Meja kopi persegi dengan rak bawah dan ornamen emas." },
  { id: "sofa", name: "Sofa 3 Dudukan", sku: "50375.0", dims: [2500, 920, 780], src: "assets/models/sofa-tiga-dudukan.glb",
    note: "Sofa tiga dudukan dengan bantal dan rangka berornamen." },
  { id: "meja-makan", name: "Meja Makan", sku: "50339.0", dims: [2500, 1300, 760], src: "assets/models/meja-makan.glb",
    note: "Meja makan persegi panjang untuk enam sampai delapan kursi." }
];
window.PRODUCTS.forEach(function (p) { p.thumb = "assets/thumb/" + p.id + ".png"; p.dimText = p.dims.join(" × ") + " mm"; });
