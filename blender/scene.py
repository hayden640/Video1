"""
Lantern Night world test, built procedurally in Blender (Cycles).
Usage (from this folder):
  blender -b -P scene.py -- <frame | start:end> <out pattern with #> [samples] [width] [height]
  e.g. blender -b -P scene.py -- 0:240 renders/f_#.png 128 1920 1080
Assembly-free: every building, car, prop and material is generated here.
Swap in Megascans / AI-generated GLBs by importing them where marked.
"""
import math, os, random, sys
import bpy
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
HERE = os.path.dirname(os.path.abspath(__file__))
from mathutils import Vector

ARG = ARGS[0] if len(ARGS) > 0 else '120'
FRAMES = list(range(int(ARG.split(':')[0]), int(ARG.split(':')[1]))) if ':' in ARG else [int(ARG)]
FRAME = FRAMES[0]
OUT = os.path.join(HERE, ARGS[1]) if len(ARGS) > 1 else os.path.join(HERE, 'renders', 'f_#.png')
SAMPLES = int(ARGS[2]) if len(ARGS) > 2 else 64
W = int(ARGS[3]) if len(ARGS) > 3 else 1920
H = int(ARGS[4]) if len(ARGS) > 4 else 1080
TOTAL = 240
ASSETS = os.path.join(HERE, 'assets')

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
R = random.Random(7)

# ---------- helpers ----------
def T(x, z):
    """layout coords from the three.js scene (x right, z toward camera) → Blender (x, y)."""
    return (x, -z)

def link(obj):
    bpy.context.collection.objects.link(obj)
    return obj

def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return m, nt, out

def principled(nt, **kw):
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    for k, v in kw.items():
        p.inputs[k].default_value = v
    return p

def noise(nt, scale, detail=8, rough=0.6, vec=None):
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = rough
    if vec is not None:
        nt.links.new(vec, n.inputs['Vector'])
    return n

def ramp(nt, inp, stops):
    r = nt.nodes.new('ShaderNodeValToRGB')
    el = r.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], stops[0][1]
    el[1].position, el[1].color = stops[-1][0], stops[-1][1]
    for pos, col in stops[1:-1]:
        e = el.new(pos)
        e.color = col
    nt.links.new(inp, r.inputs['Fac'])
    return r

def rgba(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*c, 1)

def bump(nt, height, strength=0.4, dist=0.05):
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = strength
    b.inputs['Distance'].default_value = dist
    nt.links.new(height, b.inputs['Height'])
    return b

# ---------- materials ----------
def mat_ground():
    m, nt, out = node_mat('Ground')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    absy = nt.nodes.new('ShaderNodeMath'); absy.operation = 'ABSOLUTE'
    nt.links.new(sep.outputs['Y'], absy.inputs[0])
    road = nt.nodes.new('ShaderNodeMapRange')
    road.inputs['From Min'].default_value = 3.6; road.inputs['From Max'].default_value = 4.6
    road.inputs['To Min'].default_value = 0; road.inputs['To Max'].default_value = 1
    nt.links.new(absy.outputs[0], road.inputs['Value'])
    n1 = noise(nt, 3, 10, 0.65, tc.outputs['Object'])
    n2 = noise(nt, 0.4, 4, 0.5, tc.outputs['Object'])
    asphalt = ramp(nt, n1.outputs['Fac'], [(0.3, rgba('#1c1b1a')), (0.7, rgba('#3a3835'))])
    dirt = ramp(nt, n1.outputs['Fac'], [(0.3, rgba('#2a241e')), (0.7, rgba('#4a4036'))])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(road.outputs['Result'], mix.inputs['Factor'])
    nt.links.new(asphalt.outputs['Color'], mix.inputs[6]); nt.links.new(dirt.outputs['Color'], mix.inputs[7])
    # cracks
    vor = nt.nodes.new('ShaderNodeTexVoronoi'); vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 1.6
    dn = noise(nt, 1.2, 4, 0.5, tc.outputs['Object'])
    vadd = nt.nodes.new('ShaderNodeVectorMath'); vadd.operation = 'ADD'
    nt.links.new(tc.outputs['Object'], vadd.inputs[0]); nt.links.new(dn.outputs['Color'], vadd.inputs[1])
    nt.links.new(vadd.outputs[0], vor.inputs['Vector'])
    crack = ramp(nt, vor.outputs['Distance'], [(0.0, (0.25, 0.25, 0.25, 1)), (0.012, (1, 1, 1, 1))])
    darken = nt.nodes.new('ShaderNodeMix'); darken.data_type = 'RGBA'; darken.blend_type = 'MULTIPLY'
    darken.inputs['Factor'].default_value = 1
    nt.links.new(mix.outputs[2], darken.inputs[6]); nt.links.new(crack.outputs['Color'], darken.inputs[7])
    # puddles: glossy where large noise is low
    pud = ramp(nt, n2.outputs['Fac'], [(0.36, (0, 0, 0, 1)), (0.40, (1, 1, 1, 1))])
    rough = nt.nodes.new('ShaderNodeMapRange')
    rough.inputs['To Min'].default_value = 0.04; rough.inputs['To Max'].default_value = 0.92
    nt.links.new(pud.outputs['Color'], rough.inputs['Value'])
    p = principled(nt)
    nt.links.new(darken.outputs[2], p.inputs['Base Color'])
    nt.links.new(rough.outputs['Result'], p.inputs['Roughness'])
    hgt = nt.nodes.new('ShaderNodeMath'); hgt.operation = 'MULTIPLY'
    nt.links.new(n1.outputs['Fac'], hgt.inputs[0]); nt.links.new(pud.outputs['Color'], hgt.inputs[1])
    b = bump(nt, hgt.outputs[0], 0.5, 0.03)
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    nt.links.new(p.outputs[0], out.inputs[0])
    return m

def mat_concrete(base='#6f6a64', windows=True, seed=0):
    m, nt, out = node_mat('Concrete')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = noise(nt, 2.5 + seed * 0.3, 12, 0.65, tc.outputs['Object'])
    # vertical grime streaks
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (4, 4, 0.25)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    streak = noise(nt, 3, 4, 0.5, mp.outputs['Vector'])
    col = ramp(nt, n.outputs['Fac'], [(0.35, rgba('#3d3a37')), (0.6, rgba(base)), (0.8, rgba('#8d877f'))])
    grime = nt.nodes.new('ShaderNodeMix'); grime.data_type = 'RGBA'; grime.blend_type = 'MULTIPLY'
    gr = ramp(nt, streak.outputs['Fac'], [(0.4, (0.45, 0.43, 0.4, 1)), (0.65, (1, 1, 1, 1))])
    grime.inputs['Factor'].default_value = 1
    nt.links.new(col.outputs['Color'], grime.inputs[6]); nt.links.new(gr.outputs['Color'], grime.inputs[7])
    p = principled(nt, Roughness=0.95)
    final = grime.outputs[2]
    if windows:
        # window grid on axis-aligned faces: brick texture on (x+y, z)
        sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
        add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'
        nt.links.new(sep.outputs['X'], add.inputs[0]); nt.links.new(sep.outputs['Y'], add.inputs[1])
        cmb = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(add.outputs[0], cmb.inputs['X']); nt.links.new(sep.outputs['Z'], cmb.inputs['Y'])
        br = nt.nodes.new('ShaderNodeTexBrick')
        br.offset = 0; br.squash = 1
        br.inputs['Scale'].default_value = 0.42
        br.inputs['Mortar Size'].default_value = 0.42
        br.inputs['Brick Width'].default_value = 1.0; br.inputs['Row Height'].default_value = 0.68
        br.inputs['Color1'].default_value = (0.02, 0.022, 0.025, 1); br.inputs['Color2'].default_value = (0.0, 0.0, 0.0, 1)
        br.inputs['Mortar'].default_value = (1, 1, 1, 1)
        nt.links.new(cmb.outputs[0], br.inputs['Vector'])
        win = nt.nodes.new('ShaderNodeMath'); win.operation = 'SUBTRACT'
        win.inputs[0].default_value = 1
        nt.links.new(br.outputs['Fac'], win.inputs[1])
        wm = nt.nodes.new('ShaderNodeMix'); wm.data_type = 'RGBA'
        nt.links.new(win.outputs[0], wm.inputs['Factor'])
        nt.links.new(grime.outputs[2], wm.inputs[6]); nt.links.new(br.outputs['Color'], wm.inputs[7])
        final = wm.outputs[2]
        rgh = nt.nodes.new('ShaderNodeMapRange')
        rgh.inputs['To Min'].default_value = 0.95; rgh.inputs['To Max'].default_value = 0.15
        nt.links.new(win.outputs[0], rgh.inputs['Value']); nt.links.new(rgh.outputs['Result'], p.inputs['Roughness'])
    nt.links.new(final, p.inputs['Base Color'])
    b = bump(nt, n.outputs['Fac'], 0.6, 0.05)
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    nt.links.new(p.outputs[0], out.inputs[0])
    return m

def mat_rusty(paint='#55606a', rust_amt=0.5):
    m, nt, out = node_mat('Rusty')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = noise(nt, 4, 12, 0.7, tc.outputs['Object'])
    mask = ramp(nt, n.outputs['Fac'], [(0.62 - rust_amt * 0.3, (0, 0, 0, 1)), (0.66 - rust_amt * 0.3, (1, 1, 1, 1))])
    rust = ramp(nt, noise(nt, 18, 6, 0.6, tc.outputs['Object']).outputs['Fac'], [(0.3, rgba('#3b1a0c')), (0.7, rgba('#7a3a1a'))])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(mask.outputs['Color'], mix.inputs['Factor'])
    mix.inputs[6].default_value = rgba(paint)
    nt.links.new(rust.outputs['Color'], mix.inputs[7])
    p = principled(nt)
    nt.links.new(mix.outputs[2], p.inputs['Base Color'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.35; mr.inputs['To Max'].default_value = 0.95
    nt.links.new(mask.outputs['Color'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], p.inputs['Roughness'])
    mt = nt.nodes.new('ShaderNodeMapRange'); mt.inputs['To Min'].default_value = 0.6; mt.inputs['To Max'].default_value = 0.0
    nt.links.new(mask.outputs['Color'], mt.inputs['Value']); nt.links.new(mt.outputs['Result'], p.inputs['Metallic'])
    b = bump(nt, mask.outputs['Color'], 0.3, 0.01)
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    nt.links.new(p.outputs[0], out.inputs[0])
    return m

def mat_simple(col, rough=0.8, metal=0.0, name='Simple'):
    m, nt, out = node_mat(name)
    p = principled(nt, Roughness=rough, Metallic=metal)
    p.inputs['Base Color'].default_value = rgba(col)
    nt.links.new(p.outputs[0], out.inputs[0])
    return m

def mat_emit(col, strength, name='Emit', alpha=1.0):
    m, nt, out = node_mat(name)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = rgba(col); e.inputs['Strength'].default_value = strength
    if alpha < 1:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = alpha
        nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs[0])
    else:
        nt.links.new(e.outputs[0], out.inputs[0])
    return m

GROUND = mat_ground()
CONC = [mat_concrete(c, True, i) for i, c in enumerate(['#6f6a64', '#5f5b57', '#7a746c'])]
RUBBLE = mat_concrete('#6a645d', False, 5)
GLASS = mat_simple('#07090b', 0.08, 0.3, 'Glass')
TIRE = mat_simple('#0d0d0d', 0.9, 0, 'Tire')
WOOD = mat_simple('#2a211a', 0.95, 0, 'Wood')
WIRE = mat_simple('#050505', 0.6, 0, 'Wire')

# ---------- primitives ----------
def cube(loc, size, mat, bevel=0.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mb = o.modifiers.new('bev', 'BEVEL'); mb.width = bevel; mb.segments = 2
    o.data.materials.append(mat)
    return o

def rock(loc, s, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=s, location=loc)
    o = bpy.context.active_object
    o.scale = (1, 0.7 + R.random() * 0.6, 0.45 + R.random() * 0.4)
    o.rotation_euler = (R.random() * 3, R.random() * 3, R.random() * 3)
    tex = bpy.data.textures.new('rk', 'VORONOI'); tex.noise_scale = 0.35 * s + 0.1
    d = o.modifiers.new('disp', 'DISPLACE'); d.texture = tex; d.strength = 0.35 * s
    o.data.materials.append(mat)
    bpy.ops.object.shade_flat()
    return o

def cyl(loc, r, depth, mat, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o

# ---------- ground ----------
bpy.ops.mesh.primitive_plane_add(size=70)
g = bpy.context.active_object
g.data.materials.append(GROUND)
sub = g.modifiers.new('sub', 'SUBSURF'); sub.subdivision_type = 'SIMPLE'; sub.levels = sub.render_levels = 6
tx = bpy.data.textures.new('gnd', 'CLOUDS'); tx.noise_scale = 1.5
dm = g.modifiers.new('disp', 'DISPLACE'); dm.texture = tx; dm.strength = 0.06

# lane marks (faded)
LANE = mat_simple('#8a7e5c', 0.85, 0, 'Lane')
for x in range(-28, 30, 3):
    cube((x, 0, 0.005), (1.6, 0.12, 0.01), LANE, 0)

# ---------- buildings (replace with Megascans/kitbash here) ----------
def building(x3, z3, w, d, h, seed):
    r = random.Random(seed)
    x, y = T(x3, z3)
    cols = max(2, round(w / 1.6))
    cw = w / cols
    for i in range(cols):
        ch = h * (0.55 + r.random() * 0.45) - (h * 0.3 if r.random() > 0.75 else 0)
        cx = x - w / 2 + cw * (i + 0.5)
        cube((cx, y, ch / 2), (cw * 0.999, d * (0.85 + r.random() * 0.15), ch), CONC[r.randrange(3)], 0.04)
        fl = 1
        while fl * 2.7 < ch:
            if r.random() > 0.5:
                cube((cx + (r.random() - 0.5) * 0.3, y - d / 2 - 0.25, fl * 2.7), (cw * (0.6 + r.random() * 0.5), 0.7, 0.18), RUBBLE, 0.02, (r.random() * 0.15 - 0.07, 0, 0))
            fl += 1
        if r.random() > 0.35:
            for k in range(3):
                cyl((cx + (r.random() - 0.5) * cw, y + (r.random() - 0.5) * d * 0.8, ch + 0.4), 0.025, 0.9, mat_rusty('#5a3a24', 1), ((r.random() - 0.5) * 0.6, (r.random() - 0.5) * 0.6, 0), 6)
    for i in range(18):
        s = 0.15 + r.random() * 0.55
        rock((x + (r.random() - 0.5) * (w + 2), y - d / 2 - r.random() * 2.2, s * 0.3), s, RUBBLE)

building(-11, -9.5, 7, 4, 8, 1)
building(-2, -10, 6, 5, 10, 2)
building(7, -9, 8, 4, 6.5, 3)
building(16, -10, 6, 5, 9, 4)

# ---------- wrecked cars ----------
def car(x3, z3, rot, paint, tilt=0, seed=0):
    x, y = T(x3, z3)
    body = mat_rusty(paint, 0.55)
    par = bpy.data.objects.new('car', None); link(par)
    par.location = (x, y, 0); par.rotation_euler = (tilt, 0, -rot)
    parts = []
    b = cube((0, 0, 0.62), (4.2, 1.85, 0.72), body, 0.18); parts.append(b)
    c = cube((-0.2, 0, 1.25), (2.2, 1.62, 0.66), body, 0.22); parts.append(c)
    gw = cube((-0.2, 0, 1.27), (1.95, 1.66, 0.4), GLASS, 0.05); parts.append(gw)
    for i, (wx, wy) in enumerate([(1.35, 0.9), (-1.35, 0.9), (1.35, -0.9), (-1.35, -0.9)]):
        if i == 3 and seed % 2:
            continue
        parts.append(cyl((wx, wy, 0.36), 0.37, 0.26, TIRE, (math.pi / 2, 0, 0)))
    for o in parts:
        sm = o.modifiers.new('sub', 'SUBSURF'); sm.levels = sm.render_levels = 1
        o.parent = par
    return par

car(-3.6, -1.4, 0.25, '#4f5a63', 0, 1)
car(2.5, 6.5, -0.6, '#5e4a3c', 0.06, 2)
car(11, -1, 2.9, '#46503f', 0, 3)
car(-12, 1.4, 1.2, '#6a665c', -0.15, 4)

# ---------- poles + sagging wires ----------
poles = []
for x3, lean in [(-14, 0.05), (-4, -0.12), (6, 0.02), (16, 0.25)]:
    x, y = T(x3, -4.2)
    p = cyl((x, y, 3.2), 0.12, 6.4, WOOD, (0, -lean, 0), 10)
    cube((x - 6 * math.sin(lean) * 0.5, y, 6.0), (0.12, 1.8, 0.12), WOOD, 0.01)
    poles.append(Vector((x + 6 * math.sin(-lean), y, 6.0)))
for a, b in zip(poles[:-1], poles[1:]):
    cu = bpy.data.curves.new('wire', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.012
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
    mid = (a + b) / 2; mid.z -= 1.2
    for pt, co in zip(sp.bezier_points, [a, mid, b]):
        pt.co = co; pt.handle_left_type = pt.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new('wire', cu); link(ob); ob.data.materials.append(WIRE)

# ---------- dead trees ----------
for i in range(7):
    x3 = R.uniform(-17, 17); z3 = R.choice([-1, 1]) * R.uniform(6, 14)
    if z3 > 0 and abs(x3 - 4) < 6:
        continue
    x, y = T(x3, z3); h = R.uniform(3, 5.5)
    cyl((x, y, h / 2), 0.16, h, WOOD, (0, 0, 0), 8)
    for k in range(5):
        cyl((x, y, h * (0.55 + k * 0.08)), 0.04, 1.6, WOOD, (R.uniform(0.5, 1.1), 0, R.uniform(0, 6.28)), 6)

# ---------- burning barrel ----------
bx, by = T(-1.6, 3.2)
cyl((bx, by, 0.5), 0.32, 1.0, mat_rusty('#3a2a20', 0.9), verts=24)
FIRE = mat_emit('#ff8a2a', 18, 'Fire')
flick = 0.8 + 0.2 * math.sin(FRAME * 0.9) * math.sin(FRAME * 0.37 + 1)
for k in range(5):
    bpy.ops.mesh.primitive_cone_add(radius1=0.14, depth=0.5 + k * 0.08, location=(bx + R.uniform(-0.12, 0.12), by + R.uniform(-0.12, 0.12), 1.2))
    bpy.context.active_object.data.materials.append(FIRE)
bpy.ops.object.light_add(type='POINT', location=(bx, by, 1.6))
FIRE_LIGHT = bpy.context.active_object.data; fl = FIRE_LIGHT; fl.energy = 900 * flick; fl.color = (1.0, 0.45, 0.15); fl.shadow_soft_size = 0.25

# ---------- water waypoint (quest marker) ----------
wx, wy = T(-7, -7.6)
cr = mat_simple('#0c1a24', 0.05, 0.0, 'Creek')
bpy.ops.mesh.primitive_plane_add(size=1, location=(-9, 9, 0.02), rotation=(0, 0, -0.5))
cp = bpy.context.active_object; cp.scale = (15, 1.3, 1); cp.data.materials.append(cr)
cyl((wx, wy, 4), 0.35, 8, mat_emit('#7fd6ff', 1.5, 'Beam', 0.25), verts=32)
bpy.ops.mesh.primitive_torus_add(major_radius=0.9, minor_radius=0.04, location=(wx, wy, 0.06))
bpy.context.active_object.data.materials.append(mat_emit('#9fe2ff', 6, 'Ring'))
bpy.ops.object.light_add(type='POINT', location=(wx, wy, 0.8))
wl = bpy.context.active_object.data; wl.energy = 120; wl.color = (0.5, 0.85, 1.0)

# ---------- character ----------
bpy.ops.import_scene.gltf(filepath=f'{ASSETS}/Soldier.glb')
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
walk = bpy.data.actions['Walk']
arm.animation_data_create(); arm.animation_data.action = walk
f0, f1 = walk.frame_range
cycle = f1 - f0
A3, B3 = (8, 2.5), (-0.5, -4.8)
A = Vector((*T(*A3), 0)); B = Vector((*T(*B3), 0))
d = (B - A).normalized()
arm.rotation_euler = (arm.rotation_euler.x, 0, math.atan2(d.x, -d.y))
BRASS = mat_simple('#b88a3e', 0.35, 0.9, 'Brass')
lan = bpy.data.objects.new('lantern', None); link(lan)
for o in [cyl((0, 0, 0.09), 0.07, 0.03, BRASS), cyl((0, 0, 0), 0.05, 0.12, mat_emit('#ffcc88', 25, 'LanternGlass')), cyl((0, 0, -0.07), 0.068, 0.025, BRASS)]:
    o.parent = lan
bpy.ops.object.light_add(type='POINT', location=(0, 0, 0))
ll_obj = bpy.context.active_object; ll_obj.parent = lan
ll = ll_obj.data; ll.energy = 320; ll.color = (1.0, 0.62, 0.28); ll.shadow_soft_size = 0.04
cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 38
cam = bpy.data.objects.new('cam', cam_d); link(cam); scn.camera = cam
tgt = bpy.data.objects.new('tgt', None); link(tgt)
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
STRIDE = 1.45  # metres per walk cycle (tuned to this clip)

def update(frame):
    t = 0.5 - 0.5 * math.cos(math.pi * frame / (TOTAL - 1))
    pos = A.lerp(B, t)
    dist = (B - A).length * t
    scn.frame_set(int(f0 + (dist / STRIDE * cycle) % cycle))
    arm.location = pos
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ae = arm.evaluated_get(dg)
    hw = ae.matrix_world @ ae.pose.bones['mixamorig:RightHand'].head
    lan.location = hw + Vector((0, 0, -0.22))
    FIRE_LIGHT.energy = 900 * (0.8 + 0.2 * math.sin(frame * 0.9) * math.sin(frame * 0.37 + 1))
    cam.location = pos + Vector((7.2 - t * 1.2, -9.0, 8.2 - t * 0.8))
    tgt.location = pos + Vector((-0.6, 0.6, 0.7))
# ---------- night sky + moon ----------
world = bpy.data.worlds.new('Night'); scn.world = world; world.use_nodes = True
wn = world.node_tree; bg = wn.nodes['Background']
env = wn.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(f'{ASSETS}/night.hdr')
wn.links.new(env.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.6
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), math.radians(10), math.radians(150)))
moon = bpy.context.active_object.data; moon.energy = 1.4; moon.color = (0.62, 0.72, 1.0); moon.angle = math.radians(1.5)

# ---------- atmosphere: thin volumetric haze ----------
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 6))
vol = bpy.context.active_object; vol.scale = (60, 60, 12)
vm, vnt, vout = node_mat('Haze')
pv = vnt.nodes.new('ShaderNodeVolumePrincipled')
pv.inputs['Density'].default_value = 0.018
pv.inputs['Color'].default_value = (0.55, 0.62, 0.8, 1)
pv.inputs['Anisotropy'].default_value = 0.35
vnt.links.new(pv.outputs[0], vout.inputs['Volume'])
vol.data.materials.append(vm)

# ---------- render settings ----------
scn.render.engine = 'CYCLES'
# use the GPU when there is one (NVIDIA OptiX/CUDA, AMD HIP, Apple Metal, Intel oneAPI)
scn.cycles.device = 'CPU'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try:
            prefs.compute_device_type = backend
        except TypeError:
            continue
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == backend]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == backend
            scn.cycles.device = 'GPU'
            print('Rendering on GPU via', backend, [d.name for d in gpus], flush=True)
            break
except Exception as e:
    print('GPU setup skipped:', e)
if scn.cycles.device == 'CPU':
    print('Rendering on CPU', flush=True)
scn.cycles.samples = SAMPLES
scn.cycles.use_denoising = True
scn.cycles.max_bounces = 4
scn.cycles.volume_bounces = 0
scn.cycles.volume_step_rate = 4
scn.view_settings.view_transform = 'AgX'
scn.view_settings.look = 'AgX - Medium High Contrast'
scn.view_settings.exposure = 1.1
scn.render.resolution_x, scn.render.resolution_y = W, H
scn.render.image_settings.file_format = 'PNG'
scn.render.use_persistent_data = True
for fr in FRAMES:
    update(fr)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    scn.render.filepath = OUT.replace('#', f'{fr:04d}')
    bpy.ops.render.render(write_still=True)
    print('rendered', fr, flush=True)
