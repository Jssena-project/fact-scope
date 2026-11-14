// Memilih klaim yang layak dicek TANPA AI: pakai aturan sederhana (angka, persen, tahun, lembaga, kata kunci klaim).
const STOP = new Set(('yang dan di ke dari ini itu untuk dengan pada adalah akan juga atau tapi tetapi karena sebagai dalam oleh sudah telah ada tidak bukan saya kami kita kamu anda dia mereka nya lebih sangat bisa dapat para saat jika kalau maka agar supaya hanya masih lagi udah gak nggak ga ya sih deh dong kan lah the a an and or of to in on for with is are was were be been this that these those it its as at by from have has had not but if then so than too very can will just about into over after before also they we you he she his her their our your').split(' '));

const TRIGGER = /\b(menurut|penelitian|studi|survei|survey|data|laporan|terbukti|ilmuwan|peneliti|para ahli|badan|kementerian|pemerintah|who|bps|pbb|un|nasa|according to|study|studies|research|researchers|report|scientists|percent|million|billion|trillion|persen|juta|miliar|triliun|ribu)\b/i;
const SUPER = /\b(terbesar|terbanyak|tertinggi|terendah|termurah|termahal|pertama|satu-satunya|rekor|selalu|tidak pernah|never|always|largest|highest|lowest|first|only|record)\b/i;
const OPINION = /\b(menurut saya|menurutku|kayaknya|sepertinya|kelihatannya|i think|i believe|in my opinion|subscribe|like dan|jangan lupa|halo|hai guys|selamat datang|welcome back|sponsor|link di deskripsi|terima kasih)\b/i;
const MONEY = /(\brp\b|rupiah|dolar|dollar|euro|usd|\$)/i;

function parseTranscript(text) {
  const parts = String(text).split(/\n(?=\[\d)/);
  const segs = [];
  for (const p of parts) {
    const m = p.trim().match(/^\[([\d:]+)\]\s*([\s\S]*)$/);
    if (m) segs.push({ time: m[1], body: m[2] });
    else if (p.trim()) segs.push({ time: '', body: p.trim() });
  }
  return segs;
}

function splitSentences(body) {
  const out = [];
  for (const piece of body.split(/(?<=[.!?…])\s+/)) {
    const words = piece.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    // caption otomatis sering tanpa tanda baca: potong tiap ~28 kata
    for (let i = 0; i < words.length; i += 28) out.push(words.slice(i, i + 28).join(' '));
  }
  return out;
}

function tokens(s) {
  return String(s).replace(/[^\p{L}\p{N}\s%.,-]/gu, ' ').split(/\s+/)
    .map((w) => w.replace(/^[.,-]+|[.,-]+$/g, '')).filter(Boolean);
}

function keywords(s) {
  const seen = new Set();
  const out = [];
  for (const raw of tokens(s)) {
    const low = raw.toLowerCase();
    if (low.length < 3 || STOP.has(low) || /^\d+([.,]\d+)?%?$/.test(low) && !/^(19|20)\d{2}$/.test(low)) continue;
    if (seen.has(low)) continue;
    seen.add(low);
    out.push({ raw, low });
  }
  return out;
}

function score(s) {
  const words = s.split(/\s+/);
  if (words.length < 6) return -3;
  let sc = 0;
  if (/\d/.test(s)) sc += 2;
  if (/%|\bpersen\b|\bpercent\b/i.test(s)) sc += 2;
  if (/\b(19|20)\d{2}\b/.test(s)) sc += 1;
  if (MONEY.test(s)) sc += 1.5;
  if (TRIGGER.test(s)) sc += 1.5;
  if (SUPER.test(s)) sc += 1;
  const ents = words.slice(1).filter((w) => /^[A-Z][a-zA-Z]{2,}$/.test(w) || /^[A-Z]{2,6}$/.test(w)).length;
  if (ents >= 2) sc += 1;
  if (OPINION.test(s)) sc -= 3;
  if (/\?\s*$/.test(s)) sc -= 2;
  return sc;
}

function jaccard(a, b) {
  const A = new Set(a), B = new Set(b);
  let i = 0;
  A.forEach((x) => { if (B.has(x)) i++; });
  const u = A.size + B.size - i;
  return u ? i / u : 0;
}

// kembalikan kandidat klaim terbaik (sudah dibuang yang mirip), urut skor tertinggi
function selectCandidates(text, max = 12, minScore = 2.5) {
  const cands = [];
  for (const seg of parseTranscript(text)) {
    for (const s of splitSentences(seg.body)) {
      const sc = score(s);
      if (sc >= minScore) cands.push({ text: s, time: seg.time, score: sc });
    }
  }
  cands.sort((a, b) => b.score - a.score);
  const picked = [];
  for (const c of cands) {
    const k = keywords(c.text).map((x) => x.low);
    if (picked.some((p) => jaccard(k, p._k) > 0.6)) continue;
    picked.push({ ...c, _k: k });
    if (picked.length >= max) break;
  }
  return picked.map(({ _k, ...rest }) => rest);
}

// susun kueri pencarian pendek dari kalimat klaim
function buildQuery(text, max = 7) {
  const kws = keywords(text);
  const rank = (k) => (/^[A-Z]/.test(k.raw) ? 3 : 0) + (/^(19|20)\d{2}$/.test(k.low) ? 1 : 0) + Math.min(k.low.length, 10) / 10;
  const top = kws.map((k, i) => ({ k, i, r: rank(k) })).sort((a, b) => b.r - a.r).slice(0, max).sort((a, b) => a.i - b.i);
  return top.map((x) => x.k.raw).join(' ');
}

function langHint(text) {
  return /\b(yang|dan|dengan|untuk|adalah|tidak|ini|itu|dari|pada|akan|karena)\b/i.test(text) ? 'id' : 'en';
}

const HEALTH = /\b(kesehatan|obat|vaksin|kanker|diabetes|penyakit|virus|bakteri|gizi|vitamin|jantung|tekanan darah|health|disease|cancer|vaccine|drug|vitamin|diet|covid|infection|symptom|gejala)\b/i;

module.exports = { parseTranscript, selectCandidates, buildQuery, keywords, langHint, HEALTH, score };
