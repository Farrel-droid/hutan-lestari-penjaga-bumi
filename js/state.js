// state.js - bentuk data pemain dan "toko" state sederhana (tanpa DOM, mudah dites).
import { ENERGI, HEALTH_AWAL, PENGATURAN_AWAL, SEKTOR, VERSI_SIMPAN } from './config.js';

/** Buat state pemain baru. */
export function buatStateBaru(nama = 'Pemain', now = Date.now()) {
  return {
    versi: VERSI_SIMPAN,
    nama,
    sekolah: '',
    level: 1,
    xp: 0,            // XP menuju level berikutnya (sisa terbawa)
    totalXp: 0,       // total XP seumur hidup (untuk peringkat)
    health: HEALTH_AWAL,
    energi: { nilai: ENERGI.awal, waktu: now },
    statistik: { tanam: 0, bersihkan: 0, lindungi: 0, kuisBenar: 0, kuisTotal: 0, questSelesai: 0, hariBeruntun: 0 },
    badge: {},        // { idBadge: waktuTerbuka }
    spesies: {},      // { idSpesies: waktuDitemukan }
    quest: null,      // { tanggal, id, progres, selesai }
    sektor: SEKTOR[0].id,
    sektorDikunjungi: [SEKTOR[0].id],
    dunia: {},        // keadaan tiap sektor: petak, sampah, satwa
    kuisTerakhir: [],
    klaimWilayah: null,
    terakhirMain: now,
    pengaturan: { ...PENGATURAN_AWAL },
  };
}

/**
 * Gabungkan data tersimpan dengan bentuk bawaan supaya field baru tidak hilang
 * dan data rusak tidak membuat game error. Mengembalikan null bila tidak valid.
 */
export function pulihkanState(data, now = Date.now()) {
  if (!data || typeof data !== 'object' || typeof data.nama !== 'string') return null;
  const dasar = buatStateBaru(data.nama, now);
  const s = { ...dasar, ...data };
  s.statistik = { ...dasar.statistik, ...(data.statistik || {}) };
  s.energi = { ...dasar.energi, ...(data.energi || {}) };
  s.pengaturan = { ...dasar.pengaturan, ...(data.pengaturan || {}) };
  s.badge = data.badge && typeof data.badge === 'object' ? data.badge : {};
  s.spesies = data.spesies && typeof data.spesies === 'object' ? data.spesies : {};
  s.dunia = data.dunia && typeof data.dunia === 'object' ? data.dunia : {};
  s.sektorDikunjungi = Array.isArray(data.sektorDikunjungi) ? data.sektorDikunjungi : dasar.sektorDikunjungi;
  s.kuisTerakhir = Array.isArray(data.kuisTerakhir) ? data.kuisTerakhir : [];
  if (!SEKTOR.some((k) => k.id === s.sektor)) s.sektor = SEKTOR[0].id;
  // angka wajib valid
  for (const k of ['level', 'xp', 'totalXp', 'health', 'terakhirMain']) {
    if (typeof s[k] !== 'number' || !Number.isFinite(s[k])) s[k] = dasar[k];
  }
  if (s.level < 1) s.level = 1;
  return s;
}

// ---- "Toko" state global: satu state aktif + daftar pendengar ----
let aktif = null;
const pendengar = new Set();

export const ambilState = () => aktif;
export function setState(s) { aktif = s; }

/** Daftarkan fungsi yang dipanggil setiap commit(); mengembalikan fungsi untuk berhenti. */
export function dengarkan(fn) {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
}

/** Beri tahu semua pendengar (UI, penyimpanan) bahwa state berubah. */
export function commit() {
  for (const fn of pendengar) fn(aktif);
}
