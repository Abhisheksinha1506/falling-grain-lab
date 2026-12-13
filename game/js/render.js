'use strict';
// Falling Grain Lab — canvas renderer.
// Particle-sandbox "lab bench": shaded element tiles, animated fire/water/
// acid, styled HUD console + palette dock. Grid stays 768x480 at 0,0.
const RENDER = (() => {
  const D = DATA, G = D.GRID, E = D.ELEMENTS;
  let ctx, T = 0;
  function init(cv) { ctx = cv.getContext('2d'); }
  const W = G.cols * G.cell, H = G.rows * G.cell; // 768 x 480
  const DOCK = 480; // bottom dock strip (canvas is 560 tall)

  // deterministic per-cell hash so speckles don't flicker
  const h = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

  const BASE = {
    [E.WALL]: '#3d4a58', [E.SAND]: '#d9c9a8', [E.WATER]: '#2f7fd0',
    [E.FIRE]: '#e25822', [E.ICE]: '#a8dff2', [E.OIL]: '#4a3226',
    [E.WOOD]: '#7a5230', [E.ACID]: '#7fae3a',
  };

  function cell(x, y, e, life, t) {
    const px = x * G.cell, py = y * G.cell, c = G.cell;
    ctx.fillStyle = BASE[e]; ctx.fillRect(px, py, c, c);
    const r = h(x, y);
    switch (e) {
      case E.SAND: {
        ctx.fillStyle = r % 3 ? 'rgba(120,95,60,0.35)' : 'rgba(255,240,210,0.4)';
        ctx.fillRect(px + (r % 5), py + ((r >> 3) % 5), 1.6, 1.6);
        break;
      }
      case E.WATER: {
        const w = ((t * 14 + x * 9 + y * 3) % 16) - 4;
        ctx.fillStyle = 'rgba(160,220,255,0.5)';
        ctx.fillRect(px, py + ((w % c + c) % c), c, 1.4);
        ctx.fillStyle = 'rgba(20,60,120,0.35)';
        ctx.fillRect(px, py + c - 1, c, 1);
        break;
      }
      case E.FIRE: {
        const f = (r + ((t * 60) | 0)) % 97;
        ctx.fillStyle = f < 40 ? '#ffd23e' : f < 75 ? '#ff9a2e' : '#e25822';
        ctx.fillRect(px + 1, py + 1, c - 2, c - 2);
        if (f < 25) { ctx.fillStyle = '#fff3b0'; ctx.fillRect(px + 2 + (f % 3), py + 2 + ((f >> 2) % 3), 2, 2); }
        break;
      }
      case E.ICE: {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(px + (r % 4), py + ((r >> 4) % 4), 1.5, 1.5);
        if ((r >> 6) % 4 === 0) { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(px + 1, py + c - 1); ctx.lineTo(px + c - 1, py + 1); ctx.stroke(); }
        break;
      }
      case E.OIL: {
        ctx.fillStyle = 'rgba(255,220,160,0.18)';
        ctx.fillRect(px, py + (r % 5), c, 1.2);
        break;
      }
      case E.WOOD: {
        ctx.strokeStyle = 'rgba(40,22,10,0.5)'; ctx.lineWidth = 1;
        const gy = py + 2 + (r % 4);
        ctx.beginPath(); ctx.moveTo(px, gy); ctx.lineTo(px + c, gy + ((r >> 3) % 3) - 1); ctx.stroke();
        break;
      }
      case E.ACID: {
        if ((r + ((t * 30) | 0)) % 11 === 0) {
          ctx.fillStyle = 'rgba(220,255,140,0.8)';
          ctx.beginPath(); ctx.arc(px + 2 + (r % 4), py + c - 2 - ((t * 20 + r) % 5), 1.3, 0, 7); ctx.fill();
        }
        break;
      }
    }
  }

  function drawGrid(s, t) {
    const st = s.s; if (!st) return;
    const g = st.grid, life = st.life;
    for (let y = 0; y < G.rows; y++) for (let x = 0; x < G.cols; x++) {
      const e = g[y * G.cols + x];
      if (e === E.EMPTY) continue;
      cell(x, y, e, life[y * G.cols + x], t);
    }
    // bench surface behind empty cells
    // (drawn first actually — repaint order fix below)
  }

  function draw(s, dt) {
    const st = s.s; if (!st) return;
    T += dt;
    // lab bench backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#141a22'); bg.addColorStop(1, '#0b0f15');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, DOCK);
    // faint grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= G.cols; x += 12) { ctx.moveTo(x * G.cell + .5, 0); ctx.lineTo(x * G.cell + .5, H); }
    for (let y = 0; y <= G.rows; y += 10) { ctx.moveTo(0, y * G.cell + .5); ctx.lineTo(W, y * G.cell + .5); }
    ctx.stroke();
    drawGrid(s, T);
    hud(s);
    if (s.msg && s.msgT > 0) toast(s);
  }

  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function txt(str, x, y, size, col, o) {
    o = o || {};
    ctx.save();
    ctx.font = (o.bold ? 'bold ' : '') + size + 'px "Trebuchet MS","Segoe UI",monospace';
    ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.fillStyle = col; ctx.fillText(str, x, y); ctx.restore();
  }

  function hud(s) {
    const st = s.s;
    // ---- top console bar ----
    ctx.fillStyle = 'rgba(10,14,20,0.92)'; ctx.fillRect(0, 0, W, 54);
    ctx.fillStyle = 'rgba(64,196,255,0.25)'; ctx.fillRect(0, 54, W, 2);
    txt('FALLING GRAIN LAB', 14, 17, 15, '#40c4ff', { align: 'left', bold: true });
    txt('sandbox · drag to pour', W / 2, 17, 11, '#7a8aa0');
    txt('SCORE ' + (st.score || 0), W - 14, 17, 12, '#ffd54f', { align: 'right', bold: true });
    // experiment status chips
    const exps = D.EXPERIMENTS;
    const chipW = 116, gap = 6, total = exps.length * chipW + (exps.length - 1) * gap;
    let cx = (W - total) / 2;
    for (let i = 0; i < exps.length; i++) {
      const done = st.done.includes(exps[i].id);
      const cur = i === st.expIndex && !done;
      ctx.fillStyle = done ? 'rgba(60,140,80,0.5)' : cur ? 'rgba(255,200,60,0.35)' : 'rgba(255,255,255,0.06)';
      rr(cx, 28, chipW, 20, 6); ctx.fill();
      ctx.strokeStyle = done ? '#66bb6a' : cur ? '#ffd54f' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1; ctx.stroke();
      txt((done ? '✓ ' : cur ? '▶ ' : '· ') + exps[i].id, cx + chipW / 2, 38, 9,
        done ? '#a5d6a7' : cur ? '#ffd54f' : '#78909c', { bold: cur });
      cx += chipW + gap;
    }

    // ---- bottom dock ----
    const dy = DOCK;
    const dg = ctx.createLinearGradient(0, dy, 0, 560);
    dg.addColorStop(0, '#1a2230'); dg.addColorStop(1, '#10161f');
    ctx.fillStyle = dg; ctx.fillRect(0, dy, W, 80);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, dy, W, 1.5);

    // palette buttons
    const pw = 76, ph = 46, py = dy + 8, px0 = 14, pgap = 8;
    D.PALETTE.forEach((p, i) => {
      const x = px0 + i * (pw + pgap);
      const on = p.el !== 'ERASE' && st.brush.el === E[p.el];
      ctx.fillStyle = on ? 'rgba(255,213,79,0.18)' : 'rgba(255,255,255,0.05)';
      rr(x, py, pw, ph, 8); ctx.fill();
      ctx.strokeStyle = on ? '#ffd54f' : 'rgba(255,255,255,0.14)'; ctx.lineWidth = on ? 2 : 1; ctx.stroke();
      // element swatch
      ctx.fillStyle = p.el === 'ERASE' ? '#263238' : BASE[E[p.el]];
      rr(x + 8, py + 8, 30, 30, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();
      txt(p.el === 'ERASE' ? '⌫' : '', x + 23, py + 23, 14, '#eceff1', { bold: true });
      txt(p.el, x + pw / 2, py + ph - 8, 8, on ? '#ffd54f' : '#90a4ae');
      txt('[' + p.key + ']', x + 10, py + 12, 8, '#546e7a');
    });

    // brush + hints right side
    const bx = W - 320;
    txt('BRUSH', bx, py + 14, 9, '#78909c', { align: 'left', bold: true });
    for (let i = 1; i <= 6; i++) {
      const on = st.brush.size === i || (st.brush.size > i - 1 && st.brush.size < i + 1 && i === Math.round(st.brush.size));
      ctx.fillStyle = on ? '#ffd54f' : '#455a64';
      ctx.beginPath(); ctx.arc(bx + 50 + i * 18, py + 14, 4 + i * 0.8, 0, 7); ctx.fill();
    }
    txt('1-8 element · 0 erase · R restart', bx, py + 38, 10, '#546e7a', { align: 'left' });
    txt('drag to paint · watch EXPERIMENTS complete themselves', W - 14, py + 60, 10, '#455a64', { align: 'right' });
  }

  function toast(s) {
    const a = Math.min(1, s.msgT / 0.5);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,12,18,0.88)'; rr(W / 2 - 300, H - 40, 600, 30, 8); ctx.fill();
    ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 1.5; ctx.stroke();
    txt(s.msg, W / 2, H - 25, 13, '#ffd54f', { bold: true });
    ctx.restore();
  }

  return { init, draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
