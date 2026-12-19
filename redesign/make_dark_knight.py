"""MU Online Solo Classic — Dark Knight redesign prototype (original sculpt).

Blender 4.2.9 headless. Env: PREVIEW=1 -> fast 960px Eevee check render.
Otherwise final 1920px Cycles render + GLB export + .blend save.
All work stays in ~/workspace/mu-online-solo-classic-redesign/.
"""
import bpy, math, os, random
from mathutils import Vector

random.seed(7)
OUT = os.path.expanduser("~/workspace/mu-online-solo-classic-redesign")
PREVIEW = os.environ.get("PREVIEW") == "1"

# ---------- clean scene ----------
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
for coll in list(bpy.data.collections):
    if coll.name != "Collection":
        bpy.data.collections.remove(coll)
CHAR = bpy.data.collections.new("DarkKnight")
SCENE = bpy.data.collections.new("SceneProps")
bpy.context.scene.collection.children.link(CHAR)
bpy.context.scene.collection.children.link(SCENE)
CUR = [CHAR]

def link(o):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    CUR[0].objects.link(o)
    return o

# ---------- materials ----------
def mat(name, color, metallic=0.0, rough=0.5, emission=None, estr=0.0, noise=0.0, nscale=18):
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
        tex = nt.nodes.new("ShaderNodeTexCoord")
        noi = nt.nodes.new("ShaderNodeTexNoise")
        noi.inputs["Scale"].default_value = nscale
        noi.inputs["Detail"].default_value = 6
        noi.inputs["Roughness"].default_value = 0.75
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = noise
        bump.inputs["Distance"].default_value = 0.015
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.35
        ramp.color_ramp.elements[0].color = (*(c*0.55 for c in color), 1)
        ramp.color_ramp.elements[1].position = 0.75
        ramp.color_ramp.elements[1].color = (*(min(1, c*1.35) for c in color), 1)
        nt.links.new(tex.outputs["Object"], noi.inputs["Vector"])
        nt.links.new(noi.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        nt.links.new(noi.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m

DARK   = mat("DragonPlateDark", (0.055, 0.06, 0.085), 0.92, 0.34, noise=0.35, nscale=22)
DARK2  = mat("DragonPlateBlue", (0.09, 0.11, 0.17), 0.9, 0.28, noise=0.3, nscale=26)
STEEL  = mat("WornSteel", (0.42, 0.46, 0.52), 0.95, 0.3, noise=0.25, nscale=30)
GOLD   = mat("AgedGold", (0.72, 0.46, 0.13), 1.0, 0.32, noise=0.2, nscale=28)
BRONZE = mat("DarkBronze", (0.34, 0.2, 0.09), 1.0, 0.42, noise=0.3)
MAIL   = mat("Chainmail", (0.13, 0.13, 0.15), 0.85, 0.62, noise=0.9, nscale=90)
LEATHER= mat("Leather", (0.16, 0.08, 0.045), 0.0, 0.78, noise=0.5, nscale=40)
CLOTH  = mat("CapeCrimson", (0.22, 0.015, 0.03), 0.0, 0.82, noise=0.35, nscale=14)
WINGM  = mat("WingMembrane", (0.16, 0.02, 0.035), 0.1, 0.55, noise=0.4, nscale=10)
BONE   = mat("HornBone", (0.55, 0.47, 0.36), 0.05, 0.55, noise=0.45, nscale=24)
GEM    = mat("BloodGem", (0.35, 0.01, 0.02), 0.2, 0.15, emission=(1, 0.05, 0.03), estr=2.2)
GLOW   = mat("SwordGlow", (0.35, 0.55, 0.8), 0.0, 0.4, emission=(0.55, 0.8, 1.0), estr=6.0)
EYE    = mat("EyeGlow", (0.6, 0.1, 0.01), 0.0, 0.4, emission=(1, 0.35, 0.04), estr=8.0)
STONE  = mat("LorenciaStone", (0.21, 0.2, 0.19), 0.0, 0.72, noise=0.8, nscale=7)
STONE_D= mat("StoneDark", (0.1, 0.1, 0.11), 0.0, 0.8, noise=0.8, nscale=6)
GROUND = mat("WetStoneGround", (0.09, 0.095, 0.11), 0.15, 0.24, noise=0.7, nscale=5)
FLAME  = mat("TorchFlame", (0.9, 0.35, 0.05), 0.0, 1.0, emission=(1, 0.42, 0.06), estr=14.0)
EMBER  = mat("Ember", (0.9, 0.3, 0.03), 0.0, 1.0, emission=(1, 0.4, 0.05), estr=9.0)

def finish(o, material, bevel=0.008, subsurf=0):
    if material and o.type == 'MESH':
        o.data.materials.append(material)
    if o.type == 'MESH':
        for p in o.data.polygons:
            p.use_smooth = True
    if bevel:
        mod = o.modifiers.new("Bevel", 'BEVEL'); mod.width = bevel; mod.segments = 2
        mod.limit_method = 'ANGLE'
    if subsurf:
        mod = o.modifiers.new("Subsurf", 'SUBSURF'); mod.levels = subsurf
        mod.render_levels = subsurf
    return link(o)

def apply_scale(o):
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.transform_apply(scale=True); o.select_set(False)
    return o

# ---------- primitives / sculpt helpers ----------
def lathe(name, profile, material, loc=(0,0,0), scale=(1,1,1), seg=28, rot=(0,0,0)):
    """profile: [(radius, z), ...] bottom->top. Elliptical via scale."""
    verts, faces = [], []
    for r, z in profile:
        for i in range(seg):
            a = 2*math.pi*i/seg
            verts.append((r*math.cos(a), r*math.sin(a), z))
    for j in range(len(profile)-1):
        for i in range(seg):
            a, b = j*seg+i, j*seg+(i+1)%seg
            faces.append((a, b, b+seg, a+seg))
    # caps
    cb = len(verts); verts.append((0, 0, profile[0][1]))
    ct = len(verts); verts.append((0, 0, profile[-1][1]))
    top = (len(profile)-1)*seg
    for i in range(seg):
        faces.append((cb, (i+1)%seg, i))
        faces.append((ct, top+i, top+(i+1)%seg))
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(o)
    o.location = loc; o.scale = scale; o.rotation_euler = rot
    return finish(apply_scale(o), material, bevel=0.006)

def tube(name, p1, p2, r1, r2, material, seg=18):
    p1, p2 = Vector(p1), Vector(p2); d = p2 - p1
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2,
                                    depth=d.length, location=(p1+p2)/2)
    o = bpy.context.object; o.name = name; o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0,0,1)).rotation_difference(d.normalized())
    return finish(o, material, bevel=0.005)

def curve_tube(name, pts, radii, material, seg=14):
    for i in range(len(pts)-1):
        tube(name, pts[i], pts[i+1], radii[i], radii[i+1], material, seg=seg)
        sph(name+"_j", pts[i], radii[i]*0.98, material)

def sph(name, loc, r, material, scale=(1,1,1), rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, rotation=rot,
                                         segments=20, ring_count=14)
    o = bpy.context.object; o.name = name; o.scale = scale
    return finish(apply_scale(o), material, bevel=0)

def box(name, loc, scale, material, rot=(0,0,0), bevel=0.02):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scale
    return finish(apply_scale(o), material, bevel=bevel)

def cone(name, loc, r1, r2, depth, material, rot=(0,0,0), scale=(1,1,1), seg=20):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=depth,
                                    location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scale
    return finish(apply_scale(o), material, bevel=0.006)

def torus(name, loc, R, r, material, rot=(0,0,0), scale=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=28,
                                     minor_segments=8, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scale
    return finish(apply_scale(o), material, bevel=0)

def plate(name, pts2d, thick, material, loc=(0,0,0), rot=(0,0,0), bevel=0.012):
    """Extruded 2D polygon (XY) -> armored plate / blade / membrane."""
    n = len(pts2d); verts = []
    for x, y in pts2d: verts.append((x, y, -thick/2))
    for x, y in pts2d: verts.append((x, y, thick/2))
    faces = [tuple(range(n-1, -1, -1)), tuple(range(n, 2*n))]
    for i in range(n):
        j = (i+1) % n
        faces.append((i, j, j+n, i+n))
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    return finish(o, material, bevel=bevel, subsurf=0)

def rivets(center, radius, count, matl=GOLD, r=0.016, plane='xz', y=0.0):
    for i in range(count):
        a = 2*math.pi*i/count
        if plane == 'xz':
            sph("rivet", (center[0]+radius*math.cos(a), y, center[2]+radius*math.sin(a)), r, matl)
        else:
            sph("rivet", (center[0]+radius*math.cos(a), center[1]+radius*math.sin(a), center[2]), r, matl)

# =====================================================================
# DARK KNIGHT  (front = -Y toward camera; height ~3.7, heroic V torso)
# =====================================================================
# ---- legs: stance, left (-x) slightly forward ----
def leg(side, hip, knee, ankle):
    s = side
    tube("thigh_mail", hip, knee, 0.21, 0.155, MAIL)
    # cuisse: layered plates over thigh front
    mid = Vector(hip).lerp(Vector(knee), 0.45)
    for i in range(3):
        p = Vector(hip).lerp(Vector(knee), 0.18+0.26*i)
        sph("cuisse", (p.x, p.y-0.10, p.z), 0.20-0.02*i, DARK if i%2==0 else DARK2,
            scale=(1.05, 0.62, 0.78))
    sph("knee_poleyn", (knee[0], knee[1]-0.09, knee[2]), 0.145, DARK2, scale=(1, 0.8, 1))
    cone("knee_spike", (knee[0], knee[1]-0.24, knee[2]), 0.045, 0.0, 0.2, GOLD,
         rot=(math.radians(-90), 0, 0))
    tube("greave", knee, ankle, 0.155, 0.105, DARK)
    # greave ridge + side lames
    tube("greave_ridge", (knee[0], knee[1]-0.14, knee[2]-0.05),
         (ankle[0], ankle[1]-0.10, ankle[2]+0.06), 0.028, 0.018, GOLD, seg=10)
    for i in range(3):
        p = Vector(knee).lerp(Vector(ankle), 0.25+0.25*i)
        torus("greave_lame", (p.x, p.y, p.z), 0.145-0.018*i, 0.02, BRONZE,
              scale=(1, 1, 0.55))
    # sabaton: pointed, layered
    sph("sabaton", (ankle[0], ankle[1]-0.10, 0.10), 0.13, DARK, scale=(0.95, 1.5, 0.62))
    cone("sabaton_toe", (ankle[0], ankle[1]-0.34, 0.075), 0.085, 0.0, 0.34, DARK2,
         rot=(math.radians(-90), 0, 0), scale=(1, 1, 0.55))
    for i in range(3):
        box("sabaton_lame", (ankle[0], ankle[1]-0.16-0.09*i, 0.15-0.025*i),
            (0.115-0.012*i, 0.05, 0.022), GOLD if i == 1 else DARK2, bevel=0.012)

leg(-1, (-0.30, 0.02, 1.78), (-0.42, -0.14, 1.02), (-0.46, -0.06, 0.22))
leg( 1, ( 0.30, 0.06, 1.78), ( 0.44,  0.10, 1.04), ( 0.52,  0.16, 0.22))

# ---- pelvis / faulds / tassets ----
lathe("pelvis", [(0.30,0),(0.40,0.14),(0.42,0.30),(0.36,0.44)], DARK,
      loc=(0, 0.03, 1.66), scale=(1.12, 0.82, 1))
for i in range(3):  # fauld lames
    lathe("fauld", [(0.44-0.015*i,0),(0.46-0.015*i,0.07),(0.43-0.015*i,0.13)],
          DARK2 if i%2 else DARK, loc=(0, 0.03, 1.86-0.11*i), scale=(1.14, 0.84, 1))
torus("belt", (0, 0.03, 2.12), 0.40, 0.045, LEATHER, scale=(1.12, 0.84, 0.8))
box("belt_buckle", (0, -0.35, 2.12), (0.11, 0.035, 0.09), GOLD, bevel=0.015)
sph("belt_gem", (0, -0.39, 2.12), 0.045, GEM, scale=(1, 0.5, 1.25))
for s in (-1, 1):  # tassets: 3 hanging plates each side
    for i in range(3):
        plate("tasset", [(-0.16,0.16),(0.16,0.16),(0.19,-0.10),(0.05,-0.24),(-0.10,-0.20)],
              0.035, DARK if i%2==0 else DARK2,
              loc=(s*(0.34+0.035*i), -0.16-0.02*i, 1.72-0.17*i),
              rot=(math.radians(14+6*i), 0, math.radians(-s*10)))
        sph("tasset_rivet", (s*(0.34+0.035*i), -0.20-0.02*i, 1.84-0.17*i), 0.02, GOLD)
# central loin plate + cloth tabard strip
plate("loin_plate", [(-0.13,0.18),(0.13,0.18),(0.09,-0.22),(0,-0.34),(-0.09,-0.22)],
      0.035, DARK2, loc=(0, -0.30, 1.78), rot=(math.radians(10), 0, 0))
plate("tabard", [(-0.11,0),(0.11,0),(0.085,-0.62),(0,-0.78),(-0.085,-0.62)],
      0.018, CLOTH, loc=(0, -0.335, 1.62), rot=(math.radians(6), 0, 0), bevel=0.006)
sph("tabard_gem", (0, -0.36, 1.52), 0.035, GEM, scale=(1, 0.45, 1.3))

# ---- torso: tapered cuirass ----
lathe("cuirass", [(0.34,0),(0.40,0.22),(0.47,0.52),(0.52,0.78),(0.46,1.0),(0.30,1.12)],
      DARK, loc=(0, 0.02, 2.08), scale=(1.18, 0.80, 1))
# pectoral plates
for s in (-1, 1):
    sph("pectoral", (s*0.26, -0.30, 2.86), 0.27, DARK2, scale=(1.05, 0.55, 0.95),
        rot=(0, 0, math.radians(-s*8)))
    # gold trim arc over pec
    curve_tube("pec_trim", [(s*0.06,-0.44,3.02),(s*0.30,-0.47,3.06),(s*0.50,-0.36,2.90)],
               [0.022,0.026,0.02], GOLD, seg=10)
# central dragon emblem: ring + head + wings
torus("emblem_ring", (0, -0.46, 2.78), 0.15, 0.028, GOLD, rot=(math.radians(90),0,0))
sph("emblem_gem", (0, -0.48, 2.78), 0.085, GEM, scale=(0.8, 0.45, 1.15))
cone("emblem_horn_l", (-0.10, -0.46, 2.95), 0.03, 0.0, 0.18, GOLD, rot=(0, math.radians(28), 0))
cone("emblem_horn_r", ( 0.10, -0.46, 2.95), 0.03, 0.0, 0.18, GOLD, rot=(0, math.radians(-28), 0))
for s in (-1, 1):
    plate("emblem_wing", [(0,0),(s*0.30,0.10),(s*0.36,-0.02),(s*0.18,-0.05),(s*0.26,-0.16),(0,-0.10)],
          0.02, BRONZE, loc=(s*0.10, -0.45, 2.80), rot=(0, math.radians(-s*18), 0), bevel=0.006)
# abdominal lames
for i in range(4):
    lathe("ab_lame", [(0.40-0.012*i,0),(0.42-0.012*i,0.055),(0.40-0.012*i,0.10)],
          DARK2 if i%2 else BRONZE, loc=(0, 0.02, 2.30-0.085*i), scale=(1.16, 0.80, 1))
# chest spikes / rivets
for s in (-1, 1):
    cone("chest_spike", (s*0.52, -0.22, 2.98), 0.04, 0.0, 0.22, STEEL,
         rot=(math.radians(-55), 0, math.radians(-s*35)))
rivets((0,0,2.78), 0.20, 8, GOLD, 0.015, plane='xz', y=-0.455)
# gorget + fur/spike collar
lathe("gorget", [(0.30,0),(0.34,0.09),(0.26,0.18)], BRONZE, loc=(0, 0.02, 3.10), scale=(1.15, 0.85, 1))
for i in range(14):
    a = 2*math.pi*i/14
    if math.sin(a) < -0.55:  # keep throat front clearer
        continue
    x, y = 0.34*math.cos(a), 0.02+0.27*math.sin(a)
    cone("collar_spike", (x, y, 3.24), 0.035, 0.0, 0.20, BONE,
         rot=(math.radians(28)*math.sin(a), math.radians(-28)*math.cos(a), 0), seg=10)

# ---- pauldrons: huge layered, spiked (MU silhouette) ----
def pauldron(s):
    cx, cy, cz = s*0.62, 0.02, 3.06
    for i in range(4):
        sph("pauldron_lame", (cx+s*0.045*i, cy, cz-0.13*i), 0.34-0.015*i,
            DARK if i%2==0 else DARK2, scale=(1.12, 0.98, 0.72))
        torus("pauldron_trim", (cx+s*0.045*i, cy, cz-0.13*i-0.10), 0.335-0.015*i, 0.02,
              GOLD if i in (0, 3) else BRONZE, scale=(1.12, 0.98, 0.5))
    # top dragon spike cluster
    cone("pauldron_spike", (cx+s*0.10, cy+0.05, cz+0.34), 0.075, 0.0, 0.46, BONE,
         rot=(math.radians(10), math.radians(-s*24), 0))
    cone("pauldron_spike2", (cx-s*0.12, cy+0.10, cz+0.28), 0.055, 0.0, 0.34, STEEL,
         rot=(math.radians(16), math.radians(s*14), 0))
    sph("pauldron_gem", (cx+s*0.30, cy-0.20, cz+0.02), 0.05, GEM, scale=(0.6, 0.8, 1.1))
    for i in range(5):
        a = math.radians(-60+30*i)
        sph("pauldron_rivet", (cx+0.36*math.cos(a)*s, cy-0.30, cz+0.20*math.sin(a)), 0.018, GOLD)
pauldron(-1); pauldron(1)

# ---- arms ----
def arm(s, shoulder, elbow, wrist):
    tube("rerebrace", shoulder, elbow, 0.165, 0.13, DARK)
    for i in range(3):
        p = Vector(shoulder).lerp(Vector(elbow), 0.25+0.25*i)
        torus("arm_lame", (p.x, p.y, p.z), 0.155-0.012*i, 0.018, BRONZE, scale=(1,1,0.6))
    sph("couter", elbow, 0.125, DARK2, scale=(1, 1, 1))
    cone("couter_spike", (elbow[0]+s*0.13, elbow[1]+0.05, elbow[2]), 0.04, 0.0, 0.2, STEEL,
         rot=(0, math.radians(s*90), 0))
    tube("vambrace", elbow, wrist, 0.135, 0.105, DARK2)
    # vambrace ridge + fin
    mid = Vector(elbow).lerp(Vector(wrist), 0.5)
    plate("vambrace_fin", [(0,0.16),(0.05,-0.02),(0.16,-0.20),(0.02,-0.16),(-0.04,0.02)],
          0.025, DARK, loc=(mid.x+s*0.12, mid.y+0.02, mid.z),
          rot=(0, math.radians(s*70), math.radians(s*18)), bevel=0.008)
    torus("wrist_trim", wrist, 0.105, 0.02, GOLD, scale=(1,1,0.7))
# right arm (viewer left, -x) down to sword grip; left arm bent, fist
arm(-1, (-0.66, 0.0, 2.92), (-0.88, -0.10, 2.38), (-0.80, -0.34, 1.92))
arm( 1, ( 0.66, 0.04, 2.92), ( 0.92, 0.10, 2.42), ( 0.74, -0.28, 2.14))
# left gauntlet fist + claw fingers
sph("gauntlet_l", (0.72, -0.34, 2.06), 0.125, DARK, scale=(0.95, 1.05, 1.1))
for i in range(4):
    curve_tube("claw_l", [(0.63+0.06*i, -0.42, 2.02), (0.62+0.06*i, -0.50, 1.92),
                          (0.64+0.06*i, -0.47, 1.84)], [0.026, 0.02, 0.006], STEEL, seg=10)
sph("gauntlet_l_gem", (0.72, -0.45, 2.12), 0.04, GEM, scale=(1, 0.5, 1))

# ---- helm: horned dragon helm, glowing eye slit ----
lathe("helm", [(0.20,0),(0.235,0.14),(0.225,0.30),(0.17,0.44),(0.08,0.54),(0.015,0.58)],
      DARK, loc=(0, 0.01, 3.20), scale=(0.95, 1.02, 1))
# face plate + cheek guards + jaw
plate("faceplate", [(-0.15,0.20),(0.15,0.20),(0.12,-0.16),(0.05,-0.30),(-0.05,-0.30),(-0.12,-0.16)],
      0.035, DARK2, loc=(0, -0.205, 3.42), rot=(math.radians(4), 0, 0))
for s in (-1, 1):
    plate("cheek", [(-0.02,0.16),(0.10,0.10),(0.09,-0.20),(0.0,-0.30),(-0.05,-0.10)],
          0.03, DARK, loc=(s*0.17, -0.13, 3.36), rot=(0, math.radians(-s*38), 0))
    # great curved horns
    curve_tube("horn", [(s*0.17, 0.05, 3.62), (s*0.38, 0.10, 3.74), (s*0.56, 0.10, 3.94),
                        (s*0.62, 0.04, 4.18)], [0.075, 0.062, 0.04, 0.008], BONE, seg=14)
    curve_tube("horn2", [(s*0.19, -0.02, 3.48), (s*0.36, -0.02, 3.50), (s*0.46, -0.06, 3.62)],
               [0.045, 0.032, 0.006], STEEL, seg=12)
# brow ridge, nose guard, eye slit glow, teeth grille
box("brow", (0, -0.225, 3.58), (0.17, 0.035, 0.045), GOLD, bevel=0.012)
box("eye_slit", (0, -0.235, 3.52), (0.125, 0.012, 0.018), EYE, bevel=0.004)
plate("nose_guard", [(-0.035,0.10),(0.035,0.10),(0.02,-0.16),(0,-0.22),(-0.02,-0.16)],
      0.03, BRONZE, loc=(0, -0.235, 3.40))
for i in range(5):
    cone("helm_tooth", (-0.08+0.04*i, -0.225, 3.20), 0.016, 0.0, 0.09, STEEL,
         rot=(math.radians(180), 0, 0), seg=8)
# crest spikes front->back
for i, (yy, zz, hh) in enumerate([(-0.14,3.72,0.20),(-0.04,3.80,0.26),(0.07,3.80,0.24),(0.17,3.72,0.18)]):
    cone("crest_spike", (0, yy, zz), 0.04, 0.0, hh, BONE, rot=(math.radians(14), 0, 0), seg=10)
sph("helm_gem", (0, -0.21, 3.68), 0.045, GEM, scale=(0.8, 0.5, 1.2))

# ---- devil wings (iconic MU DK wings), layered membrane + finger bones ----
def wing(s):
    root = Vector((s*0.30, 0.34, 3.05))
    # membrane polygon in local XY, placed/rotated as a whole
    pts = [(0,0),(s*0.75,0.62),(s*1.55,0.95),(s*2.05,0.88),(s*1.70,0.42),
           (s*1.88,0.05),(s*1.35,-0.05),(s*1.45,-0.48),(s*0.95,-0.38),
           (s*0.95,-0.85),(s*0.45,-0.62),(s*0.30,-1.05),(0,-0.55)]
    plate("wing_membrane", pts, 0.022, WINGM, loc=tuple(root),
          rot=(math.radians(-6), math.radians(s*16), math.radians(s*4)), bevel=0.008)
    # finger bones over membrane (approx same plane, offset toward camera -y)
    def W(x, z):  # local wing coords -> world approx
        return (root.x + x*math.cos(math.radians(16)), root.y - abs(x)*0.28 - 0.03, root.z + z)
    curve_tube("wing_arm", [W(0,0), W(s*0.75,0.62), W(s*1.55,0.95), W(s*2.05,0.88)],
               [0.055,0.045,0.032,0.012], DARK, seg=12)
    for tx, tz in [(s*1.88,0.05),(s*1.45,-0.48),(s*0.95,-0.85),(s*0.30,-1.05)]:
        curve_tube("wing_finger", [W(s*0.55,0.42), W(tx*0.72, tz*0.55+0.18), W(tx,tz)],
                   [0.03,0.022,0.008], BRONZE, seg=10)
    cone("wing_claw", W(s*0.78,0.72), 0.045, 0.0, 0.26, BONE,
         rot=(math.radians(-30), math.radians(-s*35), 0))
    sph("wing_joint_gem", W(s*0.55,0.42), 0.045, GEM)
wing(-1); wing(1)

# ---- cape: folded cloth grid behind torso ----
def cape():
    cols, rows = 17, 15
    verts, faces = [], []
    for j in range(rows):
        v = j/(rows-1)
        for i in range(cols):
            u = i/(cols-1)*2-1
            x = u*(0.52+0.55*v)
            y = 0.34 + 0.55*v + 0.10*math.sin(u*math.pi*3.5)*(0.3+v)
            z = 3.18 - 2.55*v + 0.06*math.cos(u*math.pi*2)*v
            if j == rows-1:
                z += 0.16*abs(math.sin(u*math.pi*2.5))  # tattered hem
            verts.append((x, y, z))
    for j in range(rows-1):
        for i in range(cols-1):
            a = j*cols+i
            faces.append((a, a+1, a+1+cols, a+cols))
    mesh = bpy.data.meshes.new("cape"); mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new("cape", mesh); bpy.context.collection.objects.link(o)
    sol = o.modifiers.new("Solidify", 'SOLIDIFY'); sol.thickness = 0.018
    return finish(o, CLOTH, bevel=0, subsurf=1)
cape()
for s in (-1, 1):
    sph("cape_clasp", (s*0.34, -0.34, 3.10), 0.055, GOLD, scale=(1, 0.55, 1))
    curve_tube("cape_chain", [(s*0.34,-0.36,3.10),(s*0.17,-0.46,3.02),(0,-0.48,3.04)],
               [0.016,0.014,0.016], GOLD, seg=8)

# ---- greatsword: planted, angled, glowing fuller, right gauntlet gripping ----
# blade from tip (ground) to guard; build along +Z then tilt whole group via parts
tip = Vector((-1.06, -0.62, 0.03)); guard_c = Vector((-0.84, -0.40, 1.72))
axis = (guard_c - tip); blen = axis.length; axis_n = axis.normalized()
# blade as extruded diamond-ish polygon, oriented with quaternion
blade_pts = [(-0.085,0),(0.085,0),(0.065,blen*0.82),(0,blen),(-0.065,blen*0.82)]
# plate() builds in XY extruded Z; we need length along local Y -> rotate after
b = plate("greatsword_blade", blade_pts, 0.045, STEEL, loc=tuple(tip), bevel=0.008)
b.rotation_mode = 'QUATERNION'
# local +Y should map to axis_n, local +Z roughly toward camera (-Y world)
q = Vector((0,1,0)).rotation_difference(axis_n)
b.rotation_quaternion = q
# glowing fuller strip along blade center, camera side
f1 = tip + axis_n*0.18 + Vector((0,-0.035,0)); f2 = tip + axis_n*(blen*0.86) + Vector((0,-0.035,0))
tube("sword_fuller_glow", tuple(f1), tuple(f2), 0.016, 0.008, GLOW, seg=10)
for t in (0.3, 0.52, 0.74):  # rune gems along blade
    p = tip + axis_n*(blen*t) + Vector((0,-0.045,0))
    sph("blade_rune", tuple(p), 0.028, GEM, scale=(0.8, 0.45, 1.3))
# guard: curved winged crossguard
side = Vector((1,0,0))
curve_tube("crossguard", [tuple(guard_c-side*0.34+axis_n*0.10), tuple(guard_c-side*0.16),
                          tuple(guard_c), tuple(guard_c+side*0.16),
                          tuple(guard_c+side*0.34+axis_n*0.10)],
           [0.012,0.04,0.055,0.04,0.012], GOLD, seg=12)
sph("guard_gem", tuple(guard_c+Vector((0,-0.06,0))), 0.055, GEM, scale=(1,0.6,1))
grip_top = guard_c + axis_n*0.42
tube("grip", tuple(guard_c), tuple(grip_top), 0.045, 0.04, LEATHER, seg=14)
for i in range(5):
    p = guard_c + axis_n*(0.07+0.075*i)
    torus("grip_wrap", tuple(p), 0.047, 0.011, GOLD, rot=(math.radians(90)-0.13, 0, 0), scale=(1,1,0.8))
sph("pommel", tuple(grip_top+axis_n*0.07), 0.075, GOLD, scale=(1,1,1.15))
sph("pommel_gem", tuple(grip_top+axis_n*0.13), 0.045, GEM)
# right gauntlet gripping (wrist at (-0.80,-0.34,1.92) ~ grip mid)
grip_mid = guard_c + axis_n*0.22
sph("gauntlet_r", tuple(grip_mid+Vector((0.02,0.03,0.02))), 0.125, DARK, scale=(0.95,1.0,1.15))
for i in range(4):
    a = math.radians(-50+38*i)
    p = grip_mid + Vector((0.075*math.cos(a), -0.055, 0.09*math.sin(a)+0.02*i))
    sph("finger_r", tuple(p), 0.032, DARK2, scale=(1,1,1.35))
cone("gauntlet_r_spike", tuple(grip_mid+Vector((-0.14,0.05,0.10))), 0.04, 0.0, 0.2, STEEL,
     rot=(0, math.radians(-70), 0))

# =====================================================================
# SCENE: Lorencia-inspired gate, torches, wet stone, embers
# =====================================================================
CUR[0] = SCENE
bpy.ops.mesh.primitive_circle_add(radius=9, vertices=48, location=(0,0,0), fill_type='NGON')
ground = bpy.context.object; ground.name = "ground"
finish(ground, GROUND, bevel=0, subsurf=0)
# cracked plaza rings + scattered stones
for R in (1.6, 2.3):
    torus("plaza_ring", (0,0,0.012), R, 0.022, BRONZE, scale=(1,1,0.35))
for i in range(26):
    a = random.uniform(0, 2*math.pi); r = random.uniform(1.5, 4.6)
    sph("rubble", (r*math.cos(a), r*math.sin(a), 0.03), random.uniform(0.05,0.16),
        STONE_D, scale=(1, random.uniform(0.6,1), 0.45),
        rot=(0,0,random.uniform(0,3)))
# gate: two pillars + arch + broken top, behind character (+Y)
for s in (-1, 1):
    box("pillar_base", (s*2.6, 3.4, 0.35), (0.55, 0.55, 0.35), STONE, bevel=0.04)
    lathe("pillar", [(0.42,0),(0.36,0.3),(0.33,2.2),(0.38,2.7),(0.46,2.95)], STONE,
          loc=(s*2.6, 3.4, 0.65), seg=24)
    box("pillar_cap", (s*2.6, 3.4, 3.78), (0.58, 0.58, 0.20), STONE_D, bevel=0.04)
    sph("pillar_orb", (s*2.6, 3.4, 4.12), 0.24, BRONZE)
    # banner
    plate("banner", [(-0.34,0),(0.34,0),(0.30,-1.5),(0,-1.85),(-0.30,-1.5)], 0.02, CLOTH,
          loc=(s*2.6, 2.86, 3.55), bevel=0.006)
    torus("banner_emblem", (s*2.6, 2.82, 2.95), 0.17, 0.025, GOLD, rot=(math.radians(90),0,0))
    # torch on pillar front
    tube("torch_stick", (s*2.15, 2.95, 1.9), (s*2.05, 2.78, 2.45), 0.035, 0.05, BRONZE, seg=10)
    cone("torch_cup", (s*2.05, 2.78, 2.52), 0.11, 0.05, 0.16, BRONZE)
    sph("torch_flame", (s*2.05, 2.78, 2.78), 0.13, FLAME, scale=(0.75, 0.75, 1.7))
    sph("torch_flame_core", (s*2.05, 2.78, 2.70), 0.07, EYE, scale=(0.8, 0.8, 1.5))
# arch curve of stone blocks
for i in range(13):
    a = math.radians(8 + i*(164/12))
    x, z = 2.6*math.cos(a), 3.95 + 1.55*math.sin(a)
    if i in (6,):  # broken keystone gap offset
        z -= 0.13
    box("arch_block", (x, 3.4, z), (0.34, 0.5, 0.30), STONE if i%2 else STONE_D,
        rot=(0, 0, a-math.pi/2), bevel=0.035)
sph("arch_gem", (0, 2.86, 5.28), 0.14, GEM, scale=(0.8, 0.5, 1.2))
# distant Lorencia rooftops / towers silhouettes
for (x, y, w, h) in [(-5.2,6.5,1.6,2.6),(-3.6,7.5,1.2,3.4),(3.8,7.2,1.4,3.0),
                     (5.4,6.2,1.7,2.3),(0.2,8.6,2.2,4.2),(-6.6,5.2,1.3,1.9),(6.8,5.0,1.3,2.0)]:
    box("tower", (x, y, h/2), (w/2, w/2, h/2), STONE_D, bevel=0.03)
    cone("roof", (x, y, h+0.45), w*0.72, 0.02, 0.95, CLOTH, seg=4,
         rot=(0,0,math.radians(45)), scale=(1,1,1))
    for wy in range(int(h//0.8)):
        if random.random() < 0.75:
            box("window_glow", (x+random.uniform(-w/4,w/4), y-w/2-0.02, 0.6+0.8*wy),
                (0.07, 0.02, 0.11), FLAME, bevel=0.005)
# side braziers
for s in (-1, 1):
    lathe("brazier", [(0.30,0),(0.12,0.18),(0.10,0.55),(0.34,0.78),(0.38,0.9)], BRONZE,
          loc=(s*2.05, -0.9, 0), seg=20)
    sph("brazier_flame", (s*2.05, -0.9, 1.12), 0.20, FLAME, scale=(1, 1, 1.35))
    sph("brazier_core", (s*2.05, -0.9, 1.02), 0.11, EYE, scale=(1, 1, 1.2))
# colossal golden tree behind the gate (Stephen's reference presentation)
BARK = mat("TreeBark", (0.09, 0.07, 0.05), 0.0, 0.9, noise=0.9, nscale=4)
LEAF = mat("GoldenLeaves", (0.45, 0.30, 0.06), 0.25, 0.55, emission=(0.9, 0.55, 0.12), estr=0.55, noise=0.8, nscale=16)
LEAF2 = mat("GoldenLeavesBright", (0.62, 0.42, 0.10), 0.3, 0.5, emission=(1.0, 0.68, 0.18), estr=0.9, noise=0.8, nscale=20)
curve_tube("tree_trunk", [(0,8.2,-0.2),(0.25,8.0,1.8),(-0.15,7.9,3.8),(0.1,7.8,5.6)],
           [1.05,0.85,0.62,0.45], BARK, seg=16)
for s in (-1,1):
    curve_tube("tree_root", [(s*0.4,8.0,0.7),(s*1.7,7.4,0.25),(s*3.0,6.9,0.05)],
               [0.42,0.28,0.10], BARK, seg=12)
    curve_tube("tree_branch", [(0,7.9,4.6),(s*1.8,7.7,5.8),(s*3.6,7.5,6.6)],
               [0.34,0.22,0.10], BARK, seg=12)
    curve_tube("tree_branch2", [(0,7.85,5.4),(s*1.3,7.6,6.9),(s*2.7,7.4,7.7)],
               [0.26,0.16,0.07], BARK, seg=12)
for i in range(30):  # canopy clusters
    a = random.uniform(0, 2*math.pi); rr = random.uniform(0, 3.9)
    cx, cy = rr*math.cos(a), 7.7+random.uniform(-0.5,0.5)
    cz = 7.3 - (rr*rr)*0.16 + random.uniform(-0.45,0.55)
    sph("canopy", (cx, cy, cz), random.uniform(0.55,1.05),
        LEAF if i%3 else LEAF2, scale=(1.25,0.8,0.72))
for i in range(14):  # hanging vines / moss strands
    x = random.uniform(-3.6,3.6); z0 = random.uniform(5.6,7.0)
    curve_tube("vine", [(x,7.35,z0),(x+random.uniform(-0.15,0.15),7.25,z0-0.9),
                        (x+random.uniform(-0.25,0.25),7.2,z0-random.uniform(1.4,2.2))],
               [0.022,0.016,0.006], BARK, seg=8)
for i in range(36):  # falling golden leaves
    sph("gold_leaf", (random.uniform(-4.2,4.2), random.uniform(-1.5,4.5), random.uniform(0.3,5.6)),
        random.uniform(0.014,0.034), LEAF2, scale=(1.4,0.5,0.8),
        rot=(random.uniform(0,3),random.uniform(0,3),random.uniform(0,3)))
# embers
for i in range(42):
    sph("ember", (random.uniform(-3.4,3.4), random.uniform(-2.2,2.6), random.uniform(0.15,4.4)),
        random.uniform(0.008,0.026), EMBER)
# fog volume
bpy.ops.mesh.primitive_cube_add(location=(0, 2.2, 2.0))
fog = bpy.context.object; fog.name = "fog"; fog.scale = (7, 5.5, 2.6)
apply_scale(fog)
fm = bpy.data.materials.new("FogVolume"); fm.use_nodes = True
nt = fm.node_tree; nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
vol = nt.nodes.new("ShaderNodeVolumePrincipled")
vol.inputs["Density"].default_value = 0.028
vol.inputs["Color"].default_value = (0.55, 0.48, 0.42, 1)
vol.inputs["Anisotropy"].default_value = 0.5
nt.links.new(vol.outputs[0], out.inputs["Volume"])
fog.data.materials.append(fm)
link(fog)

# ---------- world / lights / camera ----------
world = bpy.data.worlds.new("World"); bpy.context.scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.012, 0.016, 0.03, 1)
bg.inputs[1].default_value = 0.55

def light(name, typ, loc, energy, color, size=1.0, rot=None, target=(0,0,2.0)):
    ld = bpy.data.lights.new(name, typ); ld.energy = energy; ld.color = color
    if typ == 'AREA': ld.shape = 'DISK'; ld.size = size
    if typ == 'SUN': ld.angle = 0.12
    if typ == 'POINT': ld.use_shadow = False
    o = bpy.data.objects.new(name, ld); bpy.context.collection.objects.link(o)
    o.location = loc
    if rot: o.rotation_euler = rot
    else:
        d = Vector(target) - Vector(loc)
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = Vector((0,0,-1)).rotation_difference(d.normalized())
    return o

light("KeyGolden", 'AREA', (-4.5, -5.5, 6.5), 1400, (1.0, 0.72, 0.42), size=4.5)
light("RimCool", 'AREA', (4.5, 4.0, 5.5), 1100, (0.45, 0.62, 1.0), size=4.0)
light("FillFront", 'AREA', (1.5, -6.5, 2.2), 320, (0.75, 0.8, 0.95), size=5.0)
light("SwordGlowLight", 'POINT', (-0.95, -0.85, 1.1), 60, (0.5, 0.75, 1.0))
light("TorchL", 'POINT', (-2.05, 2.5, 2.8), 90, (1.0, 0.5, 0.14))
light("TorchR", 'POINT', (2.05, 2.5, 2.8), 90, (1.0, 0.5, 0.14))
light("BrazierL", 'POINT', (-2.05, -0.9, 1.3), 55, (1.0, 0.45, 0.12))
light("BrazierR", 'POINT', (2.05, -0.9, 1.3), 55, (1.0, 0.45, 0.12))
light("EyeLight", 'POINT', (0, -0.7, 3.55), 7, (1.0, 0.3, 0.05))
light("TreeGlow", 'POINT', (0, 5.6, 6.4), 260, (1.0, 0.68, 0.25))

cam_data = bpy.data.cameras.new("Camera"); cam_data.lens = 52
cam = bpy.data.objects.new("Camera", cam_data); bpy.context.collection.objects.link(cam)
cam.location = (1.15, -8.6, 2.55)
d = Vector((0, 0, 2.02)) - cam.location
cam.rotation_mode = 'QUATERNION'
cam.rotation_quaternion = Vector((0,0,-1)).rotation_difference(d.normalized())
bpy.context.scene.camera = cam

# ---------- render ----------
scene = bpy.context.scene
scene.render.resolution_x = 960 if PREVIEW else 1920
scene.render.resolution_y = 720 if PREVIEW else 1440
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
scene.view_settings.exposure = 0.15
if PREVIEW:
    fog.hide_render = True  # volume is the slow part; final render keeps it
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.08
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transparent_max_bounces = 2
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.use_denoising = True
    scene.cycles.device = 'CPU'
    scene.render.resolution_x = 768
    scene.render.resolution_y = 576
    scene.render.filepath = os.path.join(OUT, "preview.png")
else:
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 36
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.045
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 3
    scene.cycles.transparent_max_bounces = 2
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.use_light_tree = False
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 2
    scene.cycles.use_denoising = True
    scene.cycles.device = 'CPU'
    scene.render.filepath = os.path.join(OUT, "dark-knight-redesign-prototype.png")
scene.render.image_settings.file_format = 'PNG'
print("BUILD_DONE objects=", len(bpy.data.objects), flush=True)
if not PREVIEW:
    # poly count (evaluated, character only)
    dg = bpy.context.evaluated_depsgraph_get()
    tris = 0; objs = 0
    for o in CHAR.objects:
        if o.type != 'MESH': continue
        objs += 1
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        tris += len(me.loop_triangles)
        ev.to_mesh_clear()
    print(f"CHAR_OBJECTS={objs} CHAR_TRIS={tris}")
    # GLB export: character only
    bpy.ops.object.select_all(action='DESELECT')
    for o in CHAR.objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = next(iter(CHAR.objects))
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, "dark-knight-redesign.glb"),
        export_format='GLB', use_selection=True, export_apply=True,
        export_yup=True)
    print("GLB_DONE")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "dark-knight-redesign.blend"))
    print("BLEND_DONE", flush=True)
bpy.ops.render.render(write_still=True)
print("RENDER_DONE", scene.render.filepath, flush=True)
