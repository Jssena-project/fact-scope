// GET /api/recent -> daftar video yang baru diperiksa (dipakai beranda website)
const store = require('./_store');
module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=30');
  res.statusCode = 200;
  res.end(JSON.stringify({ items: (await store.get('fs:recent')) || [] }));
};
