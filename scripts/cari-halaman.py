# cari-halaman.py - mencari nomor halaman (mulai 1) tempat tiap judul bab muncul pertama kali.
# Dipakai oleh bangun-laporan untuk mengisi nomor halaman pada Daftar Isi. Pakai: python cari-halaman.py laporan.pdf judul.json
import json
import sys

import fitz  # PyMuPDF

pdf, berkas = sys.argv[1], sys.argv[2]
judul = json.load(open(berkas, encoding="utf-8"))
d = fitz.open(pdf)
teks = ["".join(h.get_text().split()).lower() for h in d]  # buang spasi/baris agar pencocokan tahan pemenggalan
hasil = {}
for j in judul:
    kunci = "".join(j.split()).lower()
    hasil[j] = next((i + 1 for i in range(2, len(d)) if kunci in teks[i]), None)  # lewati sampul & daftar isi
print(json.dumps({"halaman": len(d), "peta": hasil}, ensure_ascii=False))
