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


def kaelis(f):
    c = Canvas(28, 32)
    b, s = B[f], S[f]
    c.poly([(7, 12 + b), (13, 11 + b), (14, 27), (5, 29 - (f % 2)), (4, 20)], 'red', bias=-0.1)  # cape
    c.line(11 - s, 22 + b, 10 - s * 1.5, 28, 'plate', 3)
    c.line(15 + s, 22 + b, 16 + s * 1.5, 28, 'plate', 3)
    c.line(9 - s * 1.5, 29, 12 - s * 1.5, 29, 'gold', 2)
    c.line(15 + s * 1.5, 29, 18 + s * 1.5, 29, 'gold', 2)
    c.ellipse(13, 17 + b, 6, 6.5, 'gold')  # cuirasse dorée
    c.ellipse(13.5, 16 + b, 3, 3, 'white', bias=0.1)
    c.line(8, 21 + b, 18, 21 + b, 'red', 1.5)
    c.ellipse(9, 13 + b, 3, 2.5, 'gold', bias=0.1)
    c.poly([(8, 5 + b), (17, 4 + b), (16, 14 + b), (9, 16 + b), (6, 12 + b)], 'hair', bias=0.05)  # chevelure
    c.ellipse(14, 8 + b, 4, 4.2, 'skin')
    c.poly([(10, 4 + b), (18, 3 + b), (17, 7 + b), (11, 7 + b)], 'hair', bias=0.15)
    c.eye(15, 8 + b, 'crystal'); c.eye(17, 8 + b, 'crystal')
    # épée levée
    c.line(19, 18 + b, 26, 3 + b - s, 'steel', 2.2, bias=0.2)
    c.line(17, 17 + b, 21, 19 + b, 'gold', 1.6)
    c.ellipse(19, 18 + b, 1.8, 1.8, 'skin')
    c.dot(25, 5 + b - s, 'white', -1, glow=True)
    return c


def nyra(f):
    c = Canvas(28, 32)
    b = B[f]
    sway = [0, 1, 0, -1][f]
    c.poly([(7, 13 + b), (18, 13 + b), (21 + sway, 29), (4 + sway, 29)], 'robe', bias=0.05)
    c.poly([(11, 13 + b), (15, 13 + b), (17 + sway, 29), (9 + sway, 29)], 'teal', bias=0.1)
    c.line(6 + sway, 28, 20 + sway, 28, 'gold', 1.4)
    c.ellipse(13, 9 + b, 4.2, 4.4, 'skin')
    c.poly([(6, 9 + b), (13, -2 + b), (20, 9 + b), (13, 7 + b)], 'robe', bias=0.1)  # chapeau pointu
    c.line(6, 9 + b, 20, 9 + b, 'gold', 1.4)
    c.dot(13, 2 + b, 'violet_glow', -1, glow=True)
    c.poly([(9, 10 + b), (12, 10 + b), (11, 16 + b), (8, 15 + b)], 'petal', bias=-0.1)  # cheveux
    c.eye(14, 10 + b, 'violet_glow'); c.eye(16, 10 + b, 'violet_glow')
    c.line(22, 8 + b, 23, 29, 'wood', 1.5)
    c.ellipse(22, 6 + b, 3.2, 3.2, 'violet_glow', bias=0.2 + 0.1 * (f % 2))
    c.line(16, 16 + b, 21, 15 + b, 'robe', 2.4)
    for i in range(2):  # orbes en orbite
        a = (f / 4 + i / 2) * 6.283
        c.ellipse(13 + 10 * __import__('math').cos(a), 18 + 3 * __import__('math').sin(a), 1.6, 1.6, 'violet_glow', bias=0.3)
    return c


def brann(f):
    c = Canvas(30, 32)
    b, s = B[f], S[f]
    c.line(11 - s, 23 + b, 10 - s, 29, 'plate', 4)
    c.line(17 + s, 23 + b, 18 + s, 29, 'plate', 4)
    c.ellipse(14, 19 + b, 8.5, 7.5, 'plate')  # armure massive
    c.ellipse(14, 19 + b, 3, 3, 'brass', bias=0.15)
    c.ellipse(7, 14 + b, 4, 3.5, 'steel', bias=0.1)
    c.ellipse(21, 14 + b, 4, 3.5, 'steel', bias=0.05)
    c.ellipse(15, 10 + b, 5, 4.6, 'skin')
    c.poly([(10, 11 + b), (20, 11 + b), (18, 19 + b), (15, 21 + b), (12, 19 + b)], 'beard', bias=0.1)  # barbe
    c.ellipse(15, 7 + b, 5.5, 3.6, 'steel', bias=0.1)  # casque
    c.poly([(10, 6 + b), (6, 1 + b), (11, 4 + b)], 'horn'); c.poly([(20, 6 + b), (24, 1 + b), (19, 4 + b)], 'horn')
    c.eye(15, 9 + b, 'fire'); c.eye(18, 9 + b, 'fire')
    # marteau
    c.line(22, 23 + b, 27, 6 + b - s, 'wood', 2)
    c.ellipse(27, 6 + b - s, 4.5, 3.4, 'steel', bias=0.1)
    c.line(23.5, 6 + b - s, 30.5, 6 + b - s, 'brass', 1)
    c.ellipse(22, 22 + b, 2.2, 2, 'skin')
    return c


def seraphine(f):
    c = Canvas(30, 34)
    b, s = B[f], S[f]
    fl = [0, 1, 2, 1][f]
    c.poly([(9, 13 + b), (1, 6 + b - fl), (3, 15 + b), (0, 13 + b + fl), (8, 20 + b)], 'white', bias=0.15)  # ailes
    c.line(12 - s, 23 + b, 11 - s * 1.5, 30, 'white', 3)
    c.line(16 + s, 23 + b, 17 + s * 1.5, 30, 'white', 3)
    c.line(10 - s * 1.5, 31, 13 - s * 1.5, 31, 'gold', 2)
    c.line(16 + s * 1.5, 31, 19 + s * 1.5, 31, 'gold', 2)
    c.ellipse(14, 18 + b, 6, 6.5, 'white')
    c.poly([(9, 18 + b), (19, 18 + b), (20, 25 + b), (8, 25 + b)], 'gold', bias=0.1)
    c.ellipse(14, 17 + b, 2.5, 2.5, 'crystal', bias=0.2)
    c.poly([(9, 6 + b), (18, 6 + b), (17, 16 + b), (10, 15 + b)], 'white', bias=0.2)  # cheveux argentés
    c.ellipse(15, 9 + b, 3.8, 4, 'skin')
    c.eye(16, 9 + b, 'gold'); c.eye(18, 9 + b, 'gold')
    c.ellipse(14, 2 + b, 4.5, 1.2, 'gold', bias=0.3)  # auréole
    c.dot(14, 2 + b, 'gold', -1, glow=True)
    # lance
    c.line(17, 26 + b, 29, 0 + b, 'gold', 1.6)
    c.poly([(28, 3 + b), (29.5, -2 + b), (31, 3 + b), (29.5, 6 + b)], 'white', bias=0.2)
    c.dot(29.5, 1 + b, 'gold', -1, glow=True)
    c.ellipse(20, 17 + b, 1.8, 1.8, 'skin')
    return c


def vex(f):
    c = Canvas(30, 32)
    b = B[f]
    sway = [0, 1, 0, -1][f]
    w = [0, 1, 2, 1][f]
    c.poly([(7, 12 + b), (18, 12 + b), (21 + sway, 28), (17, 25), (14 - w, 30), (10, 25), (5 + sway, 29)], 'purple', bias=0.05)
    c.ellipse(13, 9 + b, 6, 6.2, 'purple', bias=0.05)
    c.poly([(8, 7 + b), (13, -1 + b), (17, 5 + b)], 'purple', bias=0.1)
    c.ellipse(14.5, 10 + b, 3.6, 3.2, 'ink', flat=0)
    c.eye(14, 10 + b, 'pink_glow'); c.eye(16.5, 10 + b, 'pink_glow')
    c.line(8, 18 + b, 18, 18 + b, 'pink_glow', 1, bias=-0.2)
    # faux
    c.line(21, 29, 23, 2 + b, 'wood', 1.6)
    pts = [(23, 2 + b), (14, 0 + b), (7, 4 + b), (11, 3 + b), (18, 3.5 + b), (23, 5 + b)]
    c.poly(pts, 'steel', bias=0.25)
    c.line(9, 3 + b, 22, 2 + b, 'pink_glow', 0.8, bias=0.1)
    c.line(15, 15 + b, 21, 14 + b, 'purple', 2.4)
    return c


def loup_givre(f):
    c = Canvas(28, 22)
    b, s = B[f], S[f]
    for lx, ph in ((7, s), (10, -s), (18, -s), (21, s)):
        c.line(lx, 13 + b, lx + ph * 1.5, 20, 'ice', 2.2, bias=-0.15)
    c.ellipse(14, 12 + b, 10, 5, 'white', bias=-0.05)
    for i in range(5):
        c.poly([(7 + i * 3, 9 + b), (8.5 + i * 3, 4 + b + (i % 2)), (10 + i * 3, 9 + b)], 'ice', bias=0.1)  # pics de glace
    c.poly([(4, 11 + b), (0, 6 + b + s), (5, 9 + b)], 'white')  # queue
    c.ellipse(23, 10 + b, 4.5, 3.8, 'white', bias=0.05)
    c.poly([(24, 11 + b), (28, 12 + b), (25, 14 + b)], 'white', bias=-0.1)
    c.poly([(21, 7 + b), (21, 3 + b), (23, 7 + b)], 'white')
    c.eye(24, 9 + b, 'crystal', big=True)
    return c


def elementaire_glace(f):
    c = Canvas(24, 30)
    fl = [0, -1, -2, -1][f]
    c.poly([(12, 2 + fl), (18, 12 + fl), (12, 26 + fl), (6, 12 + fl)], 'ice', bias=0.15)
    c.poly([(12, 5 + fl), (15, 12 + fl), (12, 21 + fl), (9, 12 + fl)], 'crystal', bias=0.3)
    c.dot(12, 12 + fl, 'white', -1, glow=True)
    for sx, d in ((-1, f % 2), (1, (f + 1) % 2)):
        c.poly([(12 + sx * 8, 10 + fl + d), (12 + sx * 11, 6 + fl + d), (12 + sx * 10, 15 + fl + d)], 'ice', bias=0.1)
    c.eye(10, 10 + fl, 'crystal'); c.eye(13, 10 + fl, 'crystal')
    return c


def diablotin(f):
    c = Canvas(22, 24)
    b, s = B[f], S[f]
    fl = [0, 1, 0, -1][f]
    c.poly([(5, 10 + b), (0, 5 + b - fl), (2, 13 + b)], 'red', bias=-0.1)  # ailes
    c.poly([(16, 10 + b), (21, 5 + b - fl), (19, 13 + b)], 'red', bias=-0.15)
    c.line(9 - s, 17 + b, 8 - s, 22, 'red', 2)
    c.line(13 + s, 17 + b, 14 + s, 22, 'red', 2)
    c.ellipse(11, 14 + b, 5, 5, 'imp')
    c.ellipse(11, 8 + b, 5, 4.5, 'imp', bias=0.05)
    c.poly([(7, 6 + b), (11, -1 + b + fl), (15, 6 + b)], 'fire', bias=0.3)  # tête en flamme
    c.dot(11, 1 + b + fl, 'fire', -1, glow=True)
    c.eye(10, 8 + b, 'gold'); c.eye(13, 8 + b, 'gold')
    return c


def golem_magma(f):
    c = Canvas(34, 34)
    b, s = B[f], S[f]
    c.ellipse(11 - s, 28, 5, 5, 'lavarock', bias=-0.1)
    c.ellipse(23 + s, 28, 5, 5, 'lavarock', bias=-0.1)
    c.ellipse(17, 17 + b, 12, 10, 'lavarock')
    for i in range(4):
        c.line(10 + i * 4, 11 + b + (i % 2) * 3, 13 + i * 3, 22 + b, 'fire', 1, bias=0.1 * i)  # fissures de lave
    c.ellipse(17, 18 + b, 3.5, 3.5, 'fire', bias=0.3)
    c.dot(17, 17 + b, 'fire', -1, glow=True)
    c.ellipse(17, 7 + b, 6, 5, 'lavarock', bias=0.05)
    c.eye(16, 7 + b, 'fire'); c.eye(20, 7 + b, 'fire')
    c.ellipse(5, 20 + b, 4.5, 4.5, 'lavarock'); c.ellipse(29, 20 + b, 4.5, 4.5, 'lavarock')
    c.dot(5, 20 + b, 'fire', -2, glow=True); c.dot(29, 20 + b, 'fire', -2, glow=True)
    return c


def spore(f):
    c = Canvas(24, 24)
    sq = [0, 1, 0, -1][f]
    c.line(10, 22, 10, 16, 'bone', 3); c.line(14, 22, 14, 16, 'bone', 3)
    c.ellipse(12, 12, 10 + sq * 0.5, 9 - sq * 0.6, 'petal', bias=0.05)
    for (x, y, r) in ((8, 8, 1.8), (15, 7, 2.2), (17, 13, 1.6), (7, 14, 1.4), (12, 11, 1.2)):
        c.ellipse(x, y, r, r, 'slime', bias=0.3)
    c.eye(11, 14, 'gold'); c.eye(14, 14, 'gold')
    for i in range(3):
        c.dot(5 + i * 6, 2 + (f + i) % 3, 'slime', -2)
    return c


def liane(f):
    c = Canvas(26, 30)
    sw = [0, 1, 0, -1][f]
    for x, l in ((5, -1), (20, 1), (9, -1), (16, 1)):
        c.poly([(x, 29), (x + l * 5, 24), (x + 2, 28)], 'leaf', bias=0.05)
    c.line(13, 29, 13 + sw, 14, 'leaf', 3.2)
    c.line(13 + sw, 16, 8, 20, 'leaf', 1.5); c.line(13 + sw, 18, 19, 21, 'leaf', 1.5)
    c.ellipse(14 + sw, 9, 7, 6, 'petal', bias=0.05)
    c.poly([(15 + sw, 9), (22 + sw, 6 + (f % 2)), (22 + sw, 12 - (f % 2))], 'ink', bias=-1)  # gueule
    for i in range(3):
        c.dot(17 + i * 1.6 + sw, 7.5 + (f % 2), 'bone', -1); c.dot(17 + i * 1.6 + sw, 10.5 - (f % 2), 'bone', -1)
    c.eye(12 + sw, 7, 'gold')
    return c


def reine_givre(f):
    c = Canvas(48, 56)
    fl = [0, -1, -2, -1][f]
    w = [0, 1, 2, 1][f]
    c.poly([(16, 22 + fl), (32, 22 + fl), (40, 50 + fl), (34 + w, 55 + fl), (24, 51 + fl), (14 - w, 55 + fl), (8, 50 + fl)], 'ice', bias=0.1)
    c.poly([(20, 22 + fl), (28, 22 + fl), (30, 48 + fl), (18, 48 + fl)], 'white', bias=0.15)
    c.ellipse(24, 22 + fl, 7, 6, 'ice', bias=0.1)
    c.ellipse(24, 13 + fl, 5.5, 6, 'white', bias=0.05)
    c.poly([(18, 9 + fl), (30, 9 + fl), (31, 22 + fl), (17, 22 + fl)], 'ice', bias=0.2)  # chevelure de glace
    c.ellipse(24, 14 + fl, 4.2, 4.6, 'white', bias=0.1)
    c.eye(22, 14 + fl, 'crystal'); c.eye(26, 14 + fl, 'crystal')
    for i, (x, h) in enumerate(((17, 5), (20, 8), (24, 11), (28, 8), (31, 5))):  # couronne de pics
        c.poly([(x - 1.5, 9 + fl), (x, 9 + fl - h), (x + 1.5, 9 + fl)], 'crystal', bias=0.25)
    c.dot(24, 1 + fl, 'white', -1, glow=True)
    c.line(40, 10 + fl, 41, 52 + fl, 'ice', 2)
    c.poly([(40.5, 2 + fl), (44, 9 + fl), (40.5, 14 + fl), (37, 9 + fl)], 'crystal', bias=0.3)
    c.dot(40.5, 8 + fl, 'white', -1, glow=True)
    c.line(32, 27 + fl, 39, 25 + fl, 'ice', 3)
    c.line(16, 27 + fl, 8, 32 + fl - w, 'ice', 3)
    c.ellipse(7, 33 + fl - w, 3, 3, 'crystal', bias=0.25)
    return c


def seigneur_forge(f):
    c = Canvas(58, 58)
    b, s = B[f], S[f]
    c.line(21 - s, 40, 19 - s * 2, 55, 'lavarock', 8)
    c.line(36 + s, 40, 38 + s * 2, 55, 'lavarock', 8)
    c.ellipse(28, 30 + b, 15, 13, 'plate')
    c.ellipse(28, 31 + b, 6, 6, 'fire', bias=0.3)
    c.dot(27, 30 + b, 'fire', -1, glow=True)
    for i in range(3):
        c.line(20 + i * 6, 38 + b, 22 + i * 6, 44 + b, 'fire', 1.2)
    c.ellipse(13, 21 + b, 8, 6.5, 'lavarock', bias=0.1)
    c.ellipse(43, 21 + b, 8, 6.5, 'lavarock', bias=0.05)
    for x in (10, 14, 40, 44):
        c.dot(x, 17 + b, 'fire', -3, glow=True)
    c.ellipse(29, 13 + b, 8, 7.5, 'lavarock', bias=0.05)
    c.poly([(22, 9 + b), (14, -1 + b), (24, 5 + b)], 'horn'); c.poly([(35, 5 + b), (45, -1 + b), (36, 9 + b)], 'horn')
    c.line(24, 14 + b, 34, 14 + b, 'ink', 2)
    c.eye(28, 14 + b, 'fire', big=True); c.eye(32, 14 + b, 'fire', big=True)
    c.poly([(24, 18 + b), (34, 18 + b), (29, 24 + b)], 'fire', bias=0.2)  # barbe de flammes
    # marteau géant
    c.line(46, 38 + b, 54, 10 + b - s, 'wood', 3)
    c.ellipse(54, 9 + b - s, 6, 5, 'steel', bias=0.1)
    c.line(48, 9 + b - s, 60, 9 + b - s, 'fire', 1.2)
    c.ellipse(46, 36 + b, 4, 3.5, 'lavarock')
    return c


def mere_racine(f):
    c = Canvas(60, 58)
    b = B[f]
    w = [0, 1, 2, 1][f]
    for i, (x0, dx) in enumerate(((10, -8), (18, -5), (30, 0), (42, 5), (50, 8))):  # racines
        c.line(x0, 46, x0 + dx + (w if i % 2 else -w), 56, 'wood', 3.5, bias=-0.1)
    c.ellipse(30, 32 + b, 17, 16, 'wood')
    for (x, y, r) in ((18, 22, 5), (40, 20, 6), (30, 14, 7), (14, 36, 4), (46, 34, 4)):
        c.ellipse(x, y + b, r, r * 0.8, 'leaf', bias=0.1)
    for (x, y) in ((22, 16), (36, 13), (44, 24), (15, 29)):
        c.ellipse(x, y + b, 2.4, 2.4, 'petal', bias=0.25)
        c.dot(x, y + b, 'gold', -1, glow=True)
    c.ellipse(30, 34 + b, 9, 7, 'lavarock', bias=-0.2)  # visage creusé
    c.eye(26, 32 + b, 'green_fire', big=True); c.eye(33, 32 + b, 'green_fire', big=True)
    c.line(25, 38 + b, 35, 38 + b, 'ink', 1.5)
    for i in range(4):
        c.dot(26 + i * 3, 38 + b, 'bone', -1)
    c.line(13, 30 + b, 3, 20 + b - w, 'wood', 3)
    c.line(47, 30 + b, 57, 20 + b + w, 'wood', 3)
    c.ellipse(3, 19 + b - w, 3, 3, 'petal', bias=0.2)
    c.ellipse(57, 19 + b + w, 3, 3, 'petal', bias=0.2)
    return c


CREATURES = {
    'player': player, 'charognard': charognard, 'traqueur': traqueur, 'arbaletrier': arbaletrier,
    'brute': brute, 'sorcier': sorcier, 'kamikaze': kamikaze, 'chargeur': chargeur,
    'scindeur': lambda f: slime(28, 24, f), 'gelee': lambda f: slime(16, 14, f),
    'chaman': chaman, 'spectre': spectre, 'gardien': gardien, 'liche': liche, 'colosse': colosse,
    'kaelis': kaelis, 'nyra': nyra, 'brann': brann, 'seraphine': seraphine, 'vex': vex,
    'loup_givre': loup_givre, 'elementaire_glace': elementaire_glace, 'diablotin': diablotin,
    'golem_magma': golem_magma, 'spore': spore, 'liane': liane,
    'reine_givre': reine_givre, 'seigneur_forge': seigneur_forge, 'mere_racine': mere_racine,
}


def main():
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'manifest.json')
    man = json.load(open(path)) if os.path.exists(path) else {}
    for name, fn in CREATURES.items():
        frames = [fn(i).image() for i in range(4)]
        strip(frames).save(os.path.join(OUT, f'hd-{name}.png'))
        man[name] = {'file': f'hd-{name}.png', 'unit': 1 / Canvas.K, 'frames': 4, 'fps': 7}
        print(name, frames[0].size)
    json.dump(man, open(path, 'w'), indent=2, ensure_ascii=False)
    sizes = {n: [fn(0).w, fn(0).h] for n, fn in CREATURES.items()}
    with open(os.path.join(ROOT, 'src', 'game', 'render', 'spriteSizes.js'), 'w') as f:
        f.write('// Généré par tools/sprites/gen.py : taille d\'une image (pixels) des sprites HD, pour les portraits des menus.\n')
        f.write('export const SPRITE_SIZES = ' + json.dumps(sizes) + ';\n')


if __name__ == '__main__':
    main()
