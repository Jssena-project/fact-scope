const assert = require('assert');
process.env.GROQ_API_KEY = 'k';
let ok = true;
global.fetch = async (u) => { u = String(u);
  if (u.includes('groq.com')) return ok ? { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: 'OK' } }] }) } : { ok: false, status: 401, headers: { get: () => null }, json: async () => ({ error: { message: 'Invalid API Key' } }) };
  return { ok: true, status: 200, json: async () => ({}), text: async () => '' }; };
const call = (url) => new Promise((done) => { const res = { setHeader() {}, end(s) { done(JSON.parse(s)); } }; require('../api/health.js')({ url, method: 'GET', headers: {} }, res); });
(async () => {
  let r = await call('/api/health'); assert(!('uji_llm' in r) && r.llm_aktif.includes('groq'), 'tanpa ?llm=1 tidak memanggil AI');
  r = await call('/api/health?llm=1'); assert(r.uji_llm.ok === true && r.uji_llm.penyedia === 'groq', 'key bekerja');
  ok = false; require('../api/_llm').resetCooldown();
  r = await call('/api/health?llm=1'); assert(r.uji_llm.ok === false && /Invalid API Key/.test(r.uji_llm.error), 'pesan error key tampil: ' + JSON.stringify(r.uji_llm));
  console.log('HEALTH OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
