# Respiratory Tracking dari Gerak Bahu

**IF25-40305 — Sistem Teknologi Multimedia**  
**Nama:** Muharyan Syaifullah  
**NIM:** 123140045

- Aplikasi: [stm-respiratory-tracking.vercel.app](https://stm-respiratory-tracking.vercel.app)
- Video demo: [YouTube](https://youtu.be/8NwVuMgukqQ)
- Repository: [03_respiratory_tracking](https://github.com/MuharyanSyaifullah/stm-respiratory-tracking/tree/main/03_respiratory_tracking)

## Deskripsi

Aplikasi web ini memperkirakan laju napas dari gerakan bahu yang ditangkap webcam. Aplikasi menyediakan dua metode tracking, grafik sinyal, estimasi BPM, pengujian 60 detik, dan ekspor hasil ke CSV.

## Menjalankan dan menggunakan aplikasi

Untuk menjalankan secara lokal, buka terminal pada folder induk `03_respiratory_tracking`, lalu jalankan:

```powershell
python -m http.server 8000
```

Buka `http://localhost:8000/03_respiratory_tracking/`. Aplikasi memerlukan koneksi internet untuk memuat OpenCV.js dan MediaPipe.

1. Buka aplikasi dengan Chrome atau Edge, tekan **Mulai kamera**, lalu izinkan akses webcam.
2. Pilih metode A dan klik bahu kiri layar lalu bahu kanan layar pada area yang bertekstur. Metode B mendeteksi bahu secara otomatis.
3. Pilih sumber sinyal dan preprocessing, lalu tunggu sekitar 30 detik sampai estimasi tersedia.
4. Untuk pengujian, tekan **Mulai uji 60 detik** sambil menghitung napas manual. Setelah selesai, tekan **Ekspor CSV estimasi**.
5. Gunakan **Reset / kalibrasi** jika tracking hilang. Tekan **Stop** untuk menghentikan kamera.

## Rancangan pipeline

Diagram ini menunjukkan alur aplikasi. Metode A dan B menghasilkan koordinat bahu yang diproses dengan tahap sinyal yang sama.

```mermaid
flowchart TD
    CAM["Webcam"] --> METHOD{"Metode tracking"}

    METHOD --> A1["A: pilih dua ROI bahu"]
    A1 --> A2["Grayscale, blur opsional,<br/>fitur dan Lucas-Kanade"]
    A2 --> A3["Validasi titik dan posisi bahu"]

    METHOD --> B1["B: frame 320×240"]
    B1 --> B2["MediaPipe Pose di Web Worker"]
    B2 --> B3["Landmark bahu 11 dan 12<br/>validasi visibility"]

    A3 --> COORD["Koordinat kedua bahu"]
    B3 --> COORD
    COORD --> SIGNAL["Gerak vertikal relatif<br/>ke posisi awal"]
    SIGNAL --> NORM["Pilih satu/kedua bahu<br/>normalisasi dengan lebar awal*"]
    NORM --> RESAMPLE["Resampling 10 Hz"]
    RESAMPLE --> RAW["Sinyal mentah"]
    RESAMPLE --> PREP["Preprocessing terpilih"]
    RAW --> FFT["Analisis terpisah: sinyal mentah dan terpilih<br/>Jendela 30 detik, Hann, FFT 1024"]
    PREP --> FFT
    FFT --> BPM["Estimasi laju napas<br/>BPM mentah dan hasil preprocessing"]
```

`*` Mode piksel tidak dibagi lebar bahu. Sinyal positif menunjukkan bahu bergerak ke atas.

Tahapan singkat:

- **Kamera:** frame diminta pada resolusi ideal 480×360 dengan target 15 FPS. Pemrosesan video dibatasi oleh interval minimal 60 ms.
- **Tracking:** metode A memakai dua ROI yang dipilih manual, grayscale, blur opsional, dan Lucas-Kanade tanpa model pose. Metode B mengirim frame 320×240 ke MediaPipe Pose di Web Worker dan menggunakan landmark bahu 11 dan 12.
- **Ekstraksi sinyal:** posisi bahu yang lolos validasi diubah menjadi gerak vertikal relatif ke posisi awal. Sinyal dapat memakai bahu kiri, kanan, atau rata-rata keduanya.
- **Normalisasi:** nilai gerak dibagi jarak awal antartitik bahu, kecuali pada mode piksel.
- **Resampling dan preprocessing:** sampel berwaktu di-resample ke 10 Hz. Pilihannya adalah mentah, detrend, detrend dengan moving average, atau detrend dengan band-pass.
- **Estimasi:** sinyal mentah dan sinyal hasil preprocessing dianalisis terpisah pada jendela sekitar 30 detik dengan FFT 1024. Puncak dicari pada rentang 0,1–0,7 Hz dan estimasi diperbarui setiap 2 detik.

### Pertimbangan rancangan

Catatan berikut adalah draf teknis untuk ditinjau dan disesuaikan dengan keputusan serta hasil pengujian sendiri. Ini bukan klaim bahwa rancangan dibuat tanpa bantuan AI.

- **Tracking bahu:** Lucas-Kanade melacak pergeseran fitur antarframe tanpa model pose, sehingga menjadi jalur yang ringan untuk perubahan posisi kecil. MediaPipe Pose menjadi pembanding karena mendeteksi bahu secara otomatis.
- **Sumber sinyal:** bahu dapat bergerak mengikuti napas. Mode bawaan merata-ratakan perubahan vertikal kedua bahu; ini dimaksudkan untuk mengurangi pengaruh gerakan pada satu sisi tubuh.
- **Normalisasi:** perubahan dibagi lebar bahu awal agar skala sinyal tidak terlalu bergantung pada jarak pengguna ke kamera. Mode piksel tidak memakai normalisasi ini.
- **Pemrosesan sinyal:** resampling 10 Hz membuat jarak waktu sampel seragam. Detrending mengurangi pergeseran baseline; band-pass 0,1–0,7 Hz mengurangi komponen di luar rentang yang dipakai aplikasi.
- **Estimasi:** jendela 30 detik menyediakan beberapa siklus untuk analisis. FFT mencari frekuensi dominan, lalu frekuensi dikalikan 60 untuk menghasilkan BPM.
- **Beban pemrosesan:** target kamera 15 FPS dipakai setelah aplikasi sebelumnya mengalami lag dan browser tidak merespons. Loop video dibatasi minimal 60 ms, sementara inferensi Pose berjalan di Worker dan dibatasi maksimal 10 frame per detik.
- **Jika tahap dihilangkan:** tanpa normalisasi, jarak kamera dapat memengaruhi amplitudo; tanpa resampling, jarak sampel tidak seragam; tanpa detrending atau band-pass, drift dan gangguan dapat memengaruhi estimasi. Tanpa FFT, frekuensi dominan perlu dicari dengan metode lain.

Sebelum dikumpulkan, sesuaikan catatan ini dengan keputusan Anda: apakah mode kedua bahu dan normalisasi sesuai dengan hasil uji? Preprocessing mana yang benar-benar dipilih, dan pengamatan apa yang mendukung alasan tersebut?

## Parameter implementasi

| Bagian | Parameter |
|---|---|
| Kamera | Resolusi ideal 480×360, target 15 FPS; loop pemrosesan minimal 60 ms |
| Metode A | OpenCV.js, blur Gaussian 3×3 opsional, radius ROI 15–45 piksel, maksimal 18 fitur per ROI, jendela LK 15×15, level piramida 2; galat LK <35 dan forward-backward <1,8 piksel |
| Metode B | MediaPipe Pose Lite di Worker, CPU, frame 320×240, maksimal 10 inferensi/detik, landmark 11 dan 12; visibility minimal 0,65 dan ambang deteksi/tracking 0,5 |
| Sinyal | Perubahan vertikal relatif ke posisi awal; default gabungan kedua bahu dibagi lebar awal |
| Resampling | Interpolasi linier 10 Hz |
| Preprocessing | Mentah, detrend, detrend + moving average 5 sampel, atau detrend + high-pass 0,1 Hz dan low-pass 0,7 Hz |
| Estimasi | Jendela 30 detik, Hann, FFT 1024 dengan zero padding dan interpolasi puncak, rentang 6–42 BPM, pembaruan setiap 2 detik |
| Validasi | Lebar bahu minimal 45 piksel; jeda maksimum 0,6 detik untuk metode A dan 1 detik untuk B; RMS minimum 0,00015 (sinyal ternormalisasi) atau 0,05 (piksel); konsentrasi spektrum minimal 0,35 |

## Hasil pengujian

Enam CSV pada folder `data/` menggunakan preprocessing `band` dan sumber `both`. Rata-rata BPM setiap uji dihitung dari nilai CSV yang tersedia; sel kosong tidak dihitung sebagai nol. Referensi napas manual mengikuti urutan pengujian yang diberikan.

Nilai manual di bawah adalah perkiraan berdasarkan ingatan, belum merupakan referensi pengukuran yang terverifikasi. BPM aplikasi dan galat dihitung dengan presisi penuh, kemudian dibulatkan satu angka di belakang koma.

| Metode | Kondisi | CSV | Manual perkiraan (napas/menit) | BPM sebelum preprocessing | BPM setelah preprocessing | Galat sebelum (BPM) | Galat setelah (BPM) |
|---|---|---|---:|---:|---:|---:|---:|
| Lucas-Kanade | Pelan | [A1](data/uji-classic-band-1796309394727.csv) | 15 | 17,2 | 17,2 | 2,2 | 2,2 |
| Lucas-Kanade | Normal | [A2](data/uji-classic-band-1796309461185.csv) | 20 | 18,7 | 18,7 | 1,3 | 1,3 |
| Lucas-Kanade | Cepat | [A3](data/uji-classic-band-1796309523716.csv) | 30 | 28,9 | 28,3 | 1,1 | 1,7 |
| MediaPipe Pose | Pelan | [B1](data/uji-pose-band-1796309656344.csv) | 12 | 15,7 | 15,8 | 3,7 | 3,8 |
| MediaPipe Pose | Normal | [B2](data/uji-pose-band-1796309735564.csv) | 19 | 16,3 | 16,2 | 2,7 | 2,8 |
| MediaPipe Pose | Cepat | [B3](data/uji-pose-band-1796309797766.csv) | 26 | 23,2 | 22,3 | 2,8 | 3,7 |

Estimasi valid dihitung dari sel BPM yang tidak kosong:

| Metode | Sebelum preprocessing | Setelah preprocessing |
|---|---:|---:|
| Lucas-Kanade | 85/89 (95,5%) | 85/89 (95,5%) |
| MediaPipe Pose | 60/87 (69,0%) | 76/87 (87,4%) |
| Total | 145/176 (82,4%) | 161/176 (91,5%) |

Rata-rata seluruh estimasi valid adalah **19,9 BPM** sebelum preprocessing dan **19,5 BPM** setelah preprocessing. Galat absolut dihitung sebagai `|rata-rata BPM aplikasi - referensi manual|`. MAE adalah rata-rata tiga galat absolut untuk masing-masing metode.

| Metode | MAE sebelum preprocessing | MAE setelah preprocessing |
|---|---|---|
| Lucas-Kanade | 1,5 BPM | 1,7 BPM |
| MediaPipe Pose | 3,1 BPM | 3,5 BPM |

Dengan referensi manual perkiraan ini, Lucas-Kanade memiliki galat sementara dan ketersediaan estimasi lebih baik daripada MediaPipe Pose. Pose kehilangan estimasi lebih banyak, terutama pada kondisi napas cepat. Persentase estimasi valid menunjukkan ketersediaan hasil, bukan akurasi absolut. Galat dan MAE masih sementara karena referensi manual belum diverifikasi.

## Screenshot pengujian

Gambar berikut adalah screenshot asli dari aplikasi. Gambar tidak dibuat ulang dari data CSV.

| Uji | Screenshot |
|---|---|
| A1 — Lucas-Kanade | ![Screenshot asli uji A1](img/classic_band_1.png) |
| A2 — Lucas-Kanade | ![Screenshot asli uji A2](img/classic_band_2.png) |
| A3 — Lucas-Kanade | ![Screenshot asli uji A3](img/classic_band_3.png) |
| B1 — MediaPipe Pose | ![Screenshot asli uji B1](img/pose_band_1.png) |
| B2 — MediaPipe Pose | ![Screenshot asli uji B2](img/pose_band_2.png) |
| B3 — MediaPipe Pose | ![Screenshot asli uji B3](img/pose_band_3.png) |

## Kesimpulan dan keterbatasan

Pada pengujian ini, Lucas-Kanade memiliki MAE sementara lebih rendah daripada MediaPipe Pose: 1,5 BPM sebelum filter dan 1,7 BPM setelah filter, dibandingkan 3,1 BPM dan 3,5 BPM pada Pose. Ketersediaan estimasi setelah preprocessing juga lebih tinggi pada Lucas-Kanade (95,5%) dibanding Pose (87,4%). Hasil ini belum memvalidasi akurasi karena referensi manual masih perkiraan.

Pada screenshot, detrending dan band-pass membuat bentuk sinyal tampak lebih terpusat dan halus. Preprocessing juga meningkatkan ketersediaan estimasi MediaPipe Pose dari 69,0% menjadi 87,4%. Namun, preprocessing tidak selalu menurunkan galat BPM; MAE setelah filter justru lebih tinggi pada kedua metode di data ini.

Gerakan tubuh, pencahayaan, tekstur pakaian, atau bahu yang tertutup dapat mengganggu tracking. Jendela estimasi 30 detik membuat perubahan laju tidak langsung terlihat. Aplikasi dibatasi pada rentang 6–42 napas per menit dan bukan alat diagnosis. Koneksi internet diperlukan untuk memuat library dan model.

Webcam diminta dengan target 15 FPS dan loop pemrosesan video dibatasi minimal 60 ms. MediaPipe dijalankan di Web Worker dan pengiriman frame dibatasi maksimal 10 kali per detik. Pembatasan ini mengurangi beban kerja per detik dan menjaga inferensi Pose agar tidak memblokir antarmuka. Target FPS adalah optimasi beban, bukan klaim akurasi dan belum dibandingkan lewat eksperimen terkontrol.

## Privasi dan penggunaan AI

Frame webcam diproses di browser dan tidak diunggah atau direkam oleh aplikasi. Library dan model dimuat dari sumber publik. CSV berisi waktu relatif dan estimasi, bukan video.

AI digunakan untuk konsultasi pipeline, membantu penulisan kode, debugging, optimasi performa, pengolahan CSV, dan penyusunan dokumentasi. Keputusan rancangan akhir, pengujian, referensi hitungan manual, dan interpretasi hasil tetap menjadi tanggung jawab mahasiswa.
