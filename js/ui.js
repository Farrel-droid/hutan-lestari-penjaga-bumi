// ui.js - semua layar, navigasi, overlay, dan penanganan klik/ketuk.
import {
  BADGE, BONUS_QUEST, ENERGI, HADIAH_WILAYAH_XP, HEALTH_MAX, SEKTOR, XP_AKSI, xpUntukLevel,
} from './config.js';
import { SPESIES, cariSpesies } from './species.js';
import { ambilState, buatStateBaru, commit, setState } from './state.js';
import {
  DAFTAR_AKSI, detikEnergiBerikut, duniaAktif, klaimHadiahWilayah, lakukanAksi, mulaiKuis, pilihSektor,
  pulihkanEnergi, sektorAktif, tikDunia,
} from './actions.js';
import {
  definisiQuest, mulaiSesi, pastikanQuest, progresBadge, semuaBadgeTerbuka, sisaWaktuQuest,
} from './progression.js';
import {
  DEFS_GLOBAL, gambarPemandangan, ikonBadge, ikonFlora, ikonSatwa, logoSVG, miniSektor,
} from './scene.js';
import { aktifkanAudio, hentiMusik, mulaiMusik, setPengaturanAudio, sfx } from './audio.js';
import { hapus, penyimpananAktif } from './storage.js';
import { ambilPeringkat, cloudAktif } from './cloud.js';

const NAMA_AKSI = { tanam: 'Tanam', bersihkan: 'Bersihkan', lindungi: 'Lindungi', edukasi: 'Edukasi' };
const IKON_AKSI = {
  tanam: '<path d="M12 21v-8M12 13c-4 0-6-3-6-6 4 0 6 2 6 6zM12 13c4 0 6-3 6-6-4 0-6 2-6 6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  bersihkan: '<path d="M6 7h12l-1 13H7L6 7zM4 7h16M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  lindungi: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  edukasi: '<path d="M4 5h7a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-7a2 2 0 00-2 2v13a2 2 0 012-2h7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};
const svgAksi = (j) => `<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">${IKON_AKSI[j]}</svg>`;

// Status tampilan (bukan bagian progress pemain)
const ui = {
  layar: 'splash',
  kembali: 'menu',
  overlay: null,      // { jenis, ... }
  efek: {},           // efek animasi sesaat untuk pemandangan
  lb: { tipe: 'global', data: null, memuat: false },
  antreanHadiah: [],
};
let akar = null;
let timerSplash = null;

// ---------- Util ----------
/** Escape teks agar aman dimasukkan ke HTML (nama pemain berasal dari input pengguna). */
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 1 });
const dua = (n) => String(n).padStart(2, '0');
const fmtDurasi = (ms) => { const d = Math.max(0, Math.floor(ms / 1000)); return `${dua(Math.floor(d / 3600))}:${dua(Math.floor((d % 3600) / 60))}:${dua(d % 60)}`; };
const fmtTanggal = (t) => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const bar = (nilai, maks, kelas, label) => {
  const p = Math.max(0, Math.min(100, (nilai / maks) * 100));
  return `<div class="bar ${kelas}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${maks}" aria-valuenow="${Math.round(nilai)}"><span style="width:${p}%"></span></div>`;
};

/** Pastikan Daily Quest hari ini dan energi terbarui sebelum menggambar. */
function segarkan(s) { const now = Date.now(); pulihkanEnergi(s, now); pastikanQuest(s, now); }

// ---------- Komponen ----------
function hud(s) {
  const k = sektorAktif(s);
  const butuh = xpUntukLevel(s.level);
  const pip = Array.from({ length: ENERGI.max }, (_, i) => `<i class="${i < s.energi.nilai ? 'on' : ''}"></i>`).join('');
  return `<div class="hud">
    <div class="hud-baris"><span class="lencana-level" aria-label="Level ${s.level}">Lv ${s.level}</span>
      <div class="hud-xp"><div class="teks-kecil">XP ${fmt(s.xp)} / ${fmt(butuh)}</div>${bar(s.xp, butuh, 'xp', 'XP menuju level berikutnya')}</div></div>
    <div class="hud-baris"><span class="teks-kecil hud-label">Kesehatan hutan</span>
      <div class="hud-xp">${bar(s.health, HEALTH_MAX, 'health', 'Kesehatan hutan')}</div><span class="teks-kecil nilai">${fmt(s.health)}</span></div>
    <div class="hud-baris"><span class="teks-kecil hud-label">Energi</span><div class="pip" role="img" aria-label="Energi ${s.energi.nilai} dari ${ENERGI.max}">${pip}</div>
      <span class="teks-kecil" id="timer-energi">${s.energi.nilai >= ENERGI.max ? 'Penuh' : `+1 dalam ${detikEnergiBerikut(s, Date.now())}d`}</span></div>
    <div class="teks-kecil sektor-label">${k.nama}</div></div>`;
}

function navBawah(aktif) {
  const item = (id, label, d) => `<button class="nav-item ${aktif === id ? 'aktif' : ''}" data-aksi="nav" data-arg="${id}" ${aktif === id ? 'aria-current="page"' : ''}>
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${d}</svg><span>${label}</span></button>`;
  return `<nav class="nav-bawah" aria-label="Navigasi utama">
    ${item('menu', 'Hutan', '<path d="M12 3L5 14h4l-3 6h12l-3-6h4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>')}
    ${item('quest', 'Quest', '<path d="M5 4h14v16H5zM9 9h6M9 13h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>')}
    ${item('badge', 'Badge', '<circle cx="12" cy="9" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 13l-2 8 6-3 6 3-2-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>')}
    ${item('peringkat', 'Peringkat', '<path d="M6 20V10M12 20V4M18 20v-7" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>')}
    ${item('profil', 'Profil', '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-5 15-5 16 0" fill="none" stroke="currentColor" stroke-width="2"/>')}
  </nav>`;
}

const tombolKembali = (ke) => `<button class="tombol-kembali" data-aksi="nav" data-arg="${ke}" aria-label="Kembali"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;

// ---------- Layar ----------
function layarSplash() {
  return `<div class="splash">${logoSVG(170)}<h1>Hutan Lestari</h1><p class="sub">Penjaga Bumi</p><p class="teks-kecil kecil-bawah">Memuat…</p></div>`;
}

function layarLogin() {
  const s = ambilState();
  const ada = !!(s && s.nama);
  return `<div class="layar-isi tengah login">${logoSVG(110)}<h1>Selamat datang!</h1>
    <p class="sub">Jaga hutan, lindungi satwa, dan belajar bersama.</p>
    ${ada ? `<div class="kartu"><p>Lanjutkan sebagai <strong>${esc(s.nama)}</strong> (Level ${s.level})</p>
      <button class="tombol utama" data-aksi="lanjut-login">Lanjutkan bermain</button></div>
      <p class="teks-kecil">atau mulai sebagai pemain baru (progress lama dihapus):</p>` : ''}
    <label for="inp-nama" class="label">Nama pemain</label>
    <input id="inp-nama" class="input" maxlength="16" autocomplete="nickname" placeholder="Contoh: Rani" />
    <button class="tombol ${ada ? 'sekunder' : 'utama'}" data-aksi="mulai-baru">${ada ? 'Mulai baru' : 'Mulai bermain'}</button>
    ${penyimpananAktif() ? '' : '<p class="peringatan">Penyimpanan di peramban tidak tersedia; progress tidak akan tersimpan.</p>'}
  </div>`;
}

function layarMenu(s) {
  const q = s.quest; const def = definisiQuest(q.id);
  const kartuSektor = SEKTOR.map((k) => {
    const terbuka = s.level >= k.levelBuka;
    return `<button class="kartu-sektor ${s.sektor === k.id ? 'aktif' : ''} ${terbuka ? '' : 'kunci'}" data-aksi="sektor" data-arg="${k.id}" ${terbuka ? '' : 'aria-disabled="true"'}>
      ${miniSektor(k, 56)}<span class="nama">${k.nama}</span>
      <span class="teks-kecil">${terbuka ? `Ancaman ${'●'.repeat(k.ancaman)}${'○'.repeat(4 - k.ancaman)}` : `Terkunci • Level ${k.levelBuka}`}</span></button>`;
  }).join('');
  return `<div class="layar-isi">
    <div class="sapaan"><div><p class="teks-kecil">Halo,</p><h1>${esc(s.nama)}</h1></div>
      <button class="ikon-tombol" data-aksi="nav" data-arg="pengaturan" aria-label="Pengaturan"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
    ${hud(s)}
    <button class="tombol utama besar" data-aksi="main">Main sekarang</button>
    <div class="kartu klik" data-aksi="nav" data-arg="quest" role="button" tabindex="0">
      <div class="baris"><strong>Daily Quest: ${def.judul}</strong><span class="teks-kecil">${q.selesai ? 'Selesai ✔' : `${q.progres}/${def.target}`}</span></div>
      <p class="teks-kecil">${def.teks} • Hadiah ${def.hadiah} XP</p>${bar(q.progres, def.target, 'quest', 'Progres quest')}</div>
    <h2>Pilih sektor</h2><div class="grid-sektor">${kartuSektor}</div>
    <div class="grid-2">
      <button class="tombol sekunder" data-aksi="nav" data-arg="spesies">Koleksi Spesies (${Object.keys(s.spesies).length}/${SPESIES.length})</button>
      <button class="tombol sekunder" data-aksi="nav" data-arg="wilayah">Hadiah Wilayah</button></div>
  </div>${navBawah('menu')}`;
}

function layarGame(s) {
  const d = duniaAktif(s);
  const q = s.quest; const def = definisiQuest(q.id);
  const tombol = DAFTAR_AKSI.map((j) => {
    let info = `+${XP_AKSI[j]} XP`;
    const bonus = !q.selesai && def.aksi === j;
    if (bonus) info = `+${Math.round(XP_AKSI[j] * BONUS_QUEST)} XP ×${String(BONUS_QUEST).replace('.', ',')}`;
    let mati = false; let ket = '';
    if (j === 'bersihkan') { mati = d.sampah.length === 0; ket = `${d.sampah.length} sampah`; }
    if (j === 'lindungi') { mati = !d.satwa.terancam; ket = d.satwa.terancam ? 'Satwa terancam!' : 'Aman'; }
    if (j === 'tanam') ket = `${d.petak.filter((p) => p.s !== 'kosong').length}/${d.petak.length} petak`;
    if (j === 'edukasi') ket = 'Kuis';
    return `<button class="aksi ${j} ${bonus ? 'bonus' : ''} ${mati ? 'mati' : ''} ${j === 'lindungi' && d.satwa.terancam ? 'darurat' : ''}" data-aksi="aksi" data-arg="${j}" ${mati ? 'aria-disabled="true"' : ''}>
      ${svgAksi(j)}<span class="nama">${NAMA_AKSI[j]}</span><span class="info">${info}</span><span class="ket">${ket}</span></button>`;
  }).join('');
  return `<div class="layar-game">
    <div class="game-atas"><button class="ikon-tombol" data-aksi="pause" aria-label="Jeda"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg></button>${hud(s)}</div>
    <div class="scene-wrap" id="scene" style="background:${sektorAktif(s).langit[0]}">${gambarPemandangan(s, ui.efek)}</div>
    <p class="info-aksi" id="info-aksi" role="status">${d.satwa.terancam ? 'Satwa sedang terancam! Lindungi segera.' : 'Pilih aksi untuk menjaga hutan.'}</p>
    <div class="bar-aksi">${tombol}</div></div>`;
}

function layarQuest(s) {
  const q = s.quest; const def = definisiQuest(q.id);
  return `<div class="layar-isi"><div class="judul-halaman"><h1>Daily Quest</h1></div>
    <div class="kartu besar-kartu"><h2>${def.judul}</h2><p>${def.teks}</p>
      ${bar(q.progres, def.target, 'quest', 'Progres quest')}
      <p class="baris"><span>${q.progres} / ${def.target}</span><strong>${q.selesai ? 'Selesai ✔' : 'Sedang berjalan'}</strong></p>
      <p class="hadiah">Hadiah: <strong>${def.hadiah} XP</strong></p>
      <p class="teks-kecil">Selama quest belum selesai, aksi "${NAMA_AKSI[def.aksi]}" memberi XP ×${String(BONUS_QUEST).replace('.', ',')}.</p></div>
    <div class="kartu"><p class="teks-kecil">Quest berganti dalam</p><p class="waktu" id="sisa-quest">${fmtDurasi(sisaWaktuQuest(Date.now()))}</p></div>
    <p class="teks-kecil">Total quest selesai: ${s.statistik.questSelesai} • Hari beruntun: ${s.statistik.hariBeruntun}</p>
  </div>${navBawah('quest')}`;
}

function layarBadge(s) {
  const terbuka = BADGE.filter((b) => s.badge[b.id]).length;
  const kartu = BADGE.map((b) => {
    const p = progresBadge(s, b);
    return `<button class="kartu-badge ${p.terbuka ? '' : 'kunci'}" data-aksi="badge-detail" data-arg="${b.id}" aria-label="${b.nama}, ${p.terbuka ? 'terbuka' : 'terkunci'}">
      ${ikonBadge(b.kat, p.terbuka, 52)}<span class="nama">${b.nama}</span><span class="teks-kecil">${p.terbuka ? 'Terbuka' : `${p.nilai}/${p.target}`}</span></button>`;
  }).join('');
  return `<div class="layar-isi"><div class="judul-halaman"><h1>Badge</h1><span class="teks-kecil">${terbuka}/${BADGE.length} terbuka</span></div>
    <div class="grid-badge">${kartu}</div></div>${navBawah('badge')}`;
}

function layarPeringkat(s) {
  const L = ui.lb;
  let isi;
  if (L.memuat || !L.data) isi = '<p class="teks-kecil">Memuat peringkat…</p>';
  else {
    const urut = [...L.data.daftar].sort((a, b) => b.skor - a.skor);
    isi = `<ol class="peringkat">${urut.map((x, i) => `<li class="${x.saya ? 'saya' : ''}"><span class="no">${i + 1}</span><span class="nm">${esc(x.nama)}${x.saya ? ' (Kamu)' : ''}</span><span class="skor">${fmt(x.skor)} XP</span></li>`).join('')}</ol>
      <p class="teks-kecil">${L.data.sumber === 'online' ? 'Data online (Firebase).' : 'Mode offline: pemain lain adalah data contoh. Peringkat sungguhan butuh backend Firebase.'}</p>`;
  }
  const sekolahInfo = L.tipe === 'sekolah' && !s.sekolah ? '<p class="peringatan">Isi nama sekolah di Edit Profil agar masuk peringkat sekolah.</p>' : '';
  return `<div class="layar-isi"><div class="judul-halaman"><h1>Peringkat</h1></div>
    <div class="tab" role="tablist"><button role="tab" aria-selected="${L.tipe === 'global'}" class="${L.tipe === 'global' ? 'aktif' : ''}" data-aksi="lb-tab" data-arg="global">Global</button>
      <button role="tab" aria-selected="${L.tipe === 'sekolah'}" class="${L.tipe === 'sekolah' ? 'aktif' : ''}" data-aksi="lb-tab" data-arg="sekolah">Sekolah</button></div>
    ${sekolahInfo}${isi}</div>${navBawah('peringkat')}`;
}

function layarProfil(s) {
  const st = s.statistik;
  return `<div class="layar-isi"><div class="judul-halaman"><h1>Profil</h1></div>
    <div class="kartu profil"><div class="avatar" aria-hidden="true">${esc(s.nama.charAt(0).toUpperCase())}</div>
      <div><h2>${esc(s.nama)}</h2><p class="teks-kecil">${s.sekolah ? esc(s.sekolah) : 'Sekolah belum diisi'}</p><p>Level ${s.level} • ${fmt(s.totalXp)} XP total</p></div></div>
    <div class="grid-stat">
      <div class="stat"><strong>${st.tanam}</strong><span>Pohon ditanam</span></div><div class="stat"><strong>${st.bersihkan}</strong><span>Sampah dibersihkan</span></div>
      <div class="stat"><strong>${st.lindungi}</strong><span>Satwa dilindungi</span></div><div class="stat"><strong>${st.kuisBenar}/${st.kuisTotal}</strong><span>Kuis benar</span></div>
      <div class="stat"><strong>${Object.keys(s.badge).length}/${BADGE.length}</strong><span>Badge</span></div><div class="stat"><strong>${Object.keys(s.spesies).length}/${SPESIES.length}</strong><span>Spesies</span></div></div>
    <button class="tombol sekunder" data-aksi="nav" data-arg="editprofil">Edit profil</button>
    <button class="tombol sekunder" data-aksi="nav" data-arg="spesies">Koleksi Spesies</button>
    <button class="tombol sekunder" data-aksi="nav" data-arg="pengaturan">Pengaturan</button></div>${navBawah('profil')}`;
}

function layarEditProfil(s) {
  return `<div class="layar-isi"><div class="judul-halaman">${tombolKembali('profil')}<h1>Edit Profil</h1></div>
    <label for="inp-nama" class="label">Nama pemain</label><input id="inp-nama" class="input" maxlength="16" value="${esc(s.nama)}" />
    <label for="inp-sekolah" class="label">Nama sekolah (untuk peringkat sekolah)</label><input id="inp-sekolah" class="input" maxlength="40" value="${esc(s.sekolah)}" />
    <button class="tombol utama" data-aksi="simpan-profil">Simpan</button></div>`;
}

function layarSpesies(s) {
  const kartu = (jenis) => SPESIES.filter((x) => x.jenis === jenis).map((x) => {
    const ada = !!s.spesies[x.id];
    return `<button class="kartu-spesies ${ada ? '' : 'kunci'}" data-aksi="spesies-detail" data-arg="${x.id}" aria-label="${ada ? x.nama : 'Spesies terkunci'}">
      ${jenis === 'fauna' ? ikonSatwa(x.id, 64, !ada) : ikonFlora(x.id, 64, !ada)}<span class="nama">${ada ? x.nama : '???'}</span></button>`;
  }).join('');
  return `<div class="layar-isi"><div class="judul-halaman">${tombolKembali(ui.kembali === 'profil' ? 'profil' : 'menu')}<h1>Koleksi Spesies</h1></div>
    <p class="teks-kecil">${Object.keys(s.spesies).length} dari ${SPESIES.length} ditemukan. Temukan dengan menanam, melindungi satwa, dan belajar.</p>
    <h2>Fauna</h2><div class="grid-spesies">${kartu('fauna')}</div><h2>Flora</h2><div class="grid-spesies">${kartu('flora')}</div></div>`;
}

function layarWilayah(s) {
  const terbuka = Object.keys(s.badge).length;
  const bisa = semuaBadgeTerbuka(s) && !s.klaimWilayah;
  return `<div class="layar-isi"><div class="judul-halaman">${tombolKembali('menu')}<h1>Hadiah Wilayah</h1></div>
    <div class="kartu besar-kartu tengah"><svg width="96" height="96" viewBox="-30 -30 60 60" aria-hidden="true"><circle r="27" fill="${bisa || s.klaimWilayah ? '#b7791f' : '#9e9e9e'}"/><path d="M0 -16 L5 -5 L17 -4 L8 4 L11 16 L0 10 L-11 16 L-8 4 L-17 -4 L-5 -5 Z" fill="#fff"/></svg>
      <h2>Hadiah Penjaga Nusantara</h2><p>Buka semua badge untuk mengklaim hadiah wilayah: <strong>${HADIAH_WILAYAH_XP} XP</strong>.</p>
      ${bar(terbuka, BADGE.length, 'quest', 'Badge terbuka')}<p class="teks-kecil">${terbuka}/${BADGE.length} badge terbuka</p>
      <button class="tombol utama" data-aksi="klaim" ${bisa ? '' : 'disabled'}>${s.klaimWilayah ? 'Sudah diklaim ✔' : 'Klaim hadiah'}</button></div></div>`;
}

function layarPengaturan(s) {
  const p = s.pengaturan;
  const sw = (kunci, label) => `<div class="baris pengaturan"><span id="lbl-${kunci}">${label}</span>
    <button class="sakelar ${p[kunci] ? 'on' : ''}" role="switch" aria-checked="${p[kunci]}" aria-labelledby="lbl-${kunci}" data-aksi="toggle" data-arg="${kunci}"><i></i></button></div>`;
  return `<div class="layar-isi"><div class="judul-halaman">${tombolKembali(ui.kembali)}<h1>Pengaturan</h1></div>
    ${sw('suara', 'Efek suara')}${sw('musik', 'Musik latar')}
    <div class="baris pengaturan"><label for="vol">Volume (${Math.round(p.volume * 100)}%)</label><input id="vol" type="range" min="0" max="100" value="${Math.round(p.volume * 100)}" data-aksi="volume" /></div>
    ${sw('kurangiAnimasi', 'Kurangi animasi')}
    <hr/><button class="tombol bahaya" data-aksi="reset">Reset progress</button>
    <p class="teks-kecil">${penyimpananAktif() ? 'Progress tersimpan otomatis di peramban ini.' : 'Penyimpanan tidak tersedia di peramban ini.'} ${cloudAktif() ? 'Sinkron awan aktif.' : 'Mode offline (tanpa awan).'}</p></div>`;
}

const LAYAR = {
  splash: layarSplash, login: layarLogin, menu: layarMenu, game: layarGame, quest: layarQuest, badge: layarBadge,
  peringkat: layarPeringkat, profil: layarProfil, editprofil: layarEditProfil, spesies: layarSpesies,
  wilayah: layarWilayah, pengaturan: layarPengaturan,
};

// ---------- Overlay ----------
function htmlOverlay() {
  const o = ui.overlay; const s = ambilState();
  if (!o) return '';
  let isi = '';
  if (o.jenis === 'pause') {
    isi = `<h2>Permainan dijeda</h2><button class="tombol utama" data-aksi="tutup">Lanjut</button>
      <button class="tombol sekunder" data-aksi="ke-pengaturan">Pengaturan</button><button class="tombol sekunder" data-aksi="ke-menu">Kembali ke menu</button>`;
  } else if (o.jenis === 'kuis') {
    const k = ui.kuis; const sudah = k.terjawab !== null;
    isi = `<p class="teks-kecil">Edukasi • ${k.soal.kat.toUpperCase()} • ${'★'.repeat(k.soal.tingkat)}</p><h2 id="judul-ov">${k.soal.tanya}</h2>
      <div class="opsi">${k.soal.opsi.map((t, i) => {
        let kelas = '';
        if (sudah) kelas = i === k.soal.benar ? 'benar' : i === k.terjawab ? 'salah' : '';
        return `<button class="opsi-btn ${kelas}" data-aksi="jawab" data-arg="${i}" ${sudah ? 'disabled' : ''}>${esc(t)}</button>`;
      }).join('')}</div>
      ${sudah ? `<div class="fakta ${k.hasil.benar ? 'ok' : 'no'}" role="status"><strong>${k.hasil.benar ? `Benar! +${k.hasil.xp} XP${k.hasil.bonus ? ' (bonus quest)' : ''}` : 'Belum tepat.'}</strong><p>${k.soal.fakta}</p>${k.soal.verifikasi ? '<p class="teks-kecil">Fakta ini ditandai untuk diverifikasi.</p>' : ''}</div>
        <button class="tombol utama" data-aksi="kuis-lanjut">Lanjut</button>` : `<button class="tombol sekunder" data-aksi="tutup">Batal</button>`}`;
  } else if (o.jenis === 'hadiah') {
    const bagian = o.items.map((it) => `<div class="hadiah-item ${it.tipe}">${it.ikon || ''}<div><strong>${it.judul}</strong><p>${it.teks}</p></div></div>`).join('');
    isi = `<h2 id="judul-ov">${o.judul}</h2>${bagian}<button class="tombol utama" data-aksi="hadiah-lanjut">Hebat!</button>`;
  } else if (o.jenis === 'badge') {
    const b = BADGE.find((x) => x.id === o.id); const p = progresBadge(s, b);
    isi = `<div class="tengah">${ikonBadge(b.kat, p.terbuka, 96)}<h2 id="judul-ov">${b.nama}</h2><p>Syarat: ${b.teks}</p>
      <p><strong>${p.terbuka ? `Terbuka pada ${fmtTanggal(p.tanggal)}` : `Terkunci • progres ${p.nilai}/${p.target}`}</strong></p></div><button class="tombol utama" data-aksi="tutup">Tutup</button>`;
  } else if (o.jenis === 'spesies') {
    const x = cariSpesies(o.id); const ada = !!s.spesies[x.id];
    isi = `<div class="tengah">${x.jenis === 'fauna' ? ikonSatwa(x.id, 110, !ada) : ikonFlora(x.id, 110, !ada)}
      <h2 id="judul-ov">${ada ? x.nama : 'Spesies terkunci'}</h2>
      ${ada ? `<p class="teks-kecil"><em>${x.ilmiah}</em> • ${x.asal}</p><p>${x.fakta}</p>${x.verifikasi ? '<p class="teks-kecil">Fakta ini perlu diverifikasi.</p>' : ''}<p class="teks-kecil">Ditemukan ${fmtTanggal(s.spesies[x.id])}</p>`
        : `<p>Temukan lewat aksi di sektor <strong>${SEKTOR.find((k) => k.flora.includes(x.id) || k.satwa.includes(x.id)).nama}</strong>: ${x.jenis === 'fauna' ? 'lindungi satwa saat terancam' : 'tanam, belajar, atau bersihkan'}.</p>`}</div>
      <button class="tombol utama" data-aksi="tutup">Tutup</button>`;
  } else if (o.jenis === 'reset') {
    isi = `<h2 id="judul-ov">Reset progress?</h2><p>Semua level, XP, badge, dan koleksi akan dihapus dan tidak bisa dikembalikan.</p>
      <button class="tombol bahaya" data-aksi="reset-ya">Ya, hapus semua</button><button class="tombol sekunder" data-aksi="tutup">Batal</button>`;
  } else if (o.jenis === 'info') {
    isi = `<h2 id="judul-ov">${o.judul}</h2><p>${o.teks}</p><button class="tombol utama" data-aksi="tutup">Mengerti</button>`;
  }
  return `<div class="overlay" data-aksi="latar"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="judul-ov" tabindex="-1">${isi}</div></div>`;
}

// ---------- Render ----------
function render() {
  const s = ambilState();
  if (s) segarkan(s);
  const fn = LAYAR[ui.layar];
  akar.layar.innerHTML = s || ui.layar === 'splash' || ui.layar === 'login' ? fn(s) : layarLogin();
  akar.layar.dataset.layar = ui.layar;
  renderOverlay();
}

function renderOverlay() {
  akar.overlay.innerHTML = htmlOverlay();
  const d = akar.overlay.querySelector('.dialog');
  if (d) { const b = d.querySelector('button:not([disabled])'); (b || d).focus(); }
}

/** Pasang kelas animasi sesuai pengaturan pemain. */
function terapkanPengaturanTampilan() {
  const s = ambilState();
  document.body.classList.toggle('kurang-animasi', !!(s && s.pengaturan.kurangiAnimasi));
}
const animasiMati = () => document.body.classList.contains('kurang-animasi') || (globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

export function tampil(layar) {
  if (layar === 'game' || ui.layar === 'game') hentiTimerKhusus();
  ui.layar = layar; ui.overlay = null; render();
  akar.layar.scrollTop = 0;
}
function hentiTimerKhusus() { /* ruang untuk pembersihan timer khusus layar */ }

function bukaOverlay(o) { ui.overlay = o; renderOverlay(); }
function tutupOverlay() { ui.overlay = null; renderOverlay(); }

// ---------- Efek visual ----------
function toast(teks) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = teks;
  akar.toast.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

function melayangXp(teks, kelas = '') {
  if (animasiMati()) { toast(teks); return; }
  const e = document.createElement('div');
  e.className = `xp-layang ${kelas}`; e.textContent = teks;
  akar.efek.appendChild(e);
  setTimeout(() => e.remove(), 1300);
}

function konfeti() {
  if (animasiMati()) return;
  const warna = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f78c6b'];
  for (let i = 0; i < 36; i++) {
    const c = document.createElement('i');
    c.className = 'konfeti';
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = warna[i % warna.length];
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    c.style.setProperty('--dx', `${(Math.random() - 0.5) * 160}px`);
    akar.efek.appendChild(c);
    setTimeout(() => c.remove(), 2400);
  }
}

// ---------- Aksi game ----------
const PESAN_GAGAL = {
  energi: 'Energi habis. Tunggu energi terisi lagi.',
  tidakAdaSampah: 'Belum ada sampah untuk dibersihkan.',
  tidakAdaAncaman: 'Satwa sedang aman. Tunggu sampai ada ancaman.',
};

/** Susun daftar hadiah (level, badge, quest, spesies) dan tampilkan bila ada. */
function kumpulkanHadiah(h) {
  const items = [];
  if (h.questSelesai) items.push({ tipe: 'quest', judul: 'Daily Quest selesai!', teks: `${h.questSelesai.judul}: +${h.questSelesai.hadiah} XP` });
  for (const lv of h.levelBaru) items.push({ tipe: 'level', judul: `Naik ke Level ${lv}!`, teks: lv === 3 ? 'Sektor Kalimantan terbuka!' : lv === 5 ? 'Sektor Jawa terbuka!' : lv === 7 ? 'Sektor Papua terbuka!' : 'Terus jaga hutanmu.' });
  for (const b of h.badgeBaru) items.push({ tipe: 'badge', judul: `Badge: ${b.nama}`, teks: b.teks, ikon: ikonBadge(b.kat, true, 48) });
  if (h.spesiesBaru) {
    const x = h.spesiesBaru;
    items.push({ tipe: 'spesies', judul: `Spesies baru: ${x.nama}`, teks: x.fakta, ikon: x.jenis === 'fauna' ? ikonSatwa(x.id, 56) : ikonFlora(x.id, 56) });
  }
  return items;
}

function tanganiHasil(h, lewatiHadiah = false) {
  const s = ambilState();
  if (!h.ok) { sfx('salah'); toast(PESAN_GAGAL[h.alasan] || 'Aksi tidak bisa dilakukan.'); return null; }
  sfx(h.jenis === 'edukasi' ? (h.benar ? 'benar' : 'salah') : h.jenis);
  ui.efek = { plotBaru: h.plotIdx, sampahHilang: h.sampahSlot, tumbuh: h.tumbuh };
  if (h.xp) melayangXp(`+${h.xp} XP${h.bonus ? ' ★' : ''}`, h.bonus ? 'bonus' : '');
  const items = kumpulkanHadiah(h);
  if (h.levelBaru.length) { sfx('levelup'); konfeti(); } else if (h.badgeBaru.length) sfx('badge');
  commit();
  if (ui.layar === 'game') render();
  ui.efek = {};
  if (!lewatiHadiah && items.length) bukaOverlay({ jenis: 'hadiah', judul: h.levelBaru.length ? 'Level Up!' : 'Hadiah!', items });
  return items;
}

function aksiGame(j) {
  const s = ambilState(); const now = Date.now();
  pulihkanEnergi(s, now);
  const d = duniaAktif(s);
  if (j === 'edukasi') {
    if (s.energi.nilai < ENERGI.biaya) { toast(PESAN_GAGAL.energi); sfx('salah'); return; }
    const soal = mulaiKuis(s);
    ui.kuis = { soal, terjawab: null, hasil: null };
    commit();
    bukaOverlay({ jenis: 'kuis' });
    return;
  }
  if (j === 'bersihkan' && d.sampah.length === 0) { toast(PESAN_GAGAL.tidakAdaSampah); return; }
  if (j === 'lindungi' && !d.satwa.terancam) { toast(PESAN_GAGAL.tidakAdaAncaman); return; }
  tanganiHasil(lakukanAksi(s, j, { now }));
}

function jawabKuis(i) {
  const k = ui.kuis; const s = ambilState();
  if (!k || k.terjawab !== null) return;
  const benar = i === k.soal.benar;
  const h = lakukanAksi(s, 'edukasi', { now: Date.now(), benar });
  k.terjawab = i; k.hasil = h; k.items = h.ok ? kumpulkanHadiah(h) : [];
  if (h.ok) {
    sfx(benar ? 'benar' : 'salah');
    if (benar && h.xp) melayangXp(`+${h.xp} XP${h.bonus ? ' ★' : ''}`, h.bonus ? 'bonus' : '');
    if (h.levelBaru.length) { sfx('levelup'); konfeti(); }
    commit();
  } else toast(PESAN_GAGAL[h.alasan] || 'Gagal.');
  renderOverlay();
}

// ---------- Pengaturan audio & profil ----------
function terapkanAudio() {
  const s = ambilState(); if (!s) return;
  setPengaturanAudio(s.pengaturan);
  terapkanPengaturanTampilan();
}

function masukKeGame(s) {
  const info = mulaiSesi(s, Date.now());
  commit();
  terapkanAudio();
  if (info.decay > 0) {
    tampil('menu');
    bukaOverlay({ jenis: 'info', judul: 'Hutan merindukanmu', teks: `Kamu tidak main selama ${info.hari} hari, jadi kesehatan hutan turun ${fmt(info.decay)} poin. Mainkan lagi agar hutan pulih!` });
  } else tampil('menu');
}

/** Buat state baru dari nama yang diketik. */
function mulaiBaru() {
  const nama = (document.getElementById('inp-nama').value || '').trim().slice(0, 16) || 'Pemain';
  hapus();
  setState(buatStateBaru(nama));
  masukKeGame(ambilState());
}

// ---------- Peringkat ----------
async function muatPeringkat() {
  const s = ambilState();
  ui.lb.memuat = true;
  const tipe = ui.lb.tipe;
  const data = await ambilPeringkat(tipe, s);
  if (ui.lb.tipe === tipe) { ui.lb.data = data; ui.lb.memuat = false; if (ui.layar === 'peringkat') render(); }
}

// ---------- Penanganan klik ----------
const AKSI = {
  'lanjut-login': () => masukKeGame(ambilState()),
  'mulai-baru': mulaiBaru,
  nav: (a) => {
    const s = ambilState();
    if (a === 'pengaturan') ui.kembali = ui.layar === 'game' ? 'game' : ui.layar === 'profil' ? 'profil' : 'menu';
    if (a === 'spesies') ui.kembali = ui.layar === 'profil' ? 'profil' : 'menu';
    if (a === 'peringkat') { ui.lb.data = null; tampil(a); muatPeringkat(); return; }
    if (s) { /* pastikan quest terbaru */ }
    tampil(a);
  },
  main: () => { aktifkanAudio(); terapkanAudio(); tampil('game'); },
  aksi: (j) => aksiGame(j),
  jawab: (i) => jawabKuis(Number(i)),
  'kuis-lanjut': () => { const items = ui.kuis.items || []; ui.kuis = null; tutupOverlay(); if (ui.layar === 'game') render(); if (items.length) bukaOverlay({ jenis: 'hadiah', judul: 'Hadiah!', items }); },
  'hadiah-lanjut': () => tutupOverlay(),
  tutup: tutupOverlay,
  pause: () => bukaOverlay({ jenis: 'pause' }),
  'ke-menu': () => tampil('menu'),
  'ke-pengaturan': () => { ui.kembali = 'game'; tampil('pengaturan'); },
  sektor: (id) => {
    const s = ambilState(); const r = pilihSektor(s, id);
    if (!r.ok) { toast(`Sektor terkunci. Capai level ${r.levelBuka}.`); return; }
    sfx('klik'); commit(); render();
  },
  'badge-detail': (id) => bukaOverlay({ jenis: 'badge', id }),
  'spesies-detail': (id) => bukaOverlay({ jenis: 'spesies', id }),
  'lb-tab': (t) => { ui.lb.tipe = t; ui.lb.data = null; render(); muatPeringkat(); },
  'simpan-profil': () => {
    const s = ambilState();
    s.nama = (document.getElementById('inp-nama').value || '').trim().slice(0, 16) || s.nama;
    s.sekolah = (document.getElementById('inp-sekolah').value || '').trim().slice(0, 40);
    commit(); toast('Profil disimpan'); tampil('profil');
  },
  toggle: (kunci) => {
    const s = ambilState(); s.pengaturan[kunci] = !s.pengaturan[kunci];
    commit(); terapkanAudio(); render();
  },
  reset: () => bukaOverlay({ jenis: 'reset' }),
  'reset-ya': () => {
    hapus(); setState(null); hentiMusik(); ui.overlay = null; tampil('login');
  },
  klaim: () => {
    const s = ambilState(); const r = klaimHadiahWilayah(s);
    if (!r.ok) { toast('Belum bisa diklaim.'); return; }
    sfx('levelup'); konfeti(); commit();
    const items = [{ tipe: 'quest', judul: 'Hadiah wilayah diklaim!', teks: `+${r.xp} XP untuk Penjaga Nusantara.` }];
    render(); bukaOverlay({ jenis: 'hadiah', judul: 'Selamat!', items });
  },
  latar: () => { /* klik di area gelap: tutup hanya dialog tertentu */ },
};

function tanganiKlik(e) {
  aktifkanAudio();
  const el = e.target.closest('[data-aksi]');
  if (!el) return;
  const nama = el.dataset.aksi;
  if (nama === 'latar') {
    if (e.target === el && ui.overlay && ['badge', 'spesies', 'info'].includes(ui.overlay.jenis)) tutupOverlay();
    return;
  }
  if (el.getAttribute('aria-disabled') === 'true' && nama === 'sektor') { AKSI.sektor(el.dataset.arg); return; }
  if (el.tagName === 'INPUT') return;
  if (!['aksi', 'jawab', 'sektor'].includes(nama)) sfx('klik');
  const fn = AKSI[nama];
  if (fn) fn(el.dataset.arg);
}

function tanganiInput(e) {
  if (e.target.matches('[data-aksi="volume"]')) {
    const s = ambilState(); s.pengaturan.volume = Number(e.target.value) / 100;
    commit(); setPengaturanAudio(s.pengaturan);
    const l = akar.layar.querySelector('label[for="vol"]'); if (l) l.textContent = `Volume (${e.target.value}%)`;
  }
}

function tanganiKunci(e) {
  if (e.key === 'Escape' && ui.overlay && ui.overlay.jenis !== 'kuis') tutupOverlay();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.kartu.klik')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && e.target.id === 'inp-nama' && ui.layar === 'login') mulaiBaru();
}

// ---------- Timer ----------
/** Dipanggil tiap detik: perbarui hitung mundur tanpa menggambar ulang seluruh layar. */
export function tikDetik() {
  const s = ambilState(); if (!s) return;
  const now = Date.now();
  const e1 = document.getElementById('timer-energi');
  const sebelum = s.energi.nilai;
  pulihkanEnergi(s, now);
  if (s.energi.nilai !== sebelum && ['game', 'menu'].includes(ui.layar) && !ui.overlay) { commit(); render(); return; }
  if (e1) e1.textContent = s.energi.nilai >= ENERGI.max ? 'Penuh' : `+1 dalam ${detikEnergiBerikut(s, now)}d`;
  const q = document.getElementById('sisa-quest'); if (q) q.textContent = fmtDurasi(sisaWaktuQuest(now));
  const tglLama = s.quest && s.quest.tanggal;
  if (tglLama && tglLama !== pastikanQuest(s, now).tanggal) { commit(); render(); }
}

/** Dipanggil tiap TIK_MS: dunia berubah sendiri (sampah/ancaman muncul). */
export function tikWaktuNyata() {
  const s = ambilState();
  if (!s || ui.layar !== 'game' || ui.overlay) return;
  if (tikDunia(s, Date.now())) { commit(); render(); }
}

// ---------- Mulai ----------
export function mulaiUI() {
  akar = {
    layar: document.getElementById('layar'), overlay: document.getElementById('overlay'),
    toast: document.getElementById('toast'), efek: document.getElementById('efek'),
  };
  document.getElementById('defs').innerHTML = DEFS_GLOBAL;
  document.addEventListener('click', tanganiKlik);
  document.addEventListener('input', tanganiInput);
  document.addEventListener('keydown', tanganiKunci);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hentiMusik(); else if (ambilState()) { terapkanAudio(); if (ui.layar === 'game') mulaiMusik(); } });
  terapkanPengaturanTampilan();
  tampil('splash');
  timerSplash = setTimeout(() => { tampil('login'); }, 2000);
}

export { ui, render };
