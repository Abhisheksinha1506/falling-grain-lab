# Build plan — Falling Grain Lab

Zero documentation — genre, controls, and content all unknown. The name "eXperiment" + version churn suggests an experimental sandbox.

Design: falling-sand cellular automaton sandbox on a 96x60 grid:
- paint WALL/SAND/WATER/FIRE/ICE/OIL/WOOD/ACID, erase with 0
- physics: sand falls, liquids flow, fire spreads+burns+rises,
  ice melts near fire, acid dissolves neighbors
- 6 EXPERIMENT goals tracked live (ignite fire, freeze water,
  hold water, acid dissolve, burn wood, total elements)
