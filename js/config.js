// config.js - SEMUA konstanta aturan game ada di sini (sesuai CLAUDE.md).
// Jangan ubah angka bertanda [ATURAN] tanpa persetujuan dosen/kelompok.

export const VERSI_SIMPAN = 1;
export const KUNCI_SIMPAN = 'hutan-lestari-v1';

// ---------- XP & Level ----------
// [ATURAN] XP dasar tiap aksi
export const XP_AKSI = { tanam: 25, bersihkan: 15, lindungi: 40, edukasi: 20 };
// [ATURAN] Pengali XP jika aksi sesuai Daily Quest yang sedang aktif
export const BONUS_QUEST = 1.5;
// [ATURAN] XP untuk naik dari level L ke L+1 = L x 300, sisa XP terbawa
export const XP_PER_LEVEL = 300;
export const xpUntukLevel = (level) => level * XP_PER_LEVEL;

// ---------- Kesehatan hutan ----------
// [ATURAN] Tambahan kesehatan per aksi
export const HEALTH_AKSI = { tanam: 2, bersihkan: 1.5, lindungi: 3, edukasi: 1 };
export const HEALTH_MIN = 0;
export const HEALTH_MAX = 100;
export const HEALTH_AWAL = 50;
// [ATURAN] Decay: jika hari tidak aktif >= 2, kesehatan turun hari x 1,5
export const DECAY_MIN_HARI = 2;
export const DECAY_PER_HARI = 1.5;

// ---------- Energi (TAMBAHAN, bukan di CLAUDE.md: perlu persetujuan) ----------
export const ENERGI = { max: 10, awal: 10, biaya: 1, regenMs: 20000 };

// ---------- Dunia / ancaman ----------
export const JUMLAH_PETAK = 6;      // petak tanam per sektor
export const MAKS_SAMPAH = 6;       // slot sampah per sektor
export const LANGKAH_TUMBUH = 3;    // bibit jadi pohon setelah 3 aksi berikutnya
export const PELUANG_TEMUAN = 0.35; // peluang menemukan spesies baru lewat aksi
// Peluang muncul ancaman baru setelah tiap aksi, naik sesuai tingkat ancaman sektor
export const SPAWN = {
  sampahDasar: 0.45, sampahPerTingkat: 0.12, sampahMaks: 0.9,
  satwaDasar: 0.25, satwaPerTingkat: 0.08,
  // peluang tambahan tiap "tik" waktu nyata (setiap TIK_MS)
  tikSampah: 0.35, tikSatwa: 0.15,
};
export const TIK_MS = 10000;

// ---------- Daily Quest ----------
// [ATURAN] Hadiah quest 100/80/120/90 XP (urutan: tanam, bersihkan, lindungi, edukasi)
export const DAFTAR_QUEST = [
  { id: 'q-tanam',     aksi: 'tanam',     target: 5, hadiah: 100, judul: 'Penanam Hari Ini',  teks: 'Tanam 5 bibit pohon' },
  { id: 'q-bersihkan', aksi: 'bersihkan', target: 6, hadiah: 80,  judul: 'Pasukan Bersih',    teks: 'Bersihkan 6 sampah' },
  { id: 'q-lindungi',  aksi: 'lindungi',  target: 3, hadiah: 120, judul: 'Penjaga Satwa',     teks: 'Lindungi 3 satwa dari ancaman' },
  { id: 'q-edukasi',   aksi: 'edukasi',   target: 4, hadiah: 90,  judul: 'Murid Alam',        teks: 'Jawab benar 4 kuis' },
];

// ---------- Hadiah wilayah (TAMBAHAN: perlu persetujuan) ----------
export const HADIAH_WILAYAH_XP = 500;

// ---------- Sektor (wilayah hutan) ----------
// ancaman = tingkat ancaman 1..4 (makin tinggi, makin sering muncul sampah/pemburu)
export const SEKTOR = [
  { id: 'sumatra', nama: 'Rimba Sumatra', levelBuka: 1, ancaman: 1,
    langit: ['#8fd3f4', '#e6f7d9'], bukit: '#4f8a3c', tanah: '#6f9c3d', tanah2: '#5a8230',
    pohon: { bentuk: 'bulat', daun: '#2e7d32', daun2: '#43a047', batang: '#6d4c41' },
    satwa: ['harimau', 'orangutan'], flora: ['rafflesia', 'bunga-bangkai'] },
  { id: 'kalimantan', nama: 'Hutan Kalimantan', levelBuka: 3, ancaman: 2,
    langit: ['#7ec8e3', '#d4f0c0'], bukit: '#2f6b3a', tanah: '#5b8a3a', tanah2: '#46702c',
    pohon: { bentuk: 'tinggi', daun: '#1b5e20', daun2: '#388e3c', batang: '#5d4037' },
    satwa: ['orangutan', 'bekantan', 'rangkong'], flora: ['anggrek-hitam', 'meranti'] },
  { id: 'jawa', nama: 'Pegunungan Jawa', levelBuka: 5, ancaman: 3,
    langit: ['#ffd7a8', '#f3f0c6'], bukit: '#6b7f4a', tanah: '#8a9a45', tanah2: '#738336',
    pohon: { bentuk: 'cemara', daun: '#33691e', daun2: '#558b2f', batang: '#795548' },
    satwa: ['owa-jawa', 'elang-jawa'], flora: ['edelweis', 'rasamala'] },
  { id: 'papua', nama: 'Rimba Papua', levelBuka: 7, ancaman: 4,
    langit: ['#a5b4fc', '#fde9c9'], bukit: '#3b6e57', tanah: '#7a8f3a', tanah2: '#63792c',
    pohon: { bentuk: 'palem', daun: '#2e7d32', daun2: '#66bb6a', batang: '#8d6e63' },
    satwa: ['cendrawasih', 'kasuari'], flora: ['matoa', 'sagu'] },
];

// ---------- Badge (24, semua otomatis dari statistik) ----------
// nilai(s) = angka progres pemain; terbuka bila nilai >= target
export const BADGE = [
  { id: 'b-tanam-1',  nama: 'Bibit Pertama',     kat: 'tanam',    target: 1,  teks: 'Tanam 1 bibit',            nilai: (s) => s.statistik.tanam },
  { id: 'b-tanam-10', nama: 'Penanam Tekun',     kat: 'tanam',    target: 10, teks: 'Tanam 10 bibit',           nilai: (s) => s.statistik.tanam },
  { id: 'b-tanam-50', nama: 'Pembangun Hutan',   kat: 'tanam',    target: 50, teks: 'Tanam 50 bibit',           nilai: (s) => s.statistik.tanam },
  { id: 'b-bersih-1',  nama: 'Pemungut Pertama', kat: 'bersihkan', target: 1,  teks: 'Bersihkan 1 sampah',      nilai: (s) => s.statistik.bersihkan },
  { id: 'b-bersih-10', nama: 'Pembersih Handal', kat: 'bersihkan', target: 10, teks: 'Bersihkan 10 sampah',     nilai: (s) => s.statistik.bersihkan },
  { id: 'b-bersih-50', nama: 'Penjaga Kebersihan', kat: 'bersihkan', target: 50, teks: 'Bersihkan 50 sampah',   nilai: (s) => s.statistik.bersihkan },
  { id: 'b-lindung-1',  nama: 'Pelindung Satwa', kat: 'lindungi', target: 1,  teks: 'Lindungi 1 satwa',         nilai: (s) => s.statistik.lindungi },
  { id: 'b-lindung-5',  nama: 'Sahabat Satwa',   kat: 'lindungi', target: 5,  teks: 'Lindungi 5 satwa',         nilai: (s) => s.statistik.lindungi },
  { id: 'b-lindung-20', nama: 'Pahlawan Satwa',  kat: 'lindungi', target: 20, teks: 'Lindungi 20 satwa',        nilai: (s) => s.statistik.lindungi },
  { id: 'b-kuis-1',  nama: 'Murid Rajin',        kat: 'kuis',     target: 1,  teks: 'Jawab benar 1 kuis',       nilai: (s) => s.statistik.kuisBenar },
  { id: 'b-kuis-10', nama: 'Cendekia Hutan',     kat: 'kuis',     target: 10, teks: 'Jawab benar 10 kuis',      nilai: (s) => s.statistik.kuisBenar },
  { id: 'b-kuis-30', nama: 'Profesor Alam',      kat: 'kuis',     target: 30, teks: 'Jawab benar 30 kuis',      nilai: (s) => s.statistik.kuisBenar },
  { id: 'b-level-3',  nama: 'Penjaga Muda',      kat: 'level',    target: 3,  teks: 'Capai level 3',            nilai: (s) => s.level },
  { id: 'b-level-5',  nama: 'Penjaga Hutan',     kat: 'level',    target: 5,  teks: 'Capai level 5',            nilai: (s) => s.level },
  { id: 'b-level-10', nama: 'Penjaga Bumi',      kat: 'level',    target: 10, teks: 'Capai level 10',           nilai: (s) => s.level },
  { id: 'b-sehat-80',  nama: 'Hutan Sehat',      kat: 'health',   target: 80, teks: 'Kesehatan hutan 80 atau lebih',  nilai: (s) => Math.floor(s.health) },
  { id: 'b-sehat-100', nama: 'Hutan Prima',      kat: 'health',   target: 100, teks: 'Kesehatan hutan mencapai 100',  nilai: (s) => Math.floor(s.health) },
  { id: 'b-quest-1', nama: 'Quest Pertama',      kat: 'quest',    target: 1,  teks: 'Selesaikan 1 Daily Quest', nilai: (s) => s.statistik.questSelesai },
  { id: 'b-quest-5', nama: 'Pemburu Quest',      kat: 'quest',    target: 5,  teks: 'Selesaikan 5 Daily Quest', nilai: (s) => s.statistik.questSelesai },
  { id: 'b-spesies-4',  nama: 'Kolektor Spesies', kat: 'spesies', target: 4,  teks: 'Temukan 4 spesies',       nilai: (s) => Object.keys(s.spesies).length },
  { id: 'b-spesies-12', nama: 'Ahli Spesies',    kat: 'spesies',  target: 12, teks: 'Temukan 12 spesies',       nilai: (s) => Object.keys(s.spesies).length },
  { id: 'b-sektor-2', nama: 'Penjelajah',        kat: 'sektor',   target: 2,  teks: 'Kunjungi 2 sektor',        nilai: (s) => s.sektorDikunjungi.length },
  { id: 'b-sektor-4', nama: 'Penguasa Nusantara', kat: 'sektor',  target: 4,  teks: 'Kunjungi semua 4 sektor',  nilai: (s) => s.sektorDikunjungi.length },
  { id: 'b-hari-3',  nama: 'Konsisten',          kat: 'hari',     target: 3,  teks: 'Main 3 hari berturut-turut', nilai: (s) => s.statistik.hariBeruntun },
];

// ---------- Pengaturan bawaan ----------
export const PENGATURAN_AWAL = { suara: true, musik: true, volume: 0.7, kurangiAnimasi: false };

// ---------- Papan peringkat contoh (mode offline) ----------
export const PERINGKAT_CONTOH = {
  global: [
    { nama: 'Rani', skor: 5200 }, { nama: 'Bima', skor: 3900 }, { nama: 'Salsa', skor: 2750 },
    { nama: 'Dewa', skor: 1800 }, { nama: 'Putri', skor: 1100 }, { nama: 'Andi', skor: 650 },
    { nama: 'Mei', skor: 300 },
  ],
  sekolah: [
    { nama: 'Kevin', skor: 2100 }, { nama: 'Nadia', skor: 1500 }, { nama: 'Raka', skor: 900 },
    { nama: 'Sinta', skor: 500 }, { nama: 'Yoga', skor: 220 },
  ],
};
