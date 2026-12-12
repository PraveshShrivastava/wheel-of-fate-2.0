/* Wheel of Fate — interface. Data lives in data.js, rules in engine.js. */
(function () {
  'use strict';
  const D = window.WOF_DATA, W = window.WOF, S = D.STATS, F = window.WOF2, K = window.WOF_CODEX, V = window.WOF_VIS;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rng = Math.random;

  // ---------- storage ----------
  let toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4500);
  }
  const store = {
    warned: false,
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { if (!this.warned) { this.warned = true; toast('Browser storage is full — export your souls or delete old ones to keep saving.'); } } },
  };
  const defaultParrotUrl = (location.protocol.startsWith('http') && location.port === '8000') ? location.origin : 'http://127.0.0.1:8000';
  const settings = Object.assign({ sound: true, ai: true, style: 'painting', provider: 'parrot', parrotUrl: defaultParrotUrl, parrotStyle: 'auto', key: '', defy: false }, store.get('wof.settings', {}));
  if (!['parrot', 'horde', 'puter', 'pollinations'].includes(settings.provider)) settings.provider = 'parrot';
  if (!settings.parrotUrl) settings.parrotUrl = defaultParrotUrl;
  if (!settings.parrotStyle) settings.parrotStyle = 'auto';
  let archive = store.get('wof.archive', []).filter((c) => { try { F.upgrade(c); return true; } catch (e) { return false; } }); // version-1 saves gain the 2.0 fields here
  const saveArchive = () => { store.set('wof.archive', archive); $('#archiveCount').textContent = archive.length || ''; };

  // portraits are kept as image blobs in IndexedDB so the archive shows them instantly
  const Portraits = {
    db: null,
    open() {
      return this.db || (this.db = new Promise((res) => {
        try {
          const rq = indexedDB.open('wof-portraits', 1);
          rq.onupgradeneeded = () => rq.result.createObjectStore('img');
          rq.onsuccess = () => res(rq.result);
          rq.onerror = () => res(null);
        } catch (e) { res(null); }
      }));
    },
    async tx(mode, fn) {
      const db = await this.open();
      if (!db) return null;
      return new Promise((res) => { const rq = fn(db.transaction('img', mode).objectStore('img')); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); });
    },
    get(id) { return this.tx('readonly', (s) => s.get(id)); },
    put(id, blob) { return this.tx('readwrite', (s) => s.put(blob, id)); },
    del(id) { return this.tx('readwrite', (s) => s.delete(id)); },
    clear() { return this.tx('readwrite', (s) => s.clear()); },
  };

  // ---------- sound ----------
  let actx = null;
  function tone(freq, dur, type, vol, when) {
    if (!settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime + (when || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* audio unavailable */ }
  }
  const sfx = {
    tick: () => tone(900 + rng() * 200, 0.04, 'square', 0.025),
    blip: (u) => tone(300 + u * 700, 0.12, 'triangle', 0.06),
    land: (ri) => [0, 4, 7, 12, 16, 19].slice(0, 2 + ri).forEach((n, i) => tone(330 * Math.pow(2, n / 12), 0.5, 'sine', 0.07, i * 0.07)),
    rank: (ri) => [0, 7, 12, 19, 24].forEach((n, i) => tone((180 + ri * 18) * Math.pow(2, n / 12), 0.9, 'sawtooth', 0.035, i * 0.09)),
  };

  // ---------- background sky + particle bursts ----------
  const sky = $('#sky'), fx = $('#fx');
  const stars = Array.from({ length: 140 }, () => ({ x: rng(), y: rng(), r: rng() * 1.3 + 0.2, s: rng() * 0.6 + 0.2, p: rng() * 6.28 }));
  let sparks = [];
  function size() { [sky, fx].forEach((c) => { c.width = innerWidth; c.height = innerHeight; }); }
  addEventListener('resize', size); size();
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = rng() * 6.28, v = 2 + rng() * 9;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 1, color, r: 1.5 + rng() * 3 });
    }
  }
  function frame(t) {
    const c = sky.getContext('2d');
    c.clearRect(0, 0, sky.width, sky.height);
    stars.forEach((s) => {
      c.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t / 1400 * s.s + s.p));
      c.fillStyle = '#fff'; c.beginPath(); c.arc(s.x * sky.width, (s.y * sky.height + t * 0.004 * s.s) % sky.height, s.r, 0, 6.28); c.fill();
    });
    const f = fx.getContext('2d');
    f.clearRect(0, 0, fx.width, fx.height);
    sparks = sparks.filter((p) => p.life > 0);
    sparks.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.vx *= 0.985; p.life -= 0.014;
      f.globalAlpha = Math.max(0, p.life); f.fillStyle = p.color; f.beginPath(); f.arc(p.x, p.y, p.r, 0, 6.28); f.fill();
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- navigation ----------
  let view = 'home', fightToken = 0;
  function go(v) {
    view = v;
    $$('.view').forEach((el) => el.classList.toggle('active', el.id === v));
    $$('.top nav [data-go]').forEach((b) => b.classList.toggle('on', b.dataset.go === v));
    if (v === 'archive') renderArchive();
    if (v === 'arena') renderArenaPick();
    if (v === 'codex') renderCodex();
    if (v !== 'arena') fightToken++;
    scrollTo(0, 0);
  }
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));

  // ---------- small render helpers ----------
  const rarVar = (item) => `--rar:${W.rarityOf(item).color}`;
  const statName = (k) => D.STAT_INFO[k].name;
  function bonusChips(bonus, pct) {
    const keys = Object.keys(bonus);
    if (!keys.length) return '<span class="chip">No stat change</span>';
    return keys.map((k) => `<span class="chip ${bonus[k] > 0 ? 'up' : 'down'}">${bonus[k] > 0 ? '+' : ''}${bonus[k]}${pct ? '%' : ''} ${statName(k)}</span>`).join('');
  }
  const statChips = (list, cls) => list.map((k) => `<span class="chip ${cls}">${D.STAT_INFO[k].icon} ${statName(k)}</span>`).join('');
  function effectHtml(key, it) {
    if (key === 'origin') return `<div><div class="lbl">Upbringing adds to your base stats</div><div class="chips">${bonusChips(it.bonus)}</div></div>`;
    if (key === 'race') {
      const cat = D.CATEGORIES[it.cat];
      return `<p>${cat.icon} ${it.cat} · base stats compared with a Human (10 in everything)</p><div class="race-grid">${S.map((k) => {
        const d = it.stats[k] - 10;
        return `<div class="rs"><span>${D.STAT_INFO[k].icon} ${k}</span><b>${it.stats[k]}</b><i class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' + d : d || '='}</i></div>`;
      }).join('')}</div>`;
    }
    if (key === 'talent') return `<div><div class="lbl">Potential</div><div class="chips"><span class="chip ${W.talentPotential(it) >= 1 ? 'up' : 'down'}">×${W.talentPotential(it).toFixed(2)} to every stat</span></div></div><div><div class="lbl">Gift</div><div class="chips">${bonusChips(it.bonus, true)}</div></div>`;
    if (key === 'cls') return `${it.primary.length ? `<div><div class="lbl">★ Favoured — rolls high (best of 3 dice)</div><div class="chips">${statChips(it.primary, 'pri')}</div></div>` : '<p>A life with no special training. Every stat is left to chance.</p>'}
      ${it.secondary.length ? `<div><div class="lbl">◆ Trained — rolls above average</div><div class="chips">${statChips(it.secondary, 'sec')}</div></div>` : ''}
      ${it.weak.length ? `<div><div class="lbl">▼ Neglected — rolls low</div><div class="chips">${statChips(it.weak, 'down')}</div></div>` : ''}
      <div class="chips"><span class="chip">Class tier ×${W.classTier(it).toFixed(2)}</span></div>`;
    return `<p>${esc(it.adj)} at heart — ${it.moral > 0 ? 'leans to the light' : it.moral < 0 ? 'leans to the dark' : 'walks the line between'}. This shapes the portrait.</p><div class="chips">${bonusChips(it.bonus, true)}</div>`;
  }

  // ---------- the wheel ----------
  const wheel = { canvas: $('#wheel'), items: [], angle: 0, spinning: false, lit: -1 };
  const SEG = 14;
  function wheelItems(pool, result) {
    const set = new Set([result]);
    const rare = pool.filter((x) => W.rarityIndex(x) >= 4 && x !== result);
    for (let i = 0; i < 2 && rare.length; i++) set.add(rare[Math.floor(rng() * rare.length)]);
    let guard = 0;
    while (set.size < Math.min(SEG, pool.length) && guard++ < 500) set.add(W.pick(pool, rng));
    const arr = [...set];
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
  function drawWheel() {
    const cv = wheel.canvas, c = cv.getContext('2d'), R = cv.width / 2, n = wheel.items.length, seg = 6.283185 / n;
    c.clearRect(0, 0, cv.width, cv.height);
    c.save(); c.translate(R, R); c.rotate(wheel.angle - Math.PI / 2);
    wheel.items.forEach((it, i) => {
      const col = W.rarityOf(it).color, a0 = i * seg, a1 = a0 + seg, lit = i === wheel.lit;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R - 34, a0, a1); c.closePath();
      const g = c.createRadialGradient(0, 0, 90, 0, 0, R - 34);
      g.addColorStop(0, '#0e0b1c'); g.addColorStop(0.72, i % 2 ? '#1d1738' : '#16112b'); g.addColorStop(1, col + (lit ? 'cc' : '55'));
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(232,200,122,.35)'; c.lineWidth = 2; c.stroke();
      c.save(); c.rotate(a0 + seg / 2);
      c.fillStyle = col; c.beginPath(); c.arc(R - 62, 0, 9, 0, 6.28); c.fill();
      c.fillStyle = lit ? '#fff' : '#e9e4f6'; c.textAlign = 'right'; c.textBaseline = 'middle';
      let fs = 34; c.font = `600 ${fs}px Inter, system-ui, sans-serif`;
      while (c.measureText(it.name).width > R - 250 && fs > 18) { fs -= 2; c.font = `600 ${fs}px Inter, system-ui, sans-serif`; }
      if (lit) { c.shadowColor = col; c.shadowBlur = 22; }
      c.fillText(it.name, R - 84, 0);
      c.restore();
    });
    c.restore();
    // rim
    c.save(); c.translate(R, R);
    c.beginPath(); c.arc(0, 0, R - 20, 0, 6.29); c.lineWidth = 28;
    const rim = c.createLinearGradient(-R, -R, R, R); rim.addColorStop(0, '#fbe7b3'); rim.addColorStop(0.5, '#a9772a'); rim.addColorStop(1, '#f1d48e');
    c.strokeStyle = rim; c.stroke();
    for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283 + wheel.angle; c.beginPath(); c.arc(Math.cos(a) * (R - 20), Math.sin(a) * (R - 20), 5, 0, 6.28); c.fillStyle = i % 2 ? '#fff6d6' : '#6b4a13'; c.fill(); }
    c.restore();
  }
  function spinTo(index) {
    return new Promise((resolve) => {
      const n = wheel.items.length, seg = 6.283185 / n, two = 6.283185;
      const want = -(index + 0.2 + rng() * 0.6) * seg;
      const start = wheel.angle, turns = calm ? 1 : 5 + Math.floor(rng() * 2);
      let end = want; while (end < start + turns * two) end += two;
      const dur = calm ? 900 : 5200 + rng() * 800, t0 = performance.now();
      wheel.spinning = true;
      (function step(now) {
        const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4);
        wheel.angle = start + (end - start) * e;
        const under = Math.floor((((-wheel.angle % two) + two) % two) / seg) % n;
        if (under !== wheel.lit) { wheel.lit = under; sfx.tick(); }
        drawWheel();
        if (t < 1) requestAnimationFrame(step); else { wheel.spinning = false; wheel.angle %= two; resolve(); }
      })(t0);
    });
  }

  // ---------- a run: five spins ----------
  let run = null;
  function startRun(name, opts, mode) {
    run = { name, opts: opts || {}, mode: mode || 'pure', picks: {}, step: 0, defy: settings.defy ? 2 : 0, allowDefy: settings.defy, usedDefy: false, pending: null, state: 'ready' };
    go('spin'); setupWheel();
  }
  function renderSlots() {
    $('#spinName').textContent = run.name;
    $('#defyLeft').textContent = run.defy; $('.defy-count').hidden = !run.allowDefy;
    $('#fateSlots').innerHTML = W.WHEELS.map((w, i) => {
      const it = run.picks[w.key];
      return `<li class="${it ? '' : i === run.step ? 'now' : 'todo'}" style="${it ? rarVar(it) : ''}"><small>${w.title}${run.opts.locks && run.opts.locks[w.key] ? ' · 🔒 chosen' : ''}</small><b>${it ? esc(it.name) : i === run.step ? '…' : '—'}</b></li>`;
    }).join('');
  }
  function finishRun() { const c = F.finish(W.build(run.name, run.picks, rng), rng, run.opts); c.mode = run.mode; c.pure = run.mode === 'pure' && !run.usedDefy; forge(c); }
  function setupWheel() {
    const locks = run.opts.locks || {}; // wheels the player locked are not spun
    while (run.step < W.WHEELS.length && locks[W.WHEELS[run.step].key]) { const lw = W.WHEELS[run.step]; run.picks[lw.key] = W.find(lw.pool, locks[lw.key]); run.step++; }
    if (run.step >= W.WHEELS.length) return finishRun();
    const w = W.WHEELS[run.step], pool = D[w.pool];
    run.pending = W.pick(pool, rng);
    wheel.items = wheelItems(pool, run.pending); wheel.lit = -1;
    run.state = 'ready';
    $('#wheelStep').textContent = `Wheel ${run.step + 1} of ${W.WHEELS.length}`;
    $('#wheelTitle').textContent = w.title; $('#wheelBlurb').textContent = w.blurb;
    const res = $('#result'); res.className = 'result panel empty'; res.style.cssText = '';
    res.innerHTML = `<div><div style="font-size:42px">☸</div>${pool.length} possible fates on this wheel.<br>Spin to learn yours.</div>`;
    const btn = $('#spinBtn'); btn.disabled = false; btn.textContent = 'SPIN'; btn.classList.add('pulse');
    renderSlots(); drawWheel();
  }
  async function doSpin() {
    if (!run || run.state !== 'ready') return;
    run.state = 'spinning';
    const btn = $('#spinBtn'); btn.disabled = true; btn.classList.remove('pulse'); btn.textContent = '…';
    await spinTo(wheel.items.indexOf(run.pending));
    if (view !== 'spin') return;
    run.state = 'landed';
    const w = W.WHEELS[run.step], it = run.pending, rar = W.rarityOf(it), ri = W.rarityIndex(it);
    sfx.land(ri);
    const box = wheel.canvas.getBoundingClientRect();
    if (ri >= 2) burst(box.left + box.width / 2, box.top + 30, rar.color, 30 + ri * 35);
    const res = $('#result'); res.className = 'result panel landed'; res.style.cssText = rarVar(it);
    const odds = W.chance(it, D[w.pool]);
    res.innerHTML = `<span class="rar-tag">${rar.name} ${w.title}</span><h3>${esc(it.name)}</h3>
      <div class="odds">${(odds * 100).toFixed(odds < 0.01 ? 2 : 1)}% chance · 1 in ${Math.round(1 / odds)}</div>
      <div class="effect">${effectHtml(w.key, it)}</div>
      <div class="actions"><button class="btn gold" id="acceptBtn">${W.WHEELS.slice(run.step + 1).every((x) => (run.opts.locks || {})[x.key]) ? 'Accept & forge stats' : 'Accept fate'}</button>
      ${run.allowDefy ? `<button class="btn" id="defyBtn" ${run.defy ? '' : 'disabled'}>↻ Defy fate (${run.defy} left)</button>` : ''}</div>`;
    $('#acceptBtn').onclick = accept; if ($('#defyBtn')) $('#defyBtn').onclick = defy; $('#acceptBtn').focus();
    btn.textContent = '✓';
  }
  function accept() {
    if (!run || run.state !== 'landed') return;
    run.picks[W.WHEELS[run.step].key] = run.pending;
    run.step++;
    setupWheel();
  }
  function defy() {
    if (!run || run.state !== 'landed' || !run.defy) return;
    run.defy--; run.usedDefy = true; setupWheel(); doSpin();
  }
  $('#spinBtn').addEventListener('click', doSpin);
  addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea') || $('#settings').open) return;
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    if (view === 'spin' && run) { e.preventDefault(); if (run.state === 'ready') doSpin(); else if (run.state === 'landed') accept(); }
    else if (view === 'forge' && !$('#revealBtn').disabled) { e.preventDefault(); $('#revealBtn').click(); }
  });

  // ---------- forging the stats ----------
  const GRADE_COL = { F: '#8a8f9c', E: '#b9a48c', D: '#7fd18b', C: '#5fc6e8', B: '#5c8dff', A: '#b97bff', S: '#ffb52e', SS: '#ff7a3d', SSS: '#ff4d6d', EX: '#ff3df2' };
  const AFF_MARK = { primary: '★', secondary: '◆', neutral: '·', weak: '▼' };
  let current = null, forgeToken = 0;
  async function forge(c) {
    current = c; const my = ++forgeToken;
    archive.unshift(c); saveArchive();
    go('forge');
    $('#forgeTitle').textContent = `Forging ${c.name}`;
    $('#forgeSub').textContent = `${cap(c.gender)} ${c.picks.race} ${c.picks.cls} · class tier ×${c.tier.toFixed(2)} · talent potential ×${c.pot.toFixed(2)}`;
    $('#forgeThreads').innerHTML = ''; $('#revealBtn').disabled = true;
    $('#forgeRows').innerHTML = S.map((k) => {
      const d = c.detail[k], base = d.race + d.origin;
      return `<div class="frow" data-k="${k}"><div class="fname"><span>${D.STAT_INFO[k].icon}</span>${statName(k)}</div>
        <div class="aff ${d.aff}">${AFF_MARK[d.aff]} ${W.AFFINITY[d.aff].label}</div>
        <div class="fbase">Base <b>${Math.max(1, base)}</b><small>${esc(c.picks.race)} ${d.race}${d.origin ? ` ${d.origin > 0 ? '+' : '−'} ${Math.abs(d.origin)} origin` : ''}</small></div>
        <div class="froll">Job roll ×<b class="jr">?</b><em class="rw">&nbsp;</em></div>
        <div class="fpct ${d.pct > 0 ? 'up' : d.pct < 0 ? 'down' : ''}">${d.pct ? (d.pct > 0 ? '+' : '') + d.pct + '%' : ''}</div>
        <div class="fval"><b class="fv">–</b><span class="grade" style="visibility:hidden">F</span></div></div>`;
    }).join('');
    for (const k of S) {
      if (my !== forgeToken) return;
      const row = $(`.frow[data-k="${k}"]`), d = c.detail[k];
      row.classList.add('live');
      if (!calm) for (let i = 0; i < 9; i++) { $('.jr', row).textContent = (0.45 + rng() * 2.75).toFixed(2); $('.fv', row).textContent = Math.round(rng() * c.stats[k] * 1.6 + 1); await sleep(38); }
      $('.jr', row).textContent = d.job.toFixed(2);
      const rw = $('.rw', row); rw.textContent = d.roll + ' roll'; rw.className = 'rw ' + d.roll;
      $('.fv', row).textContent = c.stats[k];
      const g = $('.grade', row); g.textContent = d.grade; g.style.cssText = `--g:${GRADE_COL[d.grade]}`;
      sfx.blip(d.u);
      await sleep(calm ? 20 : 150);
    }
    if (my !== forgeToken) return;
    const gifts = [[F.BLOOD[c.bloodline], 'Bloodline'], [F.BLESS[c.blessing], 'Blessing'], [F.CURSE[c.curse], 'Curse'], [F.ART[c.artifact], 'Relic']].filter(([x]) => x && Object.keys(x.bonus).length);
    $('#forgeThreads').innerHTML = c.threads.map((t) => `<div class="thread"><b>Fate Thread — ${esc(t.name)}</b><p>${esc(t.desc)}</p></div>`).join('') +
      gifts.map(([x, label]) => `<div class="thread gift"><b>${label} — ${esc(x.name)}</b><div class="chips">${modChips(x.bonus)}</div></div>`).join('');
    if (c.threads.length) { sfx.land(4); burst(innerWidth / 2, innerHeight * 0.6, '#ff4d6d', 90); }
    $('#revealBtn').disabled = false; $('#revealBtn').focus();
  }
  $('#revealBtn').addEventListener('click', () => current && showCard(current, true));

  // ---------- painted portrait (drawn locally; an AI image replaces it when a key is set) ----------
  const sigil = (cv, c, w) => V.art(cv, c, w); // backdrop from identity and affinity + painted character

  // ---------- AI portrait ----------
  let portraitToken = 0;
  let portraitAbort = null;
  const blobUrls = new Map();
  const PARROT_STYLE_MAP = {
    painting: 'ref:optionKeyName:Fantasy Painting',
    anime: 'ref:optionKeyName:Painted Anime Plus',
    realistic: 'ref:optionKeyName:Cinematic',
    ink: 'ref:optionKeyName:Watercolor',
    pixel: 'ref:optionKeyName:Pixel Art',
  };
  const PARROT_FALLBACK_STYLES = [
    { value: 'ref:optionKeyName:Painted Anime Plus', text: 'Painted Anime Plus' },
    { value: 'ref:optionKeyName:Painted Anime', text: 'Painted Anime' },
    { value: 'ref:optionKeyName:Fantasy Painting', text: 'Fantasy Painting' },
    { value: 'ref:optionKeyName:Fantasy Portrait', text: 'Fantasy Portrait' },
    { value: 'ref:optionKeyName:Anime', text: 'Anime' },
    { value: 'ref:optionKeyName:Cinematic', text: 'Cinematic' },
    { value: 'ref:optionKeyName:Digital Painting', text: 'Digital Painting' },
    { value: 'ref:optionKeyName:Concept Art', text: 'Concept Art' },
    { value: 'ref:optionKeyName:Painterly', text: 'Painterly' },
    { value: 'ref:optionKeyName:Oil Painting', text: 'Oil Painting' },
    { value: 'ref:optionKeyName:Watercolor', text: 'Watercolor' },
    { value: 'ref:optionKeyName:Studio Ghibli', text: 'Studio Ghibli' },
    { value: 'ref:optionKeyName:League of Legends', text: 'League of Legends' },
    { value: 'ref:optionKeyName:Pixel Art', text: 'Pixel Art' },
    { value: 'ref:optionKeyName:Manga', text: 'Manga' },
    { value: 'ref:optionKeyName:Realistic images', text: 'Realistic images' },
  ];
  async function cachedUrl(id) {
    if (blobUrls.has(id)) return blobUrls.get(id);
    const blob = await Portraits.get(id);
    if (!blob) return null;
    const url = URL.createObjectURL(blob); blobUrls.set(id, url); return url;
  }
  async function fetchWithTimeout(url, opt, ms) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), ms || 25000);
    try { return await fetch(url, Object.assign({}, opt || {}, { signal: ctrl.signal })); }
    finally { clearTimeout(timer); }
  }
  async function cacheAndShow(c, blob, my, show, say, label) {
    await Portraits.put(c.id, blob);
    const old = blobUrls.get(c.id); if (old) URL.revokeObjectURL(old);
    blobUrls.delete(c.id);
    if (my !== portraitToken) return;
    show(await cachedUrl(c.id));
    say(label || 'Portrait painted by AI.');
  }
  function b64ToBlob(b64, mime) {
    const bin = atob(b64.includes(',') ? b64.split(',')[1] : b64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime || 'image/png' });
  }
  function portraitRequest(c) {
    const q = encodeURIComponent(prompt2(c));
    const tail = `width=768&height=1024&seed=${c.seed}&nologo=true`;
    if (settings.key) return [`https://gen.pollinations.ai/image/${q}?${tail}&model=flux`, { headers: { Authorization: 'Bearer ' + settings.key } }];
    return [`https://image.pollinations.ai/prompt/${q}?${tail}`, {}];
  }
  async function paintPollinations(c, my, show, say) {
    const tries = 4;
    for (let i = 1; i <= tries; i++) {
      if (my !== portraitToken) return;
      say(i === 1 ? 'Fate is painting the portrait…' : `The painter is busy — still in the queue (try ${i} of ${tries})…`, true);
      try {
        const [url, opt] = portraitRequest(c);
        const res = await fetchWithTimeout(url, opt, 35000);
        if (res.ok && (res.headers.get('content-type') || '').startsWith('image')) {
          await cacheAndShow(c, await res.blob(), my, show, say, 'Portrait painted by Pollinations.');
          return;
        }
        if (res.status === 401 || res.status === 403) { say('The image service rejected the key — clear it in Settings (⚙) or switch provider.'); return; }
        if (res.status === 402) { say('The image key has run out of credit — clear it in Settings (⚙) or switch provider.'); return; }
      } catch (e) { /* offline, timed out, or blocked: retry */ }
      if (i < tries) await sleep(5000);
    }
    say('Pollinations did not answer this time. Press “New look” or switch provider in Settings (⚙).');
  }
  async function paintHorde(c, my, show, say) {
    const api = 'https://aihorde.net/api/v2';
    const hdr = { 'Content-Type': 'application/json', apikey: settings.key || '0000000000', 'Client-Agent': 'wheel-of-fate:2.0:browser' };
    for (let attempt = 0; attempt < 2; attempt++) {
      if (my !== portraitToken) return;
      say(attempt ? 'Job expired on AI Horde — retrying…' : 'Sending request to AI Horde…', true);
      try {
        const res = await fetchWithTimeout(`${api}/generate/async`, {
          method: 'POST', headers: hdr,
          body: JSON.stringify({ prompt: prompt2(c), params: { width: 512, height: 704, steps: 22, n: 1, seed: String(c.seed) }, r2: false, nsfw: false }),
        }, 20000);
        if (res.status === 429) { say('AI Horde rate-limited the shared anonymous key — wait a moment or add a free Horde key in Settings (⚙).'); return; }
        if (!res.ok) { say(`AI Horde returned ${res.status} — try again or switch provider in Settings (⚙).`); return; }
        const { id } = await res.json();
        if (!id) { say('AI Horde did not return a job id.'); return; }
        let expired = false;
        for (let i = 0; i < 24; i++) {
          if (my !== portraitToken) return;
          await sleep(3000);
          const ck = await fetchWithTimeout(`${api}/generate/check/${id}`, {}, 15000);
          if (ck.status === 404) { expired = true; break; }
          if (!ck.ok) continue;
          const st = await ck.json();
          if (st.done) break;
          say(`AI Horde is painting…${st.queue_position ? ` (queue #${st.queue_position}` : ' ('}${st.wait_time ? `${st.queue_position ? ', ' : ''}~${st.wait_time}s)` : ')'}`, true);
        }
        if (my !== portraitToken) return;
        if (expired) continue;
        const fin = await fetchWithTimeout(`${api}/generate/status/${id}`, {}, 20000);
        if (fin.status === 404) continue;
        const data = await fin.json(), gen = data.generations && data.generations[0];
        if (!gen || !gen.img) { say('AI Horde timed out — press “New look” to try again.'); return; }
        const blob = gen.img.startsWith('http') ? await (await fetchWithTimeout(gen.img, {}, 25000)).blob() : b64ToBlob(gen.img, 'image/webp');
        await cacheAndShow(c, blob, my, show, say, 'Portrait painted by AI Horde.');
        return;
      } catch (e) { say('Could not reach AI Horde. Check your connection or press “New look”.'); return; }
    }
    say('AI Horde dropped the job (404). Press “New look” or switch provider in Settings (⚙).');
  }
  async function paintPuter(c, my, show, say) {
    say('Loading Puter.js browser AI…', true);
    try {
      if (!window.puter) {
        await new Promise((res, rej) => {
          const s = document.createElement('script'); s.src = 'https://js.puter.com/v2/';
          s.onload = res; s.onerror = rej; document.head.appendChild(s);
        });
      }
      if (my !== portraitToken) return;
      say('Puter.js is painting the portrait…', true);
      const el = await window.puter.ai.txt2img(prompt2(c));
      if (my !== portraitToken) return;
      const blob = await (await fetch(el.src)).blob();
      await cacheAndShow(c, blob, my, show, say, 'Portrait painted by Puter.js.');
    } catch (e) { say('Puter.js could not paint this time. Press “New look” or switch provider in Settings (⚙).'); }
  }
  async function paintParrot(c, my, show, say) {
    const baseUrl = (settings.parrotUrl || defaultParrotUrl).replace(/\/+$/, '');
    const ctrl = new AbortController();
    portraitAbort = ctrl;
    try {
      say('Connecting to ParrotAI…', true);
      let status;
      try {
        const res = await fetch(`${baseUrl}/api/status`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        status = await res.json();
      } catch (e) {
        if (e.name === 'AbortError' || my !== portraitToken) return;
        say(`ParrotAI server is offline (${baseUrl}) — run python parrot/app.py or switch provider in Settings (⚙).`);
        return;
      }
      if (status.error) { say(`ParrotAI failed to start: ${status.error}`); return; }
      if (!status.ready) {
        for (let i = 0; i < 30; i++) {
          if (my !== portraitToken || ctrl.signal.aborted) return;
          say('ParrotAI is warming up background Chrome…', true);
          await sleep(1500);
          try {
            const stRes = await fetch(`${baseUrl}/api/status`, { signal: ctrl.signal });
            if (stRes.ok) {
              const st = await stRes.json();
              if (st.error) { say(`ParrotAI failed to start: ${st.error}`); return; }
              if (st.ready) { status.ready = true; break; }
            }
          } catch (e) {
            if (e.name === 'AbortError') return;
          }
        }
        if (!status.ready) {
          if (my === portraitToken) say('ParrotAI is still warming up — press “New look” in a moment.');
          return;
        }
      }
      if (my !== portraitToken) return;
      const chosenStyle = (settings.parrotStyle && settings.parrotStyle !== 'auto')
        ? settings.parrotStyle
        : (PARROT_STYLE_MAP[settings.style] || 'ref:optionKeyName:Painted Anime Plus');
      const cleanPrompt = prompt2(c).replace(/,\s*no text,\s*no watermark/gi, '');
      say('Sending prompt to ParrotAI…', true);
      const res = await fetch(`${baseUrl}/api/generate/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          prompt: cleanPrompt,
          negative_prompt: 'text, watermark, signature, logo, blurry, low quality, deformed anatomy, extra fingers, missing fingers, extra limbs, bad proportions, duplicate, cropped',
          aspect_ratio: '512x768',
          style: chosenStyle,
          style_mix: 'ref:optionKeyName:Not Mix',
          guidance_scale: 7,
          seed: String(c.seed || ''),
          num_images: 1,
          save_local: true,
        }),
      });
      if (!res.ok) {
        let detail = `ParrotAI returned ${res.status}`;
        try { const err = await res.json(); if (err && err.detail) detail = err.detail; } catch (e) { /* ignore */ }
        say(detail);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '', currentEvent = null, gotImage = false, errMsg = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (my !== portraitToken) { try { reader.cancel(); } catch (e) { /* ignore */ } return; }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop();
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;
          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith('data:') && currentEvent) {
            try {
              const data = JSON.parse(line.slice(5).trim());
              if (currentEvent === 'stage' && data && data.text && my === portraitToken) {
                say(data.text, true);
              } else if (currentEvent === 'image' && data && data.b64) {
                gotImage = true;
                await cacheAndShow(c, b64ToBlob(data.b64, 'image/png'), my, show, say, 'Portrait painted by ParrotAI.');
              } else if (currentEvent === 'error') {
                errMsg = typeof data === 'string' ? data : 'ParrotAI returned an error.';
              }
            } catch (e) { /* ignore malformed SSE chunk */ }
            currentEvent = null;
          }
        }
      }
      if (!gotImage && my === portraitToken) {
        say(errMsg || 'ParrotAI did not return an image. Press “New look” to try again.');
      }
    } catch (e) {
      if (e.name === 'AbortError' || my !== portraitToken) return;
      say('ParrotAI stream failed. Check that python parrot/app.py is running or switch provider in Settings (⚙).');
    } finally {
      if (portraitAbort === ctrl) portraitAbort = null;
    }
  }
  async function summon(c, fresh) {
    if (portraitAbort) { portraitAbort.abort(); portraitAbort = null; }
    const my = ++portraitToken, img = $('#portrait'), status = $('#portraitStatus');
    const say = (t, busy) => { if (my === portraitToken && status) { status.textContent = t; status.classList.toggle('busy', !!busy); } };
    const show = (url) => { if (my !== portraitToken) return; img.onload = () => img.classList.add('show'); img.src = url; };
    if (fresh) { c.seed = Math.floor(rng() * 1e9); c.ownArt = false; saveArchive(); if ($('#sigil')) sigil($('#sigil'), c, 600); await Portraits.del(c.id); const u = blobUrls.get(c.id); if (u) URL.revokeObjectURL(u); blobUrls.delete(c.id); img.classList.remove('show'); }
    const have = await cachedUrl(c.id);
    if (have) { show(have); say(c.ownArt ? 'Showing the artwork you added. “New look” removes it.' : 'Portrait painted by AI.'); return; }
    if (!settings.ai) { say('Painted by the fate engine. AI portraits are switched off in Settings.'); return; }
    if (settings.provider === 'parrot') return paintParrot(c, my, show, say);
    if (settings.provider === 'puter') return paintPuter(c, my, show, say);
    if (settings.provider === 'pollinations') return paintPollinations(c, my, show, say);
    return paintHorde(c, my, show, say);
  }

  // ---------- character card ----------
  function radar(cv, c) {
    const x = cv.getContext('2d'), n = S.length, R = 92, cx = cv.width / 2, cy = cv.height / 2;
    const top = Math.max(60, ...S.map((k) => c.stats[k])), f = (v) => Math.log(v + 1) / Math.log(top + 1);
    const pt = (i, k) => { const a = (i / n) * 6.283 - 1.5708; return [cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k]; };
    x.clearRect(0, 0, cv.width, cv.height);
    [0.25, 0.5, 0.75, 1].forEach((k) => { x.beginPath(); S.forEach((_, i) => { const [px, py] = pt(i, k); x[i ? 'lineTo' : 'moveTo'](px, py); }); x.closePath(); x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 1; x.stroke(); });
    x.setLineDash([4, 4]); x.beginPath(); S.forEach((_, i) => { const [px, py] = pt(i, f(10)); x[i ? 'lineTo' : 'moveTo'](px, py); }); x.closePath(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.stroke(); x.setLineDash([]);
    const col = D.RANKS[c.rankIndex].color;
    x.beginPath(); S.forEach((k, i) => { const [px, py] = pt(i, f(c.stats[k])); x[i ? 'lineTo' : 'moveTo'](px, py); }); x.closePath();
    x.fillStyle = col + '44'; x.fill(); x.strokeStyle = col; x.lineWidth = 2.5; x.shadowColor = col; x.shadowBlur = 14; x.stroke(); x.shadowBlur = 0;
    x.font = '600 12px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    S.forEach((k, i) => { const [px, py] = pt(i, 1.2); x.fillStyle = D.STAT_INFO[k].color; x.fillText(k, px, py); });
  }
  const record = (c) => (c.wins || c.losses || c.titles ? `${c.titles ? '🏆'.repeat(Math.min(c.titles, 5)) + ' ' : ''}${c.wins || 0}W–${c.losses || 0}L` : '');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const WRAR = (w) => D.RARITIES[w >= 30 ? 0 : w >= 12 ? 1 : w >= 6 ? 2 : w >= 3 ? 3 : w >= 1.5 ? 4 : 5]; // rarity of a codex entry from its weight
  const modChips = (b) => Object.entries(b).map(([k, v]) => `<span class="chip ${v > 0 ? 'up' : 'down'}">${v > 0 ? '+' : ''}${v}% ${statName(k)}</span>`).join('');
  const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
  // the text sent to an image service, or copied for use in any image generator
  const prompt2 = (c) => `${c.gender} character, ` + W.buildPrompt(c, settings.style).replace('upper body, centered composition', 'full body, dynamic pose, centered composition') +
    `, ${V.sceneName(c).toLowerCase()} behind them, ${c.affinities.map((a) => F.AFF[a].name.toLowerCase()).join(' and ')} magic effects, original character design`;
  let cardTab = 'status';
  function showCard(c, fanfare) {
    F.upgrade(c); c.hp = 60 + c.stats.VIT * 8; current = c; forgeToken++;
    const p = W.picksOf(c), rank = D.RANKS[c.rankIndex], top = Math.max(100, ...S.map((k) => c.stats[k]));
    const kit = K.KIT[p.cls.kit], cat = K.CAT[p.race.cat], sub = kit.subs.find((x) => x.id === c.sub), aff = c.affinities.map((a) => F.AFF[a]);
    const r8 = K.RARITY8.find((r) => r.key === c.rarity.key), guild = K.GUILD.find((g) => g.key === c.guild.key), fate = K.FATES.find((f) => f.id === c.fate), threat = K.THREATS.find((t) => t.name === c.threat);
    const style = K.STYLES.find((x) => x.id === c.style), bl = F.BLOOD[c.bloodline], art = F.ART[c.artifact], bless = F.BLESS[c.blessing], curse = F.CURSE[c.curse];
    const armor = K.ARMOR.find((a) => a.id === c.armor), fac = K.FACTIONS.find((f) => f.id === c.faction), pro = K.PROFESSIONS.find((f) => f.id === c.profession);
    const hid = K.HIDDEN.find((x) => x.id === c.hidden), form = K.TRANSFORMS.find((t) => t.id === c.transform), P = c.potential;
    const el = $('#card'); el.style.cssText = `--rank:${rank.color};--aff:${aff[0].color};--rar8:${r8.color}`;
    const saved = archive.some((a) => a.id === c.id);
    const mode = c.mode === 'guided' ? 'Guided Fate' : c.mode === 'custom' ? 'Custom Fate' : c.pure ? '⚜ Pure Fate (no re-spins)' : 'Pure Fate';
    const skill = (id, kind) => { const a = F.ABIL[id], r = WRAR(a.weight); return `<div class="skill" style="--rar:${r.color}"><canvas width="112" height="112" data-fx="${a.fx}"></canvas><div><b>${esc(a.name)}</b><small>${kind} · ${a.category} · ${r.name}</small><p>${esc(a.desc)}</p><p class="lim">Limit: ${esc(a.limit)}</p></div></div>`; };
    const evo = (now, path) => `<div class="evo"><span class="now">${esc(now)}</span>${path.map((st, i) => `<i>→</i><span class="${i < P.overall && i < c.evolution.reach ? 'open' : 'locked'}">${i < c.evolution.reach ? '' : '🔒 '}${esc(st)}</span>`).join('')}</div>`;
    const row = (k, v) => `<div class="kv"><span>${k}</span><div>${v}</div></div>`;
    const echoes = F.match(c, 5).map((m) => { const e = m.entry; return `<div class="echo panel"><div class="pct" style="--p:${m.pct}"><b>${m.pct}%</b><small>similar</small></div><div><h4>${esc(e.name)} <small>${esc(e.franchise)} · ${esc(e.stage)}</small></h4>
      <p class="eline">${esc(e.species)} · started as <b>${esc(e.archetype)}</b> · became <b>${esc(e.identity)}</b></p>
      <p class="eline">${cap(e.role)} · ${esc(e.source)} · power bracket: ${e.tier}</p>
      <p><b>Why:</b> ${esc(m.reasons.join('; '))}.</p>${m.differences.length ? `<p><b>Where they differ:</b> ${esc(m.differences.join('; '))}.</p>` : ''}
      <p class="eline">Known for: ${esc(e.feat)}. Strength: ${esc(e.strengths)}. Weakness: ${esc(e.weaknesses)}.</p></div></div>`; }).join('');
    const tabs = [['status', 'Status'], ['skills', 'Abilities'], ['gear', 'Gear'], ['destiny', 'Destiny'], ['lore', 'Lore'], ['echo', 'Anime echoes']];
    el.innerHTML = `
      <div class="tcg-wrap"><div class="tcg" id="tcg">
        <div class="tcg-inner"><canvas id="sigil"></canvas><img id="portrait" alt="Artwork of ${esc(c.name)}">
          <div class="tcg-shine"></div><div class="rank-badge">${rank.key}</div><div class="pow-badge"><small>POWER</small><b>${c.power.toLocaleString()}</b></div>
          <div class="scene-tag">${esc(V.sceneName(c))}</div>
          <div class="tcg-plate"><div class="stars">${'★'.repeat(r8.stars)}<span>${r8.name}</span></div><h3>${esc(c.name)} <em>${esc(c.epithet)}</em></h3><p>${esc(c.identity)}</p></div></div></div>
        <div class="portrait-bar"><span class="status" id="portraitStatus"></span>
          <select id="styleSel" aria-label="AI portrait style">${Object.keys(W.STYLES).map((k) => `<option value="${k}" ${k === settings.style ? 'selected' : ''}>${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select>
          <button class="btn" id="repaintBtn">↻ New look</button><button class="btn" id="ownArtBtn">🖼 Use my art</button><input type="file" id="ownArtFile" accept="image/*" hidden><button class="btn" id="dlBtn">⬇ Download card</button></div></div>
      <div class="sheet">
        <div class="sheet-head"><span class="step">${mode}${record(c) ? ' · ' + record(c) : ''}</span><h2>${esc(c.name)} <em>${esc(c.epithet)}</em></h2>
          <div class="stars big">${'★'.repeat(r8.stars)}<span>${r8.name} soul</span></div>
          <p class="sub">${esc(c.identity)} — ${esc(c.subtitle)}</p>
          <div class="idrow"><span class="idc"><small>Level</small><b>Lv. ${c.level}</b></span><span class="idc"><small>Class</small><b>${esc(p.cls.name)}</b></span><span class="idc"><small>Race</small><b>${D.CATEGORIES[p.race.cat].icon} ${esc(p.race.name)}</b></span>
            <span class="idc"><small>Gender</small><b>${c.gender === 'male' ? '♂ Male' : '♀ Female'}</b></span>${aff.map((a) => `<span class="idc" style="--c:${a.color}"><small>Affinity</small><b style="color:${a.color}">${a.name}</b></span>`).join('')}</div>
          <div class="res"><div class="resbar hp"><span>HP</span><div><i></i></div><b>${c.hp.toLocaleString()} / ${c.hp.toLocaleString()}</b></div><div class="resbar mp"><span>MP</span><div><i></i></div><b>${c.mp.toLocaleString()} / ${c.mp.toLocaleString()}</b></div></div></div>
        <div class="tabs ptabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" data-pt="${k}" class="${k === cardTab ? 'on' : ''}">${t}</button>`).join('')}</div>

        <div class="pane" data-pane="status">
          <div class="quad"><div class="panel q" style="--c:${rank.color}"><small>Power rank</small><b>${rank.key}</b><span>${esc(rank.title)} · ${c.power.toLocaleString()} power</span></div>
            <div class="panel q"><small>Guild rank</small><b>${esc(guild.key)}</b><span>${esc(guild.name)} — ${esc(c.guild.note)}</span></div>
            <div class="panel q"><small>Threat class</small><b class="word">${esc(c.threat)}</b><span>${esc(threat.desc)}</span></div>
            <div class="panel q" style="--c:${r8.color}"><small>Fate rating</small><b class="word">${esc(fate.name)}</b><span>${esc(fate.desc)}</span></div></div>
          <div class="panel stats-box"><canvas id="radar" width="250" height="250"></canvas><div class="bars">${S.map((k) => {
            const d = c.detail[k];
            return `<div class="bar" style="--c:${D.STAT_INFO[k].color}" title="${W.AFFINITY[d.aff].label} by class · base ${Math.max(1, d.race + d.origin)} · job roll ×${d.job.toFixed(2)} (${d.roll})"><span>${D.STAT_INFO[k].icon} ${statName(k)} <span class="aff-dot">${d.aff === 'neutral' ? '' : AFF_MARK[d.aff]}</span></span>
              <div class="track"><div class="fill" data-w="${(100 * Math.log(c.stats[k] + 1) / Math.log(top + 1)).toFixed(1)}"></div></div><b>${c.stats[k]}</b><span class="grade" style="--g:${GRADE_COL[d.grade]}">${d.grade}</span></div>`;
          }).join('')}</div></div>
          <div class="panel kvs">${row('Trained as', `<b>${esc(p.cls.name)}</b> · ${esc(sub.name)} <small>${esc(sub.desc)}</small>`)}${row('Has become', `<b>${esc(c.identity)}</b>${c.offClass ? ` <small>their real strength is ${statName(c.topStat).toLowerCase()}, which the class never trained</small>` : ''}`)}
            ${row('Combat role', `<b>${cap(c.role)}</b>${c.role2 ? ' / ' + cap(c.role2) : ''} <small>${esc(K.ROLES[c.role])}</small>`)}${row('Power source', `<b>${esc(c.source)}</b> <small>${esc(K.SOURCES[c.source] || '')}</small>`)}
            ${row('Fighting style', `<b>${esc(style.name)}</b> <small>${esc(style.desc)}</small>`)}</div>
          <div class="duo"><div class="panel mini"><div class="lbl">Strengths</div><ul class="pm plus">${c.strengths.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div><div class="panel mini"><div class="lbl">Weaknesses and limits</div><ul class="pm minus">${c.weaknesses.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div></div>
        </div>

        <div class="pane" data-pane="skills">
          <div class="panel kvs">${aff.map((a, i) => row(i ? 'Second affinity' : 'Affinity', `<b style="color:${a.color}">${esc(a.name)}</b> <small>${esc(a.desc)} Strong against ${a.beats.map((b) => F.AFF[b === 'soul' ? 'spirit' : b].name).join(', ') || 'nothing in particular'}; weak against ${a.loses.map((b) => F.AFF[b === 'soul' ? 'spirit' : b].name).join(', ') || 'nothing in particular'}.</small>`)).join('')}
            ${c.hybrid ? row('Fused affinity', `<b>${esc(c.hybrid)}</b> <small>two affinities in one soul have merged into something new</small>`) : ''}${P.latentMagic ? row('Latent magic', '<b>Unknown</b> <small>the appraisal shows nothing, which is not the same as nothing being there</small>') : ''}</div>
          <div class="lbl">Primary abilities</div><div class="skills">${c.abilities.primary.map((id) => skill(id, 'Primary')).join('')}</div>
          <div class="lbl">Secondary abilities</div><div class="skills">${c.abilities.secondary.map((id) => skill(id, 'Secondary')).join('')}</div>
          <div class="duo"><div class="panel mini"><div class="lbl">Signature move</div><b>${esc(c.ability)}</b></div><div class="panel mini"><div class="lbl">Transformation</div><b>${form ? esc(form.name) : 'None yet'}</b><p class="small">${form ? esc(form.desc) : 'No second form has shown itself.'}</p></div></div>
        </div>

        <div class="pane" data-pane="gear">
          <div class="duo"><div class="panel mini"><div class="lbl">Weapon</div><b>${esc(c.weapon)}</b></div><div class="panel mini"><div class="lbl">Armour · ${esc(armor.weight)}</div><b>${esc(armor.name)}</b></div></div>
          <div class="panel relic ${art ? '' : 'none'}"><div class="lbl">Legendary item</div>${art ? `<b>${esc(art.name)}</b> <small>${esc(art.type)} · ${WRAR(art.weight).name}</small><p>${esc(cap(art.look))}. ${esc(art.lore)}</p><div class="chips">${modChips(art.bonus)}</div><p class="lim">Price: ${esc(art.cost)}</p>` : '<p>No relic has chosen them yet. Relics find the lucky and the high-ranked more often.</p>'}</div>
          <div class="duo"><div class="panel mini bless"><div class="lbl">Blessing</div>${bless ? `<b>${esc(bless.name)}</b><p class="small">${esc(bless.desc)}</p><div class="chips">${modChips(bless.bonus)}</div>` : '<b>None</b>'}</div>
            <div class="panel mini curse"><div class="lbl">Curse</div>${curse ? `<b>${esc(curse.name)}</b><p class="small">${esc(curse.desc)}</p><div class="chips">${modChips(curse.bonus)}</div>` : '<b>None</b>'}</div></div>
          <div class="panel kvs">${row('Bloodline', `<b>${esc(bl.name)}</b> <small>${esc(bl.desc)}</small>${Object.keys(bl.bonus).length ? `<div class="chips">${modChips(bl.bonus)}</div>` : ''}`)}${row('Former trade', `<b>${esc(pro.name)}</b> <small>${esc(pro.desc)}</small>`)}</div>
          ${c.mods ? '' : '<p class="small">This character was created before version 2.0, so bloodline, blessing, curse and relic are part of the story but do not change the saved stats.</p>'}
        </div>

        <div class="pane" data-pane="destiny">
          <div class="quad"><div class="panel q" style="--c:${aff[0].color}"><small>Hidden potential</small><b>${P.overall}<em>/100</em></b><span>current power says nothing about this number</span></div>
            <div class="panel q"><small>Growth rate</small><b class="word">${esc(P.growth)}</b><span>how quickly training pays off</span></div>
            <div class="panel q"><small>Awakening chance</small><b>${P.awakening}<em>%</em></b><span>odds of a breakthrough in a crisis</span></div>
            <div class="panel q" style="--c:${D.RANKS.find((r) => r.key === P.ceiling).color}"><small>Rank ceiling</small><b>${esc(P.ceiling)}</b><span>the highest rank they could ever reach</span></div></div>
          <div class="panel"><div class="lbl">Now, and the most they could become (comparison scale 1–100)</div>${S.map((k) => `<div class="pbar" style="--c:${D.STAT_INFO[k].color}"><span>${D.STAT_INFO[k].icon} ${statName(k)}</span><div class="track"><i class="capfill" style="width:${P.stats[k]}%"></i><i class="now" style="width:${F.score(c.stats[k])}%"></i></div><b>${F.score(c.stats[k])} → ${P.stats[k]}</b></div>`).join('')}</div>
          <div class="panel"><div class="lbl">Evolution of the race</div>${evo(p.race.name, c.evolution.race)}<div class="lbl" style="margin-top:12px">Advancement of the class</div>${evo(p.cls.name, c.evolution.cls)}
            <p class="small">${c.evolution.next ? `Next step: <b>${esc(c.evolution.next.race)}</b> or <b>${esc(c.evolution.next.cls)}</b>. Condition: ${esc(c.evolution.next.condition)}. Their potential opens ${c.evolution.reach} of 3 stages.` : c.evolution.reach > 0 ? `All ${c.evolution.reach} foreseeable stages within their potential have already been reached.` : 'No awakening is foreseen: their potential is too low to open the first stage. Fate has been wrong before.'}</p></div>
          <div class="panel hidden-trait"><div class="lbl">Hidden trait</div>${c.revealed ? `<b>${esc(hid.name)}</b><p>${esc(hid.desc)}</p><p class="lim">${esc(hid.unlock)}</p>` : '<p>Something about this soul is not written on the surface.</p><button class="btn" id="revealHidden">Reveal the hidden trait</button>'}</div>
          ${c.threads.map((t) => `<div class="thread"><b>Fate Thread — ${esc(t.name)}</b><p>${esc(t.desc)}</p></div>`).join('')}
        </div>

        <div class="pane" data-pane="lore">
          <div class="panel story">${esc(c.story)}</div>
          <div class="panel kvs">${row('Personality', c.persona.traits.map((t) => `<span class="chip">${esc(t)}</span>`).join(' '))}${row('Motivation', esc(cap(c.persona.motive)) + '.')}${row('Flaw', `${c.gender === 'male' ? 'He' : 'She'} ${esc(c.persona.flaw)}.`)}
            ${row('Known for', `The time ${c.gender === 'male' ? 'he' : 'she'} ${esc(c.persona.incident)}.`)}${row('Reputation', esc(c.persona.reputation))}${row('Current objective', esc(c.persona.objective))}
            ${row('Allegiance', `<b>${esc(fac.name)}</b> <small>${esc(fac.kind)}. ${esc(fac.desc)}</small>`)}${row('Lifespan', esc(cat.life))}
            ${row('Titles earned', c.earned.length ? c.earned.map((id) => `<span class="chip pri">${esc(K.TITLES.find((t) => t.id === id).name)}</span>`).join(' ') : 'None yet')}</div>
          <div class="chips">${W.WHEELS.map((w) => `<span class="pick" style="${rarVar(p[w.key])}"><small>${w.title} · ${W.rarityOf(p[w.key]).name}</small><b>${esc(p[w.key].name)}</b></span>`).join('')}</div>
        </div>

        <div class="pane" data-pane="echo">
          <p class="small">The five characters from ${new Set(F.anime().map((e) => e.franchise)).size} anime series that ${esc(c.name)} most resembles in species, archetype, role, abilities, shape of power and temperament. The percentages are this app's own estimates. Similarity is not strength: nobody here is being called as powerful as the character they echo.</p>
          ${echoes}
        </div>

        <div class="sheet-actions"><button class="btn gold" id="againBtn">Spin a new fate</button><button class="btn" id="toArenaBtn">⚔ Take to the arena</button>
          <button class="btn ${saved ? 'danger' : ''}" id="keepBtn">${saved ? 'Remove from archive' : 'Save to archive'}</button></div>
        <details class="prompt"><summary>Art prompt (for any image generator)</summary><p id="promptText"></p><button class="btn" id="copyPrompt">Copy prompt</button></details>
      </div>`;
    go('card');
    sigil($('#sigil'), c, 600); radar($('#radar'), c);
    $$('.skill canvas', el).forEach((cv) => V.icon(cv, cv.dataset.fx, aff[0].color));
    $('#promptText').textContent = prompt2(c);
    const showTab = (k) => { cardTab = k; $$('.ptabs button', el).forEach((b) => b.classList.toggle('on', b.dataset.pt === k)); $$('.pane', el).forEach((pn) => pn.classList.toggle('on', pn.dataset.pane === k));
      if (k === 'status') requestAnimationFrame(() => $$('.fill', el).forEach((f) => (f.style.width = f.dataset.w + '%'))); };
    $('.ptabs', el).onclick = (e) => { const b = e.target.closest('[data-pt]'); if (b) showTab(b.dataset.pt); };
    showTab(cardTab);
    requestAnimationFrame(() => $$('.resbar i', el).forEach((i) => (i.style.width = '100%')));
    const tcg = $('#tcg');
    tcg.addEventListener('pointermove', (e) => { const b = tcg.getBoundingClientRect(), mx = (e.clientX - b.left) / b.width, my = (e.clientY - b.top) / b.height;
      tcg.style.transform = `rotateY(${(mx - 0.5) * 16}deg) rotateX(${(0.5 - my) * 16}deg)`; tcg.style.setProperty('--mx', mx * 100 + '%'); tcg.style.setProperty('--my', my * 100 + '%'); });
    tcg.addEventListener('pointerleave', () => { tcg.style.transform = ''; });
    $('#repaintBtn').onclick = () => summon(c, true);
    $('#dlBtn').onclick = () => downloadCard(c);
    $('#ownArtBtn').onclick = () => $('#ownArtFile').click();
    $('#ownArtFile').onchange = async (e) => { const file = e.target.files[0]; if (!file || !file.type.startsWith('image/')) return;
      await Portraits.put(c.id, file); const u = blobUrls.get(c.id); if (u) URL.revokeObjectURL(u); blobUrls.delete(c.id); c.ownArt = true; saveArchive(); summon(c, false); };
    $('#copyPrompt').onclick = async () => { try { await navigator.clipboard.writeText(prompt2(c)); $('#copyPrompt').textContent = 'Copied'; } catch (err) { const r = document.createRange(); r.selectNodeContents($('#promptText')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); $('#copyPrompt').textContent = 'Selected — press Ctrl+C'; } };
    $('#styleSel').onchange = (e) => { settings.style = e.target.value; store.set('wof.settings', settings); $('#promptText').textContent = prompt2(c); if (settings.ai && !c.ownArt) summon(c, true); };
    if ($('#revealHidden')) $('#revealHidden').onclick = () => { c.revealed = true; saveArchive(); sfx.land(3); showCard(c); };
    $('#againBtn').onclick = () => { go('home'); $('#nameInput').focus(); };
    $('#toArenaBtn').onclick = () => {
      if (!archive.some((a) => a.id === c.id)) rivals.set(c.id, c);
      go('arena');
      if (!$(`option[value="${c.id}"]`, $('#fighterA'))) {
        const opt = document.createElement('option');
        opt.value = c.id; opt.textContent = `${c.name} — ${c.rank} · ${c.picks.race} ${c.picks.cls}`;
        $('#fighterA').prepend(opt);
      }
      $('#fighterA').value = c.id;
    };
    $('#keepBtn').onclick = () => { if (archive.some((a) => a.id === c.id)) { archive = archive.filter((a) => a.id !== c.id); } else archive.unshift(c); saveArchive(); showCard(c); };
    if (fanfare) { sfx.rank(c.rankIndex); const b = tcg.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 3, rank.color, 60 + c.rankIndex * 30); }
    summon(c, false);
  }

  // ---------- download the card as a picture ----------
  function saveFile(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function drawCover(x, img, dx, dy, dw, dh) {
    const ir = img.naturalWidth / img.naturalHeight, dr = dw / dh;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (ir > dr) { sw = sh * dr; sx = (img.naturalWidth - sw) / 2; }
    else { sh = sw / dr; sy = (img.naturalHeight - sh) / 2; }
    x.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  function downloadCard(c) {
    const cv = document.createElement('canvas'), x = cv.getContext('2d'), rank = D.RANKS[c.rankIndex];
    const r8 = K.RARITY8.find((r) => r.key === c.rarity.key), aff = F.AFF[c.affinities[0]];
    cv.width = 720; cv.height = 1100;
    let g = x.createLinearGradient(0, 0, 720, 1100); g.addColorStop(0, '#ffffff'); g.addColorStop(0.12, rank.color); g.addColorStop(0.5, '#15121f'); g.addColorStop(0.88, rank.color); g.addColorStop(1, '#ffffff');
    x.fillStyle = g; x.beginPath(); x.roundRect(0, 0, 720, 1100, 34); x.fill();
    x.save(); x.beginPath(); x.roundRect(18, 18, 684, 1064, 22); x.clip(); x.fillStyle = '#07060d'; x.fillRect(0, 0, 720, 1100);
    const img = $('#portrait'), art = document.createElement('canvas');
    if (current === c && img && img.classList.contains('show') && img.naturalWidth) drawCover(x, img, 18, 18, 684, 912); else { sigil(art, c, 684); x.drawImage(art, 18, 18); }
    g = x.createLinearGradient(0, 700, 0, 940); g.addColorStop(0, 'rgba(7,6,13,0)'); g.addColorStop(1, 'rgba(7,6,13,1)'); x.fillStyle = g; x.fillRect(0, 700, 720, 240);
    x.textBaseline = 'alphabetic';
    x.fillStyle = r8.color; x.font = '700 18px Inter, system-ui, sans-serif'; x.fillText(`${'★'.repeat(r8.stars)} ${r8.name.toUpperCase()}`, 44, 838, 632);
    x.fillStyle = '#fff'; x.font = '700 44px Cinzel, Georgia, serif'; x.fillText(c.name, 44, 882, 632);
    x.fillStyle = rank.color; x.font = '700 26px Cinzel, Georgia, serif'; x.fillText(c.epithet, 44, 918, 632);
    x.fillStyle = '#c9c3df'; x.font = '500 20px Inter, system-ui, sans-serif'; x.fillText(`${c.identity} · Lv.${c.level} · Guild ${c.guild.key} · ${aff.name}`, 44, 960, 632);
    S.forEach((k, i) => { const bx = 44 + i * 80; x.fillStyle = D.STAT_INFO[k].color; x.font = '700 16px Inter, system-ui, sans-serif'; x.fillText(k, bx, 1010); x.fillStyle = '#fff'; x.font = '700 26px Cinzel, Georgia, serif'; x.fillText(c.stats[k], bx, 1044, 74); });
    x.fillStyle = '#8f89a8'; x.font = '500 14px Inter, system-ui, sans-serif'; x.fillText('WHEEL OF FATE 2.0' + (c.pure ? '  ·  PURE FATE' : ''), 44, 1070);
    x.restore();
    x.fillStyle = rank.color; x.beginPath(); x.roundRect(40, 40, 96, 96, 22); x.fill(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#0b0a14'; x.textAlign = 'center'; x.font = `900 ${rank.key.length > 2 ? 34 : 48}px Cinzel, Georgia, serif`; x.fillText(rank.key, 88, 106);
    x.textAlign = 'right'; x.fillStyle = 'rgba(7,6,13,.75)'; x.beginPath(); x.roundRect(520, 40, 160, 70, 16); x.fill();
    x.fillStyle = '#9d97b8'; x.font = '600 13px Inter, system-ui, sans-serif'; x.fillText('POWER', 664, 64); x.fillStyle = '#e8c87a'; x.font = '700 30px Cinzel, Georgia, serif'; x.fillText(c.power.toLocaleString(), 664, 98);
    cv.toBlob((b) => b && saveFile(b, `${c.name.replace(/[^\w-]+/g, '_') || 'character'}-wheel-of-fate.png`), 'image/png');
  }
  const blobToDataUrl = (blob) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(blob); });
  $('#exportBtn').addEventListener('click', async () => {
    const portraits = {};
    for (const c of archive) { const b = await Portraits.get(c.id); if (b) { const d = await blobToDataUrl(b); if (d) portraits[c.id] = d; } }
    saveFile(new Blob([JSON.stringify({ app: 'wheel-of-fate', version: 2, characters: archive, portraits }, null, 1)], { type: 'application/json' }), 'wheel-of-fate-souls.json');
  });
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    let added = 0, skipped = 0;
    try {
      const data = JSON.parse(await file.text()), list = Array.isArray(data) ? data : data.characters, pMap = (!Array.isArray(data) && data.portraits) || {};
      if (!Array.isArray(list)) throw new Error('bad');
      for (const c of list) {
        const ok = c && typeof c.id === 'string' && typeof c.name === 'string' && c.picks && c.stats && W.WHEELS.every((w) => W.find(w.pool, c.picks[w.key])) && S.every((k) => c.stats[k] > 0) && D.RANKS[c.rankIndex];
        if (ok && !archive.some((a) => a.id === c.id)) {
          c.name = c.name.slice(0, 20); F.upgrade(c); archive.push(c); added++;
          if (typeof pMap[c.id] === 'string' && pMap[c.id].startsWith('data:image/')) {
            try { const b = await (await fetch(pMap[c.id])).blob(); await Portraits.put(c.id, b); } catch (err) { /* ignore invalid portrait */ }
          }
        } else skipped++;
      }
    } catch (err) { alert('That file is not a Wheel of Fate save.'); return; }
    saveArchive(); renderArchive();
    alert(added ? `${added} soul${added > 1 ? 's' : ''} joined the hall${skipped ? ` (${skipped} already present or invalid)` : ''}.` : 'Nothing new in that file.');
  });

  // ---------- archive ----------
  async function thumb(holder, c, w) {
    holder.innerHTML = '<canvas></canvas>'; sigil($('canvas', holder), c, w);
    const url = await cachedUrl(c.id);
    if (url) { const i = new Image(); i.alt = ''; i.src = url; holder.appendChild(i); }
  }
  function renderArchive() {
    const sort = $('#archiveSort').value, list = [...archive];
    if (sort === 'power') list.sort((a, b) => b.power - a.power); else if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    const grid = $('#archiveGrid');
    if (!list.length) { grid.innerHTML = '<p class="empty-note">No souls yet. Spin the wheel and your characters will gather here.</p>'; return; }
    grid.innerHTML = list.map((c) => `<div class="tile" style="--rank:${D.RANKS[c.rankIndex].color}"><span class="tr">${c.rank}</span>
      <button type="button" class="del" data-del="${c.id}" title="Delete" aria-label="Delete ${esc(c.name)}">✕</button>
      <button type="button" class="tile-in" data-id="${c.id}" aria-label="View ${esc(c.name)}"><div class="th"></div><div class="cap"><b>${esc(c.name)}</b><span>${esc(c.picks.race)} ${esc(c.picks.cls)} · ${c.power.toLocaleString()}${record(c) ? ' · ' + record(c) : ''}</span></div></button></div>`).join('');
    $$('.tile-in', grid).forEach((t) => thumb($('.th', t), archive.find((a) => a.id === t.dataset.id), 300));
  }
  $('#archiveGrid').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) { const c = archive.find((a) => a.id === del.dataset.del); if (c && confirm(`Delete ${c.name} forever?`)) { archive = archive.filter((a) => a !== c); Portraits.del(c.id); saveArchive(); renderArchive(); } return; }
    const tile = e.target.closest('.tile-in[data-id]'); if (tile) showCard(archive.find((a) => a.id === tile.dataset.id));
  });
  $('#archiveSort').addEventListener('change', renderArchive);

  // ---------- arena ----------
  const NAMES = ['Aldric', 'Seraphine', 'Kaelen', 'Morwenna', 'Thorne', 'Isolde', 'Ragnar', 'Lyra', 'Zephyr', 'Nyx', 'Oberon', 'Vesper', 'Draven', 'Elowen', 'Fenris', 'Calista', 'Hakon', 'Mirelle', 'Soren', 'Yuki', 'Bram', 'Odessa', 'Tobias', 'Wren'];
  const rivals = new Map();
  function renderArenaPick() {
    const opts = archive.map((c) => `<option value="${c.id}">${esc(c.name)} — ${c.rank} · ${esc(c.picks.race)} ${esc(c.picks.cls)}</option>`).join('');
    const rnd = '<option value="?">🎲 A random challenger</option>';
    const a = $('#fighterA'), b = $('#fighterB'), av = a.value, bv = b.value;
    a.innerHTML = opts + rnd; b.innerHTML = rnd + opts;
    if (av && $(`option[value="${av}"]`, a)) a.value = av; if (bv && $(`option[value="${bv}"]`, b)) b.value = bv;
  }
  const fighter = (id) => { if (id !== '?') return archive.find((c) => c.id === id) || rivals.get(id); const c = F.generate(NAMES[Math.floor(rng() * NAMES.length)], rng); rivals.set(c.id, c); return c; };
  function tally(win, lose) { // only saved characters keep a record
    if (archive.includes(win)) win.wins = (win.wins || 0) + 1;
    if (archive.includes(lose)) lose.losses = (lose.losses || 0) + 1;
    saveArchive();
  }
  $('#tourneyBtn').addEventListener('click', async () => {
    const stage = $('#arenaStage'), my = ++fightToken;
    if (archive.length < 2) { stage.innerHTML = '<p class="empty-note">A tournament needs at least two saved souls.</p>'; return; }
    let pool = [...archive];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    stage.innerHTML = '<div class="panel battle-log" id="blog" style="max-height:none"></div>';
    const log = $('#blog'), line = (t, k) => { const d = document.createElement('div'); d.className = k || ''; d.textContent = t; log.appendChild(d); };
    let round = 1;
    while (pool.length > 1) {
      line(pool.length === 2 ? 'Grand Final' : pool.length <= 4 ? 'Semi-finals' : `Round ${round}`, 'win');
      const next = [];
      for (let i = 0; i < pool.length; i += 2) {
        if (my !== fightToken || view !== 'arena') return;
        const a = pool[i], b = pool[i + 1];
        if (!b) { line(`${a.name} ${a.epithet} advances unopposed.`, 'dodge'); next.push(a); continue; }
        const res = W.battle(a, b, rng), w = res.winner === a.id ? a : b, l = w === a ? b : a, last = res.log[res.log.length - 2];
        tally(w, l); next.push(w); sfx.blip(0.6);
        line(`${w.name} (${w.rank}) defeats ${l.name} (${l.rank}) after ${res.log.length - 2} moves${last && last.kind === 'crit' ? ' — finished with ' + w.ability : ''}.`, 'crit');
        await sleep(calm ? 10 : 650);
      }
      pool = next; round++;
    }
    const champ = pool[0]; champ.titles = (champ.titles || 0) + 1; saveArchive();
    const box = document.createElement('div'); box.className = 'panel fighter win champ'; box.style.cssText = `--rank:${D.RANKS[champ.rankIndex].color}`;
    box.innerHTML = `<div class="thumb"></div><div><small>🏆 TOURNAMENT CHAMPION</small><h4>${esc(champ.name)} <small>${esc(champ.epithet)}</small></h4><small>${champ.rank} · ${esc(champ.subtitle)} · ${record(champ)}</small></div>`;
    stage.prepend(box); thumb($('.thumb', box), champ, 200);
    sfx.rank(8); const b = box.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, '#e8c87a', 200); scrollTo(0, 0);
  });
  // ---------- versus: side-by-side comparison, then the animated battle ----------
  let pair = null;
  function setPair() {
    const A = fighter($('#fighterA').value), B = fighter($('#fighterB').value);
    if (!A || !B) return false;
    if (A === B) { $('#arenaStage').innerHTML = '<p class="empty-note">Pick two different souls.</p>'; return false; }
    pair = [A, B]; return true;
  }
  function showVersus(start) {
    const [A, B] = pair, o = F.odds(A, B), notes = F.analysis(A, B); fightToken++;
    const side = (c, k) => { const p = W.picksOf(c), m = F.match(c, 1)[0]; return `<div class="panel vs-side" id="v${k}" style="--rank:${D.RANKS[c.rankIndex].color}"><div class="thumb"></div><h4>${esc(c.name)} <small>${esc(c.epithet)}</small></h4><p class="sub">${esc(c.identity)}</p>
      <dl><dt>Race</dt><dd>${esc(p.race.name)}</dd><dt>Class</dt><dd>${esc(p.cls.name)}</dd><dt>Role</dt><dd>${cap(c.role)}</dd><dt>Power source</dt><dd>${esc(c.source)}</dd>
      <dt>Affinity</dt><dd>${c.affinities.map((a) => `<b style="color:${F.AFF[a].color}">${F.AFF[a].name}</b>`).join(' + ')}</dd><dt>Ranks</dt><dd>${c.rank} power · ${c.guild.key} guild · Lv. ${c.level}</dd>
      <dt>Potential</dt><dd>${c.potential.overall}/100 · ${c.potential.growth} growth</dd><dt>Abilities</dt><dd>${[...c.abilities.primary, ...c.abilities.secondary].map((id) => esc(F.ABIL[id].name)).join(', ')}</dd>
      <dt>Strength</dt><dd>${esc(c.strengths[0])}</dd><dt>Weak point</dt><dd>${esc(c.weaknesses[0])}</dd><dt>Echoes</dt><dd>${esc(m.entry.name)} <small>(${esc(m.entry.franchise)}, ${m.pct}% similar)</small></dd></dl></div>`; };
    const rows = S.map((k) => { const a = A.stats[k], b = B.stats[k], t = a + b, col = D.STAT_INFO[k].color;
      return `<div class="vrow"><b class="${a > b ? 'hi' : ''}">${a}</b><div class="vbar l"><i style="width:${100 * a / t}%;background:${col}"></i></div><span>${k}</span><div class="vbar"><i style="width:${100 * b / t}%;background:${col}"></i></div><b class="${b > a ? 'hi' : ''}">${b}</b></div>`; }).join('');
    $('#arenaStage').innerHTML = `<div class="versus">${side(A, 'A')}<div class="panel vs-mid"><div class="odds2"><b>${o}%</b><span>simulated odds<br><small>from 200 quick fights</small></span><b>${100 - o}%</b></div>${rows}
      <div class="lbl" style="margin-top:12px">How they match up</div><ul class="adv">${notes.map((n) => `<li class="${n.for}">${n.for === 'a' ? '◀ ' : ''}${esc(n.t)}${n.for === 'b' ? ' ▶' : ''}</li>`).join('')}</ul>
      <button class="btn gold big" id="startFight">⚔ Start the battle</button></div>${side(B, 'B')}</div><div id="fightBox"></div>`;
    thumb($('#vA .thumb'), A, 300); thumb($('#vB .thumb'), B, 300);
    $('#startFight').onclick = () => runFight(A, B);
    if (start) runFight(A, B);
  }
  async function loadImg(id) {
    const url = await cachedUrl(id);
    if (!url) return null;
    return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
  }
  async function runFight(A, B) {
    const my = ++fightToken, res = F.battle(A, B, rng), box = $('#fightBox'), go2 = $('#startFight'); go2.disabled = true;
    const hp = (c, k) => `<div class="panel fighter slim" id="f${k}" style="--rank:${D.RANKS[c.rankIndex].color}"><div><h4>${esc(c.name)} <small>${esc(c.identity)}</small></h4><div class="hp"><i></i></div><small class="hpn"></small></div></div>`;
    box.innerHTML = `<div class="battle-wrap"><canvas id="battleCv" aria-label="Animated battle between ${esc(A.name)} and ${esc(B.name)}"></canvas><button class="btn skip" id="skipBtn">Skip ⏭</button></div>
      <div class="duel">${hp(A, 'A')}${hp(B, 'B')}</div><div class="panel battle-log" id="blog" aria-live="polite"></div><div id="verdict"></div>`;
    const [imgA, imgB] = await Promise.all([loadImg(A.id), loadImg(B.id)]);
    if (my !== fightToken || view !== 'arena') return;
    const st = new V.Stage($('#battleCv'), A, B, { a: imgA, b: imgB }), log = $('#blog'); let fast = calm;
    $('#skipBtn').onclick = () => { fast = true; };
    const bars = (l) => { $('#fA .hp i').style.width = (100 * l.a / l.am) + '%'; $('#fB .hp i').style.width = (100 * l.b / l.bm) + '%';
      $('#fA .hpn').textContent = `${l.a} / ${l.am} HP${l.as ? ` · shield ${l.as}` : ''}`; $('#fB .hpn').textContent = `${l.b} / ${l.bm} HP${l.bs ? ` · shield ${l.bs}` : ''}`; };
    bars({ a: res.log[0].am, am: res.log[0].am, b: res.log[0].bm, bm: res.log[0].bm });
    box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    for (const l of res.log) {
      if (my !== fightToken || view !== 'arena') return;
      const line = document.createElement('div'); line.className = l.kind; line.textContent = l.t; log.appendChild(line); log.scrollTop = log.scrollHeight;
      if (!fast) setTimeout(() => { if (l.kind === 'crit') sfx.blip(1); else if (l.kind === 'hit') sfx.blip(0.2); }, 330);
      await st.play(l, fast);
      bars(l);
      if (!fast) await sleep(70);
    }
    if (my !== fightToken) return;
    const aWon = res.winner === A.id, w = aWon ? A : B, l = aWon ? B : A;
    tally(w, l);
    $('#fA').classList.add(aWon ? 'win' : 'lose'); $('#fB').classList.add(aWon ? 'lose' : 'win');
    $('#verdict').innerHTML = `<div class="panel verdict"><div class="lbl">Simulated outcome</div><h3>${esc(w.name)} ${esc(w.epithet)} wins with ${res.left}% health left</h3>
      <ul>${res.why.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="small">This is one roll of a simulation, not a verdict. Before the fight ${esc(w.name)}'s odds were ${aWon ? F.odds(A, B) : 100 - F.odds(A, B)}%${[0, 100].includes(F.odds(A, B)) ? '' : '; fight again and it may go the other way'}. It says nothing about the anime characters either fighter resembles.</p></div>`;
    $('#skipBtn').remove(); go2.disabled = false; go2.textContent = '⚔ Fight again';
    sfx.rank(5); const b = $(aWon ? '#fA' : '#fB').getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, '#e8c87a', 120);
  }
  $('#compareBtn').addEventListener('click', () => { if (setPair()) showVersus(false); });
  $('#fightBtn').addEventListener('click', () => { if (setPair()) showVersus(true); });

  // ---------- codex ----------
  // every tab is a list of rows { name, color, tag, meta, sum, f (filter value), detail (html) } built from the data tables
  let codexTab = 'race', codexOpen = null;
  const bonusText = (b, pct) => Object.entries(b).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}${pct ? '%' : ''}`).join(' · ');
  const affName = (id) => F.AFF[id === 'soul' ? 'spirit' : id].name;
  const CODEX = [
    ...W.WHEELS.map((w) => ({ key: w.key, title: { origin: 'Origins', race: 'Races', talent: 'Talents', cls: 'Classes', alignment: 'Alignments' }[w.key], count: D[w.pool].length, filter: w.key === 'race' ? 'All kinds' : w.key === 'cls' ? 'All roles' : 'All rarities',
      rows: () => [...D[w.pool]].sort((a, b) => b.weight - a.weight).map((it) => {
        const rar = W.rarityOf(it), kit = w.key === 'cls' && K.KIT[it.kit], cat = w.key === 'race' && K.CAT[it.cat];
        const sum = w.key === 'race' ? `${D.CATEGORIES[it.cat].icon} ${it.cat} · ` + S.map((k) => `${k} ${it.stats[k]}`).join(' · ')
          : w.key === 'cls' ? [it.primary.length ? '★ ' + it.primary.join(' ') : 'no focus', it.secondary.length ? '◆ ' + it.secondary.join(' ') : '', it.weak.length ? '▼ ' + it.weak.join(' ') : ''].filter(Boolean).join('  ')
            : (w.key === 'talent' ? `potential ×${W.talentPotential(it).toFixed(2)} ` : '') + bonusText(it.bonus, w.key !== 'origin');
        const extra = cat ? `<p><b>Lifespan:</b> ${cat.life}. <b>Weakness:</b> ${cat.weak}. <b>Natural traits:</b> ${cat.tags.join(', ')}.</p><p><b>Evolution:</b> ${[it.name, ...(K.RACE_PATHS[it.name] || cat.evo.map((x) => x.replace('{r}', it.name)))].join(' → ')}</p>`
          : kit ? `<p><b>Role:</b> ${cap(kit.role)} — ${K.ROLES[kit.role]} <b>Power source:</b> ${kit.source}. <b>Typical weapons:</b> ${D.KITS[it.kit].weapons.join(', ')}.</p><p><b>Subclasses:</b> ${kit.subs.map((x) => `${x.name} (${x.desc})`).join('; ')}.</p><p><b>Advancement:</b> ${[it.name, ...(K.CLASS_PATHS[it.name] || kit.path)].join(' → ')}. <b>Becomes, by rank:</b> ${kit.identity.join(' → ')}.</p>` : '';
        return { name: it.name, color: rar.color, tag: rar.name, meta: (W.chance(it, D[w.pool]) * 100).toFixed(2) + '%', sum, f: w.key === 'race' ? it.cat : w.key === 'cls' ? cap(kit.role) : rar.name, detail: `<div class="effect">${effectHtml(w.key, it)}</div>${extra}` };
      }) })),
    { key: 'sub', title: 'Subclasses', count: Object.values(K.KIT).reduce((a, k) => a + k.subs.length, 0), filter: 'All roles', rows: () => Object.entries(K.KIT).flatMap(([id, kit]) => kit.subs.map((x) => ({ name: x.name, tag: cap(kit.role), meta: kit.source, sum: cap(x.desc) + '.', f: cap(kit.role),
      detail: `<p>Open to: ${D.classes.filter((c) => c.kit === id).map((c) => c.name).join(', ')}.</p>` }))) },
    { key: 'aff', title: 'Affinities', count: K.AFFINITIES.length, rows: () => K.AFFINITIES.map((a) => ({ name: a.name, color: a.color, tag: 'Affinity', meta: a.adj, sum: a.desc,
      detail: `<p><b>Strong against:</b> ${a.beats.map(affName).join(', ') || '—'}. <b>Weak against:</b> ${a.loses.map(affName).join(', ') || '—'}. In battle the stronger affinity hits 25% harder.</p><p><b>Backdrops become:</b> ${a.adj} (sky, light and weather: ${a.particles}).${K.HYBRIDS.filter((h) => h.pair.includes(a.id)).map((h) => ` With ${affName(h.pair.find((x) => x !== a.id))} it fuses into <b>${h.name}</b>.`).join('')}</p>` })) },
    { key: 'abil', title: 'Abilities', count: K.ABILITIES.length, filter: 'All categories', rows: () => [...K.ABILITIES].sort((a, b) => b.weight - a.weight).map((a) => ({ name: a.name, color: WRAR(a.weight).color, tag: WRAR(a.weight).name, meta: a.category, sum: a.desc, f: a.category,
      detail: `<p><b>Limit:</b> ${a.limit}</p><p><b>In battle:</b> ${{ strike: 'a heavy single attack', barrage: 'several quick hits', nuke: 'a huge attack with a long cooldown', drain: 'damage that heals the user', guard: 'a shield that absorbs damage', heal: 'restores health', control: 'a weak hit that can cost the enemy a turn', buff: 'three turns of stronger attacks', evade: 'dodges the next attack and counters', summon: 'an attack plus an ally that keeps fighting', regen: 'passive: heals a little every turn', adapt: 'passive: each hit taken hurts less than the last', growth: 'passive: grows stronger every turn', luck: 'passive: more critical hits, and one escape from a fatal blow' }[a.kind]}. <b>Effect drawn:</b> ${a.fx}. <b>Draws toward:</b> ${a.tags.join(', ')}.</p>` })) },
    { key: 'blood', title: 'Bloodlines', count: K.BLOODLINES.length, filter: 'All rarities', rows: () => K.BLOODLINES.map((b) => ({ name: b.name, color: WRAR(b.weight).color, tag: WRAR(b.weight).name, meta: bonusText(b.bonus, true) || 'no change', sum: b.desc, f: WRAR(b.weight).name })) },
    { key: 'item', title: 'Relics & gear', count: K.ARTIFACTS.length + K.ARMOR.length, filter: 'All types', rows: () => [...K.ARTIFACTS.map((a) => ({ name: a.name, color: WRAR(a.weight).color, tag: a.type, meta: WRAR(a.weight).name, sum: a.lore, f: 'Legendary item',
      detail: `<p>${cap(a.look)}.</p><div class="chips">${modChips(a.bonus)}</div><p class="lim"><b>Price:</b> ${a.cost}</p><p>Favours: ${a.kits.includes('any') ? 'anyone' : a.kits.join(', ')}.</p>` })),
      ...K.ARMOR.map((a) => ({ name: a.name, tag: 'Armour', meta: a.weight, sum: `Worn from rank ${D.RANKS[Math.max(0, a.tier - 1)].key} upward.`, f: 'Armour' }))] },
    { key: 'boon', title: 'Blessings & curses', count: K.BLESSINGS.length + K.CURSES.length, filter: 'Both', rows: () => [...K.BLESSINGS.map((b) => ({ name: b.name, color: '#5fe38a', tag: 'Blessing', meta: bonusText(b.bonus, true), sum: b.desc, f: 'Blessing' })), ...K.CURSES.map((b) => ({ name: b.name, color: '#ff4d6d', tag: 'Curse', meta: bonusText(b.bonus, true), sum: b.desc, f: 'Curse' }))] },
    { key: 'world', title: 'World', count: K.FACTIONS.length + K.PROFESSIONS.length + K.MONSTER_CLASSES.length, filter: 'Everything', rows: () => [...K.FACTIONS.map((x) => ({ name: x.name, tag: x.kind, meta: 'Faction', sum: x.desc, f: 'Faction', detail: `<p>Attracts: ${x.kits.includes('any') ? 'everyone' : x.kits.join(', ')}.</p>` })),
      ...K.PROFESSIONS.map((x) => ({ name: x.name, tag: 'Trade', meta: 'Profession', sum: cap(x.desc) + '.', f: 'Profession' })), ...K.MONSTER_CLASSES.map((x) => ({ name: x.name, tag: 'Monster class', meta: 'Rank ' + x.rank, sum: x.desc, f: 'Monster class' }))] },
    { key: 'rank', title: 'Ranks & ratings', count: D.RANKS.length + K.GUILD.length + K.RARITY8.length + K.THREATS.length + K.FATES.length, filter: 'All scales', rows: () => [
      ...D.RANKS.map((r) => ({ name: `${r.key} — ${r.title}`, color: r.color, tag: 'Power rank', meta: `${r.min}+ power`, sum: 'Total of the eight stats. Measures raw capability only.', f: 'Power rank' })),
      ...K.GUILD.map((g) => ({ name: `${g.key} — ${g.name}`, tag: 'Guild rank', meta: '', sum: g.desc + ' Starts from power, then moves for experience, control and conduct.', f: 'Guild rank' })),
      ...K.RARITY8.map((r) => ({ name: r.name, color: r.color, tag: 'Rarity', meta: '★'.repeat(r.stars), sum: 'How unusual the combination is: rare wheels, fate threads, bloodline, abilities and relics. Not a measure of strength.', f: 'Rarity' })),
      ...K.THREATS.map((t) => ({ name: t.name, tag: 'Threat class', meta: `${t.min}+ power`, sum: t.desc, f: 'Threat class' })),
      ...K.FATES.map((x) => ({ name: x.name, tag: 'Fate rating', meta: '', sum: x.desc, f: 'Fate rating' }))] },
    { key: 'path', title: 'Evolution', count: Object.keys(K.RACE_PATHS).length + Object.keys(K.CAT).length + Object.keys(K.CLASS_PATHS).length + Object.keys(K.KIT).length + K.TRANSFORMS.length + K.HIDDEN.length + K.TITLES.length, filter: 'All paths', rows: () => [
      ...Object.entries(K.RACE_PATHS).map(([r, pth]) => ({ name: r, tag: 'Race path', meta: '', sum: [r, ...pth].join(' → '), f: 'Race path' })),
      ...Object.entries(K.CAT).map(([c, v]) => ({ name: `Any other ${c}`, tag: 'Race path', meta: '', sum: v.evo.map((x) => x.replace('{r}', '…')).join(' → '), f: 'Race path' })),
      ...Object.entries(K.CLASS_PATHS).map(([c, pth]) => ({ name: c, tag: 'Class path', meta: '', sum: [c, ...pth].join(' → '), f: 'Class path' })),
      ...Object.entries(K.KIT).map(([k, v]) => ({ name: `Other ${k} classes`, tag: 'Class path', meta: '', sum: v.path.join(' → '), f: 'Class path' })),
      ...K.TRANSFORMS.map((t) => ({ name: t.name, tag: 'Transformation', meta: t.kits.join(', '), sum: t.desc, f: 'Transformation' })),
      ...K.HIDDEN.map((t) => ({ name: t.name, tag: 'Hidden trait', meta: '', sum: `${t.desc} ${t.unlock}`, f: 'Hidden trait' })),
      ...K.TITLES.map((t) => ({ name: t.name, tag: 'Title', meta: '', sum: 'Earned automatically when a character fits it.', f: 'Title' }))] },
    { key: 'combat', title: 'Combat', count: Object.keys(K.ROLES).length + Object.keys(K.SOURCES).length + K.STYLES.length, filter: 'Everything', rows: () => [...Object.entries(K.ROLES).map(([k, v]) => ({ name: cap(k), tag: 'Role', meta: '', sum: v, f: 'Role' })),
      ...Object.entries(K.SOURCES).map(([k, v]) => ({ name: k, tag: 'Power source', meta: '', sum: v, f: 'Power source' })), ...K.STYLES.map((x) => ({ name: x.name, tag: 'Fighting style', meta: '', sum: cap(x.desc) + '.', f: 'Fighting style' }))] },
    { key: 'anime', title: 'Anime echoes', count: F.anime().length, filter: 'All series', rows: () => F.anime().map((e) => ({ name: e.name, tag: e.franchise, meta: e.stage, sum: `${e.archetype} → ${e.identity}`, f: e.franchise,
      detail: `<p><b>${e.species}</b> · ${cap(e.role)} · power source: ${e.source} · broad power bracket: ${e.tier} (uncertain across series).</p><p><b>Personality:</b> ${e.personality}. <b>Strength:</b> ${e.strengths}. <b>Weakness:</b> ${e.weaknesses}.</p><p><b>Known for:</b> ${e.feat}.</p>
        <p class="lim">Estimated comparison scores made by this app for matching, not official stats: ${S.map((k) => `${k} ${e.scores[k]}`).join(' · ')}. Traits used: ${e.tags.join(', ')}. Written from memory of the series; check a wiki before quoting.</p>` })) },
  ];
  function renderCodex() {
    $('#codexTabs').innerHTML = CODEX.map((t) => `<button data-tab="${t.key}" class="${t.key === codexTab ? 'on' : ''}">${t.title} <small>(${t.count})</small></button>`).join('');
    const tab = CODEX.find((t) => t.key === codexTab), all = tab.rows(), q = $('#codexSearch').value.trim().toLowerCase(), sel = $('#codexFilter');
    const fs = [...new Set(all.map((r) => r.f).filter(Boolean))];
    if (sel.dataset.tab !== tab.key) { sel.dataset.tab = tab.key; sel.innerHTML = `<option value="">${tab.filter || 'All'}</option>` + fs.map((f) => `<option>${esc(f)}</option>`).join(''); sel.hidden = fs.length < 2; }
    const shown = all.filter((r) => (!sel.value || r.f === sel.value) && (!q || (r.name + ' ' + r.tag + ' ' + r.sum + ' ' + (r.f || '')).toLowerCase().includes(q)));
    $('#codexList').innerHTML = shown.map((r, i) => `<div class="crow ${r.detail ? 'more' : ''}" data-i="${i}" style="--rar:${r.color || '#e8c87a'}" ${r.detail ? 'role="button" tabindex="0"' : ''}><b>${esc(r.name)}</b><span class="r">${esc(r.tag)}</span><span class="o">${esc(r.meta)}</span><span>${esc(r.sum)}</span></div>${r.detail && codexOpen === r.name ? `<div class="cdetail">${r.detail}</div>` : ''}`).join('')
      || '<p class="empty-note">Nothing by that name is written in the codex.</p>';
    $('#codexList').dataset.count = shown.length;
    $$('#codexList .crow.more').forEach((el) => { el.onclick = () => { const name = shown[+el.dataset.i].name; codexOpen = codexOpen === name ? null : name; renderCodex(); }; el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } }; });
  }
  $('#codexTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { codexTab = b.dataset.tab; codexOpen = null; $('#codexFilter').value = ''; renderCodex(); } });
  $('#codexSearch').addEventListener('input', renderCodex);
  $('#codexFilter').addEventListener('change', renderCodex);

  // ---------- home + settings ----------
  // ---------- Guided Fate and Custom Fate ----------
  let homeMode = 'pure', build = { mode: 'guided', sel: {} };
  $$('.mode').forEach((b) => b.addEventListener('click', () => { homeMode = b.dataset.mode; $$('.mode').forEach((m) => m.classList.toggle('on', m === b)); if (homeMode !== 'pure') openBuilder(homeMode); }));
  const WHEEL_KEYS = W.WHEELS.map((w) => w.key);
  const byName = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name));
  // every choosable field: [key, label, options() → [value, text, group?], custom-only?]
  const BUILD_FIELDS = [
    ['gender', 'Gender', () => [['male', 'Male'], ['female', 'Female']]],
    ['race', 'Race', () => byName(D.races).map((r) => [r.name, r.name, r.cat])],
    ['cls', 'Class', () => byName(D.classes).map((c) => [c.name, c.name, cap(K.KIT[c.kit].role)])],
    ['origin', 'Origin', () => byName(D.origins).map((o) => [o.name, o.name])],
    ['talent', 'Talent', () => byName(D.talents).map((t) => [t.name, t.name])],
    ['alignment', 'Alignment', () => D.alignments.map((a) => [a.name, a.name])],
    ['sub', 'Subclass', (sel) => (sel.cls ? K.KIT[W.find('classes', sel.cls).kit].subs.map((x) => [x.id, `${x.name} — ${x.desc}`]) : null), true],
    ['weapon', 'Weapon', (sel) => (sel.cls ? D.KITS[W.find('classes', sel.cls).kit].weapons.map((x) => [x, x]) : null), true],
    ['bloodline', 'Bloodline', () => K.BLOODLINES.map((b) => [b.id, b.name, WRAR(b.weight).name]), true],
    ['aff1', 'Magic affinity', () => K.AFFINITIES.map((a) => [a.id, a.name]), true],
    ['aff2', 'Second affinity', () => K.AFFINITIES.map((a) => [a.id, a.name]), true],
    ...[1, 2, 3, 4].map((i) => ['ab' + i, i <= 2 ? `Primary ability ${i}` : `Secondary ability ${i - 2}`, () => byName(K.ABILITIES).map((a) => [a.id, a.name, a.category]), true]),
  ];
  const buildOpts = () => { const s = build.sel, locks = {}; WHEEL_KEYS.forEach((k) => { if (s[k]) locks[k] = s[k]; });
    return { locks, gender: s.gender, sub: s.sub, weapon: s.weapon, bloodline: s.bloodline, affinities: [s.aff1, s.aff2].filter(Boolean), abilities: [...new Set([s.ab1, s.ab2, s.ab3, s.ab4].filter(Boolean))] }; };
  function openBuilder(mode) { build = { mode, sel: build.mode === mode ? build.sel : {} }; go('builder'); renderBuilder(); }
  function renderBuilder() {
    const activeKey = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k;
    const custom = build.mode === 'custom', sel = build.sel, fields = BUILD_FIELDS.filter((f) => custom || !f[3]);
    $('#builderTitle').textContent = custom ? 'Custom Fate' : 'Guided Fate';
    $('#builderTag').textContent = custom ? 'Choose as much or as little as you like. Whatever you leave on “Leave to fate” is rolled at random, and strange combinations are welcome: an undead paladin or a slime sword saint simply earns an unusual destiny.'
      : 'Lock the wheels you care about. The locked ones are skipped; fate spins every other wheel and decides the rest of the character.';
    const group = (title, keys) => `<fieldset><legend>${title}</legend>${fields.filter((f) => keys.includes(f[0])).map(([key, label, opts]) => {
      const list = opts(sel);
      if (!list) return `<label class="bf off"><span>${label}</span><select disabled><option>Choose a class first</option></select></label>`;
      const groups = [...new Set(list.map((o) => o[2]).filter(Boolean))];
      const option = (o) => `<option value="${esc(o[0])}" ${sel[key] === o[0] ? 'selected' : ''}>${esc(o[1])}</option>`;
      return `<label class="bf ${sel[key] ? 'locked' : ''}"><span>${sel[key] ? '🔒 ' : ''}${label}</span><select data-k="${key}"><option value="">🎲 Leave to fate</option>${groups.length ? groups.map((g) => `<optgroup label="${esc(g)}">${list.filter((o) => o[2] === g).map(option).join('')}</optgroup>`).join('') : list.map(option).join('')}</select></label>`;
    }).join('')}</fieldset>`;
    $('#builderForm').innerHTML = group(custom ? 'Who they are' : 'Lock any of these', ['gender', 'race', 'cls', 'origin', 'talent', 'alignment']) +
      (custom ? group('Training', ['sub', 'weapon']) + group('Blood and magic', ['bloodline', 'aff1', 'aff2']) + group('Abilities', ['ab1', 'ab2', 'ab3', 'ab4']) : '');
    $$('#builderForm select[data-k]').forEach((s) => (s.onchange = () => { const k = s.dataset.k; if (s.value) sel[k] = s.value; else delete sel[k]; if (k === 'cls') { delete sel.sub; delete sel.weapon; } renderBuilder(); }));
    if (activeKey) { const refocus = $(`#builderForm select[data-k="${activeKey}"]`); if (refocus) refocus.focus(); }
    const text = (key) => { const f = BUILD_FIELDS.find((x) => x[0] === key), o = (f[2](sel) || []).find((x) => x[0] === sel[key]); return o ? o[1].split(' — ')[0] : sel[key]; };
    const chosen = fields.filter((f) => sel[f[0]]), free = fields.filter((f) => !sel[f[0]] && f[2](sel));
    let preview = '';
    if (WHEEL_KEYS.every((k) => sel[k])) { const p = {}; W.WHEELS.forEach((w) => (p[w.key] = W.find(w.pool, sel[w.key]))); const th = W.threadsOf(p);
      preview = th.length ? `<div class="thread"><b>This combination ties a Fate Thread — ${th.map((t) => esc(t.name)).join(', ')}</b><p>${esc(th[0].desc)}</p></div>` : ''; }
    $('#builderSum').innerHTML = `<h3>${esc($('#nameInput').value.trim() || 'Unnamed soul')}</h3>
      <div class="lbl">Fixed by you (${chosen.length})</div><div class="chips">${chosen.map((f) => `<button class="chip pri lockchip" data-clear="${f[0]}" title="Return to random">🔒 ${f[1]}: ${esc(text(f[0]))} ✕</button>`).join('') || '<span class="chip">Nothing yet — this would be Pure Fate</span>'}</div>
      <div class="lbl">Left to fate (${free.length})</div><div class="chips">${free.map((f) => `<span class="chip">🎲 ${f[1]}</span>`).join('')}<span class="chip">🎲 Stats, potential, relics, destiny</span></div>
      ${preview}
      <div class="bsum-go">${custom ? '<button class="btn gold big" id="buildGo">Forge this fate</button>' : `<button class="btn gold big" id="buildGo">${WHEEL_KEYS.every((k) => sel[k]) ? 'Forge this fate' : 'Spin the other wheels'}</button><button class="btn ghost" id="buildQuick">⚡ Skip the spins</button>`}
        ${chosen.length ? '<button class="btn" id="buildClear">Clear all</button>' : ''}<button class="btn ghost" id="buildBack">← Back</button></div>`;
    $$('#builderSum [data-clear]').forEach((b) => (b.onclick = () => { delete sel[b.dataset.clear]; if (b.dataset.clear === 'cls') { delete sel.sub; delete sel.weapon; } renderBuilder(); }));
    const instant = () => { const c = F.generate(nameNow(), rng, buildOpts()); c.mode = build.mode; forge(c); };
    $('#buildGo').onclick = () => (custom ? instant() : startRun(nameNow(), buildOpts(), 'guided'));
    if ($('#buildQuick')) $('#buildQuick').onclick = instant;
    if ($('#buildClear')) $('#buildClear').onclick = () => { build.sel = {}; renderBuilder(); };
    $('#buildBack').onclick = () => go('home');
  }
  $('#randName').addEventListener('click', () => { $('#nameInput').value = NAMES[Math.floor(rng() * NAMES.length)]; });
  const nameNow = () => $('#nameInput').value.trim().slice(0, 20) || NAMES[Math.floor(rng() * NAMES.length)];
  $('#startForm').addEventListener('submit', (e) => { e.preventDefault(); if (homeMode === 'pure') startRun(nameNow()); else openBuilder(homeMode); });
  $('#quickBtn').addEventListener('click', () => { const c = F.generate(nameNow(), rng); c.pure = true; c.mode = 'pure'; forge(c); });
  $('#defyToggle').checked = settings.defy;
  $('#defyToggle').addEventListener('change', (e) => { settings.defy = e.target.checked; store.set('wof.settings', settings); });
  $('#homeFacts').innerHTML = W.WHEELS.map((w) => `<div class="fact"><b>${D[w.pool].length}</b><span>${w.pool}</span></div>`).join('') +
    `<div class="fact"><b>${W.THREADS.length}</b><span>fate threads</span></div><div class="fact"><b>${K.ABILITIES.length}</b><span>abilities</span></div><div class="fact"><b>${K.BLOODLINES.length}</b><span>bloodlines</span></div><div class="fact"><b>${K.AFFINITIES.length}</b><span>affinities</span></div><div class="fact"><b>${new Set(F.anime().map((e) => e.name + e.franchise)).size}</b><span>anime echoes</span></div>`;

  const dlg = $('#settings');
  const syncSound = () => { $('#soundBtn').textContent = settings.sound ? '🔊' : '🔇'; };
  const syncParrotUi = async () => {
    const baseUrl = ($('#setParrotUrl').value.trim() || defaultParrotUrl).replace(/\/+$/, '');
    const hint = $('#parrotStatusHint');
    const sel = $('#setParrotStyle');
    const chosen = sel.value || settings.parrotStyle || 'auto';
    hint.textContent = 'Checking server…';
    hint.className = 'warn';
    let styles = PARROT_FALLBACK_STYLES;
    try {
      const res = await fetchWithTimeout(`${baseUrl}/api/status`, {}, 2500);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const st = await res.json();
      if (st.error) {
        hint.textContent = `● Error: ${st.error}`;
        hint.className = 'err';
      } else if (st.ready) {
        hint.textContent = '● Connected & ready';
        hint.className = 'ok';
      } else {
        hint.textContent = '◐ Connected — warming up Chrome…';
        hint.className = 'warn';
      }
      const stRes = await fetchWithTimeout(`${baseUrl}/api/styles`, {}, 2500);
      if (stRes.ok) {
        const list = await stRes.json();
        if (Array.isArray(list) && list.length) styles = list;
      }
    } catch (e) {
      hint.textContent = '○ Offline — start with: python parrot/app.py';
      hint.className = 'err';
    }
    if (chosen !== 'auto' && !styles.some((s) => s.value === chosen)) {
      styles = [{ value: chosen, text: chosen.replace(/^ref:optionKeyName:/, '') }, ...styles];
    }
    sel.innerHTML = '<option value="auto">Auto (match Portrait style above)</option>' +
      styles.map((s) => `<option value="${esc(s.value)}">${esc(s.text)}</option>`).join('');
    sel.value = [...sel.options].some((o) => o.value === chosen) ? chosen : 'auto';
  };
  const syncProviderUi = () => {
    const p = $('#setProvider').value;
    $('#setKeyRow').hidden = p === 'puter' || p === 'parrot';
    $('#setParrotRow').hidden = p !== 'parrot';
    $('#keyHint').innerHTML = p === 'pollinations'
      ? 'Create a key at <a href="https://enter.pollinations.ai/keys" target="_blank" rel="noopener">enter.pollinations.ai/keys</a> or leave blank for the free endpoint. Stored only in this browser.'
      : 'Optional — leave blank to use the free anonymous key, or paste a free <a href="https://aihorde.net/register" target="_blank" rel="noopener">AI Horde</a> key to avoid shared rate limits. Stored only in this browser.';
    if (p === 'parrot') syncParrotUi();
  };
  $('#setProvider').addEventListener('change', syncProviderUi);
  $('#setParrotUrl').addEventListener('change', () => { if ($('#setProvider').value === 'parrot') syncParrotUi(); });
  $('#settingsBtn').addEventListener('click', () => {
    $('#setSound').checked = settings.sound; $('#setAi').checked = settings.ai; $('#setStyle').value = settings.style;
    $('#setProvider').value = ['parrot', 'horde', 'puter', 'pollinations'].includes(settings.provider) ? settings.provider : 'parrot';
    $('#setParrotUrl').value = settings.parrotUrl || defaultParrotUrl;
    $('#setParrotStyle').value = settings.parrotStyle || 'auto';
    $('#setKey').value = settings.key;
    syncProviderUi(); dlg.showModal();
  });
  dlg.addEventListener('close', () => {
    settings.sound = $('#setSound').checked; settings.ai = $('#setAi').checked; settings.style = $('#setStyle').value;
    settings.provider = $('#setProvider').value; settings.key = $('#setKey').value.trim();
    settings.parrotUrl = ($('#setParrotUrl').value.trim() || defaultParrotUrl).replace(/\/+$/, '');
    settings.parrotStyle = $('#setParrotStyle').value || 'auto';
    store.set('wof.settings', settings); syncSound();
    if (view === 'card' && current) summon(current, false);
  });
  $('#soundBtn').addEventListener('click', () => { settings.sound = !settings.sound; store.set('wof.settings', settings); syncSound(); });
  $('#wipeBtn').addEventListener('click', () => { if (confirm('Erase every saved character and portrait?')) { archive = []; saveArchive(); Portraits.clear(); blobUrls.clear(); dlg.close(); go('home'); } });

  syncSound(); saveArchive();
  wheel.items = wheelItems(D.races, D.races[0]); drawWheel();
})();
