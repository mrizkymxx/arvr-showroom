# Rizky Atelier: showroom mebel Jepara dalam AR dan VR

Praktikum Teknologi AR/VR, Program Studi Sistem Informasi, UNISNU Jepara.
Muhammad Rizky, NIM 231250000522. Dosen pengampu: Heru Saputro, M.Kom.

Situs: https://arvr.muhammadrizky.tech

## Isi
- **AR**: penampil model 3D (`<model-viewer>`) dengan tombol AR, skala asli. Android memakai Scene Viewer atau WebXR, iPhone memakai AR Quick Look. Ditambah tautan proyek AR berbasis marker di Assemblr Studio.
- **VR 360°**: dua panorama equirectangular (ruang tamu dan ruang makan) dengan hotspot teleportasi, dua titik info per ruang, sensor gerak, dan mode Cardboard (layar terbelah, tanpa koreksi lensa). Dibangun dengan A-Frame.
- **Video** dan **Bukti**: video YouTube, tabel uji, tangkapan layar, unduhan laporan PDF.

## Mengubah isi
Tautan MilleaLab, tautan YouTube, dan tabel hasil uji ada di `config.js`. Posisi hotspot dan teks info ada di `js/tour.js` (bujur dan lintang dalam derajat, dibaca dari panorama).

## Aset
Model 3D dan scene Blender adalah milik penulis (proyek Rizky Atelier). Panorama dirender sendiri dengan Blender Cycles (4096 x 2048). Model adalah rekonstruksi visual dari katalog mebel klasik, bukan CAD pabrikan. Model dikurangi jumlah segitiganya (Decimate) agar ringan.

## Pustaka
A-Frame 1.6.0 (MIT) dan @google/model-viewer 3.5.0 (Apache-2.0), disalin ke `vendor/` agar situs tidak bergantung pada CDN.

## Uji lokal
`python -m http.server 8000`, lalu buka http://127.0.0.1:8000. Skrip uji otomatis ada di `tools/` (Chrome + CDP).
