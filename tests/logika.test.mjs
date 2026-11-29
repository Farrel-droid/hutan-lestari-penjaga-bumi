// Tes logika inti memakai node:test bawaan Node.js (tanpa library tambahan).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BADGE, DAFTAR_QUEST, ENERGI, HADIAH_WILAYAH_XP, HEALTH_AKSI, SEKTOR, XP_AKSI, xpUntukLevel,
} from '../js/config.js';
import { buatStateBaru, pulihkanState } from '../js/state.js';
import {
  cekBadge, kunciTanggal, mulaiSesi, pastikanQuest, semuaBadgeTerbuka, tambahXp, ubahHealth,
} from '../js/progression.js';
import {
  duniaAktif, klaimHadiahWilayah, lakukanAksi, pilihSektor, pulihkanEnergi,
} from '../js/actions.js';
import { BANK_SOAL, pilihSoal } from '../js/quiz.js';
import { hapus, muat, simpan } from '../js/storage.js';

const HARI = 24 * 3600 * 1000;
const T0 = new Date(2026, 0, 5, 10, 0, 0).getTime(); // 5 Jan 2026, 10:00 lokal

/** RNG deterministik sederhana (LCG) agar tes stabil. */
function rngBenih(n = 1) { let x = n; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; }
/** State baru dengan quest dinonaktifkan (supaya bonus tidak ikut campur kecuali dites). */
function stateTanpaQuest(now = T0) {
  const s = buatStateBaru('Uji', now);
  pastikanQuest(s, now); s.quest.selesai = true;
  return s;
}
/** Pastikan ada target untuk setiap aksi pada sektor aktif. */
function siapkanDunia(s, rng) {
  const d = duniaAktif(s, rng);
  if (!d.sampah.length) d.sampah.push({ slot: 0, jenis: 0 });
  d.satwa.terancam = true;
}

test('XP dasar tiap aksi sesuai aturan (25/15/40/20)', () => {
  for (const [jenis, xp] of Object.entries(XP_AKSI)) {
    const s = stateTanpaQuest(); const rng = rngBenih(3); siapkanDunia(s, rng);
    const h = lakukanAksi(s, jenis, { now: T0, rng });
    assert.equal(h.ok, true); assert.equal(h.xp, xp); assert.equal(h.bonus, false);
  }
});

test('Bonus Daily Quest: XP x1,5 bila aksi sesuai quest aktif', () => {
  const s = buatStateBaru('Uji', T0); const rng = rngBenih(5);
  pastikanQuest(s, T0);
  const aksi = DAFTAR_QUEST.find((q) => q.id === s.quest.id).aksi;
  siapkanDunia(s, rng);
  const h = lakukanAksi(s, aksi, { now: T0, rng });
  assert.equal(h.bonus, true); assert.equal(h.xp, Math.round(XP_AKSI[aksi] * 1.5));
  // aksi lain tidak mendapat bonus
  const lain = Object.keys(XP_AKSI).find((a) => a !== aksi);
  const h2 = lakukanAksi(s, lain, { now: T0, rng });
  assert.equal(h2.xp, XP_AKSI[lain]);
});

test('Hadiah quest 100/80/120/90 dan quest selesai diberi hadiah sekali', () => {
  assert.deepEqual(DAFTAR_QUEST.map((q) => q.hadiah), [100, 80, 120, 90]);
  const s = buatStateBaru('Uji', T0); const rng = rngBenih(9); s.energi.nilai = 99;
  pastikanQuest(s, T0);
  const def = DAFTAR_QUEST.find((q) => q.id === s.quest.id);
  let selesai = 0;
  for (let i = 0; i < def.target + 3; i++) {
    siapkanDunia(s, rng);
    const h = lakukanAksi(s, def.aksi, { now: T0, rng, benar: true });
    if (h.questSelesai) { selesai++; assert.equal(h.questSelesai.hadiah, def.hadiah); }
  }
  assert.equal(selesai, 1); assert.equal(s.quest.selesai, true); assert.equal(s.statistik.questSelesai, 1);
});

test('Kesehatan hutan naik sesuai aksi dan dibatasi 0-100', () => {
  const s = stateTanpaQuest(); const rng = rngBenih(2); siapkanDunia(s, rng);
  s.health = 50;
  lakukanAksi(s, 'lindungi', { now: T0, rng });
  assert.equal(s.health, 50 + HEALTH_AKSI.lindungi);
  s.health = 99; ubahHealth(s, 5); assert.equal(s.health, 100);
  s.health = 1; ubahHealth(s, -50); assert.equal(s.health, 0);
});

test('Level up: butuh level x 300 XP dan sisa XP terbawa', () => {
  const s = buatStateBaru('Uji', T0);
  assert.equal(xpUntukLevel(1), 300); assert.equal(xpUntukLevel(2), 600);
  let naik = tambahXp(s, 350);
  assert.deepEqual(naik, [2]); assert.equal(s.level, 2); assert.equal(s.xp, 50);
  naik = tambahXp(s, 600 + 900 + 10); // naik 2 -> 3 -> 4 sekaligus
  assert.deepEqual(naik, [3, 4]); assert.equal(s.level, 4); assert.equal(s.xp, 60);
  assert.equal(s.totalXp, 350 + 1510);
});

test('Decay: tidak ada bila < 2 hari, turun hari x 1,5 bila >= 2 hari', () => {
  let s = buatStateBaru('Uji', T0); s.health = 80;
  let r = mulaiSesi(s, T0 + 1 * HARI); assert.equal(r.decay, 0); assert.equal(s.health, 80);
  s = buatStateBaru('Uji', T0); s.health = 80;
  r = mulaiSesi(s, T0 + 2 * HARI); assert.equal(r.hari, 2); assert.equal(s.health, 77);
  s = buatStateBaru('Uji', T0); s.health = 80;
  r = mulaiSesi(s, T0 + 10 * HARI); assert.equal(s.health, 65);
  s = buatStateBaru('Uji', T0); s.health = 10;
  mulaiSesi(s, T0 + 30 * HARI); assert.equal(s.health, 0); // batas bawah 0
});

test('Runtutan hari main: +1 bila berturut-turut, reset bila bolong', () => {
  const s = buatStateBaru('Uji', T0);
  mulaiSesi(s, T0); assert.equal(s.statistik.hariBeruntun, 1);
  mulaiSesi(s, T0 + HARI); assert.equal(s.statistik.hariBeruntun, 2);
  mulaiSesi(s, T0 + HARI + 3600 * 1000); assert.equal(s.statistik.hariBeruntun, 2); // hari yang sama
  mulaiSesi(s, T0 + 2 * HARI); assert.equal(s.statistik.hariBeruntun, 3);
  mulaiSesi(s, T0 + 5 * HARI); assert.equal(s.statistik.hariBeruntun, 1);
});

test('Daily Quest berganti saat tanggal berganti', () => {
  const s = buatStateBaru('Uji', T0); pastikanQuest(s, T0); s.quest.progres = 3;
  pastikanQuest(s, T0 + 3600 * 1000); assert.equal(s.quest.progres, 3); // hari sama
  pastikanQuest(s, T0 + HARI); assert.equal(s.quest.progres, 0); assert.equal(s.quest.tanggal, kunciTanggal(T0 + HARI));
});

test('Ada 24 badge dengan id unik, dan badge terbuka otomatis', () => {
  assert.equal(BADGE.length, 24); assert.equal(new Set(BADGE.map((b) => b.id)).size, 24);
  const s = buatStateBaru('Uji', T0);
  assert.equal(cekBadge(s, T0).length, 0);
  s.statistik.tanam = 10; s.level = 3;
  const baru = cekBadge(s, T0).map((b) => b.id);
  for (const id of ['b-tanam-1', 'b-tanam-10', 'b-level-3']) assert.ok(baru.includes(id), id);
  assert.equal(cekBadge(s, T0).length, 0, 'badge tidak dibuka dua kali');
  assert.equal(s.badge['b-tanam-1'], T0);
});

test('Energi: terpakai per aksi, habis menolak aksi, pulih seiring waktu', () => {
  const s = stateTanpaQuest(); const rng = rngBenih(4);
  for (let i = 0; i < ENERGI.max; i++) { siapkanDunia(s, rng); assert.equal(lakukanAksi(s, 'tanam', { now: T0, rng }).ok, true); }
  const gagal = lakukanAksi(s, 'tanam', { now: T0, rng });
  assert.equal(gagal.ok, false); assert.equal(gagal.alasan, 'energi');
  pulihkanEnergi(s, T0 + ENERGI.regenMs * 3 + 10); assert.equal(s.energi.nilai, 3);
  pulihkanEnergi(s, T0 + ENERGI.regenMs * 99); assert.equal(s.energi.nilai, ENERGI.max);
});

test('Bersihkan tanpa sampah dan Lindungi tanpa ancaman ditolak tanpa memakai energi', () => {
  const s = stateTanpaQuest(); const rng = rngBenih(6); const d = duniaAktif(s, rng);
  d.sampah = []; d.satwa.terancam = false;
  const e = s.energi.nilai;
  assert.equal(lakukanAksi(s, 'bersihkan', { now: T0, rng }).alasan, 'tidakAdaSampah');
  assert.equal(lakukanAksi(s, 'lindungi', { now: T0, rng }).alasan, 'tidakAdaAncaman');
  assert.equal(s.energi.nilai, e);
});

test('Kuis: jawaban salah tidak memberi XP/kesehatan; benar memberi', () => {
  const s = stateTanpaQuest(); const rng = rngBenih(8);
  const salah = lakukanAksi(s, 'edukasi', { now: T0, rng, benar: false });
  assert.equal(salah.xp, 0); assert.equal(s.health, 50); assert.equal(s.statistik.kuisTotal, 1); assert.equal(s.statistik.kuisBenar, 0);
  const benar = lakukanAksi(s, 'edukasi', { now: T0, rng, benar: true });
  assert.equal(benar.xp, XP_AKSI.edukasi); assert.equal(s.statistik.kuisBenar, 1);
});

test('Bank soal: >= 20 soal, valid, dan tidak mengulang soal yang baru keluar', () => {
  assert.ok(BANK_SOAL.length >= 20);
  for (const q of BANK_SOAL) {
    assert.equal(q.opsi.length, 4, q.id); assert.ok(q.benar >= 0 && q.benar < 4, q.id);
    assert.ok(q.fakta && q.tingkat >= 1 && q.tingkat <= 3, q.id);
  }
  const s = buatStateBaru('Uji', T0); const rng = rngBenih(11); const riwayat = [];
  for (let i = 0; i < 60; i++) {
    const soal = pilihSoal(s, rng);
    assert.ok(!riwayat.slice(-5).includes(soal.id), 'soal berulang: ' + soal.id);
    assert.equal(soal.opsi[soal.benar], BANK_SOAL.find((q) => q.id === soal.id).opsi[BANK_SOAL.find((q) => q.id === soal.id).benar]);
    s.kuisTerakhir = [...s.kuisTerakhir, soal.id].slice(-8); riwayat.push(soal.id);
  }
});

test('Kesulitan soal menyesuaikan level', () => {
  const s = buatStateBaru('Uji', T0); const rng = rngBenih(13);
  s.level = 1; for (let i = 0; i < 40; i++) assert.equal(pilihSoal(s, rng).tingkat, 1);
  s.level = 9; const tingkat = new Set(Array.from({ length: 200 }, () => pilihSoal(s, rng).tingkat));
  assert.ok(tingkat.has(3));
});

test('Sektor terkunci sampai level cukup', () => {
  const s = buatStateBaru('Uji', T0);
  assert.equal(pilihSektor(s, 'kalimantan').ok, false);
  s.level = 3; assert.equal(pilihSektor(s, 'kalimantan').ok, true); assert.equal(s.sektor, 'kalimantan');
  assert.ok(s.sektorDikunjungi.includes('kalimantan'));
  assert.ok(SEKTOR.length === 4);
});

test('Hadiah wilayah hanya bisa diklaim bila semua badge terbuka, sekali saja', () => {
  const s = buatStateBaru('Uji', T0);
  assert.equal(klaimHadiahWilayah(s, T0).alasan, 'belumSemuaBadge');
  for (const b of BADGE) s.badge[b.id] = T0;
  assert.equal(semuaBadgeTerbuka(s), true);
  const r = klaimHadiahWilayah(s, T0); assert.equal(r.ok, true); assert.equal(r.xp, HADIAH_WILAYAH_XP);
  assert.equal(klaimHadiahWilayah(s, T0).alasan, 'sudahDiklaim');
});

// ---------- Penyimpanan ----------
function pasangStorageTiruan() {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k),
  };
  return data;
}

test('Simpan lalu muat mengembalikan progress yang sama', () => {
  pasangStorageTiruan();
  const s = buatStateBaru('Rani', T0); const rng = rngBenih(21);
  s.sekolah = 'SMPN 1'; siapkanDunia(s, rng); lakukanAksi(s, 'tanam', { now: T0, rng });
  assert.equal(simpan(s), true);
  const m = muat('hutan-lestari-v1', T0);
  assert.equal(m.nama, 'Rani'); assert.equal(m.sekolah, 'SMPN 1'); assert.equal(m.level, s.level); assert.equal(m.xp, s.xp);
  assert.equal(m.health, s.health); assert.deepEqual(m.statistik, s.statistik); assert.deepEqual(m.badge, s.badge);
  assert.deepEqual(m.quest, s.quest); assert.deepEqual(m.dunia, s.dunia); assert.equal(m.sektor, s.sektor);
  hapus(); assert.equal(muat(), null);
});

test('Storage rusak / tidak tersedia tidak membuat game error', () => {
  const data = pasangStorageTiruan();
  data.set('hutan-lestari-v1', '{bukan json');
  assert.equal(muat(), null);
  data.set('hutan-lestari-v1', JSON.stringify({ nama: 5 }));
  assert.equal(muat(), null);
  data.set('hutan-lestari-v1', JSON.stringify({ nama: 'A', level: 'x', health: null }));
  const m = muat(); assert.equal(m.level, 1); assert.equal(m.health, 50);
  // storage melempar error (mode privat / penuh)
  globalThis.localStorage = { getItem() { throw new Error('blok'); }, setItem() { throw new Error('penuh'); }, removeItem() { throw new Error('blok'); } };
  assert.equal(simpan(buatStateBaru('A', T0)), false); assert.equal(muat(), null); assert.equal(hapus(), false);
  delete globalThis.localStorage;
  assert.equal(simpan(buatStateBaru('A', T0)), false);
});

test('pulihkanState melengkapi field baru pada data lama', () => {
  const lama = { nama: 'Lama', level: 4, xp: 10, totalXp: 900, health: 70, terakhirMain: T0 };
  const s = pulihkanState(lama, T0);
  assert.equal(s.level, 4); assert.ok(s.pengaturan && s.statistik && s.energi && Array.isArray(s.sektorDikunjungi));
});
