const assert = require('assert');
process.env.GROQ_API_KEY = 'k';
let mode = 'kosong', prompts = [];
global.fetch = async (u, o = {}) => { u = String(u);
  const json = (b) => ({ ok: true, status: 200, json: async () => b, text: async () => '' });
  if (u.includes('groq.com')) { const p = JSON.parse(o.body).messages[0].content; prompts.push(p);
    if (p.includes('KANDIDAT')) return json({ choices: [{ message: { content: mode === 'kosong' ? '{"claims":[]}' : '{"claims":[{"i":0,"text":"Penjualan Yakult di Indonesia pada tahun 2022 sekitar Rp46 triliun.","topic":"penjualan Yakult","q1":"penjualan Yakult Indonesia 2022","q2":"Yakult Indonesia sales 2022"}]}' } }] });
    return json({ choices: [{ message: { content: '{"verdict":"belum_cukup","explanation":"Belum ada sumber.","used":[]}' } }] }); }
  return { ok: true, status: 200, json: async () => ([]), text: async () => '<rss></rss>' }; };
const call = (b) => new Promise((ok) => { const res = { setHeader() {}, end(s) { ok({ code: this.statusCode, body: JSON.parse(s) }); } }; require('../api/analyze.js')({ method: 'POST', body: b, headers: {}, socket: {} }, res); });
const T = ['[0:00] halo semua selamat datang di channel kami hari ini',
  '[0:30] yakult itu perusahaan asal jepang yang terkenal dengan minuman probiotik di seluruh dunia',
  '[0:50] nah lu bisa lihat di layar kaca di tahun 2022 itu penjualannya sekitar Rp46 triliun guys',
  '[1:10] dan ini naik terus setiap tahunnya sampai sekarang ya'].join('\n');
(async () => {
  let r = await call({ videoId: 'YYYYYYYYYYY', title: 'Cuma Jualan Bakteri, YAKULT Taklukkan 40 NEGARA!', transcript: T });
  assert(r.code === 200 && r.body.claims.length === 0, 'AI tidak paham -> kosong, bukan kalimat mentah: ' + JSON.stringify(r.body.claims));
  const p = prompts.find((x) => x.includes('KANDIDAT'));
  assert(p.includes('YAKULT Taklukkan 40 NEGARA') && p.includes('yakult itu perusahaan asal jepang') && /PAHAMI/.test(p), 'AI melihat judul dan kalimat sebelumnya');
  const n0 = prompts.length; r = await call({ videoId: 'YYYYYYYYYYY', title: 'Cuma Jualan Bakteri, YAKULT Taklukkan 40 NEGARA!', transcript: T });
  assert(r.body.cached && prompts.length === n0, 'hasil kosong tersimpan, tidak dianalisis ulang terus-menerus');
  mode = 'paham';
  r = await call({ videoId: 'ZZZZZZZZZZZ', title: 'Cuma Jualan Bakteri, YAKULT Taklukkan 40 NEGARA!', transcript: T });
  assert(r.body.claims.length === 1 && /Yakult di Indonesia pada tahun 2022/.test(r.body.claims[0].text) && !/Guys|layar kaca/i.test(r.body.claims[0].text), 'pernyataan ditulis ulang utuh: ' + JSON.stringify(r.body.claims[0]));
  console.log('PAHAM DULU OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
