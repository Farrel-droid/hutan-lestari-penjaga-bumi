// scene.js - semua gambar SVG buatan sendiri: pemandangan hutan, satwa, flora, badge, logo.
// Fungsi di sini hanya menghasilkan string SVG (tanpa menyentuh DOM).
import { JUMLAH_PETAK, SEKTOR } from './config.js';
import { duniaAktif, sektorAktif } from './actions.js';

// Posisi petak tanam (x, y, skala): baris belakang lalu depan
const POS_PETAK = [
  { x: 75, y: 218, k: 0.8 }, { x: 165, y: 218, k: 0.8 }, { x: 255, y: 218, k: 0.8 },
  { x: 30, y: 268, k: 1 }, { x: 120, y: 268, k: 1 }, { x: 210, y: 268, k: 1 },
];
// Posisi 6 slot sampah di tanah
const POS_SAMPAH = [
  { x: 50, y: 292 }, { x: 140, y: 296 }, { x: 232, y: 292 },
  { x: 100, y: 240 }, { x: 195, y: 242 }, { x: 288, y: 296 },
];
if (POS_PETAK.length !== JUMLAH_PETAK) throw new Error('POS_PETAK harus sama dengan JUMLAH_PETAK');

// ---------- Pohon ----------
/** Gambar satu pohon sesuai bentuk sektor. fase: 'bibit' | 'pohon'. */
function gambarPohon(p, pos, fase, kelas = '') {
  const t = `translate(${pos.x} ${pos.y}) scale(${pos.k})`;
  if (fase === 'bibit') {
    return `<g transform="${t}"><g class="bibit ${kelas}">
      <rect x="-1.5" y="-14" width="3" height="14" rx="1.5" fill="${p.batang}"/>
      <ellipse cx="-6" cy="-16" rx="7" ry="4" fill="${p.daun2}" transform="rotate(-25 -6 -16)"/>
      <ellipse cx="6" cy="-18" rx="7" ry="4" fill="${p.daun}" transform="rotate(25 6 -18)"/></g></g>`;
  }
  let tajuk;
  if (p.bentuk === 'cemara') {
    tajuk = `<polygon points="0,-62 -20,-28 20,-28" fill="${p.daun}"/><polygon points="0,-48 -26,-12 26,-12" fill="${p.daun2}"/>`;
  } else if (p.bentuk === 'palem') {
    tajuk = [-160, -125, -90, -55, -20].map((a, i) => `<ellipse cx="14" cy="-56" rx="16" ry="4" fill="${i % 2 ? p.daun : p.daun2}" transform="rotate(${a} 0 -56)"/>`).join('');
  } else if (p.bentuk === 'tinggi') {
    tajuk = `<ellipse cx="0" cy="-60" rx="16" ry="20" fill="${p.daun}"/><ellipse cx="-10" cy="-40" rx="16" ry="14" fill="${p.daun2}"/><ellipse cx="11" cy="-36" rx="15" ry="13" fill="${p.daun}"/>`;
  } else {
    tajuk = `<circle cx="0" cy="-46" r="24" fill="${p.daun}"/><circle cx="-14" cy="-34" r="16" fill="${p.daun2}"/><circle cx="15" cy="-36" r="15" fill="${p.daun2}"/>`;
  }
  const tinggiBatang = p.bentuk === 'tinggi' ? 50 : p.bentuk === 'palem' ? 56 : 32;
  return `<g transform="${t}"><g class="pohon ${kelas}">
    <rect x="-4" y="${-tinggiBatang}" width="8" height="${tinggiBatang}" rx="2" fill="${p.batang}"/>${tajuk}</g></g>`;
}

// ---------- Sampah ----------
function gambarSampah(pos, jenis, kelas = '') {
  const t = `translate(${pos.x} ${pos.y})`;
  const bentuk = [
    // botol plastik
    `<rect x="-5" y="-16" width="10" height="16" rx="3" fill="#90caf9" stroke="#1565c0" stroke-width="1.2"/><rect x="-2.5" y="-20" width="5" height="5" fill="#1565c0"/>`,
    // kantong plastik
    `<path d="M-9 0 L-7 -14 L7 -14 L9 0 Z" fill="#eceff1" stroke="#607d8b" stroke-width="1.2"/><path d="M-5 -14 Q0 -22 5 -14" fill="none" stroke="#607d8b" stroke-width="1.2"/>`,
    // kaleng
    `<rect x="-6" y="-14" width="12" height="14" rx="2" fill="#ef9a9a" stroke="#b71c1c" stroke-width="1.2"/><rect x="-6" y="-10" width="12" height="3" fill="#fff"/>`,
  ];
  return `<g transform="${t}"><g class="sampah ${kelas}">${bentuk[jenis % 3]}</g></g>`;
}

// ---------- Satwa ----------
// Dasar primata (orangutan, bekantan, owa). Warna dan detail diubah lewat parameter.
function primata({ badan, wajah, hidung = false, alis = false }) {
  return `
    <g class="lengan-lambai"><ellipse cx="-24" cy="-26" rx="6" ry="16" fill="${badan}" transform="rotate(25 -24 -26)"/></g>
    <ellipse cx="0" cy="-22" rx="22" ry="26" fill="${badan}"/>
    <ellipse cx="22" cy="-24" rx="6" ry="16" fill="${badan}" transform="rotate(-20 22 -24)"/>
    <ellipse cx="-9" cy="2" rx="8" ry="5" fill="${badan}"/><ellipse cx="9" cy="2" rx="8" ry="5" fill="${badan}"/>
    <circle cx="0" cy="-54" r="17" fill="${badan}"/>
    <ellipse cx="0" cy="-50" rx="11" ry="10" fill="${wajah}"/>
    ${hidung ? `<ellipse cx="0" cy="-44" rx="6" ry="9" fill="#f4b183" stroke="#a65c34" stroke-width="1"/>` : ''}
    ${alis ? `<path d="M-9 -58 Q0 -63 9 -58" stroke="#fff" stroke-width="2.5" fill="none"/>` : ''}
    <circle cx="-5" cy="-54" r="1.8" fill="#222"/><circle cx="5" cy="-54" r="1.8" fill="#222"/>
    ${hidung ? '' : `<path d="M-4 -45 Q0 -42 4 -45" stroke="#5d3a1a" stroke-width="1.4" fill="none"/>`}`;
}

// Dasar burung (rangkong, elang jawa, cendrawasih, kasuari).
function burung({ badan, sayap, paruh, kepala, ekor = null, kaki = '#6d4c41', jenjang = false, jambul = false, casque = null, leher = null }) {
  return `
    ${ekor ? `<path d="M-14 -22 Q-44 -10 -46 4 Q-30 -4 -10 -14 Z" fill="${ekor}"/><path d="M-12 -18 Q-46 -22 -52 -6 Q-30 -12 -8 -14 Z" fill="${ekor}" opacity=".7"/>` : ''}
    ${jenjang ? `<rect x="-3" y="-10" width="3" height="20" fill="${kaki}"/><rect x="5" y="-10" width="3" height="20" fill="${kaki}"/>` : `<rect x="-4" y="-6" width="3" height="10" fill="${kaki}"/><rect x="4" y="-6" width="3" height="10" fill="${kaki}"/>`}
    <ellipse cx="0" cy="${jenjang ? -28 : -24}" rx="20" ry="16" fill="${badan}"/>
    <ellipse cx="-4" cy="${jenjang ? -28 : -24}" rx="13" ry="8" fill="${sayap}"/>
    ${leher ? `<rect x="10" y="-50" width="8" height="26" rx="4" fill="${leher}"/>` : ''}
    <circle cx="16" cy="${leher ? -54 : -40}" r="9" fill="${kepala}"/>
    ${jambul ? `<path d="M10 -48 L4 -62 L16 -50 Z" fill="${sayap}"/>` : ''}
    ${casque ? `<path d="M18 ${leher ? -66 : -52} Q32 ${leher ? -66 : -52} 30 ${leher ? -56 : -42} L22 ${leher ? -58 : -44} Z" fill="${casque}"/>` : ''}
    <path d="M23 ${leher ? -54 : -40} L38 ${leher ? -50 : -36} L23 ${leher ? -48 : -34} Z" fill="${paruh}"/>
    <circle cx="17" cy="${leher ? -56 : -42}" r="1.8" fill="#111"/>`;
}

const SATWA_SVG = {
  orangutan: () => primata({ badan: '#c8631d', wajah: '#e8b88a' }),
  bekantan: () => primata({ badan: '#b5651d', wajah: '#e6b894', hidung: true }),
  'owa-jawa': () => primata({ badan: '#8d949a', wajah: '#3b3f44', alis: true }),
  harimau: () => `
    <path d="M-30 -22 Q-52 -30 -48 -8 Q-44 -14 -30 -14 Z" fill="#e07b1a"/>
    <ellipse cx="0" cy="-22" rx="30" ry="16" fill="#e8851f"/>
    <rect x="-22" y="-12" width="7" height="16" rx="3" fill="#e8851f"/><rect x="15" y="-12" width="7" height="16" rx="3" fill="#e8851f"/>
    ${[-16, -6, 4, 14].map((x) => `<path d="M${x} -36 L${x + 3} -20" stroke="#2b1a0b" stroke-width="3" stroke-linecap="round"/>`).join('')}
    <circle cx="30" cy="-34" r="13" fill="#e8851f"/><circle cx="23" cy="-45" r="4" fill="#e8851f"/><circle cx="37" cy="-45" r="4" fill="#e8851f"/>
    <ellipse cx="34" cy="-30" rx="7" ry="5" fill="#fbe3c4"/><circle cx="27" cy="-36" r="1.8" fill="#111"/><circle cx="35" cy="-36" r="1.8" fill="#111"/>
    <path d="M30 -33 l3 0" stroke="#111" stroke-width="2"/>`,
  rangkong: () => burung({ badan: '#1f1f24', sayap: '#f5f5f0', paruh: '#f2b01e', kepala: '#f5f5f0', ekor: '#f5f5f0', casque: '#e53935' }),
  'elang-jawa': () => burung({ badan: '#7a4a24', sayap: '#4e2d14', paruh: '#2b2b2b', kepala: '#a06a3a', jambul: true }),
  cendrawasih: () => burung({ badan: '#8d5524', sayap: '#f3c614', paruh: '#d9d98a', kepala: '#c9d63a', ekor: '#f08a1c' }),
  kasuari: () => burung({ badan: '#1c1c1f', sayap: '#2c2c33', paruh: '#8d8d70', kepala: '#2f7fd6', jenjang: true, leher: '#2f7fd6', casque: '#c4a24a', kaki: '#b8a77a' }),
};

/** Gambar satwa (ukuran sekitar 90x80) di titik (0,0) = kaki. */
export function gambarSatwa(id) {
  return (SATWA_SVG[id] || SATWA_SVG.orangutan)();
}

/** SVG berdiri sendiri untuk dipakai di kartu koleksi / kuis. */
export function ikonSatwa(id, ukuran = 72, terkunci = false) {
  return `<svg class="ikon-spesies ${terkunci ? 'terkunci' : ''}" width="${ukuran}" height="${ukuran}" viewBox="-60 -80 120 100" role="img" aria-label="${terkunci ? 'Satwa terkunci' : id}">
    <g ${terkunci ? 'filter="url(#siluet)"' : ''}>${gambarSatwa(id)}</g></svg>`;
}

// ---------- Flora ----------
const FLORA = {
  rafflesia: () => `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-18" rx="11" ry="17" fill="#c62828" transform="rotate(${a})"/>`).join('')}<circle r="9" fill="#7f1d1d"/>${[[-3, -2], [3, 3], [0, -6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fbe9e7"/>`).join('')}`,
  'bunga-bangkai': () => `<path d="M-22 4 Q-30 -40 0 -44 Q30 -40 22 4 Z" fill="#7b1fa2"/><rect x="-4" y="-70" width="8" height="64" rx="4" fill="#d9c27a"/>`,
  'anggrek-hitam': () => `${[0, 120, 240].map((a) => `<ellipse cx="0" cy="-18" rx="7" ry="20" fill="#9ccc65" transform="rotate(${a})"/>`).join('')}<ellipse cx="0" cy="2" rx="9" ry="12" fill="#212121"/><circle cx="0" cy="-2" r="3" fill="#8bc34a"/>`,
  meranti: () => `<rect x="-4" y="-50" width="8" height="54" fill="#6d4c41"/><ellipse cx="0" cy="-58" rx="20" ry="16" fill="#2e7d32"/><ellipse cx="-12" cy="-44" rx="13" ry="9" fill="#43a047"/>`,
  edelweis: () => `${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-15" rx="6" ry="13" fill="#f5f5f0" stroke="#bdbdbd" transform="rotate(${a})"/>`).join('')}<circle r="6" fill="#f9d423"/>`,
  rasamala: () => `<rect x="-5" y="-50" width="10" height="54" fill="#795548"/><polygon points="0,-76 -22,-36 22,-36" fill="#33691e"/><polygon points="0,-60 -26,-22 26,-22" fill="#558b2f"/>`,
  matoa: () => `<rect x="-4" y="-40" width="8" height="44" fill="#6d4c41"/><circle cx="0" cy="-52" r="22" fill="#2e7d32"/>${[[-10, -48], [8, -56], [4, -42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#8e3a59"/>`).join('')}`,
  sagu: () => `<rect x="-3" y="-50" width="6" height="54" fill="#8d6e63"/>${[-160, -125, -90, -55, -20].map((a) => `<ellipse cx="14" cy="-54" rx="16" ry="4" fill="#558b2f" transform="rotate(${a} 0 -54)"/>`).join('')}`,
};

/** SVG kartu koleksi untuk flora. */
export function ikonFlora(id, ukuran = 72, terkunci = false) {
  const g = (FLORA[id] || FLORA.meranti)();
  return `<svg class="ikon-spesies ${terkunci ? 'terkunci' : ''}" width="${ukuran}" height="${ukuran}" viewBox="-40 -80 80 100" role="img" aria-label="${terkunci ? 'Flora terkunci' : id}">
    <g ${terkunci ? 'filter="url(#siluet)"' : ''}>${g}</g></svg>`;
}

/** Filter siluet (gelap) untuk spesies terkunci; disisipkan sekali di halaman. */
export const DEFS_GLOBAL = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <filter id="siluet"><feColorMatrix type="matrix" values="0 0 0 0 .22  0 0 0 0 .3  0 0 0 0 .26  0 0 0 1 0"/></filter></defs></svg>`;

// ---------- Badge (medali) ----------
const GLIF = {
  tanam: '<path d="M0 -6 Q-10 -10 -12 -20 Q-2 -20 0 -6 Z M0 -6 Q10 -10 12 -20 Q2 -20 0 -6 Z" fill="#fff"/><rect x="-1.2" y="-8" width="2.4" height="14" fill="#fff"/>',
  bersihkan: '<path d="M-8 -12 L8 -12 L6 8 L-6 8 Z" fill="#fff"/><rect x="-10" y="-16" width="20" height="3" fill="#fff"/>',
  lindungi: '<path d="M0 -14 L12 -9 L10 4 Q0 12 -10 4 L-12 -9 Z" fill="#fff"/>',
  kuis: '<path d="M-12 -10 L0 -14 L12 -10 L12 8 L0 12 L-12 8 Z" fill="#fff"/><rect x="-1" y="-12" width="2" height="22" fill="#6a4c93"/>',
  level: '<path d="M0 -14 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4 Z" fill="#fff"/>',
  health: '<path d="M0 10 C-16 -2 -10 -14 0 -6 C10 -14 16 -2 0 10 Z" fill="#fff"/>',
  quest: '<circle r="12" fill="none" stroke="#fff" stroke-width="3"/><path d="M-5 0 L-1 5 L7 -5" stroke="#fff" stroke-width="3" fill="none"/>',
  spesies: '<path d="M-12 8 Q-12 -12 10 -12 Q10 8 -12 8 Z" fill="#fff"/><path d="M-8 4 L6 -8" stroke="#2e7d32" stroke-width="2"/>',
  sektor: '<path d="M-12 8 L-4 -8 L2 2 L6 -4 L12 8 Z" fill="#fff"/>',
  hari: '<rect x="-11" y="-10" width="22" height="20" rx="3" fill="#fff"/><rect x="-11" y="-10" width="22" height="6" fill="#ffd54f"/>',
};
const WARNA_KAT = {
  tanam: '#2e7d32', bersihkan: '#0277bd', lindungi: '#c2410c', kuis: '#6a4c93', level: '#b7791f',
  health: '#c62828', quest: '#00796b', spesies: '#558b2f', sektor: '#455a64', hari: '#ad1457',
};

/** Medali badge; terkunci = abu-abu. */
export function ikonBadge(kat, terbuka = true, ukuran = 56) {
  const w = terbuka ? WARNA_KAT[kat] || '#2e7d32' : '#9e9e9e';
  return `<svg width="${ukuran}" height="${ukuran}" viewBox="-30 -30 60 60" aria-hidden="true">
    <circle r="27" fill="${w}"/><circle r="22" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
    ${terbuka ? GLIF[kat] || '' : '<rect x="-9" y="-2" width="18" height="14" rx="2" fill="#fff"/><path d="M-6 -2 V-8 A6 6 0 0 1 6 -8 V-2" fill="none" stroke="#fff" stroke-width="3"/>'}</svg>`;
}

// ---------- Logo ----------
export function logoSVG(ukuran = 160) {
  return `<svg class="logo" width="${ukuran}" height="${ukuran}" viewBox="-60 -60 120 120" role="img" aria-label="Logo Hutan Lestari">
    <circle r="56" fill="#2d6a4f"/><circle r="50" fill="#95d5b2"/>
    <path d="M-40 28 Q0 4 40 28 L40 40 Q0 56 -40 40 Z" fill="#40916c"/>
    <rect x="-4" y="-6" width="8" height="38" rx="2" fill="#6d4c41"/>
    <circle cx="0" cy="-22" r="22" fill="#1b4332"/><circle cx="-14" cy="-10" r="13" fill="#2d6a4f"/><circle cx="15" cy="-12" r="12" fill="#2d6a4f"/>
    <circle cx="26" cy="-30" r="7" fill="#ffd166"/></svg>`;
}

// ---------- Pemandangan utama ----------
/**
 * Gambar seluruh pemandangan sektor aktif.
 * efek: { plotBaru, sampahHilang(slot), tumbuh[] } untuk memicu animasi sesaat.
 */
export function gambarPemandangan(s, efek = {}) {
  const k = sektorAktif(s);
  const d = duniaAktif(s);
  const id = `lg-${k.id}`;
  const petak = d.petak.map((p, i) => {
    if (p.s === 'kosong') {
      const q = POS_PETAK[i];
      return `<ellipse cx="${q.x}" cy="${q.y}" rx="${16 * q.k}" ry="${5 * q.k}" fill="${k.tanah2}" opacity=".8"/>`;
    }
    const kelas = efek.plotBaru === i ? 'tumbuh' : efek.tumbuh && efek.tumbuh.includes(i) ? 'dewasa' : '';
    return gambarPohon(k.pohon, POS_PETAK[i], p.s, kelas);
  }).join('');
  const sampah = d.sampah.map((x) => gambarSampah(POS_SAMPAH[x.slot], x.jenis)).join('');
  const hilang = efek.sampahHilang != null ? gambarSampah(POS_SAMPAH[efek.sampahHilang], 0, 'hilang') : '';
  const terancam = d.satwa.terancam;
  const satwa = `<g transform="translate(318 266) scale(.9)"><g class="satwa ${terancam ? 'terancam' : 'aman'}">${gambarSatwa(d.satwa.id)}</g>
    ${terancam ? `<g class="jerat"><path d="M-30 6 L30 6" stroke="#b71c1c" stroke-width="3"/><path d="M-26 6 l8 -12 M-8 6 l8 -12 M10 6 l8 -12" stroke="#b71c1c" stroke-width="3"/></g>
      <g class="seru"><circle cx="0" cy="-92" r="11" fill="#d32f2f"/><rect x="-1.8" y="-99" width="3.6" height="9" fill="#fff"/><circle cx="0" cy="-85" r="2" fill="#fff"/></g>` : ''}</g>`;
  return `<svg viewBox="0 -170 360 480" class="pemandangan" role="img" aria-label="Pemandangan ${k.nama}: ${d.sampah.length} sampah, satwa ${terancam ? 'terancam' : 'aman'}" preserveAspectRatio="xMidYMax meet">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.langit[0]}"/><stop offset="1" stop-color="${k.langit[1]}"/></linearGradient></defs>
    <rect y="-170" width="360" height="480" fill="url(#${id})"/>
    <g class="matahari"><circle cx="292" cy="-96" r="26" fill="#ffe082"/></g>
    <g class="awan a1" fill="#fff" opacity=".85"><ellipse cx="60" cy="-70" rx="34" ry="11"/><ellipse cx="82" cy="-80" rx="22" ry="11"/><ellipse cx="40" cy="-78" rx="18" ry="9"/></g>
    <g class="awan a2" fill="#fff" opacity=".7"><ellipse cx="190" cy="-120" rx="30" ry="9"/><ellipse cx="208" cy="-128" rx="18" ry="9"/></g>
    <g class="awan a3" fill="#fff" opacity=".6"><ellipse cx="130" cy="-20" rx="26" ry="8"/><ellipse cx="148" cy="-27" rx="15" ry="8"/></g>
    <path d="M0 175 L50 120 L95 160 L150 105 L215 165 L265 125 L360 180 L360 310 L0 310 Z" fill="${k.bukit}" opacity=".55"/>
    <path d="M0 200 Q90 160 180 195 T360 190 L360 310 L0 310 Z" fill="${k.bukit}"/>
    <path d="M0 215 Q120 195 240 220 T360 215 L360 310 L0 310 Z" fill="${k.tanah}"/>
    <rect x="0" y="244" width="360" height="66" fill="${k.tanah2}" opacity=".45"/>
    ${petak}${sampah}${hilang}${satwa}</svg>`;
}

/** Pratinjau kecil sektor untuk kartu pilih sektor. */
export function miniSektor(k, ukuran = 64) {
  return `<svg width="${ukuran}" height="${ukuran}" viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="10" fill="${k.langit[0]}"/><rect y="38" width="64" height="26" fill="${k.tanah}"/>
    <path d="M0 40 L16 22 L30 38 L44 18 L64 40 Z" fill="${k.bukit}"/>
    <circle cx="20" cy="36" r="9" fill="${k.pohon.daun}"/><rect x="18" y="40" width="4" height="12" fill="${k.pohon.batang}"/>
    <circle cx="44" cy="38" r="8" fill="${k.pohon.daun2}"/><rect x="42" y="42" width="4" height="10" fill="${k.pohon.batang}"/></svg>`;
}

export { SEKTOR };
