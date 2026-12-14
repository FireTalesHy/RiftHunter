"""Petit moteur de pixel art ombré : des formes (ellipses, polygones, traits) reçoivent un éclairage
venu du haut à gauche, sont quantifiées sur des rampes de couleurs, puis contourées automatiquement.
1 pixel = 1 unité monde dans le jeu."""
import math
from PIL import Image

LIGHT = (-0.55, -0.65, 0.52)
_l = math.sqrt(sum(c * c for c in LIGHT))
LIGHT = tuple(c / _l for c in LIGHT)
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def hx(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


RAMPS = {
    'ink': ['#0a0a12'],
    'cloak': ['#101a2e', '#1a2d4a', '#25436a', '#33608c', '#4a84b0'],
    'teal': ['#0c2a30', '#14454c', '#1f6b70', '#2f9a98', '#5fd8c8'],
    'leather': ['#2a170e', '#4a2c18', '#6e4426', '#93623a', '#b88a58'],
    'skin': ['#3d2418', '#6b4128', '#9a6440', '#c48e62', '#e8bc90'],
    'ghoul': ['#141f14', '#24371f', '#3a5530', '#577a45', '#83a860', '#b4d48a'],
    'imp': ['#2a0810', '#4e0e1a', '#7a1626', '#a82632', '#d84a48', '#ff8a70'],
    'steel': ['#14161e', '#2a2f3e', '#4a5268', '#6e7a92', '#a4b0c6', '#e6ecf6'],
    'navy': ['#0c1024', '#16204a', '#24346e', '#334a94'],
    'ogre': ['#22180e', '#3e2c18', '#5e4426', '#826038', '#a8824e', '#d0a874'],
    'robe': ['#140a26', '#241446', '#3a1f6a', '#55308e', '#7448b4', '#9a70d8'],
    'bomb': ['#0e0e14', '#1c1c28', '#2e2e40', '#464660', '#6c6c8c'],
    'brass': ['#2a1a06', '#5a3a0c', '#8e6414', '#c4941e', '#f0c84a', '#fff0a0'],
    'boar': ['#1e120a', '#3a2214', '#5a3620', '#7c4c2c', '#a06a40', '#c48c5c'],
    'horn': ['#3a352c', '#6b6352', '#a89c82', '#d8cfb8', '#fffaf0'],
    'slime': ['#0a2410', '#124020', '#1e6430', '#2f8c3e', '#4fb850', '#8ae070', '#d0ffb0'],
    'bone': ['#2e2a22', '#504838', '#7a705a', '#a89c82', '#d8cfb8', '#fffaf0'],
    'moss': ['#0c1a0c', '#183418', '#265426', '#3a7a34', '#5aa048'],
    'ghost': ['#16304a', '#2a5478', '#4a86ac', '#7cb8d8', '#b4e4f4', '#effcff'],
    'plate': ['#10141e', '#1e2636', '#323e56', '#4c5c7c', '#7488a8', '#a8bcd8', '#e0ecff'],
    'purple': ['#0e0618', '#1c0c32', '#2e1650', '#46226e', '#62348e'],
    'stone': ['#141418', '#24242c', '#383844', '#50505e', '#6c6c7c', '#9090a0', '#c0c0cc'],
    'crystal': ['#06303a', '#0a5866', '#12889a', '#2cc0cc', '#7cf0ee', '#e0ffff'],
    'wood': ['#1e1008', '#3a2210', '#5a3818', '#7c5224', '#a07034'],
    'red': ['#2a0606', '#5a0c10', '#8c1418', '#c02424', '#ee4a3a'],
    'gold': ['#3a2404', '#6e4a08', '#a8740e', '#dcaa20', '#ffe066', '#fffbd0'],
    'fire': ['#5a1208', '#a8300c', '#e86a14', '#ffb02e', '#ffe680', '#ffffff'],
    'green_fire': ['#0a3a14', '#147a24', '#2cc03a', '#80ff70', '#e0ffd0'],
    'violet_glow': ['#3a1070', '#6a28c0', '#a060ff', '#d0b0ff', '#ffffff'],
    'ice': ['#0c2440', '#164070', '#2668a8', '#4a9ad8', '#8ccaf0', '#d0f0ff', '#ffffff'],
    'lavarock': ['#140a08', '#2a1410', '#422018', '#5e3020', '#7c4430'],
    'leaf': ['#0a1e0c', '#123a16', '#1e5c20', '#2f8a2c', '#52b840', '#9ae070'],
    'petal': ['#3a0a2a', '#6a1a4a', '#a8306e', '#e05a98', '#ff9ac8', '#ffd8ea'],
    'white': ['#3a3e50', '#6a7088', '#a0a8c0', '#d0d8e8', '#f4f8ff', '#ffffff'],
    'hair': ['#5a3a08', '#946414', '#c89428', '#f0c84a', '#fff0a0'],
    'beard': ['#3a1406', '#6e2a0c', '#a84a18', '#d87830', '#f0a860'],
    'pink_glow': ['#5a0a3a', '#a8186e', '#ff5ad1', '#ffb0ea', '#ffffff'],
}
RAMPS = {k: [hx(c) for c in v] for k, v in RAMPS.items()}


class Canvas:
    K = 2  # facteur de détail : coordonnées logiques x K pixels réels

    def __init__(self, w, h):
        self.k = Canvas.K
        w, h = w * self.k, h * self.k
        self.w, self.h = w, h
        self.px = [[None] * w for _ in range(h)]  # (rgba, mat, flat) ou None
        self.glow = []

    def put(self, x, y, col, mat='x', outline=True):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = (col, mat, outline)

    # -- formes ombrées -------------------------------------------------
    def _shade(self, ramp, lam, x, y, dither=True):
        n = len(ramp)
        v = max(0.0, min(0.999, lam))
        f = v * (n - 1)
        i = int(f)
        frac = f - i
        if dither and i < n - 1 and frac * 16 > BAYER[y % 4][x % 4] + 0.5 and 0.35 < frac < 0.65:
            i += 1
        elif frac > 0.65:
            i = min(n - 1, i + 1)
        return ramp[i]

    def ellipse(self, cx, cy, rx, ry, ramp, bias=0.0, mat=None, dither=True, flat=None):
        k = self.k; cx, cy, rx, ry = cx * k, cy * k, rx * k, ry * k
        R = RAMPS[ramp]
        mat = mat or ramp
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                u, v = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
                d = u * u + v * v
                if d > 1:
                    continue
                if flat is not None:
                    lam = flat
                else:
                    nz = math.sqrt(max(0, 1 - d))
                    lam = (u * LIGHT[0] + v * LIGHT[1] + nz * LIGHT[2]) * 0.62 + 0.38 + bias
                self.put(x, y, self._shade(R, lam, x, y, dither), mat)

    def poly(self, pts, ramp, bias=0.0, mat=None, grad=(0.0, 1.0)):
        """Polygone éclairé en dégradé vertical (haut clair, bas sombre) + biais latéral."""
        pts = [(x * self.k, y * self.k) for x, y in pts]
        R = RAMPS[ramp]
        mat = mat or ramp
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        x0, x1, y0, y1 = int(min(xs)), int(max(xs)) + 1, int(min(ys)), int(max(ys)) + 1
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if not _inside(x + 0.5, y + 0.5, pts):
                    continue
                ty = (y - y0) / max(1, y1 - y0)
                tx = (x - x0) / max(1, x1 - x0)
                lam = 0.78 - 0.45 * ty - 0.2 * tx + bias
                self.put(x, y, self._shade(R, lam, x, y), mat)

    def line(self, x0, y0, x1, y1, ramp, w=1.0, bias=0.0, mat=None):
        k = self.k; x0, y0, x1, y1, w = x0 * k, y0 * k, x1 * k, y1 * k, w * k
        R = RAMPS[ramp]
        mat = mat or ramp
        L = max(1, int(math.hypot(x1 - x0, y1 - y0) * 2))
        for i in range(L + 1):
            t = i / L
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            r = w / 2
            for yy in range(int(y - r - 1), int(y + r + 2)):
                for xx in range(int(x - r - 1), int(x + r + 2)):
                    if (xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2 <= r * r + 0.25:
                        lam = 0.6 + bias - 0.25 * ((yy + 0.5 - y) / max(r, 0.5))
                        self.put(xx, yy, self._shade(R, lam, xx, yy, False), mat)

    def dot(self, x, y, ramp, idx=-1, glow=False, outline=False):
        k = self.k
        for dy in range(k):
            for dx in range(k):
                self.put(int(x * k) + dx, int(y * k) + dy, RAMPS[ramp][idx], 'glow' if glow else ramp, outline)
        if glow:
            self.glow.append((int(x * k), int(y * k), RAMPS[ramp][max(0, len(RAMPS[ramp]) - 3)]))

    def eye(self, x, y, ramp='fire', big=False):
        """Œil lumineux : pixel blanc, halo coloré."""
        R = RAMPS[ramp]
        k = self.k
        X, Y = int(x * k), int(y * k)
        for dy in range(k):
            for dx in range(k):
                self.put(X + dx, Y + dy, R[-1] if (dx, dy) == (0, 0) else R[-2], 'glow', False)
        if big:
            for dy in range(k):
                self.put(X + k, Y + dy, R[-3], 'glow', False)
        for dx, dy in ((-1, 0), (k, 0), (0, -1), (0, k)):
            self.glow.append((X + dx, Y + dy, R[len(R) // 2]))

    # -- rendu ------------------------------------------------------------
    def image(self, outline=RAMPS['ink'][0]):
        img = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        P = img.load()
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x]:
                    P[x, y] = self.px[y][x][0]
        # contour extérieur
        out = img.copy()
        O = out.load()
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x]:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < self.w and 0 <= ny < self.h and self.px[ny][nx] and self.px[ny][nx][2]:
                        O[x, y] = outline
                        break
        # halos des yeux / gemmes (semi-transparents, ne recouvrent pas le corps)
        for gx, gy, col in self.glow:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = gx + dx, gy + dy
                if 0 <= nx < self.w and 0 <= ny < self.h and O[nx, ny][3] == 0:
                    O[nx, ny] = col[:3] + (120,)
        return out


def _inside(x, y, pts):
    c = False
    n = len(pts)
    j = n - 1
    for i in range(n):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi:
            c = not c
        j = i
    return c


def strip(frames):
    w, h = frames[0].size
    s = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        s.paste(f, (i * w, 0))
    return s
