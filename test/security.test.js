const assert = require('assert');
process.env.ADMIN_TOKEN = 'rahasia';
['MISTRAL', 'GROQ', 'CEREBRAS', 'OPENROUTER', 'GEMINI', 'TAVILY', 'SERPER'].forEach((k) => delete process.env[k + '_API_KEY']);
let analyses = 0;
const TITLES = { AAAAAAAAAAA: 'Yakult Taklukkan 40 Negara', BBBBBBBBBBB: 'Yakult Taklukkan 40 Negara' };
global.fetch = async (u) => { u = String(u); const ok = (b, t) => ({ ok: true, status: 200, json: async () => b, text: async () => t || '' });
  if (u.includes('youtube.com/oembed')) { const id = (decodeURIComponent(u).match(/v=([\w-]{11})/) || [])[1]; return TITLES[id] ? ok({ title: TITLES[id] }) : { ok: false, status: 404, json: async () => ({}), text: async () => '' }; }
  if (u.includes('news.google.com')) { analyses++; return ok({}, '<rss></rss>'); }
  return ok([], ''); };
const store = require('../api/_store'), an = require('../api/analyze.js');
const call = (body, headers = {}) => new Promise((done) => { const res = { setHeader() {}, end(s) { done({ code: this.statusCode, body: JSON.parse(s), raw: s }); } }; an({ method: 'POST', body, headers, socket: {} }, res); });
const YAK = ['[0:10] yakult itu perusahaan asal jepang yang terkenal dengan minuman probiotik di seluruh dunia',
  '[0:40] penjualan yakult pada tahun 2022 sekitar 46 triliun rupiah menurut laporan perusahaan yang dirilis resmi',
  '[1:10] mereka sudah menjual produk ini di lebih dari 40 negara menurut data resmi perusahaan sampai tahun 2023'].join('\n');
const BOLA = ['[0:10] pertandingan sepak bola semalam berakhir dengan skor 3 1 menurut data resmi liga untuk musim 2023',
  '[0:40] pemain bernomor punggung 10 mencetak 2 gol dan memberi 1 assist menurut statistik resmi pertandingan itu',
  '[1:10] klub tersebut kini memimpin klasemen dengan 45 poin dari 20 pertandingan menurut data liga sampai tahun 2023'].join('\n');
(async () => {
  // 1) 'force' dari klien diabaikan; hanya pemilik (token) yang bisa memaksa
  let r = await call({ videoId: 'AAAAAAAAAAA', transcript: YAK, title: 'HACKED <script>' });
  assert(r.code === 200 && !r.body.cached && analyses > 0, 'analisis pertama');
  assert(r.body.title === 'Yakult Taklukkan 40 Negara' && r.body.verifiedTitle === true && !/HACKED/.test(r.raw), 'judul dari YouTube, bukan dari klien');
  const n1 = analyses; r = await call({ videoId: 'AAAAAAAAAAA', transcript: YAK, force: true });
  assert(r.body.cached && analyses === n1, 'force dari klien diabaikan');
  r = await call({ videoId: 'AAAAAAAAAAA', transcript: YAK, force: true }, { 'x-admin-token': 'rahasia' });
  assert(!r.body.cached && analyses > n1, 'pemilik boleh memaksa');
  // 2) teks video tidak cocok dengan judul -> ditandai, tidak disimpan, tidak masuk daftar publik
  r = await call({ videoId: 'BBBBBBBBBBB', transcript: BOLA });
  assert(r.code === 200 && r.body.suspect === true, 'teks bola untuk judul Yakult = mencurigakan');
  assert((await store.get('fs:v1:BBBBBBBBBBB')) === null && !(((await store.get('fs:recent')) || []).some((x) => x.id === 'BBBBBBBBBBB')), 'tidak disimpan & tidak tampil di beranda');
  r = await call({ videoId: 'BBBBBBBBBBB', transcript: YAK }); assert(r.body.suspect === false && (await store.get('fs:v1:BBBBBBBBBBB')), 'teks yang cocok tetap disimpan');
  // 3) teks tempelan tidak jadi judul publik dan tidak masuk daftar "baru diperiksa"
  r = await call({ text: 'Menteri berkata bahwa penjualan naik 46 persen pada tahun 2023 menurut data resmi kementerian.' });
  assert(r.code === 200 && r.body.title === '' && r.body.kind === 'teks', 'judul teks kosong');
  assert(!(((await store.get('fs:recent')) || []).some((x) => /^tx_/.test(x.id))), 'teks tempelan tidak tampil di beranda');
  // 4) pembatas laju: per IP, IP lain tidak terpengaruh
  let last; for (let i = 0; i < 12; i++) { last = await call({ videoId: 'CCCCCCCC' + String(i).padStart(3, '0'), transcript: YAK }); if (last.code === 429) break; }
  assert.strictEqual(last.code, 429, 'IP yang sama kena batas');
  r = await call({ videoId: 'DDDDDDDDDDD', transcript: YAK }, { 'x-forwarded-for': '9.9.9.9' }); assert.strictEqual(r.code, 200, 'IP lain tetap bisa');
  // 5) pembatas laju memakai penyimpanan bersama bila permanen, dan tidak menyimpan IP mentah
  const { allow } = require('../api/_rate'); const kv = new Map(); const sg = store.get, ss = store.set, sp = store.persistent;
  store.persistent = true; store.get = async (k) => (kv.has(k) ? kv.get(k) : null); store.set = async (k, v) => { kv.set(k, v); };
  const req = { headers: { 'x-forwarded-for': '5.5.5.5' }, socket: {} };
  assert((await allow(req, 't', 1, 60)) === true && (await allow(req, 't', 1, 60)) === false, 'batas lewat penyimpanan bersama');
  assert([...kv.keys()].every((k) => !k.includes('5.5.5.5')), 'IP tidak disimpan mentah');
  store.get = sg; store.set = ss; store.persistent = sp;
  console.log('KEAMANAN OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
