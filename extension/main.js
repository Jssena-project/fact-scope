// Berjalan di dalam halaman YouTube (world MAIN): membaca transkrip video yang sedang dibuka.
// Urutan cara: (1) get_transcript milik YouTube, (2) caption track, (3) baca panel "Transkrip" di layar.
(function () {
  if (window.__fsmain) return;
  window.__fsmain = 1;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmt = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60);
    const mm = String(m).padStart(2, '0'), ss = String(x).padStart(2, '0');
    return h ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  };
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  function pack(items) {
    let out = '', next = 0;
    for (const it of items) {
      if (it.t >= next) { out += '\n[' + fmt(it.t) + '] '; next = it.t + 30; }
      out += it.text + ' ';
    }
    return out.trim();
  }
  function curId() {
    const u = new URL(location.href);
    const v = u.searchParams.get('v');
    if (v) return v;
    const m = u.pathname.match(/\/(?:shorts|live|embed)\/([\w-]{11})/);
    return m ? m[1] : null;
  }
  function titleNow() {
    const h = document.querySelector('h1.ytd-watch-metadata, #title h1');
    return clean(h ? h.textContent : document.title.replace(/ - YouTube$/, ''));
  }

  // Cara 1: endpoint get_transcript (yang dipakai tombol "Tampilkan transkrip" YouTube sendiri)
  function walk(o, out) {
    if (!o || typeof o !== 'object') return;
    if (o.startMs !== undefined && o.snippet) {
      const sn = o.snippet;
      const text = (sn.runs ? sn.runs.map((x) => x.text).join('') : sn.simpleText || (sn.content) || '');
      if (clean(text)) out.push({ t: Number(o.startMs) / 1000, text: clean(text) });
      return;
    }
    for (const k in o) walk(o[k], out);
  }
  async function viaInnertube(id) {
    const html = await (await fetch('/watch?v=' + id, { credentials: 'include' })).text();
    const m = html.match(/"getTranscriptEndpoint":\{"params":"([^"]+)"/);
    if (!m) throw new Error('tanpa_params');
    const params = JSON.parse('"' + m[1] + '"');
    const cfg = window.ytcfg && window.ytcfg.get ? window.ytcfg : null;
    const ctx = cfg && cfg.get('INNERTUBE_CONTEXT');
    if (!ctx) throw new Error('tanpa_konteks');
    const key = cfg.get('INNERTUBE_API_KEY');
    const r = await fetch('/youtubei/v1/get_transcript?prettyPrint=false' + (key ? '&key=' + key : ''), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: ctx, params }),
    });
    if (!r.ok) throw new Error('http_' + r.status);
    const items = [];
    walk(await r.json(), items);
    if (!items.length) throw new Error('kosong');
    return { items, title: titleNow() };
  }

  // Cara 2: caption track (sering kosong karena PoToken)
  async function viaTracks(id) {
    const p = document.querySelector('#movie_player');
    const pr = p && p.getPlayerResponse ? p.getPlayerResponse() : window.ytInitialPlayerResponse;
    if (!pr || !pr.videoDetails || pr.videoDetails.videoId !== id) throw new Error('player_beda');
    const tracks = (((pr.captions || {}).playerCaptionsTracklistRenderer || {}).captionTracks) || [];
    if (!tracks.length) throw new Error('tanpa_caption');
    const t = tracks.find((x) => (x.languageCode || '').startsWith('id')) || tracks[0];
    const url = new URL(t.baseUrl);
    url.searchParams.set('fmt', 'json3');
    const txt = await (await fetch(url.toString())).text();
    if (!txt) throw new Error('kosong_pot');
    const items = (JSON.parse(txt).events || [])
      .filter((e) => e.segs)
      .map((e) => ({ t: (e.tStartMs || 0) / 1000, text: clean(e.segs.map((s) => s.utf8).join('')) }))
      .filter((x) => x.text);
    if (!items.length) throw new Error('kosong');
    return { items, title: pr.videoDetails.title };
  }

  // Cara 3: buka panel transkrip dan baca isinya (mendukung tampilan lama dan baru YouTube)
  const SEG = 'ytd-transcript-segment-renderer, transcript-segment-view-model';
  async function viaPanel() {
    let segs = document.querySelectorAll(SEG);
    if (!segs.length) {
      const more = document.querySelector('#description-inline-expander #expand, tp-yt-paper-button#expand');
      if (more) { more.click(); await sleep(600); }
      const b = document.querySelector('ytd-video-description-transcript-section-renderer button');
      if (!b) throw new Error('tanpa_tombol_panel');
      b.click();
      for (let i = 0; i < 20 && !segs.length; i++) { await sleep(500); segs = document.querySelectorAll(SEG); }
    }
    const items = [...segs].map((s) => {
      const tsEl = s.querySelector('.segment-timestamp, [class*="Timestamp"]');
      const txEl = s.querySelector('.segment-text, [class*="attributed-string"]');
      const ts = clean(tsEl ? tsEl.textContent : '');
      let text = clean(txEl ? txEl.textContent : '');
      if (!text) text = clean(s.textContent).replace(ts, '').trim();
      let t = 0;
      ts.split(/[:.]/).forEach((n) => { t = t * 60 + (Number(n) || 0); });
      return { t, text };
    }).filter((x) => x.text);
    if (!items.length) throw new Error('panel_kosong');
    return { items, title: titleNow() };
  }

  async function getTranscript() {
    const id = curId();
    if (!id) throw new Error('Buka halaman video YouTube dulu.');
    const errs = [];
    for (const [name, fn] of [['a', () => viaInnertube(id)], ['b', () => viaTracks(id)], ['c', () => viaPanel()]]) {
      try {
        const r = await fn();
        return { videoId: id, title: r.title, text: pack(r.items), via: name };
      } catch (e) { errs.push(name + ':' + e.message); }
    }
    throw new Error('Video ini tidak punya transkrip atau caption yang bisa dibaca. (kode ' + errs.join(' ') + ')');
  }

  window.addEventListener('message', async (e) => {
    if (e.source !== window || !e.data || e.data.source !== 'factscope-ui' || e.data.type !== 'get') return;
    try {
      window.postMessage({ source: 'factscope-main', ok: true, data: await getTranscript() }, '*');
    } catch (err) {
      window.postMessage({ source: 'factscope-main', ok: false, error: err.message }, '*');
    }
  });
})();
