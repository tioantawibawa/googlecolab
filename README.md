# Tipu-tipu Detector

Permainan tebak siapa yang berbohong dari raut wajah dan suara. Satu file `index.html`, tanpa server.

**Penting:** hasilnya hanya tebakan iseng. Ciri wajah dan suara tidak membuktikan kebohongan. Jangan dipakai untuk menilai atau menuduh orang, apalagi untuk keputusan kredit, rekrutmen atau investigasi.

## Cara pakai

1. **Pilih videonya:** tempel link YouTube (isi detik mulai dan selesai bagian orang bicara), pilih file video, atau pakai kamera.
2. **Putar dan amati:** tekan Mulai. Untuk YouTube, pilih "Tab ini" dan aktifkan "Bagikan audio tab".
3. **Lihat tebakannya:** setiap orang diberi skor curiga, dibandingkan dengan orang lain di video yang sama.

Mode YouTube butuh Chrome atau Edge di laptop/komputer, karena memakai berbagi tab (browser tidak bisa membaca isi video YouTube secara langsung).

## Detail analisa

Saat video diputar tampil gerak wajah langsung (mata, alis, bibir, rahang), nada dan volume suara. Setelah selesai ada rincian per orang, tren gerak wajah, nada (Hz) dan volume (dBFS) per detik, tabel per detik, dan unduhan CSV.

## Cara menebak

Video dipotong setiap gambarnya berganti mendadak. Skor tiap bagian: senyum sampai ke mata (50%), gerak mata (20%), variasi nada suara (15%), jeda bicara (15%). Bobot ini pilihan sederhana, belum diuji sebagai pendeteksi kebohongan.

## Privasi

Wajah dan suara diolah di browser dan tidak diunggah. Model wajah diunduh dari jsDelivr dan Google Storage. Mode YouTube memuat pemutar dari YouTube.

## Menjalankan

Buka lewat GitHub Pages, atau jalankan server lokal (kamera dan berbagi tab butuh HTTPS atau `localhost`):

```
python3 -m http.server 8000
```

lalu buka `http://localhost:8000`.
