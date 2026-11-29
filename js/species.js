// species.js - data spesies flora & fauna untuk Koleksi Spesies.
// verifikasi: true = fakta perlu dicek ulang ke sumber resmi sebelum masuk laporan
// (lihat FAKTA_VERIFIKASI.md). Fakta sengaja ditulis umum agar tidak mengarang angka.

export const SPESIES = [
  // ---- Fauna ----
  { id: 'harimau', jenis: 'fauna', nama: 'Harimau Sumatera', ilmiah: 'Panthera tigris sumatrae', asal: 'Sumatra',
    fakta: 'Subspesies harimau yang hanya hidup di Pulau Sumatra dan berstatus sangat terancam punah (IUCN).', verifikasi: true },
  { id: 'orangutan', jenis: 'fauna', nama: 'Orangutan', ilmiah: 'Pongo spp.', asal: 'Sumatra & Kalimantan',
    fakta: 'Kera besar yang hidup di hutan Sumatra dan Kalimantan; ia menyebarkan biji lewat buah yang dimakannya.', verifikasi: false },
  { id: 'bekantan', jenis: 'fauna', nama: 'Bekantan', ilmiah: 'Nasalis larvatus', asal: 'Kalimantan',
    fakta: 'Monyet berhidung besar (khas jantan) yang hidup di hutan rawa dan mangrove Pulau Kalimantan.', verifikasi: true },
  { id: 'rangkong', jenis: 'fauna', nama: 'Rangkong (Enggang)', ilmiah: 'Bucerotidae', asal: 'Kalimantan',
    fakta: 'Burung berparuh besar dengan tonjolan di atas paruh; ia membantu menyebarkan biji pohon hutan.', verifikasi: false },
  { id: 'owa-jawa', jenis: 'fauna', nama: 'Owa Jawa', ilmiah: 'Hylobates moloch', asal: 'Jawa',
    fakta: 'Primata yang hidup di pepohonan hutan Pulau Jawa dan berayun dari dahan ke dahan.', verifikasi: true },
  { id: 'elang-jawa', jenis: 'fauna', nama: 'Elang Jawa', ilmiah: 'Nisaetus bartelsi', asal: 'Jawa',
    fakta: 'Burung pemangsa langka yang identik dengan Pulau Jawa dan dijadikan satwa langka nasional.', verifikasi: true },
  { id: 'cendrawasih', jenis: 'fauna', nama: 'Cendrawasih', ilmiah: 'Paradisaeidae', asal: 'Papua',
    fakta: 'Burung berbulu indah yang jantannya menari untuk menarik betina; banyak jenisnya ada di Papua.', verifikasi: false },
  { id: 'kasuari', jenis: 'fauna', nama: 'Kasuari', ilmiah: 'Casuarius spp.', asal: 'Papua',
    fakta: 'Burung besar yang tidak bisa terbang, bertubuh tinggi, dan berkelana di hutan Papua.', verifikasi: false },
  // ---- Flora ----
  { id: 'rafflesia', jenis: 'flora', nama: 'Rafflesia', ilmiah: 'Rafflesia arnoldii', asal: 'Sumatra',
    fakta: 'Tumbuhan parasit tanpa daun, batang, dan akar sejati; bunganya termasuk yang terbesar di dunia.', verifikasi: false },
  { id: 'bunga-bangkai', jenis: 'flora', nama: 'Bunga Bangkai', ilmiah: 'Amorphophallus titanum', asal: 'Sumatra',
    fakta: 'Bunga majemuk raksasa asal Sumatra yang mengeluarkan bau menyengat untuk memikat serangga penyerbuk.', verifikasi: true },
  { id: 'anggrek-hitam', jenis: 'flora', nama: 'Anggrek Hitam', ilmiah: 'Coelogyne pandurata', asal: 'Kalimantan',
    fakta: 'Anggrek khas Kalimantan dengan bagian bunga berwarna gelap pada labelumnya.', verifikasi: true },
  { id: 'meranti', jenis: 'flora', nama: 'Meranti', ilmiah: 'Shorea spp.', asal: 'Kalimantan',
    fakta: 'Pohon tinggi penyusun hutan dataran rendah Asia Tenggara yang kayunya banyak ditebang.', verifikasi: false },
  { id: 'edelweis', jenis: 'flora', nama: 'Edelweis Jawa', ilmiah: 'Anaphalis javanica', asal: 'Jawa',
    fakta: 'Bunga abadi pegunungan yang dilindungi; jangan dipetik agar tetap lestari.', verifikasi: true },
  { id: 'rasamala', jenis: 'flora', nama: 'Rasamala', ilmiah: 'Altingia excelsa', asal: 'Jawa',
    fakta: 'Pohon besar hutan pegunungan Jawa Barat yang menjaga tanah dan cadangan air.', verifikasi: true },
  { id: 'matoa', jenis: 'flora', nama: 'Matoa', ilmiah: 'Pometia pinnata', asal: 'Papua',
    fakta: 'Pohon buah khas Papua yang buahnya dimakan manusia dan satwa.', verifikasi: true },
  { id: 'sagu', jenis: 'flora', nama: 'Sagu', ilmiah: 'Metroxylon sagu', asal: 'Papua',
    fakta: 'Palem penghasil pati yang menjadi makanan pokok sebagian masyarakat Papua dan Maluku.', verifikasi: false },
];

/** Cari spesies berdasarkan id. */
export function cariSpesies(id) {
  return SPESIES.find((s) => s.id === id) || null;
}
