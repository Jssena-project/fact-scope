# Panduan publikasi FactScope

Dokumen ini merangkum yang perlu disiapkan sebelum memasang extension di toko dan membagikan website secara luas.
Semua isian di bawah ditulis berdasarkan cara kerja kode saat ini (izin, data yang dikirim, domain).

## 0. Sebelum apa pun (di Vercel)

- [ ] `GROQ_API_KEY` (atau penyedia AI lain) terisi, dan `/api/health?llm=1` menampilkan `uji_llm.ok: true`.
- [ ] `TAVILY_API_KEY` terisi (pencarian sumber yang lebih baik daripada mode tanpa key).
- [ ] Upstash Redis terpasang: `/api/health` harus menulis **"upstash (permanen)"** pada `penyimpanan`.
- [ ] `ADMIN_TOKEN` terisi, lalu buka `/admin.html` untuk memeriksa statistik dan moderasi komentar.
- [ ] Isi bagian **Kontak** di `public/index.html` (cari `ISI KONTAK KAMU DI SINI`). Halaman Privacy menyebut kontak ini untuk permintaan penghapusan data.
- [ ] Jalankan `npm run eval` dengan key aktif dan tambahkan pernyataan dari video sungguhan ke `eval/dataset.json`. Catat akurasinya sebelum mengklaim apa pun ke pengguna.
- [ ] Uji manual di Chrome laptop dan satu HP Android dengan video berita, video angka, dan video dengan subtitle buruk.

## 1. Ganti domain (jika berubah)

Domain website ada di **tiga tempat** dalam folder `extension/`:
1. `config.js` → `FS_SITE`
2. `manifest.json` → `host_permissions`
3. `manifest.json` → `content_scripts` (entri `site.js`, bagian `matches`)

Setelah mengganti, naikkan `version` di `manifest.json` setiap kali mengunggah ulang ke toko.

## 2. Chrome Web Store (biaya pendaftaran sekali bayar, cek nominal saat mendaftar)

Unggah folder `extension/` sebagai zip (isi zip: `manifest.json` langsung di root).
Portal: https://chrome.google.com/webstore/devconsole/

| Isian | Teks yang disarankan |
|---|---|
| Nama | FactScope |
| Ringkasan (maks. 132 karakter) | Periksa pernyataan faktual di video YouTube dan lihat sumber yang bisa dibuka sendiri. |
| Kategori | Productivity (atau Education) |
| Bahasa | Indonesian |
| URL kebijakan privasi | `https://DOMAIN-ANDA/privasi.html` |
| Visibilitas | Unlisted (hanya yang punya tautan) saat uji, lalu Public |

**Deskripsi panjang** (contoh):
> FactScope membantu memeriksa ucapan di video YouTube. Extension mengambil teks video (subtitle), memilih pernyataan faktual yang penting, memahami maksudnya dari konteks video, lalu mencocokkannya dengan sumber di web. Setiap hasil diberi label "Sesuai dengan sumber", "Berbeda dengan sumber", atau "Belum bisa dipastikan", lengkap dengan tautan sumber. Hasil dibuat otomatis dan bisa salah: selalu buka sumbernya. Anda juga bisa memeriksa hanya bagian tertentu saat seorang tokoh berbicara.

**Single purpose** (tab Privacy practices):
> Memeriksa pernyataan faktual dalam video YouTube dengan membandingkannya dengan sumber yang dapat dibuka pengguna.

**Justifikasi izin** (tulis dalam bahasa Inggris di formulir):
- `activeTab`: "Used when the user clicks the extension to run a check on the current YouTube page."
- `contextMenus`: "Adds a right-click item so the user can check a selected piece of text on any page."
- `storage`: "Stores the user's settings, filter choice, and local history on the device."
- Host permission `https://DOMAIN-ANDA/*`: "Sends the video transcript to the FactScope service to analyse it and receives the result."
- Content script di `https://www.youtube.com/*`: "Reads the video's transcript and shows the results panel on the page."
- Content script di `https://DOMAIN-ANDA/*`: "Lets the FactScope website ask the extension to check a video."
- Remote code: pilih **No** (tidak ada skrip jarak jauh; hanya data yang diterima dari server).

**Data yang dikumpulkan** (tab Privacy practices): pilih *Website content* (teks video yang dikirim untuk dianalisis). Centang pernyataan bahwa data tidak dijual, tidak dipakai di luar tujuan utama, dan tidak dipakai untuk kelayakan kredit. Ini harus cocok dengan halaman `privasi.html`.

**Aset yang perlu disiapkan manual**: 1-5 tangkapan layar (1280×800 atau 640×400). Ikon 128 px sudah ada di `extension/icons/`.

## 3. Microsoft Edge Add-ons (gratis)

Paket yang sama dengan Chrome bisa diunggah. Portal: https://partner.microsoft.com/dashboard/microsoftedge/overview
Isian mengikuti tabel Chrome di atas (nama, deskripsi, kebijakan privasi, tangkapan layar). Panduan resmi:
https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/publish-extension

## 4. Firefox Add-ons / AMO (gratis, **belum teruji**)

Portal: https://addons.mozilla.org/developers/ — panduan: https://extensionworkshop.com/documentation/publish/submitting-an-add-on/

Hal yang perlu diperhatikan:
- Paket Firefox (`public/factscope-firefox.zip`) memakai `background.scripts` dan ID `factscope@suryajagadsasena`. **Belum pernah dijalankan di Firefox sungguhan.** Uji dulu lewat `about:debugging` sebelum mengajukan.
- Saat mengajukan, `manifest.json` harus berada **langsung di root zip** (zip yang diunduh pengunjung memiliki satu folder di dalamnya; untuk toko, zip isi folder itu).
- Di Firefox (MV3) izin akses situs sering harus diaktifkan pengguna secara manual (`about:addons` → FactScope → Izin).
- AMO sekarang dapat meminta pernyataan pengumpulan data di manifest (`data_collection_permissions`). **Cek persyaratan terbaru saat mengajukan**; isinya harus mencakup teks konten situs, sesuai yang dikirim extension.
- Safari tidak didukung.

## 5. Setelah terbit

- Ganti tombol "Unduh extension" di website dengan tautan toko, dan perbarui bagian panduan per browser.
- Pantau `/admin.html` (statistik `llm_429_*`, `pencarian_kosong`, `transkrip_gagal`) untuk melihat kuota habis atau layanan yang gagal.
- Simpan hasil `npm run eval` tiap kali mengubah cara kerja pemilihan atau penilaian, agar terlihat apakah akurasinya naik atau turun.
