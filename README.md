# Hutan Lestari: Penjaga Bumi

Game edukasi SDG 15 (Life on Land) berbasis web (HTML5 + JavaScript ES modules + SVG buatan sendiri + Web Audio API).
Tugas 9 Game Development, Universitas Esa Unggul.

## Menjalankan
ES modules tidak jalan dari `file://`, jadi pakai server lokal dari folder proyek:

```
python -m http.server 8080
```
Buka http://localhost:8080 (paling pas di tampilan ponsel 390x844).

## Tes
```
npm test            # 31 tes: logika inti, penyimpanan, SVG, alur UI (DOM tiruan)
npm run simulasi    # simulasi keseimbangan 10 menit
npm run uji-browser # Playwright + screenshot (butuh: npm i -D playwright-core; BELUM pernah dijalankan)
```

## Struktur
| File | Isi |
|---|---|
| `js/config.js` | Semua angka aturan (XP, health, decay, quest, energi), 24 badge, sektor |
| `js/state.js` | Bentuk data pemain + store sederhana |
| `js/storage.js` | localStorage (dibungkus try/catch) |
| `js/progression.js` | XP, level, decay, quest harian, cek badge |
| `js/actions.js` | Aksi Tanam/Bersihkan/Lindungi/Edukasi, energi, ancaman, sektor |
| `js/quiz.js`, `js/species.js` | Bank soal (27) dan spesies (16) |
| `js/scene.js` | Semua gambar SVG (pemandangan, satwa, flora, badge, logo) |
| `js/audio.js` | Efek suara & musik hasil sintesis Web Audio |
| `js/ui.js` | Layar, navigasi, overlay, efek visual |
| `js/cloud.js` | Firebase opsional (lihat `FIREBASE_SETUP.md`) |
| `js/main.js` | Titik masuk |

## Catatan jujur
Lihat `STATUS.md` untuk apa yang sudah diuji dan apa yang belum.

## Laporan
Laporan PDF dibangun otomatis dari kode game: `node scripts/screenshot-laporan.mjs` lalu `node scripts/bangun-laporan.mjs` (butuh `laporan/identitas.json` lokal; folder `laporan/` tidak di-commit).
