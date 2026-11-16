const assert = require('assert');
process.env.GROQ_API_KEY = 'k';
let scenario = 'pahami', prompts = [];
const SUMMARY = '{"topik":"Penjualan Yakult","ringkasan":"Video membahas bagaimana Yakult menjual probiotik di banyak negara.","subjek":["Yakult"]}';
const CLAIM = '{"claims":[{"i":0,"text":"Penjualan Yakult di Indonesia pada tahun 2022 sekitar Rp46 triliun.","topic":"penjualan Yakult","q1":"penjualan Yakult Indonesia 2022","q2":"Yakult Indonesia sales 2022"}]';
global.fetch = async (u, o = {}) => { u = String(u);
  const json = (b) => ({ ok: true, status: 200, json: async () => b, text: async () => '' });
  if (u.includes('groq.com')) { const p = JSON.parse(o.body).messages[0].content; prompts.push(p);
    let c;
    if (p.includes('RINGKAS dalam JSON')) c = SUMMARY;
    else if (p.includes('KANDIDAT') && p.includes('PARAGRAF')) c = scenario === 'masih-tidak-jelas' ? '{"claims":[]}' : CLAIM + '}';           // tahap 2
    else if (p.includes('KANDIDAT')) c = scenario === 'langsung-paham' ? CLAIM + ',"butuh_konteks":[]}' : '{"claims":[],"butuh_konteks":[0]}'; // tahap 1
    else c = '{"verdict":"belum_cukup","explanation":"Belum ada sumber.","used":[]}';
    return json({ choices: [{ message: { content: c } }] }); }
  return { ok: true, status: 200, json: async () => ([]), text: async () => '<rss></rss>' }; };
const call = (b) => new Promise((ok) => { const res = { setHeader() {}, end(s) { ok({ code: this.statusCode, body: JSON.parse(s) }); } }; require('../api/analyze.js')({ method: 'POST', body: b, headers: {}, socket: {} }, res); });
const TITLE = 'Cuma Jualan Bakteri, YAKULT Taklukkan 40 NEGARA!';
const T = ['[0:00] halo semua selamat datang di channel kami hari ini',
  '[0:10] oke jadi hari ini kita bahas satu perusahaan asal jepang yang terkenal dengan minuman probiotik',
  '[0:30] perusahaannya itu sudah ada sejak tahun 1935 dan sekarang jualan di puluhan negara',
  '[0:40] sekarang kita lihat angkanya',
  '[0:50] nah lu bisa lihat di layar kaca di tahun 2022 itu penjualannya sekitar Rp46 triliun guys',
  '[1:10] dan ini naik terus setiap tahunnya sampai sekarang ya'].join('\n');
(async () => {
  // 1) pemahaman seluruh video -> tahap 1 belum paham -> tahap 2 dengan paragraf penuh -> pernyataan utuh
  let r = await call({ videoId: 'AAAAAAAAAAA', title: TITLE, transcript: T });
  const refines = prompts.filter((x) => x.includes('KANDIDAT'));
  assert(prompts.some((x) => x.includes('RINGKAS dalam JSON') && x.includes('YAKULT Taklukkan')), 'langkah 1: AI diminta memahami isi video dulu');
  assert(refines.length === 2 && refines[0].includes('PEMAHAMAN VIDEO') && refines[0].includes('Penjualan Yakult') && /Sebelum:/.test(refines[0]), 'tahap 1: memakai ringkasan video + konteks singkat');
  assert(refines[1].includes('PARAGRAF:') && refines[1].includes('perusahaan asal jepang') && refines[1].includes('sejak tahun 1935'), 'tahap 2: satu paragraf penuh (termasuk kalimat yang jauh di atasnya)');
  assert(r.body.claims.length === 1 && /Yakult di Indonesia pada tahun 2022/.test(r.body.claims[0].text) && !/Guys|layar kaca/i.test(r.body.claims[0].text), 'pernyataan utuh: ' + JSON.stringify(r.body.claims));
  assert(/Penjualan Yakult/.test(r.body.summary), 'pemahaman sistem ikut di hasil: ' + r.body.summary);
  // 2) paham dari konteks singkat -> TIDAK ada tahap 2 (hemat kuota)
  scenario = 'langsung-paham'; prompts = [];
  r = await call({ videoId: 'BBBBBBBBBBB', title: TITLE, transcript: T });
  assert(prompts.filter((x) => x.includes('KANDIDAT')).length === 1 && r.body.claims.length === 1, 'cukup satu tahap bila sudah paham');
  // 3) paragraf pun tidak membantu -> dibuang, tidak dipaksa jadi kalimat mentah
  scenario = 'masih-tidak-jelas'; prompts = [];
  r = await call({ videoId: 'CCCCCCCCCCC', title: TITLE, transcript: T });
  assert(prompts.filter((x) => x.includes('KANDIDAT')).length === 2 && r.body.claims.length === 0, 'tetap tidak jelas -> dibuang');
  // 4) hasil kosong tersimpan (tidak dianalisis ulang terus)
  const n0 = prompts.length; r = await call({ videoId: 'CCCCCCCCCCC', title: TITLE, transcript: T });
  assert(r.body.cached && prompts.length === n0, 'hasil kosong tersimpan');
  console.log('PAHAM DULU OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
