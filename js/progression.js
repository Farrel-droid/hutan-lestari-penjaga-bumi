// progression.js - XP, level, kesehatan, decay, badge, dan Daily Quest (tanpa DOM).
import {
  BADGE, DAFTAR_QUEST, DECAY_MIN_HARI, DECAY_PER_HARI, HEALTH_MAX, HEALTH_MIN, xpUntukLevel,
} from './config.js';

const HARI_MS = 24 * 60 * 60 * 1000;

/** Batasi angka ke rentang [min, maks]. */
export const batasi = (n, min, maks) => Math.min(maks, Math.max(min, n));

/** Ubah kesehatan hutan dengan batas 0-100. */
export function ubahHealth(s, delta) {
  s.health = batasi(Math.round((s.health + delta) * 100) / 100, HEALTH_MIN, HEALTH_MAX);
  return s.health;
}

/**
 * Tambah XP. Sisa XP terbawa ke level berikutnya.
 * @returns {number[]} daftar level baru yang dicapai (kosong bila tidak naik)
 */
export function tambahXp(s, xp) {
  s.xp += xp;
  s.totalXp += xp;
  const naik = [];
  while (s.xp >= xpUntukLevel(s.level)) {
    s.xp -= xpUntukLevel(s.level);
    s.level += 1;
    naik.push(s.level);
  }
  return naik;
}

// ---------- Tanggal ----------
/** Kunci tanggal lokal "YYYY-MM-DD". */
export function kunciTanggal(now) {
  const d = new Date(now);
  const dua = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}

/** Awal hari (00:00 lokal) dari sebuah waktu, dalam ms. */
export function awalHari(now) {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Selisih hari kalender antara dua waktu (b - a), memakai tanggal lokal. */
export function selisihHari(a, b) {
  return Math.round((awalHari(b) - awalHari(a)) / HARI_MS);
}

/** Milidetik tersisa sampai Daily Quest berganti (tengah malam lokal). */
export function sisaWaktuQuest(now) {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - now;
}

// ---------- Decay & sesi ----------
/**
 * Hitung hari tidak aktif lalu terapkan decay: bila >= 2 hari,
 * kesehatan turun hari x 1,5. Juga memperbarui runtutan hari main.
 * Dipanggil sekali saat game dibuka.
 * @returns {{hari:number, decay:number}}
 */
export function mulaiSesi(s, now) {
  const hari = Math.max(0, selisihHari(s.terakhirMain, now));
  let decay = 0;
  if (hari >= DECAY_MIN_HARI) {
    const sebelum = s.health;
    ubahHealth(s, -hari * DECAY_PER_HARI);
    decay = Math.round((sebelum - s.health) * 100) / 100;
  }
  if (hari === 1) s.statistik.hariBeruntun += 1;
  else if (hari > 1 || s.statistik.hariBeruntun < 1) s.statistik.hariBeruntun = 1;
  s.terakhirMain = now;
  return { hari, decay };
}

// ---------- Daily Quest ----------
/** Quest hari itu berputar mengikuti tanggal. */
export function questUntukTanggal(now) {
  const nomorHari = Math.floor(awalHari(now) / HARI_MS);
  return DAFTAR_QUEST[((nomorHari % DAFTAR_QUEST.length) + DAFTAR_QUEST.length) % DAFTAR_QUEST.length];
}

/** Pastikan quest di state adalah quest hari ini; reset bila hari sudah berganti. */
export function pastikanQuest(s, now) {
  const tanggal = kunciTanggal(now);
  if (!s.quest || s.quest.tanggal !== tanggal) {
    s.quest = { tanggal, id: questUntukTanggal(now).id, progres: 0, selesai: false };
  }
  return s.quest;
}

export const definisiQuest = (id) => DAFTAR_QUEST.find((q) => q.id === id) || DAFTAR_QUEST[0];

// ---------- Badge ----------
/**
 * Cek semua badge dan buka yang syaratnya terpenuhi.
 * @returns {object[]} badge yang baru terbuka
 */
export function cekBadge(s, now) {
  const baru = [];
  for (const b of BADGE) {
    if (!s.badge[b.id] && b.nilai(s) >= b.target) {
      s.badge[b.id] = now;
      baru.push(b);
    }
  }
  return baru;
}

/** Progres satu badge: {nilai, target, terbuka, tanggal}. */
export function progresBadge(s, b) {
  return { nilai: Math.min(b.nilai(s), b.target), target: b.target, terbuka: !!s.badge[b.id], tanggal: s.badge[b.id] || null };
}

/** Apakah semua badge sudah terbuka (syarat Klaim Hadiah Wilayah)? */
export const semuaBadgeTerbuka = (s) => BADGE.every((b) => s.badge[b.id]);
