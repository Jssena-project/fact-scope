// Tombol dan panel hasil di halaman YouTube.
(function () {
  if (window.__fsui) return;
  window.__fsui = 1;
  const L = {
    didukung: ['ok', 'Sesuai dengan sumber'],
    bertentangan: ['bad', 'Berbeda dengan sumber'],
    belum_cukup: ['warn', 'Belum bisa dipastikan'],
  };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const safe = (u) => /^https?:\/\//i.test(u);
  const btn = el('button', 'fs-btn', 'FactScope');
  const panel = el('div', 'fs-panel');
  document.body.append(btn, panel);
  let busy = false;
  let S = { auto: false, showBtn: true, pos: 'right', compact: false };
  let F = Object.keys(L);   // status yang ditampilkan (pilihan pengguna, diingat)
  chrome.storage.local.get(['fsFilter'], (r) => { if (r && Array.isArray(r.fsFilter)) { const f = r.fsFilter.filter((k) => k in L); if (f.length) F = f; } });
  function applySettings() {
    btn.style.display = S.showBtn ? '' : 'none';
    btn.textContent = S.compact ? 'FS' : 'FactScope';
    panel.setAttribute('data-fs-theme', S.theme === 'light' ? 'light' : 'dark');
    [btn, panel].forEach((x) => { x.style.left = S.pos === 'left' ? '20px' : 'auto'; x.style.right = S.pos === 'left' ? 'auto' : '20px'; });
  }
  chrome.storage.local.get(['fsSettings'], (r) => { S = Object.assign(S, r.fsSettings || {}); applySettings(); maybeAuto(); });
  chrome.storage.onChanged.addListener((c) => { if (c.fsSettings) { S = Object.assign(S, c.fsSettings.newValue || {}); applySettings(); } });
  function remember(d, id) {
    const n = { ok: 0, bad: 0, warn: 0 };
    (d.claims || []).forEach((c) => { if (c.verdict === 'didukung') n.ok++; else if (c.verdict === 'bertentangan') n.bad++; else n.warn++; });
    chrome.storage.local.get(['fsHistory'], (r) => {
      const list = (r.fsHistory || []).filter((x) => x.id !== id);
      list.unshift({ id, title: d.title || '', at: Date.now(), ok: n.ok, bad: n.bad, warn: n.warn });
      chrome.storage.local.set({ fsHistory: list.slice(0, 30) });
    });
  }
  chrome.runtime.onMessage.addListener((m, s, reply) => { if (m && m.type === 'run') { run(false); reply({ ok: true }); } else if (m && m.type === 'range') { showRange(); reply({ ok: true }); } });

  function curId() {
    const u = new URL(location.href);
    const v = u.searchParams.get('v');
    if (v) return v;
    const m = u.pathname.match(/\/(?:shorts|live|embed)\/([\w-]{11})/);
    return m ? m[1] : null;
  }
  function msg(text, cls) { panel.textContent = ''; panel.appendChild(el('p', cls || 'fs-note', text)); panel.classList.add('fs-open'); }

  function shareText(d, id) {
    const cl = d.claims || [];
    const lines = ['FactScope' + (d.title ? ' - ' + d.title : ''), sumText(cl), ''];
    cl.forEach((c, i) => {
      const v = L[c.verdict] || L.belum_cukup;
      lines.push((i + 1) + '. [' + v[1] + '] ' + c.text);
      if (c.explanation) lines.push('   ' + c.explanation);
      const s0 = (c.sources || []).find((x) => safe(x.url)); if (s0) lines.push('   Sumber: ' + s0.url);
    });
    lines.push('', 'Hasil lengkap: ' + FS_SITE + '/?v=' + id);
    return lines.join('\n');
  }
  function sumText(cl) {
    const k = { didukung: 0, bertentangan: 0, belum_cukup: 0 };
    cl.forEach((c) => { k[c.verdict in k ? c.verdict : 'belum_cukup']++; });
    const p = [];
    if (k.didukung) p.push(k.didukung + ' sesuai sumber');
    if (k.bertentangan) p.push(k.bertentangan + ' berbeda dengan sumber');
    if (k.belum_cukup) p.push(k.belum_cukup + ' belum bisa dipastikan');
    return cl.length + ' hal dicek: ' + p.join(', ') + '.';
  }
  function render(d, id) {
    window.__fsLast = d;
    panel.textContent = '';
    panel.classList.add('fs-open');
    const head = el('div', 'fs-head');
    head.appendChild(el('b', null, 'Hasil pemeriksaan'));
    const x = el('button', 'fs-x', '×'); x.onclick = () => panel.classList.remove('fs-open');
    head.appendChild(x);
    panel.appendChild(head);
    if (d.range) panel.appendChild(el('p', 'fs-note', 'Bagian yang diperiksa: ' + fmtT(d.range.from) + ' - ' + fmtT(d.range.to) + (d.speaker ? ' · ' + d.speaker : '')));
    if (d.claims && d.claims.length) {
      const k = { didukung: 0, bertentangan: 0, belum_cukup: 0 };
      d.claims.forEach((c) => { k[c.verdict in k ? c.verdict : 'belum_cukup']++; });
      const sm = el('div', 'fs-sum');
      sm.appendChild(el('p', 'fs-sumt', sumText(d.claims)));
      const bar = el('div', 'fs-bar');
      [['ok', k.didukung], ['bad', k.bertentangan], ['warn', k.belum_cukup]].forEach(([cl, n]) => { if (n) { const sg = el('span', 'fs-seg ' + cl); sg.style.flex = n; bar.appendChild(sg); } });
      sm.appendChild(bar); panel.appendChild(sm);
      if (d.summary) panel.appendChild(el('p', 'fs-note', 'Pemahaman sistem: ' + d.summary));
      if (d.suspect) panel.appendChild(el('p', 'fs-err', 'Peringatan: teks video tidak cocok dengan judul video ini, jadi hasilnya tidak disimpan.'));
      if (d.engine && d.engine.mode === 'aturan') panel.appendChild(el('p', 'fs-note', 'Penilaian AI sedang tidak aktif: hasil hanya sumber terkait dan pencocokan angka.'));
    }
    if (!d.claims || !d.claims.length) panel.appendChild(el('p', 'fs-note', 'Tidak ada pernyataan faktual yang bisa diperiksa di video ini.'));
    let applyF = () => {};
    if (d.claims && d.claims.length) {
      const cnt = { didukung: 0, bertentangan: 0, belum_cukup: 0 };
      d.claims.forEach((c) => { cnt[c.verdict in cnt ? c.verdict : 'belum_cukup']++; });
      const chips = el('div', 'fs-chips'); const empty = el('p', 'fs-note', 'Tidak ada pernyataan dengan status yang dipilih.'); empty.style.display = 'none';
      applyF = () => {
        let any = 0;
        panel.querySelectorAll('.fs-claim').forEach((b) => { const on = F.includes(b.dataset.v); b.style.display = on ? '' : 'none'; if (on) any++; });
        empty.style.display = any ? 'none' : 'block';
        chips.querySelectorAll('[data-k]').forEach((b) => { const on = F.includes(b.dataset.k); b.classList.toggle('fs-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      };
      const all = el('button', 'fs-chip', 'Semua'); all.type = 'button';
      all.onclick = () => { F = Object.keys(L); chrome.storage.local.set({ fsFilter: F }); applyF(); };
      chips.appendChild(all);
      [['didukung', 'Sesuai', 'ok'], ['bertentangan', 'Berbeda', 'bad'], ['belum_cukup', 'Belum pasti', 'warn']].forEach(([k, t, cl]) => {
        const b = el('button', 'fs-chip fs-c-' + cl, t + ' (' + cnt[k] + ')'); b.type = 'button'; b.dataset.k = k;
        b.onclick = () => { F = F.includes(k) ? F.filter((x) => x !== k) : F.concat(k); if (!F.length) F = Object.keys(L); chrome.storage.local.set({ fsFilter: F }); applyF(); };
        chips.appendChild(b);
      });
      panel.appendChild(chips); panel.appendChild(empty);
    }
    const live = [];
    (d.claims || []).forEach((c, i) => {
      const v = L[c.verdict] || L.belum_cukup;
      const box = el('div', 'fs-claim fs-' + v[0]); box.dataset.v = c.verdict;
      const ts = el('span', 'fs-ts', c.time || '');
      if (c.time) {
        ts.title = 'Lompat ke menit ini';
        ts.style.cursor = 'pointer'; ts.style.textDecoration = 'underline';
        ts.onclick = () => {
          const v = document.querySelector('video'); let sec = 0;
          c.time.split(':').forEach((n) => { sec = sec * 60 + (Number(n) || 0); });
          if (v) v.currentTime = sec;
        };
      }
      box.appendChild(ts);
      const mm = String(c.method || ''); const ai = mm.indexOf('llm') === 0;
      box.appendChild(el('span', 'fs-m' + (ai ? ' fs-ai' : ''), ai ? 'Dinilai AI' : (mm === 'aturan-angka' ? 'Dicocokkan otomatis' : 'Hanya sumber terkait')));
      box.appendChild(el('span', 'fs-ts', 'Yang dikatakan di video:'));
      box.appendChild(el('p', 'fs-text', (c.speaker ? c.speaker + ': ' : '') + c.text));
      box.appendChild(el('p', 'fs-note', v[1] + '. ' + (c.explanation || '')));
      if (!(c.sources || []).length && !(c.factchecks || []).length) {
        box.appendChild(el('span', 'fs-nb', 'Belum ada bukti ditemukan'));
        const gl = el('a', 'fs-src', 'Cari sendiri di Google'); gl.href = 'https://www.google.com/search?q=' + encodeURIComponent(c.text); gl.target = '_blank'; gl.rel = 'noopener'; box.appendChild(gl);
      }
      let sec = 0; String(c.time || '').split(':').forEach((n) => { sec = sec * 60 + (Number(n) || 0); });
      live.push({ sec, box, has: !!c.time, v: v[0], text: c.text });
      (c.factchecks || []).forEach((f) => {
        if (!safe(f.url)) return;
        const a = el('a', 'fs-src', 'Sudah dicek ' + f.publisher + (f.rating ? ': ' + f.rating : ''));
        a.href = f.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        box.appendChild(a);
      });
      (c.sources || []).forEach((s) => {
        if (!safe(s.url)) return;
        const a = el('a', 'fs-src', s.title || s.url);
        a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        box.appendChild(a);
      });
      const fb = el('button', 'fs-fb', 'Penilaian ini keliru?');
      fb.onclick = () => { fb.disabled = true; fb.textContent = 'Terima kasih, sudah dicatat'; chrome.runtime.sendMessage({ type: 'feedback', videoId: id, index: i }); };
      box.appendChild(fb);
      panel.appendChild(box);
    });
    panel.appendChild(el('p', 'fs-note', 'Berdasarkan sumber yang ditemukan, bukan kebenaran mutlak. Buka sumbernya untuk memastikan.'));
    applyF();
    const foot = el('div', 'fs-foot');
    const w = el('a', 'fs-link', 'Buka di website'); w.href = FS_SITE + '/?v=' + id; w.target = '_blank'; w.rel = 'noopener';
    const re = el('button', 'fs-re', 'Analisis ulang'); re.onclick = () => run(true);
    const cp = el('button', 'fs-re', 'Salin ringkasan');
    cp.onclick = () => { navigator.clipboard.writeText(shareText(d, id)).then(() => { cp.textContent = 'Tersalin ✓'; }, () => { cp.textContent = 'Gagal menyalin'; }); };
    const rg = el('button', 'fs-re', 'Bagian tertentu'); rg.onclick = showRange;
    foot.append(w, cp, rg, re);
    panel.appendChild(foot);
    // titik penanda di bar putar YouTube
    document.querySelectorAll('.fs-marks').forEach((x) => x.remove());
    const pb = document.querySelector('.ytp-progress-bar'); const vid0 = document.querySelector('video');
    if (pb && vid0 && vid0.duration) {
      const mk = el('div', 'fs-marks');
      live.forEach((x) => {
        if (!x.has) return;
        const dot = el('i', 'fs-dot fs-d-' + x.v); dot.style.left = Math.min(99, (x.sec / vid0.duration) * 100) + '%'; dot.title = 'FactScope: ' + x.text.slice(0, 80);
        mk.appendChild(dot);
      });
      pb.appendChild(mk);
    }
    // sambil menonton: tandai pernyataan yang sedang dibahas di video
    clearInterval(window.__fsLive);
    let cur = null;
    window.__fsLive = setInterval(() => {
      const vd = document.querySelector('video');
      if (!vd || !panel.classList.contains('fs-open')) return;
      let hit = null;
      live.forEach((x) => { if (x.has && x.sec <= vd.currentTime + 1) hit = x; });
      if (hit === cur) return;
      if (cur) cur.box.classList.remove('fs-now');
      cur = hit;
      if (cur) { cur.box.classList.add('fs-now'); cur.box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    }, 1000);
  }

  const ask = () => new Promise((ok, no) => {
    const to = setTimeout(() => { window.removeEventListener('message', h); no(new Error('Waktu habis saat membaca teks video.')); }, 30000);
    function h(e) {
      if (e.source !== window || !e.data || e.data.source !== 'factscope-main') return;
      clearTimeout(to); window.removeEventListener('message', h);
      e.data.ok ? ok(e.data.data) : no(new Error(e.data.error || 'Gagal membaca teks video.'));
    }
    window.addEventListener('message', h);
    window.postMessage({ source: 'factscope-ui', type: 'get' }, '*');
  });
  const bg = (m) => new Promise((ok, no) => {
    chrome.runtime.sendMessage(m, (r) => {
      if (chrome.runtime.lastError) return no(new Error('Extension perlu dimuat ulang. Segarkan halaman.'));
      r && r.ok ? ok(r.data) : no(new Error((r && r.error) || 'Gagal menghubungi server.'));
    });
  });

  const fmtT = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const toSec = (v) => { const p = String(v).trim().split(':').map(Number); return !p[0] && p.length === 1 && String(v).trim() === '' || p.some((n) => !isFinite(n) || n < 0) ? NaN : p.reduce((a, n) => a * 60 + n, 0); };
  function showRange() {
    panel.textContent = ''; panel.classList.add('fs-open');
    panel.appendChild(el('div', 'fs-head', 'Periksa bagian tertentu'));
    panel.appendChild(el('p', 'fs-note', 'Pilih bagian video saat seorang tokoh berbicara. Hanya bagian itu yang diperiksa.'));
    const sp = el('input', 'fs-in'); sp.placeholder = 'Nama pembicara (opsional)'; panel.appendChild(sp);
    const cur = el('p', 'fs-cur'); panel.appendChild(cur);
    const upd = () => { const v = document.querySelector('video'); cur.textContent = v ? 'Posisi video sekarang: ' + fmtT(v.currentTime) + (v.duration ? ' / ' + fmtT(v.duration) : '') : ''; };
    upd(); clearInterval(window.__fsCur);
    window.__fsCur = setInterval(() => { if (!cur.isConnected) { clearInterval(window.__fsCur); return; } upd(); }, 1000);
    panel.appendChild(el('p', 'fs-note', 'Cepat: putar video ke awal ucapan, lalu tekan salah satu tombol ini.'));
    const pre = el('div', 'fs-pre');
    [['5 menit ke depan', 300], ['10 menit ke depan', 600], ['30 menit ke depan', 1800]].forEach(([t, n]) => {
      const b = el('button', 'fs-re', t);
      b.onclick = () => { const v = document.querySelector('video'); const f = v ? Math.floor(v.currentTime) : 0; runRange(f, f + n, sp.value.trim()); };
      pre.appendChild(b);
    });
    panel.appendChild(pre);
    panel.appendChild(el('p', 'fs-note', 'Atau atur sendiri:'));
    const mk = (label) => {
      const row = el('div', 'fs-row'); const i = el('input', 'fs-in'); i.placeholder = '0:00';
      const b = el('button', 'fs-re', 'Pakai posisi sekarang'); b.onclick = () => { const v = document.querySelector('video'); if (v) i.value = fmtT(v.currentTime); };
      row.append(el('span', 'fs-lb', label), i, b); panel.appendChild(row); return i;
    };
    const a = mk('Dari'), z = mk('Sampai');
    const err = el('p', 'fs-err'); const go = el('button', 'fs-go', 'Periksa bagian ini');
    go.onclick = () => {
      const from = toSec(a.value), to = toSec(z.value);
      if (!(from >= 0 && to > from)) { err.textContent = 'Isi "Dari" dan "Sampai" dengan benar, misalnya 12:30 dan 15:45.'; return; }
      if (to - from > 10800) { err.textContent = 'Maksimal 3 jam.'; return; }
      runRange(from, to, sp.value.trim());
    };
    panel.append(go, err);
  }
  async function runRange(from, to, speaker) {
    if (busy) return;
    if (!curId()) return msg('Buka halaman video YouTube dulu.', 'fs-err');
    busy = true; btn.disabled = true;
    try {
      msg('Membaca teks video…');
      const t = await ask();
      msg('Memeriksa bagian ' + fmtT(from) + ' - ' + fmtT(to) + '…');
      const d = await bg({ type: 'analyze', payload: { videoId: t.videoId, title: t.title, transcript: t.text, from, to, speaker, max: Number(S.max) || 5 } });
      render(d, t.videoId);
    } catch (e) { msg(e.message, 'fs-err'); } finally { busy = false; btn.disabled = false; }
  }

  let lastErr = '';
  async function run(force) {
    if (busy) return;
    const id = curId();
    if (!id) return msg('Buka halaman video YouTube dulu.', 'fs-err');
    busy = true; btn.disabled = true;
    try {
      if (!force) {
        msg('Mengecek hasil yang sudah ada…');
        const hit = await bg({ type: 'lookup', id, max: Number(S.max) || 5 });
        if (hit) { render(hit, id); remember(hit, id); return true; }
      }
      msg('Membaca teks video…');
      const t = await ask();
      msg('Menganalisis pernyataan dan mencari bukti. Bisa sampai 2 menit, jangan tutup halaman.');
      const d = await bg({ type: 'analyze', payload: { videoId: t.videoId, title: t.title, transcript: t.text, force: !!force, max: Number(S.max) || 5 } });
      render(d, t.videoId);
      remember(d, t.videoId);
      return true;
    } catch (e) {
      lastErr = e.message; msg(e.message, 'fs-err'); return false;
    } finally { busy = false; btn.disabled = false; }
  }

  btn.onclick = () => (panel.classList.contains('fs-open') && !busy ? panel.classList.remove('fs-open') : run(false));
  let lastAuto = '';
  function maybeAuto() {
    const id = curId();
    if (S.auto && id && id !== lastAuto) { lastAuto = id; setTimeout(() => { if (curId() === id) run(false); }, 3000); }
  }
  window.addEventListener('yt-navigate-finish', () => { panel.classList.remove('fs-open'); maybeAuto(); });
  // dibuka dari website dengan &factscope=1: jalan otomatis
  const fsMode = new URL(location.href).searchParams.get('factscope');
  if (fsMode === '1') setTimeout(() => run(false), 2500);
  else if (fsMode === 'auto') {
    // dibuka diam-diam oleh website: video dibisukan, dianalisis, hasil dikirim balik, lalu tab ditutup oleh extension
    const quiet = setInterval(() => { const x = document.querySelector('video'); if (x) { x.muted = true; x.pause(); } }, 700);
    setTimeout(() => clearInterval(quiet), 90000);
    let sent = false;
    const done = (p) => { if (sent) return; sent = true; chrome.runtime.sendMessage(p); };
    setTimeout(() => done({ type: 'autoDone', ok: false, error: 'Waktu habis saat memeriksa video. Coba lagi.', data: null }), 170000);   // tab latar belakang tidak boleh menggantung
    setTimeout(async () => {
      let ok = false;
      try { ok = !!(await run(false)); } catch (e) { lastErr = e.message; }
      done({ type: 'autoDone', ok, error: ok ? '' : (lastErr || 'Tidak berhasil memeriksa video ini.'), data: ok ? window.__fsLast : null });
    }, 2500);
  }
})();
