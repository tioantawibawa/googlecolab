# Tipu-tipu Detector

Prototipe riset multimodal yang berjalan sepenuhnya di browser: satu file `index.html`, tanpa server.

**Penting:** alat ini tidak menentukan apakah seseorang berbohong. Angkanya hanya menggambarkan sinyal wajah/suara dan kecocokan teks. Jangan dipakai untuk keputusan kredit, rekrutmen atau investigasi.

## Cara pakai

1. **Rekam:** centang izin, lalu mulai webcam atau pilih file video/audio (maks. 100 MB, 5 menit).
2. **Hasil pengukuran:** cakupan wajah, gerak wajah (MediaPipe Face Landmarker), nada dan volume suara per jendela waktu.
3. **Transkrip:** ubah suara jadi teks dengan Whisper Tiny, lalu perbaiki secara manual.
4. **Cek pernyataan:**
   - A. cek cepat terhadap satu fakta (NLI mDeBERTa multibahasa);
   - B. cek otomatis terhadap dokumen (PDF/DOCX/XLSX/TXT/CSV), Wikipedia dan ucapan sebelumnya, opsional dengan pencarian semantik E5.
5. **Ringkasan:** persentase pernyataan yang perlu dicek ulang dan cakupan pemeriksaan, bisa diunduh sebagai CSV.

## Privasi

- Rekaman dan dokumen diproses di browser dan tidak diunggah.
- Model dan library diunduh dari CDN (jsDelivr, Hugging Face, Google Storage, SheetJS).
- Ke Wikipedia hanya dikirim kata kunci yang Anda tulis, dan hanya setelah Anda centang izinnya.

## Menjalankan

Buka lewat GitHub Pages, atau jalankan server lokal (webcam butuh HTTPS atau `localhost`):

```
python3 -m http.server 8000
```

lalu buka `http://localhost:8000`.
