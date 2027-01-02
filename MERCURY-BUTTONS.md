# Liquid Mercury Button System — architecture notes

`src/mercury-buttons.js` · demo at `/mercury-demo.html` · app wiring in `src/mercury-mount.js`

Every button is a blob of liquid mercury rendered as a **procedural 2D signed
distance field** in one WebGL2 fragment shader. No meshes, no sprites, no CSS
filter tricks. One shared GL context renders each button into a tile; each
button blits its tile onto a small 2D canvas centered inside the real
`<button>` (the canvas is 1.7× the icon so pops and cuts have room).

## SDF pipeline

- **Analytic presets** (in-shader): `plus`, `bars`, `broadcast`, `bubble`,
  `ring`, `blobs` — capsules/arcs/round-boxes blended with smooth-min so
  junctions read as pooled liquid.
- **Raster → SDF** for everything else: any `svgPath` (fill, or stroked via
  `strokeWidth`), any `svgEl`, any `imageEl` is rasterized to an alpha mask,
  its outline taken where the mask crosses its half, the distance to that
  outline found for every texel (exact euclidean, two-pass), and uploaded as a
  texture of half floats storing `0.5 + d/(2·SPREAD)`. See "Sharp at any size".
  `squiggle` is a preset routed through this pipeline on purpose — proof that
  new icons need zero shader changes. Textures upload with
  `UNPACK_FLIP_Y_WEBGL` (canvas rows are top-first, GL's bottom-first).

## Shading (pseudo-3D chrome)

Dome height `h = √(clamp(−d/0.30))`; normals via screen-space derivatives of
the *composed* field (so cuts, droplets, and warps all shade correctly) chained
through dh/dd. Environment = procedural studio: dark floor → hot horizon band
(`exp` lobe at ry≈0.03) → calm sky, Fresnel-weighted. Twin tight speculars
(key upper-left ^34, fill lower-right ^46). Meniscus = near-black mix over the
last 0.085 SDF units before the edge. Anisotropic streaks ride the local flow
direction; sparse hash speckle drifts with it. `fwidth`-smoothstep AA.

## Sharp at any size (30 Dec 2026)

The shine is read from how fast the distance to the outline changes, so any
error in that distance is seen as grit in the metal. Four things keep it clean;
the shape, the light and the movement are not touched by any of them.

- **The outline is found between texels**, from the drawing's own smoothed edge,
  and only where it crosses its half. Within 0.03 texel of the truth on shapes
  whose distance is known (`test/mercury.test.mjs`). Counting every
  half-transparent texel as edge put it out by up to a texel and a half.
- **The field is half floats** (R16F), not 256 steps: steps in a slope are bands.
- **The slope is read from the field**, at each point, not from the four screen
  pixels beside it. (The long rings read it too, each pixel from its own side:
  the next section.)
- **A mark lands on whole pixels** (`onPixels`) and has all of them in every
  tier (`markScale`); a ring keeps its tier's cap, all but the frame round the
  room (`cfg.fine`, the next section).

`cfg.soft` rounds an outline first, for a drawing shown larger than it is baked
(the intro's). A stroke needs about three CSS pixels to show its light: draw a
small glyph bold rather than ask the pour to fatten it.

## The long rings, and a frame's crossbars (2 Jan 2027)

A ring (`frame`, `line`, `railedge`) is a roof: two sides that lean away from
one another and meet along the band's middle, the crest.

- **Each pixel reads the slope of its own side.** Along each axis the steeper
  of the two halves of what was read is the half that did not cross the crest,
  and gives the direction; how much of the whole read lay on this side
  (`ownSide`) says how much of the other side's light the pixel takes, so the
  crest is one soft turn. The screen's slope, read once for four pixels, was a
  dotted line round every corner and a dark line down any straight run whose
  crest fell between two pixels (one pixel to a CSS pixel; a zoomed page).
- **No rim it cannot hold.** A band's dark meniscus is thinner than a pixel and
  a half and took half of every edge's soft ramp, which was the stair steps. A
  band that thin draws none.
- **`cfg.tilt`** is a band's lean, fixed. Without it a ring leans by twice its
  canvas's width in units, so the same band shines differently round a wide box
  and a narrow one, and the room's frame changed with the window. It names 64:
  its level runs are one bright line with a faint shade along the lower half.
- **`cfg.fine`**: the screen's own pixels in every tier (`ringScale`), drawn in
  strips. Only the frame round the room asks: it is the one ring as large as
  the window, and in the smooth tier and on touch it was drawn at 1.5 a CSS
  pixel and stretched. Every other ring keeps its cap: the screen's pixels for
  all of them would cost the smooth tier 1.8 times every ring canvas's memory
  and a phone four times.
- **A crossbar** (`handle.bar(el)`; `liquid.bar(el)` for the room's frame; four
  at most). The frame's field is its ring joined to a capsule for each bar by
  `pour`, a cubic smooth union 14 px wide, and cut at the frame's outer edge so
  nothing swells behind the join. One field and one shine: a T is a fillet, not
  two outlines laid against each other. kode's divider under its top band is
  one (`code-view.js`); where there is no frame to take it, it keeps its own
  line. `frameField` is the same distance in JS, for the pointer and the tests.
  A bar ends where its element's box does, unless it asked to `reach`: then it
  runs from one side of the frame to the other whatever its box does. kode's
  asks, because a rail that folds or opens puts the pane at its new place at
  once and the frame slides to it over 0.42 s, and a line that ended with the
  pane hung in the air for that moment.
- **A crossbar lies over the whole room**, since it is drawn in the frame's
  canvas. So kode takes its line back into its own ring, inside the pane, while
  something of its own lies across it (the finder, a picture opened large, its
  question, a window carried over the toolbar), and hands it to the frame again
  when that is gone: `lineCovered` asks the page what is on top at eleven
  points along the line. What hangs on `document.body` is above the frame
  already.
- **The strips** (`layStrips`). A fine frame is drawn and copied only where its
  metal can be: a square at each corner, a strip along each side and each
  crossbar, in pieces of at most 1024 by 256. The viewport is the whole
  picture's, moved so that a piece falls on its slot. On a 2x screen the room's
  frame is 0.48 million pixels of 3.74. Its canvas is wiped whole only when the
  strips are laid anew (the box changed; a bar came, went or moved).

## Motion

All the feel knobs live in the `TUNING` block at the top of
`mercury-buttons.js`: `FLOW_AMP` (waviness), `HOVER_BLOB` (hover morph
strength), `SWEEP_MS` + `SWEEP_ANGLE` (shine sweep speed and reflection
angle). Per-button, `cfg.flowSpeed` scales the breathing up and
`cfg.viscosity` stiffens it (used to protect small-featured glyphs like the
camera). `cfg.thicken` fattens raster-pipeline strokes before the bake.

- **Silhouette breathing**: two-layer fbm domain warp — a big slow blob (the
  body sloshing, p·0.85) + a small fast shimmer (the skin, p·2.3) — amplitude
  `FLOW_AMP · flowSpeed / viscosity`, per-button seeds, incommensurate time
  tracks: never loops.
- **Hover morph**: hover multiplies the breathing, weighted by a gaussian
  around the cursor — surface tension gathering where the finger is.
- **Shine**: a faint angled sheen drifts across the dome continuously; on
  hover-enter one crisp sweep crosses the face (eased, ~700 ms).
- **Interior drift**: a second, slower fbm field (0.13/0.11) tilts the shading
  normal only, crawling reflections across a calm silhouette.

## Interaction

- **Blade (hover)**: last 24 pointer positions with ages → capsule segments,
  smooth-subtracted (`smax`, k=0.05) with width `0.085·heal`. Conservation of
  volume: a gaussian bulge (`0.028`) hugs both cut edges; a `sin`-driven
  rebound rides the seal. Heal = 750 ms (spec range 600–900), ease-out;
  overlapping cuts compose because each subtracts sequentially.
- **Click**: pointerdown → clump (150 ms spring toward a rounder blob, 12%
  overshoot). Release → **pop**: 10–18 droplets with radial velocity, light
  damping + gravity, while the core erodes out in ~70 ms. The button's native
  `click` fires on that same pointerup — the action lands at the pop frame.
  Reform ≈ 700 ms: a ramping homeward pull + smooth-min metaball merge, then a
  settle wobble (420 ms decay). Droplet physics runs whenever droplets exist,
  independent of state, so re-clicking or hovering mid-reform stays sane.
- **Focus**: `:focus-visible` eases `uFocus`; a glint travels the silhouette
  rim (no outline rectangle). Enter/Space runs clump→pop (the native action
  fires at keydown — ~110 ms before the visual pop; pointer input is exact).
- **Reduced motion**: time collapses to a per-seed beauty frame with a 3%
  shimmer; press/release becomes an opacity dip; the action fires instantly.

## Performance

A mark is drawn at the screen's own pixels, a small one with two samples a
pixel each way (`markScale`). The budget discipline, in order:

- **Idle lane**: buttons with no hover/trail/droplets/press/focus render at
  20 fps, staggered across frames (the FLOW_SPEED 0.3 ambient clock makes
  this invisible); anything being touched runs full rate.
- **Zero-cost idle loops**: `uTrailN`/`uDropN` counts let the blade and
  droplet loops break immediately when empty.
- **No per-frame layout reads**: button rects are cached and refreshed every
  8th frame (pointermove and the frame loop both read the cache);
  `matchMedia` is one shared MediaQueryList; `:focus-visible` matching is
  gated behind an `activeElement` identity check.
- **Scissored clears** — each button clears only its own tile of the wide
  shared canvas.
- **Octaves**: 2 by default (the 3rd is fine detail the smooth look doesn't
  want); a rolling 90-frame CPU average above 8 ms degrades further to 1.

## Timing constants (top of mercury-buttons.js)

`HEAL_MS 750 · CLUMP_MS 150 · REFORM_MS 700 · TRAIL_N 24 · DROP_N 18 ·
EXTENT 1.7 · TILE 176 · BAKE_H 512 · FINE 2`

## Testing

Load the demo page (`mercury-demo.html`) with `?merctest` and the module exposes
`window.__mercStep(ms)` — a deterministic clock that advances the simulation
and renders one frame synchronously (never falling behind real time). Hidden
tabs throttle rAF and timers to nothing, so automated verification steps the
clock by hand: sweep synthetic pointermoves, `__mercStep(16)`, read pixels.

## API

```js
import { mount } from './src/mercury-buttons.js';
const handle = mount(buttonEl, { shape: 'bubble', size: 76, seed: 3 });
// → { destroy() } , or null when WebGL2 is unavailable (keep your fallback)
```

React wrapper (if ever needed): call `mount` in an effect, return
`handle.destroy` as the cleanup — the module is framework-agnostic on purpose.
