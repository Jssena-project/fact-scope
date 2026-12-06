// Judul video diambil dari YouTube (oEmbed, tanpa key), bukan dari klien, karena judul dari klien bisa dipalsukan.
const { http } = require('./_search');
const { keywords } = require('./_claims');

async function videoTitle(id) {
  const u = 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id);
  const d = await http(u, false, 5000);
  return d && typeof d.title === 'string' ? d.title.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 200) : '';
}

// Apakah teks video masuk akal untuk judul ini? Minimal satu kata khas judul harus muncul di teks.
function plausible(title, text) {
  const tk = [...new Set(keywords(title).map((k) => k.low).filter((w) => w.length >= 4))].slice(0, 8);
  if (tk.length < 3) return true;                       // judul terlalu pendek untuk diuji
  const hay = String(text).toLowerCase();
  return tk.some((w) => hay.includes(w.slice(0, 5)));
}
module.exports = { videoTitle, plausible };
