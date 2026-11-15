// GET /api/health -> status konfigurasi (tanpa membuka rahasia)
const llm = require('./_llm');
module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const out = {
    ok: true,
    versi: 4,
    mode: llm.available() ? 'hibrida (aturan + LLM gratis)' : 'aturan saja (tanpa LLM: hanya mencari sumber, tidak menilai)',
    llm_aktif: llm.order(),
    factcheck_key_ada: !!process.env.FACTCHECK_API_KEY,
    transkrip_cadangan: process.env.SUPADATA_API_KEY ? 'supadata aktif' : 'tidak diatur',
    penyimpanan: process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? 'upstash (permanen)' : 'memori (tidak permanen)',
  };
  try {
    const r = await fetch('https://id.wikipedia.org/w/api.php?action=query&format=json&list=search&srsearch=banjir&srlimit=1&origin=*');
    out.wikipedia = r.ok ? 'terjangkau' : 'kode ' + r.status;
  } catch (e) { out.wikipedia = 'tidak terjangkau'; }
  res.statusCode = 200;
  res.end(JSON.stringify(out, null, 2));
};
