// Mengukur akurasi penilaian terhadap kumpulan pernyataan berlabel.
// Pakai:  GROQ_API_KEY=... TAVILY_API_KEY=... npm run eval            (atau: node eval/run.js data-saya.json)
// PENTING: dataset bawaan hanya contoh kecil berisi fakta umum. Untuk angka yang bermakna, tambahkan 30-50 pernyataan
// dari ucapan di video sungguhan (campur benar, keliru, dan tidak bisa diverifikasi) beserta label yang Anda periksa sendiri.
const fs = require('fs'), path = require('path');
const { evaluate } = require('./metrics');

async function runEval(items, predict, onRow) {
  const rows = [];
  for (const it of items) {
    let predicted = 'belum_cukup', detail = {};
    try { const r = await predict(it); predicted = r.verdict; detail = { penjelasan: r.explanation, metode: r.method, sumber: (r.sources || []).map((s) => s.url) }; }
    catch (e) { detail = { galat: String(e.message).slice(0, 120) }; }
    const row = { text: it.text, expected: it.label, predicted, ok: predicted === it.label, ...detail };
    rows.push(row); if (onRow) onRow(row);
  }
  return { rows, metrik: evaluate(rows) };
}

async function main() {
  const file = process.argv.slice(2).find((x) => !x.startsWith('--')) || path.join(__dirname, 'dataset.json');
  const items = JSON.parse(fs.readFileSync(file, 'utf8'));
  const llm = require('../api/_llm'), { gather } = require('../api/_evidence'), { judgeWithLlm, judgeByRules } = require('../api/_judge');
  const useLlm = llm.available() && !process.argv.includes('--rules');
  console.log('Mode penilaian:', useLlm ? 'AI (' + llm.order().join(', ') + ')' : 'ATURAN (tanpa AI; hasil tidak mewakili sistem penuh)', '| item:', items.length);
  const predict = async (it) => {
    const { evidence, factchecks } = await gather({ text: it.text });
    if (!evidence.length) return { verdict: 'belum_cukup', explanation: 'Tidak ada sumber.', method: 'tanpa-bukti', sources: [] };
    return useLlm ? judgeWithLlm({ text: it.text }, evidence, factchecks) : judgeByRules({ text: it.text }, evidence, factchecks);
  };
  const out = await runEval(items, predict, (r) => console.log((r.ok ? 'OK    ' : 'SALAH ') + '[' + r.expected + ' -> ' + r.predicted + '] ' + r.text.slice(0, 70)));
  const m = out.metrik;
  console.log('\nAkurasi:', m.akurasi, '| cakupan (berani memutuskan):', m.cakupan, '| ketepatan saat memutuskan:', m.ketepatan_saat_memutuskan);
  console.log('Salah berbahaya:', JSON.stringify(m.salah_berbahaya));
  const outFile = path.join(__dirname, 'hasil-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json');
  fs.writeFileSync(outFile, JSON.stringify({ waktu: new Date().toISOString(), mode: useLlm ? 'ai' : 'aturan', ...out }, null, 2));
  console.log('Laporan lengkap:', outFile);
}
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { runEval };
