// Penyimpanan hasil analisis. Pakai Upstash Redis (gratis) bila diatur, kalau tidak pakai memori (tidak permanen).
const U = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const T = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const mem = new Map();

async function cmd(args) {
  const r = await fetch(U, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const j = await r.json().catch(() => ({}));
  if (j.error) throw new Error(j.error);
  return j.result;
}

async function get(key) {
  try {
    if (U && T) { const v = await cmd(['GET', key]); return v ? JSON.parse(v) : null; }
  } catch (e) { console.error('store get:', e.message); }
  const m = mem.get(key);
  return m && m.exp > Date.now() ? m.v : null;
}

async function set(key, value, ttlSec) {
  try {
    if (U && T) { await cmd(['SET', key, JSON.stringify(value), 'EX', ttlSec]); return; }
  } catch (e) { console.error('store set:', e.message); }
  if (mem.size > 200) mem.clear();
  mem.set(key, { v: value, exp: Date.now() + ttlSec * 1000 });
}

module.exports = { get, set, persistent: !!(U && T) };
