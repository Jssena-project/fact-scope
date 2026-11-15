const assert = require('assert');
delete process.env.SUPADATA_API_KEY;
const long = 'kalimat panjang untuk pengujian transkrip. '.repeat(10);
let direct = false, calls = [];
global.fetch = async (u, o) => { u = String(u); calls.push(u);
  if (u.includes('youtubei')) return { ok: true, status: 200, json: async () => (direct ? { captions: { playerCaptionsTracklistRenderer: { captionTracks: [{ languageCode: 'id', baseUrl: 'https://www.youtube.com/api/timedtext?x=1' }] } } } : { playabilityStatus: { status: 'LOGIN_REQUIRED' } }) };
  if (u.includes('timedtext')) return { ok: true, status: 200, json: async () => ({ events: [{ tStartMs: 0, segs: [{ utf8: long }] }] }) };
  if (u.includes('supadata')) return { ok: true, status: 200, json: async () => ({ content: [{ text: long, offset: 0 }, { text: 'lanjutan', offset: 65000 }] }) };
  throw new Error('fetch tak terduga ' + u); };
const call = (id) => new Promise((ok) => { const res = { setHeader() {}, end(s) { ok({ code: this.statusCode, body: JSON.parse(s) }); } }; require('../api/transcript.js')({ method: 'GET', url: '/api/transcript?id=' + id }, res); });
(async () => {
  let r = await call('AAAAAAAAAAA'); assert.strictEqual(r.code, 404, 'tanpa key dan YouTube memblokir: 404');
  process.env.SUPADATA_API_KEY = 'k';
  r = await call('BBBBBBBBBBB'); assert(r.code === 200 && r.body.source === 'supadata' && /^\[0:00\]/.test(r.body.transcript) && r.body.transcript.includes('[1:05] lanjutan'), 'cadangan supadata: ' + JSON.stringify(r.body).slice(0, 120));
  direct = true; calls = [];
  r = await call('CCCCCCCCCCC'); assert(r.code === 200 && !r.body.source && !calls.some((u) => u.includes('supadata')), 'jalur langsung dipakai dulu, kuota supadata tidak terpakai');
  direct = false; process.env.SUPADATA_LIMIT = '2';   // satu sudah terpakai di langkah kedua
  r = await call('DDDDDDDDDDD'); assert.strictEqual(r.code, 200); calls = [];
  r = await call('EEEEEEEEEEE'); assert(r.code === 404 && !calls.some((u) => u.includes('supadata')), 'batas bulanan dihormati');
  console.log('TRANSCRIPT OK');
})().catch((e) => { console.error('GAGAL:', e.message); process.exit(1); });
