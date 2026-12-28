"""Muri e pavimenti dalle fotografie CC0 di Poly Haven. Uso: python blender/materiali.py CARTELLA_TX USCITA
Ogni materiale: _d colore, _n rilievo, _a ombra/rugosità/metallo. I muri coprono tutta l'altezza (3,6 m)."""
import sys, os
from PIL import Image, ImageChops, ImageDraw, ImageFilter
SRC, OUT = sys.argv[1:3]; W = 1024; os.makedirs(OUT, exist_ok=True)
def load(n, s, rep=1):
    im = Image.open(f'{SRC}/{n}_{s}.jpg').convert('RGB')
    if rep == 1: return im.resize((W, W), Image.LANCZOS)
    t = W // rep; im = im.resize((t, t), Image.LANCZOS); o = Image.new('RGB', (W, W)); [o.paste(im, (x * t, y * t)) for x in range(rep) for y in range(rep)]; return o
def tint(im, c, sat=1):
    if sat != 1: im = Image.blend(im.convert('L').convert('RGB'), im, sat)
    return ImageChops.multiply(im, Image.new('RGB', im.size, c)) if c else im
def save(k, d, n, a):
    d.save(f'{OUT}/{k}_d.webp', quality=74, method=6); n.resize((768, 768), Image.LANCZOS).save(f'{OUT}/{k}_n.webp', quality=74, method=6); a.resize((512, 512), Image.LANCZOS).save(f'{OUT}/{k}_a.webp', quality=66, method=6)
def one(k, n, rep=1, c=None, sat=1): save(k, tint(load(n, 'd', rep), c, sat), load(n, 'n', rep), load(n, 'a', rep))
def split(k, up, lo, h, rail):  # sopra e sotto diversi, con una cornice in mezzo e il battiscopa
    y = int(W * (1 - h)); out = []
    for s in 'dna':
        a, b = load(up[0], s, up[1]), load(lo[0], s, lo[1])
        if s == 'd': a, b = tint(a, *up[2:]), tint(b, *lo[2:])
        a.paste(b.crop((0, y, W, W)), (0, y)); g = ImageDraw.Draw(a)
        for t, q in ((y - 14, 30), (W - 44, 44)):
            strip = tint(load(lo[0], s, 1), rail if s == 'd' else None).rotate(90).crop((0, 100, W, 100 + q)) if s != 'n' else Image.new('RGB', (W, q), (128, 128, 255)); a.paste(strip, (0, t))
            if s == 'n': g.rectangle((0, t, W, t + 5), fill=(128, 215, 190)); g.rectangle((0, t + q - 5, W, t + q), fill=(128, 40, 190))
            if s == 'd':
                sh = Image.new('L', (W, W), 0); ImageDraw.Draw(sh).rectangle((0, t + q, W, t + q + 16), fill=170); a = Image.composite(Image.new('RGB', (W, W), (6, 4, 3)), a, sh.filter(ImageFilter.GaussianBlur(9)).point(lambda v: v)) if t < W - 60 else a; g = ImageDraw.Draw(a)
        out.append(a)
    save(k, *out)
one('legno', 'dark_wooden_planks', 1, (255, 214, 178)); one('moquette', 'dirty_carpet', 1, (255, 170, 150)); one('piastrelle', 'floor_tiles_06', 1, (235, 228, 205)); one('pietra', 'monastery_stone_floor'); one('cemento', 'garage_floor', 1, (205, 208, 205), .5); one('asfalto', 'asphalt_02'); one('soffitto', 'plastered_wall_04', 1, (200, 190, 172)); one('travi', 'old_planks_02', 1, (215, 185, 155))
split('w-bar', ('peeling_painted_wall', 1, (120, 205, 170), .25), ('old_planks_02', 2, (205, 150, 112)), .36, (150, 95, 62))
split('w-birreria', ('castle_brick_07', 2, (235, 215, 200), .8), ('castle_brick_07', 2, (120, 105, 95), .6), .3, (150, 120, 95))
split('w-magazzino', ('concrete_wall_008', 1, (195, 200, 195), .5), ('corrugated_iron_02', 1, (190, 205, 200)), .4, (160, 160, 150))
split('w-discoteca', ('broken_brick_wall', 1, (120, 92, 150), .3), ('long_white_tiles', 2, (62, 52, 78)), .34, (90, 70, 110))
split('w-nave', ('blue_plaster_weathered', 1, (215, 225, 205), .45), ('metal_plate', 2, (235, 200, 180), .6), .36, (190, 160, 130))
one('w-castello', 'medieval_blocks_05', 1, (190, 178, 168), .4)
def cloth(k, n, rep=1):  # tessuti: grigi, così il colore lo dà il gioco
    d = load(n, 'd', rep).convert('L'); m = sum(i * v for i, v in enumerate(d.histogram())) / (W * W); d = d.point(lambda v: min(255, int(v / m * 170))).convert('RGB')
    d.resize((512, 512), Image.LANCZOS).save(f'{OUT}/{k}_d.webp', quality=70, method=6); load(n, 'n', rep).resize((512, 512), Image.LANCZOS).save(f'{OUT}/{k}_n.webp', quality=72, method=6); load(n, 'a', rep).resize((256, 256), Image.LANCZOS).save(f'{OUT}/{k}_a.webp', quality=66, method=6)
cloth('t-denim', 'denim_fabric'); cloth('t-cuoio', 'brown_leather'); cloth('t-lana', 'poly_wool_herringbone'); cloth('t-lino', 'rough_linen')
