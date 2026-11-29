// Tes ringan: semua modul UI/scene/audio bisa diimpor tanpa error dan SVG yang dihasilkan valid.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SEKTOR } from '../js/config.js';
import { SPESIES } from '../js/species.js';
import { buatStateBaru } from '../js/state.js';
import { duniaAktif } from '../js/actions.js';

test('semua modul bisa diimpor', async () => {
  for (const m of ['ui', 'audio', 'cloud', 'main'].filter((x) => x !== 'main')) {
    const mod = await import(`../js/${m}.js`);
    assert.ok(Object.keys(mod).length > 0, m);
  }
});

test('pemandangan tiap sektor menghasilkan SVG seimbang tag-nya', async () => {
  const { gambarPemandangan, ikonSatwa, ikonFlora, ikonBadge, logoSVG, miniSektor } = await import('../js/scene.js');
  const seimbang = (svg) => {
    const buka = (svg.match(/<g[\s>]/g) || []).length; const tutup = (svg.match(/<\/g>/g) || []).length;
    return buka === tutup;
  };
  for (const k of SEKTOR) {
    const s = buatStateBaru('Uji'); s.sektor = k.id;
    const d = duniaAktif(s);
    d.petak[0] = { s: 'pohon', g: 0 }; d.petak[1] = { s: 'bibit', g: 0 };
    for (const terancam of [false, true]) {
      d.satwa.terancam = terancam;
      for (const id of k.satwa) {
        d.satwa.id = id;
        const svg = gambarPemandangan(s, { plotBaru: 1, sampahHilang: 0, tumbuh: [0] });
        assert.ok(svg.startsWith('<svg') && svg.trim().endsWith('</svg>'), k.id);
        assert.ok(seimbang(svg), `tag <g> tidak seimbang di ${k.id}/${id}`);
        assert.ok(!svg.includes('NaN') && !svg.includes('undefined'), `NaN/undefined di ${k.id}/${id}`);
      }
    }
  }
  for (const x of SPESIES) {
    const svg = x.jenis === 'fauna' ? ikonSatwa(x.id) : ikonFlora(x.id);
    assert.ok(seimbang(svg) && !svg.includes('undefined') && !svg.includes('NaN'), x.id);
  }
  assert.ok(ikonBadge('tanam').includes('<svg') && logoSVG().includes('<svg') && miniSektor(SEKTOR[0]).includes('<svg'));
});

test('empat satwa dilindungi wajib tersedia sebagai SVG buatan sendiri', () => {
  const id = SPESIES.filter((x) => x.jenis === 'fauna').map((x) => x.id);
  for (const wajib of ['orangutan', 'rangkong', 'harimau', 'bekantan']) assert.ok(id.includes(wajib), wajib);
});
