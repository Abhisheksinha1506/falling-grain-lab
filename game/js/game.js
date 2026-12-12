'use strict';
(function () {
  const cv = document.getElementById('game');
  RENDER.init(cv);
  const s = SIM.create();
  const W = DATA.GRID.cols * DATA.GRID.cell, H = DATA.GRID.rows * DATA.GRID.cell;
  const inp = { paintX: null, paintY: null, painting: false, erase: false, brushEl: DATA.ELEMENTS.WALL, brushSize: 2 };
  const KEYMAP = { Digit1: 'WALL', Digit2: 'SAND', Digit3: 'WATER', Digit4: 'FIRE', Digit5: 'ICE', Digit6: 'OIL', Digit7: 'WOOD', Digit8: 'ACID' };
  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code]) { inp.brushEl = DATA.ELEMENTS[KEYMAP[e.code]]; inp.erase = false; }
    if (e.code === 'Digit0') { inp.erase = true; }
    if (e.code === 'Enter' && (s.phase === 'title' || s.phase === 'win')) SIM.start(s);
    if (e.code === 'KeyR') SIM.start(s);
  });
  function cellFromEvent(e) {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)];
  }
  cv.addEventListener('mousedown', (e) => { const [x, y] = cellFromEvent(e); inp.paintX = x; inp.paintY = y; inp.painting = true; });
  window.addEventListener('mousemove', (e) => { if (inp.painting) { const [x, y] = cellFromEvent(e); inp.paintX = x; inp.paintY = y; } });
  window.addEventListener('mouseup', () => { inp.painting = false; });
  function title() {
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(6,10,14,0.85)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#40c4ff'; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center';
    ctx.fillText('FALLING GRAIN', W / 2, H / 2 - 60);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 20px monospace';
    ctx.fillText('LAB', W / 2, H / 2 - 30);
    ctx.fillStyle = '#b0bec5'; ctx.font = '12px monospace';
    ctx.fillText('Pour, burn, freeze, mix', W / 2, H / 2 + 6);
    ctx.fillStyle = '#eceff1'; ctx.font = '12px monospace';
    ['drag to paint elements · keys 1-8 select, 0 erase', 'complete each EXPERIMENT goal', 'ENTER start · R restart'].forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + 50 + i * 22));
  }
  let last = performance.now();
  function frame(now) {
    const dt = (now - last) / 1000; last = now;
    if (s.phase === 'title') title();
    else { SIM.step(s, inp, dt); RENDER.draw(s, dt); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
