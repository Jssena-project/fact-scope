const assert = require('assert');
process.env.ADMIN_TOKEN = 'rahasia';
['MISTRAL', 'GROQ', 'CEREBRAS', 'OPENROUTER', 'GEMINI', 'TAVILY', 'SERPER'].forEach((k) => delete process.env[k + '_API_KEY']);
global.fetch = async (u) => { u = String(u); const ok = (b, t) => ({ ok: true, status: 200, json: async () => b, text: async () => t || '' });
  if (u.includes('news.google.com')) return ok({}, '<rss><channel><item><title>Berita - Kompas.com</title><link>https://news.google.com/rss/articles/1</link><source url="https://www.kompas.com">Kompas.com</source></item></channel></rss>');
  return { ok: false, status: 404, json: async () => ({}), text: async () => '' }; };
const { bump, recent } = require('../api/_stats'), an = require('../api/analyze.js'), health = require('../api/health.js');
const call = (h, req) => new Promise((done) => { const res = { setHeader() {}, end(s) { done({ code: this.statusCode, body: JSON.parse(s) }); } }; h(Object.assign({ headers: {}, socket: {} }, req), res); });
const T = ['[0:10] penjualan produk itu pada tahun 2022 sekitar 46 triliun rupiah menurut laporan resmi perusahaan yang dirilis',
  '[0:40] mereka sudah menjual produk ini di lebih dari 40 negara menurut data resmi perusahaan sampai tahun 2023'].join('\n');
(async () => {
  await bump('uji'); await bump('uji', 2); assert.strictEqual((await recent(1)).total.uji, 3, 'penghitung menjumlah');
  await call(an, { method: 'POST', body: { videoId: 'AAAAAAAAAAA', transcript: T } });
  await call(an, { method: 'POST', body: { videoId: 'AAAAAAAAAAA', transcript: T } });          // dari cache
  const t = (await recent(1)).total;
  assert(t.analisis === 1 && t.selesai === 1 && t.cache_hit === 1 && t.tanpa_ai === 1 && t.cari_gnews >= 1, 'alur analisis tercatat: ' + JSON.stringify(t));
  let r = await call(health, { url: '/api/health', method: 'GET' }); assert(typeof r.body.statistik === 'string', 'tanpa token: statistik tidak dibuka');
  r = await call(health, { url: '/api/health', method: 'GET', headers: { 'x-admin-token': 'rahasia' } });
  assert(r.body.statistik.total.analisis === 1 && Object.keys(r.body.statistik.hari).length === 7, 'dengan token: statistik 7 hari');
  assert(!JSON.stringify(r.body.statistik).match(/AAAAAAAAAAA|\d+\.\d+\.\d+\.\d+/), 'tidak memuat ID video atau IP');
  console.log('STATISTIK OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
