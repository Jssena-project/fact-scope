const assert = require('assert');
['MISTRAL','GROQ','CEREBRAS','OPENROUTER','GEMINI'].forEach((k) => delete process.env[k + '_API_KEY']);
global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ query: { pages: {} } }), text: async () => '' });
const call = (h, req) => new Promise((ok) => { const res = { setHeader() {}, end(s) { ok({ code: this.statusCode, body: JSON.parse(s) }); } }; h(Object.assign({ headers: {}, socket: {} }, req), res); });
(async () => {
  const { isStale } = require('../api/_cache'); const llm = require('../api/_llm');
  const now = new Date().toISOString(), old = new Date(Date.now() - 2 * 3600000).toISOString();
  const src = [{ title: 't', url: 'https://a.b' }];
  assert(isStale(null) && isStale({ claims: [] }), 'tanpa engine = basi');
  assert(!isStale({ engine: { mode: 'aturan' }, analyzedAt: now, claims: [{ sources: src }] }), 'aturan tanpa AI aktif: segar');
  assert(isStale({ engine: { mode: 'hibrida' }, analyzedAt: old, claims: [{ sources: [], factchecks: [] }] }), 'tanpa sumber & >1 jam = basi');
  assert(!isStale({ engine: { mode: 'hibrida' }, analyzedAt: now, claims: [{ sources: [], factchecks: [] }] }), 'tanpa sumber tapi baru = segar');
  assert(!isStale({ engine: { mode: 'hibrida' }, analyzedAt: old, claims: [{ sources: src }] }), 'ada sumber = segar');
  process.env.GROQ_API_KEY = 'x'; assert(llm.available());
  assert(isStale({ engine: { mode: 'aturan' }, analyzedAt: now, claims: [{ sources: src }] }), 'aturan + AI kini aktif = basi');
  delete process.env.GROQ_API_KEY;
  // result.js: hasil basi dilaporkan "belum dianalisis" supaya extension menganalisis ulang
  const store = require('../api/_store'); await store.set('fs:v1:STALEEEEEEE', { videoId: 'STALEEEEEEE', claims: [{ text: 'x', sources: [] }] }, 60);
  let r = await call(require('../api/result.js'), { method: 'GET', url: '/api/result?id=STALEEEEEEE' }); assert.strictEqual(r.code, 404, 'hasil versi lama tidak disajikan');
  await store.set('fs:v1:FRESHHHHHHH', { videoId: 'FRESHHHHHHH', engine: { mode: 'aturan' }, analyzedAt: now, claims: [{ text: 'x', sources: src }] }, 60);
  r = await call(require('../api/result.js'), { method: 'GET', url: '/api/result?id=FRESHHHHHHH' }); assert.strictEqual(r.code, 200);
  // ucapan tokoh: nama tokoh melekat ke pernyataan dan ikut menentukan id
  const an = require('../api/analyze.js'); const text = 'Menurut data BPS tahun 2023 jumlah penduduk Indonesia mencapai 278 juta jiwa dan menjadi terbesar keempat di dunia.';
  const a = await call(an, { method: 'POST', body: { text, speaker: 'Pak Menteri' } }); const b = await call(an, { method: 'POST', body: { text, speaker: 'Bu Gubernur' } });
  assert(a.code === 200 && a.body.claims[0].speaker === 'Pak Menteri' && a.body.videoId !== b.body.videoId, 'speaker teks: ' + JSON.stringify(a.body.claims && a.body.claims[0]));
  console.log('STALE OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
