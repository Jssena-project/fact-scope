// Tes tampilan memakai DOM tiruan (jsdom). Dilewati bila jsdom tidak terpasang:  npm i -D jsdom
let JSDOM; try { ({ JSDOM } = require('jsdom')); } catch (e) { console.log('UI DILEWATI (jsdom tidak terpasang)'); process.exit(0); }
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const R = (...p) => path.join(__dirname, '..', ...p), rd = (...p) => fs.readFileSync(R(...p), 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DATA = { videoId: 'AAAAAAAAAAA', title: 'Yakult Taklukkan 40 Negara', summary: 'Topik: Penjualan Yakult.', engine: { mode: 'hibrida', llm: ['groq'] }, claims: [
  { text: 'Pernyataan sesuai.', time: '0:10', verdict: 'didukung', method: 'llm:groq', sources: [{ title: 's', url: 'https://a.b' }], factchecks: [] },
  { text: 'Pernyataan berbeda.', time: '0:20', verdict: 'bertentangan', method: 'llm:groq', sources: [{ title: 's', url: 'https://a.b' }], factchecks: [] },
  { text: 'Belum pasti satu.', time: '0:30', verdict: 'belum_cukup', method: 'aturan', sources: [], factchecks: [] },
  { text: 'Belum pasti dua.', time: '0:40', verdict: 'belum_cukup', method: 'aturan-angka', sources: [], factchecks: [] }] };
const json = (b, ok = true, st = 200) => ({ ok, status: st, json: async () => b, text: async () => '' });

async function website() {
  const html = rd('public', 'index.html'); const posted = [], urls = [];
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'http://localhost/?v=AAAAAAAAAAA', pretendToBeVisual: true, beforeParse(w) {
    w.localStorage.setItem('fs-max', '8');
    w.fetch = async (u, o = {}) => { u = String(u); urls.push(u); if (o.method === 'POST') { posted.push([u, JSON.parse(o.body)]); return json({ videoId: 'tx_aaaaaaaa', kind: 'teks', claims: [] }); }
      if (u.includes('/api/result')) return json(DATA); return json({ items: [], total: 0 }); }; } });
  await wait(400); const d = dom.window.document, w = dom.window;
  // hasil + pemahaman sistem + status + label metode
  const res = d.getElementById('res').textContent;
  assert(res.includes('4 hal dicek') && res.includes('Pemahaman sistem: Topik: Penjualan Yakult.'), 'ringkasan dan pemahaman sistem');
  assert(res.includes('Dinilai AI') && res.includes('Hanya sumber terkait') && res.includes('Dicocokkan otomatis'), 'label metode');
  assert(d.querySelector('.gs').href.startsWith('https://www.google.com/search?q='), 'tautan cari sendiri bila tanpa sumber');
  assert(urls.some((u) => u.includes('/api/result?id=AAAAAAAAAAA&max=8')), 'lookup memakai jumlah tersimpan (8)');
  // pilihan status
  const vis = () => [...d.querySelectorAll('.claim')].filter((x) => x.style.display !== 'none').map((x) => x.getAttribute('data-v')), chip = (k) => d.querySelector('.fchip[data-k=' + k + ']');
  assert.strictEqual([...d.querySelectorAll('.fchip')].map((x) => x.textContent).join('|'), 'Semua|Sesuai (1)|Berbeda (1)|Belum pasti (2)');
  chip('didukung').click(); chip('belum_cukup').click(); assert.deepStrictEqual(vis(), ['bertentangan']); assert.strictEqual(w.localStorage.getItem('fs-filter'), '["bertentangan"]');
  chip('bertentangan').click(); assert.strictEqual(vis().length, 4, 'semua dimatikan = kembali semua');
  // jumlah pernyataan + nama tokoh pada mode teks
  const sel = d.getElementById('maxc'); assert.strictEqual(sel.value, '8'); sel.value = '3'; sel.dispatchEvent(new w.Event('change')); assert.strictEqual(w.localStorage.getItem('fs-max'), '3');
  d.getElementById('tspk').value = 'Pak Menteri'; d.getElementById('ttxt').value = 'Menurut data BPS tahun 2023 jumlah penduduk 278 juta jiwa dan terus naik.'; d.getElementById('tgo').click(); await wait(150);
  assert(posted[0][1].max === 3 && posted[0][1].speaker === 'Pak Menteri', 'mode teks mengirim max dan nama tokoh');
  // tampilan: ikon, tombol, teks bergerak, tema, riwayat, footer, bahasa
  assert.deepStrictEqual([...d.querySelectorAll('.trk .mi')].map((x) => x.querySelector('use').getAttribute('href')), ['#i-check', '#i-x', '#i-q', '#i-check', '#i-x', '#i-q']);
  assert(d.querySelectorAll('.trk span').length === 16 && !/\//.test(d.querySelector('.tick').textContent), 'teks bergerak 16 kalimat tanpa "/"');
  const pz = d.getElementById('pz'), tk = d.querySelector('.tick'); assert(pz.textContent.trim() === '' && !tk.contains(pz)); pz.click(); assert(tk.classList.contains('paused') && pz.classList.contains('on'));
  assert(d.querySelector('.nav-cta use').getAttribute('href') === '#i-puzzle' && d.querySelector('a.go2 use').getAttribute('href') === '#i-search');
  const tt = d.getElementById('tt'); tt.click(); assert.strictEqual(d.documentElement.getAttribute('data-theme'), 'light'); tt.click();
  assert(d.querySelector('a[href="/privasi.html"]') && /Built by JS/.test(d.body.textContent) && !/jssena|Surya/.test(d.body.textContent), 'footer: privacy dan kredit JS');
  const mt = d.querySelector('main').textContent; assert(!/klaim|transkrip/i.test(mt) && !/Gratis dipakai oleh|Gratis · Tanpa|\bMasuk\b|\bDaftar\b/.test(mt), 'tidak ada frasa lama');
  const hb = [...d.querySelectorAll('#hist .hi b')].map((x) => x.textContent); assert(d.getElementById('hist').style.display === 'grid' && hb.includes('Yakult Taklukkan 40 Negara') && hb.includes('Teks / berita'), 'riwayat tampil memakai grid: ' + hb);
  console.log('UI WEBSITE OK');
}

async function adminPage() {
  const calls = []; let comments = [{ id: 'a1', n: 'Spam <b>x</b>', k: 'bug', t: 'beli <script>alert(1)</script>', at: Date.now() }, { id: 'b2', n: 'Dina', k: 'saran', t: 'Bagus', at: Date.now() }];
  const dom = new JSDOM(rd('public', 'admin.html'), { runScripts: 'dangerously', url: 'http://localhost/admin.html', pretendToBeVisual: true, beforeParse(w) { w.confirm = () => true;
    w.fetch = async (u, o = {}) => { u = String(u); calls.push([u, o.method || 'GET', o.headers && o.headers['x-admin-token'], o.body]);
      if (u.startsWith('/api/health')) { const ok = o.headers && o.headers['x-admin-token'] === 'rahasia'; const b = { mode: 'hibrida', llm_aktif: ['groq'], pencarian: 'tavily', penyimpanan: 'upstash (permanen)', statistik: ok ? { total: { analisis: 4, selesai: 3 }, hari: { '2026-11-28': { analisis: 4, selesai: 3 } } } : 'butuh header x-admin-token' }; if (u.includes('llm=1')) b.uji_llm = { ok: true, penyedia: 'groq' }; return json(b); }
      if (u === '/api/comments' && o.method === 'DELETE') { comments = comments.filter((c) => c.id !== JSON.parse(o.body).id); return json({ ok: true }); }
      return json({ items: comments, total: comments.length }); } } });
  const w = dom.window, d = w.document; await wait(100);
  d.getElementById('tok').value = 'salah'; d.getElementById('go').click(); await wait(100);
  assert(d.getElementById('msg').textContent === 'Token salah.' && d.getElementById('panel').style.display === 'none', 'token salah ditolak');
  d.getElementById('tok').value = 'rahasia'; d.getElementById('go').click(); await wait(150);
  assert(d.getElementById('panel').style.display === 'block' && d.getElementById('st').textContent.includes('tavily') && d.getElementById('hari').textContent.includes('2026-11-28'), 'statistik tampil');
  assert(d.querySelectorAll('.cm').length === 2 && !d.querySelector('.cm script') && d.querySelector('.cm p').textContent.includes('<script>'), 'komentar tampil sebagai teks');
  d.querySelector('.cm .d').click(); await wait(150);
  const del = calls.find((c) => c[1] === 'DELETE'); assert(del && del[2] === 'rahasia' && JSON.parse(del[3]).id === 'a1' && d.querySelectorAll('.cm').length === 1, 'hapus komentar');
  d.getElementById('llm').click(); await wait(100); assert(d.getElementById('llmr').textContent.includes('AI bekerja'), 'uji AI');
  assert(/noindex/.test(rd('public', 'admin.html')) && /noindex/.test(rd('public', 'admin.html')), 'admin tidak diindeks');
  const pv = rd('public', 'privasi.html'); ['Penyedia AI', 'Vercel', 'localStorage', 'Disclaimer hasil', 'bukan berarti benar', 'tidak kami simpan'].forEach((x) => assert(pv.includes(x), 'privasi memuat: ' + x));
  console.log('UI ADMIN & PRIVASI OK');
}

function extHarness(saved, onSend) {
  const w = new JSDOM('<body><div class="ytp-progress-bar"></div></body>', { runScripts: 'outside-only', url: 'https://www.youtube.com/watch?v=AAAAAAAAAAA', pretendToBeVisual: true }).window;
  w.FS_SITE = 'https://x.test'; w.Element.prototype.scrollIntoView = () => {}; const sets = []; let onMsg;
  w.chrome = { storage: { local: { get: (k, cb) => cb(saved || {}), set: (o) => sets.push(o) }, onChanged: { addListener() {} } },
    runtime: { onMessage: { addListener: (f) => { onMsg = f; } }, sendMessage: (m, cb) => onSend(m, cb) } };
  w.addEventListener('message', (e) => { if (e.data && e.data.source === 'factscope-ui') w.dispatchEvent(new w.MessageEvent('message', { source: w, data: { source: 'factscope-main', ok: true, data: { videoId: 'AAAAAAAAAAA', title: 'T', text: '[0:00] a' } } })); });
  w.eval(rd('extension', 'ui.js')); return { w, sets, msg: (m) => onMsg(m, {}, () => {}), open: () => w.document.querySelector('.fs-btn').click() };
}
async function extension() {
  const sent = []; const h = extHarness({ fsSettings: { max: 3, theme: 'light' }, fsFilter: ['didukung', 'bertentangan'] }, (m, cb) => { sent.push(m); if (cb) cb({ ok: true, data: m.type === 'lookup' ? null : { ...DATA, suspect: true } }); });
  h.open(); await wait(400); const P = h.w.document.querySelector('.fs-panel');
  const lk = sent.find((m) => m.type === 'lookup'), an = sent.find((m) => m.type === 'analyze');
  assert(lk.max === 3 && an.payload.max === 3, 'panel mengirim max ke lookup dan analisis');
  assert.strictEqual(P.getAttribute('data-fs-theme'), 'light');
  assert(P.textContent.includes('Pemahaman sistem') && P.textContent.includes('tidak cocok dengan judul'), 'pemahaman dan peringatan mencurigakan');
  const evis = () => [...P.querySelectorAll('.fs-claim')].filter((x) => x.style.display !== 'none').map((x) => x.dataset.v);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(evis())), ['didukung', 'bertentangan'], 'pilihan status tersimpan dipakai');
  P.querySelector('.fs-chip[data-k=belum_cukup]').click(); assert.strictEqual(evis().length, 4); assert.strictEqual(JSON.stringify(h.sets.filter((s) => s.fsFilter).pop().fsFilter), '["didukung","bertentangan","belum_cukup"]');
  assert(P.querySelector('a.fs-src[href^="https://www.google.com/search"]') && P.querySelectorAll('.fs-m').length === 4, 'tautan cari sendiri dan label metode');
  // rentang waktu: satu ketukan, posisi video, dan penanda di bar putar
  const v = h.w.document.createElement('video'); h.w.document.body.appendChild(v); Object.defineProperty(v, 'currentTime', { value: 750 }); Object.defineProperty(v, 'duration', { value: 6310 });
  sent.length = 0; h.msg({ type: 'range' }); assert(P.textContent.includes('Posisi video sekarang: 12:30 / 1:45:10'));
  [...P.querySelectorAll('button')].find((b) => b.textContent === '10 menit ke depan').click(); await wait(300);
  const ra = sent.find((m) => m.type === 'analyze'); assert(ra && ra.payload.from === 750 && ra.payload.to === 1350 && ra.payload.max === 3, 'rentang sekali ketuk');
  assert(h.w.document.querySelector('.ytp-progress-bar .fs-dot'), 'penanda di bar putar');
  console.log('UI EXTENSION OK');
}

async function popup() {
  let store = {}; const chrome = { storage: { local: { get: (k, cb) => cb(JSON.parse(JSON.stringify(store))), set: (o, cb) => { Object.assign(store, o); cb && cb(); }, getBytesInUse: (a, cb) => cb && cb(0) }, onChanged: { addListener() {} } },
    runtime: { getManifest: () => ({ version: '1' }), sendMessage() {}, lastError: null }, tabs: { query: (q, cb) => cb([{ id: 1 }]), sendMessage() {} } };
  const html = rd('extension', 'popup.html'); assert(!/id="ver"/.test(html) && html.includes('class="tick"') && html.includes('Periksa seluruh video') && html.includes('How to use') && html.includes('Built by <b>JS</b>') && (html.match(/class="mi /g) || []).length === 6, 'isi popup');
  const w = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ''), { runScripts: 'outside-only', url: 'chrome-extension://x/popup.html' }).window;
  w.chrome = chrome; w.FS_SITE = 'https://x.test'; w.eval(rd('extension', 'config.js').replace(/^const |^let /gm, 'var ')); w.eval(rd('extension', 'popup.js')); await wait(200);
  const on = (id) => JSON.stringify([...w.document.querySelectorAll('#' + id + ' button.on')].map((b) => b.dataset.v));
  assert.strictEqual(on('maxc'), '["5"]'); w.document.querySelector('#maxc [data-v="8"]').click(); await wait(100); assert(JSON.stringify(store).includes('"max":8') && on('maxc') === '["8"]', 'popup menyimpan max');
  w.document.querySelector('#thm [data-v="light"]').click(); await wait(100); assert.strictEqual(w.document.documentElement.getAttribute('data-theme'), 'light');
  console.log('UI POPUP OK');
}

async function bridge() {
  const store = {}, calls = { create: [], remove: [], send: [] }; let listener;
  const chrome = { runtime: { onMessage: { addListener: (f) => { listener = f; } }, onInstalled: { addListener() {} } }, contextMenus: { create() {}, onClicked: { addListener() {} } },
    storage: { local: { get: async (k) => ({ [k]: store[k] }), set: async (o) => Object.assign(store, o) } },
    tabs: { create: async (o) => { calls.create.push(o); return { id: 77 }; }, remove: async (id) => { calls.remove.push(id); }, sendMessage: async (id, m) => { calls.send.push([id, m]); } } };
  vm.runInContext(rd('extension', 'background.js'), vm.createContext({ chrome, FS_SITE: 'https://fact.test', fetch: async () => ({}), console, setTimeout }));
  const call = (msg, sender) => new Promise((ok) => listener(msg, sender, ok));
  assert(!(await call({ type: 'siteAnalyze', id: 'AAAAAAAAAAA' }, { url: 'https://evil.test/', tab: { id: 5 } })).ok && !(await call({ type: 'siteAnalyze', id: 'bad' }, { url: 'https://fact.test/', tab: { id: 5 } })).ok, 'situs asing dan id tidak valid ditolak');
  assert((await call({ type: 'siteAnalyze', id: 'AAAAAAAAAAA' }, { url: 'https://fact.test/', tab: { id: 5 } })).ok && calls.create[0].active === false && calls.create[0].url.includes('factscope=auto'), 'tab latar belakang');
  await call({ type: 'autoDone', ok: true, data: { claims: [{ text: 'x' }] } }, { tab: { id: 77 } });
  assert(calls.remove[0] === 77 && calls.send[0][0] === 5 && calls.send[0][1].data.claims.length === 1, 'hasil diteruskan ke website, tab ditutup');
  // sisi website: extension ada -> memakai extension, tanpa memanggil server transkrip
  const html = rd('public', 'index.html').replace('<html lang="id">', '<html lang="id" data-factscope-ext="1">'); const urls = [];
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'http://localhost/?v=BBBBBBBBBBB', pretendToBeVisual: true, beforeParse(w) { w.fetch = async (u) => { urls.push(String(u)); return json({}, false, 404); }; } });
  const w = dom.window; w.addEventListener('message', (e) => { if (e.data && e.data.source === 'factscope-site') setTimeout(() => w.dispatchEvent(new w.MessageEvent('message', { source: w, data: { source: 'factscope-ext', type: 'result', id: e.data.id, ok: true, data: { ...DATA, videoId: e.data.id } } })), 80); });
  await wait(600); assert(!urls.some((u) => u.includes('/api/transcript')) && w.document.getElementById('res').textContent.includes('4 hal dicek'), 'website memakai extension');
  console.log('UI JEMBATAN OK');
}

(async () => { await website(); await adminPage(); await extension(); await popup(); await bridge(); console.log('UI OK'); process.exit(0); })().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
