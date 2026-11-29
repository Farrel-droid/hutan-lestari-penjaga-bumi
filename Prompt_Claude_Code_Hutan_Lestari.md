# Prompt Claude Code (VS Code) – Hutan Lestari: Penjaga Bumi

Cara pakai:
1. Buat folder proyek, taruh `hutan-lestari-prototype.html`, PDF soal Tugas 9, dan `Tugas9_Hutan_Lestari_Penjaga_Bumi.pdf`.
2. Jalankan `git init` lalu commit awal.
3. Buat file `CLAUDE.md` di folder itu, isi dengan **Bagian A**.
4. Kirim prompt **Bagian B** satu per satu. Setelah tiap langkah: jalankan game, cek hasilnya, lalu `git commit`.

---

## Bagian A – Isi file `CLAUDE.md`

```
# Proyek: Hutan Lestari: Penjaga Bumi (Tugas 9 Game Development, Univ. Esa Unggul)

## Konteks
Game edukasi SDG 15 (Life on Land) untuk siswa 12-18 tahun. Prototype web HTML5 + JavaScript + SVG.
Ini tugas kuliah kelompok: kode harus mudah dipahami mahasiswa, diberi komentar bahasa Indonesia
singkat, dan TIDAK memakai aset (gambar/audio) dari pihak lain. Semua aset dibuat sendiri
(SVG buatan sendiri, suara disintesis lewat Web Audio API).

## Aturan game (jangan diubah tanpa izin)
- XP aksi: Tanam 25, Bersihkan 15, Lindungi 40, Edukasi 20.
- Bonus Daily Quest: XP aksi x1,5 bila aksi sesuai quest; hadiah quest 100/80/120/90 XP.
- Kesehatan hutan: Tanam +2, Bersihkan +1,5, Lindungi +3, Edukasi +1; batas 0-100.
- Decay: jika hari tidak aktif >= 2, kesehatan turun hari_tidak_aktif x 1,5.
- XP naik level: butuh level x 300 XP, sisa XP terbawa.
- Badge: 8 di prototype (target rilis 24). Skenario: Octalysis + Points, Badges, Leaderboards.
- Core loop: Observe -> Act -> Learn -> Reward -> Progress.

## Aturan kerja
- Kerjakan SATU langkah per permintaan; jelaskan perubahan dalam bahasa Indonesia sederhana.
- Sebelum mengubah banyak file, tunjukkan rencana singkat dan tunggu persetujuan.
- Jangan menambah library/framework tanpa bertanya.
- Setelah selesai, jalankan game atau tes, laporkan hasil jujur (termasuk yang belum berfungsi).
- Jangan mengklaim sesuatu sudah selesai jika belum diuji.
```

---

## Bagian B – Prompt per langkah

### Langkah 0 – Pemahaman awal (aman, tidak mengubah file)
```
Baca hutan-lestari-prototype.html dan CLAUDE.md. Jangan ubah file apa pun.
Jelaskan: (1) struktur kode saat ini, (2) fungsi-fungsi utama dan alurnya,
(3) 5 kelemahan teknis terbesar, (4) rencana bertahap untuk memecah kode menjadi modul.
Gunakan bahasa Indonesia sederhana.
```

### Langkah 1 – Rapikan kode menjadi modul
```
Pecah hutan-lestari-prototype.html menjadi: index.html, css/style.css, dan modul JS di folder js/
(state.js, config.js untuk konstanta XP/health/badge/quest/kuis, actions.js, progression.js untuk XP-level-badge-quest,
scene.js untuk menggambar SVG, ui.js untuk layar dan navigasi, main.js).
Syarat: perilaku game harus IDENTIK dengan sebelumnya, semua konstanta aturan game dipindah ke config.js,
beri komentar bahasa Indonesia pada tiap fungsi. Gunakan ES modules (jelaskan cara menjalankannya dengan server lokal).
Setelah selesai, jalankan game dan buktikan alur: login, tanam, bersihkan, lindungi, kuis, reward, badge, leaderboard, profil masih berfungsi.
```

### Langkah 2 – Simpan progress (Local Storage)
```
Tambahkan penyimpanan progress ke localStorage: nama, level, xp, health, statistik, badge, quest, sektor, waktu terakhir main.
Muat otomatis saat game dibuka, simpan setiap perubahan, tambahkan tombol "Reset progress" yang meminta konfirmasi.
Hitung hari tidak aktif dari waktu terakhir main lalu terapkan rumus decay di CLAUDE.md saat game dibuka.
Bungkus semua akses storage dengan try/catch agar game tetap jalan jika storage tidak tersedia.
Tunjukkan cara mengujinya.
```

### Langkah 3 – Lengkapi layar yang ada di diagram navigasi
```
Diagram navigasi laporan memuat layar yang belum ada. Tambahkan:
Splash Screen (logo, 2 detik, lalu ke Login), Pause Menu di Gameplay (Lanjut / Pengaturan / Kembali ke Menu),
Detail Badge (ketuk badge: nama, syarat, status, tanggal terbuka), Klaim Hadiah Wilayah (aktif jika semua badge terbuka),
Edit Profil (ganti nama), Layar Daily Quest (progres, hadiah, sisa waktu reset),
dan Koleksi Spesies (flora & fauna endemik yang ditemukan, terkunci sampai ditemukan lewat aksi).
Pertahankan gaya visual yang ada. Setelah selesai, buat daftar perbedaan antara aplikasi dan diagram navigasi
supaya saya bisa memperbarui diagram.
```

### Langkah 4 – Tambah konten edukasi dan variasi
```
Tambahkan konten dengan sumber yang bisa saya cek:
1. Kuis jadi minimal 20 soal (flora, fauna, sampah, SDG 15), tiap soal punya fakta penjelasan singkat dan tingkat kesulitan,
   soal yang muncul menyesuaikan level pemain, dan tidak mengulang soal yang baru saja keluar.
2. Satwa dilindungi menjadi minimal 4 jenis (orangutan, rangkong, harimau sumatera, bekantan), digambar sebagai SVG buatan sendiri.
3. Setiap sektor punya tampilan berbeda (warna langit/tanah/jenis pohon) dan tingkat ancaman meningkat.
4. Badge dari 8 menjadi 24, semua syaratnya otomatis.
Tandai fakta yang perlu saya verifikasi, jangan mengarang data ilmiah.
```

### Langkah 5 – Audio orisinal
```
Tambahkan audio TANPA file dari pihak lain, memakai Web Audio API:
efek suara (tanam, bersihkan, lindungi, jawaban benar/salah, level up, badge, klik tombol)
dan musik latar hutan sederhana yang diulang (ambience + melodi pentatonik pendek).
Hormati tombol Suara & Musik di Pengaturan (simpan pilihan), mulai audio hanya setelah interaksi pertama pengguna,
dan beri kontrol volume. Jelaskan bagaimana tiap suara dibuat supaya saya bisa menjelaskan ke dosen.
```

### Langkah 6 – Animasi dan polesan UI
```
Tambahkan animasi ringan dengan CSS/SVG: bibit tumbuh jadi pohon, sampah menghilang saat dibersihkan,
orangutan melambai saat aman dan bergetar saat terancam, XP melayang naik, konfeti pada level up.
Pastikan tetap lancar di ponsel mid-range, ada pengaturan "kurangi animasi" (prefers-reduced-motion),
ukuran teks minimal 12px, dan kontras warna memenuhi WCAG AA.
```

### Langkah 7 – Pengujian otomatis dan keseimbangan game
```
Buat tes otomatis (tanpa framework berat, boleh Node.js bawaan) untuk logika inti:
perhitungan XP dan bonus quest, level up dengan sisa XP, batas kesehatan 0-100, decay hari tidak aktif, pembukaan badge,
dan penyimpanan/pemuatan progress. Jalankan dan laporkan hasilnya.
Lalu buat simulasi sederhana: pemain bermain 10 menit dengan pola aksi acak -> laporkan level yang dicapai,
apakah energi terlalu ketat atau longgar, dan usulkan perubahan angka (JANGAN ubah angka di CLAUDE.md tanpa persetujuan saya).
```

### Langkah 8 – Backend Firebase (leaderboard sungguhan)
```
Rancang dan implementasikan integrasi Firebase (Auth anonim + email, Firestore) untuk: profil pemain, simpan progress awan,
dan leaderboard Global/Sekolah. Gunakan konfigurasi dari file .env/config yang TIDAK di-commit.
Buat Firestore Security Rules agar pemain hanya bisa menulis data miliknya sendiri dan skor tidak bisa diubah sembarangan dari client
(jelaskan batasan: validasi penuh anti-cheat butuh Cloud Functions). Game harus tetap bisa dimainkan offline (Guest + localStorage).
Beri langkah setup di Firebase Console yang harus saya lakukan sendiri.
```

### Langkah 9 – Pengujian perangkat dan screenshot baru
```
Jalankan game lewat server lokal dan buat skrip Playwright yang memainkan alur lengkap lalu menyimpan screenshot tiap layar
(ukuran ponsel 390x844) ke folder screenshots/. Cek error di console, tampilan di lebar 360/390/430 px, dan mode landscape.
Buat laporan: apa yang lolos, apa yang bermasalah, apa yang belum bisa diuji (misalnya iOS Safari asli).
```

### Langkah 10 (opsional) – Port ke Unity jika dosen mewajibkan
```
Dosen mewajibkan engine game. Susun rencana memindahkan game ke Unity 2D (C#): struktur scene, script (ActionManager, XPSystem,
ForestHealthSystem, BadgeSystem, QuestSystem, SaveSystem), ScriptableObject untuk konfigurasi, dan UI Toolkit/uGUI.
Tulis skrip C# yang setara dengan logika di js/ (pakai config.js sebagai acuan angka), dan beri daftar langkah manual
yang harus saya kerjakan di Unity Editor (membuat scene, mengatur prefab, build Android/WebGL).
```

### Langkah Akhir – Sinkronkan laporan
```
Bandingkan aplikasi terbaru dengan isi laporan Tugas9_Hutan_Lestari_Penjaga_Bumi.pdf.
Buat daftar bagian laporan yang sudah tidak akurat (persentase kelengkapan FR-01 s.d. FR-14, diagram navigasi,
arsitektur aplikasi, jumlah badge, status audio/backend) dan teks pengganti yang jujur sesuai kondisi sebenarnya.
Jangan melebih-lebihkan: hanya klaim fitur yang sudah diuji berjalan.
```

---

## Tips agar hasilnya bagus
- Satu langkah, satu commit. Jika hasilnya buruk, `git restore` atau `git revert`.
- Selalu minta Claude Code menjelaskan kode yang dibuat, lalu coba jelaskan ulang dengan kata-katamu sendiri. Dosen bisa menanyakan kode ini.
- Tulis di laporan bagian mana yang dibantu AI jika dosen mensyaratkan keterbukaan penggunaan AI.
- Jangan masukkan kunci API/Firebase ke repositori publik.
