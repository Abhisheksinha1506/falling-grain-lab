'use strict';
// (~3.1-3.9MB each), version 0.1.x early dev cycle, 89 version steps
// between first and last build. No docs, no source, no descriptions —
// sand experiment sandbox.
const DATA = (() => {
  const GRID = { cols: 96, rows: 60, cell: 8 };
  const ELEMENTS = {
    EMPTY: 0, WALL: 1, SAND: 2, WATER: 3, FIRE: 4, ICE: 5, OIL: 6, WOOD: 7, ACID: 8,
  };
  const NAMES = ['EMPTY', 'WALL', 'SAND', 'WATER', 'FIRE', 'ICE', 'OIL', 'WOOD', 'ACID'];
  // palette order for the UI
  const PALETTE = [
    { el: 'WALL', color: '#78909c', key: '1' },
    { el: 'SAND', color: '#d7ccc8', key: '2' },
    { el: 'WATER', color: '#42a5f5', key: '3' },
    { el: 'FIRE', color: '#ff7043', key: '4' },
    { el: 'ICE', color: '#b3e5fc', key: '5' },
    { el: 'OIL', color: '#5d4037', key: '6' },
    { el: 'WOOD', color: '#8d6e63', key: '7' },
    { el: 'ACID', color: '#9ccc65', key: '8' },
    { el: 'ERASE', color: '#263238', key: '0' },
  ];
  // experiments = goals checked against live board stats
  const EXPERIMENTS = [
    { id: 'EXP-001', title: 'FIRST LIGHT', desc: 'Ignite 40 fire tiles', check: st => st.counts[FIRE_KEY()] >= 40 },
    { id: 'EXP-002', title: 'COLD SNAP', desc: 'Freeze 60 water tiles into ice', check: st => st.counts[ICE_KEY()] >= 60 },
    { id: 'EXP-003', title: 'THE FLOOD', desc: 'Hold 80 water tiles at once', check: st => st.counts[WATER_KEY()] >= 80 },
    { id: 'EXP-004', title: 'ACID TEST', desc: 'Dissolve 30 tiles with acid', check: st => st.acidEaten >= 30 },
    { id: 'EXP-005', title: 'CRUCIBLE', desc: 'Burn 50 wood tiles', check: st => st.burnedWood >= 50 },
    { id: 'EXP-006', title: 'GRAND FINALE', desc: 'Reach 200 total active elements', check: st => st.totalActive() >= 200 },
  ];
  function FIRE_KEY() { return 'fire'; }
  function ICE_KEY() { return 'ice'; }
  function WATER_KEY() { return 'water'; }
  return { GRID, ELEMENTS, NAMES, PALETTE, EXPERIMENTS };
})();
if (typeof module !== 'undefined') module.exports = DATA;
