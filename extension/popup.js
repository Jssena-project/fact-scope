(function () {
  const $ = (id) => document.getElementById(id);
  const DEF = { auto: false, showBtn: true, pos: 'right', compact: false, theme: 'dark', max: 5 };
  let S = Object.assign({}, DEF);
  let hist = [];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  $('foot').textContent = 'FactScope';
  ['lnkSite', 'lk1'].forEach((i) => { $(i).href = FS_SITE; });
  $('lk2').href = FS_SITE + '/#extension';
  $('lk3').href = FS_SITE + '/#faq';
  $('lnkAbout').href = FS_SITE;

  // tab
  document.querySelectorAll('.tab').forEach((b) => (b.onclick = () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('.pane').forEach((p) => p.classList.toggle('on', p.id === 'p-' + b.dataset.t));
  }));

  function save() { chrome.storage.local.set({ fsSettings: S }); }
  function paint() {
    document.querySelectorAll('input[data-k]').forEach((i) => { i.checked = !!S[i.dataset.k]; });
    document.querySelectorAll('#pos button').forEach((b) => b.classList.toggle('on', b.dataset.v === S.pos));
    document.querySelectorAll('#thm button').forEach((b) => b.classList.toggle('on', b.dataset.v === S.theme));
    document.querySelectorAll('#maxc button').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === Number(S.max || 5)));
    document.documentElement.setAttribute('data-theme', S.theme === 'light' ? 'light' : 'dark');
  }
  document.querySelectorAll('input[data-k]').forEach((i) => (i.onchange = () => { S[i.dataset.k] = i.checked; save(); }));
  document.querySelectorAll('#pos button').forEach((b) => (b.onclick = () => { S.pos = b.dataset.v; save(); paint(); }));
  document.querySelectorAll('#thm button').forEach((b) => (b.onclick = () => { S.theme = b.dataset.v; save(); paint(); }));
  document.querySelectorAll('#maxc button').forEach((b) => (b.onclick = () => { S.max = Number(b.dataset.v); save(); paint(); }));

  function stats() {
    $('nCount').textContent = hist.length;
    $('barCount').style.width = Math.min(100, (hist.length / 30) * 100) + '%';
    chrome.storage.local.getBytesInUse(null, (b) => {
      $('nSize').textContent = b >= 1048576 ? (b / 1048576).toFixed(2) + ' MB' : (b / 1024).toFixed(1) + ' KB';
      $('barSize').style.width = Math.min(100, (b / (chrome.storage.local.QUOTA_BYTES || 10485760)) * 100) + '%';
    });
  }
  function renderHist() {
    const box = $('hist'); box.textContent = '';
    if (!hist.length) { box.appendChild(el('div', 'empty', 'Belum ada video yang dianalisis.')); return; }
    hist.forEach((h) => {
      const a = el('a', 'item'); a.href = FS_SITE + '/?v=' + encodeURIComponent(h.id); a.target = '_blank'; a.rel = 'noopener';
      a.appendChild(el('b', null, h.title || h.id));
      const s = el('small');
      s.appendChild(document.createTextNode(new Date(h.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })));
      [['#34d399', h.ok], ['#f87171', h.bad], ['#fbbf24', h.warn]].forEach(([c, n]) => {
        const d = el('span', 'dot'); d.style.background = c; s.appendChild(d); s.appendChild(document.createTextNode(String(n || 0)));
      });
      a.appendChild(s); box.appendChild(a);
    });
  }

  $('clear').onclick = () => { chrome.storage.local.set({ fsHistory: [] }, () => { hist = []; stats(); renderHist(); }); };

  $('run').onclick = () => {
    const msg = $('runMsg'); msg.className = 'msg'; msg.textContent = '';
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const t = tabs && tabs[0];
      if (!t) return;
      chrome.tabs.sendMessage(t.id, { type: 'run' }, () => {
        if (chrome.runtime.lastError) { msg.className = 'msg err'; msg.textContent = 'Buka halaman video YouTube dulu, lalu coba lagi.'; }
        else window.close();
      });
    });
  };
  $('range').onclick = () => {
    const msg = $('runMsg'); msg.className = 'msg'; msg.textContent = '';
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const t = tabs && tabs[0];
      if (!t) return;
      chrome.tabs.sendMessage(t.id, { type: 'range' }, () => {
        if (chrome.runtime.lastError) { msg.className = 'msg err'; msg.textContent = 'Buka halaman video YouTube dulu, lalu coba lagi.'; }
        else window.close();
      });
    });
  };

  chrome.storage.local.get(['fsSettings', 'fsHistory'], (r) => {
    S = Object.assign({}, DEF, r.fsSettings || {});
    hist = r.fsHistory || [];
    paint(); stats(); renderHist();
  });
})();
