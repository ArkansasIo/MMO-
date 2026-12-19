"""Lorencia: Solo Classic — world key-art prototypes (Blender 4.2.9).
Lorencia (golden tree town), Noria (fairy forest), Devias (snow).
Usage: blender -b --python make_world.py -- [lorencia|noria|devias|all]
1920x1080 Cycles, low samples + denoise + fog. Original scenes.
"""
import bpy, math, os, random, sys
from mathutils import Vector
random.seed(19)
OUT = os.path.expanduser("~/workspace/mu-online-solo-classic-redesign/world")
os.makedirs(OUT, exist_ok=True)
WHICH = sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "all"

def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for m in list(bpy.data.materials): bpy.data.materials.remove(m)
    for l in list(bpy.data.lights): bpy.data.lights.remove(l)

def mat(name, color, metallic=0.0, rough=0.6, emission=None, estr=0.0, noise=0.0, nscale=10):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    if emission:
        b.inputs["Emission Color"].default_value = (*emission, 1)
        b.inputs["Emission Strength"].default_value = estr
    if noise:
        nt = m.node_tree
        tex = nt.nodes.new("ShaderNodeTexCoord"); noi = nt.nodes.new("ShaderNodeTexNoise")
        noi.inputs["Scale"].default_value = nscale; noi.inputs["Detail"].default_value = 6
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = noise; bump.inputs["Distance"].default_value = 0.03
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.35
        ramp.color_ramp.elements[0].color = (*(c*0.55 for c in color), 1)
        ramp.color_ramp.elements[1].position = 0.75
        ramp.color_ramp.elements[1].color = (*(min(1, c*1.4) for c in color), 1)
        nt.links.new(tex.outputs["Object"], noi.inputs["Vector"])
        nt.links.new(noi.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        nt.links.new(noi.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m

def finish(o, material, bevel=0.01):
    if material and o.type == 'MESH': o.data.materials.append(material)
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    if bevel:
        mod = o.modifiers.new("Bevel", 'BEVEL'); mod.width = bevel; mod.segments = 2
        mod.limit_method = 'ANGLE'
    return o

def apply_scale(o):
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.transform_apply(scale=True); o.select_set(False); return o

def box(name, loc, scale, material, rot=(0,0,0), bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scale
    return finish(apply_scale(o), material, bevel)

def sph(name, loc, r, material, scale=(1,1,1), rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, rotation=rot, segments=20, ring_count=14)
    o = bpy.context.object; o.name = name; o.scale = scale
    return finish(apply_scale(o), material, 0)

def cone(name, loc, r1, r2, depth, material, rot=(0,0,0), scale=(1,1,1), seg=18):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scale
    return finish(apply_scale(o), material, 0.01)

def tube(name, p1, p2, r1, r2, material, seg=14):
    p1, p2 = Vector(p1), Vector(p2); d = p2-p1
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=d.length, location=(p1+p2)/2)
    o = bpy.context.object; o.name = name; o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0,0,1)).rotation_difference(d.normalized())
    return finish(o, material, 0.008)

def curve(name, pts, radii, material):
    for i in range(len(pts)-1):
        tube(name, pts[i], pts[i+1], radii[i], radii[i+1], material)
        sph(name+"_j", pts[i], radii[i]*0.98, material)

def lathe(name, profile, material, loc=(0,0,0), scale=(1,1,1), seg=24):
    verts, faces = [], []
    for r, z in profile:
        for i in range(seg):
            a = 2*math.pi*i/seg; verts.append((r*math.cos(a), r*math.sin(a), z))
    for j in range(len(profile)-1):
        for i in range(seg):
            a, b = j*seg+i, j*seg+(i+1)%seg; faces.append((a, b, b+seg, a+seg))
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(o)
    o.location = loc; o.scale = scale
    return finish(apply_scale(o), material, 0.008)

def ground_disc(material, r=26):
    bpy.ops.mesh.primitive_circle_add(radius=r, vertices=48, location=(0,0,0), fill_type='NGON')
    o = bpy.context.object; o.name = "ground"; return finish(o, material, 0)

def fog_cube(density, color):
    bpy.ops.mesh.primitive_cube_add(location=(0, 4, 3))
    o = bpy.context.object; o.name = "fog"; o.scale = (16, 13, 4.5); apply_scale(o)
    fm = bpy.data.materials.new("Fog"); fm.use_nodes = True
    nt = fm.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Density"].default_value = density
    vol.inputs["Color"].default_value = (*color, 1)
    vol.inputs["Anisotropy"].default_value = 0.55
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    o.data.materials.append(fm)

def light(name, typ, loc, energy, color, size=4.0, target=(0,0,2)):
    ld = bpy.data.lights.new(name, typ); ld.energy = energy; ld.color = color
    if typ == 'AREA': ld.shape = 'DISK'; ld.size = size
    if typ == 'POINT': ld.use_shadow = False
    o = bpy.data.objects.new(name, ld); bpy.context.collection.objects.link(o); o.location = loc
    d = Vector(target)-Vector(loc); o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0,0,-1)).rotation_difference(d.normalized())
    return o

def setup(world_color, strength, cam_loc, target, lens=46):
    w = bpy.data.worlds.new("W"); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*world_color, 1); bg.inputs[1].default_value = strength
    cd = bpy.data.cameras.new("Cam"); cd.lens = lens
    cam = bpy.data.objects.new("Cam", cd); bpy.context.collection.objects.link(cam)
    cam.location = cam_loc
    d = Vector(target)-Vector(cam_loc); cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = Vector((0,0,-1)).rotation_difference(d.normalized())
    bpy.context.scene.camera = cam

def render(name):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 14
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.07
    sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 2
    sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.cycles.use_light_tree = False; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    sc.render.resolution_x = 1920; sc.render.resolution_y = 1080; sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'
    sc.view_settings.exposure = 0.0
    sc.render.filepath = os.path.join(OUT, name)
    sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)
    print("WORLD_RENDER_DONE", name, flush=True)

def house(x, y, w, h, wall, roof, win, rotz=0):
    box("house", (x, y, h/2), (w/2, w/2, h/2), wall, rot=(0,0,rotz), bevel=0.04)
    cone("roof", (x, y, h+w*0.32), w*0.74, 0.03, w*0.68, roof, seg=4,
         rot=(0,0,rotz+math.radians(45)))
    for i in range(max(1, int(h//0.9))):
        if random.random() < 0.8:
            box("window", (x+random.uniform(-w/4, w/4), y-w/2-0.03, 0.65+0.85*i),
                (0.09, 0.025, 0.13), win, bevel=0.005)

def tree(x, y, s, bark, leaf, leaf2, glow_n=0, glow=None):
    curve("trunk", [(x,y,0),(x+0.18*s,y,1.6*s),(x-0.1*s,y,3.1*s)], [0.34*s,0.26*s,0.17*s], bark)
    for sd in (-1, 1):
        curve("branch", [(x,y,2.5*s),(x+sd*1.1*s,y,3.4*s),(x+sd*1.9*s,y,3.9*s)],
              [0.13*s,0.09*s,0.04*s], bark)
        curve("root", [(x,y,0.5*s),(x+sd*0.9*s,y-0.3*s,0.12*s)], [0.16*s,0.05*s], bark)
    for i in range(16):
        a = random.uniform(0, 2*math.pi); rr = random.uniform(0, 1.8*s)
        sph("canopy", (x+rr*math.cos(a), y+random.uniform(-0.4,0.4)*s,
                       (4.15-(rr*rr)*0.22/(s*s))*s+random.uniform(-0.35,0.45)*s),
            random.uniform(0.42,0.8)*s, leaf if i%3 else leaf2, scale=(1.15,0.8,0.95))
    for i in range(glow_n):
        sph("glowdot", (x+random.uniform(-2,2)*s, y+random.uniform(-1.2,0.4)*s,
                        random.uniform(0.4,3.6)*s), random.uniform(0.02,0.045)*s, glow)

# ---------------- Lorencia ----------------
def lorencia():
    clear()
    stone = mat("Stone", (0.10,0.098,0.095), 0, 0.8, noise=0.8, nscale=6)
    stone_d = mat("StoneDark", (0.055,0.055,0.065), 0, 0.85, noise=0.8, nscale=5)
    ground_m = mat("WetPlaza", (0.05,0.055,0.07), 0.2, 0.16, noise=0.7, nscale=4)
    roof = mat("Slate", (0.06,0.07,0.10), 0.1, 0.8, noise=0.6, nscale=9)
    wall = mat("Wall", (0.13,0.115,0.10), 0, 0.85, noise=0.7, nscale=7)
    bark = mat("Bark", (0.07,0.055,0.04), 0, 0.92, noise=0.9, nscale=4)
    leaf = mat("GoldLeaf", (0.30,0.21,0.05), 0.15, 0.65, emission=(0.85,0.5,0.1), estr=0.30, noise=0.8, nscale=14)
    leaf2 = mat("GoldLeaf2", (0.44,0.30,0.08), 0.2, 0.6, emission=(0.95,0.6,0.14), estr=0.5, noise=0.8, nscale=18)
    win = mat("Window", (0.8,0.5,0.15), 0, 1, emission=(1,0.55,0.15), estr=2.8)
    flame = mat("Flame", (0.9,0.35,0.05), 0, 1, emission=(1,0.42,0.06), estr=7)
    gold = mat("Gold", (0.62,0.4,0.12), 1, 0.35, noise=0.25, nscale=20)
    cloth = mat("Banner", (0.13,0.01,0.02), 0, 0.88, noise=0.35, nscale=12)
    ground_disc(ground_m)
    # plaza rings + fountain
    for R in (2.2, 3.1):
        bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=0.035, major_segments=48, minor_segments=8, location=(0,-1,0.02))
        finish(bpy.context.object, gold, 0)
    lathe("fountain", [(1.15,0),(1.2,0.28),(1.05,0.42),(0.3,0.5),(0.22,1.15),(0.55,1.35),(0.6,1.5),(0.12,1.62)], stone, loc=(0,-1,0))
    sph("fountain_water", (0,-1,0.44), 1.0, mat("Water",(0.05,0.12,0.16),0.1,0.08), scale=(1,1,0.10))
    # colossal golden tree centre-back
    tree(0, 7.5, 2.15, bark, leaf, leaf2, glow_n=36, glow=leaf2)
    for i in range(40):
        sph("falling_leaf", (random.uniform(-5,5), random.uniform(-3,5), random.uniform(0.3,6.5)),
            random.uniform(0.02,0.045), leaf2, scale=(1.4,0.5,0.8),
            rot=(random.uniform(0,3),random.uniform(0,3),0))
    # gate pillars + arch foreground sides
    for s in (-1,1):
        box("pillar_base", (s*4.6, 1.8, 0.4), (0.65,0.65,0.4), stone, bevel=0.05)
        lathe("pillar", [(0.5,0),(0.42,0.4),(0.39,2.9),(0.46,3.5),(0.55,3.8)], stone, loc=(s*4.6,1.8,0.75))
        box("pillar_cap", (s*4.6, 1.8, 4.75), (0.68,0.68,0.24), stone_d, bevel=0.05)
        sph("orb", (s*4.6, 1.8, 5.15), 0.28, gold)
        box("banner", (s*4.6, 1.12, 3.35), (0.42,0.03,0.95), cloth, bevel=0.01)
        tube("torch", (s*3.95,1.35,2.2),(s*3.85,1.15,2.85),0.04,0.06,gold)
        sph("flame", (s*3.85,1.15,3.12), 0.15, flame, scale=(0.8,0.8,1.6))
    for i in range(13):
        a = math.radians(10+i*(160/12)); x, z = 4.6*math.cos(a), 4.95+2.1*math.sin(a)
        box("arch", (x,1.8,z), (0.42,0.6,0.36), stone if i%2 else stone_d, rot=(0,0,a-math.pi/2), bevel=0.04)
    # town houses + church tower
    for (x,y,w,h) in [(-7.5,4.5,2.2,2.6),(-6,7,1.8,3.4),(6.2,6.8,2.0,3.1),(7.8,4.2,2.4,2.4),
                      (-8.6,1.5,2.0,2.0),(8.8,1.2,2.1,2.2),(-4.8,9.5,1.7,2.8),(5,9.8,1.8,2.6)]:
        house(x,y,w,h,wall,roof,win,rotz=random.uniform(-0.15,0.15))
    box("church", (-6.8,10.5,2.6),(1.1,1.1,2.6),stone,bevel=0.05)
    cone("spire", (-6.8,10.5,6.3),1.55,0.03,2.4,roof,seg=4,rot=(0,0,math.radians(45)))
    sph("spire_orb", (-6.8,10.5,7.65),0.16,gold)
    box("church_window", (-6.8,9.36,3.6),(0.28,0.03,0.65),win,bevel=0.01)
    for i in range(22):
        sph("rubble", (random.uniform(-6,6), random.uniform(-4,3), 0.04),
            random.uniform(0.06,0.2), stone_d, scale=(1,0.8,0.45))
    fog_cube(0.016, (0.5,0.46,0.4))
    setup((0.012,0.018,0.035), 0.6, (2.2,-13.5,3.4), (0,2.2,2.6))
    light("Key", 'AREA', (-7,-8,10), 2600, (1,0.72,0.42), size=7, target=(0,2,2))
    light("Rim", 'AREA', (7,8,9), 1900, (0.45,0.62,1), size=7, target=(0,2,2))
    light("TreeGlow", 'POINT', (0,5.2,7.5), 700, (1,0.68,0.25))
    light("TorchL", 'POINT', (-3.85,0.8,3.2), 130, (1,0.5,0.14))
    light("TorchR", 'POINT', (3.85,0.8,3.2), 130, (1,0.5,0.14))
    render("lorencia-golden-tree.png")

# ---------------- Noria ----------------
def noria():
    clear()
    ground_m = mat("ForestFloor", (0.035,0.07,0.04), 0, 0.55, noise=0.85, nscale=5)
    bark = mat("Bark", (0.06,0.045,0.035), 0, 0.92, noise=0.9, nscale=5)
    leaf = mat("Leaf", (0.05,0.16,0.07), 0, 0.75, noise=0.8, nscale=14)
    leaf2 = mat("LeafGlow", (0.10,0.28,0.12), 0, 0.7, emission=(0.25,0.8,0.35), estr=0.35, noise=0.8, nscale=16)
    stone = mat("Stone", (0.09,0.10,0.09), 0, 0.8, noise=0.8, nscale=6)
    roof = mat("LeafRoof", (0.08,0.18,0.08), 0, 0.85, noise=0.7, nscale=10)
    wall = mat("Wall", (0.14,0.11,0.08), 0, 0.85, noise=0.7, nscale=7)
    win = mat("Window", (0.7,0.85,0.4), 0, 1, emission=(0.65,1,0.4), estr=2.6)
    fairy = mat("FairyLight", (0.6,1,0.7), 0, 1, emission=(0.45,1,0.6), estr=9)
    water = mat("Pond", (0.03,0.13,0.14), 0.15, 0.07, noise=0.3, nscale=8)
    ground_disc(ground_m)
    sph("pond", (0.8,-2.2,0.03), 2.6, water, scale=(1.25,0.8,0.035))
    # great mother tree + forest
    tree(0, 6.8, 2.0, bark, leaf, leaf2, glow_n=50, glow=fairy)
    for (x,y,s) in [(-6.5,3,1.25),(-4.8,6,1.45),(5,5.6,1.4),(6.8,2.6,1.2),(-8,0.5,1.05),
                    (8.4,0.2,1.1),(-3.4,9,1.6),(3.8,9.2,1.55),(-7.6,8,1.5),(7.8,8.4,1.45)]:
        tree(x,y,s,bark,leaf,leaf2,glow_n=10,glow=fairy)
    # elf houses on stilts / in trees, bridge
    for (x,y,w,h) in [(-4.6,2.2,1.7,1.9),(4.7,2.0,1.8,2.1),(-6.2,5.4,1.5,1.7),(6.4,5.2,1.6,1.8)]:
        for dx in (-w/3,w/3):
            tube("stilt",(x+dx,y,0),(x+dx,y,1.0),0.09,0.09,bark)
        box("elf_house",(x,y,1.0+h/2),(w/2,w/2,h/2),wall,bevel=0.05)
        cone("elf_roof",(x,y,1.0+h+w*0.3),w*0.76,0.03,w*0.66,roof,seg=4,rot=(0,0,math.radians(45)))
        box("elf_window",(x,y-w/2-0.03,1.75),(0.14,0.025,0.2),win,bevel=0.01)
    for i in range(9):  # arched bridge over pond
        t=i/8; x=-2.6+5.2*t; z=0.25+0.85*math.sin(t*math.pi)
        box("bridge_plank",(x,-2.2,z),(0.34,0.85,0.07),bark,rot=(0,math.radians(-38+76*t),0),bevel=0.02)
    for s in (-1,1):
        curve("bridge_rail",[(-2.6,-2.2+s*0.8,0.85),(0,-2.2+s*0.8,1.75),(2.6,-2.2+s*0.8,0.85)],
              [0.045,0.045,0.045],bark)
    # standing stones + mushrooms + fireflies
    for i in range(7):
        a=math.radians(200+i*24)
        box("standing_stone",(4.4*math.cos(a),3.4+3.4*math.sin(a),0.75),(0.32,0.2,0.75),
            stone,rot=(random.uniform(-0.08,0.08),0,a),bevel=0.05)
    mush = mat("Mushroom",(0.35,0.12,0.3),0,0.6,emission=(0.6,0.25,0.9),estr=0.8)
    for i in range(26):
        x,y=random.uniform(-7,7),random.uniform(-4,4)
        tube("mush_stem",(x,y,0),(x,y,0.22),0.045,0.035,wall,seg=8)
        cone("mush_cap",(x,y,0.3),0.16,0.02,0.16,mush,seg=12)
    for i in range(80):
        sph("firefly",(random.uniform(-7,7),random.uniform(-4,6),random.uniform(0.3,4.6)),
            random.uniform(0.015,0.04),fairy)
    fog_cube(0.02,(0.35,0.5,0.42))
    setup((0.01,0.03,0.028),0.65,(2.0,-13,3.2),(0,2.4,2.4))
    light("Moon",'AREA',(-7,-7,11),2100,(0.55,0.75,0.9),size=7,target=(0,2,2))
    light("CanopyGlow",'POINT',(0,4.6,6.5),650,(0.45,1,0.55))
    light("PondGlow",'POINT',(0.8,-2.2,1.2),180,(0.3,0.9,0.8))
    render("noria-forest.png")

# ---------------- Devias ----------------
def devias():
    clear()
    snow = mat("Snow",(0.62,0.68,0.78),0,0.42,noise=0.55,nscale=6)
    ice = mat("Ice",(0.35,0.55,0.72),0.1,0.18,emission=(0.2,0.45,0.7),estr=0.25,noise=0.5,nscale=12)
    stone = mat("Stone",(0.09,0.10,0.12),0,0.8,noise=0.8,nscale=6)
    wall = mat("Wall",(0.12,0.12,0.14),0,0.85,noise=0.7,nscale=7)
    roof = mat("SnowRoof",(0.5,0.56,0.68),0,0.55,noise=0.6,nscale=9)
    bark = mat("PineBark",(0.05,0.04,0.035),0,0.92,noise=0.9,nscale=5)
    pine = mat("Pine",(0.03,0.10,0.07),0,0.85,noise=0.8,nscale=14)
    win = mat("Window",(0.85,0.55,0.18),0,1,emission=(1,0.58,0.16),estr=3)
    flame = mat("Flame",(0.9,0.35,0.05),0,1,emission=(1,0.42,0.06),estr=7)
    aurora = mat("Aurora",(0.1,0.7,0.45),0,1,emission=(0.15,0.95,0.55),estr=1.6)
    ground_disc(snow)
    # frozen lake foreground
    sph("frozen_lake",(0,-3.4,0.03),3.4,ice,scale=(1.35,0.75,0.03))
    # castle on rise
    box("keep",(0,7.6,2.5),(2.0,1.5,2.5),stone,bevel=0.06)
    cone("keep_roof",(0,7.6,5.9),2.7,0.04,2.0,roof,seg=4,rot=(0,0,math.radians(45)))
    for s in (-1,1):
        lathe("tower",[(0.95,0),(0.85,2.6),(0.95,3.4),(0.8,3.8)],stone,loc=(s*2.9,7.2,0))
        cone("tower_roof",(s*2.9,7.2,4.9),1.25,0.03,2.2,roof,seg=20)
        sph("tower_orb",(s*2.9,7.2,6.15),0.14,ice)
        box("castle_window",(s*2.9,6.28,2.6),(0.16,0.03,0.34),win,bevel=0.01)
    box("gate",(0,6.05,1.05),(0.75,0.12,1.05),mat("GateDark",(0.02,0.02,0.03),0,0.9),bevel=0.03)
    box("keep_window",(0,6.06,3.7),(0.3,0.03,0.7),win,bevel=0.01)
    for s in (-1,1):  # braziers flanking path
        lathe("brazier",[(0.42,0),(0.16,0.25),(0.14,0.8),(0.48,1.1),(0.52,1.25)],stone,loc=(s*1.9,2.6,0))
        sph("brazier_flame",(s*1.9,2.6,1.55),0.24,flame,scale=(0.9,0.9,1.45))
    # village houses
    for (x,y,w,h) in [(-5.6,3.6,2.0,2.2),(5.7,3.4,2.1,2.3),(-7.4,0.8,1.9,1.9),(7.6,0.6,2.0,2.0),
                      (-4.4,6.4,1.7,2.0),(4.6,6.2,1.8,2.1)]:
        house(x,y,w,h,wall,roof,win,rotz=random.uniform(-0.12,0.12))
        sph("roof_snow",(x,y,h+w*0.55),w*0.4,snow,scale=(1,1,0.35))
    # pine forest + ice spires + mountains
    def pine_tree(x,y,s):
        tube("pine_trunk",(x,y,0),(x,y,0.9*s),0.13*s,0.09*s,bark)
        for i in range(4):
            cone("pine_tier",(x,y,(1.15+i*0.62)*s),(1.05-0.2*i)*s,0.05,1.15*s,pine,seg=14)
            cone("pine_snow",(x,y,(1.42+i*0.62)*s),(0.8-0.16*i)*s,0.04,0.5*s,snow,seg=14)
    for (x,y,s) in [(-6.8,5.8,1.3),(6.9,5.6,1.35),(-8.6,3,1.15),(8.8,2.8,1.2),(-3.6,9.6,1.5),
                    (3.8,9.8,1.45),(-9.4,-0.6,1.0),(9.6,-0.8,1.05)]:
        pine_tree(x,y,s)
    for i in range(16):
        x=random.choice([-1,1])*random.uniform(3.2,8.5); y=random.uniform(-3.5,4.5)
        cone("ice_spire",(x,y,random.uniform(0.5,1.1)),random.uniform(0.22,0.45),0.01,
             random.uniform(1.1,2.4),ice,rot=(random.uniform(-0.14,0.14),random.uniform(-0.14,0.14),0),seg=8)
    for (x,y,w,h) in [(-11,13,7,7),(0,15,9,9),(11,13,7,6.5),(-6,14,6,5.5),(6.5,14.5,6,6)]:
        cone("mountain",(x,y,h/2),w,0.05,h,stone,seg=9)
        cone("mountain_snow",(x,y,h*0.82),w*0.34,0.04,h*0.4,snow,seg=9)
    # aurora ribbons
    for k in range(3):
        pts=[(-11+2.2*i, 13.5+k*0.8, 9.6+k*0.9+1.1*math.sin(i*0.9+k)) for i in range(11)]
        curve("aurora",pts,[0.16]*11,aurora)
    for i in range(90):  # falling snow
        sph("snowflake",(random.uniform(-8,8),random.uniform(-5,7),random.uniform(0.3,7)),
            random.uniform(0.015,0.04),snow)
    fog_cube(0.018,(0.55,0.62,0.72))
    setup((0.008,0.014,0.03),0.7,(2.2,-13.5,3.4),(0,2.6,2.6))
    light("Moon",'AREA',(-8,-8,11),2300,(0.6,0.75,1),size=7,target=(0,2,2))
    light("AuroraGlow",'POINT',(0,9,9),800,(0.25,0.95,0.6))
    light("BrazierL",'POINT',(-1.9,2.2,1.8),150,(1,0.5,0.14))
    light("BrazierR",'POINT',(1.9,2.2,1.8),150,(1,0.5,0.14))
    render("devias-snow.png")

if WHICH in ("lorencia","all"): lorencia()
if WHICH in ("noria","all"): noria()
if WHICH in ("devias","all"): devias()
print("WORLD_ALL_DONE", flush=True)
