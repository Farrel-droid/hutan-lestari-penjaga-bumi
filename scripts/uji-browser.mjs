// Uji browser nyata tanpa library: Node.js (WebSocket bawaan) berbicara langsung ke Edge/Chrome lewat
// Chrome DevTools Protocol. Memainkan alur lengkap, menyimpan screenshot ke screenshots/, dan membuat laporan.
// Pakai:  node scripts/uji-browser.mjs                       (menguji URL live GitHub Pages)
//         URL=http://localhost:8080/ node scripts/uji-browser.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_GAME = process.env.URL || 'https://farrel-droid.github.io/hutan-lestari-penjaga-bumi/';
const KANDIDAT = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].filter(Boolean);
const BROWSER = KANDIDAT.find((p) => existsSync(p));
if (!BROWSER) { console.error('Edge/Chrome tidak ditemukan'); process.exit(2); }
const PORT = 9333;
mkdirSync('screenshots', { recursive: true });
const laporan = { url: URL_GAME, lolos: [], masalah: [], errorConsole: [] };
const catat = (ok, teks) => { (ok ? laporan.lolos : laporan.masalah).push(teks); console.log(`${ok ? 'LOLOS ' : 'GAGAL '} ${teks}`); };
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

const proses = spawn(BROWSER, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hl-'))}`,
  '--no-first-run', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
let wsUrl;
for (let i = 0; i < 40 && !wsUrl; i++) {
  try { const t = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsUrl = t.find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch { /* belum siap */ }
  if (!wsUrl) await tunggu(250);
}
if (!wsUrl) { proses.kill(); console.error('Tidak bisa terhubung ke browser'); process.exit(2); }

const ws = new WebSocket(wsUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const tertunda = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && tertunda.has(m.id)) { const { res, rej } = tertunda.get(m.id); tertunda.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  else if (m.method === 'Runtime.exceptionThrown') laporan.errorConsole.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') laporan.errorConsole.push(m.params.args.map((a) => a.value || a.description).join(' '));
  else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') laporan.errorConsole.push(`${m.params.entry.text} ${m.params.entry.url || ''}`);
};
const kirim = (method, params = {}) => new Promise((res, rej) => { const i = ++id; tertunda.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJS = async (expr) => { const r = await kirim('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result.value; };

await kirim('Runtime.enable'); await kirim('Log.enable'); await kirim('Page.enable');
const ukuran = (w, h) => kirim('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
const foto = async (nama) => { const r = await kirim('Page.captureScreenshot', { format: 'png' }); writeFileSync(`screenshots/${nama}.png`, Buffer.from(r.data, 'base64')); };
const adaEl = async (sel, ms = 4000) => { for (let t = 0; t < ms; t += 200) { if (await evalJS(`!!document.querySelector(${JSON.stringify(sel)})`)) return true; await tunggu(200); } return false; };
const cek = async (sel, teks) => catat(await adaEl(sel), teks);

/** Klik sungguhan (mouse event di koordinat), sekaligus memastikan elemen terlihat & tidak tertutup. */
async function klik(sel, { diam = false } = {}) {
  // dialog hadiah muncul secara wajar setelah aksi pertama; tutup dulu agar tidak menghalangi klik berikutnya
  if (sel !== '[data-aksi="hadiah-lanjut"]' && await evalJS(`!!document.querySelector('[data-aksi="hadiah-lanjut"]')`)) {
    await klik('[data-aksi="hadiah-lanjut"]');
  }
  if (!(await adaEl(sel, 3000))) { catat(false, `Elemen tidak ada: ${sel}`); return false; }
  const p = await evalJS(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect();
    const x = r.left + r.width/2, y = r.top + r.height/2; const t = document.elementFromPoint(x, y);
    return { x, y, ok: !!t && (e === t || e.contains(t) || t.contains(e)), w: r.width, h: r.height }; })()`);
  if (!p.ok && !diam) catat(false, `Elemen tertutup/tidak bisa diklik: ${sel}`);
  for (const type of ['mousePressed', 'mouseReleased']) await kirim('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await tunggu(250); return true;
}

// ---------- Alur ----------
await ukuran(390, 844);
await kirim('Page.navigate', { url: URL_GAME }); await tunggu(500);
await evalJS('localStorage.clear()'); await kirim('Page.reload'); await tunggu(500);
await cek('.splash', 'Splash screen tampil'); await foto('01-splash');
await cek('#inp-nama', 'Login tampil otomatis setelah ~2 detik'); await foto('02-login');
await evalJS(`document.getElementById('inp-nama').value = 'Rani'`);
await klik('[data-aksi="mulai-baru"]'); await cek('[data-aksi="main"]', 'Menu utama tampil'); await foto('03-menu');
catat((await evalJS(`localStorage.getItem('hutan-lestari-v1')`)) !== null, 'Progress tersimpan ke localStorage');
await klik('[data-aksi="main"]'); await cek('.bar-aksi', 'Layar gameplay tampil'); await foto('04-gameplay');
catat(await evalJS(`typeof (window.AudioContext||window.webkitAudioContext) === 'function'`), 'Web Audio API tersedia');

const ambilXp = () => evalJS(`JSON.parse(localStorage.getItem('hutan-lestari-v1')).totalXp`);
const xp0 = await ambilXp();
await klik('[data-aksi="aksi"][data-arg="tanam"]'); await tunggu(400); await foto('05-tanam');
catat((await ambilXp()) > xp0, 'Aksi Tanam menambah XP');
await klik('[data-aksi="aksi"][data-arg="bersihkan"]'); await tunggu(300);
const stat = await evalJS(`JSON.parse(localStorage.getItem('hutan-lestari-v1')).statistik`);
catat(stat.tanam === 1 && stat.bersihkan === 1, `Statistik tanam/bersihkan tercatat (${stat.tanam}/${stat.bersihkan})`);
// paksa satwa terancam lewat penyimpanan lalu muat ulang agar dites lewat UI
await evalJS(`(() => { const s = JSON.parse(localStorage.getItem('hutan-lestari-v1')); s.dunia[s.sektor].satwa.terancam = true; localStorage.setItem('hutan-lestari-v1', JSON.stringify(s)); })()`);
await kirim('Page.reload'); await tunggu(2800); await klik('[data-aksi="lanjut-login"]'); await klik('[data-aksi="main"]');
await cek('.satwa.terancam', 'Satwa terancam tergambar (getar + tanda seru)'); await foto('06-satwa-terancam');
await klik('[data-aksi="aksi"][data-arg="lindungi"]'); await tunggu(300); await foto('07-lindungi');
const lindung = await evalJS(`JSON.parse(localStorage.getItem('hutan-lestari-v1')).statistik.lindungi`);
catat(lindung === 1, `Aksi Lindungi tercatat di statistik (${lindung})`);
await klik('[data-aksi="hadiah-lanjut"]', { diam: true }); await tunggu(300); await foto('07b-pemandangan-setelah-lindungi');
await klik('[data-aksi="aksi"][data-arg="edukasi"]'); await cek('.opsi-btn', 'Kuis tampil'); await foto('08-kuis');
await klik('.opsi-btn'); await cek('.fakta', 'Fakta penjelasan muncul setelah menjawab'); await foto('09-kuis-jawab');
await klik('[data-aksi="kuis-lanjut"]');
if (await adaEl('[data-aksi="hadiah-lanjut"]', 800)) { await foto('10-hadiah'); await klik('[data-aksi="hadiah-lanjut"]'); }
await klik('[data-aksi="pause"]'); await cek('.dialog', 'Pause menu tampil'); await foto('11-pause');
await klik('[data-aksi="ke-menu"]');
for (const [nav, nama] of [['quest', '12-quest'], ['badge', '13-badge'], ['peringkat', '14-peringkat'], ['profil', '15-profil']]) {
  await klik(`.nav-item[data-arg="${nav}"]`); await tunggu(400); await foto(nama); catat(await adaEl('.layar-isi', 500), `Layar ${nav} tampil`);
}
await klik('.nav-item[data-arg="badge"]'); await klik('.kartu-badge'); await cek('.dialog', 'Detail badge tampil'); await foto('16-detail-badge'); await klik('[data-aksi="tutup"]');
await klik('.nav-item[data-arg="menu"]'); await klik('[data-aksi="nav"][data-arg="spesies"]'); await cek('.grid-spesies', 'Koleksi spesies tampil'); await foto('17-spesies');
await klik('.kartu-spesies'); await foto('18-spesies-detail'); await klik('[data-aksi="tutup"]'); await klik('.tombol-kembali');
await klik('[data-aksi="nav"][data-arg="wilayah"]'); await foto('19-wilayah'); await klik('.tombol-kembali');
await klik('.ikon-tombol[data-arg="pengaturan"]'); await foto('20-pengaturan');
await klik('[data-aksi="toggle"][data-arg="kurangiAnimasi"]');
catat(await evalJS(`document.body.classList.contains('kurang-animasi')`), 'Pengaturan "Kurangi animasi" bekerja');
await klik('.tombol-kembali');

// Persistensi lewat reload
await kirim('Page.reload'); await tunggu(2800);
catat(await adaEl('[data-aksi="lanjut-login"]', 1500), 'Setelah reload, game menawarkan "Lanjutkan" (progress tersimpan)');
await klik('[data-aksi="lanjut-login"]');

// ---------- Kontras WCAG AA di tiap layar ----------
const SKRIP_KONTRAS = `(() => {
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const rgba = (s) => { const m = s.match(/[\\d.]+/g).map(Number); return { c: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
  const campur = (atas, bawah) => atas.c.map((v, i) => v * atas.a + bawah[i] * (1 - atas.a));
  const latar = (el) => { const lapis = []; for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c.a > 0) { lapis.push(c); if (c.a >= 1) break; } } let dasar = [255, 255, 255]; for (const l of lapis.reverse()) dasar = campur(l, dasar); return dasar; };
  const hasil = [];
  for (const e of document.querySelectorAll('#app *')) {
    if (e.closest('svg') || e.children.length || !e.textContent.trim()) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e); let op = 1; for (let p = e; p; p = p.parentElement) op *= parseFloat(getComputedStyle(p).opacity);
    const fg = rgba(cs.color); const bg = latar(e); const fgc = campur(fg, bg);
    const a = lum(fgc) + .05, b = lum(bg) + .05; const rasio = Math.max(a, b) / Math.min(a, b);
    const besar = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && parseInt(cs.fontWeight) >= 700);
    const dinonaktif = !!e.closest('[aria-disabled="true"],:disabled,.mati,.kunci');
    if (rasio < (besar ? 3 : 4.5)) hasil.push({ teks: e.textContent.trim().slice(0, 30), rasio: +rasio.toFixed(2), dinonaktif, op: +op.toFixed(2) });
  }
  return hasil;
})()`;
const gagalKontras = [];
for (const [layar, aksi] of [['menu', '.nav-item[data-arg="menu"]'], ['quest', '.nav-item[data-arg="quest"]'], ['badge', '.nav-item[data-arg="badge"]'], ['peringkat', '.nav-item[data-arg="peringkat"]'], ['profil', '.nav-item[data-arg="profil"]']]) {
  await klik(aksi); await tunggu(300); for (const r of await evalJS(SKRIP_KONTRAS)) gagalKontras.push({ layar, ...r });
}
await klik('[data-aksi="nav"][data-arg="spesies"]'); await tunggu(300); for (const r of await evalJS(SKRIP_KONTRAS)) gagalKontras.push({ layar: 'spesies', ...r });
await klik('.tombol-kembali'); await klik('.nav-item[data-arg="menu"]'); await klik('[data-aksi="main"]'); await tunggu(300);
for (const r of await evalJS(SKRIP_KONTRAS)) gagalKontras.push({ layar: 'game', ...r });
const wajib = gagalKontras.filter((x) => !x.dinonaktif);
catat(wajib.length === 0, wajib.length ? `Kontras < AA pada teks aktif: ${wajib.slice(0, 6).map((x) => `${x.layar}:"${x.teks}" ${x.rasio}`).join(' | ')}` : 'Kontras teks aktif memenuhi WCAG AA di semua layar yang diperiksa');
laporan.kontrasTeksNonaktif = gagalKontras.filter((x) => x.dinonaktif);

// ---------- Animasi berjalan ----------
// "Kurangi animasi" sudah dinyalakan di langkah sebelumnya (dan tersimpan): matikan lagi lewat UI
await klik('[data-aksi="pause"]'); await klik('[data-aksi="ke-menu"]');
await klik('.ikon-tombol[data-arg="pengaturan"]'); await klik('[data-aksi="toggle"][data-arg="kurangiAnimasi"]');
catat(!(await evalJS(`document.body.classList.contains('kurang-animasi')`)), 'Kurangi animasi bisa dimatikan lagi');
await klik('.tombol-kembali'); await klik('[data-aksi="main"]'); await tunggu(300);
const anim = await evalJS(`[...new Set(document.getAnimations().map(a => a.animationName).filter(Boolean))]`);
catat(anim.includes('melayang') && (anim.includes('goyang') || anim.includes('getar') || anim.includes('denyut')), `Animasi CSS berjalan di gameplay: ${anim.join(', ')}`);
await klik('[data-aksi="aksi"][data-arg="tanam"]'); await tunggu(120);
const anim2 = await evalJS(`[...new Set(document.getAnimations().map(a => a.animationName).filter(Boolean))]`);
catat(anim2.includes('tumbuh') || anim2.includes('muncul'), `Animasi bibit tumbuh terpicu setelah Tanam: ${anim2.join(', ')}`);
await klik('[data-aksi="hadiah-lanjut"]', { diam: true });
await klik('[data-aksi="pause"]'); await klik('[data-aksi="ke-menu"]');

// ---------- Audio ----------
const hasilAudio = await evalJS(`(async () => {
  const a = await import('./js/audio.js');
  a.aktifkanAudio(); a.setPengaturanAudio({ suara: true, musik: true, volume: 0.5 });
  const galat = [];
  for (const n of a.daftarEfek()) { try { a.sfx(n); } catch (e) { galat.push(n + ': ' + e.message); } }
  await new Promise((r) => setTimeout(r, 1800));
  const status = a.statusAudio(); a.hentiMusik();
  return { status, efek: a.daftarEfek(), galat };
})()`);
catat(hasilAudio.status === 'running' && hasilAudio.galat.length === 0, `Audio: konteks ${hasilAudio.status}, ${hasilAudio.efek.length} efek dimainkan tanpa error (${hasilAudio.efek.join(', ')}); musik latar berjalan. (Kualitas suara tetap perlu didengar manual)`);

// Lebar layar & landscape: periksa overflow horizontal dan teks < 12px pada layar gameplay
for (const [w, h, nama] of [[360, 740, '360'], [390, 844, '390'], [430, 932, '430'], [844, 390, 'landscape']]) {
  await ukuran(w, h); await klik('[data-aksi="main"]', { diam: true }); await tunggu(400);
  const m = await evalJS(`({ meluap: document.documentElement.scrollWidth > window.innerWidth + 1,
    kecil: [...document.querySelectorAll('#app *')].filter(e => e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12 && e.getBoundingClientRect().width > 0).map(e => e.textContent.trim().slice(0, 20)).slice(0, 5) })`);
  catat(!m.meluap, `Tanpa overflow horizontal pada ${nama}`);
  catat(m.kecil.length === 0, `Tidak ada teks < 12px pada ${nama}${m.kecil.length ? ': ' + m.kecil.join(', ') : ''}`);
  await foto(`21-gameplay-${nama}`);
  await klik('[data-aksi="pause"]', { diam: true }); await klik('[data-aksi="ke-menu"]', { diam: true });
}

// Decay: simulasikan 5 hari tidak main lewat data tersimpan
await ukuran(390, 844);
const sebelum = await evalJS(`(() => { const s = JSON.parse(localStorage.getItem('hutan-lestari-v1')); s.health = 80; s.terakhirMain = Date.now() - 5*86400000; localStorage.setItem('hutan-lestari-v1', JSON.stringify(s)); return s.health; })()`);
await kirim('Page.reload'); await tunggu(2800); await klik('[data-aksi="lanjut-login"]'); await tunggu(300);
const sesudah = await evalJS(`JSON.parse(localStorage.getItem('hutan-lestari-v1')).health`);
catat(Math.abs(sesudah - (sebelum - 7.5)) < 0.01, `Decay 5 hari: kesehatan ${sebelum} -> ${sesudah} (harapan 72,5)`);
await foto('22-decay');

ws.close(); proses.kill();
catat(laporan.errorConsole.length === 0, laporan.errorConsole.length ? `Error console (${laporan.errorConsole.length}): ${laporan.errorConsole.slice(0, 3).join(' | ')}` : 'Tidak ada error di console');
writeFileSync('screenshots/laporan.json', JSON.stringify(laporan, null, 2));
console.log(`\nLolos: ${laporan.lolos.length}  Gagal: ${laporan.masalah.length}`);
process.exit(laporan.masalah.length ? 1 : 0);
