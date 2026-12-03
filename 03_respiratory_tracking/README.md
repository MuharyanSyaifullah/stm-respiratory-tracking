# Respiratory Tracking dari Gerak Bahu

IF25-40305 — Sistem Teknologi Multimedia, Tugas 3 (Individu)

- Nama / NIM: [isi sendiri]
- URL aplikasi: [isi setelah GitHub Pages aktif]
- Video demo: [isi URL video yang dapat diakses tanpa login]

## Cara menjalankan

Buka URL aplikasi dengan Chrome/Edge, klik Mulai kamera, lalu izinkan webcam. Duduk sekitar 0,7–1,2 m di depan kamera, kedua bahu terlihat, pencahayaan cukup. Metode A memerlukan klik bahu kiri layar lalu bahu kanan layar pada area bertekstur. Metode B mendeteksi bahu otomatis. Tunggu 30 detik data valid. Ubah metode dari menu dan tunggu data baru. Reset jika tracking meleset. Untuk uji lokal dari folder induk: `python -m http.server 8000`, lalu buka `http://localhost:8000/03_respiratory_tracking/`.

## Rancangan Pipeline (wajib ditulis sendiri oleh mahasiswa)

**Bagian ini sengaja belum menjadi rancangan final.** Aplikasi menyediakan beberapa kandidat. Pilih dan jelaskan sendiri keputusan akhir berdasarkan pengamatan dan pengujianmu, bukan sekadar menyalin rekomendasi AI. Gambar diagram sendiri mulai dari webcam sampai estimasi laju napas. Jelaskan juga apa akibatnya bila satu tahap dihilangkan.

- ROI / titik yang dipilih dan alasannya: [isi]
- Metode A, pilihan blur, pelacakan titik dan penanganan titik hilang: [isi]
- Metode B, landmark dan validasi: [isi]
- Cara mengubah koordinat menjadi satu sinyal, dan referensi lebar bahu: [isi]
- Urutan preprocessing dan alasan memilihnya: [isi]
- Cara estimasi laju dan alasan pemilihan jendela: [isi]
- Diagram pipeline: [tambahkan gambar sendiri di img/]

### Parameter kandidat dalam kode (bukan hasil optimasi)

| Parameter | Implementasi awal |
|---|---|
| Kamera | Permintaan 480×360, 15 FPS (ideal); frame dipetakan ke 480×360, pemrosesan dibatasi sekitar 16 FPS |
| Klasik | OpenCV.js Lucas-Kanade, ROI manual dua bahu, grayscale, blur 3×3 opsional, maks. 18 fitur per ROI, jendela LK 15×15, level piramida 2, median perpindahan fitur, pengecekan forward-backward |
| Pose | MediaPipe Pose Lite, titik 11 dan 12, visibility ≥ 0,65 |
| Sinyal | Pilihan satu atau dua bahu, piksel atau dibagi lebar bahu awal; arah positif saat bahu naik |
| Resampling | Interpolasi linier 10 Hz |
| Preprocessing | Mentah, detrend linier, detrend + moving average 5 sampel, detrend + high-pass 0,1 Hz dan low-pass 0,7 Hz (biquad maju-mundur) |
| Estimasi | FFT 1024 titik (zero padding, Hann, interpolasi puncak); 30 detik, rentang pencarian 6–42 napas/menit, pembaruan 2 detik |
| Kontrol kualitas | Jeda data >0,6 s mengulang jendela; sinyal terlalu lemah / tidak terpusat ditolak; konsentrasi spektrum bukan nilai akurasi |

## Uji mandiri

Hitung napas manual selama 60 detik setelah estimasi stabil. Tekan tombol Mulai uji 60 detik pada saat mulai menghitung. Catat rata-rata estimasi aplikasi dan ekspor CSV. Ulangi dengan kedua metode, kondisi pelan, normal dan lebih cepat yang tetap nyaman. Catat jumlah estimasi valid; ulangi uji apabila banyak estimasi hilang. Galat absolut = |estimasi rata-rata − hitungan manual|; MAE = rata-rata galat absolut per kelompok uji. Jangan mengisi angka rekaan.

| Metode | Kondisi | Manual | FFT mentah (rata-rata CSV) | FFT setelah preprocessing (rata-rata CSV) | Galat mentah | Galat setelah | Valid/total |
|---|---|---:|---:|---:|---:|---:|---|
| A | Pelan | | | | | | |
| A | Normal | | | | | | |
| A | Cepat | | | | | | |
| B | Pelan | | | | | | |
| B | Normal | | | | | | |
| B | Cepat | | | | | | |

### Perbandingan preprocessing dan ketahanan

Uji tambahan dengan beberapa pilihan preprocessing, ROI/sumber sinyal, dan blur pada kondisi yang sebanding. Catat pengaruh perubahan cahaya dan gerakan kecil. FFT mentah tetap menggunakan resampling dan Hann; perbedaan yang dibandingkan adalah tahap pembersihan sinyal.

| Metode dan konfigurasi | Kondisi | Manual | Estimasi | Galat | Catatan |
|---|---|---:|---:|---:|---|
| [isi] | | | | | |

### Grafik dan tangkapan layar

Simpan grafik aktual dari aplikasi (misalnya screenshot setelah 30 detik) di `img/`. Hindari menampilkan wajah bila tidak diperlukan. Sisipkan tautan gambar relatif di sini. [isi]

## Kesimpulan (isi berdasarkan hasil uji)

- Metode terbaik: [isi dan jelaskan hasil MAE, stabilitas, kemudahan kalibrasi]
- Preprocessing terbaik: [isi dan jelaskan perbandingan galat]
- Keterbatasan yang diamati: [isi]

Keterbatasan teknis awal: gerakan tubuh dapat menyerupai napas, optical flow bisa mengalami drift dan perlu kalibrasi ulang, landmark pose dapat bergetar, napas di luar rentang pencarian tidak terukur dengan baik, jendela 30 detik membuat respons terhadap perubahan laju tidak instan. Zero padding memperhalus grid FFT, bukan meningkatkan resolusi fisik jendela. Bukan perangkat diagnosis.

## Privasi dan bantuan AI

Aplikasi memproses frame kamera di browser. Tidak mengirim, menyimpan atau merekam video. Library OpenCV.js, MediaPipe dan model pose dimuat dari CDN/server publik. CSV berisi waktu relatif dan estimasi laju, bukan frame video.

AI membantu menghasilkan kode, antarmuka, integrasi tracking, fungsi DSP, format pencatatan, dan mengusulkan kandidat pipeline. Mahasiswa wajib menuliskan keputusan arsitektur sendiri setelah mengevaluasi kandidat, menguji aplikasi, dan menyusun kesimpulan nyata. [tambahkan keterangan bantuan sesuai penggunaan aktual]

Referensi API: https://docs.opencv.org/4.x/ ; https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker ; https://docs.github.com/en/pages
