# Falling Grain Lab

![Concept art: A glass tank of falling sand, water, fire, ice and acid reacts while a young scientist takes notes.](docs/concept-art.svg)

A falling-sand sandbox with sand, water, fire, ice, oil and acid, and six experiments to complete.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://falling-grain-lab.vercel.app

![falling-grain-lab Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["begin, layer, paintTank, grains"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Falling-sand simulation** — a cellular-automata world on a
  96×60 grid with eight interactive elements.
- **Eight elements** — wall, sand, water, fire, ice, oil, wood, and
  acid, each with distinct physics.
- **Real interactions** — fire spreads to wood and oil, rises,
  and boils water; ice melts near flames; acid dissolves
  everything except walls and itself.
- **Six experiment goals** — live objectives tracked against the
  board: ignite 40 fire tiles, freeze 60 water tiles into ice,
  hold 80 water tiles, dissolve 30 tiles with acid, burn 50 wood
  tiles, and reach 200 total active elements.
- **Brush painting** — click and drag to paint elements in a
  circular brush; erase with the erase tool.
- **Progress tracking** — completed experiments show a checkmark
  in the sidebar; finishing all six wins the game.

## How to Play / Controls

- **Mouse drag** — paint the selected element
- **Keys 1–8** — select wall, sand, water, fire, ice, oil, wood,
  acid
- **Key 0** — erase tool
- **R** — restart the sandbox
- **ENTER** — start or restart after winning

## Getting Started

Open `game/index.html` in a modern browser — no build step, no
dependencies. The simulation is DOM-free and runs at a fixed
30 Hz tick: `node game/tests/smoke.js` exercises painting,
physics, interactions, and experiment progression headlessly.

## Game Content

The sandbox ships with a floor and a starter pile of sand. Water
and oil flow and pool; sand piles into dunes; fire needs fuel —
wood or oil — and will die out near water; ice is inert until
flames melt it back into water; acid eats outward through anything
it touches, making it the most destructive element. The six
experiments escalate from simple ignition to a grand finale
counting every active tile, encouraging large mixed reactions.

## Project Structure

```
game/
  index.html        — canvas shell
  js/data.js        — grid spec, elements, palette, experiments
  js/sim.js         — automata: interact/fall passes, goals
  js/render.js      — grid renderer + experiment sidebar
  js/game.js        — mouse/keyboard input
  tests/smoke.js    — 10-check headless suite
docs/               — build plan, known issues, playtest notes
wiki/               — design documentation pages
```

## Roadmap / Known Issues

A design note worth mentioning: the experiment goals are evaluated
against live board statistics every simulation tick, so progress
happens organically as reactions unfold — there is no script or
cutscene. Players who satisfy a goal early simply see the checkmark
appear and the next objective take focus.

The sim uses a full-grid pass each tick, fine at 96×60 but not scalable to huge grids. There is no lose state by design (it is a sandbox). Possible future work: more elements (lava, steam, plants, magnets), experiment editor, slower-mo controls, and brush shape options.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
