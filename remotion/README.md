# tech-anim — 3D technical animation toolkit (Remotion + Three.js)

React-based video pipeline for exploded views, blueprint line work, callouts, and section cuts.
Every frame is a pure function of the frame number, so renders are deterministic and edits are just code.

## Setup
```bash
npm install
npm run studio      # live preview + timeline scrubbing at http://localhost:3000
npm run render      # → out/gearbox.mp4 (1920×1080, 30 fps, H.264)
npx remotion render GearboxVertical out/vertical.mp4   # 1080×1920 for Reels/Shorts
```
Needs Node 18+. Remotion downloads its own headless Chrome on first render.
No GPU (servers/CI)? add `--gl=swangle`.

## What's in the box
| File | What it does |
|---|---|
| `src/scenes/Gearbox.tsx` | Demo film: draw-in → orbit → explode → numbered callouts → material pass → collapse → quarter-section cut |
| `src/scenes/gearboxParts.ts` | **The assembly definition** — geometry, assembled/exploded heights, part numbers, specs. Swap this to animate a different product |
| `src/lib/timeline.ts` | All timings (`T`) and the camera path. Re-time the whole film here |
| `src/components/Part.tsx` | Renders any geometry as blueprint edges + shaded solid, cross-fades between them, highlight, section-colour cut faces |
| `src/components/Overlay.tsx` | 2D drafting layer: leader-line callouts that track 3D parts, Ø dimension, step captions, title block |
| `src/components/Backdrop.tsx` | Blueprint grid paper → studio grey |
| `src/lib/gears.ts` | Procedural spur/ring gears, plates, shafts, bolt circles |
| `src/components/Model.tsx` + `scenes/ModelShowcase.tsx` | **Load real CAD**: drop a `.glb` in `public/models/`, every body explodes outward automatically |

## Using your own CAD
1. Export from SolidWorks / Fusion / Onshape as STEP (keep bodies separate).
2. Convert STEP → GLB (Blender with the STEP importer, FreeCAD, or CAD Exchanger). Keep one mesh per part.
3. Save to `public/models/part.glb`, open the `ModelShowcase` composition.
4. For full control (named callouts, custom explode paths), copy `Gearbox.tsx` and map each GLB child to a `PartDef`.

## Tips
- Explode distance: `EXPLODE_SCALE` in `scenes/motion.ts`.
- Camera framing: `cameraAt()` in `lib/timeline.ts` (distance, elevation, orbit speed).
- Section colour, line colour, highlight colour: `components/Part.tsx`.
- Fonts use system monospace; for a branded font add `@remotion/google-fonts`.
