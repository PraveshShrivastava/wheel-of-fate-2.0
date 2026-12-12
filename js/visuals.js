/* Wheel of Fate 2.0 — drawing that is not the character itself:
     scene()  the backdrop behind a portrait. The far silhouette comes from who the character is (codex SCENES),
              the sky, light and weather from their magic affinities. Demon + Ice = a frozen hellscape.
     art()    backdrop + painted character, used everywhere a portrait is shown.
     icon()   round skill icons.
     Stage    the animated battle: attacks travel to the opponent, land, and the opponent reacts. */
(function (root) {
  const K = root.WOF_CODEX, F = root.WOF2;
  const rngOf = (seed) => { let s = ((seed || 1) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const TAU = Math.PI * 2;

  // ---------- backdrop ----------
  const SKY_BODY = { sun: 'sun', light: 'sun', fire: 'sun', order: 'sun', moon: 'moon', dark: 'moon', shadow: 'moon', death: 'moon', ice: 'moon', spirit: 'moon', blood: 'moon', void: 'rift', chaos: 'rift', space: 'rings', star: 'rings', gravity: 'rings', time: 'clock' };
  function scene(x, w, h, c) {
    F.upgrade(c);
    const a1 = F.AFF[c.affinities[0]], a2 = F.AFF[c.affinities[1]] || a1, r = rngOf(c.seed), shape = (K.SCENES.find((s) => s.id === c.scene) || K.SCENES[0]).shape;
    x.save(); x.scale(w / 600, h / 800); x.lineJoin = 'round';
    const top = mix(a1.sky[0], a2.sky[0], 0.4), low = mix(a1.sky[1], a2.sky[1], 0.4);
    let g = x.createLinearGradient(0, 0, 0, 800); g.addColorStop(0, top); g.addColorStop(0.58, low); g.addColorStop(0.8, mix(low, a1.color, 0.35)); g.addColorStop(1, mix(top, '#000000', 0.5));
    x.fillStyle = g; x.fillRect(0, 0, 600, 800);
    for (let i = 0; i < 60; i++) { x.globalAlpha = r() * 0.7; x.fillStyle = '#fff'; x.beginPath(); x.arc(r() * 600, r() * 420, r() * 1.6 + 0.3, 0, TAU); x.fill(); }
    x.globalAlpha = 1;
    // what hangs in the sky
    const body = SKY_BODY[a1.id], bx = 300 + (r() - 0.5) * 260, by = 150 + r() * 60;
    if (body === 'sun' || body === 'moon') {
      const col = body === 'sun' ? mix(a1.color, '#ffffff', 0.5) : mix(a1.color, '#ffffff', 0.75), R = body === 'sun' ? 74 : 56;
      g = x.createRadialGradient(bx, by, R * 0.4, bx, by, R * 3.4); g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 600, 800);
      x.fillStyle = col; x.beginPath(); x.arc(bx, by, R, 0, TAU); x.fill();
      if (body === 'moon') { x.fillStyle = rgba(top, 0.9); x.beginPath(); x.arc(bx + R * 0.42, by - R * 0.12, R * 0.92, 0, TAU); x.fill(); }
    } else if (body === 'rift') {
      x.save(); x.shadowColor = a1.color; x.shadowBlur = 40; x.strokeStyle = mix(a1.color, '#ffffff', 0.6); x.lineWidth = 7; x.beginPath(); let px = bx - 120, py = 60; x.moveTo(px, py);
      for (let i = 0; i < 9; i++) { px += 22 + r() * 22; py += (i % 2 ? -1 : 1) * (30 + r() * 50) + 16; x.lineTo(px, py); } x.stroke();
      x.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const sx = bx - 100 + r() * 220, sy = 90 + r() * 200; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 120, sy + (r() - 0.5) * 120); x.stroke(); } x.restore();
    } else if (body === 'rings') {
      x.fillStyle = mix(a1.color, '#101030', 0.45); x.beginPath(); x.arc(bx, by, 62, 0, TAU); x.fill();
      x.strokeStyle = rgba(mix(a1.color, '#ffffff', 0.6), 0.75); x.lineWidth = 5; x.beginPath(); x.ellipse(bx, by, 118, 22, -0.35, 0, TAU); x.stroke(); x.lineWidth = 2; x.beginPath(); x.ellipse(bx, by, 150, 30, -0.35, 0, TAU); x.stroke();
    } else if (body === 'clock') {
      x.save(); x.translate(300, 260); x.strokeStyle = rgba(a1.color, 0.5); x.lineWidth = 4; [250, 205, 120].forEach((R) => { x.beginPath(); x.arc(0, 0, R, 0, TAU); x.stroke(); });
      for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); x.fillStyle = rgba(a1.color, 0.6); x.fillRect(-3, -250, 6, i % 3 === 2 ? 44 : 22); }
      x.rotate(r() * TAU); x.fillRect(-3, -190, 6, 190); x.rotate(1.9); x.fillRect(-4, -120, 8, 120); x.restore();
    }
    // far silhouette: two layers, mirrored, drawn in the sky's own darkness
    const far = rgba(mix(low, '#000000', 0.45), 0.85), near = rgba(mix(top, '#000000', 0.6), 0.96), glow = rgba(mix(a1.color, '#ffffff', 0.4), 0.8);
    const poly = (pts) => { x.beginPath(); pts.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); x.fill(); };
    const both = (fn) => { fn(); x.save(); x.translate(600, 0); x.scale(-1, 1); fn(); x.restore(); };
    const win = (px, py, pw, ph) => { const f = x.fillStyle; x.fillStyle = glow; x.fillRect(px, py, pw, ph); x.fillStyle = f; };
    const SH = {
      castle() { x.fillStyle = far; poly([[150, 800], [150, 470], [185, 400], [220, 470], [220, 520], [300, 520], [300, 800]]); x.fillStyle = near; x.fillRect(14, 420, 62, 380); poly([[4, 420], [45, 330], [86, 420]]); x.fillRect(96, 500, 46, 300); poly([[88, 500], [119, 436], [150, 500]]); win(38, 462, 10, 20); win(112, 540, 9, 16); win(178, 480, 9, 18); },
      mountains() { x.fillStyle = far; poly([[60, 800], [200, 330], [300, 520], [300, 800]]); x.fillStyle = 'rgba(255,255,255,.2)'; poly([[200, 330], [172, 424], [202, 400], [232, 430]]); x.fillStyle = near; poly([[-40, 800], [80, 420], [150, 580], [215, 500], [300, 800]]); },
      trees() { x.fillStyle = far; for (let i = 0; i < 4; i++) { const bx2 = 60 + i * 66; poly([[bx2, 800], [bx2 + 46, 330 + (i * 47) % 80], [bx2 + 92, 800]]); } x.fillStyle = near; for (let i = 0; i < 4; i++) { const bx2 = -30 + i * 58, t = 400 + (i * 53) % 100; poly([[bx2, 800], [bx2 + 44, t], [bx2 + 88, 800]]); poly([[bx2 + 8, 660], [bx2 + 44, t + 90], [bx2 + 80, 660]]); } },
      volcano() { x.fillStyle = far; poly([[20, 800], [170, 360], [215, 360], [300, 640], [300, 800]]); x.fillStyle = rgba(mix(a1.color, '#ffffff', 0.3), 0.9); poly([[172, 360], [213, 360], [205, 400], [222, 470], [196, 440], [188, 520], [180, 410]]); x.fillStyle = near; poly([[-40, 800], [60, 560], [120, 640], [190, 590], [300, 800]]); },
      columns() { x.fillStyle = far; for (let i = 0; i < 3; i++) { x.fillRect(150 + i * 54, 300 + i * 40, 26, 500); x.fillRect(142 + i * 54, 290 + i * 40, 42, 16); } x.fillStyle = near; x.fillRect(20, 250, 40, 550); x.fillRect(8, 236, 64, 22); x.fillRect(92, 330, 32, 470); x.fillRect(82, 318, 52, 18); x.fillStyle = far; poly([[0, 800], [0, 690], [300, 640], [300, 800]]); },
      spires() { x.fillStyle = far; poly([[150, 800], [190, 300], [215, 520], [250, 380], [300, 800]]); x.fillStyle = near; poly([[-20, 800], [30, 350], [58, 560], [84, 440], [118, 620], [150, 520], [200, 800]]); x.fillStyle = rgba(mix(a1.color, '#ffffff', 0.2), 0.75); for (let i = 0; i < 5; i++) poly([[20 + i * 52, 800], [34 + i * 52, 730 - (i * 37) % 50], [50 + i * 52, 800]]); },
      graves() { x.fillStyle = far; x.fillRect(170, 400, 50, 400); poly([[160, 400], [195, 340], [215, 372], [230, 400]]); x.fillRect(240, 520, 36, 280); x.fillStyle = near; for (let i = 0; i < 4; i++) { const gx = 10 + i * 68, gy = 640 + (i * 31) % 50; x.fillRect(gx, gy, 36, 160); x.beginPath(); x.arc(gx + 18, gy, 18, Math.PI, 0); x.fill(); } x.fillRect(120, 560, 8, 120); x.fillRect(100, 590, 48, 8); },
      waves() { for (let i = 0; i < 4; i++) { x.fillStyle = i < 2 ? far : near; x.beginPath(); x.moveTo(-20, 800); for (let k = 0; k <= 6; k++) x.quadraticCurveTo(-20 + k * 54 + 27, 590 + i * 48 - 30, -20 + (k + 1) * 54, 590 + i * 48); x.lineTo(320, 800); x.closePath(); x.fill(); } x.fillStyle = near; poly([[60, 600], [70, 470], [76, 600]]); poly([[76, 480], [140, 560], [76, 580]]); },
      towers() { x.fillStyle = far; [[150, 380, 44], [208, 460, 36], [256, 420, 40]].forEach(([tx, ty, tw]) => { x.fillRect(tx, ty, tw, 800 - ty); x.fillRect(tx + tw / 2 - 3, ty - 46, 6, 46); }); x.fillStyle = near; [[10, 440, 60], [84, 520, 46]].forEach(([tx, ty, tw]) => { x.fillRect(tx, ty, tw, 800 - ty); for (let k = 0; k < 6; k++) win(tx + 10 + (k % 2) * (tw - 30), ty + 26 + Math.floor(k / 2) * 46, 9, 14); }); x.beginPath(); x.arc(40, 420, 34, 0, TAU); x.fill(); x.strokeStyle = glow; x.lineWidth = 3; x.beginPath(); x.arc(40, 420, 22, 0, TAU); x.stroke(); },
      torii() { x.fillStyle = far; poly([[120, 800], [210, 430], [300, 560], [300, 800]]); x.fillStyle = near; x.fillRect(40, 430, 18, 370); x.fillRect(150, 430, 18, 370); x.fillRect(16, 410, 176, 20); x.fillRect(30, 468, 148, 12); poly([[6, 410], [20, 388], [188, 388], [202, 410]]); },
      rings() { x.fillStyle = far; poly([[0, 800], [0, 700], [300, 660], [300, 800]]); x.strokeStyle = rgba(mix(a1.color, '#ffffff', 0.5), 0.5); x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(120, 520 + i * 30, 150 + i * 40, 26 + i * 8, -0.2, 0, TAU); x.stroke(); } x.fillStyle = near; for (let i = 0; i < 5; i++) poly([[20 + i * 56, 560 + (i * 71) % 90], [44 + i * 56, 540 + (i * 71) % 90], [56 + i * 56, 580 + (i * 71) % 90], [30 + i * 56, 596 + (i * 71) % 90]]); },
      ruins() { x.fillStyle = far; x.fillRect(170, 420, 34, 380); x.fillRect(230, 500, 30, 300); poly([[164, 420], [187, 386], [210, 420]]); x.fillStyle = near; x.fillRect(24, 450, 40, 350); poly([[18, 450], [40, 418], [70, 462]]); x.fillRect(104, 560, 34, 240); poly([[96, 560], [118, 524], [146, 572]]); x.fillRect(24, 540, 114, 14); },
      banners() { x.fillStyle = far; poly([[0, 800], [0, 640], [140, 600], [300, 650], [300, 800]]); x.fillStyle = near; for (let i = 0; i < 4; i++) { const bx2 = 24 + i * 66, t = 400 + (i * 43) % 90; x.fillRect(bx2, t, 5, 400); x.fillStyle = rgba(a1.color, 0.75); poly([[bx2 + 5, t + 6], [bx2 + 52, t + 20], [bx2 + 36, t + 44], [bx2 + 52, t + 70], [bx2 + 5, t + 60]]); x.fillStyle = near; } },
      shelves() { x.fillStyle = near; x.fillRect(0, 200, 150, 600); x.fillStyle = far; for (let row = 0; row < 8; row++) { x.fillRect(8, 232 + row * 70, 134, 6); for (let b = 0; b < 9; b++) { x.fillStyle = b % 3 ? far : rgba(a1.color, 0.5); x.fillRect(12 + b * 14, 190 + row * 70 + (b * 7) % 12, 10, 42 - (b * 7) % 12); } x.fillStyle = far; } x.fillRect(190, 300, 30, 500); x.beginPath(); x.arc(250, 300, 60, Math.PI, 0); x.fill(); win(232, 262, 36, 60); },
      village() { x.fillStyle = far; poly([[100, 800], [200, 560], [300, 640], [300, 800]]); x.fillStyle = near; x.fillRect(20, 600, 90, 200); poly([[8, 600], [65, 540], [122, 600]]); x.fillRect(140, 640, 70, 160); poly([[130, 640], [175, 596], [220, 640]]); win(46, 640, 16, 22); win(166, 676, 14, 18); },
      arena() { x.fillStyle = far; x.beginPath(); x.ellipse(300, 640, 330, 190, 0, Math.PI, 0); x.fill(); x.fillStyle = near; for (let i = 0; i < 7; i++) { x.fillRect(4 + i * 42, 520 - i * 4, 22, 300); x.beginPath(); x.arc(15 + i * 42, 520 - i * 4, 11, Math.PI, 0); x.fill(); } x.fillRect(0, 500, 300, 14); },
    };
    both(SH[shape] || SH.village);
    // light on the ground and a haze so the figure reads clearly
    g = x.createRadialGradient(300, 760, 30, 300, 760, 420); g.addColorStop(0, rgba(mix(a1.color, '#ffffff', 0.3), 0.5)); g.addColorStop(1, rgba(a1.color, 0)); x.fillStyle = g; x.fillRect(0, 380, 600, 420);
    g = x.createRadialGradient(300, 330, 60, 300, 330, 330); g.addColorStop(0, rgba(mix(a1.color, '#ffffff', 0.35), 0.5)); g.addColorStop(1, rgba(a1.color, 0)); x.fillStyle = g; x.fillRect(0, 0, 600, 800);
    // weather
    const kind = a1.particles, n = 26 + (c.rankIndex || 0) * 3, col2 = a2.color;
    for (let i = 0; i < n; i++) {
      const px = r() * 600, py = r() * 800, s = 3 + r() * 9, col = r() < 0.6 ? a1.color : col2;
      x.save(); x.translate(px, py); x.globalAlpha = 0.25 + r() * 0.6; x.fillStyle = x.strokeStyle = mix(col, '#ffffff', 0.25); x.shadowColor = col; x.shadowBlur = 12;
      if (kind === 'embers') { x.beginPath(); x.arc(0, 0, s * 0.45, 0, TAU); x.fill(); }
      else if (kind === 'rain') { x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 0); x.lineTo(-s * 0.8, s * 4); x.stroke(); }
      else if (kind === 'snow' || kind === 'stars') { x.beginPath(); for (let k = 0; k < 4; k++) { x.rotate(TAU / 8); x.moveTo(-s, 0); x.lineTo(s, 0); } x.lineWidth = 1.4; x.stroke(); }
      else if (kind === 'leaves' || kind === 'petals') { x.rotate(r() * TAU); x.beginPath(); x.ellipse(0, 0, s * 0.5, s * 1.1, 0, 0, TAU); x.fill(); }
      else if (kind === 'bolts') { x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, -s * 3); x.lineTo(s, -s * 0.6); x.lineTo(-s * 0.5, 0); x.lineTo(s * 0.8, s * 3); x.stroke(); }
      else if (kind === 'wisps' || kind === 'dust' || kind === 'spores') { x.shadowBlur = 24; x.globalAlpha *= 0.5; x.beginPath(); x.ellipse(0, 0, s * 2.4, s * (kind === 'wisps' ? 1 : 2.4), 0, 0, TAU); x.fill(); }
      else if (kind === 'prism' || kind === 'sparks') { x.rotate(r() * TAU); x.beginPath(); x.moveTo(0, -s * 1.4); x.lineTo(s * 0.7, 0); x.lineTo(0, s * 1.4); x.lineTo(-s * 0.7, 0); x.closePath(); x.fill(); }
      else if (kind === 'clock') { x.lineWidth = 1.6; x.beginPath(); x.arc(0, 0, s * 1.6, 0, TAU); x.moveTo(0, 0); x.lineTo(0, -s * 1.2); x.moveTo(0, 0); x.lineTo(s * 0.8, 0); x.stroke(); }
      else if (kind === 'rift') { x.lineWidth = 2; x.beginPath(); x.moveTo(-s * 2, -s); x.lineTo(0, 0); x.lineTo(-s, s); x.lineTo(s * 2, s * 2); x.stroke(); }
      else { x.beginPath(); x.arc(0, 0, s * 0.5, 0, TAU); x.fill(); }
      x.restore();
    }
    x.restore();
  }
  const sceneName = (c) => { F.upgrade(c); const s = K.SCENES.find((q) => q.id === c.scene) || K.SCENES[0]; return `${F.AFF[c.affinities[0]].adj} ${s.name}`; };

  // backdrop + character
  const bareCache = new Map();
  function bare(c, w) {
    const key = c.id + ':' + c.seed + ':' + w + ':' + c.gender;
    if (!bareCache.has(key)) { if (bareCache.size > 60) bareCache.clear(); const cv = document.createElement('canvas'); root.WOF_ART.paint(cv, c, w, { bare: true }); bareCache.set(key, cv); }
    return bareCache.get(key);
  }
  function art(cv, c, w) {
    const h = Math.round(w * 4 / 3); cv.width = w; cv.height = h;
    const x = cv.getContext('2d'); scene(x, w, h, c); x.drawImage(bare(c, w), 0, 0);
    const g = x.createRadialGradient(w / 2, h * 0.45, w * 0.37, w / 2, h / 2, w * 0.93); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,2,10,.7)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }

  // ---------- skill icons ----------
  function icon(cv, fx, color) {
    const s = cv.width, x = cv.getContext('2d'), m = s / 2; x.clearRect(0, 0, s, s); x.save();
    let g = x.createRadialGradient(m, m * 0.8, s * 0.05, m, m, m); g.addColorStop(0, mix(color, '#ffffff', 0.25)); g.addColorStop(0.6, mix(color, '#000000', 0.55)); g.addColorStop(1, '#07060d');
    x.fillStyle = g; x.beginPath(); x.arc(m, m, m - 2, 0, TAU); x.fill(); x.strokeStyle = mix(color, '#ffffff', 0.5); x.lineWidth = s * 0.04; x.stroke();
    x.translate(m, m); x.scale(s / 64, s / 64); x.strokeStyle = x.fillStyle = '#ffffff'; x.lineWidth = 3.4; x.lineCap = x.lineJoin = 'round'; x.shadowColor = color; x.shadowBlur = 8;
    const L = (...p) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); x.stroke(); };
    const C = (cx, cy, R, fill) => { x.beginPath(); x.arc(cx, cy, R, 0, TAU); fill ? x.fill() : x.stroke(); };
    ({
      slash() { x.beginPath(); x.arc(-6, 6, 22, -1.9, -0.1); x.stroke(); x.beginPath(); x.arc(-2, 10, 14, -1.8, -0.2); x.stroke(); },
      thrust() { L(-16, 16, 14, -14); L(14, -14, 4, -12); L(14, -14, 12, -4); },
      smash() { L(-4, -18, -4, 4); x.fillRect(-14, -20, 20, 10); L(-18, 16, -8, 10, 0, 16, 8, 10, 18, 16); },
      punch() { x.beginPath(); x.roundRect(-10, -8, 20, 16, 5); x.fill(); L(-18, -14, -12, -10); L(-20, 0, -14, 0); L(-18, 14, -12, 10); },
      arrow() { L(-16, 14, 16, -14); L(16, -14, 5, -13); L(16, -14, 15, -3); L(-16, 14, -18, 6); L(-16, 14, -8, 16); },
      bullet() { C(8, 0, 5, true); L(-18, 0, 0, 0); L(-14, -7, -4, -7); L(-14, 7, -4, 7); },
      bolt() { C(4, -2, 8, true); L(-18, 10, -6, 4); L(-16, 16, -8, 12); },
      beam() { x.lineWidth = 8; L(-18, 0, 18, 0); x.lineWidth = 2; L(-18, -10, 18, -10); L(-18, 10, 18, 10); },
      burst() { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; L(Math.cos(a) * 7, Math.sin(a) * 7, Math.cos(a) * 18, Math.sin(a) * 18); } },
      summon() { C(0, 0, 17); x.beginPath(); for (let i = 0; i < 6; i++) { const a = -1.57 + i * TAU * 2 / 5; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 17, Math.sin(a) * 17); } x.stroke(); },
      shadow() { x.beginPath(); x.moveTo(-14, 18); x.quadraticCurveTo(-12, -14, -2, -16); x.quadraticCurveTo(2, -4, 6, -18); x.quadraticCurveTo(14, -6, 14, 18); x.closePath(); x.fill(); },
      heal() { x.lineWidth = 7; L(0, -14, 0, 14); L(-14, 0, 14, 0); },
      shield() { x.beginPath(); x.moveTo(0, -18); x.lineTo(15, -10); x.lineTo(13, 6); x.quadraticCurveTo(8, 16, 0, 20); x.quadraticCurveTo(-8, 16, -13, 6); x.lineTo(-15, -10); x.closePath(); x.stroke(); },
      vanish() { x.setLineDash([3, 6]); C(-6, 0, 12); x.setLineDash([]); C(8, 0, 9, true); },
      drain() { x.beginPath(); x.arc(0, 0, 15, 0.6, TAU - 0.6); x.stroke(); L(11, -9, 16, -16); L(11, -9, 19, -7); C(0, 0, 4, true); },
      song() { C(-8, 10, 5, true); L(-3, 10, -3, -14, 12, -18, 12, 6); C(7, 6, 5, true); },
      time() { C(0, 0, 17); L(0, 0, 0, -11); L(0, 0, 8, 4); },
      gravity() { C(0, 0, 6, true); x.beginPath(); x.ellipse(0, 0, 18, 7, 0.5, 0, TAU); x.stroke(); L(0, -20, 0, -12); L(-4, -15, 0, -11, 4, -15); },
      luck() { for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.785; C(Math.cos(a) * 8, Math.sin(a) * 8, 7, true); } L(0, 8, 4, 20); },
      aura() { x.beginPath(); x.moveTo(0, -20); x.quadraticCurveTo(16, -2, 8, 16); x.quadraticCurveTo(0, 8, -8, 16); x.quadraticCurveTo(-16, -2, 0, -20); x.stroke(); },
    }[fx] || function () { C(0, 0, 10, true); })();
    x.restore();
  }

  // ---------- battle stage ----------
  const W_ = 960, H_ = 400, POS = { a: 230, b: 730 }, FY = 205, PW = 255, PH = 340;
  const MELEE = ['slash', 'thrust', 'smash', 'punch', 'vanish'];
  const DUR = { slash: 620, thrust: 560, smash: 760, punch: 600, vanish: 720, arrow: 640, bullet: 460, bolt: 760, beam: 820, burst: 820, summon: 900, shadow: 860, drain: 820, song: 780, time: 980, gravity: 880, luck: 760, aura: 760 };
  function Stage(canvas, A, B, imgs) {
    this.cv = canvas; canvas.width = W_; canvas.height = H_; this.x = canvas.getContext('2d');
    const ia = imgs && imgs.a && imgs.a.naturalWidth ? imgs.a : null;
    const ib = imgs && imgs.b && imgs.b.naturalWidth ? imgs.b : null;
    this.f = {
      a: { c: A, img: ia || bare(A, 300), custom: !!ia, dead: false, shield: 0 },
      b: { c: B, img: ib || bare(B, 300), custom: !!ib, dead: false, shield: 0 },
    };
    this.bg = document.createElement('canvas'); this.bg.width = W_; this.bg.height = H_;
    const g = this.bg.getContext('2d'), sa = F.AFF[A.affinities[0]], sb = F.AFF[B.affinities[0]];
    let gr = g.createLinearGradient(0, 0, W_, 0); gr.addColorStop(0, sa.sky[1]); gr.addColorStop(0.5, '#0a0913'); gr.addColorStop(1, sb.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, W_, H_);
    gr = g.createLinearGradient(0, 0, 0, H_); gr.addColorStop(0, 'rgba(5,4,12,.75)'); gr.addColorStop(0.7, 'rgba(5,4,12,.15)'); gr.addColorStop(1, 'rgba(5,4,12,.9)'); g.fillStyle = gr; g.fillRect(0, 0, W_, H_);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(W_ / 2, 190, 520, 150, 0, Math.PI, 0); g.fill();
    for (let i = 0; i < 13; i++) { g.fillRect(20 + i * 74, 70, 30, 150); g.beginPath(); g.arc(35 + i * 74, 70, 15, Math.PI, 0); g.fill(); }
    [[POS.a, sa.color], [POS.b, sb.color]].forEach(([px, col]) => { const q = g.createRadialGradient(px, FY, 20, px, FY, 260); q.addColorStop(0, rgba(col, 0.5)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(0, 0, W_, H_); });
    this.draw(null, 0);
  }
  Stage.prototype.fighter = function (k, st) {
    const x = this.x, f = this.f[k], px = POS[k] + (st.ox || 0), py = FY + (st.oy || 0) + (f.dead ? 46 : 0);
    x.save(); x.globalAlpha = (st.alpha == null ? 1 : st.alpha) * (f.dead ? 0.4 : 1); if (f.dead) x.filter = 'grayscale(1)';
    x.translate(px, py); if (k === 'b' && !f.custom) x.scale(-1, 1); x.scale(1, st.sy || 1); if (f.dead) x.rotate(0.12);
    if (f.custom) {
      x.save(); x.beginPath(); x.roundRect(-PW / 2, -PH / 2, PW, PH, 16); x.clip();
      const ir = f.img.naturalWidth / f.img.naturalHeight, dr = PW / PH;
      let sx = 0, sy = 0, sw = f.img.naturalWidth, sh = f.img.naturalHeight;
      if (ir > dr) { sw = sh * dr; sx = (f.img.naturalWidth - sw) / 2; } else { sh = sw / dr; sy = (f.img.naturalHeight - sh) / 2; }
      if (k === 'b') { x.save(); x.scale(-1, 1); x.drawImage(f.img, sx, sy, sw, sh, -PW / 2, -PH / 2, PW, PH); x.restore(); }
      else x.drawImage(f.img, sx, sy, sw, sh, -PW / 2, -PH / 2, PW, PH);
      x.restore();
      x.strokeStyle = rgba(F.AFF[f.c.affinities[0]].color, 0.55); x.lineWidth = 2.5;
      x.beginPath(); x.roundRect(-PW / 2, -PH / 2, PW, PH, 16); x.stroke();
    } else {
      x.drawImage(f.img, -PW / 2, -PH / 2, PW, PH);
    }
    x.restore();
    if (st.flash) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(px, py, 10, px, py, 150); g.addColorStop(0, rgba(st.flashCol || '#ffffff', 0.85 * st.flash)); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - 160, py - 170, 320, 340); x.restore(); }
    if (f.shield > 0 && !f.dead) { x.save(); x.strokeStyle = rgba('#9be8ff', 0.75); x.fillStyle = rgba('#9be8ff', 0.1); x.lineWidth = 3; x.shadowColor = '#9be8ff'; x.shadowBlur = 16; const d = k === 'a' ? 1 : -1; x.beginPath(); x.ellipse(px + d * 70, py, 34, 150, 0, 0, TAU); x.fill(); x.stroke(); x.restore(); }
  };
  Stage.prototype.draw = function (ev, t) {
    const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W_, H_);
    const st = { a: {}, b: {} }; let fxDraw = null, shake = 0, label = null, veil = 0;
    if (ev && ev.who) {
      const me = ev.who, you = me === 'a' ? 'b' : 'a', dir = me === 'a' ? 1 : -1, ax = POS[me], tx = POS[you], col = ev.color || '#e8c87a', R = ev.result;
      const self = ['shield', 'heal', 'buff', 'read', 'stunned', 'start', 'win'].includes(R);
      if (self) {
        const p = Math.sin(Math.PI * t);
        if (R === 'heal') { st[me].flash = p * 0.7; st[me].flashCol = '#7dffa0'; fxDraw = () => { x.fillStyle = '#b6ffc8'; x.shadowColor = '#3dff7a'; x.shadowBlur = 14; for (let i = 0; i < 9; i++) { const px = ax - 90 + i * 22, py = FY + 120 - ((t * 240 + i * 53) % 240); x.fillRect(px - 2, py - 8, 4, 16); x.fillRect(px - 8, py - 2, 16, 4); } }; label = [me, '+' + ev.dmg, '#7dffa0']; }
        else if (R === 'shield') { fxDraw = () => { x.strokeStyle = rgba('#9be8ff', p); x.lineWidth = 5; x.shadowColor = '#9be8ff'; x.shadowBlur = 24; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(ax + dir * 70, FY, 20 + i * 14 * t, 150 * ease(t * 1.4), 0, 0, TAU); x.stroke(); } }; label = [me, ev.move, '#9be8ff']; }
        else if (R === 'buff') { st[me].flash = p * 0.5; st[me].flashCol = col; fxDraw = () => { x.strokeStyle = rgba(col, p); x.lineWidth = 4; x.shadowColor = col; x.shadowBlur = 22; for (let i = 0; i < 7; i++) { const px = ax - 90 + i * 30; x.beginPath(); x.moveTo(px, FY + 150); x.quadraticCurveTo(px + 14, FY + 60 - t * 160, px, FY - 30 - t * 190); x.stroke(); } }; label = [me, ev.move, col]; }
        else if (R === 'read') { label = [me, 'OPENING!', '#ffe45c']; st[me].flash = p * 0.3; }
        else if (R === 'stunned') { label = [me, 'HELD', '#c9b6ff']; st[me].ox = Math.sin(t * 40) * 4; }
        else if (R === 'win') { st[me].flash = p * 0.6; st[me].flashCol = '#e8c87a'; st[me].oy = -Math.abs(Math.sin(t * Math.PI * 2)) * 14; label = [me, 'VICTORY', '#e8c87a']; }
      } else {
        const fx = DUR[ev.fx] ? ev.fx : 'bolt', melee = MELEE.includes(fx), hitT = 0.58, u = Math.min(1, t / hitT), v = Math.max(0, (t - hitT) / (1 - hitT)), reach = (tx - ax) - dir * 150;
        if (melee) { const go = fx === 'vanish' ? (u > 0.35 ? 1 : 0) : ease(u * 1.15); st[me].ox = reach * (v > 0 ? 1 - ease(v * 1.3) : go); if (fx === 'vanish') st[me].alpha = u < 0.35 ? 1 - u / 0.35 : v > 0 ? 1 : Math.min(1, (u - 0.35) * 5); if (fx === 'smash') st[me].oy = -Math.sin(Math.PI * u) * 70 * (v > 0 ? 0 : 1); }
        else st[me].ox = -dir * 10 * Math.sin(Math.PI * Math.min(1, u * 2));
        const landed = R === 'hit' || R === 'crit', sx = ax + dir * 90, ex = tx - dir * 60, lerp = sx + (ex - sx) * ease(u);
        fxDraw = () => {
          x.strokeStyle = x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 20; x.lineCap = 'round';
          const hot = mix(col, '#ffffff', 0.6);
          if (fx === 'arrow' && v === 0) { const ay = FY - 30 - Math.sin(Math.PI * u) * 40; x.strokeStyle = hot; x.lineWidth = 4; x.beginPath(); x.moveTo(lerp - dir * 46, ay + (u - 0.5) * 20); x.lineTo(lerp, ay); x.stroke(); x.beginPath(); x.moveTo(lerp, ay); x.lineTo(lerp - dir * 12, ay - 7); x.lineTo(lerp - dir * 12, ay + 7); x.closePath(); x.fill(); }
          if (fx === 'bullet') { if (u < 0.3) { x.fillStyle = rgba('#fff3c0', 1 - u / 0.3); x.beginPath(); x.arc(sx, FY - 20, 26 * (1 - u), 0, TAU); x.fill(); } if (v === 0) { x.strokeStyle = hot; x.lineWidth = 5; x.beginPath(); x.moveTo(lerp - dir * 80, FY - 20); x.lineTo(lerp, FY - 20); x.stroke(); } }
          if (fx === 'bolt' || fx === 'aura') { x.strokeStyle = rgba(col, 1 - v); x.lineWidth = 3; x.beginPath(); x.ellipse(ax + dir * 60, FY, 16, 90 * ease(u * 2), 0, 0, TAU); x.stroke(); if (v === 0) { for (let i = 0; i < 7; i++) { x.fillStyle = rgba(i ? col : hot, 1 - i / 7); x.beginPath(); x.arc(lerp - dir * i * 16, FY - 20 + Math.sin(u * 14 + i) * 6, 17 - i * 2, 0, TAU); x.fill(); } } }
          if (fx === 'beam') { if (u < 0.5) { x.strokeStyle = hot; x.lineWidth = 4; x.beginPath(); x.arc(sx, FY - 20, 46 * (1 - u * 2) + 6, 0, TAU); x.stroke(); } else { const k = 1 - v, len = (ex - sx) * Math.min(1, (u - 0.5) * 4); x.fillStyle = rgba(col, 0.55 * k); x.fillRect(Math.min(sx, sx + len), FY - 20 - 26 * k, Math.abs(len), 52 * k); x.fillStyle = rgba('#ffffff', 0.9 * k); x.fillRect(Math.min(sx, sx + len), FY - 20 - 9 * k, Math.abs(len), 18 * k); } }
          if (fx === 'burst') { x.strokeStyle = rgba(hot, 1 - v * 0.6); x.lineWidth = 3; x.beginPath(); x.ellipse(tx, FY + 150, 110 * ease(u), 22 * ease(u), 0, 0, TAU); x.stroke(); x.beginPath(); x.ellipse(tx, FY + 150, 70 * ease(u), 14 * ease(u), 0, 0, TAU); x.stroke(); if (v > 0) { const k = 1 - v; x.fillStyle = rgba(col, 0.6 * k); x.fillRect(tx - 60 * k, FY + 150 - 380, 120 * k, 380); x.fillStyle = rgba('#ffffff', 0.8 * k); x.fillRect(tx - 20 * k, FY + 150 - 380, 40 * k, 380); } }
          if (fx === 'summon') { x.strokeStyle = hot; x.lineWidth = 3; x.beginPath(); x.ellipse(ax + dir * 90, FY + 130, 60 * ease(u * 2), 14 * ease(u * 2), 0, 0, TAU); x.stroke(); if (u > 0.2 && v < 1) { const bx = ax + dir * 90 + (tx - dir * 70 - ax - dir * 90) * ease((u - 0.2) / 0.8), by = FY + 60 - Math.sin(Math.PI * Math.min(1, (u - 0.2) / 0.8)) * 60; x.globalAlpha = 1 - v; x.fillStyle = mix(col, '#000000', 0.55); x.beginPath(); x.ellipse(bx, by, 54, 40, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(bx - 30, by - 30); x.lineTo(bx - 40, by - 62); x.lineTo(bx - 12, by - 36); x.moveTo(bx + 30, by - 30); x.lineTo(bx + 40, by - 62); x.lineTo(bx + 12, by - 36); x.fill(); x.fillStyle = hot; x.beginPath(); x.arc(bx + dir * 16, by - 8, 5, 0, TAU); x.arc(bx + dir * 34, by - 8, 5, 0, TAU); x.fill(); x.globalAlpha = 1; } }
          if (fx === 'shadow') { const rise = ease(u) * (1 - v * 0.7); x.fillStyle = rgba(mix(col, '#000000', 0.7), 0.92); for (let i = 0; i < 5; i++) { const hx = tx - 90 + i * 45, hh = (150 + (i % 2) * 70) * rise; x.beginPath(); x.moveTo(hx - 16, FY + 170); x.quadraticCurveTo(hx - 10 + Math.sin(t * 9 + i) * 10, FY + 170 - hh * 0.6, hx, FY + 170 - hh); x.quadraticCurveTo(hx + 12, FY + 170 - hh * 0.6, hx + 16, FY + 170); x.fill(); for (let k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(hx, FY + 170 - hh); x.lineTo(hx + k * 12, FY + 170 - hh - 20); x.lineWidth = 5; x.strokeStyle = rgba(mix(col, '#000000', 0.7), 0.92); x.stroke(); } } }
          if (fx === 'song') for (let i = 0; i < 4; i++) { const px = sx + (ex - sx) * Math.min(1, t * 1.3 - i * 0.12); if (px === sx) continue; x.strokeStyle = rgba(hot, 0.9 - i * 0.2); x.lineWidth = 4; x.beginPath(); x.arc(px - dir * 30, FY - 20, 46 + i * 8, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9); x.stroke(); }
          if (fx === 'time') { x.save(); x.translate(tx, FY); x.strokeStyle = rgba(hot, Math.sin(Math.PI * t)); x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 150, 0, TAU); x.stroke(); for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); x.fillRect(-2, -150, 4, 16); } x.rotate(-t * 14); x.fillRect(-3, -120, 6, 120); x.rotate(t * 9); x.fillRect(-4, -80, 8, 80); x.restore(); }
          if (fx === 'gravity') { const k = v > 0 ? 1 - v : ease(u); x.fillStyle = rgba('#05030c', 0.85 * k); x.beginPath(); x.ellipse(tx, FY - 150 + 110 * ease(u), 120 * k, 40 * k, 0, 0, TAU); x.fill(); x.strokeStyle = rgba(hot, k); x.lineWidth = 3; for (let i = 0; i < 6; i++) { const lx = tx - 100 + i * 40; x.beginPath(); x.moveTo(lx, FY - 170); x.lineTo(lx, FY - 170 + 220 * u); x.stroke(); } }
          if (fx === 'luck' && v === 0) for (let i = 0; i < 3; i++) { const q = Math.max(0, Math.min(1, u * 1.2 - i * 0.1)), px = sx + (ex - sx) * q, py = FY - 20 - Math.sin(Math.PI * q) * (90 + i * 20); x.fillStyle = '#ffd76a'; x.beginPath(); x.ellipse(px, py, 11 * Math.abs(Math.cos(t * 20 + i)) + 2, 11, 0, 0, TAU); x.fill(); }
          if (fx === 'drain' && v > 0) for (let i = 0; i < 8; i++) { const q = Math.max(0, Math.min(1, v * 1.4 - i * 0.05)), px = ex + (sx - ex) * q; x.fillStyle = rgba(i % 2 ? '#ff5a7a' : hot, 1 - q * 0.4); x.beginPath(); x.arc(px, FY - 20 + Math.sin(q * 9 + i) * 30, 8, 0, TAU); x.fill(); }
          if (fx === 'drain' && v === 0) { x.strokeStyle = rgba(col, u); x.lineWidth = 4; x.setLineDash([10, 12]); x.beginPath(); x.moveTo(sx, FY - 20); x.lineTo(sx + (ex - sx) * u, FY - 20); x.stroke(); x.setLineDash([]); }
          if (v > 0 && v < 0.9) { // the moment of contact
            const k = 1 - v / 0.9, cx = tx - dir * 20, cy = FY - 10;
            if (R === 'dodge' || R === 'counter') { x.strokeStyle = rgba('#ffffff', k * 0.5); x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(cx - 40, cy - 60 + i * 40); x.lineTo(cx + 40, cy - 60 + i * 40); x.stroke(); } }
            else {
              if (fx === 'slash' || fx === 'vanish') { x.strokeStyle = rgba('#ffffff', k); x.lineWidth = 9 * k + 2; x.beginPath(); x.moveTo(cx - 110, cy + 110); x.quadraticCurveTo(cx + dir * 30, cy, cx + 110, cy - 120); x.stroke(); if (fx === 'vanish') { x.beginPath(); x.moveTo(cx + 110, cy + 110); x.quadraticCurveTo(cx - dir * 30, cy, cx - 110, cy - 120); x.stroke(); } x.strokeStyle = rgba(col, k); x.lineWidth = 22 * k; x.beginPath(); x.moveTo(cx - 110, cy + 110); x.quadraticCurveTo(cx + dir * 30, cy, cx + 110, cy - 120); x.stroke(); }
              if (fx === 'thrust') { x.strokeStyle = rgba('#ffffff', k); x.lineWidth = 7; x.beginPath(); x.moveTo(cx - dir * 170, cy); x.lineTo(cx + dir * 150, cy); x.stroke(); }
              if (fx === 'smash') { x.strokeStyle = rgba(hot, k); x.lineWidth = 6; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(tx, FY + 150, (60 + i * 60) * v + 30, (14 + i * 12) * v + 6, 0, 0, TAU); x.stroke(); } }
              x.fillStyle = rgba(R === 'block' ? '#9be8ff' : hot, k); const n = R === 'crit' ? 14 : 9, rad = (R === 'crit' ? 150 : 100) * (0.3 + v);
              for (let i = 0; i < n; i++) { const a = i * TAU / n + 0.4; x.beginPath(); x.moveTo(cx + Math.cos(a) * rad * 0.35, cy + Math.sin(a) * rad * 0.35); x.lineTo(cx + Math.cos(a + 0.09) * rad, cy + Math.sin(a + 0.09) * rad); x.lineTo(cx + Math.cos(a - 0.09) * rad, cy + Math.sin(a - 0.09) * rad); x.closePath(); x.fill(); }
              if (fx === 'punch') for (let i = 0; i < 3; i++) { x.strokeStyle = rgba('#ffffff', k); x.lineWidth = 4; x.beginPath(); x.arc(cx + (i - 1) * 46, cy + (i % 2 ? -50 : 40), 26 * v + 8, 0, TAU); x.stroke(); }
            }
          }
        };
        if (v > 0) {
          const k = Math.max(0, 1 - v * 1.2);
          if (landed) { st[you].ox = dir * 34 * k * (R === 'crit' ? 1.6 : 1); st[you].flash = k; st[you].flashCol = R === 'crit' ? '#ffffff' : '#ff5a5a'; shake = k * (R === 'crit' ? 14 : 6); if (fx === 'gravity') st[you].sy = 1 - 0.18 * k; if (R === 'crit') veil = k * 0.35; label = [you, (R === 'crit' ? 'CRITICAL ' : '') + '−' + ev.dmg, R === 'crit' ? '#ffe45c' : '#ff8a8a']; }
          else if (R === 'block') { st[you].flash = k * 0.6; st[you].flashCol = '#9be8ff'; label = [you, 'BLOCK', '#9be8ff']; }
          else if (R === 'dodge') { st[you].ox = dir * 0 + (you === 'a' ? -1 : 1) * 70 * Math.sin(Math.PI * Math.min(1, v * 1.2)); st[you].alpha = 0.55 + 0.45 * v; label = [you, 'MISS', '#c9d4ff']; }
          else if (R === 'counter') { st[you].alpha = 0.3 + 0.7 * v; st[me].flash = k; st[me].flashCol = '#ff5a5a'; shake = k * 8; label = [me, 'COUNTER −' + ev.dmg, '#ffb86b']; }
        }
        if (fx === 'time') veil = -Math.sin(Math.PI * t) * 0.5;
      }
      if (ev.result === 'win') this.f[me === 'a' ? 'b' : 'a'].dead = true;
      this.f.a.shield = ev.as || 0; this.f.b.shield = ev.bs || 0;
    }
    x.save(); if (shake) x.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    x.drawImage(this.bg, 0, 0);
    const front = ev && ev.who === 'a' ? ['b', 'a'] : ['a', 'b'];
    front.forEach((k) => this.fighter(k, st[k]));
    const g = x.createLinearGradient(0, H_ - 70, 0, H_); g.addColorStop(0, 'rgba(7,6,13,0)'); g.addColorStop(1, 'rgba(7,6,13,.95)'); x.fillStyle = g; x.fillRect(0, H_ - 70, W_, 70);
    if (fxDraw) { x.save(); fxDraw(); x.restore(); }
    if (veil > 0) { x.fillStyle = `rgba(255,255,255,${veil})`; x.fillRect(0, 0, W_, H_); } else if (veil < 0) { x.fillStyle = `rgba(40,40,60,${-veil})`; x.fillRect(0, 0, W_, H_); }
    if (label) { const [k, text, col] = label, rise = ease(Math.min(1, t * 1.4)); x.font = '900 30px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(5,4,12,.9)'; x.fillStyle = col; x.globalAlpha = t > 0.85 ? (1 - t) / 0.15 : 1; x.strokeText(text, POS[k], 96 - rise * 40, 380); x.fillText(text, POS[k], 96 - rise * 40, 380); x.globalAlpha = 1; }
    if (ev && ev.move && ev.who && !['read', 'stunned', 'start', 'win'].includes(ev.result)) { x.font = '700 17px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(5,4,12,.7)'; const tw = Math.min(420, x.measureText(ev.move).width + 30); x.beginPath(); x.roundRect(W_ / 2 - tw / 2, 14, tw, 32, 16); x.fill(); x.fillStyle = ev.color || '#e8c87a'; x.fillText(ev.move, W_ / 2, 36, 400); }
    x.restore();
  };
  // play one battle event; resolves when its animation ends (immediately when motion is reduced)
  Stage.prototype.play = function (ev, calm) {
    if (calm || !ev.who) { this.draw(ev, 1); return Promise.resolve(); }
    const self = ['shield', 'heal', 'buff', 'read', 'stunned', 'start'].includes(ev.result), dur = ev.result === 'win' ? 1200 : self ? 520 : (DUR[ev.fx] || 700) * (ev.result === 'crit' ? 1.25 : 1);
    return new Promise((res) => { const t0 = performance.now(); const step = (now) => { const t = Math.min(1, (now - t0) / dur); this.draw(ev, t); if (t < 1 && this.cv.isConnected) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  };

  root.WOF_VIS = { scene, sceneName, art, bare, icon, Stage };
})(window);
