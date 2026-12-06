// GET /api/transcript?id=VIDEOID -> mencoba mengambil transkrip YouTube dari server (best effort).
// YouTube sering memblokir IP server, jadi bisa gagal; website lalu beralih ke extension / tempel manual.
const UA = 'com.google.android.youtube/19.09.37 (Linux; U; Android 14) gzip';
const mmss = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ubah event caption jadi blok "[m:ss] teks" per ~30 detik (format yang sama dengan extension)
function fromEvents(events) {
  const out = []; let start = -1e9, buf = [];
  for (const e of events || []) {
    const t = (e.segs || []).map((s) => s.utf8 || '').join('').replace(/\s+/g, ' ').trim();
    if (!t) continue;
    if (e.tStartMs - start >= 30000) { if (buf.length) out.push(buf); buf = []; start = e.tStartMs; buf.t = e.tStartMs; }
    buf.push(t);
  }
  if (buf.length) out.push(buf);
  return out.map((b) => '[' + mmss(b.t || 0) + '] ' + b.join(' ')).join('\n');
}

async function getTranscript(id) {
  const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
      body: JSON.stringify({ context: { client: { clientName: 'ANDROID', clientVersion: '19.09.37', androidSdkVersion: 34, hl: 'id' } }, videoId: id }),
    });
    const d = await r.json();
    const tracks = (d.captions && d.captions.playerCaptionsTracklistRenderer && d.captions.playerCaptionsTracklistRenderer.captionTracks) || [];
    const tr = tracks.find((t) => t.languageCode === 'id') || tracks.find((t) => /^en/.test(t.languageCode)) || tracks[0];
    if (!tr || !/^https:\/\/[\w.-]*youtube\.com\//.test(tr.baseUrl || '')) return null;
    const c = await fetch(tr.baseUrl + '&fmt=json3', { signal: ctrl.signal, headers: { 'User-Agent': UA } });
    const j = await c.json();
    const transcript = fromEvents(j.events);
    return transcript.length > 200 ? { title: (d.videoDetails && d.videoDetails.title) || '', transcript } : null;
  } catch (e) { return null; } finally { clearTimeout(to); }
}

// Cadangan: layanan transkrip pihak ketiga (Supadata, paket gratis 100 permintaan/bulan, butuh SUPADATA_API_KEY).
// Alasannya: YouTube memblokir IP server (Vercel), sedangkan layanan itu memakai proxy residensial.
const store = require('./_store');
const { bump } = require('./_stats');
async function viaSupadata(id) {
  const key = process.env.SUPADATA_API_KEY;
  if (!key) return null;
  const limit = Number(process.env.SUPADATA_LIMIT) || 95;           // sisakan sedikit dari kuota 100/bulan
  const ck = 'fs:sd:' + new Date().toISOString().slice(0, 7);
  const used = Number(await store.get(ck)) || 0;
  if (used >= limit) return null;
  await store.set(ck, used + 1, 40 * 24 * 3600);
  const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 25000);
  try {
    for (const path of ['/v1/youtube/transcript', '/v1/transcript']) {
      const u = new URL('https://api.supadata.ai' + path);
      u.searchParams.set('url', 'https://www.youtube.com/watch?v=' + id); u.searchParams.set('text', 'false');
      const r = await fetch(u.toString(), { headers: { 'x-api-key': key }, signal: ctrl.signal });
      if (r.status === 404) continue;
      if (!r.ok) return null;
      const d = await r.json();
      if (!Array.isArray(d.content)) return null;               // mis. tugas antrean (202): tidak didukung di sini
      const transcript = fromEvents(d.content.map((x) => ({ tStartMs: Number(x.offset) || 0, segs: [{ utf8: x.text }] })));
      return transcript.length > 200 ? { title: '', transcript, source: 'supadata' } : null;
    }
    return null;
  } catch (e) { return null; } finally { clearTimeout(to); }
}

async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const id = new URL(req.url, 'http://x').searchParams.get('id') || '';
  if (!/^[\w-]{11}$/.test(id)) { res.statusCode = 400; return res.end(JSON.stringify({ error: 'ID video tidak valid.' })); }
  let out = await getTranscript(id), via = out ? 'langsung' : '';
  if (!out) { out = await viaSupadata(id); if (out) via = 'supadata'; }
  await bump(out ? 'transkrip_' + via : 'transkrip_gagal');
  if (!out) { res.statusCode = 404; return res.end(JSON.stringify({ error: 'transkrip_tidak_tersedia' })); }
  res.statusCode = 200; res.end(JSON.stringify(out));
}
module.exports = handler; module.exports.fromEvents = fromEvents; module.exports.viaSupadata = viaSupadata;
