'use strict';
const SIM = (() => {
  const D = DATA, G = D.GRID, E = D.ELEMENTS;
  const rand = (a, b) => a + Math.random() * (b - a);
  const idx = (x, y) => y * G.cols + x;
  const inb = (x, y) => x >= 0 && x < G.cols && y >= 0 && y < G.rows;

  function create() { return { phase: 'title', score: 0, msg: '', msgT: 0 }; }
  function start(s) {
    const grid = new Uint8Array(G.cols * G.rows);
    const life = new Uint8Array(G.cols * G.rows); // fire lifetime ticks
    const st = {
      grid, life, time: 0, expIndex: 0, done: [], score: 0,
      counts: {}, acidEaten: 0, burnedWood: 0,
      brush: { el: E.WALL, size: 3 }, painting: false,
    };
    // starter bench: a floor + a few sample elements
    for (let x = 0; x < G.cols; x++) { grid[idx(x, G.rows - 1)] = E.WALL; grid[idx(x, G.rows - 2)] = E.WALL; }
    for (let i = 0; i < 30; i++) grid[idx(10 + i, G.rows - 3)] = E.SAND;
    s.s = st; s.phase = 'play';
    toast(s, D.EXPERIMENTS[0].id + ' — ' + D.EXPERIMENTS[0].title);
  }
  function toast(s, m) { s.msg = m; s.msgT = 3; }
  function get(s, x, y) { return inb(x, y) ? s.s.grid[idx(x, y)] : E.WALL; }
  function set(s, x, y, el) { if (inb(x, y)) s.s.grid[idx(x, y)] = el; }

  function paint(s, gx, gy, el, size) {
    const st = s.s;
    for (let dy = -size; dy <= size; dy++) for (let dx = -size; dx <= size; dx++) {
      if (dx * dx + dy * dy <= size * size) {
        const x = gx + dx, y = gy + dy;
        if (inb(x, y) && get(s, x, y) !== E.WALL || el === E.WALL) {
          if (el === E.EMPTY) { st.grid[idx(x, y)] = E.EMPTY; st.life[idx(x, y)] = 0; }
          else if (get(s, x, y) !== E.WALL || el === E.WALL) { st.grid[idx(x, y)] = el; if (el === E.FIRE) st.life[idx(x, y)] = rand(50, 90); }
        }
      }
    }
  }

  function counts(st) {
    const c = { sand: 0, water: 0, fire: 0, ice: 0, oil: 0, wood: 0, acid: 0, wall: 0 };
    for (let i = 0; i < st.grid.length; i++) {
      const e = st.grid[i];
      if (e === E.SAND) c.sand++; else if (e === E.WATER) c.water++; else if (e === E.FIRE) c.fire++;
      else if (e === E.ICE) c.ice++; else if (e === E.OIL) c.oil++; else if (e === E.WOOD) c.wood++;
      else if (e === E.ACID) c.acid++; else if (e === E.WALL) c.wall++;
    }
    st.counts = c;
    st.totalActive = () => c.sand + c.water + c.fire + c.ice + c.oil + c.wood + c.acid;
  }

  function interact(s) {
    const st = s.s;
    // iterate copy of grid for stable reads
    const g = st.grid, life = st.life;
    for (let y = 0; y < G.rows; y++) for (let x = 0; x < G.cols; x++) {
      const i = idx(x, y), e = g[i];
      if (e === E.FIRE) {
        life[i]--;
        if (life[i] <= 0) { g[i] = E.EMPTY; continue; }
        // neighbors: ignite wood/oil, melt ice, boil water
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = x + dx, ny = y + dy;
          if (!inb(nx, ny)) continue;
          const j = idx(nx, ny), ne = g[j];
          if (ne === E.WOOD || ne === E.OIL) {
            if (Math.random() < 0.12) { g[j] = E.FIRE; life[j] = rand(50, 90); if (ne === E.WOOD) st.burnedWood++; }
          } else if (ne === E.ICE && Math.random() < 0.2) { g[j] = E.WATER; }
          else if (ne === E.WATER && Math.random() < 0.15) { g[j] = E.EMPTY; life[i] -= 8; }
        }
        // fire rises: try move up
        if (inb(x, y - 1) && g[idx(x, y - 1)] === E.EMPTY && Math.random() < 0.6) {
          g[idx(x, y - 1)] = E.FIRE; life[idx(x, y - 1)] = life[i]; g[i] = E.EMPTY; life[i] = 0;
        }
      } else if (e === E.ACID) {
        // dissolves neighbors into empty (not wall)
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = x + dx, ny = y + dy;
          if (!inb(nx, ny)) continue;
          const j = idx(nx, ny);
          if (g[j] !== E.EMPTY && g[j] !== E.WALL && g[j] !== E.ACID) {
            g[j] = E.EMPTY; life[j] = 0; st.acidEaten++;
            if (Math.random() < 0.05) g[j] = E.ACID;
          }
        }
      } else if (e === E.ICE) {
        // melts if adjacent to fire handled above; near heat also melts slowly
      }
    }
  }

  function fall(s) {
    const st = s.s, g = st.grid;
    // bottom-up for falling elements
    for (let y = G.rows - 2; y >= 0; y--) for (let x = 0; x < G.cols; x++) {
      const i = idx(x, y), e = g[i];
      if (e === E.SAND || e === E.WATER || e === E.OIL || e === E.ACID) {
        const below = g[idx(x, y + 1)];
        const canFall = below === E.EMPTY || (e === E.OIL && below === E.WATER) || (e === E.WATER && below === E.OIL);
        if (canFall && Math.random() < 0.9) {
          g[idx(x, y + 1)] = e; g[i] = E.EMPTY;
          if (e === E.FIRE) {} // n/a
          continue;
        }
        // liquids flow sideways
        if (e === E.WATER || e === E.OIL || e === E.ACID) {
          const dir = Math.random() < 0.5 ? -1 : 1;
          for (const d of [dir, -dir]) {
            const nx = x + d;
            if (inb(nx, y + 1) && g[idx(nx, y + 1)] === E.EMPTY && g[idx(nx, y)] === E.EMPTY) {
              // diagonal down
              if (Math.random() < 0.5) { g[idx(nx, y + 1)] = e; g[i] = E.EMPTY; break; }
            } else if (inb(nx, y) && g[idx(nx, y)] === E.EMPTY && below !== E.EMPTY) {
              if (Math.random() < 0.4) { g[idx(nx, y)] = e; g[i] = E.EMPTY; break; }
            }
          }
        }
      }
    }
  }

  function checkExperiments(s) {
    const st = s.s, exps = D.EXPERIMENTS;
    const cur = exps[st.expIndex];
    if (!cur) { if (s.phase === 'play') { s.phase = 'win'; toast(s, 'ALL EXPERIMENTS COMPLETE'); s.msgT = 999; } return; }
    if (!st.done.includes(cur.id) && cur.check(st)) {
      st.done.push(cur.id); st.score += 500; s.score += 500;
      toast(s, `${cur.id} COMPLETE +500 — NEXT: ${exps[st.expIndex + 1] ? exps[st.expIndex + 1].id : 'END'}`);
      st.expIndex++;
      if (st.expIndex >= exps.length) { s.phase = 'win'; toast(s, 'ALL EXPERIMENTS COMPLETE'); s.msgT = 999; }
    }
  }

  function step(s, inp, dt) {
    dt = Math.min(dt, 0.05);
    const st = s.s; if (!st) return;
    if (s.phase === 'title') return;
    if (['win'].includes(s.phase)) {
      if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
      return;
    }
    st.time += dt;
    // paint input (gx,gy in grid coords)
    if (inp.paintX != null && inp.paintY != null) {
      const gx = Math.floor(inp.paintX / G.cell), gy = Math.floor(inp.paintY / G.cell);
      if (inp.painting) paint(s, gx, gy, inp.brushEl ?? E.WALL, inp.brushSize ?? 2);
      if (inp.erase) paint(s, gx, gy, E.EMPTY, inp.brushSize ?? 2);
    }
    // fixed sim tick ~30Hz
    st.acc = (st.acc || 0) + dt;
    while (st.acc >= 1 / 30) {
      st.acc -= 1 / 30;
      interact(s); fall(s); counts(st); checkExperiments(s);
    }
    if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
  }
  return { create, start, step, get, set, paint };
})();
if (typeof module !== 'undefined') module.exports = SIM;
