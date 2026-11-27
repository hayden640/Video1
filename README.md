# The Head Start: 3D pipeline

- `blender/`: Lantern Night world scene, built procedurally in Blender (Cycles) with a motion-captured walk. Uses your GPU automatically.
- `remotion/`: React/Three.js video toolkit: exploded views, technical-drawing callouts, cutaway teardowns, style frames.

## Render the world test (Blender)
Windows: double-click `blender\render.bat`, or run `render.bat "C:\Program Files\Blender Foundation\Blender 4.x\blender.exe"`.
Mac/Linux: `./blender/render.sh /path/to/blender`

Quick single frame: `blender -b -P blender/scene.py -- 120 renders/test_#.png 64 1920 1080`

Assets in `blender/assets/`: `Soldier.glb` is a stand-in test character (Mixamo rig, from the three.js examples) for checking motion only. Don't publish it. `night.hdr` is a CC0 Poly Haven sky.
Drop Megascans / Mixamo / Meshy files into `blender/assets/` and they can be wired into `scene.py`.

## Remotion toolkit
`cd remotion && npm install && npm run studio`
