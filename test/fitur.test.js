const assert = require('assert');
process.chdir(require('path').join(__dirname, '..'));
global.fetch = async (u) => { u = String(u); const j = (b) => ({ ok: true, status: 200, json: async () => b, text: async () => '' });
  if (u.includes('turnbackhoax')) return j([{ title: { rendered: 'Hoaks &amp; vaksin' }, link: 'https://turnbackhoax.id/2026/x', excerpt: { rendered: '<p>Klaim tidak benar</p>' } }]);
  if (u.includes('wikipedia')) return j({ query: { pages: {} } });
  throw new Error('tak terduga ' + u); };
const call = (h, req) => new Promise((ok) => { const res = { h: {}, setHeader(k, v) { this.h[k] = v; }, end(s) { ok({ code: this.statusCode, body: s, h: this.h }); } }; h(Object.assign({ headers: {}, socket: {} }, req), res); });
(async () => {
  const an = require('../api/analyze.js');
  const text = 'Menurut data BPS tahun 2023 jumlah penduduk Indonesia mencapai 278 juta jiwa. Vaksin campak menurunkan kematian anak sebesar 73 persen menurut studi.';
  let r = await call(an, { method: 'POST', body: { text } });
  let b = JSON.parse(r.body); console.log('teks:', r.code, b.videoId, b.kind, b.claims.length, b.claims.map((c) => c.sources.map((s) => s.title)));
  assert(r.code === 200 && /^tx_/.test(b.videoId) && b.kind === 'teks' && b.claims.length >= 1);
  assert(b.claims.some((c) => c.sources.some((s) => /turnbackhoax/i.test(s.title))), 'sumber TurnBackHoax');
  r = await call(an, { method: 'POST', body: { text: 'pendek' } }); assert(r.code === 400);
  const sh = require('../api/share.js');
  r = await call(sh, { url: '/?v=' + b.videoId, headers: { host: 'x.test' } });
  assert(r.code === 200 && r.body.includes('og:title') && r.body.includes('hal dicek') && !r.body.includes('og:image'), 'OG teks');
  r = await call(sh, { url: '/?v=ZZZZZZZZZZZ', headers: { host: 'x.test' } });
  assert(r.code === 200 && !r.body.includes('og:title') && r.body.includes('Cek Fakta Video YouTube'), 'tanpa data = beranda biasa');
  console.log('BACKEND OK');
  // ---- penanda garis waktu (extension) ----
  const { JSDOM } = require('jsdom'); const fs = require('fs');
  const data = { videoId: 'AAAAAAAAAAA', claims: [{ text: 'A', time: '0:20', verdict: 'didukung', method: 'llm:x', sources: [{ title: 't', url: 'https://a.b' }] }] };
  const w = new JSDOM('<body><div class="ytp-progress-bar"></div></body>', { runScripts: 'outside-only', url: 'https://www.youtube.com/watch?v=AAAAAAAAAAA', pretendToBeVisual: true }).window;
  w.FS_SITE = 'https://x.test'; w.Element.prototype.scrollIntoView = () => {};
  w.chrome = { storage: { local: { get: (k, cb) => cb({}), set() {} }, onChanged: { addListener() {} } }, runtime: { onMessage: { addListener() {} }, sendMessage: (m, cb) => { if (m.type === 'lookup' && cb) cb({ ok: true, data }); } } };
  const v = w.document.createElement('video'); w.document.body.appendChild(v); Object.defineProperty(v, 'duration', { value: 100 });
  w.eval(fs.readFileSync('extension/ui.js', 'utf8')); w.document.querySelector('.fs-btn').click(); await new Promise((r) => setTimeout(r, 300));
  const dot = w.document.querySelector('.ytp-progress-bar .fs-dot'); assert(dot && dot.style.left === '20%' && dot.className.includes('fs-d-ok'), 'titik 20%');
  console.log('TIMELINE OK');
  // ---- website: ?t= dan tombol teks ----
  const calls = [];
  const dom = new JSDOM(fs.readFileSync('public/index.html', 'utf8'), { runScripts: 'dangerously', url: 'http://localhost/?t=' + encodeURIComponent(text), pretendToBeVisual: true,
    beforeParse(x) { x.fetch = async (u, o) => { calls.push([String(u), o && o.body]); return { ok: true, status: 200, json: async () => (String(u).includes('analyze') ? { videoId: 'tx_abcdefgh', kind: 'teks', title: 't', claims: [] } : { items: [] }) }; }; } });
  await new Promise((r) => setTimeout(r, 300));
  assert(calls.some(([u, b]) => u.includes('/api/analyze') && JSON.parse(b).text.startsWith('Menurut data BPS')), '?t= otomatis memeriksa');
  assert(dom.window.document.getElementById('ttxt').value.startsWith('Menurut'));
  console.log('WEBSITE TEKS OK'); process.exit(0);
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
