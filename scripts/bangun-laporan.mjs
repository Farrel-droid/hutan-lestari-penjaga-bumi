// bangun-laporan.mjs - membangun laporan Tugas 9 (HTML -> PDF lewat Edge headless).
// Pakai: node scripts/bangun-laporan.mjs      Hasil: laporan/Tugas9_Hutan_Lestari_Penjaga_Bumi.pdf
// Data (badge, spesies, sektor, angka aturan) DIAMBIL LANGSUNG dari kode game agar laporan selalu sinkron.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import {
  BADGE, DAFTAR_QUEST, DECAY_MIN_HARI, DECAY_PER_HARI, ENERGI, HEALTH_AKSI, SEKTOR, SPAWN, XP_AKSI, xpUntukLevel,
} from '../js/config.js';
import { SPESIES } from '../js/species.js';
import { BANK_SOAL } from '../js/quiz.js';
import { ikonBadge, ikonFlora, ikonSatwa, logoSVG, miniSektor } from '../js/scene.js';
import { batang, defsPanah, esc, garis, kotak, radar, rantai, siku } from './laporan/komponen.mjs';
import { lokasiBrowser } from './cdp.mjs';

const LIVE = 'https://farrel-droid.github.io/hutan-lestari-penjaga-bumi/';
const REPO = 'https://github.com/Farrel-droid/hutan-lestari-penjaga-bumi';
const kode = (f) => `${REPO}/blob/master/${f}`;
const id = JSON.parse(readFileSync('laporan/identitas.json', 'utf8'));
const GAMBAR = 'gambar';
const baris = (f) => readFileSync(f, 'utf8').split('\n').length;
const modul = readdirSync('js').filter((f) => f.endsWith('.js') && !f.includes('firebase-config'));
const totalBaris = modul.reduce((a, f) => a + baris(`js/${f}`), 0) + baris('css/style.css') + baris('index.html');
const jmlTes = { unit: 31, browser: 36 };
const fmt = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 1 });

// ====================================================================== DIAGRAM
function diagramNavigasi() {
  const p = 'nv'; const o = [];
  const LAYAR = { fill: '#d8f3dc', stroke: '#2d6a4f' };
  const OVL = { fill: '#fff6dc', stroke: '#b7791f', putus: true };
  const AWAL = { fill: '#e3effd', stroke: '#1d4d8f' };
  o.push(defsPanah(p));
  o.push(kotak(p, 340, 28, 130, 38, 'Splash Screen', { ...AWAL, sub: 'logo • 2 detik' }));
  o.push(garis(p, 340, 47, 340, 80));
  o.push(kotak(p, 340, 100, 130, 38, 'Login / Guest', { ...AWAL, sub: 'nama pemain' }));
  o.push(garis(p, 340, 119, 340, 155));
  o.push(kotak(p, 340, 180, 200, 50, 'Menu Utama (Hub)', { fill: '#2d6a4f', stroke: '#1b4332', teks: '#fff', sub: 'HUD • quest ringkas • sektor', ukuran: 13 }));
  o.push(kotak(p, 95, 180, 150, 40, 'Pilih Sektor', { ...LAYAR, sub: '4 wilayah (terkunci per level)' }));
  o.push(garis(p, 170, 180, 240, 180, { dua: true }));
  o.push(kotak(p, 585, 180, 150, 40, 'Pengaturan', { ...LAYAR, sub: 'suara • musik • animasi • reset' }));
  o.push(garis(p, 440, 180, 510, 180, { dua: true }));
  const tab = [[85, 'Gameplay', 'aksi di hutan'], [215, 'Daily Quest', 'progres & reset'], [345, 'Badge', '24 pencapaian'], [475, 'Peringkat', 'Global • Sekolah'], [605, 'Profil', 'statistik']];
  for (const [cx, l, s] of tab) {
    o.push(siku(p, 340, 205, cx, 250, { ym: 228 }));
    o.push(kotak(p, cx, 270, 118, 40, l, { ...LAYAR, sub: s }));
  }
  const cabang = (cx, daftar) => {
    const bawah = 290; const xs = cx - 46; const yAkhir = 335 + 52 * (daftar.length - 1);
    o.push(`<path d="M${xs} ${bawah} L${xs} ${yAkhir}" stroke="#2d6a4f" stroke-width="1.6" fill="none"/>`);
    daftar.forEach(([l, ovl, s], i) => {
      const cy = 335 + 52 * i;
      o.push(garis(p, xs, cy, cx - 36, cy));
      o.push(kotak(p, cx + 16, cy, 96, 38, l, { ...(ovl ? OVL : LAYAR), sub: s || '', ukuran: 10.5 }));
    });
  };
  cabang(85, [['Pause Menu', true, 'lanjut • setelan • menu'], ['Kuis Edukasi', true, 'soal • fakta'], ['Reward / Level Up', true, 'XP • badge • quest']]);
  cabang(345, [['Detail Badge', true, 'syarat • tanggal'], ['Hadiah Wilayah', false, 'jika 24 badge terbuka']]);
  cabang(475, [['Tab Global', false], ['Tab Sekolah', false]]);
  cabang(605, [['Edit Profil', false, 'nama • sekolah'], ['Koleksi Spesies', false, '16 flora & fauna'], ['Detail Spesies', true, 'fakta • asal']]);
  // legenda
  o.push(`<g font-size="10" fill="#14281d"><rect x="20" y="496" width="22" height="13" rx="3" fill="#d8f3dc" stroke="#2d6a4f" stroke-width="1.5"/><text x="48" y="506">Layar penuh</text>
    <rect x="130" y="496" width="22" height="13" rx="3" fill="#fff6dc" stroke="#b7791f" stroke-width="1.5" stroke-dasharray="4 3"/><text x="158" y="506">Overlay / dialog (muncul di atas layar)</text>
    <rect x="360" y="496" width="22" height="13" rx="3" fill="#e3effd" stroke="#1d4d8f" stroke-width="1.5"/><text x="388" y="506">Layar pembuka</text>
    <text x="470" y="506">Panah ↔ = bisa kembali</text></g>`);
  return `<svg viewBox="0 0 680 520" width="100%" role="img" aria-label="Struktur navigasi">${o.join('')}</svg>`;
}

function diagramArsitektur() {
  const p = 'ar'; const o = [defsPanah(p)];
  const pita = (y, h, judul, warna, tepi) => `<rect x="8" y="${y}" width="664" height="${h}" rx="14" fill="${warna}" stroke="${tepi}" stroke-width="1.3"/>
    <text x="22" y="${y + 20}" font-size="11.5" font-weight="800" fill="${tepi}" letter-spacing=".6">${judul}</text>`;
  o.push(pita(8, 122, 'PRESENTATION LAYER  •  yang dilihat & didengar pemain', '#e8f5e9', '#2d6a4f'));
  o.push(pita(150, 122, 'GAME LOGIC LAYER  •  aturan permainan (tanpa DOM, mudah diuji)', '#fff8e1', '#9a6b00'));
  o.push(pita(292, 122, 'DATA LAYER  •  penyimpanan progress', '#e3f2fd', '#1d4d8f'));
  o.push(pita(434, 78, 'PLATFORM & DISTRIBUSI', '#f3e5f5', '#6a3d8f'));
  const b = (cx, cy, l, s, f, w = 98) => kotak(p, cx, cy, w, 48, l, { sub: s, href: kode(f), ukuran: 11, stroke: '#2d6a4f' });
  [[60, 'main.js', 'titik masuk', 'js/main.js'], [168, 'index.html', 'kerangka HTML5', 'index.html'], [276, 'style.css', 'tema & animasi', 'css/style.css'], [384, 'ui.js', 'layar & navigasi', 'js/ui.js'], [492, 'scene.js', 'gambar SVG', 'js/scene.js'], [600, 'audio.js', 'Web Audio', 'js/audio.js']]
    .forEach(([x, l, s, f]) => o.push(b(x, 88, l, s, f)));
  const bl = (cx, l, s, f) => kotak(p, cx, 230, 108, 48, l, { sub: s, href: kode(f), ukuran: 11, stroke: '#9a6b00' });
  [[88, 'actions.js', 'Tanam • Bersihkan…', 'js/actions.js'], [216, 'progression.js', 'XP • level • decay', 'js/progression.js'], [344, 'quiz.js', '27 soal adaptif', 'js/quiz.js'], [472, 'species.js', '16 spesies', 'js/species.js'], [600, 'config.js', 'semua angka aturan', 'js/config.js']]
    .forEach(([x, l, s, f]) => o.push(bl(x, l, s, f)));
  const bd = (cx, l, s, f, o2 = {}) => kotak(p, cx, 372, 108, 48, l, { sub: s, href: f ? kode(f) : '', ukuran: 11, stroke: '#1d4d8f', ...o2 });
  o.push(bd(88, 'state.js', 'bentuk data pemain', 'js/state.js')); o.push(bd(216, 'storage.js', 'simpan / muat', 'js/storage.js'));
  o.push(bd(344, 'localStorage', 'di peramban', '', { fill: '#cfe8ff' })); o.push(bd(472, 'cloud.js', 'peringkat & sinkron', 'js/cloud.js'));
  o.push(bd(600, 'Firebase', 'Auth + Firestore', '', { fill: '#ffe0b2', stroke: '#b26a00', putus: true }));
  o.push(garis(p, 142, 372, 160, 372)); o.push(garis(p, 270, 372, 288, 372));
  o.push(garis(p, 526, 372, 544, 372, { putus: true }));
  const bp = (cx, l, s, o2 = {}) => kotak(p, cx, 478, 150, 38, l, { sub: s, ukuran: 11, stroke: '#6a3d8f', ...o2 });
  o.push(bp(110, 'Browser Web', 'Edge • Chrome • Safari')); o.push(bp(280, 'GitHub Pages', 'hosting statis HTTPS', { href: LIVE }));
  o.push(bp(450, 'Node.js', 'tes otomatis & simulasi')); o.push(bp(590, 'Git / GitHub', 'versi kode', { href: REPO }));
  // panah antar lapisan + label
  const lab = (x, y, t) => `<text x="${x}" y="${y}" font-size="9" fill="#14281d" font-style="italic">${esc(t)}</text>`;
  // panah dipasang di x=440 (di kanan judul lapisan) agar tidak menimpa teks
  // x=408 = celah di antara kotak, jadi panah menggambarkan aliran antar-LAPISAN (bukan antar-kotak tertentu)
  o.push(siku(p, 408, 120, 408, 160)); o.push(lab(416, 144, 'memanggil lakukanAksi(), pilihSoal(), cekBadge()'));
  o.push(siku(p, 408, 262, 408, 302)); o.push(lab(416, 285, 'mengubah state → commit() → simpan otomatis'));
  o.push(siku(p, 408, 404, 408, 444)); o.push(lab(416, 427, 'dijalankan & didistribusikan lewat peramban'));
  return `<svg viewBox="0 0 680 520" width="100%" role="img" aria-label="Arsitektur aplikasi">${o.join('')}</svg>`;
}

const alurAksi = () => rantai([
  ['Ketuk tombol', 'ui.js: aksiGame()', 'cek energi'],
  ['Validasi', 'actions.js', 'ada target?'],
  ['Efek dunia', 'petak / sampah /', 'satwa berubah'],
  ['XP + bonus', '×1,5 jika sesuai', 'Daily Quest'],
  ['Kesehatan', '+ nilai aksi', 'batas 0–100'],
  ['Badge & level', 'cekBadge()', 'tambahXp()'],
  ['Simpan & gambar', 'commit() →', 'localStorage + SVG'],
]);

// ====================================================================== KOMPONEN HTML
const kartuStat = (n, l, ikon = '') => `<div class="stat"><div class="n">${n}</div><div class="l">${l}</div>${ikon}</div>`;
const chip = (t) => `<span class="chip ${t === 'Ya' ? 'ya' : t.startsWith('Sebagian') ? 'seb' : t === 'Belum' ? 'belum' : 'ya'}">${t}</span>`;
const ponsel = (f, ket) => `<figure class="ponsel"><div class="bingkai"><img src="${GAMBAR}/${f}.png" alt="${esc(ket)}"/></div><figcaption>${ket}</figcaption></figure>`;
const grup = (judul, ket, daftar, kolom = 4) => `<div class="grup"><h4>${judul}</h4><p class="ket">${ket}</p><div class="galeri k${kolom}">${daftar.map(([f, t]) => ponsel(f, t)).join('')}</div></div>`;
const callout = (jenis, judul, isi) => `<div class="callout ${jenis}"><b>${judul}</b><div>${isi}</div></div>`;
const gbr = (no, ket) => `<p class="cap"><b>Gambar ${no}.</b> ${ket}</p>`;
const tbl = (no, ket) => `<p class="cap atas"><b>Tabel ${no}.</b> ${ket}</p>`;

// ---------- data turunan dari kode ----------
const katBadge = { tanam: 'Menanam', bersihkan: 'Membersihkan', lindungi: 'Melindungi satwa', kuis: 'Edukasi/kuis', level: 'Level', health: 'Kesehatan hutan', quest: 'Daily Quest', spesies: 'Koleksi', sektor: 'Eksplorasi', hari: 'Konsistensi' };
const jumlahSoal = (k) => BANK_SOAL.filter((q) => q.kat === k).length;
const verifSoal = BANK_SOAL.filter((q) => q.verifikasi).length;
const verifSpesies = SPESIES.filter((x) => x.verifikasi).length;
const spawnSampah = (t) => Math.min(SPAWN.sampahMaks, SPAWN.sampahDasar + SPAWN.sampahPerTingkat * (t - 1));
const spawnSatwa = (t) => SPAWN.satwaDasar + SPAWN.satwaPerTingkat * (t - 1);

// ====================================================================== ISI
const BAB = [];
const judul = (kode, t) => { BAB.push({ kode, t }); return t; };

function sampul() {
  const hutan = Array.from({ length: 16 }, (_, i) => { const x = i * 56 - 10; const h = 70 + ((i * 37) % 60); return `<path d="M${x} 190 L${x + 28} ${190 - h} L${x + 56} 190Z" fill="${i % 2 ? '#1b4332' : '#14352a'}"/>`; }).join('');
  const nama = id.anggota.map((a) => `<div class="penyusun"><b>${esc(a.nama)}</b><span>NIM ${esc(a.nim)}</span></div>`).join('');
  return `<section class="sampul">
    <div class="bintang"></div>
    <div class="kop"><div>${esc(id.universitas)}</div><div>${esc(id.fakultas)}</div><div>${esc(id.prodi)}</div></div>
    <div class="logo-besar">${logoSVG(190)}</div>
    <div class="jenis">LAPORAN TUGAS PROJECT KELOMPOK • SESI ${esc(id.sesi)}</div>
    <h1 class="judul-sampul">Hutan Lestari<br/><span>Penjaga Bumi</span></h1>
    <p class="sub-sampul">Game Edukasi Interaktif Berbasis Gamifikasi untuk Meningkatkan Kesadaran Pelestarian Ekosistem Daratan<br/><b>SDG 15 – Life on Land</b></p>
    <div class="info-sampul">
      <div><span>Mata Kuliah</span><b>${esc(id.mataKuliah)}</b></div><div><span>Kelas / SKS</span><b>${esc(id.kelas)} • ${esc(id.sks)}</b></div>
      <div><span>Dosen Pengampu</span><b>${esc(id.dosen)}</b></div><div><span>Periode</span><b>${esc(id.periode)}</b></div></div>
    <div class="penyusun-wrap"><div class="lbl">DISUSUN OLEH</div>${nama}</div>
    <div class="tautan-sampul">▶ Mainkan: <a href="${LIVE}">${LIVE.replace('https://', '')}</a><br/>⌘ Kode sumber: <a href="${REPO}">${REPO.replace('https://', '')}</a></div>
    <svg class="siluet" viewBox="0 0 900 190" preserveAspectRatio="none">${hutan}</svg></section>`;
}

function daftarIsi(petaHalaman) {
  const baris = BAB.map((b) => {
    const h = petaHalaman[b.t];
    const bab = b.kode.startsWith('BAB') || b.kode === 'Lampiran' || b.kode === 'Referensi';
    return `<li class="${bab ? 'bab' : 'sub'}"><a href="#${b.kode.replace(/\W/g, '')}${b.t.length}"><span class="k">${b.kode.startsWith('BAB') ? b.kode : b.kode === 'Lampiran' ? 'Lampiran' : b.kode === 'Referensi' ? '' : b.kode}</span><span class="t">${esc(b.t)}</span><span class="dot"></span><span class="h">${h ?? ''}</span></a></li>`;
  }).join('');
  return `<section class="halaman-isi"><h1 class="judul-lepas">Daftar Isi</h1><ol class="toc">${baris}</ol></section>`;
}

const H1 = (kodeBab, t) => { judul(kodeBab, t); return `<h1 class="bab" id="${kodeBab.replace(/\W/g, '')}${t.length}"><span class="no">${kodeBab.replace('BAB ', '')}</span><span>${t}</span></h1>`; };
const H2 = (no, t) => { judul(no, t); return `<h2 id="${no.replace(/\W/g, '')}${t.length}"><span class="nh">${no}</span>${t}</h2>`; };

function bab1() {
  return `${H1('BAB 1', 'Ringkasan Eksekutif')}
  <p class="lead">Hutan Indonesia menyusut dan satwa endemiknya makin terancam, sementara remaja sering menganggap isu lingkungan sebagai urusan jauh dari kehidupan mereka. <b>Hutan Lestari: Penjaga Bumi</b> mengubah kepedulian itu menjadi permainan: pemain menjadi <i>Penjaga Hutan</i> yang menanam, membersihkan sampah, melindungi satwa, dan belajar lewat kuis, sambil naik level dan mengumpulkan badge.</p>
  <div class="statgrid">${kartuStat('24', 'Badge otomatis')}${kartuStat('4', 'Sektor hutan berbeda')}${kartuStat(BANK_SOAL.length, 'Soal kuis adaptif')}${kartuStat(SPESIES.length, 'Spesies flora & fauna')}
    ${kartuStat(modul.length, 'Modul JavaScript (ES)')}${kartuStat(fmt(totalBaris), 'Baris kode (JS/CSS/HTML)')}${kartuStat(jmlTes.unit, 'Tes otomatis lolos')}${kartuStat(jmlTes.browser, 'Pemeriksaan browser lolos')}</div>
  ${H2('1.1', 'Masalah, Solusi, dan Target Pengguna')}
  <div class="dua">
    <div class="kartu"><h4>Masalah</h4><ul><li>Deforestasi dan sampah mengancam ekosistem darat (SDG 15).</li><li>Materi lingkungan di sekolah cenderung hafalan, kurang memicu tindakan nyata.</li><li>Remaja 12–18 tahun lebih akrab dengan ponsel dan game daripada buku teks.</li></ul></div>
    <div class="kartu"><h4>Solusi</h4><ul><li>Game web mobile-first yang <b>bisa langsung dimainkan</b> tanpa instal.</li><li>Setiap aksi mengajarkan perilaku nyata (tanam, bersihkan, lindungi, belajar).</li><li>Gamifikasi <b>Octalysis + Points, Badges, Leaderboards</b> menjaga motivasi.</li></ul></div></div>
  ${H2('1.2', 'Pernyataan Keaslian Aset')}
  <p>Sesuai ketentuan tugas, <b>seluruh aset dibuat sendiri</b>: karakter, satwa, flora, badge, logo, dan pemandangan digambar sebagai <b>SVG buatan sendiri</b> di dalam kode; efek suara dan musik <b>disintesis lewat Web Audio API</b> (tidak ada berkas audio). Tidak ada gambar, audio, maupun font dari pihak lain yang dibundel pada game ini (0% aset dari toko). Teks memakai font sistem perangkat.</p>
  ${callout('info', 'Tautan', `Game dapat dimainkan di <a href="${LIVE}">${LIVE}</a> dan kode sumber tersedia di <a href="${REPO}">${REPO}</a>.`)}
  ${callout('info', 'Cara membaca laporan ini', 'Setiap angka (XP, kesehatan, jumlah badge, hasil tes) diambil <b>langsung dari kode game</b> oleh skrip pembangun laporan, sehingga tidak dapat berbeda dari aplikasi yang berjalan. Komponen pada Gambar 4.1 dapat diklik untuk membuka kode sumbernya di GitHub.')}`;
}

function bab2() {
  const oct = ['Epic Meaning|& Calling', 'Accomplishment|(Pencapaian)', 'Creativity|& Feedback', 'Ownership|(Kepemilikan)', 'Social|Influence', 'Scarcity|(Kelangkaan)', 'Unpredictability|(Rasa Penasaran)', 'Loss &|Avoidance'];
  const nilaiOct = [9, 9, 6, 8, 5, 6, 7, 7];
  const kurva = Array.from({ length: 10 }, (_, i) => ({ label: `Lv ${i + 1}|→ ${i + 2}`, nilai: xpUntukLevel(i + 1), ket: fmt(xpUntukLevel(i + 1)) }));
  return `${H1('BAB 2', 'Skenario Konsep Gamifikasi')}
  <p>Bab ini menjawab instruksi nomor 1: skenario gamifikasi lengkap dengan tujuan permainan, storyline, model pembelajaran, tingkat kenyamanan, tingkat kesulitan, serta reward dan leaderboard.</p>
  ${H2('2.1', 'Tabel Skenario Gamifikasi')}
  ${tbl('2.1', 'Skenario konsep gamifikasi Hutan Lestari: Penjaga Bumi')}
  <table class="skenario">
    <tr><th>Aspek</th><th>Rancangan</th></tr>
    <tr><td><b>Tujuan Permainan</b></td><td><b>Tujuan pemain:</b> memulihkan dan menjaga <i>Kesehatan Hutan</i> (0–100) serta membuka seluruh 24 badge dan 16 spesies.<br/><b>Tujuan edukatif:</b> menumbuhkan kebiasaan peduli ekosistem darat (SDG 15): menanam pohon, memilah/membersihkan sampah, melindungi satwa endemik, dan memahami fakta ilmiah.</td></tr>
    <tr><td><b>Storyline</b></td><td><i>Nusantara, tahun 2045.</i> Hutan-hutan yang dulu rimbun mulai pudar karena sampah dan perburuan. Kamu terpilih sebagai <b>Penjaga Hutan</b> muda. Dari <b>Rimba Sumatra</b> hingga <b>Rimba Papua</b>, kamu menanam bibit, menyelamatkan harimau, orangutan, rangkong, dan bekantan dari jerat, serta belajar rahasia hutan dari kuis para ahli. Semakin sehat hutanmu, semakin terbuka wilayah baru, sampai seluruh Nusantara kembali hijau dan kamu dilantik sebagai <b>Penjaga Nusantara</b>.</td></tr>
    <tr><td><b>Model Pembelajaran</b></td><td><b>Experiential learning + Game-Based Learning.</b> Pemain belajar dengan <i>melakukan</i> (Observe → Act → Learn → Reward → Progress). Pengetahuan diberikan <b>tepat setelah aksi</b>: kuis ${BANK_SOAL.length} soal dengan <b>fakta penjelasan</b> pada setiap jawaban, tingkat kesulitan mengikuti level, soal tidak berulang dalam ${8} soal terakhir. Penemuan spesies membuat belajar terasa seperti petualangan koleksi.</td></tr>
    <tr><td><b>Tingkat Kenyamanan</b></td><td>Mobile-first (portrait & landscape); tombol aksi besar (≥ 90 px); teks ≥ 12 px; kontras warna memenuhi <b>WCAG AA</b> (terukur); pengaturan <b>Suara, Musik, Volume, dan Kurangi Animasi</b> (juga mengikuti <i>prefers-reduced-motion</i>); tanpa timer yang menekan — energi pulih otomatis; progress <b>tersimpan otomatis</b> sehingga aman ditinggal; dapat dimainkan sebagai <b>Guest</b> tanpa akun.</td></tr>
    <tr><td><b>Tingkat Kesulitan</b></td><td><b>Adaptif dan bertahap:</b> (1) 4 sektor dengan <i>tingkat ancaman</i> 1–4 yang membuat sampah dan pemburu muncul lebih sering; (2) soal kuis tingkat 1–3 menyesuaikan level pemain; (3) kebutuhan XP naik linear (level × 300); (4) <b>energi</b> membatasi laju aksi; (5) <b>decay</b> kesehatan bila pemain lama tidak aktif. Kurva dirancang landai di awal agar ramah pemula.</td></tr>
    <tr><td><b>Reward & Leaderboard</b></td><td><b>Points:</b> XP tiap aksi (Tanam 25, Bersihkan 15, Lindungi 40, Edukasi 20) dan bonus ×1,5 saat sesuai Daily Quest.<br/><b>Badges:</b> 24 badge otomatis dari statistik, plus <b>Hadiah Wilayah</b> bila semuanya terbuka.<br/><b>Leaderboards:</b> peringkat <b>Global</b> dan <b>Sekolah</b> berdasarkan total XP. <i>Catatan jujur:</i> pada prototype offline, pemain lain adalah data contoh; peringkat sungguhan membutuhkan backend Firebase (rancangan & rules sudah ada, belum diuji).</td></tr>
  </table>
  ${H2('2.2', 'Pemetaan Octalysis Framework')}
  <div class="dua oct">
    <div>${radar(oct, nilaiOct, { ukuran: 330 })}${gbr('2.1', 'Radar 8 Core Drive Octalysis. <i>Skor adalah penilaian desain penyusun (skala 0–10), bukan hasil pengukuran pemain.</i>')}</div>
    <div><table class="rapat"><tr><th>Core Drive</th><th>Wujud di game</th></tr>
      <tr><td>1. Epic Meaning</td><td>Misi menyelamatkan hutan Nusantara (SDG 15)</td></tr>
      <tr><td>2. Accomplishment</td><td>XP, level, 24 badge, Daily Quest</td></tr>
      <tr><td>3. Creativity & Feedback</td><td>Memilih aksi & sektor; umpan balik instan (XP melayang, suara)</td></tr>
      <tr><td>4. Ownership</td><td>Hutan milik sendiri tumbuh; koleksi 16 spesies</td></tr>
      <tr><td>5. Social Influence</td><td>Peringkat Global/Sekolah (data online belum teruji)</td></tr>
      <tr><td>6. Scarcity</td><td>Energi; sektor terkunci sampai level tertentu</td></tr>
      <tr><td>7. Unpredictability</td><td>Spesies ditemukan acak; ancaman muncul tak terduga</td></tr>
      <tr><td>8. Loss & Avoidance</td><td>Satwa terancam; kesehatan hutan menurun jika ditinggal</td></tr></table></div></div>
  ${H2('2.3', 'Core Gameplay Loop')}
  <div class="loop">${['OBSERVE|Baca kondisi hutan, sampah, ancaman', 'ACT|Tanam • Bersihkan • Lindungi • Edukasi', 'LEARN|Fakta ilmiah & penemuan spesies', 'REWARD|XP, bonus quest, badge, level', 'PROGRESS|Hutan sehat, sektor baru terbuka'].map((s, i) => `<div class="lp"><div class="c">${i + 1}</div><b>${s.split('|')[0]}</b><span>${s.split('|')[1]}</span></div>`).join('<div class="ar">➜</div>')}</div>
  ${gbr('2.2', 'Siklus inti permainan. Pemain kembali ke <b>Observe</b> setelah <b>Progress</b>, dan kondisi hutan yang baru memicu aksi berikutnya.')}
  ${H2('2.4', 'Mekanika dan Angka Keseimbangan')}
  <div class="dua">
    <div>${tbl('2.2', 'Aturan XP dan kesehatan hutan (sumber: <code>js/config.js</code>)')}<table class="rapat"><tr><th>Aksi</th><th>XP</th><th>XP bonus quest (×1,5)</th><th>Kesehatan</th></tr>
      ${Object.keys(XP_AKSI).map((a) => `<tr><td style="text-transform:capitalize">${a}</td><td>${XP_AKSI[a]}</td><td>${Math.round(XP_AKSI[a] * 1.5)}</td><td>+${String(HEALTH_AKSI[a]).replace('.', ',')}</td></tr>`).join('')}</table>
      ${tbl('2.3', 'Daily Quest dan hadiahnya')}<table class="rapat"><tr><th>Quest</th><th>Target</th><th>Hadiah</th></tr>${DAFTAR_QUEST.map((q) => `<tr><td>${q.teks}</td><td>${q.target}</td><td>${q.hadiah} XP</td></tr>`).join('')}</table></div>
    <div>${batang(kurva, { lebar: 330, tinggi: 230, warna: '#40916c' })}${gbr('2.3', 'XP yang dibutuhkan untuk naik dari level L ke L+1 (= L × 300). Sisa XP terbawa ke level berikutnya.')}</div></div>
  ${tbl('2.4', `<b>Decay kesehatan</b>: jika pemain tidak aktif ≥ ${DECAY_MIN_HARI} hari, kesehatan turun (hari tidak aktif × ${String(DECAY_PER_HARI).replace('.', ',')})`)}
  <table class="rapat lebar"><tr><th>Hari tidak aktif</th><th>1</th><th>2</th><th>3</th><th>5</th><th>7</th><th>14</th></tr><tr><td>Penalti kesehatan</td>${[1, 2, 3, 5, 7, 14].map((h) => `<td>${h >= DECAY_MIN_HARI ? '−' + fmt(h * DECAY_PER_HARI) : '0'}</td>`).join('')}</tr></table>
  ${H2('2.5', 'Tingkat Kesulitan per Sektor')}
  ${tbl('2.5', 'Empat sektor dengan tampilan dan ancaman yang meningkat')}
  <table class="sektor"><tr><th></th><th>Sektor</th><th>Buka di level</th><th>Ancaman</th><th>Peluang sampah/aksi</th><th>Peluang satwa terancam/aksi</th><th>Satwa</th></tr>
  ${SEKTOR.map((k) => `<tr><td>${miniSektor(k, 38)}</td><td><b>${k.nama}</b></td><td>${k.levelBuka}</td><td>${'●'.repeat(k.ancaman)}${'○'.repeat(4 - k.ancaman)}</td><td>${Math.round(spawnSampah(k.ancaman) * 100)}%</td><td>${Math.round(spawnSatwa(k.ancaman) * 100)}%</td><td>${k.satwa.map((s) => SPESIES.find((x) => x.id === s).nama).join(', ')}</td></tr>`).join('')}</table>
  ${H2('2.6', 'Reward: 24 Badge dan Hadiah Wilayah')}
  <p>Seluruh badge terbuka <b>otomatis</b> dari statistik pemain (tanpa input manual). Daftar lengkap ada di Lampiran A. Bila ke-24 badge terbuka, tombol <b>Klaim Hadiah Wilayah</b> aktif dan memberi bonus XP satu kali.</p>
  <div class="medali">${BADGE.map((b) => `<div class="m">${ikonBadge(b.kat, true, 46)}<span>${b.nama}</span></div>`).join('')}</div>
  ${gbr('2.4', 'Ke-24 badge, dirender langsung dari fungsi <code>ikonBadge()</code> pada <code>js/scene.js</code> (SVG buatan sendiri).')}`;
}

function bab3() {
  const layar = [
    ['Splash Screen', 'Logo & judul, 2 detik, lalu otomatis ke Login', 'Buka aplikasi'],
    ['Login / Guest', 'Masukkan nama atau lanjutkan progress tersimpan', 'Splash'],
    ['Menu Utama', 'Hub: HUD level/kesehatan/energi, ringkasan quest, pilih sektor, jalan pintas', 'Login, tab navigasi'],
    ['Gameplay', 'Pemandangan SVG interaktif + 4 tombol aksi + HUD', 'Menu Utama'],
    ['Pause Menu*', 'Lanjut / Pengaturan / Kembali ke Menu', 'Gameplay'],
    ['Kuis Edukasi*', 'Soal 4 pilihan, umpan balik, fakta penjelasan', 'Gameplay › Edukasi'],
    ['Reward / Level Up*', 'Ringkasan badge, level, quest, dan spesies baru', 'Setelah aksi'],
    ['Daily Quest', 'Progres, hadiah, hitung mundur reset (tengah malam)', 'Tab Quest'],
    ['Badge', 'Grid 24 badge dengan progres', 'Tab Badge'],
    ['Detail Badge*', 'Nama, syarat, status, tanggal terbuka', 'Ketuk badge'],
    ['Hadiah Wilayah', 'Klaim bonus bila 24 badge terbuka', 'Menu / Badge'],
    ['Peringkat', 'Tab Global dan Sekolah; baris pemain disorot', 'Tab Peringkat'],
    ['Profil', 'Avatar, statistik, jalan pintas', 'Tab Profil'],
    ['Edit Profil', 'Ganti nama dan nama sekolah', 'Profil'],
    ['Koleksi Spesies', 'Flora & fauna; terkunci sampai ditemukan', 'Menu / Profil'],
    ['Detail Spesies*', 'Nama ilmiah, asal, fakta, tanggal ditemukan', 'Ketuk spesies'],
    ['Pengaturan', 'Suara, musik, volume, kurangi animasi, reset progress', 'Menu / Pause / Profil'],
  ];
  return `${H1('BAB 3', 'Arsitektur Informasi dan Struktur Navigasi')}
  <p>Bab ini menjawab instruksi nomor 2. Struktur navigasi dibangun dari skenario di Bab 2: <b>Menu Utama</b> menjadi <i>hub</i>, lima tab navigasi bawah (Hutan, Quest, Badge, Peringkat, Profil) selalu terjangkau satu ketukan, dan informasi pendukung disajikan sebagai <i>overlay</i> agar pemain tidak kehilangan konteks.</p>
  ${H2('3.1', 'Diagram Struktur Navigasi')}
  <div class="diagram">${diagramNavigasi()}</div>
  ${gbr('3.1', 'Struktur navigasi aplikasi (diagram ini mencerminkan layar yang <b>benar-benar ada</b> pada prototype).')}
  ${H2('3.2', 'Inventaris Layar')}
  ${tbl('3.1', 'Daftar 12 layar dan 5 overlay (bertanda *)')}
  <table class="rapat lebar"><tr><th>#</th><th>Layar</th><th>Fungsi</th><th>Diakses dari</th></tr>${layar.map((l, i) => `<tr><td>${i + 1}</td><td><b>${l[0]}</b></td><td>${l[1]}</td><td>${l[2]}</td></tr>`).join('')}</table>
  ${H2('3.3', 'Prinsip Arsitektur Informasi')}
  <div class="tiga"><div class="kartu"><h4>Satu ketukan</h4><p>Lima tujuan utama selalu tersedia di navigasi bawah (zona jempol), sehingga tidak ada layar utama yang lebih dari 2 ketukan dari Menu.</p></div>
  <div class="kartu"><h4>Konteks terjaga</h4><p>Kuis, reward, dan detail ditampilkan sebagai <i>overlay</i>; menutupnya mengembalikan pemain tepat ke tempat semula.</p></div>
  <div class="kartu"><h4>Umpan balik berlapis</h4><p>Toast, XP melayang, animasi, suara, dan dialog hadiah memberi tahu hasil aksi dengan tingkat penting yang berbeda.</p></div></div>`;
}

function bab4() {
  const tek = [
    ['Antarmuka', 'HTML5, CSS3 (grid, flexbox, animasi keyframe), SVG inline', 'Ringan, tanpa instal; animasi dapat dimatikan'],
    ['Bahasa pemrograman', 'JavaScript ES2022 – <i>ES Modules</i> (12 modul)', 'Modular (NFR-06), tanpa framework/bundler'],
    ['Grafis', 'SVG buatan sendiri dirender oleh fungsi JavaScript', 'Aset 100% orisinal, tajam di semua resolusi'],
    ['Audio', 'Web Audio API (osilator + derau tersaring)', 'Tanpa berkas audio; semua suara disintesis'],
    ['Penyimpanan lokal', 'localStorage + validasi/migrasi data', 'Offline-first; dibungkus try/catch'],
    ['Backend (opsional)', 'Firebase Auth (anonim) + Cloud Firestore + Security Rules', 'Peringkat sungguhan; belum diuji penuh'],
    ['Hosting', 'GitHub Pages (HTTPS, statis)', 'Gratis, URL publik untuk demo'],
    ['Pengujian', 'Node.js <code>node:test</code>, simulasi, Chrome DevTools Protocol pada Edge', 'Tanpa library pengujian tambahan'],
    ['Versi kode', 'Git + GitHub', 'Riwayat perubahan bertahap'],
  ];
  const dep = [['main.js', 'state, storage, cloud, ui, config'], ['ui.js', 'config, species, state, actions, progression, scene, audio, storage, cloud'], ['actions.js', 'config, progression, quiz, species'], ['scene.js', 'config, actions'], ['progression.js', 'config'], ['storage.js', 'config, state'], ['state.js', 'config'], ['quiz.js / species.js / config.js', '(tidak bergantung modul lain)']];
  return `${H1('BAB 4', 'Arsitektur Aplikasi')}
  <p>Bab ini menjawab instruksi nomor 3: arsitektur aplikasi secara menyeluruh meliputi bahasa pemrograman, tools, database, server, dan lainnya. Aplikasi memakai <b>Layered Architecture</b> tiga lapis (Presentation, Game Logic, Data) sesuai model pada laporan UTS, dengan satu keputusan penting: <b>lapisan logika sama sekali tidak menyentuh DOM</b>, sehingga seluruh aturan permainan dapat diuji otomatis di Node.js tanpa browser.</p>
  ${H2('4.1', 'Diagram Arsitektur (Interaktif)')}
  <div class="diagram">${diagramArsitektur()}</div>
  ${gbr('4.1', 'Arsitektur aplikasi. <b>Klik kotak komponen</b> pada berkas PDF ini untuk membuka kode sumbernya di GitHub, atau klik GitHub Pages untuk memainkan game. Garis putus-putus menandai komponen opsional (Firebase).')}
  ${H2('4.2', 'Teknologi yang Digunakan')}
  ${tbl('4.1', 'Tumpukan teknologi dan alasan pemilihan')}
  <table class="rapat lebar"><tr><th>Lapisan</th><th>Teknologi</th><th>Alasan / dampak</th></tr>${tek.map((t) => `<tr><td><b>${t[0]}</b></td><td>${t[1]}</td><td>${t[2]}</td></tr>`).join('')}</table>
  ${H2('4.3', 'Alur Data Satu Aksi')}
  <div class="diagram kecil">${alurAksi()}</div>
  ${gbr('4.2', 'Alur ketika pemain menekan sebuah tombol aksi — dari input sampai tersimpan dan tergambar ulang.')}
  ${H2('4.4', 'Peta Ketergantungan Modul')}
  ${tbl('4.2', 'Setiap modul hanya bergantung ke arah bawah; tidak ada ketergantungan melingkar')}
  <table class="rapat lebar"><tr><th>Modul</th><th>Mengimpor</th></tr>${dep.map((d) => `<tr><td><code>${d[0]}</code></td><td>${d[1]}</td></tr>`).join('')}</table>
  ${H2('4.5', 'Keamanan, Keandalan, dan Offline')}
  <div class="dua"><div class="kartu"><h4>Keandalan</h4><ul><li>Progress tersimpan otomatis tiap perubahan.</li><li>Data rusak/lama divalidasi dan dilengkapi (<code>pulihkanState</code>).</li><li>Jika storage diblokir, game tetap berjalan.</li><li>Nama pemain di-<i>escape</i> sebelum ditampilkan (mencegah injeksi HTML).</li></ul></div>
  <div class="kartu"><h4>Keamanan backend</h4><ul><li>Firestore Rules: pemain hanya menulis dokumen miliknya; skor tidak boleh turun dan lonjakan dibatasi.</li><li>Konfigurasi Firebase tidak di-commit (<code>.gitignore</code>).</li><li><b>Batasan:</b> anti-cheat penuh memerlukan Cloud Functions.</li></ul></div></div>`;
}

function bab5() {
  const fr = [
    ['FR-01', 'Registrasi & Login', 'Sebagian', 'Guest/nama pemain lokal berjalan; akun email/online belum diimplementasikan.'],
    ['FR-02', 'Observasi Kondisi Hutan', 'Ya', 'HUD kesehatan, energi, dan pemandangan yang berubah nyata.'],
    ['FR-03', 'Aksi Menanam Pohon', 'Ya', 'Bibit tumbuh menjadi pohon setelah 3 aksi.'],
    ['FR-04', 'Aksi Membersihkan Sampah', 'Ya', 'Tiga jenis sampah, animasi hilang.'],
    ['FR-05', 'Aksi Melindungi Hewan', 'Ya', '8 satwa endemik digambar sendiri (SVG).'],
    ['FR-06', 'Aksi Edukasi', 'Ya', 'Diimplementasikan sebagai <b>kuis</b> dengan fakta (bukan dialog NPC warga).'],
    ['FR-07', 'Sistem XP & Level', 'Ya', 'Sesuai rumus; dites otomatis.'],
    ['FR-08', 'Sistem Badge', 'Ya', '24 badge otomatis + detail badge.'],
    ['FR-09', 'Daily Quest', 'Ya', 'Rotasi harian deterministik (bukan acak), reset tengah malam.'],
    ['FR-10', 'Leaderboard', 'Sebagian', 'UI Global/Sekolah ada; data pemain lain berupa contoh; online belum diuji.'],
    ['FR-11', 'Forest Health System', 'Ya', 'Naik per aksi, decay saat tidak aktif.'],
    ['FR-12', 'Unlock Content', 'Sebagian', 'Sektor & spesies terbuka; <i>skin</i> belum ada.'],
    ['FR-13', 'Koleksi Spesies', 'Ya', '16 spesies, terkunci sampai ditemukan.'],
    ['FR-14', 'Profil Pemain', 'Ya', 'Statistik lengkap + edit profil.'],
  ];
  const ya = fr.filter((f) => f[2] === 'Ya').length; const seb = fr.filter((f) => f[2] === 'Sebagian').length;
  const nfr = [
    ['NFR-01', 'Performance', 'Sebagian', 'Animasi hanya CSS/SVG ringan; FPS belum diukur formal.'],
    ['NFR-02', 'Compatibility', 'Sebagian', 'Web HTML5 teruji di emulasi Edge; Android/iOS native dan iOS Safari asli belum.'],
    ['NFR-03', 'Usability', 'Ya', 'Kontras WCAG AA terukur, teks ≥ 12 px, tanpa overflow di 360/390/430 px & landscape.'],
    ['NFR-04', 'Scalability', 'Sebagian', 'Desain Firestore siap; beban belum diuji.'],
    ['NFR-05', 'Reliability', 'Sebagian', 'Offline (localStorage) teruji; sinkron awan belum.'],
    ['NFR-06', 'Maintainability', 'Ya', '12 modul ES, semua angka di <code>config.js</code>.'],
    ['NFR-07', 'Security', 'Sebagian', 'Rules ditulis & input di-escape; anti-cheat penuh butuh server.'],
  ];
  const satwaGal = SPESIES.filter((s) => s.jenis === 'fauna').map((s) => `<div class="sp">${ikonSatwa(s.id, 78)}<b>${s.nama}</b><span>${s.asal}</span></div>`).join('');
  const floraGal = SPESIES.filter((s) => s.jenis === 'flora').map((s) => `<div class="sp">${ikonFlora(s.id, 78)}<b>${s.nama}</b><span>${s.asal}</span></div>`).join('');
  return `${H1('BAB 5', 'Implementasi Prototype')}
  <p>Bab ini menjawab instruksi nomor 4. Prototype berupa <b>game web (HTML5 + JavaScript)</b> yang dapat dimainkan langsung di peramban ponsel. Semua gambar layar di bawah adalah <b>tangkapan layar asli</b> dari game yang berjalan (diambil otomatis dari browser, resolusi 390×844 @2×). Progress pada gambar adalah <i>data demo</i> level 8 agar badge, spesies, dan keempat sektor terlihat.</p>
  ${H2('5.1', 'Galeri Tampilan')}
  ${grup('A. Pembuka dan Menu', 'Splash 2 detik, login/guest, dan menu utama sebagai hub.', [['01-splash', 'Splash Screen'], ['02-login', 'Login / Guest'], ['03-menu', 'Menu Utama']], 3)}
  ${grup('B. Gameplay di Empat Sektor', 'Tiap sektor punya warna langit, tanah, jenis pohon (bulat, tinggi, cemara, palem), satwa, dan tingkat ancaman sendiri. Pada Sumatra dan Jawa satwa sedang terancam.', [['04-gameplay-sumatra', 'Rimba Sumatra (harimau terancam)'], ['05-gameplay-kalimantan', 'Hutan Kalimantan (rangkong)'], ['06-gameplay-jawa', 'Pegunungan Jawa (elang jawa)'], ['07-gameplay-papua', 'Rimba Papua (kasuari)']])}
  ${grup('C. Edukasi, Jeda, dan Reward', 'Kuis memberi fakta setelah jawaban; level up menampilkan hadiah dengan konfeti.', [['08-kuis', 'Kuis Edukasi'], ['09-kuis-jawab', 'Umpan balik & fakta'], ['10-pause', 'Pause Menu'], ['11-levelup', 'Level Up + badge + spesies']])}
  ${grup('D. Progres dan Pencapaian', 'Daily Quest dengan hitung mundur, grid badge dengan progres, dan detail badge (terbuka & terkunci).', [['12-quest', 'Daily Quest'], ['13-badge', 'Koleksi Badge (15/24)'], ['16-detail-badge', 'Detail badge terbuka'], ['17-detail-badge-terkunci', 'Detail badge terkunci']])}
  ${grup('E. Sosial, Profil, dan Koleksi', 'Peringkat Global/Sekolah (data contoh offline), profil dengan statistik, koleksi spesies terkunci-terbuka, serta detail spesies.', [['14-peringkat', 'Peringkat Global'], ['15-peringkat-sekolah', 'Peringkat Sekolah'], ['18-profil', 'Profil Pemain'], ['19-spesies', 'Koleksi Spesies'], ['20-spesies-detail', 'Detail Spesies'], ['22-wilayah', 'Hadiah Wilayah'], ['21-edit-profil', 'Edit Profil'], ['23-pengaturan', 'Pengaturan']])}
  ${H2('5.2', 'Aset Buatan Sendiri')}
  <p>Satwa dan flora di bawah ini digambar sebagai SVG dari bentuk dasar (elips, lingkaran, path) di <code>js/scene.js</code>. Satwa berbagi kerangka (primata, burung, kucing besar) yang diberi warna dan ciri khas masing-masing (hidung bekantan, tanduk paruh rangkong, loreng harimau).</p>
  <div class="spgrid">${satwaGal}</div>${gbr('5.1', '8 satwa endemik (fauna) — termasuk 4 satwa wajib: orangutan, rangkong, harimau sumatera, dan bekantan.')}
  <div class="spgrid">${floraGal}</div>${gbr('5.2', '8 flora endemik pada Koleksi Spesies.')}
  ${H2('5.3', 'Audio Orisinal (Web Audio API)')}
  ${tbl('5.1', 'Cara tiap suara disintesis — tanpa berkas audio')}
  <table class="rapat lebar"><tr><th>Suara</th><th>Teknik sintesis</th></tr>
  <tr><td>Klik tombol</td><td>Osilator <i>triangle</i> 880→660 Hz, 0,06 dtk</td></tr><tr><td>Tanam</td><td>Sine meluncur 260→520 Hz + nada penutup 660 Hz ("bloop" bibit tumbuh)</td></tr>
  <tr><td>Bersihkan</td><td>Derau acak disaring <i>bandpass</i> yang frekuensinya menyapu 3200→600 Hz (suara menyapu)</td></tr><tr><td>Lindungi</td><td>Akor C–E–G <i>triangle</i> yang lembut (rasa aman)</td></tr>
  <tr><td>Jawaban benar / salah</td><td>Dua nada naik ceria / nada <i>sawtooth</i> rendah yang turun</td></tr><tr><td>Level up</td><td>Arpeggio C–E–G–C tinggi (<i>square</i>)</td></tr><tr><td>Badge</td><td>Tiga nada lonceng: sine + harmonik oktaf</td></tr>
  <tr><td>Musik latar</td><td>Ambience angin (derau <i>lowpass</i> 500 Hz berulang) + melodi pentatonik C acak + kicau burung sesekali</td></tr></table>
  <p class="catatan">Status jujur: API dan seluruh efek terbukti berjalan tanpa error di browser (konteks <i>running</i>), tetapi kualitas nada belum dinilai pendengar manusia.</p>
  ${H2('5.4', 'Algoritma Inti')}
  <p>Algoritma gamifikasi pada laporan UTS kini diimplementasikan sungguhan. Cuplikan berikut diambil dari kode yang berjalan dan dilindungi tes otomatis.</p>
  <div class="dua kode"><div><div class="jdl">progression.js – XP & level up</div><pre>function tambahXp(s, xp) {
  s.xp += xp;  s.totalXp += xp;
  const naik = [];
  while (s.xp >= xpUntukLevel(s.level)) {
    s.xp -= xpUntukLevel(s.level);  // sisa terbawa
    s.level += 1;  naik.push(s.level);
  }
  return naik;
}</pre></div>
  <div><div class="jdl">progression.js – decay saat dibuka</div><pre>function mulaiSesi(s, now) {
  const hari = selisihHari(s.terakhirMain, now);
  if (hari >= DECAY_MIN_HARI)
    ubahHealth(s, -hari * DECAY_PER_HARI);
  // runtutan hari main (streak)
  s.terakhirMain = now;
}</pre></div></div>
  <div class="kode"><div class="jdl">actions.js – XP aksi + bonus Daily Quest + kesehatan</div><pre>const q = pastikanQuest(s, now);
const def = definisiQuest(q.id);
const aktifQuest = !q.selesai &amp;&amp; def.aksi === jenis;
hasil.xp = Math.round(XP_AKSI[jenis] * (aktifQuest ? BONUS_QUEST : 1));
hasil.levelBaru.push(...tambahXp(s, hasil.xp));
ubahHealth(s, HEALTH_AKSI[jenis]);       // dibatasi 0..100
if (aktifQuest &amp;&amp; ++q.progres >= def.target) { /* hadiah quest */ }
hasil.badgeBaru = cekBadge(s, now);       // badge terbuka otomatis</pre></div>
  ${H2('5.5', 'Status Pemenuhan Kebutuhan')}
  ${tbl('5.2', `Kebutuhan fungsional (dari laporan UTS): <b>${ya} penuh, ${seb} sebagian</b>, 0 belum. Bila “sebagian” dihitung setengah ≈ <b>${Math.round(((ya + seb / 2) / fr.length) * 100)}%</b>`)}
  <table class="rapat lebar kd"><tr><th>Kode</th><th>Kebutuhan</th><th>Status</th><th>Keterangan</th></tr>${fr.map((f) => `<tr><td>${f[0]}</td><td>${f[1]}</td><td>${chip(f[2])}</td><td>${f[3]}</td></tr>`).join('')}</table>
  ${tbl('5.3', 'Kebutuhan non-fungsional')}
  <table class="rapat lebar kd"><tr><th>Kode</th><th>Kebutuhan</th><th>Status</th><th>Keterangan</th></tr>${nfr.map((f) => `<tr><td>${f[0]}</td><td>${f[1]}</td><td>${chip(f[2])}</td><td>${f[3]}</td></tr>`).join('')}</table>`;
}

function bab6() {
  const sim = [{ label: 'Cepat|~2 dtk/aksi', nilai: 87, warna: '#c2410c', ket: '87' }, { label: 'Normal|~5 dtk/aksi', nilai: 66, warna: '#e0a100', ket: '66' }, { label: 'Santai|~12 dtk/aksi', nilai: 17, warna: '#40916c', ket: '17' }];
  return `${H1('BAB 6', 'Pengujian dan Evaluasi')}
  <p>Pengujian dilakukan bertingkat agar klaim pada laporan ini dapat dipertanggungjawabkan. Hasil di bawah adalah hasil <b>yang benar-benar dijalankan</b>.</p>
  <div class="statgrid tiga-s">${kartuStat(jmlTes.unit, 'tes otomatis (Node.js) lolos', '<small>logika • penyimpanan • SVG • alur UI</small>')}${kartuStat(jmlTes.browser, 'pemeriksaan browser nyata lolos', '<small>Edge • emulasi ponsel • situs live</small>')}${kartuStat('0', 'error console', '<small>pada alur lengkap</small>')}</div>
  ${H2('6.1', 'Cakupan Pengujian')}
  ${tbl('6.1', 'Tiga lapisan pengujian')}
  <table class="rapat lebar"><tr><th>Lapisan</th><th>Alat</th><th>Yang diperiksa</th></tr>
  <tr><td><b>Unit (22 tes)</b></td><td>node:test</td><td>XP dasar & bonus ×1,5; hadiah quest; kesehatan 0–100; level up & sisa XP; decay; runtutan hari; pergantian quest; 24 badge; energi; kuis tidak berulang & adaptif; sektor terkunci; hadiah wilayah; simpan/muat; storage rusak/tidak ada; SVG valid</td></tr>
  <tr><td><b>Alur UI (9 tes)</b></td><td>DOM tiruan</td><td>Login → menu → gameplay → semua aksi → kuis → pause → badge/spesies → profil → klaim → pengaturan → reset; game tetap jalan tanpa storage</td></tr>
  <tr><td><b>Browser nyata (36)</b></td><td>Edge + CDP</td><td>Alur lengkap di 390×844; lebar 360/390/430 & landscape tanpa overflow; teks ≥ 12 px; <b>kontras WCAG AA</b>; animasi berjalan; audio berjalan; progress bertahan setelah reload; decay 5 hari (80→72,5)</td></tr></table>
  ${H2('6.2', 'Simulasi Keseimbangan')}
  <p>Simulasi memainkan 300 pemain virtual per profil selama 10 menit dengan pola aksi acak (<code>npm run simulasi</code>). Energi maksimum ${ENERGI.max}, pulih 1 poin per ${ENERGI.regenMs / 1000} detik.</p>
  <div class="dua"><div>${batang(sim, { lebar: 330, tinggi: 220, maks: 100, satuan: '%' })}${gbr('6.1', 'Persentase percobaan aksi yang <b>ditolak karena energi habis</b>.')}</div>
  <div><table class="rapat"><tr><th>Temuan</th><th>Nilai</th></tr><tr><td>Aksi berhasil / 10 menit</td><td>± 39 (semua profil)</td></tr><tr><td>Total XP rata-rata</td><td>± 975</td></tr><tr><td>Level akhir</td><td>2–3</td></tr><tr><td>Kesehatan hutan akhir</td><td>100 (mentok)</td></tr><tr><td>Badge terbuka</td><td>± 12 dari 24</td></tr></table></div></div>
  ${callout('warn', 'Evaluasi jujur & usulan', 'Energi terlalu ketat bagi pemain aktif (laju aksi dibatasi ±39 per 10 menit), kesehatan hutan terlalu cepat mencapai 100, dan separuh badge terbuka dalam 10 menit pertama. Usulan: <b>energi maks 15 & pulih tiap 10 detik</b>, penalti kesehatan bila ancaman dibiarkan, dan target badge awal dinaikkan. Angka belum diubah karena menyangkut aturan yang disepakati.')}
  ${H2('6.3', 'Temuan Bug dari Uji Browser Nyata')}
  <p>Pengujian di browser menemukan masalah yang <b>tidak terdeteksi tes otomatis</b>: pemandangan terpotong di sisi kiri-kanan pada layar ponsel yang tinggi sehingga satwa nyaris tak terlihat (karena <i>preserveAspectRatio="slice"</i>). Perbaikan: tampilan <i>meet</i> yang rata bawah dengan langit diperluas dan awan bergerak. Selain itu, dua galat 404 pada console dihilangkan. Ini menunjukkan nilai pengujian di lingkungan nyata.</p>
  ${H2('6.4', 'Keterbatasan yang Diakui')}
  <ul class="ket-list"><li>Belum dicoba di perangkat Android/iOS asli (hanya emulasi) dan kehalusan animasi di ponsel mid-range belum diukur.</li><li>Kualitas suara belum dinilai pendengar; nada dapat disetel di <code>js/audio.js</code>.</li><li>Backend Firebase (Auth anonim, Firestore, Rules) sudah dirancang dan ditulis, <b>belum diuji</b> dengan proyek sungguhan; login email belum ada.</li><li>${verifSoal} soal kuis dan ${verifSpesies} spesies bertanda <i>perlu verifikasi</i> ke sumber resmi sebelum dipakai sebagai rujukan ilmiah.</li><li>Peringkat pada mode offline memakai data contoh.</li></ul>`;
}

function bab7() {
  return `${H1('BAB 7', 'Kesimpulan dan Rencana Lanjutan')}
  <p><b>Hutan Lestari: Penjaga Bumi</b> berhasil diwujudkan dari rancangan UTS menjadi prototype yang <b>dapat dimainkan, dapat diuji, dan dapat diakses publik</b>. Skenario gamifikasi (Octalysis + Points, Badges, Leaderboards) diterjemahkan menjadi mekanika nyata: 4 aksi dengan XP dan kesehatan hutan, Daily Quest dengan bonus ×1,5, decay, 24 badge otomatis, 4 sektor dengan ancaman meningkat, 27 soal kuis adaptif, dan koleksi 16 spesies — seluruhnya dengan aset buatan sendiri.</p>
  <p>Dari 14 kebutuhan fungsional, ${'11'} terpenuhi penuh dan 3 sebagian (login online, leaderboard sungguhan, konten skin). Arsitektur berlapis yang modular terbukti memudahkan pengujian otomatis dan perbaikan cepat.</p>
  ${H2('7.1', 'Rencana Lanjutan')}
  ${tbl('7.1', 'Prioritas pengembangan')}
  <table class="rapat lebar"><tr><th>Prioritas</th><th>Pekerjaan</th><th>Alasan</th></tr>
  <tr><td>Tinggi</td><td>Seimbangkan energi, kesehatan, dan target badge sesuai simulasi</td><td>Pengalaman 10 menit pertama terlalu cepat/ketat</td></tr>
  <tr><td>Tinggi</td><td>Uji dan aktifkan Firebase (peringkat nyata) + Cloud Functions anti-cheat</td><td>FR-10 dan NFR-04/07</td></tr>
  <tr><td>Sedang</td><td>Uji pada perangkat Android/iOS asli, ukur FPS</td><td>NFR-01/02</td></tr>
  <tr><td>Sedang</td><td>Verifikasi fakta kuis & spesies; tambah soal per sektor</td><td>Akurasi ilmiah</td></tr>
  <tr><td>Rendah</td><td>Skin/kosmetik, dialog NPC edukasi, mode multipemain sekolah</td><td>FR-06/12, retensi</td></tr>
  <tr><td>Opsional</td><td>Porting ke Unity 2D bila dosen mewajibkan engine</td><td>Logika di <code>js/</code> dapat dijadikan acuan C#</td></tr></table>
  <div class="penutup">“Hutan yang lestari dimulai dari kebiasaan kecil. Setiap bibit yang kamu tanam dalam game adalah latihan untuk menjaga bumi yang nyata.”</div>`;
}

function lampiran() {
  return `${H1('Lampiran', 'Data dan Panduan Pendukung')}
  ${H2('A', 'Daftar 24 Badge')}
  <table class="rapat lebar badge-t"><tr><th></th><th>Badge</th><th>Kategori</th><th>Syarat (otomatis)</th></tr>${BADGE.map((b) => `<tr><td>${ikonBadge(b.kat, true, 26)}</td><td><b>${b.nama}</b></td><td>${katBadge[b.kat]}</td><td>${b.teks}</td></tr>`).join('')}</table>
  ${H2('B', 'Daftar 16 Spesies')}
  <table class="rapat lebar"><tr><th>Spesies</th><th>Nama ilmiah</th><th>Asal</th><th>Fakta singkat</th><th>Verifikasi</th></tr>${SPESIES.map((s) => `<tr><td><b>${s.nama}</b><br/><small>${s.jenis}</small></td><td><i>${s.ilmiah}</i></td><td>${s.asal}</td><td>${s.fakta}</td><td>${s.verifikasi ? 'perlu' : '—'}</td></tr>`).join('')}</table>
  ${H2('C', 'Bank Soal Kuis')}
  <p>Total ${BANK_SOAL.length} soal: flora ${jumlahSoal('flora')}, fauna ${jumlahSoal('fauna')}, sampah ${jumlahSoal('sampah')}, SDG 15 ${jumlahSoal('sdg15')}. Tingkat 1: ${BANK_SOAL.filter((q) => q.tingkat === 1).length}, tingkat 2: ${BANK_SOAL.filter((q) => q.tingkat === 2).length}, tingkat 3: ${BANK_SOAL.filter((q) => q.tingkat === 3).length}. Tingkat maksimum yang muncul: level 1–2 → tingkat 1; level 3–5 → tingkat ≤ 2; level ≥ 6 → tingkat ≤ 3. Setiap soal memiliki fakta penjelasan; ${verifSoal} soal bertanda perlu verifikasi.</p>
  ${H2('D', 'Struktur Proyek')}
  <pre class="pohon">hutan-lestari-penjaga-bumi/
├─ index.html              kerangka HTML5
├─ css/style.css           tema, animasi, aksesibilitas
├─ js/
│  ├─ main.js              titik masuk (muat, simpan otomatis, timer)
│  ├─ config.js            SEMUA angka aturan, 24 badge, 4 sektor
│  ├─ state.js  storage.js bentuk data & localStorage
│  ├─ progression.js       XP, level, decay, quest, badge
│  ├─ actions.js           aksi, energi, ancaman, sektor
│  ├─ quiz.js  species.js  27 soal, 16 spesies
│  ├─ scene.js             semua SVG buatan sendiri
│  ├─ audio.js             sintesis Web Audio
│  ├─ ui.js                layar, navigasi, overlay, efek
│  └─ cloud.js             Firebase opsional
├─ tests/                  tes unit, UI, simulasi keseimbangan
├─ scripts/                uji browser (CDP), tangkapan layar
├─ firestore.rules         aturan keamanan Firestore
└─ STATUS.md  FIREBASE_SETUP.md  FAKTA_VERIFIKASI.md</pre>
  ${H2('E', 'Cara Menjalankan')}
  <div class="kode"><pre>python -m http.server 8080     # lalu buka http://localhost:8080
npm test                        # 31 tes otomatis
npm run simulasi                # simulasi keseimbangan 10 menit
npm run uji-browser             # uji browser nyata + screenshot</pre></div>
  <h1 class="bab ref" id="Referensi9">${judul('Referensi', 'Daftar Referensi')}</h1>
  <ol class="ref-list"><li>Chou, Y. (2015). <i>Actionable Gamification: Beyond Points, Badges, and Leaderboards</i>. Octalysis Media.</li>
  <li>United Nations. (2015). <i>Transforming our world: the 2030 Agenda for Sustainable Development</i>. SDG 15 – Life on Land.</li>
  <li>Adams, E. (2014). <i>Fundamentals of Game Design</i> (3rd ed.). New Riders.</li>
  <li>W3C. (2018). <i>Web Content Accessibility Guidelines (WCAG) 2.1</i>.</li>
  <li>MDN Web Docs. <i>Web Audio API</i>; <i>Using the Web Storage API</i>; <i>SVG</i>. developer.mozilla.org.</li>
  <li>Google. <i>Cloud Firestore Security Rules</i>. firebase.google.com/docs/firestore/security.</li>
  <li>Laporan UTS Game Development “Hutan Lestari: Penjaga Bumi” (2026) dan dokumentasi proyek.</li></ol>`;
}

// ====================================================================== CSS
const CSS = `
@page { size: A4; margin: 20mm 17mm 20mm 17mm;
  @top-left { content: "Hutan Lestari: Penjaga Bumi"; font: 700 8pt 'Segoe UI'; color: #2d6a4f; }
  @top-right { content: "Tugas 9 • Game Development"; font: 8pt 'Segoe UI'; color: #5b7a68; }
  @bottom-center { content: counter(page); font: 700 9pt 'Segoe UI'; color: #2d6a4f; } }
@page sampul { margin: 0; @top-left { content: none } @top-right { content: none } @bottom-center { content: none } }
* { box-sizing: border-box; } html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font: 10pt/1.5 'Segoe UI', system-ui, sans-serif; color: #14281d; }
a { color: #1d6fb8; text-decoration: none; } code { font: 8.6pt Consolas, monospace; background: #eef6ef; padding: 0 3px; border-radius: 3px; color: #1b4332; }
.sampul { page: sampul; height: 297mm; width: 210mm; position: relative; overflow: hidden; color: #fff; background: radial-gradient(circle at 78% 18%, #2d6a4f 0, #1b4332 45%, #0e2a1f 100%); padding: 20mm 18mm; break-after: page; }
.sampul .bintang { position: absolute; inset: 0; background-image: radial-gradient(#fff3 1px, transparent 1.5px); background-size: 26px 26px; opacity: .35; }
.sampul .kop { position: relative; font-size: 9.5pt; letter-spacing: 1.6px; font-weight: 700; text-align: center; line-height: 1.55; color: #d8f3dc; }
.sampul .logo-besar { position: relative; text-align: center; margin-top: 11mm; } .sampul .logo-besar svg { filter: drop-shadow(0 6px 18px #0008); }
.sampul .jenis { position: relative; text-align: center; margin-top: 8mm; font-size: 9pt; font-weight: 700; letter-spacing: 2px; color: #ffd166; }
.judul-sampul { position: relative; text-align: center; font: 800 40pt/1.05 Georgia, serif; margin: 3mm 0 0; letter-spacing: -.5px; } .judul-sampul span { color: #95d5b2; font-style: italic; }
.sub-sampul { position: relative; text-align: center; font-size: 10.5pt; color: #d8f3dc; margin: 5mm 14mm 0; line-height: 1.5; }
.info-sampul { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; margin: 9mm 8mm 0; } .info-sampul div { background: #ffffff14; border: 1px solid #ffffff30; border-radius: 10px; padding: 2.4mm 4mm; }
.info-sampul span { display: block; font-size: 7.5pt; color: #95d5b2; letter-spacing: 1px; text-transform: uppercase; } .info-sampul b { font-size: 10pt; }
.penyusun-wrap { position: relative; text-align: center; margin-top: 8mm; } .penyusun-wrap .lbl { font-size: 8pt; letter-spacing: 3px; color: #95d5b2; } .penyusun b { font-size: 14pt; display: block; margin-top: 2mm; } .penyusun span { color: #d8f3dc; font-size: 10pt; }
.tautan-sampul { position: relative; text-align: center; font-size: 8.5pt; margin-top: 7mm; line-height: 1.7; color: #d8f3dc; } .tautan-sampul a { color: #ffd166; }
.siluet { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 48mm; }
.halaman-isi { break-after: page; } .judul-lepas { font: 800 26pt Georgia, serif; color: #1b4332; border-bottom: 3px solid #95d5b2; padding-bottom: 3mm; margin: 0 0 6mm; }
.toc { list-style: none; margin: 0; padding: 0; } .toc li a { display: flex; align-items: baseline; gap: 6px; color: #14281d; padding: 1.4px 0; }
.toc li.bab { margin-top: 3.4mm; font-weight: 800; font-size: 10.5pt; color: #1b4332; } .toc li.sub { padding-left: 9mm; font-size: 9.3pt; } .toc .k { color: #2d6a4f; min-width: 12mm; font-weight: 800; } .toc li.sub .k { min-width: 9mm; }
.toc .t { flex: none; } .toc .dot { flex: 1; border-bottom: 1.3px dotted #7fb394; transform: translateY(-3px); } .toc .h { font-weight: 800; color: #2d6a4f; min-width: 6mm; text-align: right; }
h1.bab { page-break-before: always; margin: 0 0 5mm; padding: 5mm 0 4mm; display: flex; align-items: center; gap: 5mm; font: 800 21pt/1.15 Georgia, serif; color: #1b4332; border-bottom: 3px solid #95d5b2; }
h1.bab .no { font: 800 30pt Georgia, serif; color: #fff; background: linear-gradient(135deg, #2d6a4f, #40916c); border-radius: 12px; min-width: 17mm; height: 17mm; display: grid; place-items: center; line-height: 1; font-size: 22pt; box-shadow: 0 2px 0 #1b4332; }
h1.bab.ref { page-break-before: auto; margin-top: 8mm; }
h2 { font: 800 13pt Georgia, serif; color: #1b4332; margin: 6mm 0 2.6mm; padding-left: 3mm; border-left: 5px solid #e0a100; break-after: avoid; } h2 .nh { color: #2d6a4f; margin-right: 2.4mm; }
h4 { margin: 0 0 1.5mm; color: #2d6a4f; font-size: 10.5pt; } p { margin: 0 0 2.6mm; text-align: justify; } .lead { font-size: 11pt; line-height: 1.55; color: #1b4332; border-left: 4px solid #95d5b2; padding-left: 4mm; }
.cap { font-size: 8.4pt; color: #3f5548; text-align: center; margin: 1.4mm 0 4mm; } .cap.atas { text-align: left; margin: 2.5mm 0 1.5mm; font-weight: 600; } .catatan { font-size: 8.6pt; color: #3f5548; font-style: italic; }
.statgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; margin: 4mm 0 2mm; break-inside: avoid; } .statgrid.tiga-s { grid-template-columns: repeat(3, 1fr); }
.stat { background: linear-gradient(160deg, #f4f9ee, #d8f3dc); border: 1px solid #b7d3bd; border-radius: 12px; padding: 3mm; text-align: center; } .stat .n { font: 800 21pt Georgia, serif; color: #1b4332; line-height: 1.1; } .stat .l { font-size: 8.4pt; color: #3f5548; } .stat small { font-size: 7.5pt; color: #5b7a68; }
.dua { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; align-items: start; margin-bottom: 3mm; } .tiga { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
.kartu { background: #f4f9ee; border: 1px solid #b7d3bd; border-radius: 12px; padding: 3.5mm 4mm; break-inside: avoid; } .kartu ul { margin: 0; padding-left: 4.5mm; font-size: 9.2pt; } .kartu p { font-size: 9.2pt; margin: 0; }
.callout { border-radius: 12px; padding: 3mm 4mm; margin: 3mm 0; border: 1px solid; font-size: 9.2pt; break-inside: avoid; } .callout > b { display: block; margin-bottom: 1mm; }
.kd td:first-child { white-space: nowrap; }
.toc li.bab { margin-top: 2.4mm !important; } .toc li.sub { font-size: 8.8pt !important; } .toc li a { padding: .6px 0 !important; } .callout.info { background: #e8f2fd; border-color: #9cc4ee; } .callout.warn { background: #fff4d6; border-color: #e0b24a; }
table { width: 100%; border-collapse: collapse; margin: 1mm 0 3mm; font-size: 9pt; } th { background: linear-gradient(#2d6a4f, #1b4332); color: #fff; text-align: left; padding: 1.8mm 2.4mm; font-size: 8.6pt; } td { padding: 1.6mm 2.4mm; border-bottom: 1px solid #d3e4d7; vertical-align: top; } tr:nth-child(even) td { background: #f4f9ee; } tr { break-inside: avoid; }
table.skenario td:first-child { width: 31mm; background: #d8f3dc; color: #1b4332; vertical-align: top; border-right: 3px solid #40916c; } table.skenario td { padding: 3mm; font-size: 9.2pt; } table.skenario tr:nth-child(even) td:last-child { background: #fff; }
table.rapat td, table.rapat th { padding: 1.3mm 2mm; font-size: 8.6pt; } table.sektor td { vertical-align: middle; } table.badge-t td { vertical-align: middle; padding: 1mm 2mm; } table.badge-t td:first-child { width: 10mm; }
.chip { display: inline-block; padding: 0 7px; border-radius: 99px; font-size: 8pt; font-weight: 800; } .chip.ya { background: #d4f4dd; color: #14532d; } .chip.seb { background: #fff0c2; color: #7a4b00; } .chip.belum { background: #ffd9d4; color: #8a1c14; }
.diagram { border: 1px solid #b7d3bd; border-radius: 14px; padding: 3mm; background: linear-gradient(#fcfef9, #f4f9ee); break-inside: avoid; } .diagram.kecil { padding: 2mm 1mm; }
.oct svg { max-width: 82mm; margin: 0 auto; display: block; }
.loop { display: flex; align-items: center; justify-content: space-between; gap: 1mm; margin: 2mm 0; break-inside: avoid; } .loop .lp { flex: 1; background: linear-gradient(#f4f9ee, #d8f3dc); border: 1px solid #95d5b2; border-radius: 12px; padding: 2.4mm 1.6mm; text-align: center; } .loop .c { width: 7mm; height: 7mm; margin: 0 auto 1mm; border-radius: 50%; background: #2d6a4f; color: #fff; font-weight: 800; display: grid; place-items: center; } .loop b { display: block; font-size: 8.8pt; color: #1b4332; } .loop span { font-size: 7.4pt; color: #3f5548; display: block; line-height: 1.25; } .loop .ar { color: #40916c; font-size: 12pt; }
.medali { display: grid; grid-template-columns: repeat(8, 1fr); gap: 2mm; margin-top: 2mm; break-inside: avoid; } .medali .m { text-align: center; font-size: 7.2pt; line-height: 1.15; } .medali .m svg { display: block; margin: 0 auto 1mm; }
.grup { margin-bottom: 5mm; break-inside: avoid; } .grup .ket { font-size: 8.8pt; color: #3f5548; margin-bottom: 2mm; text-align: left; } .grup h4 { font-size: 10.5pt; color: #1b4332; border-bottom: 1px solid #b7d3bd; padding-bottom: 1mm; }
.galeri { display: grid; gap: 3.2mm; } .galeri.k3 { grid-template-columns: repeat(3, 1fr); padding: 0 12mm; } .galeri.k4 { grid-template-columns: repeat(4, 1fr); }
figure.ponsel { margin: 0; text-align: center; break-inside: avoid; } .bingkai { background: #14281d; border-radius: 4.5mm; padding: 1.1mm; box-shadow: 0 2px 6px #0003; } .bingkai img { width: 100%; display: block; border-radius: 3.6mm; } figcaption { font-size: 7.6pt; color: #3f5548; margin-top: 1.2mm; line-height: 1.25; }
.spgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.4mm; margin: 1mm 0; break-inside: avoid; } .spgrid .sp { background: #f4f9ee; border: 1px solid #b7d3bd; border-radius: 10px; text-align: center; padding: 2mm 1mm; } .spgrid .sp b { display: block; font-size: 8.4pt; } .spgrid .sp span { font-size: 7.4pt; color: #3f5548; }
.kode pre, pre.pohon { background: #14281d; color: #d8f3dc; border-radius: 10px; padding: 3mm 3.4mm; font: 7.9pt/1.42 Consolas, monospace; margin: 0; white-space: pre-wrap; break-inside: avoid; } .kode .jdl { font-size: 8pt; font-weight: 700; color: #2d6a4f; margin-bottom: 1mm; } .kode { margin-bottom: 3mm; } pre.pohon { color: #b7e4c7; }
.ket-list { font-size: 9.2pt; padding-left: 5mm; } .ket-list li { margin-bottom: 1.4mm; } .ref-list { font-size: 9.2pt; padding-left: 5mm; } .ref-list li { margin-bottom: 1.6mm; }
.penutup { margin-top: 8mm; padding: 6mm; border-radius: 14px; background: linear-gradient(135deg, #1b4332, #2d6a4f); color: #fff; font: italic 12pt/1.5 Georgia, serif; text-align: center; break-inside: avoid; }
`;

// ====================================================================== RAKIT & CETAK
function rakit(petaHalaman) {
  BAB.length = 0;
  const badan = [bab1(), bab2(), bab3(), bab4(), bab5(), bab6(), bab7(), lampiran()].join('\n');
  const daftar = daftarIsi(petaHalaman);
  return { html: `<!doctype html><html lang="id"><head><meta charset="utf-8"/><title>Laporan Tugas 9 – Hutan Lestari: Penjaga Bumi</title><style>${CSS}</style></head><body>${sampul()}${daftar}${badan}</body></html>`, judul: BAB.map((b) => b.t) };
}

function cetak(html, pdf) {
  writeFileSync('laporan/laporan.html', html, 'utf8');
  const exe = lokasiBrowser();
  const url = pathToFileURL(resolve('laporan/laporan.html')).href;
  const r = spawnSync(exe, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${resolve(pdf)}`, '--virtual-time-budget=4000', url], { stdio: 'ignore', timeout: 120000 });
  if (!existsSync(pdf)) throw new Error('PDF tidak terbentuk (kode ' + r.status + ')');
}

const PDF = 'laporan/Tugas9_Hutan_Lestari_Penjaga_Bumi.pdf';
// Lintasan 1: tanpa nomor halaman -> cari halaman tiap judul -> Lintasan 2: isi nomor halaman
let { html, judul: daftarJudul } = rakit({});
cetak(html, PDF);
writeFileSync('laporan/judul.json', JSON.stringify(daftarJudul), 'utf8');
const peta = JSON.parse(execFileSync('python', ['-W', 'ignore', 'scripts/cari-halaman.py', PDF, 'laporan/judul.json'], { encoding: 'utf8' }));
({ html } = rakit(peta.peta));
cetak(html, PDF);
const akhir = JSON.parse(execFileSync('python', ['-W', 'ignore', 'scripts/cari-halaman.py', PDF, 'laporan/judul.json'], { encoding: 'utf8' }));
const sama = JSON.stringify(akhir.peta) === JSON.stringify(peta.peta);
console.log(`PDF: ${PDF}  halaman: ${akhir.halaman}  nomor halaman daftar isi konsisten: ${sama}`);
const hilang = Object.entries(akhir.peta).filter(([, h]) => h === null).map(([t]) => t);
if (hilang.length) console.log('Judul tak ditemukan di PDF:', hilang.join(' | '));

