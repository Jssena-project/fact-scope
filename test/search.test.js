const assert = require('assert');
['TAVILY_API_KEY', 'SERPER_API_KEY'].forEach((k) => delete process.env[k]);
const { tierOf, rank, searchWeb } = require('../api/_search');
const calls = [];
global.fetch = async (url, o = {}) => { const u = String(url); calls.push(u);
  const ok = (b, text) => ({ ok: true, status: 200, json: async () => b, text: async () => text || '' });
  if (u.includes('api.tavily.com')) return ok({ results: [{ title: 'BPS: Penduduk 2023', url: 'https://www.bps.go.id/x', content: 'Jumlah penduduk 278 juta.' }, { title: 'Wikipedia', url: 'https://id.wikipedia.org/wiki/X', content: 'x' }, { title: 'Forum', url: 'https://www.reddit.com/r/a', content: 'x' }, { title: 'Blog', url: 'https://contoh.com/post', content: 'x' }] });
  if (u.includes('news.google.com')) return ok({}, '<rss><channel><item><title>Berita A - Tempo.co</title><link>https://news.google.com/rss/articles/1</link><source url="https://www.tempo.co">Tempo.co</source></item></channel></rss>');
  if (u.includes('duckduckgo')) return ok({}, '<a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fwww.antaranews.com%2Fberita%2F1&rut=x">Antara berita</a><a class="result__snippet">cuplikan antara</a>');
  throw new Error('tak terduga ' + u); };
(async () => {
  assert.deepStrictEqual(['bps.go.id', 'kemenkeu.go.id', 'who.int', 'kompas.com', 'reuters.com', 'turnbackhoax.id', 'contoh.com', 'id.wikipedia.org', 'reddit.com', 'www.youtube.com'].map(tierOf), [3, 3, 3, 2, 2, 2, 1, 0.5, 0, 0], 'tingkat kepercayaan');
  assert(rank([{ url: 'https://a.com/1', title: 'a' }, { url: 'https://bps.go.id/1', title: 'b' }, { url: 'https://reddit.com/1', title: 'c' }, { url: 'https://kompas.com/1', title: 'd' }]).map((x) => x.tier).join() === '3,2,1', 'urut: resmi, media, lain; forum dibuang');
  // tanpa key: Google News RSS dipakai, dan Wikipedia/PubMed tidak dipanggil sama sekali
  let r = await searchWeb(['penduduk indonesia 2023'], 'id');
  assert(r.length === 1 && r[0].host === 'tempo.co' && r[0].tier === 2 && !calls.some((u) => /wikipedia|eutils|pubmed/.test(u)), 'keyless: Google News');
  // dengan Tavily: sumber resmi di atas, forum dibuang, Wikipedia di urutan bawah
  process.env.TAVILY_API_KEY = 'k'; calls.length = 0;
  r = await searchWeb(['penduduk indonesia 2023', 'indonesia population 2023'], 'id');
  assert(r[0].host === 'bps.go.id' && r[0].tier === 3 && !r.some((x) => /reddit/.test(x.url)) && r[r.length - 1].host.includes('wikipedia'), 'Tavily terurut: ' + r.map((x) => x.host + ':' + x.tier).join(','));
  assert(calls.filter((u) => u.includes('tavily')).length === 2, 'hanya 1 sumber andal: kueri kedua ikut dicoba');
  // bila kueri pertama sudah memberi >= 3 sumber andal, kueri kedua tidak dipakai (hemat kredit)
  const base = global.fetch; calls.length = 0;
  global.fetch = async (u, o) => (String(u).includes('api.tavily.com') ? (calls.push(String(u)), { ok: true, status: 200, json: async () => ({ results: ['bps.go.id', 'kompas.com', 'tempo.co'].map((h) => ({ title: h, url: 'https://' + h + '/a', content: 'x' })) }), text: async () => '' }) : base(u, o));
  r = await searchWeb(['q satu', 'q dua'], 'id');
  assert(calls.length === 1 && r.length === 3, 'berhenti setelah cukup sumber andal: ' + calls.length);
  global.fetch = base;
  // Tavily gagal (kredit habis) -> jatuh ke Google News
  delete process.env.TAVILY_API_KEY;
  // DuckDuckGo hanya bila Google News kosong
  const orig = global.fetch; global.fetch = async (u, o) => (String(u).includes('news.google.com') ? { ok: true, status: 200, json: async () => ({}), text: async () => '<rss></rss>' } : orig(u, o));
  r = await searchWeb(['berita'], 'id'); assert(r.length === 1 && r[0].host === 'antaranews.com' && r[0].tier === 2, 'cadangan DuckDuckGo');
  console.log('SEARCH OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
