// /?v=ID -> halaman beranda dengan tag Open Graph (judul, ringkasan, gambar) supaya pratinjau di WhatsApp/X bagus.
const fs = require('fs'); const path = require('path');
const store = require('./_store');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
module.exports = async function handler(req, res) {
  let html;
  try { html = fs.readFileSync(path.join(process.cwd(), 'public', 'index.html'), 'utf8'); }
  catch (e) { res.statusCode = 302; res.setHeader('Location', '/index.html'); return res.end(); }
  const id = new URL(req.url, 'http://x').searchParams.get('v') || '';
  const d = /^[\w-]{11}$/.test(id) ? await store.get('fs:v1:' + id) : null;
  if (d && d.claims) {
    const k = { didukung: 0, bertentangan: 0, belum_cukup: 0 };
    d.claims.forEach((c) => { k[c.verdict in k ? c.verdict : 'belum_cukup']++; });
    const desc = d.claims.length + ' hal dicek: ' + k.didukung + ' sesuai sumber, ' + k.bertentangan + ' berbeda, ' + k.belum_cukup + ' belum bisa dipastikan.';
    const title = 'FactScope: ' + (d.title || 'Hasil pemeriksaan');
    const host = req.headers['x-forwarded-host'] || req.headers.host || '';
    const img = d.kind === 'teks' ? '' : '<meta property="og:image" content="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg"><meta name="twitter:card" content="summary_large_image">';
    const tags = '<meta property="og:type" content="website"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="https://' + esc(host) + '/?v=' + id + '">' + img;
    html = html.replace('</head>', tags + '</head>').replace(/<title>.*?<\/title>/, '<title>' + esc(title) + '</title>');
  }
  res.statusCode = 200; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=60');
  res.end(html);
};
