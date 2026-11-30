// cdp.mjs - klien Chrome DevTools Protocol minimal (tanpa library) untuk mengendalikan Edge/Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const KANDIDAT = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].filter(Boolean);
export const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
export const lokasiBrowser = () => KANDIDAT.find((p) => existsSync(p));

/** Buka browser headless dan kembalikan objek kendali. */
export async function bukaBrowser(port = 9444) {
  const exe = lokasiBrowser();
  if (!exe) throw new Error('Edge/Chrome tidak ditemukan');
  const proses = spawn(exe, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hl-'))}`,
    '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let wsUrl;
  for (let i = 0; i < 40 && !wsUrl; i++) {
    try { const t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); wsUrl = t.find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch { /* belum siap */ }
    if (!wsUrl) await tunggu(250);
  }
  if (!wsUrl) { proses.kill(); throw new Error('Tidak bisa terhubung ke browser'); }
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const tertunda = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && tertunda.has(m.id)) { const { res, rej } = tertunda.get(m.id); tertunda.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
  const kirim = (method, params = {}) => new Promise((res, rej) => { const i = ++id; tertunda.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJS = async (expr) => (await kirim('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
  await kirim('Runtime.enable'); await kirim('Page.enable');
  const ukuran = (w, h) => kirim('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  const foto = async (berkas) => { const r = await kirim('Page.captureScreenshot', { format: 'png' }); writeFileSync(berkas, Buffer.from(r.data, 'base64')); };
  const ada = async (sel, ms = 4000) => { for (let t = 0; t < ms; t += 200) { if (await evalJS(`!!document.querySelector(${JSON.stringify(sel)})`)) return true; await tunggu(200); } return false; };
  /** Klik sungguhan di tengah elemen. */
  const klik = async (sel) => {
    if (!(await ada(sel, 3000))) throw new Error(`Elemen tidak ada: ${sel}`);
    const p = await evalJS(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2 }; })()`);
    for (const type of ['mousePressed', 'mouseReleased']) await kirim('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await tunggu(250);
  };
  const tutup = () => { try { ws.close(); } catch { /* sudah tertutup */ } proses.kill(); };
  return { kirim, evalJS, ukuran, foto, ada, klik, tutup };
}
