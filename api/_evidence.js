// Mengumpulkan bukti untuk satu pernyataan: pencarian web (sumber terpercaya diutamakan), cek fakta Indonesia, dan Google Fact Check (opsional).
const { buildQuery, langHint } = require('./_claims');
const { searchWeb, http, cut } = require('./_search');

// TurnBackHoax (Mafindo) lewat API WordPress bila situsnya membukanya. Gagal = kosong.
async function turnBackHoax(query) {
  if (!query) return [];
  const u = new URL('https://turnbackhoax.id/wp-json/wp/v2/posts');
  u.searchParams.set('search', query); u.searchParams.set('per_page', '2'); u.searchParams.set('_fields', 'title,link,excerpt');
  const d = await http(u.toString());
  if (!Array.isArray(d)) return [];
  const strip = (h) => cut(String(h || '').replace(/<[^>]*>/g, ' ').replace(/&[#\w]+;/g, ' '), 520);
  return d.filter((x) => x && x.link && /^https:\/\/(www\.)?turnbackhoax\.id\//.test(x.link))
    .map((x) => ({ source: 'turnbackhoax.id', tier: 2, title: strip(x.title && x.title.rendered), url: x.link, snippet: strip(x.excerpt && x.excerpt.rendered) }));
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
      out.push({ publisher: cut((cr.publisher && (cr.publisher.name || cr.publisher.site)) || 'Lembaga cek fakta', 80), rating: cut(cr.textualRating, 80), title: cut(cr.title, 140), url: cr.url });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

// { evidence:[{source,tier,title,url,snippet}], factchecks:[...] }
async function gather(claim) {
  const hint = langHint(claim.text);
  const qs = claim.queries && claim.queries.length ? claim.queries
    : (claim.title ? [buildQuery(claim.title, 3) + ' ' + buildQuery(claim.text, 5), buildQuery(claim.text, 7)] : [buildQuery(claim.text, 7)]);
  const [fc, web, hoax] = await Promise.all([factChecks(claim.text), searchWeb(qs, hint), hint === 'id' ? turnBackHoax(qs[0]) : Promise.resolve([])]);
  const seen = new Set(), evidence = [];
  for (const e of [...hoax, ...web.map((w) => ({ source: w.host, tier: w.tier, title: w.title, url: w.url, snippet: w.snippet }))]) {
    if (!e.url || seen.has(e.url)) continue;
    seen.add(e.url); evidence.push(e);
  }
  return { evidence: evidence.slice(0, 6), factchecks: fc };
}

module.exports = { turnBackHoax, gather, factChecks };
