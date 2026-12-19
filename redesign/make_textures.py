"""Tileable CGI texture set for Lorencia world redesign.
Direction: gothic ruins / golden tree / saturated zones / dark mood
(Elden Ring + WoW + Dark Souls inspired, original expression) + Norse
mythology (runes, Yggdrasil, Asgard/Valhalla motifs, fjords/snow).
All textures 1024x1024, seamless tiling (periodic noise + wrap drawing).
Outputs world/textures/*.jpg (+ rune_stone normal-ish height as _height.png).
No ship, no MU branding.
"""
import os, random, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

random.seed(31); np.random.seed(31)
OUT = os.path.expanduser("~/workspace/mu-online-solo-classic-redesign/world/textures")
os.makedirs(OUT, exist_ok=True)
S = 1024

def periodic_noise(octaves=((4,1.0),(8,0.55),(16,0.3),(32,0.16),(64,0.08))):
    """Seamless value noise via random Fourier-ish sine sums, range ~0..1."""
    y, x = np.mgrid[0:S, 0:S].astype(np.float64)
    out = np.zeros((S, S)); amp_sum = 0
    for freq, amp in octaves:
        for _ in range(6):
            fx = random.randint(-freq, freq); fy = random.randint(-freq, freq)
            if fx == 0 and fy == 0: continue
            ph = random.uniform(0, 2*math.pi)
            out += amp * np.sin(2*math.pi*(fx*x+fy*y)/S + ph)
            amp_sum += amp
    out /= max(amp_sum, 1e-6)
    return 0.5 + 0.5*out

def colorize(n, stops):
    """stops: [(pos,(r,g,b)),...] -> RGB array."""
    img = np.zeros((S, S, 3))
    for i in range(len(stops)-1):
        p0, c0 = stops[i]; p1, c1 = stops[i+1]
        m = (n >= p0) & (n <= p1)
        t = np.clip((n-p0)/max(p1-p0, 1e-6), 0, 1)
        for ch in range(3):
            img[..., ch] = np.where(m, c0[ch]+(c1[ch]-c0[ch])*t, img[..., ch])
    img[n < stops[0][0]] = stops[0][1]; img[n > stops[-1][0]] = stops[-1][1]
    return img

def save(arr, name, q=88):
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    im.save(os.path.join(OUT, name), quality=q, optimize=True, progressive=True)
    print(name, os.path.getsize(os.path.join(OUT, name))//1024, "KB")

def wrap_draw(im, fn):
    """Run draw fn at 9 offsets so shapes tile seamlessly."""
    for dx in (-S, 0, S):
        for dy in (-S, 0, S):
            fn(ImageDraw.Draw(im, "RGBA" if im.mode=="RGBA" else im.mode), dx, dy)
    return im

# --- Lorencia wet stone bricks (gothic plaza/walls) ---
n = periodic_noise()
arr = colorize(n, [(0,(38,40,48)),(0.45,(74,76,86)),(0.75,(104,102,98)),(1,(138,130,112))])
im = Image.fromarray(arr.astype(np.uint8))
bh, bw = 128, 256
def bricks(d, dx, dy):
    for row in range(S//bh):
        off = (row % 2) * bw//2
        for col in range(-1, S//bw+1):
            x, y = col*bw+off+dx, row*bh+dy
            shade = random.randint(-14, 14)
            d.rectangle([x+5, y+5, x+bw-6, y+bh-6],
                        fill=(96+shade, 96+shade, 100+shade, 70),
                        outline=(16,16,20,255), width=7)
            d.line([(x+8, y+bh-12), (x+bw-10, y+bh-12)], fill=(20,20,26,180), width=4)
            d.line([(x+8, y+10), (x+bw-10, y+10)], fill=(190,185,170,90), width=3)
wrap_draw(im, bricks)
im = im.filter(ImageFilter.GaussianBlur(0.7))
# wet sheen streaks + gold dust in cracks
d = ImageDraw.Draw(im, "RGBA")
for _ in range(500):
    x, y = random.randrange(S), random.randrange(S)
    d.point((x, y), fill=(212,170,84,random.randint(40,130)))
im.save(os.path.join(OUT, "lorencia_stone.jpg"), quality=88, optimize=True, progressive=True)
print("lorencia_stone.jpg", os.path.getsize(os.path.join(OUT,"lorencia_stone.jpg"))//1024, "KB")

# --- Marble with gold veins (Asgard/Valhalla halls, Lorencia church) ---
y, x = np.mgrid[0:S, 0:S].astype(np.float64)
warp = periodic_noise(((3,1.0),(6,0.5),(12,0.25)))
vein = np.abs(np.sin(2*math.pi*(3*x+2*y)/S + warp*9.0))
vein = np.power(1-vein, 14)
base = colorize(periodic_noise(), [(0,(52,54,66)),(0.5,(96,98,112)),(1,(150,148,142))])
gold = np.array([212, 164, 70], dtype=np.float64)
arr = base*(1-vein[..., None]*0.9) + gold*(vein[..., None]*0.9)
save(arr, "marble_gold.jpg")

# --- Dark wood planks (Noria houses, bridges, doors) ---
n = periodic_noise(((6,0.6),(24,0.35),(64,0.2)))
grain = 0.5+0.5*np.sin(2*math.pi*(y*0.9)/18.0 + n*7.0)
arr = colorize(0.35*grain+0.65*n, [(0,(34,20,11)),(0.5,(78,50,28)),(1,(122,86,50))])
im = Image.fromarray(np.clip(arr,0,255).astype(np.uint8))
def planks(d, dx, dy):
    for row in range(6):
        yy = row*(S//6)+dy
        d.line([(dx, yy), (dx+S, yy)], fill=(14,8,4,255), width=8)
        seam = (row*373) % S + dx
        d.line([(seam, yy), (seam, yy+S//6)], fill=(14,8,4,220), width=6)
        for nx in (60, S-60):
            d.ellipse([dx+nx-7, yy+22, dx+nx+7, yy+36], fill=(30,30,34,255),
                      outline=(150,120,70,255), width=2)
wrap_draw(im, planks)
im.save(os.path.join(OUT, "dark_wood.jpg"), quality=88, optimize=True, progressive=True)
print("dark_wood.jpg", os.path.getsize(os.path.join(OUT,"dark_wood.jpg"))//1024, "KB")

# --- Wet ground / mud + stone (Lorencia fields, Dungeon) ---
n = periodic_noise()
arr = colorize(n, [(0,(22,24,20)),(0.4,(48,50,40)),(0.7,(76,74,62)),(1,(104,100,84))])
im = Image.fromarray(arr.astype(np.uint8))
def stones(d, dx, dy):
    for _ in range(90):
        cx, cy = random.randrange(S)+dx, random.randrange(S)+dy
        r = random.randint(14, 52); sh = random.randint(-16, 20)
        d.ellipse([cx-r, cy-r*0.7, cx+r, cy+r*0.7],
                  fill=(74+sh,76+sh,80+sh,105), outline=(24,26,24,200), width=3)
        d.arc([cx-r*0.7, cy-r*0.55, cx+r*0.5, cy+r*0.3], 180, 320,
              fill=(185,192,198,70), width=4)
wrap_draw(im, stones)
im = im.filter(ImageFilter.GaussianBlur(0.8))
im.save(os.path.join(OUT, "wet_ground.jpg"), quality=88, optimize=True, progressive=True)
print("wet_ground.jpg", os.path.getsize(os.path.join(OUT,"wet_ground.jpg"))//1024, "KB")

# --- Devias snow / ice (fjords) ---
n = periodic_noise(((4,0.7),(12,0.4),(40,0.22),(90,0.12)))
arr = colorize(n, [(0,(120,150,190)),(0.45,(175,198,228)),(0.8,(222,234,248)),(1,(250,252,255))])
im = Image.fromarray(arr.astype(np.uint8))
def cracks(d, dx, dy):
    for _ in range(26):
        x0, y0 = random.randrange(S)+dx, random.randrange(S)+dy
        pts = [(x0, y0)]
        for _ in range(random.randrange(3,7)):
            x0 += random.randint(-90,90); y0 += random.randint(-50,50); pts.append((x0,y0))
        d.line(pts, fill=(90,140,190,150), width=3)
        d.line([(px+3,py+3) for px,py in pts], fill=(255,255,255,160), width=2)
wrap_draw(im, cracks)
d = ImageDraw.Draw(im, "RGBA")
for _ in range(1400):
    x0, y0 = random.randrange(S), random.randrange(S)
    d.point((x0,y0), fill=(255,255,255,random.randint(120,255)))
im.save(os.path.join(OUT, "devias_snow.jpg"), quality=88, optimize=True, progressive=True)
print("devias_snow.jpg", os.path.getsize(os.path.join(OUT,"devias_snow.jpg"))//1024, "KB")

# --- Noria forest floor (moss, leaves, fairy glow flecks) ---
n = periodic_noise()
arr = colorize(n, [(0,(14,30,16)),(0.45,(30,66,32)),(0.78,(62,104,44)),(1,(110,140,58))])
im = Image.fromarray(arr.astype(np.uint8))
def leaves(d, dx, dy):
    for _ in range(420):
        cx, cy = random.randrange(S)+dx, random.randrange(S)+dy
        r = random.randint(7, 22); a = random.uniform(0, math.pi)
        col = random.choice([(46,96,40),(74,124,46),(120,140,52),(150,110,44),(36,74,34)])
        pts = [(cx+math.cos(a)*r, cy+math.sin(a)*r*0.45),
               (cx+math.cos(a+2.2)*r*0.5, cy+math.sin(a+2.2)*r*0.3),
               (cx-math.cos(a)*r, cy-math.sin(a)*r*0.45),
               (cx+math.cos(a-2.2)*r*0.5, cy+math.sin(a-2.2)*r*0.3)]
        d.polygon(pts, fill=(*col, 190))
wrap_draw(im, leaves)
d = ImageDraw.Draw(im, "RGBA")
for _ in range(260):
    x0, y0 = random.randrange(S), random.randrange(S)
    d.ellipse([x0-2,y0-2,x0+2,y0+2], fill=(150,255,170,random.randint(60,170)))
im = im.filter(ImageFilter.GaussianBlur(0.6))
im.save(os.path.join(OUT, "noria_forest_floor.jpg"), quality=88, optimize=True, progressive=True)
print("noria_forest_floor.jpg", os.path.getsize(os.path.join(OUT,"noria_forest_floor.jpg"))//1024, "KB")

# --- Norse rune stone (Yggdrasil/Valhalla carved slabs, dungeon doors) ---
n = periodic_noise()
arr = colorize(n, [(0,(30,32,40)),(0.5,(62,66,78)),(1,(102,104,110))])
im = Image.fromarray(arr.astype(np.uint8))
height = Image.new("L", (S, S), 128)
RUNES = [  # simple elder-futhark-like stroke sets (original carving motifs)
    [(0,-1,0,1),(0,-1,0.6,-0.4),(0,-0.2,0.6,0.4)],          # fehu-like
    [(0,-1,0,1),(0,-1,0.6,-0.3),(0.6,-0.3,0,0.35)],          # thurisaz-like
    [(0,-1,0,1),(0,-1,0.6,-0.35)],                            # ansuz-like
    [(0,-1,0,1),(0,-1,0.55,-0.45),(0.55,-0.45,0,0.1),(0,0.1,0.55,0.95)],  # raidho-like
    [(0,-1,0,1),(0,-0.5,0.55,0),(0.55,0,0,0.55)],             # kenaz-like
    [(-0.5,-1,0.5,1),(0.5,-1,-0.5,1)],                        # gebo-like
    [(0,-1,0,1),(0,-0.6,0.55,-0.15),(0,0.05,0.55,0.5)],       # hagalaz-ish variant
    [(0,-1,0,1),(-0.5,-0.45,0,0),(0,0,0.5,-0.45)],            # tiwaz-ish variant
]
def rune_grid(d, dx, dy):
    cell = S//4
    for gy in range(4):
        for gx in range(4):
            cx, cy = gx*cell+cell//2+dx, gy*cell+cell//2+dy
            # carved circle + ring
            d.ellipse([cx-92,cy-92,cx+92,cy+92], outline=(18,18,24,255), width=10)
            d.ellipse([cx-92,cy-96,cx+92,cy+88], outline=(170,160,140,110), width=3)
            rune = RUNES[(gy*4+gx) % len(RUNES)]
            for (x1,y1,x2,y2) in rune:
                d.line([(cx+x1*62, cy+y1*72), (cx+x2*62, cy+y2*72)],
                       fill=(16,16,22,255), width=15)
                d.line([(cx+x1*62-3, cy+y1*72-3), (cx+x2*62-3, cy+y2*72-3)],
                       fill=(212,170,84,215), width=5)
wrap_draw(im, rune_grid)
def rune_height(d, dx, dy):
    cell = S//4
    for gy in range(4):
        for gx in range(4):
            cx, cy = gx*cell+cell//2+dx, gy*cell+cell//2+dy
            d.ellipse([cx-92,cy-92,cx+92,cy+92], outline=40, width=10)
            for (x1,y1,x2,y2) in RUNES[(gy*4+gx) % len(RUNES)]:
                d.line([(cx+x1*62, cy+y1*72), (cx+x2*62, cy+y2*72)], fill=30, width=15)
wrap_draw(height, rune_height)
im.save(os.path.join(OUT, "rune_stone.jpg"), quality=88, optimize=True, progressive=True)
height.save(os.path.join(OUT, "rune_stone_height.png"), optimize=True)
print("rune_stone.jpg", os.path.getsize(os.path.join(OUT,"rune_stone.jpg"))//1024, "KB")

# --- Golden canopy / Yggdrasil leaves (roofs, tree crowns, banners) ---
n = periodic_noise(((8,0.6),(24,0.4),(64,0.22)))
arr = colorize(n, [(0,(52,34,8)),(0.45,(120,82,20)),(0.78,(196,142,42)),(1,(246,202,96))])
im = Image.fromarray(arr.astype(np.uint8))
def gold_leaves(d, dx, dy):
    for _ in range(520):
        cx, cy = random.randrange(S)+dx, random.randrange(S)+dy
        r = random.randint(9, 30); a = random.uniform(0, math.pi)
        col = random.choice([(150,104,28),(196,142,42),(232,182,72),(110,76,20),(246,214,120)])
        pts = [(cx+math.cos(a)*r, cy+math.sin(a)*r*0.42),
               (cx+math.cos(a+2.2)*r*0.5, cy+math.sin(a+2.2)*r*0.28),
               (cx-math.cos(a)*r, cy-math.sin(a)*r*0.42),
               (cx+math.cos(a-2.2)*r*0.5, cy+math.sin(a-2.2)*r*0.28)]
        d.polygon(pts, fill=(*col, 205), outline=(70,48,12,140))
wrap_draw(im, gold_leaves)
im.save(os.path.join(OUT, "golden_canopy.jpg"), quality=88, optimize=True, progressive=True)
print("golden_canopy.jpg", os.path.getsize(os.path.join(OUT,"golden_canopy.jpg"))//1024, "KB")
print("TEXTURES_DONE", OUT)
