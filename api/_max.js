// Jumlah pernyataan yang diperiksa per video (1-8). Hasil disimpan terpisah per jumlah selain bawaan.
const DEFAULT = Number(process.env.MAX_CLAIMS) || 5;
const maxOf = (v) => Math.min(8, Math.max(1, parseInt(v, 10) || DEFAULT));
const suffix = (n) => (n !== DEFAULT ? ':m' + n : '');
module.exports = { maxOf, suffix, DEFAULT };
