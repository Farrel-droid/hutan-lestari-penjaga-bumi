// Mengambil screenshot "etalase" untuk laporan: progress DEMO (level 8) disuntikkan ke localStorage
// supaya badge, spesies, dan keempat sektor terlihat. Hasil: laporan/gambar/*.png
// Pakai: node scripts/screenshot-laporan.mjs   (URL=... untuk menguji server lokal)
import { mkdirSync } from 'node:fs';
import { SEKTOR, xpUntukLevel } from '../js/config.js';
import { SPESIES } from '../js/species.js';
import { buatStateBaru } from '../js/state.js';
import { cekBadge, pastikanQuest } from '../js/progression.js';
import { duniaAktif } from '../js/actions.js';
import { bukaBrowser, tunggu } from './cdp.mjs';

const URL_GAME = process.env.URL || 'https://farrel-droid.github.io/hutan-lestari-penjaga-bumi/';
const KELUAR = 'laporan/gambar';
mkdirSync(KELUAR, { recursive: true });
const KUNCI = 'hutan-lestari-v1';

/** Susun state demo yang kaya (level 8) memakai modul game itu sendiri. */
function stateDemo(nama, { sektor = 'sumatra', xp = 1240, terancam = true } = {}) {
  const now = Date.now();
  const s = buatStateBaru(nama, now - 5 * 86400000);
  s.sekolah = 'SMAN 1 Contoh';
  s.level = 8; s.xp = xp;
  s.totalXp = [1, 2, 3, 4, 5, 6, 7].reduce((a, l) => a + xpUntukLevel(l), 0) + xp;
  s.health = 78.5; s.energi = { nilai: 7, waktu: now };
  s.statistik = { tanam: 46, bersihkan: 38, lindungi: 14, kuisBenar: 22, kuisTotal: 29, questSelesai: 4, hariBeruntun: 4 };
  s.sektorDikunjungi = SEKTOR.map((k) => k.id);
  SPESIES.filter((x, i) => i % 3 !== 2).forEach((x, i) => { s.spesies[x.id] = now - (i + 1) * 3600e3 * 7; });
  pastikanQuest(s, now); s.quest.progres = 2;
  s.terakhirMain = now;
  // dunia tiap sektor: petak campur pohon/bibit, sedikit sampah, satwa
  const acak = (() => { let x = 7; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; })();
  for (const k of SEKTOR) {
    s.sektor = k.id; const d = duniaAktif(s, acak);
    d.petak = [{ s: 'pohon', g: 0 }, { s: 'pohon', g: 0 }, { s: 'bibit', g: 1 }, { s: 'pohon', g: 0 }, { s: 'kosong', g: 0 }, { s: 'bibit', g: 2 }];
    d.sampah = d.sampah.slice(0, 2);
    d.satwa = { id: k.satwa[k.satwa.length - 1], terancam: k.id === 'sumatra' || k.id === 'jawa' ? terancam : false };
  }
  s.sektor = sektor;
  s.dunia.sumatra.satwa.id = 'harimau';
  cekBadge(s, now - 3600e3 * 30);
  for (const id of Object.keys(s.badge)) s.badge[id] = now - (1 + (id.length % 5)) * 86400000;
  return s;
}

const b = await bukaBrowser();
const foto = (n) => b.foto(`${KELUAR}/${n}.png`);
const suntik = async (s) => { await b.evalJS(`localStorage.setItem(${JSON.stringify(KUNCI)}, ${JSON.stringify(JSON.stringify(s))})`); };
/** Muat ulang halaman dengan state tertentu lalu masuk ke menu. */
async function masuk(s) {
  await suntik(s); await b.kirim('Page.reload'); await tunggu(2700);
  await b.klik('[data-aksi="lanjut-login"]'); await tunggu(300);
}
const tutupHadiah = async () => { if (await b.ada('[data-aksi="hadiah-lanjut"]', 500)) await b.klik('[data-aksi="hadiah-lanjut"]'); };

await b.ukuran(390, 844);
await b.kirim('Page.navigate', { url: URL_GAME }); await tunggu(800);
await b.evalJS('localStorage.clear()'); await b.kirim('Page.reload'); await tunggu(700);
await foto('01-splash'); await tunggu(2200); await foto('02-login');

// Menu & gameplay tiap sektor
await masuk(stateDemo('Farrel')); await foto('03-menu');
await b.klik('[data-aksi="main"]'); await tunggu(500); await foto('04-gameplay-sumatra');
for (const [id, nama] of [['kalimantan', '05-gameplay-kalimantan'], ['jawa', '06-gameplay-jawa'], ['papua', '07-gameplay-papua']]) {
  await masuk(stateDemo('Farrel', { sektor: id })); await b.klik('[data-aksi="main"]'); await tunggu(500); await foto(nama);
}
// Kuis
await masuk(stateDemo('Farrel', { terancam: false })); await b.klik('[data-aksi="main"]');
await b.klik('[data-aksi="aksi"][data-arg="edukasi"]'); await tunggu(300); await foto('08-kuis');
const benar = await b.evalJS(`[...document.querySelectorAll('.opsi-btn')].length`); // pastikan opsi ada
// pilih jawaban yang benar lewat state kuis tidak terakses; pilih opsi pertama (benar/salah apa adanya)
await b.klik('.opsi-btn'); await tunggu(300); await foto('09-kuis-jawab');
await b.klik('[data-aksi="kuis-lanjut"]'); await tutupHadiah();
// Pause
await b.klik('[data-aksi="pause"]'); await foto('10-pause'); await b.klik('[data-aksi="tutup"]');
// Level up: sisa 20 XP lagi lalu Tanam (+25)
await masuk(stateDemo('Farrel', { xp: xpUntukLevel(8) - 20, terancam: false })); await b.klik('[data-aksi="main"]');
await b.klik('[data-aksi="aksi"][data-arg="tanam"]'); await tunggu(500); await foto('11-levelup');
await tutupHadiah(); await b.klik('[data-aksi="pause"]'); await b.klik('[data-aksi="ke-menu"]');
// Layar lain
await masuk(stateDemo('Farrel', { terancam: false }));
for (const [nav, nama] of [['quest', '12-quest'], ['badge', '13-badge'], ['peringkat', '14-peringkat']]) {
  await b.klik(`.nav-item[data-arg="${nav}"]`); await tunggu(500); await foto(nama);
}
await b.klik('[data-aksi="lb-tab"][data-arg="sekolah"]'); await tunggu(500); await foto('15-peringkat-sekolah');
await b.klik('.nav-item[data-arg="badge"]'); await b.klik('.kartu-badge:not(.kunci)'); await tunggu(300); await foto('16-detail-badge');
await b.klik('[data-aksi="tutup"]'); await b.klik('.kartu-badge.kunci'); await tunggu(300); await foto('17-detail-badge-terkunci');
await b.klik('[data-aksi="tutup"]');
await b.klik('.nav-item[data-arg="profil"]'); await tunggu(300); await foto('18-profil');
await b.klik('[data-aksi="nav"][data-arg="spesies"]'); await tunggu(300); await foto('19-spesies');
await b.klik('.kartu-spesies:not(.kunci)'); await tunggu(300); await foto('20-spesies-detail'); await b.klik('[data-aksi="tutup"]');
await b.klik('.tombol-kembali'); await b.klik('[data-aksi="nav"][data-arg="editprofil"]'); await tunggu(300); await foto('21-edit-profil');
await b.klik('.tombol-kembali'); await b.klik('.nav-item[data-arg="menu"]'); await b.klik('[data-aksi="nav"][data-arg="wilayah"]'); await tunggu(300); await foto('22-wilayah');
await b.klik('.tombol-kembali'); await b.klik('.ikon-tombol[data-arg="pengaturan"]'); await tunggu(300); await foto('23-pengaturan');
b.tutup();
console.log('Selesai: screenshot tersimpan di', KELUAR);
process.exit(0);
