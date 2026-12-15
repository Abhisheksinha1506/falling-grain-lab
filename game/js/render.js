'use strict';
/* Falling Grain Lab renderer: the sandbox is a glass test tank in a dim
   lab. Every grain is shaded by its element: speckled sand, shimmering
   water, glowing fire, frosted ice, glossy oil, grained wood and bubbling
   acid, with walls drawn as bevelled blocks. A glass card tracks the
   current experiment and a palette shows the selected element. Reads the
   state and draws it; it never changes the rules.

   The stage is the 768 x 480 grid at a fixed shape, because game.js turns
   mouse positions into grid positions with that size. */
const RENDER = (() => {
  const D = DATA, G = D.GRID, E = D.ELEMENTS;
  const W = G.cols * G.cell, H = G.rows * G.cell, C = G.cell;
  const INK = '#060a10';
  const FONT = "'Trebuchet MS',Verdana,sans-serif";
  const MONO = "'Courier New',monospace";
  const rnd = n => FX.rnd(n);
  const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const SHADES = {
    [E.WALL]: ['#6d7f8c', '#5f707c', '#566673'],
    [E.SAND]: ['#e8d5a8', '#dcc391', '#cfb37d', '#f0e0b8'],
    [E.WATER]: ['#2f8fe0', '#3a9bea', '#2a82d0'],
    [E.FIRE]: ['#ffeb3b', '#ffb300', '#ff7043', '#ff5722'],
    [E.ICE]: ['#d6f2ff', '#bfe8fb', '#e8f8ff'],
    [E.OIL]: ['#4e342e', '#3e2723', '#5d4037'],
    [E.WOOD]: ['#9c7650', '#8d6745', '#a8825a'],
    [E.ACID]: ['#b2ff59', '#9ccc65', '#c6ff00'],
  };
  const SWATCH = { WALL: '#6d7f8c', SAND: '#e0c99a', WATER: '#3a9bea', FIRE: '#ff7043', ICE: '#d6f2ff', OIL: '#4e342e', WOOD: '#9c7650', ACID: '#b2ff59', ERASE: '#263238' };
  const GOALS = {
    'EXP-001': st => [(st.counts.fire || 0), 40], 'EXP-002': st => [(st.counts.ice || 0), 60], 'EXP-003': st => [(st.counts.water || 0), 80],
    'EXP-004': st => [st.acidEaten || 0, 30], 'EXP-005': st => [st.burnedWood || 0, 50], 'EXP-006': st => [st.totalActive ? st.totalActive() : 0, 200],
  };
  const look = { last: 0 };
  let ctx;

  function init(cv) { ctx = cv.getContext('2d'); }

  /** Sizes the canvas to its CSS box (kept at the grid's shape) and maps the 768 x 480 stage onto it. */
  function begin() {
    const c = ctx.canvas, ratio = Math.min(2, window.devicePixelRatio || 1), r = c.getBoundingClientRect();
    const pw = Math.max(1, Math.round((r.width || W) * ratio)), ph = Math.max(1, Math.round((r.height || H) * ratio));
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    const v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now;
    v.t += v.dt; v.calm = calmQuery.matches;
    v.k = Math.min(pw / W, ph / H); v.x = 0; v.y = 0; v.w = W; v.h = H;
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    return v;
  }

  /** One cached canvas per key; rebuilt, and the old one dropped, when the scale changes. */
  const layers = {};
  function layer(key, w, h, paint) {
    const scale = FX.view.k, hit = layers[key];
    if (hit && hit.k === scale) return hit.canvas;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round';
    paint(g, w, h);
    layers[key] = { k: scale, canvas: c };
    return c;
  }

  function paintTank(g) {
    g.fillStyle = FX.fade(g, 0, 0, 0, H, ['#152233', '#0d1520', '#0a0f17']); g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,200,255,.05)'; g.lineWidth = 1;
    for (let x = 0; x <= W; x += C * 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += C * 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = 'rgba(120,200,255,.18)'; g.font = `700 9px ${MONO}`; g.textAlign = 'left';
    for (let y = H - 40, n = 0; y > 140; y -= 64, n += 50) { g.fillRect(W - 22, y, 14, 1.5); g.fillText(`${n}ml`, W - 58, y + 3); }
    const sheen = g.createLinearGradient(0, 0, W, 0); sheen.addColorStop(0, 'rgba(255,255,255,.05)'); sheen.addColorStop(0.08, 'rgba(255,255,255,0)'); sheen.addColorStop(0.9, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(255,255,255,.04)');
    g.fillStyle = sheen; g.fillRect(0, 0, W, H);
  }

  // ---------- the grains ----------
  function grains(st, t, calm) {
    const g = st.grid, cols = G.cols;
    const fires = [];
    for (let y = 0; y < G.rows; y++) for (let x = 0; x < cols; x++) {
      const e = g[y * cols + x];
      if (e === E.EMPTY) continue;
      const px = x * C, py = y * C, sh = SHADES[e], h = rnd(x * 131 + y * 17);
      if (e === E.WATER) {
        const w = calm ? 0 : Math.sin(t * 3 + x * 0.5 + y * 0.3);
        ctx.fillStyle = sh[w > 0.5 ? 1 : w < -0.5 ? 2 : 0]; ctx.fillRect(px, py, C, C);
        if (y === 0 || g[(y - 1) * cols + x] === E.EMPTY) { ctx.fillStyle = 'rgba(200,235,255,.75)'; ctx.fillRect(px, py, C, 2); }
      } else if (e === E.FIRE) {
        ctx.fillStyle = sh[calm ? 1 : Math.floor((h * 4 + t * 12) % 4)]; ctx.fillRect(px, py, C, C);
        fires.push(px, py);
      } else if (e === E.WALL) {
        ctx.fillStyle = sh[Math.floor(h * 3)]; ctx.fillRect(px, py, C, C);
        if (y === 0 || g[(y - 1) * cols + x] !== E.WALL) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(px, py, C, 1.5); }
        if (y < G.rows - 1 && g[(y + 1) * cols + x] !== E.WALL) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(px, py + C - 1.5, C, 1.5); }
      } else if (e === E.ACID) {
        ctx.fillStyle = sh[Math.floor(h * 3)]; ctx.fillRect(px, py, C, C);
        if (!calm && rnd(x * 7 + y + Math.floor(t * 4)) > 0.92) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(px + 4, py + 4, 1.6, 0, 7); ctx.fill(); }
      } else {
        ctx.fillStyle = sh[Math.floor(h * sh.length)]; ctx.fillRect(px, py, C, C);
        if (e === E.SAND && h > 0.7) { ctx.fillStyle = 'rgba(120,90,40,.35)'; ctx.fillRect(px + 2 + h * 3, py + 3, 1.5, 1.5); }
        if (e === E.ICE) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(px + 1, py + 1, 2, 1); }
        if (e === E.OIL) { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(px + 1, py + 1, 3, 1.5); }
        if (e === E.WOOD) { ctx.fillStyle = 'rgba(60,35,15,.35)'; ctx.fillRect(px, py + 3, C, 1); }
      }
    }
    if (fires.length) { // additive glow over the flames
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const step = fires.length > 400 ? 6 : 2;
      for (let i = 0; i < fires.length; i += step) {
        const x = fires[i] + C / 2, y = fires[i + 1] + C / 2;
        const gr = ctx.createRadialGradient(x, y, 1, x, y, 18); gr.addColorStop(0, 'rgba(255,140,40,.28)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - 18, y - 18, 36, 36);
      }
      ctx.restore();
    }
  }

  // ---------- panels ----------
  function experiments(s) {
    const st = s.s, exps = D.EXPERIMENTS, x = 10, y = 10, w = 262, h = 34 + exps.length * 15 + 26;
    FX.box(ctx, x, y, w, h, 12); FX.ink(ctx, 'rgba(10,18,28,.82)', 1.2, 'rgba(64,196,255,.35)');
    FX.text(ctx, 'FALLING GRAIN LAB', x + 12, y + 15, { size: 12, weight: 900, font: FONT, align: 'left', color: '#40c4ff' });
    FX.text(ctx, `score ${s.score}`, x + w - 12, y + 15, { size: 11, weight: 700, font: FONT, align: 'right', color: '#ffd54f' });
    exps.forEach((ex, i) => {
      const done = st.done.includes(ex.id), cur = i === st.expIndex && !done, yy = y + 34 + i * 15;
      FX.disc(ctx, x + 17, yy, 4.5); ctx.fillStyle = done ? '#66bb6a' : cur ? '#ffd54f' : '#37474f'; ctx.fill();
      if (done) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 15, yy); ctx.lineTo(x + 17, yy + 2); ctx.lineTo(x + 20, yy - 2); ctx.stroke(); }
      FX.text(ctx, `${ex.id}  ${ex.title}`, x + 28, yy + 0.5, { size: 10, weight: cur ? 900 : 700, font: MONO, align: 'left', color: done ? '#a5d6a7' : cur ? '#fff3c4' : '#78909c' });
    });
    const cur = exps[st.expIndex];
    if (cur) {
      const [have, need] = (GOALS[cur.id] || (() => [0, 1]))(st), yy = y + h - 16;
      FX.text(ctx, cur.desc, x + 12, yy - 1, { size: 9.5, weight: 700, font: FONT, align: 'left', color: '#cfd8dc', fit: 150 });
      FX.bar(ctx, x + 168, yy - 6, 82, 10, have / need, ['#fff59d', '#ffb300']);
    }
  }
  function palette(brushEl, erase) {
    const n = D.PALETTE.length, cw = 40, x0 = W - 12 - n * (cw + 4), y = 10;
    FX.box(ctx, x0 - 8, y, n * (cw + 4) + 12, 50, 12); FX.ink(ctx, 'rgba(10,18,28,.82)', 1.2, 'rgba(64,196,255,.35)');
    D.PALETTE.forEach((p, i) => {
      const x = x0 + i * (cw + 4), sel = p.el === 'ERASE' ? erase : !erase && E[p.el] === brushEl;
      if (sel) FX.glow(ctx, x + cw / 2, y + 22, 26, SWATCH[p.el], 0.5);
      FX.box(ctx, x, y + 8, cw, 22, 6); FX.ink(ctx, FX.fade(ctx, 0, y + 8, 0, y + 30, ['rgba(255,255,255,.35)', SWATCH[p.el]]), sel ? 2.5 : 1, sel ? '#ffd54f' : 'rgba(0,0,0,.6)');
      if (p.el === 'ERASE') { ctx.strokeStyle = '#ef9a9a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 14, y + 13); ctx.lineTo(x + 26, y + 25); ctx.moveTo(x + 26, y + 13); ctx.lineTo(x + 14, y + 25); ctx.stroke(); }
      FX.text(ctx, p.key, x + cw / 2, y + 40, { size: 9, weight: 900, font: MONO, color: sel ? '#ffd54f' : '#90a4ae' });
    });
    FX.text(ctx, 'drag to paint · keys 0-8 · R restart', W - 14, y + 62, { size: 9.5, weight: 700, font: FONT, align: 'right', color: '#78909c' });
  }

  // ---------- frame ----------
  /** `inp` (optional) is game.js's input, used only to show the selected element. */
  function draw(s, dt, inp) {
    const v = begin();
    ctx.drawImage(layer('tank', W, H, paintTank), 0, 0, W, H);
    const st = s.s; if (!st) return;
    grains(st, v.t, v.calm);
    const vg = ctx.createRadialGradient(W / 2, H / 2, 220, W / 2, H / 2, 520); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.4)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    experiments(s);
    palette(inp ? inp.brushEl : st.brush.el, inp ? inp.erase : false);
    if (inp && inp.painting && inp.paintX != null) {
      const r = (inp.brushSize || 2) * C + C / 2;
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
      FX.disc(ctx, inp.paintX, inp.paintY, r); ctx.stroke(); ctx.setLineDash([]);
    }
    if (s.msg && s.msgT > 0) {
      ctx.globalAlpha = s.msgT > 900 ? 1 : Math.min(1, s.msgT * 2);
      ctx.font = `900 14px ${FONT}`; const tw = ctx.measureText(s.msg).width + 34;
      FX.box(ctx, W / 2 - tw / 2, H - 56, tw, 30, 15); FX.ink(ctx, 'rgba(8,14,22,.88)', 1.5, 'rgba(255,213,79,.6)');
      FX.text(ctx, s.msg, W / 2, H - 40.5, { size: 14, weight: 900, font: FONT, color: '#ffd54f' });
      ctx.globalAlpha = 1;
    }
    if (s.phase === 'win') {
      FX.text(ctx, 'ALL EXPERIMENTS COMPLETE', W / 2, H / 2 - 10, { size: 34, weight: 900, font: FONT, color: '#b9f6ca', line: INK, width: 6 });
      FX.text(ctx, `Score ${s.score} · Enter or R to run the lab again`, W / 2, H / 2 + 26, { size: 15, weight: 700, font: FONT, color: '#eceff1', line: INK, width: 4 });
    }
  }

  function title() {
    const v = begin(), t = v.t;
    ctx.drawImage(layer('tank', W, H, paintTank), 0, 0, W, H);
    // a slow hourglass of falling grains behind the title
    const cols = ['#e0c99a', '#3a9bea', '#ff7043', '#b2ff59', '#d6f2ff'];
    for (let i = 0; i < 140; i++) {
      const x = 80 + rnd(i) * (W - 160), sp = 40 + rnd(i * 3) * 60, y = v.calm ? rnd(i * 5) * H : ((rnd(i * 5) * H + t * sp) % (H + 20)) - 10;
      ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.5; ctx.fillRect(Math.round(x / C) * C, Math.round(y / C) * C, C, C);
    }
    ctx.globalAlpha = 1;
    for (let x = 0; x < W; x += C) { // a dune of sand at the bottom
      const h = 3 + Math.round((Math.sin(x / 90) + 1) * 3 + rnd(x) * 2);
      for (let k = 0; k < h; k++) { ctx.fillStyle = SHADES[E.SAND][Math.floor(rnd(x + k * 7) * 4)]; ctx.fillRect(x, H - (k + 1) * C, C, C); }
    }
    ctx.fillStyle = 'rgba(6,10,16,.55)'; ctx.fillRect(0, 0, W, H);
    FX.glow(ctx, W / 2, 150, 240, '#40c4ff', 0.25);
    FX.text(ctx, 'FALLING GRAIN', W / 2, 128, { size: 60, weight: 900, font: FONT, color: '#80d8ff', line: INK, width: 8 });
    FX.text(ctx, 'LAB', W / 2, 188, { size: 46, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 7 });
    FX.text(ctx, 'Pour, burn, freeze, mix', W / 2, 228, { size: 16, weight: 700, font: FONT, color: '#cfd8dc', line: INK, width: 4 });
    FX.box(ctx, W / 2 - 220, 254, 440, 92, 14); FX.ink(ctx, 'rgba(8,14,22,.85)', 1.5, 'rgba(64,196,255,.45)');
    ['Drag to paint elements · keys 1-8 select, 0 erase', 'Complete each EXPERIMENT goal', 'R restarts the lab']
      .forEach((l, i) => FX.text(ctx, l, W / 2, 278 + i * 24, { size: 14, font: FONT, color: '#eceff1' }));
    ctx.globalAlpha = v.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
    FX.text(ctx, 'Press Enter to begin', W / 2, 392, { size: 22, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 5 });
    ctx.globalAlpha = 1;
  }

  return { init, draw, title };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
