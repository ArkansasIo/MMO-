"""Phone UI image assets: title logo, menu panel, loading bar frame.
Derived design language from the Dark Knight redesign (dark dragon plate,
aged gold, blood gems). PIL only — no render dependency.
Outputs to phone-assets/ with exact names for the Space shell.
"""
import os, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

random.seed(11)
OUT = os.path.expanduser("~/workspace/mu-online-solo-classic-redesign/phone-assets")
os.makedirs(OUT, exist_ok=True)
SERIF_BLACK = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Black.ttf"
SERIF_BOLD = "/usr/share/fonts/truetype/noto/NotoSerifDisplay-Bold.ttf"

GOLD_HI = (255, 226, 150); GOLD = (212, 160, 62); GOLD_DK = (122, 82, 24)
BRONZE = (140, 96, 44); INK = (12, 10, 8); GEM = (196, 24, 32)

def gradient_text(text, font, spacing=0):
    """Render text with vertical gold gradient + dark engraved outline."""
    tmp = Image.new("RGBA", (10, 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    widths = [d.textlength(c, font=font) for c in text]
    w = int(sum(widths) + spacing * (len(text) - 1)) + 40
    asc, desc = font.getmetrics(); h = asc + desc + 40
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    x = 20
    for c, cw in zip(text, widths):
        md.text((x, 20), c, font=font, fill=255)
        x += cw + spacing
    grad = Image.new("RGBA", (w, h))
    gd = ImageDraw.Draw(grad)
    for y in range(h):
        t = y / max(1, h - 1)
        if t < 0.42:
            c = tuple(int(GOLD_HI[i] + (GOLD[i]-GOLD_HI[i]) * (t/0.42)) for i in range(3))
        elif t < 0.55:
            c = tuple(int(GOLD[i] + (GOLD_DK[i]-GOLD[i]) * ((t-0.42)/0.13)) for i in range(3))
        else:
            c = tuple(int(GOLD_DK[i] + (GOLD[i]-GOLD_DK[i]) * ((t-0.55)/0.45)) for i in range(3))
        gd.line([(0, y), (w, y)], fill=(*c, 255))
    # speckle the gold (aged metal)
    px = grad.load()
    for _ in range(w * h // 90):
        gx, gy = random.randrange(w), random.randrange(h)
        r, g, b, a = px[gx, gy]
        f = random.uniform(0.72, 1.12)
        px[gx, gy] = (min(255,int(r*f)), min(255,int(g*f)), min(255,int(b*f)), a)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    # engraved dark outline: dilated mask in near-black, then offset highlight
    dil = mask.filter(ImageFilter.MaxFilter(9))
    out.paste(Image.new("RGBA", (w, h), (*INK, 255)), (0, 0), dil)
    hi = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    hi.paste(Image.new("RGBA", (w, h), (255, 240, 190, 160)), (0, -3), mask)
    out.alpha_composite(hi)
    out.paste(grad, (0, 0), mask)
    return out

def wing(draw, cx, cy, s, scale=1.0):
    """Layered feather wing sweeping outward from emblem centre."""
    for row in range(3):
        n = 7 - row
        for i in range(n):
            t = i / max(1, n - 1)
            ang = math.radians(168 - 62 * t) if s < 0 else math.radians(12 + 62 * t)
            length = (330 - 58 * row) * scale * (0.72 + 0.38 * math.sin(t * math.pi * 0.85))
            bx = cx + s * (46 + 26 * row) * scale
            by = cy + (row * 30 - 8) * scale
            ex = bx + math.cos(ang) * length * (1 if s > 0 else -1) * (1 if s > 0 else 1)
            ex = bx + s * abs(math.cos(ang)) * length
            ey = by - math.sin(math.radians(62 * t)) * length * 0.52 + row * 16 * scale
            wdt = (30 - 5 * row) * scale
            # feather as tapered polygon
            mx, my = (bx + ex) / 2, (by + ey) / 2 - 14 * scale
            dx, dy = ex - bx, ey - by
            L = max(1, math.hypot(dx, dy)); nx, ny = -dy / L, dx / L
            pts = [(bx, by), (mx + nx * wdt, my + ny * wdt), (ex, ey),
                   (mx - nx * wdt * 0.55, my - ny * wdt * 0.55)]
            shade = 1.0 - 0.16 * row - 0.1 * t
            fill = tuple(int(c * shade) for c in (96, 68, 30)) + (255,)
            draw.polygon(pts, fill=fill, outline=(38, 26, 10, 255), width=max(2, int(3*scale)))
            draw.line([(bx, by), (ex, ey)], fill=(226, 182, 96, 220), width=max(2, int(3*scale)))

def gem(draw, cx, cy, r):
    draw.polygon([(cx, cy-r), (cx+r*0.72, cy), (cx, cy+r), (cx-r*0.72, cy)],
                 fill=(*GEM, 255), outline=(255, 190, 150, 255), width=3)
    draw.polygon([(cx, cy-r), (cx+r*0.34, cy-r*0.1), (cx, cy+r*0.35), (cx-r*0.34, cy-r*0.1)],
                 fill=(255, 92, 96, 235))

def rivet(draw, cx, cy, r=7):
    draw.ellipse([cx-r, cy-r, cx+r, cy+r], fill=(*GOLD, 255), outline=(60, 40, 12, 255), width=2)
    draw.ellipse([cx-r*0.4, cy-r*0.55, cx+r*0.15, cy-r*0.05], fill=(255, 238, 190, 255))

# ---------------- title logo 2400x920 transparent ----------------
W, H = 2400, 920
logo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(logo)
# soft dark halo behind text for readability on bright scenes
halo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
hd = ImageDraw.Draw(halo)
hd.ellipse([W*0.06, H*0.08, W*0.94, H*0.96], fill=(0, 0, 0, 72))
logo.alpha_composite(halo.filter(ImageFilter.GaussianBlur(46)))
d = ImageDraw.Draw(logo)
cx = W // 2
wing(d, cx, 250, -1, 1.55); wing(d, cx, 250, 1, 1.55)
# central emblem: ring + gem + crown spikes
d.ellipse([cx-92, 138, cx+92, 322], outline=(*GOLD, 255), width=13)
d.ellipse([cx-70, 160, cx+70, 300], outline=(*BRONZE, 255), width=5)
gem(d, cx, 230, 62)
for dx in (-58, 0, 58):
    d.polygon([(cx+dx-17, 150), (cx+dx, 88 if dx == 0 else 108), (cx+dx+17, 150)],
              fill=(*GOLD, 255), outline=(60, 40, 12, 255), width=3)
# MU ONLINE
t1 = gradient_text("LORENCIA", ImageFont.truetype(SERIF_BLACK, 320), spacing=14)
logo.alpha_composite(t1, ((W - t1.width)//2, 318))
# gold rules + SOLO CLASSIC
d = ImageDraw.Draw(logo)
y = 742
d.line([(cx-830, y), (cx-620, y)], fill=(*GOLD, 255), width=6)
d.line([(cx+620, y), (cx+830, y)], fill=(*GOLD, 255), width=6)
gem(d, cx-862, y, 20); gem(d, cx+862, y, 20)
t2 = gradient_text("SOLO CLASSIC", ImageFont.truetype(SERIF_BOLD, 118), spacing=34)
logo.alpha_composite(t2, ((W - t2.width)//2, 668))
t3 = gradient_text("0.97K", ImageFont.truetype(SERIF_BOLD, 72), spacing=22)
logo.alpha_composite(t3, ((W - t3.width)//2, 812))
logo.save(os.path.join(OUT, "title_logo.png"), optimize=True)
print("title_logo.png", logo.size, os.path.getsize(os.path.join(OUT, "title_logo.png"))//1024, "KB")

import sys
if "--logo-only" in sys.argv:
    print("LOGO_ONLY_DONE"); raise SystemExit
# ---------------- menu panel 1024x1024 (9-slice friendly, slice=96) ----------------
S = 1024
stone = Image.new("RGB", (S, S), (26, 25, 30))
px = stone.load()
for yy in range(S):
    for xx in range(S):
        n = random.uniform(-13, 13) + 9*math.sin(xx/57.0)*math.sin(yy/71.0)
        v = int(30 + n + 14*(1 - abs(xx-S/2)/(S/2)) * 0.4)
        px[xx, yy] = (v, v-1, v+5)
stone = stone.filter(ImageFilter.GaussianBlur(1.1))
d = ImageDraw.Draw(stone, "RGBA")
for _ in range(46):  # cracks / stains
    x, y = random.randrange(S), random.randrange(S)
    pts = [(x, y)]
    for _ in range(random.randrange(3, 8)):
        x += random.randint(-46, 46); y += random.randint(-30, 30); pts.append((x, y))
    d.line(pts, fill=(10, 10, 13, random.randint(50, 110)), width=random.randint(1, 3))
for _ in range(260):  # gold-fleck dust
    x, y = random.randrange(S), random.randrange(S)
    d.point((x, y), fill=(150, 116, 58, random.randint(24, 70)))
# vignette
vig = Image.new("L", (S, S), 0); vd = ImageDraw.Draw(vig)
vd.ellipse([-S*0.25, -S*0.25, S*1.25, S*1.25], fill=255)
vig = vig.filter(ImageFilter.GaussianBlur(180))
stone = Image.composite(stone, Image.new("RGB", (S, S), (8, 8, 11)), vig)
d = ImageDraw.Draw(stone, "RGBA")
# double gold border (uniform => 9-slice at 96px)
d.rectangle([26, 26, S-27, S-27], outline=(*GOLD_DK, 255), width=10)
d.rectangle([44, 44, S-45, S-45], outline=(*GOLD, 255), width=4)
d.rectangle([60, 60, S-61, S-61], outline=(*BRONZE, 200), width=2)
# corner ornaments
for (ox, oy, sx, sy) in [(26,26,1,1),(S-27,26,-1,1),(26,S-27,1,-1),(S-27,S-27,-1,-1)]:
    d.polygon([(ox, oy), (ox+sx*118, oy), (ox, oy+sy*118)], fill=(44, 34, 18, 255),
              outline=(*GOLD, 255), width=4)
    gem(d, ox+sx*44, oy+sy*44, 21)
    rivet(d, ox+sx*92, oy+sy*18, 7); rivet(d, ox+sx*18, oy+sy*92, 7)
for t in (0.25, 0.5, 0.75):  # edge rivets
    rivet(d, int(S*t), 35, 7); rivet(d, int(S*t), S-36, 7)
    rivet(d, 35, int(S*t), 7); rivet(d, S-36, int(S*t), 7)
# faint centre emblem watermark
d.ellipse([S/2-190, S/2-190, S/2+190, S/2+190], outline=(212, 160, 62, 34), width=10)
wing(d, S//2, S//2-40, -1, 0.62); wing(d, S//2, S//2-40, 1, 0.62)
stone.save(os.path.join(OUT, "menu_panel.png"), optimize=True)
print("menu_panel.png", stone.size, os.path.getsize(os.path.join(OUT, "menu_panel.png"))//1024, "KB")

# ---------------- loading bar frame 1600x220 transparent centre ----------------
W, H = 1600, 220
bar = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(bar)
# stone body
body = Image.new("RGBA", (W, H), (0, 0, 0, 0)); bd = ImageDraw.Draw(body)
bd.rounded_rectangle([46, 46, W-47, H-47], radius=34, fill=(24, 23, 29, 255))
noise = Image.new("L", (W, H))
np_ = noise.load()
for yy in range(H):
    for xx in range(W):
        np_[xx, yy] = int(128 + random.uniform(-46, 46))
noise = noise.filter(ImageFilter.GaussianBlur(1.2))
body.putalpha(Image.composite(body.split()[3], Image.new("L", (W, H), 0),
                              body.split()[3]))
bar.alpha_composite(body)
d = ImageDraw.Draw(bar)
d.rounded_rectangle([46, 46, W-47, H-47], radius=34, outline=(*GOLD_DK, 255), width=12)
d.rounded_rectangle([66, 66, W-67, H-67], radius=24, outline=(*GOLD, 255), width=5)
# transparent fill window (Space animates gold fill underneath): x 104..1496, y 84..136
d.rounded_rectangle([104, 84, W-105, H-85], radius=16, fill=(0, 0, 0, 0))
# punch the window truly transparent
mask = Image.new("L", (W, H), 255); md = ImageDraw.Draw(mask)
md.rounded_rectangle([104, 84, W-105, H-85], radius=16, fill=0)
bar.putalpha(Image.composite(bar.split()[3], Image.new("L", (W, H), 0), mask))
d = ImageDraw.Draw(bar)
d.rounded_rectangle([104, 84, W-105, H-85], radius=16, outline=(*BRONZE, 255), width=4)
# endcap emblems: winged gems
for s, ex in [(-1, 98), (1, W-98)]:
    d.ellipse([ex-52, H/2-52, ex+52, H/2+52], fill=(36, 28, 16, 255),
              outline=(*GOLD, 255), width=7)
    gem(d, ex, H//2, 34)
    for i in range(3):  # spikes
        a = math.radians(-40 + 40*i)
        x2 = ex + s*math.cos(a)*86; y2 = H/2 + math.sin(a)*78
        d.polygon([(ex+s*38, H/2-14), (x2, y2), (ex+s*38, H/2+14)],
                  fill=(*BRONZE, 255), outline=(50, 34, 12, 255), width=3)
for t in (0.2, 0.35, 0.5, 0.65, 0.8):
    rivet(d, int(W*t), 56, 7); rivet(d, int(W*t), H-57, 7)
bar.save(os.path.join(OUT, "loading_bar_frame.png"), optimize=True)
print("loading_bar_frame.png", bar.size,
      os.path.getsize(os.path.join(OUT, "loading_bar_frame.png"))//1024, "KB",
      "fill window x104..1496 y84..136")
print("DONE", OUT)
