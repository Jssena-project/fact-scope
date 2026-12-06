// Tes offline: fetch dipalsukan, tidak butuh internet atau API key.
const assert = require('assert');
const TRANSCRIPT = [
  '[00:00] halo guys selamat datang di channel saya jangan lupa subscribe ya',
  '[00:20] menurut data BPS tahun 2023 jumlah penduduk Indonesia mencapai 278 juta jiwa dan menjadi terbesar keempat di dunia',
  '[00:45] saya rasa ini bagus sekali menurut saya kita harus optimis ke depan',
  '[01:10] sebuah studi di Harvard menunjukkan bahwa vaksin campak menurunkan angka kematian anak hingga 73 persen',
  '[01:40] kayaknya besok bakal hujan deh',
  '[02:00] Gunung Everest adalah gunung tertinggi di dunia dengan ketinggian 8849 meter menurut survei tahun 2020',
].join('\n') + '\n' + 'x'.repeat(50);

const calls = []; const queries = []; let refinePrompt = '';
let llmMode = 'rotasi';
global.fetch = async (url, opts = {}) => {
  const u = String(url);
  calls.push(u);
  const json = (obj, status = 200, headers = {}) => ({ ok: status < 400, status, headers: { get: (k) => headers[k.toLowerCase()] || null }, json: async () => obj, text: async () => JSON.stringify(obj) });
  if (u.includes('news.google.com')) {
    queries.push(decodeURIComponent((u.match(/[?&]q=([^&]+)/) || [])[1] || ''));
    const xml = '<rss><channel><item><title>Penduduk Indonesia capai 278 juta jiwa - Kompas.com</title><link>https://news.google.com/rss/articles/abc</link><pubDate>Mon, 03 Jul 2023 07:00:00 GMT</pubDate><source url="https://www.kompas.com">Kompas.com</source></item><item><title>Obrolan forum soal penduduk</title><link>https://www.reddit.com/r/indonesia/x</link><source url="https://www.reddit.com">Reddit</source></item></channel></rss>';
    return { ok: true, status: 200, json: async () => ({}), text: async () => xml };
  }
  if (u.includes('turnbackhoax') || u.includes('duckduckgo')) return json([]);
  if (u.includes('mistral.ai')) return json({ error: { message: 'rate limit' } }, 429, { 'retry-after': '60' });
  if (u.includes('groq.com')) {
    const body = JSON.parse(opts.body);
    const prompt = body.messages[0].content;
    if (prompt.includes('KANDIDAT')) {
      refinePrompt = prompt;
      return json({ choices: [{ message: { content: '```json\n{"claims":[{"i":0,"text":"Penduduk Indonesia 278 juta jiwa pada 2023","speaker":"","topic":"jumlah penduduk","q1":"jumlah penduduk Indonesia 2023 BPS","q2":"Indonesia population 2023"}]}\n```' } }] });
    }
    return json({ choices: [{ message: { content: '{"verdict":"didukung","explanation":"Kompas melaporkan angka yang sama.","used":[0]}' } }] });
  }
  throw new Error('fetch tak terduga: ' + u);
};

function call(handler, body) {
  return new Promise((ok) => {
    const res = { headers: {}, setHeader() {}, end(s) { ok({ code: this.statusCode, body: JSON.parse(s) }); } };
    handler({ method: 'POST', body, headers: {}, socket: {} }, res);
  });
}

(async () => {
  const { selectCandidates, buildQuery } = require('../api/_claims');
  const c = selectCandidates(TRANSCRIPT, 10);
  console.log('kandidat:', c.map((x) => x.time + ' ' + x.score));
  assert(c.length >= 3, 'harus menemukan beberapa klaim');
  assert(!c.some((x) => /subscribe|kayaknya|menurut saya/i.test(x.text)), 'opini/sapaan harus terbuang');
  assert(c.some((x) => /278 juta/.test(x.text)), 'klaim angka harus terpilih');
  const { clean } = require('../api/_claims');
  assert.strictEqual(clean('0 detik[Musik] 0 detiktahun ini punya sejarah'), 'tahun ini punya sejarah');
  assert.strictEqual(clean('tunggu 5 detik lagi ya'), 'tunggu 5 detik lagi ya');
  const { fromEvents } = require('../api/transcript');
  const tx = fromEvents([{ tStartMs: 0, segs: [{ utf8: 'halo semua' }] }, { tStartMs: 12000, segs: [{ utf8: 'ini dua' }] }, { tStartMs: 65000, segs: [{ utf8: 'menit satu' }] }]);
  assert.strictEqual(tx, '[0:00] halo semua ini dua\n[1:05] menit satu');
  console.log('query:', buildQuery(c[0].text));

  // 1) Tanpa key sama sekali -> mode aturan, tidak menebak verdict
  ['MISTRAL','GROQ','CEREBRAS','OPENROUTER','GEMINI'].forEach((k) => delete process.env[k + '_API_KEY']);
  delete require.cache[require.resolve('../api/analyze.js')];
  let h = require('../api/analyze.js');
  let r = await call(h, { videoId: 'AAAAAAAAAAA', transcript: TRANSCRIPT });
  console.log('mode aturan:', r.code, JSON.stringify(r.body.engine), r.body.claims.map((x) => x.verdict + '/' + x.method));
  assert.strictEqual(r.code, 200);
  assert.strictEqual(r.body.engine.mode, 'aturan');
  assert(r.body.claims.every((x) => x.verdict === 'belum_cukup'), 'tanpa AI tidak boleh menebak');
  assert(r.body.claims.some((x) => x.sources.length), 'harus menyodorkan sumber');
  assert(r.body.claims.every((x) => x.sources.every((y) => !/reddit/.test(y.title))), 'sumber forum disaring');

  // 2) Mistral kena 429 -> otomatis pindah ke Groq
  process.env.MISTRAL_API_KEY = 'x'; process.env.GROQ_API_KEY = 'y';
  require('../api/_llm').resetCooldown();
  r = await call(h, { videoId: 'BBBBBBBBBBB', transcript: TRANSCRIPT });
  console.log('mode hibrida:', r.code, JSON.stringify(r.body.engine), r.body.claims.map((x) => x.verdict + '/' + x.method));
  assert.strictEqual(r.body.engine.mode, 'hibrida');
  assert(r.body.engine.llm.includes('groq'));
  assert(r.body.claims.some((x) => x.verdict === 'didukung' && x.sources.length));
  assert(/Sebelum:/.test(refinePrompt) && /KALIMAT:/.test(refinePrompt) && /berjudul|Sesudah:/.test(refinePrompt), 'AI diberi konteks sebelum/sesudah');
  assert(queries.includes('jumlah penduduk Indonesia 2023 BPS'), 'kueri hasil pemahaman AI dipakai mencari: ' + JSON.stringify(queries));

  // 3) cache: panggilan kedua tidak memanggil jaringan lagi
  const n = calls.length;
  r = await call(h, { videoId: 'BBBBBBBBBBB', transcript: TRANSCRIPT });
  assert(r.body.cached && calls.length === n, 'harus dari cache');

  // 4) semua LLM gagal -> tetap hasil (aturan), tidak di-cache
  process.env.GROQ_API_KEY = ''; delete process.env.GROQ_API_KEY;
  require('../api/_llm').resetCooldown();
  r = await call(h, { videoId: 'CCCCCCCCCCC', transcript: TRANSCRIPT });
  console.log('LLM gagal semua:', r.code, r.body.engine && r.body.engine.mode, r.body.claims.map((x) => x.verdict));
  assert.strictEqual(r.code, 200);
  assert(r.body.claims.every((x) => x.verdict === 'belum_cukup'));
  console.log('\nSEMUA TES LULUS');
})().catch((e) => { console.error('GAGAL:', e); process.exit(1); });
