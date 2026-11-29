// storage.js - simpan/muat progress ke localStorage.
// Semua akses dibungkus try/catch: bila storage tidak tersedia (mode privat, penuh, diblokir),
// game tetap jalan tanpa penyimpanan.
import { KUNCI_SIMPAN } from './config.js';
import { pulihkanState } from './state.js';

let storageBisa = true; // jadi false jika pernah gagal, agar UI bisa memberi tahu

export const penyimpananAktif = () => storageBisa;

/** Ambil objek storage (dicari saat dipanggil agar mudah diganti saat tes). */
function ambilStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

/** Simpan state. Mengembalikan true bila berhasil. */
export function simpan(state, kunci = KUNCI_SIMPAN) {
  try {
    const st = ambilStorage();
    if (!st) throw new Error('storage tidak ada');
    st.setItem(kunci, JSON.stringify(state));
    storageBisa = true;
    return true;
  } catch {
    storageBisa = false;
    return false;
  }
}

/** Muat state tersimpan; null bila belum ada / rusak / storage tidak tersedia. */
export function muat(kunci = KUNCI_SIMPAN, now = Date.now()) {
  try {
    const st = ambilStorage();
    if (!st) throw new Error('storage tidak ada');
    const mentah = st.getItem(kunci);
    if (!mentah) return null;
    return pulihkanState(JSON.parse(mentah), now);
  } catch {
    return null;
  }
}

/** Hapus progress tersimpan. */
export function hapus(kunci = KUNCI_SIMPAN) {
  try {
    const st = ambilStorage();
    if (st) st.removeItem(kunci);
    return true;
  } catch {
    return false;
  }
}
