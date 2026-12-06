// POST /api/feedback {videoId, index} -> mencatat "penilaian ini keliru" (untuk memperbaiki kualitas).
const store = require('./_store');
const { allow } = require('./_rate');
const { bump } = require('./_stats');
function send(res, c, o) { res.statusCode = c; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); }
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Gunakan metode POST.' });
  const b = req.body || {};
  const id = String(b.videoId || ''); const i = Number(b.index);
  if (!/^[\w-]{11}$/.test(id) || !Number.isInteger(i) || i < 0 || i > 20) return send(res, 400, { error: 'Data tidak valid.' });
  if (!(await allow(req, 'fb', 30, 3600))) return send(res, 429, { error: 'Terlalu banyak laporan. Coba lagi nanti.' });
  const key = 'fs:fb:' + id;
  const cur = (await store.get(key)) || {};
  cur[i] = (cur[i] || 0) + 1;
  await store.set(key, cur, 90 * 24 * 3600);
  await bump('laporan_keliru');
  return send(res, 200, { ok: true });
};
