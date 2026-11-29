// actions.js - logika aksi pemain (Tanam, Bersihkan, Lindungi, Edukasi) dan keadaan dunia.
// Tidak menyentuh DOM, sehingga mudah dites dan disimulasikan.
import {
  BONUS_QUEST, ENERGI, HADIAH_WILAYAH_XP, HEALTH_AKSI, JUMLAH_PETAK, LANGKAH_TUMBUH, MAKS_SAMPAH,
  PELUANG_TEMUAN, SEKTOR, SPAWN, XP_AKSI,
} from './config.js';
import {
  cekBadge, definisiQuest, pastikanQuest, semuaBadgeTerbuka, tambahXp, ubahHealth,
} from './progression.js';
import { catatSoal, pilihSoal } from './quiz.js';
import { SPESIES } from './species.js';

export const DAFTAR_AKSI = ['tanam', 'bersihkan', 'lindungi', 'edukasi'];

/** Data sektor aktif. */
export const sektorAktif = (s) => SEKTOR.find((k) => k.id === s.sektor) || SEKTOR[0];

// ---------- Energi ----------
/** Pulihkan energi sesuai waktu yang berlalu (1 poin tiap ENERGI.regenMs). */
export function pulihkanEnergi(s, now) {
  const e = s.energi;
  if (e.nilai >= ENERGI.max) { e.nilai = ENERGI.max; e.waktu = now; return; }
  const tik = Math.floor((now - e.waktu) / ENERGI.regenMs);
  if (tik > 0) {
    e.nilai = Math.min(ENERGI.max, e.nilai + tik);
    e.waktu = e.nilai >= ENERGI.max ? now : e.waktu + tik * ENERGI.regenMs;
  }
}

/** Detik sampai energi bertambah 1 (0 bila penuh). */
export function detikEnergiBerikut(s, now) {
  if (s.energi.nilai >= ENERGI.max) return 0;
  return Math.max(0, Math.ceil((s.energi.waktu + ENERGI.regenMs - now) / 1000));
}

// ---------- Dunia ----------
/** Ambil (atau buat) keadaan dunia untuk sektor aktif. */
export function duniaAktif(s, rng = Math.random) {
  if (!s.dunia[s.sektor]) {
    const k = sektorAktif(s);
    const d = {
      petak: Array.from({ length: JUMLAH_PETAK }, () => ({ s: 'kosong', g: 0 })),
      sampah: [],
      satwa: { id: k.satwa[0], terancam: false },
    };
    for (let i = 0; i < 3; i++) tambahSampah(d, rng);
    s.dunia[s.sektor] = d;
  }
  return s.dunia[s.sektor];
}

/** Tambah satu sampah di slot kosong. Mengembalikan true bila berhasil. */
function tambahSampah(d, rng) {
  if (d.sampah.length >= MAKS_SAMPAH) return false;
  const terpakai = new Set(d.sampah.map((x) => x.slot));
  const bebas = [...Array(MAKS_SAMPAH).keys()].filter((i) => !terpakai.has(i));
  d.sampah.push({ slot: bebas[Math.floor(rng() * bebas.length)], jenis: Math.floor(rng() * 3) });
  return true;
}

/** Munculkan ancaman pada satwa sektor (pilih satwa acak). */
function ancamSatwa(d, k, rng) {
  if (d.satwa.terancam) return false;
  d.satwa = { id: k.satwa[Math.floor(rng() * k.satwa.length)], terancam: true };
  return true;
}

/** Spawn ancaman baru setelah aksi; makin tinggi tingkat ancaman sektor, makin sering. */
function spawnSetelahAksi(s, rng) {
  const k = sektorAktif(s);
  const d = duniaAktif(s, rng);
  const t = k.ancaman - 1;
  if (rng() < Math.min(SPAWN.sampahMaks, SPAWN.sampahDasar + SPAWN.sampahPerTingkat * t)) tambahSampah(d, rng);
  if (rng() < SPAWN.satwaDasar + SPAWN.satwaPerTingkat * t) ancamSatwa(d, k, rng);
}

/** "Tik" waktu nyata: ancaman bisa muncul sendiri walau pemain diam. Mengembalikan true bila dunia berubah. */
export function tikDunia(s, now, rng = Math.random) {
  pulihkanEnergi(s, now);
  const k = sektorAktif(s);
  const d = duniaAktif(s, rng);
  let berubah = false;
  const t = k.ancaman;
  if (rng() < SPAWN.tikSampah * (0.6 + 0.2 * t)) berubah = tambahSampah(d, rng) || berubah;
  if (rng() < SPAWN.tikSatwa * (0.6 + 0.2 * t)) berubah = ancamSatwa(d, k, rng) || berubah;
  return berubah;
}

/** Ganti sektor aktif bila sudah terbuka. */
export function pilihSektor(s, id) {
  const k = SEKTOR.find((x) => x.id === id);
  if (!k) return { ok: false, alasan: 'tidakAda' };
  if (s.level < k.levelBuka) return { ok: false, alasan: 'terkunci', levelBuka: k.levelBuka };
  s.sektor = id;
  if (!s.sektorDikunjungi.includes(id)) s.sektorDikunjungi.push(id);
  duniaAktif(s);
  return { ok: true };
}

/** Temukan spesies baru (acak) dari sektor aktif; null bila gagal / semua sudah ditemukan. */
function temukanSpesies(s, now, rng, daftarId = null) {
  const k = sektorAktif(s);
  const asal = daftarId || [...k.flora, ...k.satwa];
  const belum = asal.filter((id) => !s.spesies[id]);
  if (belum.length === 0) return null;
  const id = belum[Math.floor(rng() * belum.length)];
  s.spesies[id] = now;
  return SPESIES.find((x) => x.id === id) || null;
}

// ---------- Edukasi ----------
/** Ambil soal kuis sesuai level dan catat agar tidak langsung berulang. */
export function mulaiKuis(s, rng = Math.random) {
  const soal = pilihSoal(s, rng);
  catatSoal(s, soal.id);
  return soal;
}

// ---------- Aksi utama ----------
/**
 * Lakukan satu aksi. Mengubah state s dan mengembalikan ringkasan hasil.
 * Untuk 'edukasi', opsi.benar menyatakan jawaban kuis benar atau tidak.
 * @returns {object} {ok, alasan?, xp, bonus, health, levelBaru[], badgeBaru[], questSelesai, spesiesBaru, ...}
 */
export function lakukanAksi(s, jenis, { now = Date.now(), rng = Math.random, benar = true } = {}) {
  if (!DAFTAR_AKSI.includes(jenis)) return { ok: false, alasan: 'aksiTidakDikenal' };
  pulihkanEnergi(s, now);
  const d = duniaAktif(s, rng);
  if (s.energi.nilai < ENERGI.biaya) return { ok: false, alasan: 'energi' };
  if (jenis === 'bersihkan' && d.sampah.length === 0) return { ok: false, alasan: 'tidakAdaSampah' };
  if (jenis === 'lindungi' && !d.satwa.terancam) return { ok: false, alasan: 'tidakAdaAncaman' };

  // bayar energi
  if (s.energi.nilai >= ENERGI.max) s.energi.waktu = now;
  s.energi.nilai -= ENERGI.biaya;

  const hasil = {
    ok: true, jenis, xp: 0, bonus: false, health: 0, levelBaru: [], badgeBaru: [],
    questSelesai: null, spesiesBaru: null, plotIdx: null, sampahSlot: null, tumbuh: [], benar: true,
  };

  // bibit lama tumbuh sedikit tiap aksi
  for (const [i, p] of d.petak.entries()) {
    if (p.s === 'bibit' && ++p.g >= LANGKAH_TUMBUH) { p.s = 'pohon'; hasil.tumbuh.push(i); }
  }

  let berhasil = true;
  if (jenis === 'edukasi') {
    s.statistik.kuisTotal += 1;
    hasil.benar = !!benar;
    berhasil = !!benar;
    if (benar) s.statistik.kuisBenar += 1;
  }

  if (berhasil) {
    // efek pada dunia
    if (jenis === 'tanam') {
      const kosong = d.petak.map((p, i) => (p.s === 'kosong' ? i : -1)).filter((i) => i >= 0);
      if (kosong.length) {
        const i = kosong[Math.floor(rng() * kosong.length)];
        d.petak[i] = { s: 'bibit', g: 0 };
        hasil.plotIdx = i;
      }
      s.statistik.tanam += 1;
    } else if (jenis === 'bersihkan') {
      const i = Math.floor(rng() * d.sampah.length);
      hasil.sampahSlot = d.sampah[i].slot;
      d.sampah.splice(i, 1);
      s.statistik.bersihkan += 1;
    } else if (jenis === 'lindungi') {
      d.satwa.terancam = false;
      s.statistik.lindungi += 1;
      if (!s.spesies[d.satwa.id]) {
        s.spesies[d.satwa.id] = now;
        hasil.spesiesBaru = SPESIES.find((x) => x.id === d.satwa.id) || null;
      }
    }
    if (!hasil.spesiesBaru && jenis !== 'lindungi' && rng() < PELUANG_TEMUAN) {
      hasil.spesiesBaru = temukanSpesies(s, now, rng);
    }

    // XP + bonus Daily Quest
    const q = pastikanQuest(s, now);
    const def = definisiQuest(q.id);
    const aktifQuest = !q.selesai && def.aksi === jenis;
    hasil.bonus = aktifQuest;
    hasil.xp = Math.round(XP_AKSI[jenis] * (aktifQuest ? BONUS_QUEST : 1));
    hasil.levelBaru.push(...tambahXp(s, hasil.xp));
    hasil.health = HEALTH_AKSI[jenis];
    ubahHealth(s, HEALTH_AKSI[jenis]);

    if (aktifQuest) {
      q.progres += 1;
      if (q.progres >= def.target) {
        q.selesai = true;
        s.statistik.questSelesai += 1;
        hasil.questSelesai = { judul: def.judul, hadiah: def.hadiah };
        hasil.levelBaru.push(...tambahXp(s, def.hadiah));
      }
    }
  }

  spawnSetelahAksi(s, rng);
  hasil.badgeBaru = cekBadge(s, now);
  return hasil;
}

/** Klaim hadiah wilayah: hanya bila semua badge terbuka dan belum pernah diklaim. */
export function klaimHadiahWilayah(s, now = Date.now()) {
  if (s.klaimWilayah) return { ok: false, alasan: 'sudahDiklaim' };
  if (!semuaBadgeTerbuka(s)) return { ok: false, alasan: 'belumSemuaBadge' };
  s.klaimWilayah = now;
  const levelBaru = tambahXp(s, HADIAH_WILAYAH_XP);
  return { ok: true, xp: HADIAH_WILAYAH_XP, levelBaru, badgeBaru: cekBadge(s, now) };
}
