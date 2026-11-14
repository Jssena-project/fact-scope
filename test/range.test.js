const assert = require('assert');
global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ query: { pages: {} } }), text: async () => '' });
['MISTRAL','GROQ','CEREBRAS','OPENROUTER','GEMINI'].forEach((k) => delete process.env[k + '_API_KEY']);
const call = (h, body) => new Promise((ok) => { const res = { setHeader() {}, end(s) { ok({ code: this.statusCode, body: JSON.parse(s) }); } }; h({ method: 'POST', body, headers: {}, socket: {} }, res); });
const T = ['[0:00] halo semua selamat datang di acara kita hari ini bersama para tamu',
  '[1:00] menurut data BPS tahun 2023 jumlah penduduk Indonesia mencapai 278 juta jiwa dan menjadi terbesar keempat di dunia',
  '[2:00] sebuah studi di Harvard menunjukkan bahwa vaksin campak menurunkan angka kematian anak hingga 73 persen',
  '[3:00] terima kasih atas perhatian bapak ibu sekalian sampai jumpa lagi'].join('\n');
(async () => {
  const { sliceTranscript } = require('../api/_claims');
  assert.strictEqual(sliceTranscript(T, 60, 130).split('\n').length, 2);
  assert.strictEqual(sliceTranscript('tanpa waktu sama sekali', 0, 10), '');
  const h = require('../api/analyze.js');
  let r = await call(h, { videoId: 'RRRRRRRRRRR', transcript: T, from: 60, to: 119, speaker: 'Pak Menteri' });
  console.log('rentang:', r.code, JSON.stringify(r.body.range), r.body.speaker, r.body.claims.map((c) => c.speaker + ': ' + c.text.slice(0, 40)));
  assert(r.code === 200 && r.body.claims.length === 1 && /278 juta/.test(r.body.claims[0].text) && r.body.claims[0].speaker === 'Pak Menteri');
  r = await call(h, { videoId: 'RRRRRRRRRRR', transcript: T });
  assert(!r.body.cached && r.body.claims.length >= 2 && !r.body.range, 'cache penuh tidak tercampur rentang');
  r = await call(h, { videoId: 'RRRRRRRRRRR', transcript: 'x'.repeat(300), from: 5, to: 9 });
  assert(r.code === 400, 'transkrip tanpa waktu ditolak');
  console.log('RANGE OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
