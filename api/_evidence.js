// Pencarian bukti dari sumber gratis TANPA API key: Wikipedia dan PubMed.
// Google Fact Check hanya dipakai bila FACTCHECK_API_KEY diisi (opsional, gratis).
const { buildQuery, langHint, HEALTH } = require('./_claims');
const UA = 'FactScope/2.0 (open-source fact-check helper)';

async function http(url, asText, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: asText ? 'text/plain' : 'application/json' }, signal: ctrl.signal });
    if (!r.ok) return null;
    return asText ? await r.text() : await r.json();
  } catch (e) { return null; } finally { clearTimeout(t); }
}

const cut = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

async function wikipedia(query, lang, limit = 3) {
  if (!query) return [];
  const u = new URL('https://' + lang + '.wikipedia.org/w/api.php');
  const p = { action: 'query', format: 'json', generator: 'search', gsrsearch: query, gsrlimit: String(limit), gsrnamespace: '0',
    prop: 'extracts|info', exintro: '1', explaintext: '1', exlimit: String(limit), exchars: '700', inprop: 'url', origin: '*' };
  Object.keys(p).forEach((k) => u.searchParams.set(k, p[k]));
  const d = await http(u.toString());
  const pages = d && d.query && d.query.pages ? Object.values(d.query.pages) : [];
  return pages
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .filter((pg) => pg.extract && !/dapat merujuk ke|may refer to|disambiguasi/i.test(pg.extract))
    .map((pg) => ({ source: 'Wikipedia (' + lang + ')', title: pg.title, url: pg.fullurl, snippet: cut(pg.extract, 600) }));
}

async function pubmed(query, limit = 2) {
  if (!query) return [];
  const s = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi');
  s.searchParams.set('db', 'pubmed'); s.searchParams.set('retmode', 'json');
  s.searchParams.set('retmax', String(limit)); s.searchParams.set('sort', 'relevance'); s.searchParams.set('term', query);
  const d = await http(s.toString());
  const ids = (d && d.esearchresult && d.esearchresult.idlist) || [];
  const out = [];
  for (const id of ids.slice(0, limit)) {
    const f = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi');
    f.searchParams.set('db', 'pubmed'); f.searchParams.set('id', id); f.searchParams.set('rettype', 'abstract'); f.searchParams.set('retmode', 'text');
    const txt = await http(f.toString(), true);
    if (!txt) continue;
    const title = cut(txt.split(/\n\s*\n/).find((x) => x.trim().length > 15) || 'Artikel PubMed', 140).replace(/^\d+\.\s*/, '');
    out.push({ source: 'PubMed', title, url: 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/', snippet: cut(txt, 800) });
  }
  return out;
}

// TurnBackHoax (Mafindo): memakai API WordPress bila situsnya membukanya. Gagal = kosong (tidak mengganggu).
async function turnBackHoax(query) {
  if (!query) return [];
  const u = new URL('https://turnbackhoax.id/wp-json/wp/v2/posts');
  u.searchParams.set('search', query); u.searchParams.set('per_page', '2'); u.searchParams.set('_fields', 'title,link,excerpt');
  const d = await http(u.toString());
  if (!Array.isArray(d)) return [];
  const strip = (h) => cut(String(h || '').replace(/<[^>]*>/g, ' ').replace(/&[#\w]+;/g, ' '), 600);
  return d.filter((x) => x && x.link && /^https:\/\/(www\.)?turnbackhoax\.id\//.test(x.link))
    .map((x) => ({ source: 'TurnBackHoax', title: strip(x.title && x.title.rendered), url: x.link, snippet: strip(x.excerpt && x.excerpt.rendered) }));
}

async function factChecks(text) {
  const key = process.env.FACTCHECK_API_KEY;
  if (!key) return [];
  const u = new URL('https://factchecktools.googleapis.com/v1alpha1/claims:search');
  u.searchParams.set('query', text.slice(0, 250)); u.searchParams.set('languageCode', 'id');
  u.searchParams.set('pageSize', '3'); u.searchParams.set('key', key);
  const d = await http(u.toString());
  const out = [];
  for (const c of (d && d.claims) || []) {
    for (const cr of c.claimReview || []) {
      if (!/^https?:\/\//i.test(cr.url || '')) continue;
      out.push({
        publisher: cut((cr.publisher && (cr.publisher.name || cr.publisher.site)) || 'Lembaga cek fakta', 80),
        rating: cut(cr.textualRating, 80), title: cut(cr.title, 140), url: cr.url,
      });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

// kumpulkan bukti untuk satu klaim: { evidence:[{source,title,url,snippet}], factchecks:[...] }
async function gather(claim) {
  const q = claim.queryId || buildQuery(claim.text);
  const qEn = claim.queryEn || '';
  const hint = langHint(claim.text);
  const jobs = [];
  if (hint === 'id') jobs.push(wikipedia(q, 'id'));
  if (hint === 'en') jobs.push(wikipedia(q, 'en'));
  else if (qEn) jobs.push(wikipedia(qEn, 'en'));
  if (HEALTH.test(claim.text) && (qEn || hint === 'en')) jobs.push(pubmed(qEn || q));
  if (hint === 'id') jobs.push(turnBackHoax(q));
  const [fc, ...lists] = await Promise.all([factChecks(claim.text), ...jobs]);
  const seen = new Set();
  const evidence = [];
  for (const it of lists.flat()) {
    if (!it.url || seen.has(it.url)) continue;
    seen.add(it.url); evidence.push(it);
  }
  return { evidence: evidence.slice(0, 5), factchecks: fc };
}

module.exports = { turnBackHoax, gather, wikipedia, pubmed, factChecks };
