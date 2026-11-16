// Memilih klaim yang layak dicek TANPA AI: pakai aturan sederhana (angka, persen, tahun, lembaga, kata kunci klaim).
const STOP = new Set(('yang dan di ke dari ini itu untuk dengan pada adalah akan juga atau tapi tetapi karena sebagai dalam oleh sudah telah ada tidak bukan saya kami kita kamu anda dia mereka nya lebih sangat bisa dapat para saat jika kalau maka agar supaya hanya masih lagi udah gak nggak ga ya sih deh dong kan lah the a an and or of to in on for with is are was were be been this that these those it its as at by from have has had not but if then so than too very can will just about into over after before also they we you he she his her their our your').split(' '));

const TRIGGER = /\b(menurut|penelitian|studi|survei|survey|data|laporan|terbukti|ilmuwan|peneliti|para ahli|badan|kementerian|pemerintah|who|bps|pbb|un|nasa|according to|study|studies|research|researchers|report|scientists|percent|million|billion|trillion|persen|juta|miliar|triliun|ribu)\b/i;
const SUPER = /\b(terbesar|terbanyak|tertinggi|terendah|termurah|termahal|pertama|satu-satunya|rekor|selalu|tidak pernah|never|always|largest|highest|lowest|first|only|record)\b/i;
const OPINION = /\b(menurut saya|menurutku|kayaknya|sepertinya|kelihatannya|i think|i believe|in my opinion|subscribe|like dan|jangan lupa|halo|hai guys|selamat datang|welcome back|sponsor|link di deskripsi|terima kasih)\b/i;
const MONEY = /(\brp\b|rupiah|dolar|dollar|euro|usd|\$)/i;

// Bersihkan sisa penanda dari panel transkrip YouTube: "0 detiktahun ini", "[Musik]", "[Tepuk tangan]".
// Label waktu asli menempel langsung ke kata berikutnya (tanpa spasi), sedangkan kalimat biasa ("5 detik lagi") ada spasi.
function clean(s) {
  return String(s)
    .replace(/(?:\d+\s*jam,?\s*)?(?:\d+\s*menit,?\s*)?\d+\s*detik(?=[\p{L}\[])/giu, ' ')
    .replace(/\[[^\]\n]{1,30}\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// rapikan kalimat lisan untuk ditampilkan: buang kata pengisi, huruf besar di awal, titik di akhir
function tidy(s) {
  let t = String(s).replace(/\b(nah|sih|deh|dong|lah|tuh|loh|kok|nih|eh|hmm|ehm)\b/gi, ' ').replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
  if (!t) return String(s).trim();
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?]$/.test(t) ? t : t + '.';
}

function parseTranscript(text) {
  const parts = String(text).split(/\n(?=\[\d)/);
  const segs = [];
  for (const p of parts) {
    const m = p.trim().match(/^\[([\d:]+)\]\s*([\s\S]*)$/);
    const body = clean(m ? m[2] : p);
    if (body) segs.push({ time: m ? m[1] : '', body });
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

// kembalikan kandidat klaim terbaik (sudah dibuang yang mirip), urut skor tertinggi.
// Setiap kandidat membawa kalimat sebelum/sesudahnya sebagai KONTEKS supaya maksudnya bisa dipahami.
function selectCandidates(text, max = 12, minScore = 2.5, title = '') {
  const all = [], cands = [], tk = new Set(keywords(title).map((x) => x.low));
  for (const seg of parseTranscript(text)) {
    for (const s of splitSentences(seg.body)) {
      all.push({ text: s, time: seg.time });
      const sc = score(s);
      if (sc >= minScore) { const ov = keywords(s).filter((x) => tk.has(x.low)).length; cands.push({ text: s, time: seg.time, score: sc + Math.min(3, ov * 1.5), idx: all.length - 1 }); }   // yang terkait judul video diutamakan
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
  return picked.map(({ _k, idx, ...rest }) => ({
    ...rest,
    before: all.slice(Math.max(0, idx - 3), idx).map((x) => x.text),
    after: all.slice(idx + 1, idx + 3).map((x) => x.text),
    paragraph: all.slice(Math.max(0, idx - 6), idx + 5).map((x) => x.text).join(' ').slice(0, 1400),   // satu paragraf penuh bila konteks singkat belum cukup
  }));
}

// cuplikan seluruh video (awal + sampel merata) untuk memahami topik dan tokoh
function sampleTranscript(text, maxChars = 4500) {
  const sents = [];
  for (const seg of parseTranscript(text)) for (const s of splitSentences(seg.body)) sents.push(s);
  if (sents.join(' ').length <= maxChars) return sents.join(' ');
  const out = []; let len = 0;
  const head = Math.min(12, sents.length);
  for (let i = 0; i < head; i++) { out.push(sents[i]); len += sents[i].length + 1; }
  const rest = sents.slice(head), step = Math.max(1, Math.ceil(rest.length / Math.max(1, Math.floor((maxChars - len) / 140))));
  for (let i = 0; i < rest.length && len < maxChars; i += step) { out.push(rest[i]); len += rest[i].length + 1; }
  return out.join(' ').slice(0, maxChars);
}

// susun kueri pencarian pendek dari kalimat klaim
function buildQuery(text, max = 7) {
  const kws = keywords(text);
  const rank = (k) => (/^[A-Z]/.test(k.raw) ? 3 : 0) + (/^(19|20)\d{2}$/.test(k.low) ? 1 : 0) + Math.min(k.low.length, 10) / 10;
  const top = kws.map((k, i) => ({ k, i, r: rank(k) })).sort((a, b) => b.r - a.r).slice(0, max).sort((a, b) => a.i - b.i);
  return top.map((x) => x.k.raw).join(' ');
}

// Tebak bahasa klaim. Pengguna utama berbahasa Indonesia, jadi 'en' hanya bila kata Inggris lebih dominan.
const ID_W = /\b(yang|dan|di|ke|dari|untuk|dengan|pada|adalah|akan|juga|atau|karena|sebagai|dalam|oleh|sudah|telah|tidak|bukan|ini|itu|para|saat|jika|jumlah|menurut|mencapai|sebesar|tahun|persen|juta|miliar|penduduk|negara|pemerintah|orang|bisa|dapat|lebih)\b/gi;
const EN_W = /\b(the|and|of|to|in|is|are|was|were|that|this|with|for|on|by|from|has|have|had|will|which|their|percent|million|billion|according)\b/gi;
function langHint(text) {
  const i = (String(text).match(ID_W) || []).length, e = (String(text).match(EN_W) || []).length;
  return e > i ? 'en' : 'id';
}

const HEALTH = /\b(kesehatan|obat|vaksin|kanker|diabetes|penyakit|virus|bakteri|gizi|vitamin|jantung|tekanan darah|health|disease|cancer|vaccine|drug|vitamin|diet|covid|infection|symptom|gejala)\b/i;

const toSec = (t) => String(t).split(':').reduce((a, n) => a * 60 + (Number(n) || 0), 0);
// ambil hanya bagian transkrip yang beredar di rentang [from, to] detik. Kosong bila transkrip tak bertanda waktu.
function sliceTranscript(text, from, to) {
  const segs = parseTranscript(text).filter((x) => x.time);
  const out = [];
  segs.forEach((x, i) => {
    const start = toSec(x.time), end = i + 1 < segs.length ? toSec(segs[i + 1].time) : Infinity;
    if (end > from && start <= to) out.push('[' + x.time + '] ' + x.body);
  });
  return out.join('\n');
}

module.exports = { sampleTranscript, sliceTranscript, tidy, clean, parseTranscript, selectCandidates, buildQuery, keywords, langHint, HEALTH, score };
