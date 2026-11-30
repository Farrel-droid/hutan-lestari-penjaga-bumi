// audio.js - semua suara DISINTESIS lewat Web Audio API (tanpa file audio pihak lain).
// Prinsip: osilator (sine/triangle/square/sawtooth) + envelope volume (naik cepat, turun halus),
// dan "noise" (derau acak) yang disaring untuk suara bersih-bersih / angin.

let ctx = null;          // AudioContext (dibuat setelah interaksi pertama)
let master = null;       // volume utama
let gSfx = null;         // jalur efek suara
let gMusik = null;       // jalur musik latar
let pengaturan = { suara: true, musik: true, volume: 0.7 };
let timerMusik = null;
let langkahMusik = 0;
let sumberAngin = null;

// Tangga nada pentatonik C (C D E G A) dua oktaf: terdengar tenang dan tidak "salah nada"
const PENTATONIK = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 784.0];

/** Buat AudioContext. Harus dipanggil dari interaksi pengguna (klik/ketuk). */
export function aktifkanAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return false;
  try {
    ctx = new AC();
    master = ctx.createGain();
    gSfx = ctx.createGain();
    gMusik = ctx.createGain();
    gSfx.connect(master); gMusik.connect(master); master.connect(ctx.destination);
    terapkanPengaturan();
    return true;
  } catch { ctx = null; return false; }
}

/** Status AudioContext ('running' / 'suspended' / 'tidak-aktif'); dipakai untuk pengujian. */
export const statusAudio = () => (ctx ? ctx.state : 'tidak-aktif');
export const daftarEfek = () => Object.keys(EFEK);

/** Terapkan pengaturan (suara, musik, volume) ke jalur audio. */
export function setPengaturanAudio(p) {
  pengaturan = { ...pengaturan, ...p };
  terapkanPengaturan();
  if (ctx) { if (pengaturan.musik) mulaiMusik(); else hentiMusik(); }
}

function terapkanPengaturan() {
  if (!ctx) return;
  master.gain.value = Math.max(0, Math.min(1, pengaturan.volume));
  gSfx.gain.value = pengaturan.suara ? 1 : 0;
  gMusik.gain.value = pengaturan.musik ? 0.35 : 0;
}

/** Satu nada: osilator + envelope. slide = frekuensi akhir (opsional) untuk efek meluncur. */
function nada(freq, durasi, { tipe = 'sine', vol = 0.25, mulai = 0, slide = null, ke = gSfx } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + mulai;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = tipe;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + durasi);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);      // naik cepat (attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + durasi);  // turun halus (release)
  o.connect(g); g.connect(ke);
  o.start(t0); o.stop(t0 + durasi + 0.05);
}

/** Derau acak yang disaring (untuk suara sapu/angin). */
function derau(durasi, { vol = 0.2, mulai = 0, filter = 'highpass', frek = 2000, frekAkhir = null, ke = gSfx, loop = false } = {}) {
  if (!ctx) return null;
  const t0 = ctx.currentTime + mulai;
  const panjang = Math.max(1, Math.floor(ctx.sampleRate * (loop ? 2 : durasi)));
  const buf = ctx.createBuffer(1, panjang, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < panjang; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = loop;
  const f = ctx.createBiquadFilter();
  f.type = filter; f.frequency.setValueAtTime(frek, t0);
  if (frekAkhir) f.frequency.exponentialRampToValueAtTime(frekAkhir, t0 + durasi);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, durasi / 3));
  if (!loop) g.gain.exponentialRampToValueAtTime(0.0001, t0 + durasi);
  src.connect(f); f.connect(g); g.connect(ke);
  src.start(t0); if (!loop) src.stop(t0 + durasi + 0.05);
  return { src, g };
}

// ---------- Efek suara ----------
const EFEK = {
  // klik tombol: "tik" pendek bernada tinggi
  klik: () => nada(880, 0.06, { tipe: 'triangle', vol: 0.18, slide: 660 }),
  // tanam: "bloop" naik (bibit tumbuh) + nada penutup
  tanam: () => { nada(260, 0.18, { vol: 0.3, slide: 520 }); nada(660, 0.14, { mulai: 0.14, tipe: 'triangle', vol: 0.2 }); },
  // bersihkan: derau disaring dengan frekuensi menyapu turun (suara menyapu)
  bersihkan: () => derau(0.28, { vol: 0.35, filter: 'bandpass', frek: 3200, frekAkhir: 600 }),
  // lindungi: akor C-E-G lembut (rasa aman / melindungi)
  lindungi: () => [261.63, 329.63, 392.0].forEach((f, i) => nada(f, 0.55, { tipe: 'triangle', vol: 0.2, mulai: i * 0.07 })),
  // jawaban benar: dua nada naik ceria
  benar: () => { nada(523.25, 0.12, { tipe: 'triangle', vol: 0.25 }); nada(783.99, 0.22, { tipe: 'triangle', vol: 0.25, mulai: 0.11 }); },
  // jawaban salah: nada gergaji rendah yang turun
  salah: () => nada(220, 0.35, { tipe: 'sawtooth', vol: 0.14, slide: 110 }),
  // level up: arpeggio C-E-G-C tinggi
  levelup: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nada(f, 0.3, { tipe: 'square', vol: 0.12, mulai: i * 0.11 })),
  // badge: bunyi lonceng (sine + harmonik) tiga nada
  badge: () => [783.99, 987.77, 1318.5].forEach((f, i) => { nada(f, 0.7, { vol: 0.2, mulai: i * 0.13 }); nada(f * 2, 0.4, { vol: 0.07, mulai: i * 0.13 }); }),
};

/** Mainkan efek suara berdasarkan nama. Aman dipanggil kapan saja. */
export function sfx(nama) {
  if (!ctx || !pengaturan.suara || !EFEK[nama]) return;
  try { EFEK[nama](); } catch { /* abaikan error audio */ }
}

// ---------- Musik latar ----------
/** Mulai ambience hutan (angin) + melodi pentatonik acak yang berulang. */
export function mulaiMusik() {
  if (!ctx || !pengaturan.musik || timerMusik) return;
  // ambience: derau rendah berulang (seperti angin di dedaunan)
  const a = derau(1, { vol: 0.05, filter: 'lowpass', frek: 500, ke: gMusik, loop: true });
  sumberAngin = a;
  langkahMusik = 0;
  const detak = () => {
    if (!ctx || !pengaturan.musik) return;
    const idx = Math.floor(langkahMusik / 2) % 8;
    // melodi: urutan bergerak pelan naik-turun, kadang jeda
    if (Math.random() < 0.7) {
      const i = (idx * 2 + Math.floor(Math.random() * 3)) % PENTATONIK.length;
      nada(PENTATONIK[i], 1.1, { tipe: 'triangle', vol: 0.16, ke: gMusik });
    }
    // kicau burung sesekali: nada tinggi meluncur cepat
    if (Math.random() < 0.08) {
      const f = 1800 + Math.random() * 900;
      nada(f, 0.09, { vol: 0.06, slide: f * 1.3, ke: gMusik });
      nada(f * 1.1, 0.09, { vol: 0.06, slide: f * 1.4, mulai: 0.14, ke: gMusik });
    }
    langkahMusik++;
  };
  detak();
  timerMusik = setInterval(detak, 650);
}

/** Hentikan musik latar. */
export function hentiMusik() {
  if (timerMusik) { clearInterval(timerMusik); timerMusik = null; }
  if (sumberAngin) {
    try { sumberAngin.src.stop(); } catch { /* sudah berhenti */ }
    sumberAngin = null;
  }
}
