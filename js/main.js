// main.js - titik masuk: muat progress, pasang penyimpanan otomatis, jalankan UI dan timer.
import { TIK_MS } from './config.js';
import { commit, dengarkan, setState } from './state.js';
import { muat, simpan } from './storage.js';
import { kirimSkor, mulaiCloud } from './cloud.js';
import { mulaiUI, tikDetik, tikWaktuNyata } from './ui.js';

// 1) Muat progress tersimpan (null bila belum ada / storage tidak tersedia)
setState(muat());

// 2) Simpan otomatis setiap ada perubahan state
dengarkan((s) => { if (s) simpan(s); });

// 3) Kirim skor ke awan (hanya bila Firebase aktif), dibatasi tiap 30 detik
let terakhirKirim = 0;
dengarkan((s) => {
  if (s && Date.now() - terakhirKirim > 30000) { terakhirKirim = Date.now(); kirimSkor(s); }
});

// 4) Jalankan UI dan timer
mulaiUI();
setInterval(tikDetik, 1000);
setInterval(tikWaktuNyata, TIK_MS);
mulaiCloud(); // opsional; diam-diam gagal bila Firebase belum dikonfigurasi

export { commit };
