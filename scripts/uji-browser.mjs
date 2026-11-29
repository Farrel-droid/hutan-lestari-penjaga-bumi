// Uji browser dengan Playwright: memainkan alur lengkap dan menyimpan screenshot ke screenshots/.
// STATUS: ditulis tetapi BELUM PERNAH DIJALANKAN (instalasi playwright-core diblokir di sesi pembuatan).
// Cara pakai:
//   1) npm install --save-dev playwright-core
//   2) python -m http.server 8080        (terminal terpisah, dari folder proyek)
//   3) npm run uji-browser               (memakai Microsoft Edge/Chrome yang sudah terpasang)
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const URL = process.env.URL || 'http://localhost:8080/index.html';
const KANAL = process.env.BROWSER || 'msedge'; // atau 'chrome'
mkdirSync('screenshots', { recursive: true });
const laporan = { lolos: [], masalah: [], errorConsole: [] };
const catat = (ok, teks) => (ok ? laporan.lolos : laporan.masalah).push(teks);

const browser = await chromium.launch({ channel: KANAL, headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') laporan.errorConsole.push(m.text()); });
page.on('pageerror', (e) => laporan.errorConsole.push(String(e)));

const foto = (nama) => page.screenshot({ path: `screenshots/${nama}.png` });
const ada = async (selektor, teks) => { try { await page.waitForSelector(selektor, { timeout: 4000 }); catat(true, teks); return true; } catch { catat(false, `TIDAK ditemukan: ${teks}`); return false; } };

await page.goto(URL);
await page.evaluate(() => localStorage.clear());
await page.reload();
await ada('.splash', 'Splash screen'); await foto('01-splash');
await ada('#inp-nama', 'Layar login (setelah 2 detik)'); await foto('02-login');
await page.fill('#inp-nama', 'Rani'); await page.click('[data-aksi="mulai-baru"]');
await ada('[data-aksi="main"]', 'Menu utama'); await foto('03-menu');
await page.click('[data-aksi="main"]');
await ada('.bar-aksi', 'Layar gameplay'); await foto('04-gameplay');
for (const j of ['tanam', 'bersihkan']) { await page.click(`[data-aksi="aksi"][data-arg="${j}"]`); await page.waitForTimeout(500); }
await foto('05-setelah-aksi');
await page.click('[data-aksi="aksi"][data-arg="edukasi"]');
await ada('.opsi-btn', 'Kuis tampil'); await foto('06-kuis');
await page.click('.opsi-btn'); await ada('.fakta', 'Fakta/penjelasan kuis'); await foto('07-kuis-jawab');
await page.click('[data-aksi="kuis-lanjut"]'); await page.waitForTimeout(300);
if (await page.$('[data-aksi="hadiah-lanjut"]')) { await foto('08-hadiah'); await page.click('[data-aksi="hadiah-lanjut"]'); }
await page.click('[data-aksi="pause"]'); await ada('.dialog', 'Pause menu'); await foto('09-pause');
await page.click('[data-aksi="tutup"]'); await page.click('[data-aksi="pause"]'); await page.click('[data-aksi="ke-menu"]');
for (const [nav, nama] of [['quest', '10-quest'], ['badge', '11-badge'], ['peringkat', '12-peringkat'], ['profil', '13-profil']]) {
  await page.click(`.nav-item[data-arg="${nav}"]`); await page.waitForTimeout(400); await foto(nama); catat(true, `Layar ${nav}`);
}
await page.click('[data-aksi="badge-detail"]').catch(() => {});
await page.click('.nav-item[data-arg="badge"]'); await page.click('.kartu-badge'); await ada('.dialog', 'Detail badge'); await foto('14-detail-badge');
await page.click('[data-aksi="tutup"]');
await page.click('.nav-item[data-arg="menu"]'); await page.click('[data-arg="spesies"]'); await ada('.grid-spesies', 'Koleksi spesies'); await foto('15-spesies');
await page.click('.tombol-kembali'); await page.click('[data-arg="wilayah"]'); await foto('16-wilayah');
await page.click('.tombol-kembali'); await page.click('[data-aksi="nav"][data-arg="pengaturan"]'); await foto('17-pengaturan');

// Persistensi: muat ulang, progress harus tetap ada
await page.reload(); await page.waitForSelector('[data-aksi="lanjut-login"]', { timeout: 5000 }).then(() => catat(true, 'Progress tersimpan setelah reload'), () => catat(false, 'Progress TIDAK tersimpan setelah reload'));

// Lebar 360/390/430 dan landscape: periksa overflow horizontal di layar gameplay
for (const [w, h, nama] of [[360, 740, '360'], [390, 844, '390'], [430, 932, '430'], [844, 390, 'landscape']]) {
  await page.setViewportSize({ width: w, height: h });
  await page.click('[data-aksi="lanjut-login"]').catch(() => {});
  await page.click('[data-aksi="main"]').catch(() => {});
  await page.waitForTimeout(300);
  const meluap = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  catat(!meluap, `Tanpa overflow horizontal pada ${nama}`); await foto(`18-gameplay-${nama}`);
  await page.click('[data-aksi="pause"]').catch(() => {}); await page.click('[data-aksi="ke-menu"]').catch(() => {});
}
await browser.close();
laporan.errorConsole.length ? laporan.masalah.push(`Error console: ${laporan.errorConsole.length}`) : laporan.lolos.push('Tidak ada error console');
writeFileSync('screenshots/laporan.json', JSON.stringify(laporan, null, 2));
console.log(JSON.stringify(laporan, null, 2));
process.exit(laporan.masalah.length ? 1 : 0);
