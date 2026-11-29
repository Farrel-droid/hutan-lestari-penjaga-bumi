// Tes asap UI dengan DOM tiruan minimal: setiap layar & overlay tergambar tanpa error,
// dan alur utama (login -> main -> aksi -> kuis -> reset) berjalan lewat penanganan klik.
// Ini BUKAN pengganti uji di browser sungguhan (lihat scripts/uji-browser.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';

const elemen = () => ({
  innerHTML: '', textContent: '', dataset: {}, children: [], className: '', style: { setProperty() {} },
  appendChild(c) { this.children.push(c); }, remove() {}, focus() {}, querySelector() { return null; }, querySelectorAll() { return []; },
  classList: { toggle() {}, contains: () => false },
});
const ids = {};
const pendengar = {};
globalThis.document = {
  getElementById: (id) => (ids[id] ||= { ...elemen(), value: id === 'inp-nama' ? 'Uji' : id === 'inp-sekolah' ? 'SMPN 9' : '' }),
  createElement: () => elemen(), addEventListener: (n, f) => { pendengar[n] = f; }, hidden: false,
  body: { classList: { toggle() {}, contains: () => false } },
};
globalThis.matchMedia = () => ({ matches: false });
const data = new Map();
globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };

const { mulaiUI, ui, tampil, render } = await import('../js/ui.js');
const { setState, ambilState, buatStateBaru, dengarkan } = await import('../js/state.js');
const { simpan } = await import('../js/storage.js');
dengarkan((s) => { if (s) simpan(s); }); // sama seperti di main.js
const { BADGE } = await import('../js/config.js');

const klik = (aksi, arg) => {
  const el = { dataset: { aksi, arg }, tagName: 'BUTTON', getAttribute: () => null };
  pendengar.click({ target: { closest: () => el, ...el } });
};
const html = () => ids.layar.innerHTML;
const overlay = () => ids.overlay.innerHTML;

test('splash lalu login tampil', () => {
  setState(null); mulaiUI();
  assert.ok(html().includes('Hutan Lestari'));
  tampil('login'); assert.ok(html().includes('Mulai bermain'));
});

test('login membuat pemain baru dan masuk menu', () => {
  klik('mulai-baru');
  assert.equal(ambilState().nama, 'Uji'); assert.equal(ui.layar, 'menu');
  assert.ok(html().includes('Main sekarang') && html().includes('Daily Quest'));
  assert.ok(data.has('hutan-lestari-v1'), 'progress tersimpan otomatis');
});

test('semua layar tergambar tanpa error', () => {
  for (const l of ['menu', 'game', 'quest', 'badge', 'peringkat', 'profil', 'editprofil', 'spesies', 'wilayah', 'pengaturan']) {
    tampil(l); assert.ok(html().length > 100, l); assert.ok(!html().includes('undefined') && !html().includes('NaN'), `${l} berisi undefined/NaN`);
  }
});

test('alur game: main, tanam, bersihkan, lindungi, kuis', () => {
  klik('main'); assert.equal(ui.layar, 'game');
  const s = ambilState(); s.energi.nilai = 10;
  klik('aksi', 'tanam'); assert.equal(s.statistik.tanam, 1);
  klik('aksi', 'bersihkan'); assert.equal(s.statistik.bersihkan, 1);
  s.dunia[s.sektor].satwa.terancam = true;
  klik('aksi', 'lindungi'); assert.equal(s.statistik.lindungi, 1);
  klik('aksi', 'edukasi'); assert.equal(ui.overlay.jenis, 'kuis'); assert.ok(overlay().includes('opsi-btn'));
  klik('jawab', String(ui.kuis.soal.benar)); assert.equal(s.statistik.kuisBenar, 1); assert.ok(overlay().includes('Benar!'));
  klik('kuis-lanjut');
  assert.ok(s.totalXp > 0);
});

test('overlay: pause, detail badge, detail spesies, reset', () => {
  klik('pause'); assert.ok(overlay().includes('Lanjut') && overlay().includes('Kembali ke menu')); klik('tutup'); assert.equal(overlay(), '');
  tampil('badge'); klik('badge-detail', BADGE[0].id); assert.ok(overlay().includes(BADGE[0].nama));
  tampil('spesies'); klik('spesies-detail', 'harimau'); assert.ok(overlay().includes('Spesies') || overlay().includes('Harimau'));
  klik('spesies-detail', 'rafflesia'); assert.ok(overlay().includes('rafflesia') || overlay().includes('Rafflesia') || overlay().includes('terkunci'));
});

test('edit profil menyimpan nama & sekolah; nama berbahaya di-escape', () => {
  tampil('editprofil'); ids['inp-nama'].value = '<b>x</b>'; klik('simpan-profil');
  assert.equal(ambilState().sekolah, 'SMPN 9'); tampil('profil');
  assert.ok(!html().includes('<b>x</b>') && html().includes('&lt;b&gt;'));
});

test('hadiah wilayah aktif hanya bila semua badge terbuka', () => {
  const s = ambilState(); tampil('wilayah'); assert.ok(html().includes('disabled'));
  for (const b of BADGE) s.badge[b.id] = Date.now();
  tampil('wilayah'); assert.ok(!html().includes('disabled'));
  klik('klaim'); assert.ok(s.klaimWilayah);
});

test('toggle pengaturan tersimpan, reset progress menghapus data', () => {
  const s = ambilState(); tampil('pengaturan');
  klik('toggle', 'musik'); assert.equal(s.pengaturan.musik, false);
  assert.equal(JSON.parse(data.get('hutan-lestari-v1')).pengaturan.musik, false);
  klik('reset'); assert.ok(overlay().includes('Reset progress?'));
  klik('reset-ya'); assert.equal(data.has('hutan-lestari-v1'), false); assert.equal(ui.layar, 'login'); assert.equal(ambilState(), null);
});

test('game tetap jalan bila storage tidak tersedia', () => {
  globalThis.localStorage = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  setState(buatStateBaru('Tanpa Storage')); tampil('menu'); render();
  klik('main'); klik('aksi', 'tanam'); assert.equal(ambilState().statistik.tanam, 1);
});
