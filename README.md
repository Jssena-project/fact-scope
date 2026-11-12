# FactScope

Website cek fakta video YouTube. Tempel tautan, FactScope mengambil transkrip, memilah klaim faktual, lalu mencari bukti dan memberi label.

## Jalankan di komputer
1. Pasang Node.js 18 atau lebih baru.
2. Buka terminal di folder ini, jalankan `npm install` lalu `npm start`.
3. Buka http://localhost:3000

Buat API key gratis di https://aistudio.google.com/apikey lalu tempel di file `.env` (tersembunyi di Windows/Mac): `GEMINI_API_KEY=...`. Key hanya dibaca server.

## Deploy ke Vercel
Vercel TIDAK membaca file `.env` dari zip. Kamu tetap perlu satu langkah:
Project Settings > Environment Variables > tambah `GEMINI_API_KEY` dengan isi key kamu > Redeploy.

## PENTING: keamanan key
- Jangan upload folder ini ke GitHub tanpa `.gitignore` (sudah disediakan, `.env` terkecualikan).
- Key sempat dibagikan lewat chat. Sebaiknya buat key baru di console.groq.com/keys, hapus yang lama, lalu ganti isi `.env`.

## Pengaturan model (opsional, di .env)
- `EXTRACT_MODEL` (default `llama-3.3-70b-versatile`)
- `VERIFY_MODEL` (default `groq/compound`, model dengan pencarian web). Jika error "model tidak tersedia", cek nama model terbaru di console.groq.com/docs/models.

## Batasan
- Video tanpa caption atau yang diblokir YouTube: tempel transkrip manual.
- Hanya sekitar 12.000 karakter pertama transkrip yang diperiksa, maksimal 4 klaim.
- Hasil berbasis bukti yang ditemukan, bukan kebenaran mutlak.
- Pembatas 10 permintaan per jam per IP bersifat sederhana (di memori).
