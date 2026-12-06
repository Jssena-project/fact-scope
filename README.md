# FactScope v2 (hibrida, hemat kuota)

Pemeriksa fakta video YouTube: extension Chrome + backend di Vercel.

## Cara kerja

1. Extension mengambil transkrip dan mengirimnya ke `POST /api/analyze`.
2. **Pilih klaim (tanpa AI)**: aturan mencari kalimat berisi angka, persen, tahun, lembaga, kata "penelitian/menurut/data", dan membuang opini/sapaan/promosi.
3. **Pahami lalu cari bukti**: AI membaca kalimat beserta konteksnya (dan judul video) untuk memahami maksudnya, lalu mencari di web. Sumber resmi, media besar, dan situs cek fakta diutamakan. Penyedia: Tavily atau Serper bila key diisi, selain itu Google News dan DuckDuckGo (terbatas). Google Fact Check opsional.
4. **Menilai**:
   - Bila ada key LLM gratis (Mistral/Groq/Cerebras/OpenRouter/Gemini), LLM hanya diberi klaim + cuplikan bukti (sekitar 1-2 ribu token per klaim, tanpa pencarian web) lalu memutuskan `didukung` / `bertentangan` / `belum_cukup`. Penyedia dirotasi otomatis saat kena batas kuota (429).
   - Tanpa key sama sekali, sistem **tidak menebak**: semua klaim `belum_cukup` disertai sumber terkait. Kecocokan kata saja menyesatkan (artikel yang membantah klaim pun mirip kata-katanya).
5. Hasil di-cache (30 hari bila dinilai AI, 3 hari bila mode aturan, dan otomatis dinilai ulang saat AI aktif). Satu video cukup dianalisis sekali untuk semua pengguna.

## Pengaturan

Salin `.env.example` ke `.env` (lokal) atau isi di Vercel > Settings > Environment Variables. Semua opsional. Cek status di `/api/health`.

Nama model default bisa berubah di sisi penyedia; ganti lewat `MISTRAL_MODEL`, `GROQ_MODEL`, dst.

## Menjalankan

```
npm start      # server lokal
npm test       # tes offline (tanpa internet/key)
```

## Catatan keamanan

- Jangan commit `.env`. Jika key pernah terbagikan, cabut dan buat baru.
- Endpoint analisis publik: transkrip palsu bisa mengisi cache suatu video. Pertimbangkan memverifikasi transkrip di sisi server atau membatasi penulisan cache.
- Pembatas laju di memori tidak andal di serverless; gunakan Upstash untuk pembatas yang sungguhan.

## Fitur dan alat tambahan

- **Pilihan tampilan**: hasil bisa difilter (Sesuai / Berbeda / Belum pasti) dan jumlah pernyataan yang diperiksa bisa diatur (3, 5, 8).
- **Privacy & Disclaimer**: `public/privasi.html`.
- **Admin**: `public/admin.html` (butuh `ADMIN_TOKEN`) untuk statistik pemakaian, uji AI, dan menghapus komentar.
- **Uji akurasi**: `npm run eval` (lihat `eval/run.js`; tambahkan data berlabel Anda sendiri ke `eval/dataset.json`).
- **Keamanan**: judul diambil dari YouTube, `force` dari klien diabaikan, pembatas laju berbagi lewat Upstash, serta pembersihan dan pemeriksaan ulang terhadap prompt injection.
- **Publikasi toko extension**: lihat `docs/PUBLIKASI.md`.
