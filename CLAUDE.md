# Proyek: Hutan Lestari: Penjaga Bumi (Tugas 9 Game Development, Univ. Esa Unggul)

## Konteks
Game edukasi SDG 15 (Life on Land) untuk siswa 12-18 tahun. Prototype web HTML5 + JavaScript + SVG.
Ini tugas kuliah kelompok: kode harus mudah dipahami mahasiswa, diberi komentar bahasa Indonesia
singkat, dan TIDAK memakai aset (gambar/audio) dari pihak lain. Semua aset dibuat sendiri
(SVG buatan sendiri, suara disintesis lewat Web Audio API).

## Aturan game (jangan diubah tanpa izin)
- XP aksi: Tanam 25, Bersihkan 15, Lindungi 40, Edukasi 20.
- Bonus Daily Quest: XP aksi x1,5 bila aksi sesuai quest; hadiah quest 100/80/120/90 XP.
- Kesehatan hutan: Tanam +2, Bersihkan +1,5, Lindungi +3, Edukasi +1; batas 0-100.
- Decay: jika hari tidak aktif >= 2, kesehatan turun hari_tidak_aktif x 1,5.
- XP naik level: butuh level x 300 XP, sisa XP terbawa.
- Badge: 8 di prototype (target rilis 24). Skenario: Octalysis + Points, Badges, Leaderboards.
- Core loop: Observe -> Act -> Learn -> Reward -> Progress.

## Aturan kerja
- Kerjakan SATU langkah per permintaan; jelaskan perubahan dalam bahasa Indonesia sederhana.
- Sebelum mengubah banyak file, tunjukkan rencana singkat dan tunggu persetujuan.
- Jangan menambah library/framework tanpa bertanya.
- Setelah selesai, jalankan game atau tes, laporkan hasil jujur (termasuk yang belum berfungsi).
- Jangan mengklaim sesuatu sudah selesai jika belum diuji.
