// GET /api/health -> status konfigurasi (tanpa membuka rahasia)
const llm = require('./_llm');
module.exports = async function handler(req, res) {
  const testLlm = new URL(req.url || '/', 'http://x').searchParams.get('llm') === '1';
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const out = {
    ok: true,
    versi: 4,
    mode: llm.available() ? 'hibrida (aturan + LLM gratis)' : 'aturan saja (tanpa LLM: hanya mencari sumber, tidak menilai)',
    llm_aktif: llm.order(),
    factcheck_key_ada: !!process.env.FACTCHECK_API_KEY,
    transkrip_cadangan: process.env.SUPADATA_API_KEY ? 'supadata aktif' : 'tidak diatur',
    penyimpanan: require('./_store').persistent ? 'upstash (permanen)' : 'memori (TIDAK permanen: komentar, riwayat, dan hasil bisa hilang)',
  };
  out.pencarian = process.env.TAVILY_API_KEY ? 'tavily' : process.env.SERPER_API_KEY ? 'serper' : 'tanpa key (Google News + DuckDuckGo, terbatas)';
  try {
    const r = await fetch('https://news.google.com/rss/search?q=banjir&hl=id&gl=ID&ceid=ID:id');
    out.google_news = r.ok ? 'terjangkau' : 'kode ' + r.status;
  } catch (e) { out.google_news = 'tidak terjangkau'; }
  const admin = !!process.env.ADMIN_TOKEN && (req.headers || {})['x-admin-token'] === process.env.ADMIN_TOKEN;
  out.statistik = admin ? await require('./_stats').recent(7) : 'butuh header x-admin-token';
  if (testLlm) {   // /api/health?llm=1 : uji sungguhan apakah key AI bekerja
    try { const r = await llm.chat([{ role: 'user', content: 'Balas hanya dengan kata: OK' }], 8); out.uji_llm = { ok: true, penyedia: r.provider }; }
    catch (e) { out.uji_llm = { ok: false, error: String(e.message).slice(0, 200) }; }
  }
  res.statusCode = 200;
  res.end(JSON.stringify(out, null, 2));
};
