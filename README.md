# Tipu-tipu Detector

Permainan tebak siapa yang berbohong dari raut wajah dan suara. Halaman web statis tanpa server: `index.html` untuk tampilan, `model.js` untuk cara menghitung skor, dan `model.json` untuk bobotnya.

**Penting:** hasilnya hanya tebakan iseng. Ciri wajah dan suara tidak membuktikan kebohongan. Jangan dipakai untuk menilai atau menuduh orang, apalagi untuk keputusan kredit, rekrutmen atau investigasi.

## Cara pakai

1. **Pilih videonya:** tempel link YouTube (isi detik mulai dan selesai bagian orang bicara), pilih file video, atau pakai kamera.
2. **Putar dan amati:** tekan Mulai. Untuk YouTube, pilih "Tab ini" dan aktifkan "Bagikan audio tab".
3. **Lihat tebakannya:** setiap orang diberi skor curiga, dibandingkan dengan orang lain di video yang sama.

Mode YouTube butuh Chrome atau Edge di laptop/komputer, karena memakai berbagi tab (browser tidak bisa membaca isi video YouTube secara langsung).

## Detail analisa

Saat video diputar tampil gerak wajah langsung (mata, alis, bibir, rahang), nada dan volume suara. Setelah selesai ada rincian per orang, grafik, tabel per 2 detik, dan unduhan CSV.

## Cara menebak

Video dipotong setiap gambarnya berganti mendadak. Skor tiap bagian: senyum sampai ke mata (50%), gerak mata (20%), variasi nada suara (15%), jeda bicara (15%). Bobot awal ini pilihan sederhana, belum diuji sebagai pendeteksi kebohongan.

Setiap sinyal diubah ke skala 0 (paling rendah di video itu) sampai 1 (paling tinggi di video itu), lalu dirata-rata sesuai bobotnya. Jadi skor selalu relatif terhadap orang lain di video yang sama.

## Belajar dari video berlabel

Setelah video selesai, tandai tiap orang sebagai **Bohong**, **Jujur**, atau **Tidak tahu** (misalnya dari jawaban di akhir game show), lalu tekan **Simpan label video ini**.

- Setelah ada label dari minimal 3 video, dengan orang yang Bohong dan yang Jujur, bobot dihitung ulang dengan regresi logistik. Bobot awal dipakai sebagai titik tolak, jadi dengan data sedikit bobotnya hanya bergeser pelan.
- Bobot tidak bisa negatif. Sinyal yang ternyata tidak membantu turun mendekati 0%.
- Bobot baru dipakai mulai video berikutnya. Video yang sedang tampil tidak dinilai ulang.
- Langkah 4 menampilkan bobot awal di samping bobot yang dipakai, jumlah label, dan uji tinggalkan-satu-video: bobot dipelajari dari video lain, lalu dicek apakah orang dengan skor tertinggi di video yang ditinggalkan memang berbohong. Hasilnya dibandingkan dengan bobot awal dan dengan asal tebak.
- **Kembali ke bobot awal** mematikan bobot hasil belajar tanpa menghapus label. **Hapus semua label** menghapus datanya dari browser.

**Penting:** bobot hasil belajar dari segelintir klip game show tetap **bukan** pendeteksi kebohongan yang teruji. Orang di game show tahu sedang direkam, kontestannya sedikit, dan angka uji dari beberapa video masih bisa kebetulan.

## File model

`model.json` berisi bobot awal dalam format yang sama dengan file ekspor:

```json
{
  "format": "tipu-tipu-model",
  "version": 1,
  "defaultWeights": { "duchenne": 0.5, "eyes": 0.2, "variation": 0.15, "pause": 0.15 },
  "learnedWeights": null,
  "useLearned": true,
  "updatedAt": null,
  "videos": []
}
```

- `defaultWeights`: bobot awal. Ubah di sini untuk mengganti titik tolak.
- `learnedWeights`: bobot hasil belajar, atau `null` kalau belum ada.
- `videos`: video berlabel. Per orang hanya disimpan label dan empat nilai sinyal (`duchenne`, `eyes`, `variation`, `pause`), tanpa foto, video atau suara.

Label dan bobot disimpan di `localStorage` browser. Tekan **Ekspor model (JSON)** untuk mengunduh `tipu-tipu-model.json`, dan **Impor model** untuk memuatnya lagi di browser lain. Ekspor secara berkala, karena data browser bisa terhapus.

`model.js` berisi semua hitungan (membaca wajah, mengukur sinyal, skor, dan belajar) tanpa bergantung pada halaman, jadi bisa dipakai atau diuji terpisah.

## Privasi

Wajah dan suara diolah di browser dan tidak diunggah. Label dan bobot juga hanya disimpan di browser. Model wajah diunduh dari jsDelivr dan Google Storage. Mode YouTube memuat pemutar dari YouTube.

## Menjalankan

Buka lewat GitHub Pages, atau jalankan server lokal (kamera dan berbagi tab butuh HTTPS atau `localhost`, dan `model.js` tidak termuat kalau `index.html` dibuka langsung sebagai file):

```
python3 -m http.server 8000
```

lalu buka `http://localhost:8000`.
