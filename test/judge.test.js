const assert = require('assert');
const { judgeByRules } = require('../api/_judge');
const { selectCandidates } = require('../api/_claims');
const claim = { text: 'Penjualan Yakult di Indonesia pada tahun 2022 sekitar Rp46 triliun.' };
const ev = (o) => Object.assign({ source: 'kompas.com', tier: 2, title: 'Penjualan Yakult Indonesia tahun 2022 capai Rp 46 triliun', snippet: 'Yakult Indonesia membukukan penjualan 2022.', url: 'https://kompas.com/a' }, o);
(async () => {
  let r = judgeByRules(claim, [ev()], []);
  assert(r.verdict === 'didukung' && r.method === 'aturan-angka' && r.sources.length === 1, 'angka + topik + tahun sama, sumber andal -> sesuai: ' + JSON.stringify(r));
  assert(judgeByRules(claim, [ev({ title: 'Penjualan Yakult Indonesia tahun 2022 capai Rp 36 triliun' })], []).verdict === 'belum_cukup', 'angka beda -> tidak diputuskan');
  assert(judgeByRules(claim, [ev({ tier: 1 })], []).verdict === 'belum_cukup', 'sumber biasa (tingkat 1) tidak cukup');
  assert(judgeByRules(claim, [ev({ snippet: 'Klaim ini hoaks dan tidak benar.' })], []).verdict === 'belum_cukup', 'ada kata bantahan -> tidak diputuskan');
  assert(judgeByRules(claim, [ev({ title: 'Penjualan Yakult Indonesia capai Rp 46 triliun', snippet: 'Yakult Indonesia membukukan penjualan.' })], []).verdict === 'belum_cukup', 'tahun pada pernyataan harus ada di sumber');
  assert(judgeByRules(claim, [ev({ title: 'Cuaca Jakarta hari ini 46 triliun tahun 2022', snippet: 'tidak ada hubungan' })], []).verdict === 'belum_cukup', 'topik berbeda -> tidak diputuskan');
  assert(judgeByRules({ text: 'Vaksin menyebabkan autisme pada anak.' }, [ev({ title: 'Vaksin dan autisme pada anak', snippet: 'Penelitian vaksin autisme anak.' })], []).verdict === 'belum_cukup', 'tanpa angka tidak pernah diputuskan tanpa AI');
  // kalimat yang terkait judul video diutamakan
  const T = '[0:10] penduduk indonesia pada tahun 2023 mencapai 278 juta jiwa menurut data resmi.\n[0:40] penjualan yakult pada tahun 2022 sekitar 46 triliun rupiah menurut laporan perusahaan.';
  const c = selectCandidates(T, 5, 2.5, 'Cuma Jualan Bakteri, YAKULT Taklukkan 40 NEGARA!');
  assert(/yakult/i.test(c[0].text), 'yang terkait judul di urutan pertama: ' + c.map((x) => x.score));
  console.log('JUDGE OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
