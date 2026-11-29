# Status jujur proyek (per pembuatan awal)

## Sudah diuji (otomatis, di Node.js)
- 31 tes lolos (`npm test`): XP aksi dan bonus quest ×1,5, hadiah quest, kesehatan 0–100, level up dengan sisa XP, decay, runtutan hari,
  pergantian quest, 24 badge, energi, kuis (tidak mengulang, menyesuaikan level), sektor, hadiah wilayah, simpan/muat, storage rusak/tidak ada.
- SVG semua sektor dan spesies valid (tag seimbang, tanpa NaN/undefined).
- Alur UI lewat DOM tiruan: login → menu → game → tanam/bersihkan/lindungi → kuis → pause → badge/spesies → profil → reset.

## BELUM diuji
- **Tidak pernah dibuka di browser sungguhan.** Server lokal dan instalasi Playwright diblokir di sesi pembuatan, sehingga tampilan visual,
  animasi CSS, tata letak ponsel (360/390/430 px, landscape), dan kontras warna **belum diverifikasi secara visual**.
  Jalankan `python -m http.server 8080`, buka di ponsel/Chrome DevTools, lalu `npm run uji-browser` (lihat README).
- **Audio** (Web Audio): kode ditulis, belum pernah didengar. Kualitas nada mungkin perlu disetel.
- **Firebase**: belum diuji; email/password belum diimplementasikan (hanya anonim).
- Layar: Splash, Login, Menu, Gameplay, Pause, Quest, Badge + Detail, Peringkat, Profil + Edit, Koleksi Spesies, Hadiah Wilayah, Pengaturan sudah ada di kode.
- Langkah 10 (Unity) dan Langkah Akhir (sinkron laporan) **tidak dikerjakan**: Unity hanya bila dosen mewajibkan, dan file laporan PDF tidak ada.

## Hal yang saya tambahkan di luar CLAUDE.md (perlu persetujuan Anda)
- Sistem **energi** (maks 10, pulih 1 per 20 dtk, biaya 1/aksi). Hadiah wilayah **500 XP**. Badge langsung **24** (bukan 8 di prototype).
- Kuis salah: tidak ada XP/kesehatan, tapi energi tetap terpakai.
- Definisi "hari tidak aktif" = selisih hari kalender (lokal) antara main terakhir dan sekarang.
- Peringkat offline memakai pemain contoh (bukan pemain sungguhan).

## Hasil simulasi keseimbangan (`npm run simulasi`, 10 menit, 300 pemain/profil)
| Profil | Aksi berhasil | XP rata-rata | Level | Kesehatan akhir | Ditolak energi |
|---|---|---|---|---|---|
| Cepat | 39,2 | 976 | 2–3 | 100 | 87% |
| Normal | 39,2 | 975 | 2–3 | 100 | 66% |
| Santai | 38,9 | 973 | 2–3 | 100 | 17% |

Temuan:
1. **Energi terlalu ketat untuk pemain aktif**: total aksi dibatasi ±39 per 10 menit berapa pun kecepatan bermain; pemain cepat ditolak 87% dari percobaan.
2. **Kesehatan hutan mentok 100** dalam 10 menit (rata-rata +~1,9 per aksi dari awal 50), sehingga badge "Hutan Prima" dan indikator kesehatan kehilangan makna.
3. **Badge terlalu mudah di awal**: ±12 dari 24 terbuka dalam 10 menit pertama.

Usulan (BELUM diterapkan; angka di CLAUDE.md tidak diubah):
- `ENERGI.max` 10 → 15 dan `regenMs` 20 000 → 10 000 (±75–90 aksi per 10 menit), atau biaya Edukasi 0 supaya belajar tidak "mahal".
- Tambah penalti kesehatan bila sampah dibiarkan menumpuk / satwa terancam tidak ditolong (mekanik baru), agar kesehatan tidak hanya naik.
- Naikkan target badge awal (mis. tanam 25/100, bersihkan 25/100) atau tambah syarat waktu.
