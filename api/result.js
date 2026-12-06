// GET /api/result?id=VIDEOID -> hasil analisis dari cache (dipakai website dan extension)
const store = require('./_store');
const { isStale } = require('./_cache');
const { maxOf, suffix } = require('./_max');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const sp = new URL(req.url, 'http://x').searchParams;
  const id = sp.get('id') || '';
  if (!/^[\w-]{11}$/.test(id)) { res.statusCode = 400; return res.end(JSON.stringify({ error: 'ID video tidak valid.' })); }
  const hit = await store.get('fs:v1:' + id + suffix(maxOf(sp.get('max'))));
  if (!hit || isStale(hit)) { res.statusCode = 404; return res.end(JSON.stringify({ error: 'belum_dianalisis' })); }
  res.statusCode = 200;
  res.end(JSON.stringify({ ...hit, cached: true }));
};
