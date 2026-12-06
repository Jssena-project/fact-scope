// Metrik akurasi untuk penilaian pernyataan. Murni (tanpa jaringan), jadi bisa diuji.
const CLASSES = ['didukung', 'bertentangan', 'belum_cukup'];
const rate = (a, b) => (b ? Math.round((a / b) * 1000) / 1000 : null);

function evaluate(rows) {
  const cm = {};
  CLASSES.forEach((a) => { cm[a] = {}; CLASSES.forEach((b) => { cm[a][b] = 0; }); });
  rows.forEach((r) => { if (cm[r.expected] && cm[r.expected][r.predicted] !== undefined) cm[r.expected][r.predicted]++; });
  const n = rows.length, right = CLASSES.reduce((s, c) => s + cm[c][c], 0);
  const perClass = {};
  CLASSES.forEach((c) => {
    const predicted = CLASSES.reduce((s, a) => s + cm[a][c], 0), actual = CLASSES.reduce((s, b) => s + cm[c][b], 0);
    perClass[c] = { precision: rate(cm[c][c], predicted), recall: rate(cm[c][c], actual), jumlah: actual };
  });
  const decided = rows.filter((r) => r.predicted !== 'belum_cukup');
  return {
    jumlah: n,
    akurasi: rate(right, n),
    // yang paling merugikan: menyatakan "sesuai" untuk pernyataan yang keliru, atau "berbeda" untuk yang benar
    salah_berbahaya: { dinilai_sesuai_padahal_keliru: cm.bertentangan.didukung, dinilai_berbeda_padahal_benar: cm.didukung.bertentangan },
    cakupan: rate(decided.length, n),                                              // berapa persen berani memutuskan
    ketepatan_saat_memutuskan: rate(decided.filter((r) => r.predicted === r.expected).length, decided.length),
    per_kelas: perClass,
    matriks: cm,
  };
}
module.exports = { evaluate, CLASSES };
