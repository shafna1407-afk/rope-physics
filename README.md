# TETHER — Rope Physics Puzzle (G0404)

A 2D physics-based puzzle/action game built around rope attachment, adjustable rope length, pendulum momentum, moving anchors, object weight/pulling, and multi-rope interactions across 7 progressively challenging levels.

## How to Play

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox), or serve the folder over a local static server.

### Controls

- **Move / Pump Swing:** `A` / `D` or `ArrowLeft` / `ArrowRight`
- **Small Hop:** `F`
- **Attach / Toggle Anchor or Crate:** `Left-Click` on highlighted target, or `E` for nearest target in range
- **Adjust Rope Length:** `W` / `S`, `ArrowUp` / `ArrowDown`, or `Mouse Wheel` (`Shift` adjusts all attached ropes)
- **Detach Rope:** `Space`, `Q`, or `Right-Click` (`C` detaches all ropes)
- **Select Active Rope (Levels 6–7):** `1`, `2`, `3` or click the rope slot pill in the HUD
- **Restart / Pause / Mute:** `R` (Restart), `Esc` / `P` (Pause), `M` (Mute audio)

## Levels

1. **First Anchor** *(Easy)* — Learn basic rope attachment, swinging, and detachment.
2. **Length Control** *(Easy+)* — Lengthen and shorten your rope to pass under and over barriers.
3. **Swing & Momentum** *(Medium)* — Chain multiple anchors through narrow obstacle windows using pendulum momentum.
4. **Moving Anchors** *(Medium+)* — Time attachments to oscillating anchors and moving platforms.
5. **Heavy Objects** *(Hard)* — Tether and haul light (`0.65t`) and heavy (`2.2t`) crates onto pressure pads using gravity and positioning.
6. **Multiple Ropes** *(Hard+)* — Hold up to 3 simultaneous ropes to air-lift a crate across a chasm and stabilize dual-tether swings.
7. **Master Rope Challenge** *(Very Hard)* — Combines all mechanics with moving platforms, heavy hoisting, timing gates, and a 3-integrity limit.

## Architecture

- `index.html` & `css/style.css` — Canvas host, HUD, and all menu/modal screens
- `js/math.js` & `js/config.js` — Vector math, circle-AABB overlap, physics tuning, and 7 visual themes
- `js/physics.js` — Semi-implicit Euler integration, sub-stepped collisions, surface friction, and mass-weighted responses
- `js/rope.js` — Rope constraint solver, tension calculation, overstretch snapping, and Verlet visual chain
- `js/anchor.js` — Fixed/moving anchors and range/hover targeting
- `js/entities.js` — Platforms, gates, light/heavy crates, pressure plates, hazards, goal portal, and particles
- `js/levels.js` — All 7 handcrafted level definitions
- `js/audio.js` — Web Audio API procedural sound effects
- `js/storage.js` — `localStorage` progression unlock and best-time persistence
- `js/ui.js` & `js/game.js` — Complete state machine, camera tracking, HUD updates, and game loop
