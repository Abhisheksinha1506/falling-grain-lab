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
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#101823'); g.addColorStop(1, '#070a10');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // lab bench silhouette + floating grains
    ctx.fillStyle = '#0d1420'; ctx.fillRect(0, H - 120, W, 120);
    ctx.fillStyle = 'rgba(64,196,255,0.15)'; ctx.fillRect(0, H - 120, W, 3);
    const cols = ['#d9c9a8', '#2f7fd0', '#e25822', '#7fae3a', '#a8dff2'];
    for (let i = 0; i < 60; i++) {
      const x = (i * 137) % W, y = (i * 89 + performance.now() / 40) % (H - 140);
      ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.5;
      ctx.fillRect(x, y, 4, 4); ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#40c4ff'; ctx.font = 'bold 44px "Trebuchet MS",sans-serif';
    ctx.fillText('FALLING GRAIN', W / 2, H / 2 - 70);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 30px "Trebuchet MS",sans-serif';
    ctx.fillText('LAB', W / 2, H / 2 - 32);
    ctx.fillStyle = '#9fb2c8'; ctx.font = '15px "Trebuchet MS",sans-serif';
    ctx.fillText('Pour, burn, freeze, mix — a particle sandbox', W / 2, H / 2 + 8);
    ctx.fillStyle = '#cfd8e3'; ctx.font = '14px "Trebuchet MS",sans-serif';
    ['drag to paint elements · keys 1-8 select, 0 erase', 'complete each EXPERIMENT goal', 'ENTER start · R restart'].forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + 60 + i * 26));
    ctx.fillStyle = 'rgba(255,213,79,0.8)'; ctx.font = 'bold 15px "Trebuchet MS",sans-serif';
    ctx.fillText('PRESS ENTER', W / 2, H / 2 + 160);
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
