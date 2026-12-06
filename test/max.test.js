const assert = require('assert');
['MISTRAL', 'GROQ', 'CEREBRAS', 'OPENROUTER', 'GEMINI', 'TAVILY', 'SERPER'].forEach((k) => delete process.env[k + '_API_KEY']);
global.fetch = async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' });
const { maxOf, suffix } = require('../api/_max'), an = require('../api/analyze.js'), rs = require('../api/result.js');
const call = (h, req) => new Promise((done) => { const res = { setHeader() {}, end(s) { done({ code: this.statusCode, body: JSON.parse(s) }); } }; h(Object.assign({ headers: {}, socket: {} }, req), res); });
const T = ['perusahaan kopi arabika Toraja mencatat penjualan 46 triliun rupiah pada tahun 2022 menurut laporan tahunan',
  'maskapai penerbangan Garuda melayani 40 juta penumpang sepanjang tahun 2023 menurut data resmi kementerian perhubungan',
  'produksi semen nasional mencapai 65 juta ton selama tahun 2021 menurut asosiasi industri semen indonesia',
  'pabrik sepatu Cibaduyut mengekspor 12 juta pasang ke 30 negara pada tahun 2020 menurut kementerian perdagangan',
  'konsumsi listrik rumah tangga naik 8 persen sepanjang tahun 2019 menurut perusahaan listrik negara',
  'petani padi Jawa menghasilkan 54 juta ton gabah pada tahun 2022 menurut badan pusat statistik',
  'wisatawan mancanegara ke Bali berjumlah 6 juta orang sepanjang tahun 2019 menurut dinas pariwisata provinsi',
  'ekspor batik Pekalongan mencapai 30 juta dolar pada tahun 2018 menurut asosiasi pengrajin batik'].map((t, i) => '[' + i + ':10] ' + t).join('\n');
(async () => {
  assert(maxOf(undefined) === 5 && maxOf('3') === 3 && maxOf(99) === 8 && maxOf(0) === 5 && maxOf('abc') === 5 && maxOf(-4) === 1, 'batas 1-8, bawaan 5');
  assert(suffix(5) === '' && suffix(3) === ':m3', 'sufiks kunci');
  let r = await call(an, { method: 'POST', body: { videoId: 'AAAAAAAAAAA', transcript: T } }); const n5 = r.body.claims.length;
  assert(n5 === 5, 'bawaan maksimal 5: ' + n5);
  r = await call(an, { method: 'POST', body: { videoId: 'AAAAAAAAAAA', transcript: T, max: 2 } });
  assert(!r.body.cached && r.body.claims.length === 2, 'max 2 dianalisis terpisah dan hanya 2 pernyataan');
  r = await call(an, { method: 'POST', body: { videoId: 'AAAAAAAAAAA', transcript: T, max: 2 } }); assert(r.body.cached && r.body.claims.length === 2, 'hasil max 2 tersimpan terpisah');
  r = await call(rs, { method: 'GET', url: '/api/result?id=AAAAAAAAAAA&max=2' }); assert(r.code === 200 && r.body.claims.length === 2, 'lookup max=2');
  r = await call(rs, { method: 'GET', url: '/api/result?id=AAAAAAAAAAA' }); assert(r.code === 200 && r.body.claims.length === n5, 'lookup bawaan tidak tercampur');
  r = await call(rs, { method: 'GET', url: '/api/result?id=AAAAAAAAAAA&max=8' }); assert(r.code === 404, 'jumlah lain belum dianalisis');
  console.log('MAX OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
