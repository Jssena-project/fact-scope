const assert = require('assert');
const { evaluate } = require('../eval/metrics'), { runEval } = require('../eval/run');
(async () => {
  const rows = [
    { expected: 'didukung', predicted: 'didukung' }, { expected: 'didukung', predicted: 'belum_cukup' }, { expected: 'didukung', predicted: 'bertentangan' },
    { expected: 'bertentangan', predicted: 'bertentangan' }, { expected: 'bertentangan', predicted: 'didukung' },
    { expected: 'belum_cukup', predicted: 'belum_cukup' }, { expected: 'belum_cukup', predicted: 'belum_cukup' }, { expected: 'bertentangan', predicted: 'belum_cukup' }];
  const m = evaluate(rows);
  assert.strictEqual(m.jumlah, 8); assert.strictEqual(m.akurasi, 0.5, 'akurasi 4 dari 8');
  assert.deepStrictEqual(m.salah_berbahaya, { dinilai_sesuai_padahal_keliru: 1, dinilai_berbeda_padahal_benar: 1 }, 'salah berbahaya dihitung');
  assert.strictEqual(m.cakupan, 0.5, '4 dari 8 berani memutuskan'); assert.strictEqual(m.ketepatan_saat_memutuskan, 0.5, '2 dari 4 yang diputuskan benar');
  assert.strictEqual(m.per_kelas.didukung.precision, 0.5); assert.strictEqual(m.per_kelas.didukung.recall, 0.333);
  assert.strictEqual(evaluate([]).akurasi, null, 'kosong tidak error');
  const items = [{ text: 'a', label: 'didukung' }, { text: 'b', label: 'bertentangan' }, { text: 'c', label: 'belum_cukup' }];
  const out = await runEval(items, async (it) => { if (it.text === 'b') throw new Error('jaringan putus'); return { verdict: it.text === 'a' ? 'didukung' : 'belum_cukup', method: 'x', sources: [] }; });
  assert(out.rows[1].galat === 'jaringan putus' && out.rows[1].predicted === 'belum_cukup' && out.metrik.akurasi === 0.667, 'runner tahan galat');
  const ds = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'eval', 'dataset.json'), 'utf8'));
  assert(ds.length >= 10 && ds.every((d) => ['didukung', 'bertentangan', 'belum_cukup'].includes(d.label) && d.text), 'dataset valid');
  console.log('EVAL OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
