// quiz.js - bank soal kuis edukasi dan pemilihan soal sesuai level.
// tingkat: 1 mudah, 2 sedang, 3 sulit. verifikasi: true = cek ulang sumber sebelum dilaporkan.

export const BANK_SOAL = [
  // ----- Flora -----
  { id: 'k01', kat: 'flora', tingkat: 1, tanya: 'Bunga terbesar di dunia yang tumbuh di hutan Sumatra adalah...',
    opsi: ['Rafflesia arnoldii', 'Mawar', 'Melati', 'Teratai'], benar: 0,
    fakta: 'Rafflesia adalah tumbuhan parasit tanpa daun, batang, dan akar sejati.' },
  { id: 'k02', kat: 'flora', tingkat: 1, tanya: 'Bagian tumbuhan yang menyerap air dari tanah adalah...',
    opsi: ['Daun', 'Akar', 'Bunga', 'Buah'], benar: 1,
    fakta: 'Akar menyerap air dan mineral, sekaligus menahan tanah agar tidak longsor.' },
  { id: 'k03', kat: 'flora', tingkat: 1, tanya: 'Proses tumbuhan membuat makanan dengan bantuan cahaya matahari disebut...',
    opsi: ['Respirasi', 'Fotosintesis', 'Evaporasi', 'Fermentasi'], benar: 1,
    fakta: 'Pada fotosintesis, tumbuhan menyerap karbon dioksida dan menghasilkan oksigen.' },
  { id: 'k04', kat: 'flora', tingkat: 1, tanya: 'Gas yang diserap pohon untuk fotosintesis adalah...',
    opsi: ['Oksigen', 'Nitrogen', 'Karbon dioksida', 'Helium'], benar: 2,
    fakta: 'Pohon menyerap karbon dioksida, sehingga membantu mengurangi gas rumah kaca.' },
  { id: 'k05', kat: 'flora', tingkat: 2, tanya: 'Mengapa menanam pohon membantu mengurangi pemanasan global?',
    opsi: ['Pohon menyerap karbon dioksida', 'Pohon menghasilkan panas', 'Pohon menghentikan hujan', 'Pohon menambah sampah'], benar: 0,
    fakta: 'Karbon dioksida yang diserap disimpan sebagai biomassa pada batang, daun, dan akar.' },
  { id: 'k06', kat: 'flora', tingkat: 2, tanya: 'Salah satu manfaat hutan mangrove di pesisir adalah...',
    opsi: ['Menambah banjir', 'Menahan abrasi dan gelombang', 'Mengeringkan laut', 'Mengurangi ikan'], benar: 1,
    fakta: 'Akar mangrove menahan lumpur dan meredam gelombang, serta menjadi tempat ikan bertelur.' },
  { id: 'k07', kat: 'flora', tingkat: 2, tanya: 'Bunga bangkai (Amorphophallus titanum) berasal dari pulau...',
    opsi: ['Sumatra', 'Bali', 'Madagaskar', 'Sulawesi'], benar: 0,
    fakta: 'Bunga bangkai berasal dari hutan hujan Sumatra dan dikenal karena baunya yang menyengat.', verifikasi: true },
  // ----- Fauna -----
  { id: 'k08', kat: 'fauna', tingkat: 1, tanya: 'Orangutan hidup secara alami di pulau...',
    opsi: ['Jawa dan Bali', 'Sumatra dan Kalimantan', 'Papua dan Maluku', 'Sulawesi dan Lombok'], benar: 1,
    fakta: 'Orangutan adalah kera besar yang hidup di hutan Sumatra dan Kalimantan.' },
  { id: 'k09', kat: 'fauna', tingkat: 1, tanya: 'Harimau sumatera hanya ditemukan di pulau...',
    opsi: ['Jawa', 'Kalimantan', 'Sumatra', 'Papua'], benar: 2,
    fakta: 'Namanya sesuai asalnya: harimau sumatera hanya hidup di Pulau Sumatra.', verifikasi: true },
  { id: 'k10', kat: 'fauna', tingkat: 1, tanya: 'Ciri khas bekantan jantan adalah...',
    opsi: ['Hidung besar', 'Ekor berduri', 'Belalai', 'Bulu biru'], benar: 0,
    fakta: 'Bekantan hidup di hutan rawa dan mangrove Kalimantan.' },
  { id: 'k11', kat: 'fauna', tingkat: 1, tanya: 'Burung cendrawasih banyak ditemukan di...',
    opsi: ['Papua', 'Sumatra', 'Jawa Barat', 'Bali'], benar: 0,
    fakta: 'Cendrawasih terkenal dengan bulu yang indah dan tarian jantannya.' },
  { id: 'k12', kat: 'fauna', tingkat: 2, tanya: 'Rangkong (enggang) berperan penting bagi hutan sebagai...',
    opsi: ['Penebang pohon', 'Penyebar biji', 'Penyedot air', 'Penyerap karbon'], benar: 1,
    fakta: 'Rangkong memakan buah dan menyebarkan bijinya ke tempat jauh sehingga hutan bisa tumbuh.' },
  { id: 'k13', kat: 'fauna', tingkat: 2, tanya: 'Mengapa satwa penyebar biji penting bagi hutan?',
    opsi: ['Membantu pohon baru tumbuh di tempat lain', 'Membuat tanah gersang', 'Mengurangi hujan', 'Menghabiskan buah'], benar: 0,
    fakta: 'Tanpa penyebar biji, banyak jenis pohon sulit berpindah dan meregenerasi hutan.' },
  { id: 'k14', kat: 'fauna', tingkat: 2, tanya: 'Perdagangan satwa liar ilegal berdampak pada...',
    opsi: ['Populasi satwa menurun', 'Hutan makin lebat', 'Air makin jernih', 'Tidak ada dampak'], benar: 0,
    fakta: 'Perburuan dan perdagangan ilegal adalah salah satu ancaman besar bagi satwa langka.' },
  { id: 'k15', kat: 'fauna', tingkat: 3, tanya: 'Satwa yang ditetapkan sebagai Satwa Langka Nasional dan identik dengan Pulau Jawa adalah...',
    opsi: ['Elang jawa', 'Beruang madu', 'Cendrawasih', 'Bekantan'], benar: 0,
    fakta: 'Elang jawa dijadikan satwa langka nasional; habitat hutannya terus menyempit.', verifikasi: true },
  { id: 'k16', kat: 'fauna', tingkat: 3, tanya: 'Spesies endemik adalah spesies yang...',
    opsi: ['Ada di seluruh dunia', 'Hanya ada di wilayah tertentu', 'Sudah punah', 'Hidup di laut saja'], benar: 1,
    fakta: 'Contoh endemik: harimau sumatera (Sumatra) dan owa jawa (Jawa).', verifikasi: true },
  // ----- Sampah -----
  { id: 'k17', kat: 'sampah', tingkat: 1, tanya: 'Singkatan 3R untuk mengurangi sampah adalah...',
    opsi: ['Reduce, Reuse, Recycle', 'Run, Rest, Repeat', 'Read, Write, Rest', 'Rain, River, Road'], benar: 0,
    fakta: 'Kurangi pemakaian, pakai ulang, dan daur ulang barang agar sampah berkurang.' },
  { id: 'k18', kat: 'sampah', tingkat: 1, tanya: 'Contoh sampah organik adalah...',
    opsi: ['Botol plastik', 'Kulit buah', 'Kaleng', 'Kantong kresek'], benar: 1,
    fakta: 'Sampah organik bisa diolah menjadi kompos untuk menyuburkan tanah.' },
  { id: 'k19', kat: 'sampah', tingkat: 2, tanya: 'Sampah plastik membutuhkan waktu untuk terurai selama...',
    opsi: ['Beberapa hari', 'Beberapa minggu', 'Puluhan hingga ratusan tahun', 'Satu jam'], benar: 2,
    fakta: 'Plastik sangat lama terurai sehingga mengurangi pemakaian sekali pakai itu penting.', verifikasi: true },
  { id: 'k20', kat: 'sampah', tingkat: 2, tanya: 'Mengapa sampah plastik berbahaya bagi satwa liar?',
    opsi: ['Bisa tertelan atau menjerat', 'Membuat satwa kenyang sehat', 'Menghangatkan sarang', 'Tidak berbahaya'], benar: 0,
    fakta: 'Satwa dapat salah mengira plastik sebagai makanan atau terjerat di dalamnya.' },
  { id: 'k21', kat: 'sampah', tingkat: 1, tanya: 'Tempat yang benar untuk membuang sampah adalah...',
    opsi: ['Sungai', 'Hutan', 'Tempat sampah', 'Jalan raya'], benar: 2,
    fakta: 'Sampah yang dibuang sembarangan bisa mencemari tanah dan air.' },
  // ----- SDG 15 -----
  { id: 'k22', kat: 'sdg15', tingkat: 1, tanya: 'SDG nomor 15 berfokus pada...',
    opsi: ['Ekosistem darat (Life on Land)', 'Air bersih', 'Pendidikan', 'Energi bersih'], benar: 0,
    fakta: 'SDG 15 mengajak kita melindungi, memulihkan, dan memanfaatkan ekosistem darat secara lestari.' },
  { id: 'k23', kat: 'sdg15', tingkat: 1, tanya: 'Berapa jumlah tujuan dalam SDGs (Tujuan Pembangunan Berkelanjutan)?',
    opsi: ['8', '12', '17', '25'], benar: 2,
    fakta: 'SDGs memiliki 17 tujuan yang disepakati dunia untuk tahun 2030.', verifikasi: true },
  { id: 'k24', kat: 'sdg15', tingkat: 2, tanya: 'Deforestasi adalah...',
    opsi: ['Penanaman hutan baru', 'Hilangnya hutan karena penebangan dan alih fungsi lahan', 'Pembersihan sungai', 'Penghijauan kota'], benar: 1,
    fakta: 'Deforestasi menghilangkan rumah satwa dan melepas karbon ke udara.' },
  { id: 'k25', kat: 'sdg15', tingkat: 2, tanya: 'Mengapa keanekaragaman hayati penting?',
    opsi: ['Menjaga keseimbangan ekosistem', 'Membuat hutan gelap', 'Menambah sampah', 'Mengurangi udara'], benar: 0,
    fakta: 'Setiap spesies punya peran; kehilangan satu spesies bisa mengganggu rantai makanan.' },
  { id: 'k26', kat: 'sdg15', tingkat: 3, tanya: 'Hari Hutan Internasional diperingati setiap tanggal...',
    opsi: ['21 Maret', '5 Juni', '22 Agustus', '10 November'], benar: 0,
    fakta: 'Hari Hutan Internasional jatuh pada 21 Maret.', verifikasi: true },
  { id: 'k27', kat: 'sdg15', tingkat: 3, tanya: 'Tindakan terbaik siswa untuk mendukung SDG 15 adalah...',
    opsi: ['Menanam pohon & tidak buang sampah sembarangan', 'Menebang pohon', 'Membeli satwa liar', 'Membakar lahan'], benar: 0,
    fakta: 'Aksi kecil yang konsisten, seperti menanam dan menjaga kebersihan, berdampak besar.' },
];

/** Tingkat soal maksimum yang boleh muncul pada level pemain. */
export function tingkatMaks(level) {
  if (level <= 2) return 1;
  if (level <= 5) return 2;
  return 3;
}

/** Acak urutan array (Fisher-Yates) memakai rng agar mudah dites. */
function acak(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pilih satu soal sesuai level dan hindari soal yang baru keluar.
 * Pilihan jawaban diacak; indeks benar disesuaikan.
 * @param {object} s state (memakai s.level dan s.kuisTerakhir)
 */
export function pilihSoal(s, rng = Math.random) {
  const maks = tingkatMaks(s.level);
  const baru = new Set(s.kuisTerakhir || []);
  let kandidat = BANK_SOAL.filter((q) => q.tingkat <= maks && !baru.has(q.id));
  if (kandidat.length === 0) kandidat = BANK_SOAL.filter((q) => q.tingkat <= maks); // cadangan
  // soal di tingkat tertinggi yang boleh diberi bobot ganda agar tantangan naik bersama level
  const berbobot = kandidat.flatMap((q) => (q.tingkat === maks ? [q, q] : [q]));
  const q = berbobot[Math.floor(rng() * berbobot.length)];
  const urutan = acak(q.opsi.map((teks, i) => ({ teks, benar: i === q.benar })), rng);
  return {
    id: q.id, kat: q.kat, tingkat: q.tingkat, tanya: q.tanya, fakta: q.fakta, verifikasi: !!q.verifikasi,
    opsi: urutan.map((o) => o.teks), benar: urutan.findIndex((o) => o.benar),
  };
}

/** Catat soal ke riwayat (maks 8 terakhir). */
export function catatSoal(s, id) {
  s.kuisTerakhir = [...(s.kuisTerakhir || []), id].slice(-8);
}
