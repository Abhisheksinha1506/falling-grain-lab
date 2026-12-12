# Known issues

- Sim runs at fixed 30Hz ticks; large brush strokes may skip cells.
- No lose state (sandbox); experiments can be reset with R.
- Performance: full-grid interact pass each tick is O(cells) —
  fine at 96x60 but would need chunking for bigger grids.
