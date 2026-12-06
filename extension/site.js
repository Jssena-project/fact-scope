// Memberi tahu website bahwa extension terpasang.
document.documentElement.setAttribute('data-factscope-ext', '1');

// Website -> extension: minta analisis video lewat tab latar belakang; hasilnya diteruskan balik ke halaman.
window.addEventListener('message', function (e) {
  if (e.source !== window || !e.data || e.data.source !== 'factscope-site' || e.data.type !== 'analyze') return;
  if (!/^[\w-]{11}$/.test(String(e.data.id || ''))) return;
  chrome.runtime.sendMessage({ type: 'siteAnalyze', id: e.data.id });
});
chrome.runtime.onMessage.addListener(function (m) {
  if (m && m.type === 'autoResult') window.postMessage({ source: 'factscope-ext', type: 'result', id: m.id, ok: !!m.ok, error: m.error || '', data: m.data || null }, '*');
});
