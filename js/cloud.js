// cloud.js - lapisan peringkat & (opsional) Firebase.
// Game TETAP bisa dimainkan offline: bila js/firebase-config.js tidak ada / kosong,
// semua fungsi di sini jatuh ke mode offline (data contoh + localStorage).
// File js/firebase-config.js TIDAK di-commit (lihat .gitignore & FIREBASE_SETUP.md).
import { PERINGKAT_CONTOH } from './config.js';

let layanan = null;   // {auth, db, fs} setelah Firebase siap
let uid = null;
export const cloudAktif = () => !!layanan && !!uid;

/** Coba inisialisasi Firebase. Mengembalikan true bila berhasil, false (tanpa error) bila tidak. */
export async function mulaiCloud() {
  try {
    // Hanya dicoba bila <meta name="hl-cloud" content="on"> di index.html (hindari 404 di mode offline)
    const meta = typeof document !== 'undefined' && document.querySelector('meta[name="hl-cloud"]');
    if (!meta || meta.content !== 'on') return false;
    const modul = await import('./firebase-config.js'); // gagal bila file tidak ada
    const cfg = modul.firebaseConfig;
    if (!cfg || !cfg.apiKey || String(cfg.apiKey).startsWith('ISI_')) return false;
    const v = '10.12.2';
    const base = `https://www.gstatic.com/firebasejs/${v}`;
    const [app, auth, fs] = await Promise.all([
      import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`),
    ]);
    const a = app.initializeApp(cfg);
    const authInst = auth.getAuth(a);
    const cred = await auth.signInAnonymously(authInst);
    uid = cred.user.uid;
    layanan = { auth: authInst, authMod: auth, db: fs.getFirestore(a), fs };
    return true;
  } catch {
    layanan = null; uid = null;
    return false;
  }
}

/** Daftar peringkat. tipe: 'global' | 'sekolah'. Fallback ke data contoh bila cloud tidak aktif. */
export async function ambilPeringkat(tipe, s) {
  if (cloudAktif()) {
    try {
      const { db, fs } = layanan;
      let q = fs.query(fs.collection(db, 'pemain'), fs.orderBy('totalXp', 'desc'), fs.limit(20));
      if (tipe === 'sekolah' && s.sekolah) {
        q = fs.query(fs.collection(db, 'pemain'), fs.where('sekolah', '==', s.sekolah), fs.orderBy('totalXp', 'desc'), fs.limit(20));
      }
      const snap = await fs.getDocs(q);
      const daftar = snap.docs.map((d) => ({ nama: d.data().nama, skor: d.data().totalXp, saya: d.id === uid }));
      return { daftar, sumber: 'online' };
    } catch { /* jatuh ke offline */ }
  }
  const contoh = PERINGKAT_CONTOH[tipe] || [];
  const daftar = [...contoh.map((x) => ({ ...x, saya: false })), { nama: s.nama, skor: s.totalXp, saya: true }];
  return { daftar, sumber: 'offline' };
}

/** Kirim profil & skor ke Firestore (best effort; tidak melempar error). */
export async function kirimSkor(s) {
  if (!cloudAktif()) return false;
  try {
    const { db, fs } = layanan;
    await fs.setDoc(fs.doc(db, 'pemain', uid), {
      nama: s.nama, sekolah: s.sekolah || '', level: s.level, totalXp: Math.round(s.totalXp), diperbarui: fs.serverTimestamp(),
    }, { merge: true });
    return true;
  } catch { return false; }
}

/** Simpan progress lengkap ke awan (dokumen pribadi pemain). */
export async function simpanProgressAwan(s) {
  if (!cloudAktif()) return false;
  try {
    const { db, fs } = layanan;
    await fs.setDoc(fs.doc(db, 'progress', uid), { data: JSON.stringify(s), diperbarui: fs.serverTimestamp() });
    return true;
  } catch { return false; }
}
