// Menentukan apakah hasil tersimpan sudah "basi" dan perlu dianalisis ulang.
const llm = require('./_llm');
function isStale(hit) {
  if (!hit || !hit.engine) return true;                                     // hasil versi lama
  if (hit.engine.mode === 'aturan' && llm.available()) return true;         // dulu tanpa AI, sekarang AI aktif
  const cl = hit.claims || [];
  const age = Date.now() - (Date.parse(hit.analyzedAt) || 0);
  if (age > 3600000 && cl.length && cl.every((c) => !(c.sources || []).length && !(c.factchecks || []).length)) return true; // tidak ada sumber sama sekali: coba lagi (maks. sekali per jam)
  return false;
}
module.exports = { isStale };
