# Setup Firebase (opsional)

Game berjalan penuh tanpa Firebase (mode Guest + localStorage). Firebase hanya menambah peringkat sungguhan dan skor tersimpan online.
**Status kode: ditulis tetapi BELUM diuji dengan proyek Firebase sungguhan.**

## Yang harus Anda lakukan sendiri
1. Buka https://console.firebase.google.com → **Add project**.
2. **Build → Authentication → Sign-in method**: aktifkan **Anonymous** (yang dipakai kode saat ini). Email/password belum diimplementasikan di UI.
3. **Build → Firestore Database → Create database** (mode produksi, pilih region terdekat).
4. Tab **Rules**: tempel isi `firestore.rules` lalu **Publish**.
5. **Project settings → Your apps → Web (</>)**: daftarkan aplikasi, salin objek `firebaseConfig`.
6. Salin `js/firebase-config.example.js` menjadi `js/firebase-config.js`, isi dengan konfigurasi tadi. File ini masuk `.gitignore`.
6b. Di `index.html` ubah `<meta name="hl-cloud" content="off">` menjadi `content="on"`.
7. **Authentication → Settings → Authorized domains**: tambahkan domain tempat game di-host (localhost sudah ada).
8. Firestore membutuhkan indeks komposit untuk peringkat sekolah (`sekolah` + `totalXp` menurun). Bila konsol menampilkan tautan pembuatan indeks saat pertama kali dibuka, klik tautan itu.

## Batasan keamanan (jujur)
- Rules memastikan pemain hanya menulis dokumennya sendiri, skor tidak boleh turun, dan lonjakan per tulis dibatasi 5000 XP.
- Namun client tetap bisa mengirim angka XP palsu dalam batas itu. **Anti-cheat penuh butuh Cloud Functions** yang menghitung skor di server dari log aksi.
- Kunci Firebase web memang terlihat di client; keamanan bergantung pada Rules, bukan pada menyembunyikan kunci. Tetap jangan commit ke repositori publik.
