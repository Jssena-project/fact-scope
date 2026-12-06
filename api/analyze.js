// FactScope backend v2 (hibrida): pernyataan dipilih dengan aturan, dipahami dari konteks (AI), lalu bukti dicari di web (sumber terpercaya diutamakan),
// LLM gratis (opsional, dirotasi) hanya untuk merapikan pernyataan dan menilai berdasarkan bukti.
const store = require('./_store');
const llm = require('./_llm');
const { isStale } = require('./_cache');
const crypto = require('crypto');
const { selectCandidates, tidy, sliceTranscript } = require('./_claims');
const { gather } = require('./_evidence');
const { understand, judgeWithLlm, judgeByRules } = require('./_judge');
const { allow } = require('./_rate');
const { maxOf, suffix } = require('./_max');
const { bump } = require('./_stats');
const { videoTitle, plausible } = require('./_title');

const MAX_CLAIMS = Number(process.env.MAX_CLAIMS) || 5;
const MAX_CHARS = 120000;
const TTL_FULL = 30 * 24 * 3600;
const TTL_RULES = 3 * 24 * 3600; // hasil tanpa AI disimpan singkat supaya bisa dinilai ulang saat AI aktif

function rangeOf(b) {
  if (b.from == null || b.to == null) return null;
  const f = Number(b.from), t = Number(b.to);
  return Number.isFinite(f) && Number.isFinite(t) && f >= 0 && t > f && t - f <= 10800 ? { from: Math.floor(f), to: Math.floor(t) } : null;
}

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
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
  const isText = typeof b.text === 'string';
  // mode teks: id dibuat dari isi teks ("tx_" + 8 karakter), jadi teks yang sama memakai cache yang sama
  const id = isText ? 'tx_' + crypto.createHash('sha1').update(String(b.speaker || '').trim().slice(0, 60) + '\n' + b.text.trim()).digest('base64url').slice(0, 8) : String(b.videoId || '');
  if (!/^[\w-]{11}$/.test(id)) return send(res, 400, { error: 'ID video tidak valid.' });
  const range = isText ? null : rangeOf(b);
  const maxN = maxOf(b.max);
  const spk = String(b.speaker || '').replace(/[<>]/g, '').trim().slice(0, 60);
  const key = 'fs:v1:' + id + (range ? ':' + range.from + '-' + range.to : '') + suffix(maxN);

  // 'force' dari klien diabaikan (bisa dipakai menguras kuota); hanya pemilik (x-admin-token) yang boleh memaksa analisis ulang
  const admin = !!process.env.ADMIN_TOKEN && req.headers['x-admin-token'] === process.env.ADMIN_TOKEN;
  if (!(b.force && admin)) {
    const hit = await store.get(key);
    // hasil mode aturan dinilai ulang otomatis bila AI sekarang sudah aktif
    if (hit && !isStale(hit)) { await bump('cache_hit'); return send(res, 200, { ...hit, cached: true }); }
  }
  let text = String((isText ? b.text : b.transcript) || '').trim();
  const original = text;
  if (range) {
    text = sliceTranscript(text, range.from, range.to);
    if (!text) return send(res, 400, { error: 'Tidak ada teks video pada rentang waktu itu.' });
  }
  if (text.length < (isText ? 40 : range ? 80 : 200)) return send(res, 400, { error: isText ? 'Teks terlalu pendek. Tempel minimal satu paragraf.' : 'Teks video terlalu pendek atau kosong.' });

  if (!(await allow(req, 'analyze', 10, 3600))) { await bump('dibatasi'); return send(res, 429, { error: 'Terlalu banyak permintaan. Coba lagi dalam satu jam.' }); }

  const t0 = Date.now();
  await bump('analisis');
  const truncated = text.length > MAX_CHARS;
  if (truncated) text = text.slice(0, MAX_CHARS);

  try {
    const hasLlm = llm.available();
    const used = new Set();
    let degraded = false, understood = '';

    // 1) pilih pernyataan: aturan dulu (gratis), LLM hanya merapikan kandidat bila tersedia
    // judul diverifikasi ke YouTube; judul dari klien hanya dipakai sebagai petunjuk bagi AI bila verifikasi gagal, dan tidak disimpan
    const vtitle = isText ? '' : await videoTitle(id);
    const ctxTitle = isText ? '' : (vtitle || String(b.title || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 150));
    const suspect = !isText && !!vtitle && !plausible(vtitle, original);
    const cands = selectCandidates(text, 14, isText ? 1.5 : 2.5, ctxTitle);
    let claims = cands.slice(0, maxN).map((c) => ({ text: tidy(c.text), time: c.time, speaker: '', queryId: '', queryEn: '' }));
    if (hasLlm && cands.length) {
      try {
        const r = await understand(cands, maxN, ctxTitle, text);
        claims = r.claims; understood = r.summary; r.providers.forEach((p) => used.add(p));          // bila AI tidak memahami satupun, hasilnya kosong (tidak memakai kalimat mentah)
      } catch (e) { degraded = true; console.error('refine gagal:', e.message); }
    }
    claims.forEach((c) => { if (!c.speaker) c.speaker = spk; });
    claims.sort((a, b2) => String(a.time).localeCompare(String(b2.time), undefined, { numeric: true }));

    // 2) cari bukti di web untuk semua pernyataan sekaligus
    const evid = await Promise.all(claims.map((c) => gather({ ...c, title: ctxTitle }).catch(() => ({ evidence: [], factchecks: [] }))));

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

    const mode = out.some((x) => String(x.method).startsWith('llm:')) || used.size ? 'hibrida' : 'aturan';   // AI dipakai memahami = hibrida, walau hasilnya kosong
    const result = {
      videoId: id,
      title: vtitle,                       // teks yang ditempel tidak dijadikan judul publik
      verifiedTitle: !!vtitle,
      suspect,
      kind: isText ? 'teks' : 'video',
      range, speaker: spk,
      analyzedAt: new Date().toISOString(),
      truncated,
      engine: { mode, llm: [...used] },
      summary: understood,
      claims: out,
    };
    if (!degraded && !suspect) {          // hasil yang mencurigakan tidak disimpan untuk orang lain
      await store.set(key, result, mode === 'hibrida' ? TTL_FULL : TTL_RULES);
      if (out.length && !range && !isText) {
        const k = { ok: 0, bad: 0, warn: 0 };
        out.forEach((x) => { k[x.verdict === 'didukung' ? 'ok' : x.verdict === 'bertentangan' ? 'bad' : 'warn']++; });
        const list = ((await store.get('fs:recent')) || []).filter((x) => x.id !== id);
        list.unshift({ id, title: result.title, kind: result.kind, at: result.analyzedAt, ...k });
        await store.set('fs:recent', list.slice(0, 12), TTL_FULL);
      }
    }
    await bump(suspect ? 'mencurigakan' : degraded ? 'degradasi' : 'selesai');
    if (mode === 'aturan') await bump('tanpa_ai');
    return send(res, 200, result);
  } catch (e) {
    console.error('analyze error:', e.status || '', e.message);
    await bump('gagal');
    return send(res, 502, { error: 'Terjadi kesalahan saat menganalisis. Coba lagi.' });
  }
}

module.exports = handler;
