// Pencarian web umum + pemeringkat kepercayaan sumber. Tanpa Wikipedia/PubMed khusus.
// Urutan penyedia: Tavily (TAVILY_API_KEY, gratis 1.000 kredit/bulan) -> Serper (SERPER_API_KEY) -> tanpa key (Google News RSS, DuckDuckGo).
const { bump } = require('./_stats');
const UA = 'Mozilla/5.0 (compatible; FactScope/2.0; +fact-check helper)';
const cut = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

async function http(url, asText, ms, init) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms || 9000);
  try {
    const r = await fetch(url, Object.assign({ headers: { 'User-Agent': UA, Accept: asText ? 'text/html,application/xml,text/plain' : 'application/json' }, signal: ctrl.signal }, init || {}));
    if (!r.ok) return null;
    return asText ? await r.text() : await r.json();
  } catch (e) { return null; } finally { clearTimeout(t); }
}

// ---------- tingkat kepercayaan sumber ----------
const T3 = /(\.go\.id|\.gov|\.mil|\.int|\.edu|\.ac\.id)$|(^|\.)(who\.int|un\.org|worldbank\.org|imf\.org|oecd\.org|nih\.gov|cdc\.gov|bps\.go\.id|bi\.go\.id|ojk\.go\.id|idx\.co\.id)$/;
const T2 = /(^|\.)(kompas\.com|kompas\.id|tempo\.co|antaranews\.com|cnnindonesia\.com|cnbcindonesia\.com|bisnis\.com|kontan\.co\.id|katadata\.co\.id|thejakartapost\.com|liputan6\.com|detik\.com|tirto\.id|mediaindonesia\.com|republika\.co\.id|reuters\.com|apnews\.com|bbc\.com|bbc\.co\.uk|theguardian\.com|nytimes\.com|wsj\.com|ft\.com|bloomberg\.com|economist\.com|nature\.com|science\.org|thelancet\.com|bmj\.com|britannica\.com|turnbackhoax\.id|cekfakta\.com|snopes\.com|factcheck\.org|politifact\.com|fullfact\.org|afp\.com)$/;
const BLOCK = /(^|\.)(reddit\.com|quora\.com|facebook\.com|fb\.com|instagram\.com|tiktok\.com|twitter\.com|x\.com|youtube\.com|youtu\.be|pinterest\.com|linkedin\.com|t\.me|telegram\.org|kaskus\.co\.id|brainly\.co\.id|brainly\.com|scribd\.com|slideshare\.net)$/;
const LOW = /(^|\.)(wikipedia\.org|blogspot\.com|wordpress\.com|medium\.com|substack\.com)$/;
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } };
function tierOf(host) {
  if (!host || BLOCK.test(host)) return 0;
  if (T3.test(host)) return 3;
  if (T2.test(host)) return 2;
  if (LOW.test(host)) return 0.5;
  return 1;
}

// ---------- penyedia ----------
async function viaTavily(q) {
  const key = process.env.TAVILY_API_KEY; if (!key) return [];
  const d = await http('https://api.tavily.com/search', false, 15000, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ query: q, search_depth: 'basic', max_results: 8, include_answer: false, exclude_domains: ['reddit.com', 'quora.com', 'facebook.com', 'instagram.com', 'tiktok.com', 'x.com', 'youtube.com', 'pinterest.com'] }) });
  return ((d && d.results) || []).map((r) => ({ title: cut(r.title, 140), url: r.url, snippet: cut(r.content, 520) }));
}
async function viaSerper(q) {
  const key = process.env.SERPER_API_KEY; if (!key) return [];
  const d = await http('https://google.serper.dev/search', false, 12000, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-KEY': key }, body: JSON.stringify({ q, gl: 'id', hl: 'id', num: 8 }) });
  return ((d && d.organic) || []).map((r) => ({ title: cut(r.title, 140), url: r.link, snippet: cut(r.snippet, 520) }));
}
const dec = (s) => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
async function viaGoogleNews(q, lang) {
  const id = lang !== 'en';
  const x = await http('https://news.google.com/rss/search?q=' + encodeURIComponent(q) + (id ? '&hl=id&gl=ID&ceid=ID:id' : '&hl=en&gl=US&ceid=US:en'), true, 9000);
  if (!x) return [];
  return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 8).map((m) => {
    const b = m[1], g = (re) => (b.match(re) || [])[1];
    const src = g(/<source[^>]*url="([^"]+)"/), name = dec(g(/<source[^>]*>([\s\S]*?)<\/source>/)), date = dec(g(/<pubDate>([\s\S]*?)<\/pubDate>/));
    const title = cut(dec(g(/<title>([\s\S]*?)<\/title>/)), 160);
    return { title, url: dec(g(/<link>([\s\S]*?)<\/link>/)).trim(), host: hostOf(src), snippet: cut(title + (name ? ' (' + name + ')' : '') + (date ? ' - ' + date.slice(5, 16) : ''), 300) };
  });
}
async function viaDuck(q) {
  const x = await http('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q), true, 9000);
  if (!x) return [];
  const sn = [...x.matchAll(/<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => cut(dec(m[1]), 300));
  return [...x.matchAll(/<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].slice(0, 8).map((m, i) => {
    let u = m[1].replace(/&amp;/g, '&'); const g = u.match(/uddg=([^&]+)/); if (g) u = decodeURIComponent(g[1]); else if (u.startsWith('//')) u = 'https:' + u;
    return { title: cut(dec(m[2]), 140), url: u, snippet: sn[i] || '' };
  });
}

function rank(list) {
  const seen = new Set(), out = [];
  for (const r of list) {
    if (!/^https:\/\//.test(r.url || '')) continue;
    const host = r.host || hostOf(r.url), tier = tierOf(host), k = r.url;
    if (!tier || seen.has(k)) continue;
    seen.add(k); out.push(Object.assign({}, r, { host, tier }));
  }
  return out.map((r, i) => ({ r, i })).sort((a, b) => b.r.tier - a.r.tier || a.i - b.i).map((x) => x.r);
}

// cari dengan beberapa kueri, kembalikan sumber terbaik (terpercaya dulu)
async function searchWeb(queries, lang) {
  const qs = [...new Set((queries || []).map((q) => cut(q, 120)).filter(Boolean))].slice(0, 2);
  let all = [];
  for (const q of qs) {
    let r = [], via = '';
    for (const [name, fn] of [['tavily', () => viaTavily(q)], ['serper', () => viaSerper(q)], ['gnews', () => viaGoogleNews(q, lang)], ['ddg', () => viaDuck(q)]]) {
      r = await fn(); if (r.length) { via = name; break; }
    }
    if (via) await bump('cari_' + via);
    all = all.concat(r);
    if (rank(all).filter((x) => x.tier >= 2).length >= 3) break;      // cukup sumber andal
  }
  const final = rank(all).slice(0, 6);
  if (!final.length) await bump('pencarian_kosong');
  return final;
}

module.exports = { searchWeb, http, cut, tierOf, rank, hostOf };
