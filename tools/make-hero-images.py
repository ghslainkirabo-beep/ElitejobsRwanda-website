# Makes the hero pictures (AVIF + WebP + JPG, two sizes each) from your originals. Needs:  pip install pillow
# Usage:  python tools/make-hero-images.py <bk-arena> <job-seekers> <employers>      then:  node build.js
import sys; from PIL import Image
OUT = 'public/img/hero/'
def save(im, name, w):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert('RGB')
    im.save(f'{OUT}{name}-{w}.webp', quality=80, method=6); im.save(f'{OUT}{name}-{w}.jpg', quality=82, optimize=True, progressive=True)
    try: im.save(f'{OUT}{name}-{w}.avif', quality=50, speed=6)
    except Exception: pass
def focus43(im, cx, cy):   # a 4:3 crop around a focal point, as large as possible
    w = min(im.width, im.height * 4 / 3); h = w * 3 / 4; x = min(max(cx - w / 2, 0), im.width - w); y = min(max(cy - h / 2, 0), im.height - h)
    return im.crop((round(x), round(y), round(x + w), round(y + h)))
bk, js, em = (Image.open(p) for p in sys.argv[1:4])
bk = bk.convert('RGB'); bk = bk.crop((0, 0, bk.width, round(bk.width * 9 / 16)))   # 16:9, drops the bottom strip of the source screenshot
for w in (640, 1115): save(bk, 'bk-arena', min(w, bk.width))
for w in (640, 1200): save(focus43(js.convert('RGB'), js.width * .6, js.height * .35), 'job-seekers', w); save(focus43(em.convert('RGB'), em.width * .5, em.height * .5), 'employers', w)
