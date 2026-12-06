if (typeof importScripts === 'function') importScripts('config.js');

// Jembatan website -> extension: tab YouTube dibuka diam-diam, dianalisis, hasilnya dikirim balik ke website, lalu tab ditutup.
async function autoGet() { const o = await chrome.storage.local.get('fsAuto'); return o.fsAuto || {}; }
async function autoSet(m) { await chrome.storage.local.set({ fsAuto: m }); }
async function autoFinish(tabId, ok, error, data) {
  const m = await autoGet(); const j = m[tabId]; if (!j) return;
  delete m[tabId]; await autoSet(m);
  try { await chrome.tabs.remove(tabId); } catch (e) {}
  try { if (j.siteTabId != null) await chrome.tabs.sendMessage(j.siteTabId, { type: 'autoResult', id: j.id, ok, error, data }); } catch (e) {}
}

// Semua permintaan ke server lewat sini (bebas masalah CORS karena ada host_permissions).
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    try {
      if (msg.type === 'lookup') {
        const r = await fetch(FS_SITE + '/api/result?id=' + encodeURIComponent(msg.id) + '&max=' + (Number(msg.max) || 5));
        if (r.status === 404) return reply({ ok: true, data: null });
        const d = await r.json().catch(() => ({}));
        return reply(r.ok ? { ok: true, data: d } : { ok: false, error: d.error || 'Gagal membaca cache.' });
      }
      if (msg.type === 'analyze') {
        const r = await fetch(FS_SITE + '/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg.payload),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok && /Tempel tautan video YouTube/.test(d.error || '')) return reply({ ok: false, error: 'Server FactScope belum diperbarui. Unggah versi terbaru ke GitHub, tunggu Vercel Ready, lalu coba lagi. (cek: alamat-website/api/health)' });
        return reply(r.ok ? { ok: true, data: d } : { ok: false, error: d.error || 'Terjadi kesalahan di server.' });
      }
      if (msg.type === 'feedback') {
        await fetch(FS_SITE + '/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ videoId: msg.videoId, index: msg.index }) });
        return reply({ ok: true });
      }
      if (msg.type === 'siteAnalyze') {
        if (!sender.url || sender.url.indexOf(FS_SITE) !== 0 || !/^[\w-]{11}$/.test(String(msg.id || ''))) return reply({ ok: false });
        const tab = await chrome.tabs.create({ url: 'https://www.youtube.com/watch?v=' + msg.id + '&factscope=auto', active: false });
        const m0 = await autoGet(), now = Date.now(), m = {};
        for (const [tid, j] of Object.entries(m0)) {            // bersihkan tab latar belakang yang tertinggal lebih dari 6 menit
          if (now - (j.t || 0) > 360000) { try { await chrome.tabs.remove(Number(tid)); } catch (e) {} } else m[tid] = j;
        }
        m[tab.id] = { siteTabId: sender.tab ? sender.tab.id : null, id: msg.id, t: now }; await autoSet(m);
        return reply({ ok: true });
      }
      if (msg.type === 'autoDone') {
        await autoFinish(sender.tab ? sender.tab.id : -1, !!msg.ok, String(msg.error || ''), msg.data);
        return reply({ ok: true });
      }
      reply({ ok: false, error: 'Perintah tidak dikenal.' });
    } catch (e) {
      reply({ ok: false, error: 'Tidak bisa menghubungi server FactScope.' });
    }
  })();
  return true; // jawaban dikirim secara asinkron
});

// Klik kanan pada teks terpilih di halaman mana pun -> periksa di website FactScope
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'fs-check', title: 'Periksa "%s" dengan FactScope', contexts: ['selection'] });
});
chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== 'fs-check' || !info.selectionText) return;
  chrome.tabs.create({ url: FS_SITE + '/?t=' + encodeURIComponent(info.selectionText.slice(0, 1500)) });
});
