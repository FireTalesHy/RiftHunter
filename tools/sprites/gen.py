#!/usr/bin/env python3
"""Génère les sprites ombrés du héros, des ennemis et des boss (4 images d'animation chacun) dans
assets/sprites/ et met à jour assets/sprites/manifest.json. Usage : python3 tools/sprites/gen.py"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from px import Canvas, strip, RAMPS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'sprites')
S = [0, 1, 0, -1]  # oscillation de marche
B = [0, -1, 0, -1]  # rebond


def player(f):
    c = Canvas(26, 32)
    b, s = B[f], S[f]
    # cape (derrière)
    c.poly([(6, 12 + b), (14, 11 + b), (15, 27), (12, 29 - (f % 2)), (4, 28 + (f % 2)), (3, 22)], 'cloak', bias=-0.15)
    # carquois et flèches
    c.line(6, 9 + b, 4, 20 + b, 'leather', 3)
    for i, dx in enumerate((0, 2, 4)):
        c.line(4 + dx * 0.6, 9 + b - i, 3 + dx * 0.6, 5 + b - i, 'wood', 1)
        c.dot(3 + dx * 0.6, 4 + b - i, 'red', -1)
    # jambes
    c.line(11 - s, 22 + b, 10 - s * 1.5, 28, 'leather', 3, bias=-0.1)
    c.line(15 + s, 22 + b, 16 + s * 1.5, 28, 'navy', 3)
    c.line(9 - s * 1.5, 29, 12 - s * 1.5, 29, 'leather', 2, bias=-0.3)
    c.line(15 + s * 1.5, 29, 18 + s * 1.5, 29, 'leather', 2, bias=-0.3)
    # torse : armure de cuir et ceinture
    c.ellipse(13, 17 + b, 6, 6.5, 'leather')
    c.ellipse(13.5, 16 + b, 4.5, 4, 'teal', bias=-0.05)
    c.line(8, 21 + b, 18, 21 + b, 'brass', 1.5)
    c.dot(13, 21 + b, 'gold', -1)
    # bras avant (tient l'arc, dessiné par le jeu)
    c.line(16, 15 + b, 20, 17 + b, 'cloak', 2.5)
    c.ellipse(20.5, 17 + b, 1.6, 1.6, 'skin')
    # capuche
    c.ellipse(13, 8 + b, 6.5, 6.5, 'cloak')
    c.poly([(8, 6 + b), (12, 0 + b), (14, 4 + b)], 'cloak', bias=0.1)
    c.ellipse(15, 9 + b, 3.5, 3.5, 'ink', flat=0)  # visage dans l'ombre
    c.eye(16, 9 + b, 'crystal')
    c.eye(18, 9 + b, 'crystal')
    c.line(9, 12 + b, 17, 12 + b, 'teal', 1.2, bias=0.3)  # liseré
    return c


def charognard(f):
    c = Canvas(26, 24)
    b, s = B[f], S[f]
    c.line(9 - s, 17, 7 - s * 2, 22, 'ghoul', 2.5, bias=-0.2)
    c.line(15 + s, 17, 17 + s * 2, 22, 'ghoul', 2.5, bias=-0.2)
    c.ellipse(12, 13 + b, 8, 6, 'ghoul')  # dos voûté
    for i in range(4):  # épines dorsales
        c.poly([(6 + i * 3, 9 + b - (i % 2)), (7.5 + i * 3, 4 + b + (i % 2)), (9 + i * 3, 8 + b)], 'bone', bias=0.1)
    c.ellipse(19, 10 + b, 5, 4.5, 'ghoul', bias=0.05)  # tête
    c.poly([(18, 13 + b), (25, 12 + b), (22, 16 + b)], 'ghoul', bias=-0.2)  # mâchoire
    for x in (20, 22, 24):
        c.dot(x, 13 + b, 'bone', -1)
    c.eye(21, 9 + b, 'gold', big=True)
    c.line(15, 14 + b, 22 + s, 18 - b, 'ghoul', 2)  # bras
    for d in (-1, 0, 1):
        c.dot(23 + s + d * 0.5, 19 - b + abs(d), 'bone', -1)
    return c


def traqueur(f):
    c = Canvas(24, 20)
    b, s = B[f], S[f]
    for lx, ph in ((6, s), (9, -s), (15, -s), (18, s)):
        c.line(lx, 12 + b, lx + ph * 1.5, 18, 'imp', 2, bias=-0.2)
    c.ellipse(12, 11 + b, 8, 4.5, 'imp')
    c.poly([(3, 10 + b), (0, 6 + b), (5, 9 + b)], 'imp', bias=-0.1)  # queue
    c.ellipse(19, 8 + b, 4.5, 4, 'imp', bias=0.05)
    c.poly([(17, 5 + b), (16, 0 + b), (19, 4 + b)], 'horn')
    c.poly([(20, 5 + b), (22, 0 + b), (22, 5 + b)], 'horn')
    c.eye(21, 8 + b, 'gold', big=True)
    c.dot(23, 10 + b, 'bone', -1)
    return c


def arbaletrier(f):
    c = Canvas(26, 28)
    b, s = B[f], S[f]
    c.line(10 - s, 20, 9 - s * 1.5, 26, 'navy', 3)
    c.line(14 + s, 20, 15 + s * 1.5, 26, 'navy', 3)
    c.line(8 - s * 1.5, 27, 11 - s * 1.5, 27, 'leather', 2)
    c.line(14 + s * 1.5, 27, 17 + s * 1.5, 27, 'leather', 2)
    c.ellipse(12, 15 + b, 6, 6.5, 'steel')  # cuirasse
    c.poly([(7, 15 + b), (17, 15 + b), (16, 22 + b), (8, 22 + b)], 'navy', bias=0.1)  # tabard
    c.line(12, 16 + b, 12, 21 + b, 'gold', 1)
    c.ellipse(12, 7 + b, 5, 5, 'steel', bias=0.05)  # heaume
    c.line(9, 8 + b, 16, 8 + b, 'ink', 1)
    c.eye(14, 8 + b, 'fire')
    c.line(12, 2 + b, 11, 0 + b, 'red', 1.5)  # plumet
    # arbalète
    c.line(14, 14 + b, 24, 14 + b, 'wood', 2)
    c.line(22, 10 + b, 22, 18 + b, 'steel', 1.5, bias=0.2)
    c.dot(25, 14 + b, 'steel', -1)
    return c


def brute(f):
    c = Canvas(36, 36)
    b, s = B[f], S[f]
    c.line(12 - s, 26, 11 - s * 2, 34, 'ogre', 5, bias=-0.2)
    c.line(22 + s, 26, 23 + s * 2, 34, 'ogre', 5, bias=-0.2)
    c.ellipse(17, 20 + b, 12, 10, 'ogre')  # ventre
    c.line(7, 24 + b, 27, 24 + b, 'leather', 3)
    c.dot(17, 24 + b, 'gold', -2)
    c.ellipse(9, 14 + b, 5, 4.5, 'ogre', bias=0.1)  # épaule
    c.ellipse(19, 9 + b, 6.5, 6, 'ogre', bias=0.05)  # tête
    c.eye(22, 8 + b, 'fire')
    c.eye(18, 8 + b, 'fire')
    c.dot(17, 13 + b, 'horn', -1)
    c.dot(23, 13 + b, 'horn', -1)
    c.line(20, 12 + b, 22, 12 + b, 'ink', 1)
    # massue
    c.line(27, 22 + b - s, 33, 8 + b - s, 'wood', 3)
    c.ellipse(32, 8 + b - s, 4, 4.5, 'wood', bias=0.1)
    for dx, dy in ((-2, -2), (2, -1), (0, 2)):
        c.dot(32 + dx, 8 + b - s + dy, 'steel', -1)
    c.ellipse(27, 21 + b, 3.5, 3, 'ogre')  # poing
    return c


def sorcier(f):
    c = Canvas(26, 30)
    b = B[f]
    sway = [0, 1, 0, -1][f]
    c.poly([(6, 12 + b), (18, 12 + b), (21 + sway, 28), (3 + sway, 28)], 'robe')
    c.line(6 + sway, 27, 18 + sway, 27, 'purple', 2)
    c.ellipse(12, 9 + b, 6, 6, 'robe', bias=0.05)  # capuche
    c.poly([(7, 7 + b), (11, 0 + b), (14, 5 + b)], 'robe', bias=0.1)
    c.ellipse(14, 10 + b, 3.5, 3, 'ink', flat=0)
    c.eye(14, 10 + b, 'violet_glow')
    c.eye(16, 10 + b, 'violet_glow')
    # bâton et orbe
    c.line(21, 6 + b, 22, 28, 'wood', 1.5)
    c.ellipse(21, 5 + b, 3, 3, 'violet_glow', bias=0.2 + 0.1 * (f % 2))
    c.dot(20, 4 + b, 'violet_glow', -1, glow=True)
    c.line(14, 15 + b, 20, 14 + b, 'robe', 2.5)
    return c


def kamikaze(f):
    c = Canvas(20, 22)
    b, s = B[f], S[f]
    for lx, ph in ((5, s), (8, -s), (12, s), (15, -s)):
        c.line(lx, 16, lx + ph, 20, 'bomb', 1.5)
    c.ellipse(10, 13 + b, 8, 7, 'bomb')
    c.line(3, 13 + b, 17, 13 + b, 'brass', 1.5)
    c.ellipse(7, 10 + b, 2, 1.5, 'bomb', flat=1)  # reflet
    c.eye(12, 15 + b, 'fire')
    c.eye(15, 15 + b, 'fire')
    c.line(10, 6 + b, 12, 3 + b, 'wood', 1.5)  # mèche
    spark = [(13, 1), (13, 2), (12, 1), (14, 2)][f]
    c.dot(spark[0], spark[1] + b, 'fire', -1, glow=True)
    c.dot(12, 2 + b, 'fire', -3, glow=True)
    return c


def chargeur(f):
    c = Canvas(30, 26)
    b, s = B[f], S[f]
    for lx, ph in ((7, s), (11, -s), (18, -s), (22, s)):
        c.line(lx, 17 + b, lx + ph * 1.5, 24, 'boar', 3, bias=-0.2)
        c.dot(lx + ph * 1.5, 24, 'ink', 0)
    c.ellipse(14, 14 + b, 11, 7, 'boar')
    for i in range(5):  # crinière
        c.poly([(8 + i * 3, 9 + b), (9 + i * 3, 4 + b + (i % 2)), (11 + i * 3, 9 + b)], 'boar', bias=-0.15)
    c.ellipse(24, 14 + b, 5, 4.5, 'boar', bias=0.05)
    c.ellipse(27, 16 + b, 2.5, 2, 'skin')
    c.poly([(23, 11 + b), (28, 5 + b), (26, 11 + b)], 'horn')
    c.poly([(26, 17 + b), (30, 14 + b), (28, 18 + b)], 'horn', bias=0.1)
    c.eye(25, 12 + b, 'fire', big=True)
    return c


def slime(w, h, f, scale=1.0):
    c = Canvas(w, h)
    sq = [0, 1, 0, -1][f]
    rx, ry = (w / 2 - 2) * (1 + 0.06 * sq), (h / 2 - 2) * (1 - 0.08 * sq)
    cy = h - 2 - ry
    c.ellipse(w / 2, cy, rx, ry, 'slime', bias=0.05)
    c.ellipse(w / 2 - rx * 0.4, cy - ry * 0.45, rx * 0.22, ry * 0.18, 'slime', flat=1)  # reflet
    if w > 18:
        c.ellipse(w / 2 + 2, cy + 2, rx * 0.25, ry * 0.25, 'slime', bias=-0.4)  # noyau
        for i, (bx, by) in enumerate(((0.3, 0.2), (-0.2, 0.35), (0.5, -0.1))):
            c.dot(w / 2 + rx * bx, cy + ry * by - (f + i) % 3, 'slime', -2)
    ex, ey = w / 2 + rx * 0.15, cy - ry * 0.15
    gap = max(3, rx * 0.45)
    big = w > 18
    for x in (ex, ex + gap):
        if big:
            c.ellipse(x, ey, 1.8, 2.2, 'bone', flat=1)
            c.dot(x + 0.5, ey + 0.5, 'ink', 0)
        else:
            c.dot(x, ey, 'bone', -1); c.dot(x, ey + 1, 'ink', 0)
    c.line(ex, ey + 3.5, ex + gap, ey + 3.5, 'ink', 1)
    return c


def chaman(f):
    c = Canvas(26, 30)
    b = B[f]
    sway = [0, 1, 0, -1][f]
    c.poly([(7, 13 + b), (17, 13 + b), (19 + sway, 28), (5 + sway, 28)], 'moss')
    for i in range(4):
        c.dot(7 + i * 3 + sway, 27, 'bone', -2)
    c.ellipse(12, 9 + b, 5.5, 5.5, 'bone')  # masque crâne
    c.ellipse(14, 9 + b, 1.5, 1.6, 'ink', flat=0)
    c.ellipse(10.5, 9 + b, 1.2, 1.4, 'ink', flat=0)
    c.eye(14, 9 + b, 'green_fire')
    c.line(10, 12 + b, 15, 12 + b, 'bone', 1, bias=-0.3)
    for i, col in enumerate(('red', 'gold', 'teal')):  # plumes
        c.line(8 + i * 2, 4 + b, 6 + i * 2, -1 + b + i, col, 1.5)
    # bâton totem
    c.line(21, 6 + b, 21, 28, 'wood', 1.5)
    c.ellipse(21, 5 + b, 2.5, 3, 'bone')
    c.dot(21, 5 + b, 'green_fire', -2, glow=True)
    c.line(15, 16 + b, 20, 15 + b, 'moss', 2.5)
    return c


def spectre(f):
    c = Canvas(24, 30)
    w = [0, 1, 2, 1][f]
    pts = [(6, 10), (18, 10), (19, 20), (17 + w, 26), (14, 23), (12 - w, 29), (9, 23), (5 + w, 26), (4, 18)]
    c.poly(pts, 'ghost', bias=0.1)
    c.ellipse(12, 10, 7, 7, 'ghost', bias=0.1)
    c.ellipse(10, 10, 1.6, 2.4, 'ink', flat=0)
    c.ellipse(15, 10, 1.6, 2.4, 'ink', flat=0)
    c.eye(10, 10, 'crystal')
    c.eye(15, 10, 'crystal')
    c.ellipse(12.5, 15, 1.5, 2 + 0.5 * (f % 2), 'ink', flat=0)
    c.line(5, 14, 1, 18 + w, 'ghost', 2, bias=-0.1)
    c.line(19, 14, 23, 17 - w, 'ghost', 2, bias=-0.1)
    return c


def gardien(f):
    c = Canvas(54, 58)
    b, s = B[f], S[f]
    c.line(19 - s, 40, 17 - s * 2, 55, 'plate', 7, bias=-0.15)
    c.line(32 + s, 40, 34 + s * 2, 55, 'plate', 7, bias=-0.15)
    c.poly([(13, 38 + b), (38, 38 + b), (40, 48), (11, 48)], 'navy', bias=0.1)  # jupe de mailles
    c.ellipse(26, 29 + b, 14, 13, 'plate')  # torse
    c.ellipse(26, 30 + b, 5, 5, 'crystal', bias=0.2)  # gemme
    c.dot(25, 29 + b, 'crystal', -1, glow=True)
    c.ellipse(12, 20 + b, 8, 6, 'plate', bias=0.1)  # épaulières
    c.ellipse(40, 20 + b, 8, 6, 'plate', bias=0.05)
    c.ellipse(27, 12 + b, 8, 8, 'plate', bias=0.05)  # heaume
    c.poly([(20, 8 + b), (12, -1 + b), (22, 5 + b)], 'horn')
    c.poly([(33, 5 + b), (42, -1 + b), (34, 9 + b)], 'horn')
    c.line(22, 13 + b, 34, 13 + b, 'ink', 2)
    for x in (27, 31):
        c.eye(x, 13 + b, 'crystal')
    # espadon
    c.line(44, 34 + b, 52, 6 + b, 'steel', 3, bias=0.15)
    c.line(41, 32 + b, 48, 35 + b, 'gold', 2)
    c.line(44, 35 + b, 43, 40 + b, 'leather', 2)
    c.ellipse(43, 34 + b, 4, 3.5, 'plate')
    return c


def liche(f):
    c = Canvas(48, 54)
    fl = [0, -1, -2, -1][f]  # lévitation
    w = [0, 1, 2, 1][f]
    pts = [(14, 18 + fl), (34, 18 + fl), (40, 44 + fl), (36 + w, 52 + fl), (30, 47 + fl), (24 - w, 53 + fl), (18, 47 + fl), (12 + w, 52 + fl), (8, 44 + fl)]
    c.poly(pts, 'robe')
    c.poly([(19, 20 + fl), (29, 20 + fl), (27, 46 + fl), (21, 46 + fl)], 'purple', bias=0.15)
    for i in range(4):
        c.dot(24, 24 + i * 6 + fl, 'green_fire', -2, glow=True)
    c.ellipse(24, 12 + fl, 7, 7.5, 'bone')  # crâne
    c.ellipse(21, 12 + fl, 2, 2.2, 'ink', flat=0)
    c.ellipse(27, 12 + fl, 2, 2.2, 'ink', flat=0)
    c.eye(21, 12 + fl, 'green_fire', big=True)
    c.eye(27, 12 + fl, 'green_fire', big=True)
    for x in range(20, 29, 2):
        c.dot(x, 18 + fl, 'bone', -1)
    for i, x in enumerate((17, 21, 24, 27, 31)):  # couronne
        c.poly([(x - 1.5, 6 + fl), (x, 6 + fl - (4 if i % 2 == 0 else 2)), (x + 1.5, 6 + fl)], 'gold')
    c.line(17, 6 + fl, 31, 6 + fl, 'gold', 1.5)
    c.dot(24, 3 + fl, 'crystal', -1, glow=True)
    # bâton à crâne
    c.line(42, 8 + fl, 43, 50 + fl, 'wood', 2)
    c.ellipse(42, 7 + fl, 4, 4, 'bone')
    c.dot(41, 7 + fl, 'green_fire', -1, glow=True)
    c.dot(43, 7 + fl, 'green_fire', -1, glow=True)
    c.line(34, 26 + fl, 41, 24 + fl, 'robe', 3)
    c.line(14, 26 + fl, 6, 31 + fl - w, 'robe', 3)
    c.ellipse(5, 32 + fl - w, 3, 3, 'green_fire', bias=0.2 + 0.1 * w)
    return c


def colosse(f):
    c = Canvas(60, 58)
    b, s = B[f], S[f]
    c.ellipse(20 - s, 48, 7, 8, 'stone', bias=-0.1)
    c.ellipse(40 + s, 48, 7, 8, 'stone', bias=-0.1)
    c.ellipse(30, 30 + b, 17, 15, 'stone')  # torse
    for (mx, my, r) in ((22, 20, 4), (36, 18, 3), (16, 32, 3), (42, 34, 3.5)):
        c.ellipse(mx, my + b, r, r * 0.6, 'moss', bias=0.1)
    c.ellipse(30, 31 + b, 5, 6, 'crystal', bias=0.25)  # cœur de cristal
    c.dot(29, 29 + b, 'crystal', -1, glow=True)
    c.dot(31, 33 + b, 'crystal', -2, glow=True)
    for i in range(3):
        c.line(25 - i, 26 + i * 4 + b, 21 - i, 29 + i * 4 + b, 'crystal', 1, bias=0.1)  # fissures lumineuses
    c.ellipse(31, 12 + b, 8, 7, 'stone', bias=0.05)  # tête
    c.line(26, 12 + b, 36, 12 + b, 'ink', 2)
    c.eye(30, 12 + b, 'crystal')
    c.eye(34, 12 + b, 'crystal')
    c.ellipse(11, 22 + b, 8, 8, 'stone', bias=0.1)  # épaules
    c.ellipse(50, 22 + b, 8, 8, 'stone', bias=0.05)
    c.ellipse(9 + s, 40 + b, 7, 7, 'stone', bias=-0.05)  # poings
    c.ellipse(52 - s, 40 + b, 7, 7, 'stone', bias=-0.05)
    c.line(10, 26 + b, 9 + s, 35 + b, 'stone', 6)
    c.line(50, 26 + b, 52 - s, 35 + b, 'stone', 6)
    return c


CREATURES = {
    'player': player, 'charognard': charognard, 'traqueur': traqueur, 'arbaletrier': arbaletrier,
    'brute': brute, 'sorcier': sorcier, 'kamikaze': kamikaze, 'chargeur': chargeur,
    'scindeur': lambda f: slime(28, 24, f), 'gelee': lambda f: slime(16, 14, f),
    'chaman': chaman, 'spectre': spectre, 'gardien': gardien, 'liche': liche, 'colosse': colosse,
}


def main():
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'manifest.json')
    man = json.load(open(path)) if os.path.exists(path) else {}
    for name, fn in CREATURES.items():
        frames = [fn(i).image() for i in range(4)]
        strip(frames).save(os.path.join(OUT, f'hd-{name}.png'))
        man[name] = {'file': f'hd-{name}.png', 'unit': 1, 'frames': 4, 'fps': 7}
        print(name, frames[0].size)
    json.dump(man, open(path, 'w'), indent=2, ensure_ascii=False)


if __name__ == '__main__':
    main()
