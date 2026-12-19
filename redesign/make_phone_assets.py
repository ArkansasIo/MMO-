"""Derive phone-version image assets from the Dark Knight prototype render.
Exact filenames matching the game's web/ folder, into phone-assets/.
Usage: python3 make_phone_assets.py [source_png]
"""
import os, sys
from PIL import Image, ImageEnhance

OUT = os.path.expanduser("~/workspace/mu-online-solo-classic-redesign")
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(OUT, "dark-knight-redesign-prototype.png")
DST = os.path.join(OUT, "phone-assets")
os.makedirs(DST, exist_ok=True)
im = Image.open(SRC).convert("RGB")
W, H = im.size
print("source", SRC, im.size)

def crop_to(img, aspect, cx=0.5, cy=0.5):
    w, h = img.size
    cur = w / h
    if cur > aspect:  # too wide
        nw = int(h * aspect); x0 = int((w - nw) * cx); box = (x0, 0, x0 + nw, h)
    else:
        nh = int(w / aspect); y0 = int((h - nh) * cy); box = (0, y0, w, y0 + nh)
    return img.crop(box)

def save(img, name, size, quality=82):
    out = img.resize(size, Image.LANCZOS)
    out = ImageEnhance.Color(out).enhance(1.04)
    out = ImageEnhance.Contrast(out).enhance(1.03)
    path = os.path.join(DST, name)
    if name.endswith(".jpg"):
        out.save(path, "JPEG", quality=quality, optimize=True, progressive=True)
    else:
        out.save(path, "PNG", optimize=True)
    print(name, size, os.path.getsize(path) // 1024, "KB")

# Character sits centre, head ~upper third. Landscape: keep full figure + wings.
save(crop_to(im, 1920/1080, cx=0.5, cy=0.42), "preloader_screen_bg.jpg", (1920, 1080), 80)
# Square panel: torso/helm/wings crop
save(crop_to(im, 1.0, cx=0.5, cy=0.34), "preloader_panel_bg.jpg", (1024, 1024), 80)
# Portrait splash: full figure vertical
save(crop_to(im, 1170/2532, cx=0.5, cy=0.45), "phone_splash_portrait.jpg", (1170, 2532), 80)
# Icons: tight helm crop. Helm centre approx x=0.50, y=0.16 of frame; crop square around it.
def helm_crop(img, frac=0.34):
    w, h = img.size
    side = int(min(w, h) * frac * 1.6)
    cx, cy = int(w * 0.50), int(h * 0.185)
    x0 = max(0, min(w - side, cx - side // 2))
    y0 = max(0, min(h - side, cy - side // 2))
    return img.crop((x0, y0, x0 + side, y0 + side))

icon = helm_crop(im)
save(icon, "favicon.png", (512, 512))
save(icon, "icon-192.png", (192, 192))
save(icon, "apple-touch-icon.png", (180, 180))
print("DONE", DST)
