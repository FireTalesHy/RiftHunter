#!/usr/bin/env python3
"""Éléments de décor fixes (os, crânes, rochers, champignons lumineux, herbes, cristaux, épées plantées,
bannières, stèles…) dans assets/decor/decor.png + src/game/render/decorManifest.js."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from px import Canvas, RAMPS
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def bones():
    c = Canvas(18, 10)
    c.line(2, 7, 14, 3, 'bone', 2); c.ellipse(2, 7, 1.6, 1.6, 'bone'); c.ellipse(14, 3, 1.6, 1.6, 'bone')
    c.line(5, 3, 15, 8, 'bone', 1.6, bias=-0.1); c.ellipse(15, 8, 1.4, 1.4, 'bone')
    return c


def skull():
    c = Canvas(12, 11)
    c.ellipse(6, 5, 5, 4.5, 'bone'); c.poly([(3, 7), (9, 7), (8, 10), (4, 10)], 'bone', bias=-0.1)
    c.ellipse(4, 5, 1.2, 1.4, 'ink', flat=0); c.ellipse(8, 5, 1.2, 1.4, 'ink', flat=0); c.dot(6, 7, 'ink', 0)
    return c


def rocks():
    c = Canvas(20, 12)
    c.ellipse(7, 7, 6, 4.5, 'stone'); c.ellipse(14, 8, 4.5, 3.5, 'stone', bias=-0.05); c.ellipse(17, 5, 2.5, 2, 'stone')
    c.ellipse(5, 5, 2, 1.2, 'moss', bias=0.1)
    return c


def rubble():
    c = Canvas(22, 10)
    for x, y, r in ((4, 6, 2.5), (9, 7, 3), (14, 5, 2), (17, 7, 2.5), (7, 3, 1.5)):
        c.ellipse(x, y, r, r * 0.8, 'stone', bias=-0.05)
    return c


def mushrooms(ramp):
    c = Canvas(14, 14)
    for x, h, r in ((4, 8, 3), (9, 10, 3.5), (12, 6, 2)):
        c.line(x, 13, x, 13 - h + 2, 'bone', 1.4)
        c.ellipse(x, 13 - h + 1, r, r * 0.6, ramp, bias=0.15)
        c.dot(x - 1, 13 - h + 1, ramp, -1, glow=True)
    return c


def grass(ramp='moss'):
    c = Canvas(14, 10)
    for i, (x, h, lean) in enumerate(((2, 6, -1), (5, 8, 0), (7, 9, 1), (9, 7, 2), (12, 5, 1))):
        c.line(x, 9, x + lean, 9 - h, ramp, 0.5, bias=0.1 * (i % 2))
    return c


def crystals():
    c = Canvas(16, 18)
    c.poly([(3, 17), (5, 6), (8, 17)], 'crystal', bias=0.1)
    c.poly([(6, 17), (9, 1), (12, 17)], 'crystal', bias=0.2)
    c.poly([(10, 17), (13, 8), (15, 17)], 'crystal')
    c.dot(9, 5, 'crystal', -1, glow=True)
    return c


def sword():
    c = Canvas(10, 20)
    c.line(5, 7, 5, 19, 'steel', 2, bias=0.15)
    c.line(2, 7, 8, 7, 'gold', 1.5); c.line(5, 2, 5, 6, 'leather', 1.6); c.ellipse(5, 1.5, 1.3, 1.3, 'gold')
    c.ellipse(5, 19, 3, 1, 'stone', bias=-0.2)
    return c


def banner():
    c = Canvas(14, 28)
    c.line(3, 2, 3, 27, 'wood', 1.6)
    c.poly([(4, 3), (13, 4), (12, 16), (9, 14), (6, 18), (4, 15)], 'red', bias=0.05)
    c.ellipse(8, 9, 2, 2, 'gold', bias=0.1)
    c.ellipse(3, 1.5, 1.2, 1.2, 'gold')
    return c


def gravestone():
    c = Canvas(14, 18)
    c.poly([(2, 17), (2, 6), (4, 2), (10, 2), (12, 6), (12, 17)], 'stone')
    c.line(7, 5, 7, 12, 'stone', 1, bias=-0.4); c.line(5, 7, 9, 7, 'stone', 1, bias=-0.4)
    c.ellipse(4, 15, 2.5, 1.2, 'moss', bias=0.1)
    return c


def puddle():
    c = Canvas(22, 10)
    c.ellipse(11, 5, 10, 4, 'navy', flat=0.4)
    c.ellipse(8, 4, 3, 1, 'ghost', flat=0.8)
    return c


def chains():
    c = Canvas(16, 8)
    for i in range(5):
        c.ellipse(2 + i * 3, 4 + (i % 2), 1.6, 1.1, 'steel', bias=-0.05)
    return c


ITEMS = {
    'bones': bones, 'skull': skull, 'rocks': rocks, 'rubble': rubble,
    'mush_cyan': lambda: mushrooms('crystal'), 'mush_violet': lambda: mushrooms('violet_glow'),
    'grass': grass, 'grass_dead': lambda: grass('leather'), 'crystals': crystals, 'sword': sword,
    'banner': banner, 'gravestone': gravestone, 'puddle': puddle, 'chains': chains,
}
GLOW = {'mush_cyan': '#5fd8ff', 'mush_violet': '#a060ff', 'crystals': '#5fd8ff'}


def main():
    imgs = {k: f().image() for k, f in ITEMS.items()}
    W = sum(i.width + 1 for i in imgs.values()); H = max(i.height for i in imgs.values())
    atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    man, x = {}, 0
    for k, im in imgs.items():
        atlas.paste(im, (x, H - im.height))
        man[k] = {'x': x, 'y': H - im.height, 'w': im.width, 'h': im.height, **({'glow': GLOW[k]} if k in GLOW else {})}
        x += im.width + 1
    os.makedirs(os.path.join(ROOT, 'assets', 'decor'), exist_ok=True)
    atlas.save(os.path.join(ROOT, 'assets', 'decor', 'decor.png'))
    with open(os.path.join(ROOT, 'src', 'game', 'render', 'decorManifest.js'), 'w') as f:
        f.write('// Généré par tools/sprites/decor.py. Positions des éléments dans assets/decor/decor.png (1 px = 1 unité monde).\n')
        f.write('export const DECOR_MANIFEST = ' + json.dumps(man, indent=2) + ';\n')
    atlas.resize((W * 4, H * 4), Image.NEAREST).save('/tmp/decor.png')
    print(len(man), 'éléments')


if __name__ == '__main__':
    main()
