'use strict';
const RENDER = (() => {
  const D = DATA, G = D.GRID, E = D.ELEMENTS;
  let ctx;
  function init(cv) { ctx = cv.getContext('2d'); }
  const COLORS = {
    [E.EMPTY]: null, [E.WALL]: '#546e7a', [E.SAND]: '#d7ccc8', [E.WATER]: '#42a5f5',
    [E.FIRE]: '#ff7043', [E.ICE]: '#b3e5fc', [E.OIL]: '#5d4037', [E.WOOD]: '#8d6e63', [E.ACID]: '#9ccc65',
  };
  function draw(s, dt) {
    const st = s.s; if (!st) return;
    const W = G.cols * G.cell, H = G.rows * G.cell;
    ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, W, H);
    const g = st.grid;
    for (let y = 0; y < G.rows; y++) for (let x = 0; x < G.cols; x++) {
      const e = g[y * G.cols + x];
      if (e === E.EMPTY) continue;
      ctx.fillStyle = COLORS[e];
      ctx.fillRect(x * G.cell, y * G.cell, G.cell, G.cell);
      if (e === E.FIRE) {
        ctx.fillStyle = Math.random() < 0.5 ? '#ffd54f' : '#ff9800';
        ctx.fillRect(x * G.cell + 1, y * G.cell + 1, G.cell - 2, G.cell - 2);
      }
    }
    // grid lines faint
    ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
    for (let x = 0; x <= G.cols; x += 8) { ctx.beginPath(); ctx.moveTo(x * G.cell, 0); ctx.lineTo(x * G.cell, H); ctx.stroke(); }
    hud(s);
    if (s.msg && s.msgT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, H - 44, W, 30);
      ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
      ctx.fillText(s.msg, W / 2, H - 24);
    }
  }
  function hud(s) {
    const st = s.s, W = G.cols * G.cell;
    ctx.fillStyle = 'rgba(8,12,18,0.9)'; ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = '#40c4ff'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left';
    ctx.fillText('FALLING GRAIN LAB', 10, 18);
    const exps = D.EXPERIMENTS;
    for (let i = 0; i < exps.length; i++) {
      const done = st.done.includes(exps[i].id);
      const cur = i === st.expIndex && !done;
      ctx.fillStyle = done ? '#66bb6a' : cur ? '#ffd54f' : '#546e7a';
      ctx.font = '10px monospace';
      ctx.fillText(`${done ? '✓' : cur ? '▶' : '·'} ${exps[i].id} ${exps[i].title}`, 10, 34 + i * 12);
    }
    // palette
    ctx.textAlign = 'right'; ctx.font = '10px monospace'; ctx.fillStyle = '#b0bec5';
    D.PALETTE.forEach((p, i) => {
      const x = W - 20 - i * 52;
      ctx.fillStyle = p.el === 'ERASE' ? '#263238' : COLORS[E[p.el]];
      ctx.fillRect(x, 74, 44, 18);
      ctx.strokeStyle = st.brush.el === (p.el === 'ERASE' ? 'ERASE' : p.el) ? '#ffd54f' : '#37474f';
      ctx.strokeRect(x, 74, 44, 18);
      ctx.fillStyle = '#b0bec5'; ctx.fillText(p.key, x + 4, 87);
    });
    ctx.fillStyle = '#78909c'; ctx.textAlign = 'left'; ctx.font = '9px monospace';
    ctx.fillText('drag to paint · keys 0-8 select · R reset brush', 10, 122);
  }
  return { init, draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
