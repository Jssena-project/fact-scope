// Pemanggil LLM dengan rotasi beberapa penyedia gratis (semua format OpenAI-compatible).
// Isi key untuk penyedia yang mau dipakai. Tidak ada key = fitur LLM mati, sistem tetap jalan (mode aturan).
const { bump } = require('./_stats');
const PROVIDERS = {
  mistral:    { env: 'MISTRAL_API_KEY',    url: 'https://api.mistral.ai/v1/chat/completions',                          model: 'mistral-small-latest',          modelEnv: 'MISTRAL_MODEL' },
  groq:       { env: 'GROQ_API_KEY',       url: 'https://api.groq.com/openai/v1/chat/completions',                     model: 'llama-3.3-70b-versatile',       modelEnv: 'GROQ_MODEL' },
  cerebras:   { env: 'CEREBRAS_API_KEY',   url: 'https://api.cerebras.ai/v1/chat/completions',                         model: 'llama-3.3-70b',                 modelEnv: 'CEREBRAS_MODEL' },
  openrouter: { env: 'OPENROUTER_API_KEY', url: 'https://openrouter.ai/api/v1/chat/completions',                       model: 'meta-llama/llama-3.3-70b-instruct:free', modelEnv: 'OPENROUTER_MODEL' },
  gemini:     { env: 'GEMINI_API_KEY',     url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.5-flash',          modelEnv: 'GEMINI_MODEL' },
};
const cooldown = new Map(); // nama -> waktu (ms) kapan boleh dicoba lagi

function order() {
  const want = (process.env.LLM_ORDER || 'mistral,groq,cerebras,openrouter,gemini').split(',').map((s) => s.trim()).filter((n) => PROVIDERS[n]);
  return want.filter((n) => process.env[PROVIDERS[n].env]);
}
const available = () => order().length > 0;

async function one(name, messages, maxTokens) {
  const p = PROVIDERS[name];
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 40000);
  try {
    const r = await fetch(p.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env[p.env] },
      body: JSON.stringify({ model: process.env[p.modelEnv] || p.model, messages, temperature: 0.1, max_tokens: maxTokens }),
      signal: ctrl.signal,
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error((d.error && (d.error.message || d.error)) || ('HTTP ' + r.status));
      e.status = r.status; e.retryAfter = Number(r.headers.get('retry-after')) || 0;
      throw e;
    }
    const text = d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
    if (!text) throw Object.assign(new Error('Jawaban kosong'), { status: 502 });
    return String(text);
  } finally { clearTimeout(t); }
}

// kembalikan { text, provider }. Lempar error bila semua penyedia gagal.
async function chat(messages, maxTokens = 700) {
  const names = order();
  if (!names.length) throw Object.assign(new Error('Tidak ada API key LLM yang diatur.'), { status: 0, none: true });
  let last, any429 = false;
  for (const name of names) {
    if ((cooldown.get(name) || 0) > Date.now()) continue;
    try {
      return { text: await one(name, messages, maxTokens), provider: name };
    } catch (e) {
      last = e;
      await bump(e.status === 429 ? 'llm_429_' + name : 'llm_error_' + name);
      if (e.status === 429) { any429 = true; cooldown.set(name, Date.now() + Math.max(e.retryAfter, 30) * 1000); }
      else if (e.status === 401 || e.status === 403) cooldown.set(name, Date.now() + 10 * 60 * 1000);
      else cooldown.set(name, Date.now() + 10 * 1000);
      console.error('llm', name, e.status || '', String(e.message).slice(0, 120));
    }
  }
  const err = new Error(last ? last.message : 'Semua penyedia LLM sedang istirahat (kuota).');
  err.status = any429 || !last ? 429 : 502;
  throw err;
}

function resetCooldown() { cooldown.clear(); }
module.exports = { chat, available, order, resetCooldown, PROVIDERS };
