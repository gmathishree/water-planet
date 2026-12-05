# 0294: Water Plant

A single-screen 2D HTML5 Canvas / JavaScript simulation game (**Simulation G0294 Core**) where you operate a water treatment facility and balance **chemical dosing** and **energy usage** to process clean water quotas.

## Gameplay Overview

- **Core Mechanic**: Incoming raw water flows from the Intake Sump through the Coagulation Tank and Filtration Core to the Clean Reservoir Outlet. As incoming turbidity rises and falls, adjust **Chemical Dosing** (`LOW`, `OPTIMAL`, `HIGH`) and **Energy Grid Load** (`ECO`, `BALANCED`, `OVERDRIVE`), collect floor **Chemical Drums** (`CHEM`) and **Energy Cells** (`PWR`), and maintain **Plant Integrity**.
- **Balance Trade-offs**:
  - Overdosing chemicals during low turbidity triggers **Chemical Toxicity**, degrading water purity and plant integrity.
  - Overdrawing the grid triggers **Power Brownout**, slowing operator movement and filtration throughput.
  - Matching incoming `REQ` modes builds an **Optimal Combo** multiplier and bonus liters.

### Playable Levels

1. **Level 1 — Training Sector**
   - Low-hazard room with static treatment basins, contextual onboarding hints, and no countdown pressure.
   - Objective: Process **1,000 L** while keeping chemical and energy usage balanced.
2. **Level 2 — Surge Sector**
   - Introduces **shifting stage geometry** (three hydraulic bulkheads cycling in alternating Group A / Group B phases with warning telegraphs), **Toxic Sludge** & **Electric Arc** hazards, and a **95-second countdown constraint**.
   - Objective: Process **1,500 L** before the countdown expires or plant integrity fails.

## Controls

| Action | Keys |
| :--- | :--- |
| Move Operator | `W` `A` `S` `D` or Arrow Keys |
| Sprint | Hold `Shift` (uses Energy) |
| Interact with Nearest Station | `E` or `Space` |
| Adjust Chemical Dose | `1` (down) / `2` (up) |
| Adjust Energy Load | `Q` (down) / `Z` (up) |
| Pause / Resume | `P` or `Esc` |
| Toggle Procedural Audio | `M` |
| Restart Level | `R` (or top-bar **Restart** button) |
| Confirm / Advance Screen | `Enter` or click canvas buttons |

## Project Structure

```text
waterPlant/
├── index.html               # Single-screen HTML5 canvas layout and toolbar controls
├── package.json             # Test script configuration (Node ES modules)
├── css/
│   └── styles.css           # Responsive viewport and industrial-aqua theme
├── js/
│   ├── main.js              # Browser bootstrap, UI buttons, and requestAnimationFrame loop
│   ├── game.js              # Core engine orchestration and step/render API
│   ├── config.js            # Canvas dimensions, dosing/energy tables, scoring, palette
│   ├── state.js             # Game state factory, level hydration, and HUD snapshot
│   ├── collision.js         # 2D circle/rect collision detection and wall resolution
│   ├── levels.js            # Level 1 & Level 2 maps and shifting bulkhead engine
│   ├── input.js             # Keyboard movement and one-shot action input controller
│   ├── player.js            # Operator sprite physics, sprint, knockback, station range
│   ├── waterSystem.js       # Water parcel flow, turbidity waves, purity & sludge scoring
│   ├── balanceSystem.js     # Chemical/energy reserve math, brownout & overdose detection
│   ├── entities.js          # Station interactions, resource pickups, and hazard sprites
│   ├── particles.js         # Particle bursts and floating status/score text
│   ├── audio.js             # Zero-dependency procedural Web Audio synthesizer
│   ├── screens.js           # Win/lose evaluation and overlay button hitboxes
│   ├── rendererWorld.js     # Floor grid, animated pipe flow, basins, and shifting gates
│   ├── rendererEntities.js  # Operator, stations, water droplets, pickups, and hazards
│   ├── rendererHud.js       # Top HUD meters, countdown timer, and bottom status bar
│   └── rendererScreens.js   # Title, Pause, Level Clear, Victory, and Game Over modals
└── tests/
    ├── simulation.test.js   # Collision, level shifting, balance, and full-run tests
    └── e2e.test.js          # End-to-end canvas render, overlay click, and module checks
```

## Running Locally

Because the game uses standard ES modules (`<script type="module">`), serve the folder over HTTP:

```bash
python -m http.server 8080
# or
npx serve .
```

Then open `http://localhost:8080` in a modern browser.

## Running Tests

Requires **Node.js 20+** (tested on Node v24):

```bash
npm test
```
