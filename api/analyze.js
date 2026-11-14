// FactScope backend v2 (hibrida): klaim dipilih dengan aturan, bukti dicari dari Wikipedia/PubMed (tanpa key),
// LLM gratis (opsional, dirotasi) hanya untuk merapikan klaim dan menilai berdasarkan bukti.
const store = require('./_store');
const llm = require('./_llm');
const { selectCandidates } = require('./_claims');
const { gather } = require('./_evidence');
const { refineClaims, judgeWithLlm, judgeByRules } = require('./_judge');

const MAX_CLAIMS = Number(process.env.MAX_CLAIMS) || 5;
const MAX_CHARS = 120000;
const TTL_FULL = 30 * 24 * 3600;
const TTL_RULES = 3 * 24 * 3600; // hasil tanpa AI disimpan singkat supaya bisa dinilai ulang saat AI aktif
const hits = new Map();

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 3600000);
  if (arr.length >= 10) { hits.set(ip, arr); return true; }
  arr.push(now); hits.set(ip, arr);
  return false;
}

// jalankan fn untuk tiap item, maksimal n sekaligus (menjaga batas permintaan per menit penyedia gratis)
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Gunakan metode POST.' });
  const b = req.body || {};
  const id = String(b.videoId || '');
  if (!/^[\w-]{11}$/.test(id)) return send(res, 400, { error: 'ID video tidak valid.' });
  const key = 'fs:v1:' + id;

  if (!b.force) {
    const hit = await store.get(key);
    // hasil mode aturan dinilai ulang otomatis bila AI sekarang sudah aktif
    if (hit && !(hit.engine && hit.engine.mode === 'aturan' && llm.available())) return send(res, 200, { ...hit, cached: true });
  }
  let text = String(b.transcript || '').trim();
  if (text.length < 200) return send(res, 400, { error: 'Transkrip terlalu pendek atau kosong.' });

  const ip = String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || 'x').split(',')[0].trim();
  if (rateLimited(ip)) return send(res, 429, { error: 'Terlalu banyak permintaan. Coba lagi dalam satu jam.' });

  const t0 = Date.now();
  const truncated = text.length > MAX_CHARS;
  if (truncated) text = text.slice(0, MAX_CHARS);

  try {
    const hasLlm = llm.available();
    const used = new Set();
    let degraded = false;

    // 1) pilih klaim: aturan dulu (gratis), LLM hanya merapikan kandidat bila tersedia
    const cands = selectCandidates(text, 14);
    let claims = cands.slice(0, MAX_CLAIMS).map((c) => ({ text: c.text, time: c.time, speaker: '' }));
    if (hasLlm && cands.length) {
      try {
        const r = await refineClaims(cands, MAX_CLAIMS);
        if (r.claims.length) { claims = r.claims; used.add(r.provider); }
      } catch (e) { degraded = true; console.error('refine gagal:', e.message); }
    }
    claims.sort((a, b2) => String(a.time).localeCompare(String(b2.time), undefined, { numeric: true }));

    // 2) cari bukti untuk semua klaim sekaligus (Wikipedia/PubMed, tanpa key)
    const evid = await Promise.all(claims.map((c) => gather(c).catch(() => ({ evidence: [], factchecks: [] }))));

    // 3) nilai: LLM bila ada dan bukti ada; selain itu aturan (tidak menebak)
    const out = await pool(claims, 2, async (c, i) => {
      const { evidence, factchecks } = evid[i];
      const base = { text: c.text, speaker: c.speaker || '', time: c.time || '', factchecks };
      if (!hasLlm || !evidence.length || Date.now() - t0 > 95000) {
        if (hasLlm && evidence.length) degraded = true;
        return { ...base, ...judgeByRules(c, evidence, factchecks) };
      }
      try {
        const j = await judgeWithLlm(c, evidence, factchecks);
        used.add(j.method.replace('llm:', ''));
        return { ...base, ...j };
      } catch (e) {
        degraded = true; console.error('judge gagal:', e.message);
        return { ...base, ...judgeByRules(c, evidence, factchecks) };
      }
    });

    const mode = out.some((x) => String(x.method).startsWith('llm:')) ? 'hibrida' : 'aturan';
    const result = {
      videoId: id,
      title: String(b.title || '').slice(0, 200),
      analyzedAt: new Date().toISOString(),
      truncated,
      engine: { mode, llm: [...used] },
      claims: out,
    };
    if (!degraded) await store.set(key, result, mode === 'hibrida' ? TTL_FULL : TTL_RULES);
    return send(res, 200, result);
  } catch (e) {
    console.error('analyze error:', e.status || '', e.message);
    return send(res, 502, { error: 'Terjadi kesalahan saat menganalisis. Coba lagi.' });
  }
}

module.exports = handler;
