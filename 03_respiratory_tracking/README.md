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

Diagram berikut menggambarkan urutan yang dijalankan aplikasi. Kotak metode A dan B adalah dua jalur tracking yang menghasilkan koordinat bahu untuk tahap pengolahan sinyal yang sama.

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

- **Tracking:** metode A melacak fitur pada dua ROI yang dipilih manual. Metode B mendeteksi landmark bahu menggunakan MediaPipe di Web Worker.
- **Ekstraksi sinyal:** perubahan vertikal bahu dihitung relatif terhadap posisi awal. Sumbernya dapat berupa bahu kiri, kanan, atau gabungan keduanya.
- **Preprocessing:** pilihan yang tersedia adalah mentah, detrend, detrend dengan moving average, atau detrend dengan band-pass.
- **Estimasi:** sinyal dianalisis pada rentang 0,1–0,7 Hz. Aplikasi memperbarui estimasi setiap dua detik dan menampilkan nilai mentah serta nilai setelah preprocessing.

Alasan rancangan dan evaluasi pilihan pipeline perlu dilengkapi sendiri:

- Alasan memilih metode tracking dan titik bahu: **[isi berdasarkan pemahaman dan pengujian]**
- Alasan memilih sumber sinyal dan normalisasi: **[isi]**
- Alasan memilih preprocessing dan jendela estimasi: **[isi]**
- Dampak jika salah satu tahap dihilangkan: **[isi berdasarkan pengamatan]**
- Diagram pipeline final sesuai keputusan sendiri, bila berbeda dari implementasi: **[lengkapi]**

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

Enam CSV pada folder `data/` menggunakan preprocessing `band` dan sumber `both`. Rata-rata dihitung dari nilai yang tersedia; sel kosong tidak dihitung sebagai nol. CSV tidak menyimpan hitungan napas manual maupun label kondisi pengujian.

| Metode | CSV | Rata-rata mentah (BPM) | Rata-rata setelah preprocessing (BPM) | Valid mentah | Valid setelah preprocessing |
|---|---|---:|---:|---:|---:|
| Lucas-Kanade | [A1](data/uji-classic-band-1796309394727.csv) | 17,2 | 17,2 | 28/29 (96,6%) | 28/29 (96,6%) |
| Lucas-Kanade | [A2](data/uji-classic-band-1796309461185.csv) | 18,7 | 18,7 | 29/30 (96,7%) | 30/30 (100,0%) |
| Lucas-Kanade | [A3](data/uji-classic-band-1796309523716.csv) | 28,9 | 28,3 | 28/30 (93,3%) | 27/30 (90,0%) |
| MediaPipe Pose | [B1](data/uji-pose-band-1796309656344.csv) | 15,7 | 15,8 | 28/29 (96,6%) | 29/29 (100,0%) |
| MediaPipe Pose | [B2](data/uji-pose-band-1796309735564.csv) | 16,3 | 16,2 | 19/29 (65,5%) | 28/29 (96,6%) |
| MediaPipe Pose | [B3](data/uji-pose-band-1796309797766.csv) | 23,2 | 22,3 | 13/29 (44,8%) | 19/29 (65,5%) |

Secara keseluruhan, estimasi mentah valid **145/176 (82,4%)** dengan rata-rata **19,9 BPM**. Setelah preprocessing, estimasi valid **161/176 (91,5%)** dengan rata-rata **19,5 BPM**. Pada data ini, jumlah estimasi valid metode Lucas-Kanade tetap 85/89 (95,5%), sedangkan MediaPipe Pose meningkat dari 60/87 (69,0%) menjadi 76/87 (87,4%).

Perbandingan tersebut menunjukkan ketersediaan estimasi, bukan akurasi. Hitungan napas manual belum tersedia, sehingga galat dan MAE tidak dapat dihitung. Kondisi tiap CSV juga perlu dicocokkan dengan catatan pengujian sebelum diberi label seperti pelan, normal, atau cepat.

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

Pada enam CSV ini, preprocessing meningkatkan proporsi estimasi valid secara keseluruhan dari 82,4% menjadi 91,5%, terutama pada metode MediaPipe Pose. Namun, data belum cukup untuk menyimpulkan metode atau preprocessing mana yang lebih akurat karena tidak ada hitungan napas manual sebagai pembanding.

Gerakan tubuh, pencahayaan, tekstur pakaian, atau bahu yang tertutup dapat mengganggu tracking. Jendela estimasi 30 detik membuat perubahan laju tidak langsung terlihat. Aplikasi dibatasi pada rentang 6–42 napas per menit dan bukan alat diagnosis. Koneksi internet diperlukan untuk memuat library dan model.

## Privasi dan penggunaan AI

Frame webcam diproses di browser dan tidak diunggah atau direkam oleh aplikasi. Library dan model dimuat dari sumber publik. CSV berisi waktu relatif dan estimasi, bukan video.

AI digunakan untuk membantu meninjau implementasi, menghitung ringkasan CSV, dan menyusun dokumentasi ini. Jika AI juga membantu penulisan source code, bagian yang dibantu perlu disebutkan sesuai penggunaan sebenarnya. Keputusan rancangan, alasan pemilihan pipeline, hitungan napas manual, dan interpretasi hasil perlu ditentukan atau dilengkapi oleh mahasiswa.
