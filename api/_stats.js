// Penghitung pemakaian harian (tanpa data pribadi). Dilihat lewat /api/health dengan header x-admin-token.
const store = require('./_store');
const dayKey = (t) => 'fs:stats:' + new Date(t).toISOString().slice(0, 10);

async function bump(name, n) {
  try {
    const k = dayKey(Date.now()), cur = (await store.get(k)) || {};
    cur[name] = (cur[name] || 0) + (n || 1);
    await store.set(k, cur, 45 * 24 * 3600);
  } catch (e) { /* statistik tidak boleh mengganggu layanan */ }
}

async function recent(days) {
  const hari = {}, total = {};
  for (let i = 0; i < (days || 7); i++) {
    const t = Date.now() - i * 86400000, v = (await store.get(dayKey(t))) || {};
    hari[new Date(t).toISOString().slice(0, 10)] = v;
    Object.keys(v).forEach((k) => { total[k] = (total[k] || 0) + v[k]; });
  }
  return { hari, total };
}
module.exports = { bump, recent };
