// Pembatas laju. Bila penyimpanan permanen (Upstash) aktif, hitungannya dibagi antar instance serverless; selain itu di memori.
// Alamat IP tidak disimpan mentah: di-hash.
const crypto = require('crypto');
const store = require('./_store');
const mem = new Map();

function ipOf(req) {
  const h = (req && req.headers) || {};
  const raw = String(h['x-vercel-forwarded-for'] || h['x-real-ip'] || h['x-forwarded-for'] || (req && req.socket && req.socket.remoteAddress) || 'x').split(',')[0].trim();
  return crypto.createHash('sha256').update((process.env.RATE_SALT || 'factscope') + raw).digest('hex').slice(0, 16);
}

// true bila masih boleh; false bila sudah melewati batas dalam jendela waktu (detik)
async function allow(req, name, limit, windowSec) {
  const key = 'fs:rl:' + name + ':' + ipOf(req) + ':' + Math.floor(Date.now() / (windowSec * 1000));
  if (store.persistent) {
    const n = Number(await store.get(key)) || 0;
    if (n >= limit) return false;
    await store.set(key, n + 1, windowSec + 60);
    return true;
  }
  const n = mem.get(key) || 0;
  if (n >= limit) return false;
  if (mem.size > 5000) mem.clear();
  mem.set(key, n + 1);
  return true;
}
module.exports = { allow, ipOf };
