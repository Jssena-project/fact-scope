// /api/comments : GET daftar, POST kirim komentar (tanpa foto, hemat penyimpanan), DELETE hapus (butuh ADMIN_TOKEN)
const store = require('./_store');
const crypto = require('crypto');
const KEY = 'fs:comments', TTL = 365 * 24 * 3600, MAX = 200;
const hits = new Map();
const send = (res, c, o) => { res.statusCode = c; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
const oneLine = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const multi = (s, n) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);

module.exports = async function handler(req, res) {
  if (req.method === 'GET') { const l = (await store.get(KEY)) || []; return send(res, 200, { items: l.slice(0, 100), total: l.length, persistent: store.persistent }); }
  if (req.method === 'DELETE') {
    const tok = process.env.ADMIN_TOKEN;
    if (!tok || req.headers['x-admin-token'] !== tok) return send(res, 403, { error: 'Tidak diizinkan.' });
    const id = String((req.body || {}).id || '');
    const l = ((await store.get(KEY)) || []).filter((x) => x.id !== id);
    await store.set(KEY, l, TTL); return send(res, 200, { ok: true, total: l.length });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Metode tidak didukung.' });
  const b = req.body || {};
  if (b.website) return send(res, 200, { ok: true }); // jebakan bot: pura-pura berhasil
  const name = oneLine(b.name, 40), text = multi(b.text, 600), k = ['bug', 'saran', 'lain'].includes(b.type) ? b.type : 'lain';
  if (name.length < 2) return send(res, 400, { error: 'Isi nama minimal 2 huruf.' });
  if (text.length < 5) return send(res, 400, { error: 'Komentar terlalu pendek.' });
  if ((text.match(/https?:\/\//gi) || []).length > 1) return send(res, 400, { error: 'Terlalu banyak tautan.' });
  const ip = String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || 'x').split(',')[0].trim();
  const now = Date.now(), arr = (hits.get(ip) || []).filter((t) => now - t < 3600000);
  if (arr.length >= 5) return send(res, 429, { error: 'Terlalu sering mengirim. Coba lagi nanti.' });
  arr.push(now); hits.set(ip, arr);
  const item = { id: crypto.randomBytes(5).toString('hex'), n: name, t: text, k, at: now };
  const l = [item, ...((await store.get(KEY)) || [])].slice(0, MAX);
  await store.set(KEY, l, TTL);
  return send(res, 200, { ok: true, item, total: l.length });
};
