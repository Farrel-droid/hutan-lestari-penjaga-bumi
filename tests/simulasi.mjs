// Simulasi keseimbangan: pemain bermain 10 menit dengan pola aksi acak.
// Jalankan: node tests/simulasi.mjs   (tidak mengubah angka di config.js)
import { ENERGI } from '../js/config.js';
import { buatStateBaru } from '../js/state.js';
import { mulaiSesi, pastikanQuest } from '../js/progression.js';
import { DAFTAR_AKSI, lakukanAksi, mulaiKuis, pilihSektor, tikDunia } from '../js/actions.js';
import { TIK_MS } from '../js/config.js';

function rngBenih(n) { let x = n; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; }

/**
 * Satu sesi. selangDetik = jeda rata-rata antar aksi (pemain cepat 2 dtk, santai 8 dtk).
 * akurasi = peluang menjawab kuis dengan benar.
 */
function mainSatuSesi({ benih, menit = 10, selangDetik = 3, akurasi = 0.7 }) {
  const rng = rngBenih(benih);
  const t0 = new Date(2026, 0, 5, 10, 0, 0).getTime();
  const s = buatStateBaru('Sim', t0);
  mulaiSesi(s, t0); pastikanQuest(s, t0);
  let now = t0; let ditolakEnergi = 0; let aksiBerhasil = 0; let menitEnergiNol = 0; let tikBerikut = t0 + TIK_MS;
  const akhir = t0 + menit * 60 * 1000;
  const hitung = { tanam: 0, bersihkan: 0, lindungi: 0, edukasi: 0 };
  while (now < akhir) {
    now += (selangDetik * (0.5 + rng())) * 1000;
    while (tikBerikut <= now) { tikDunia(s, tikBerikut, rng); tikBerikut += TIK_MS; }
    // pemain naik level -> pindah ke sektor tertinggi yang terbuka (perilaku wajar)
    for (const id of ['papua', 'jawa', 'kalimantan']) if (pilihSektor(s, id).ok) break;
    const jenis = DAFTAR_AKSI[Math.floor(rng() * DAFTAR_AKSI.length)];
    if (jenis === 'edukasi') mulaiKuis(s, rng);
    const h = lakukanAksi(s, jenis, { now, rng, benar: rng() < akurasi });
    if (h.ok) { aksiBerhasil++; hitung[jenis]++; } else if (h.alasan === 'energi') ditolakEnergi++;
    if (s.energi.nilai === 0) menitEnergiNol += selangDetik / 60;
  }
  return { level: s.level, totalXp: s.totalXp, health: s.health, aksiBerhasil, ditolakEnergi, badge: Object.keys(s.badge).length, spesies: Object.keys(s.spesies).length, hitung };
}

function rata(arr, k) { return arr.reduce((a, x) => a + x[k], 0) / arr.length; }

console.log('=== Simulasi 10 menit, 300 pemain per profil ===');
console.log(`Energi: maks ${ENERGI.max}, pulih 1 per ${ENERGI.regenMs / 1000} dtk, biaya ${ENERGI.biaya}/aksi\n`);
const profil = [
  { nama: 'Cepat (aksi tiap ~2 dtk)', selangDetik: 2 },
  { nama: 'Normal (aksi tiap ~5 dtk)', selangDetik: 5 },
  { nama: 'Santai (aksi tiap ~12 dtk)', selangDetik: 12 },
];
for (const p of profil) {
  const hasil = Array.from({ length: 300 }, (_, i) => mainSatuSesi({ benih: i + 1, selangDetik: p.selangDetik }));
  const lv = hasil.map((x) => x.level).sort((a, b) => a - b);
  const persenDitolak = (rata(hasil, 'ditolakEnergi') / (rata(hasil, 'ditolakEnergi') + rata(hasil, 'aksiBerhasil'))) * 100;
  console.log(`[${p.nama}]`);
  console.log(`  aksi berhasil rata-rata : ${rata(hasil, 'aksiBerhasil').toFixed(1)}`);
  console.log(`  total XP rata-rata      : ${rata(hasil, 'totalXp').toFixed(0)}`);
  console.log(`  level (min/median/maks) : ${lv[0]} / ${lv[Math.floor(lv.length / 2)]} / ${lv[lv.length - 1]}`);
  console.log(`  kesehatan hutan rata2   : ${rata(hasil, 'health').toFixed(1)}`);
  console.log(`  badge / spesies         : ${rata(hasil, 'badge').toFixed(1)} / ${rata(hasil, 'spesies').toFixed(1)}`);
  console.log(`  percobaan ditolak energi: ${persenDitolak.toFixed(0)}%\n`);
}
