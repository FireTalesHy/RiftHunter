#!/usr/bin/env python3
"""Précalcule les effets pixelfx (https://github.com/patch-gg/pixelfx, licence MIT) en bandes de sprites
à l'échelle du pixel art du jeu (1 pixel = 2 unités monde).

Usage : PIXELFX=/chemin/vers/pixelfx python3 tools/fx/bake.py
Écrit assets/fx/<nom>.png et src/game/render/fxManifest.js.
"""
import json, os, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PFX = os.environ.get('PIXELFX', '/tmp/ext/pixelfx')
OUT = os.path.join(ROOT, 'assets', 'fx')
ART = 2  # unités monde par pixel d'art

FIRE = ["#1f0b10", "#4a1118", "#8c1d1c", "#cc3a1a", "#f2701f", "#ffae35", "#ffe27a", "#fff8d6"]
VOLT = ["#24160a", "#5e3a0c", "#a8680f", "#e8a218", "#ffd23c", "#fff08a", "#ffffff"]
ELEC = ["#0a0f2e", "#172a78", "#2550d0", "#3f8cff", "#7cc8ff", "#c8f0ff", "#ffffff"]
ARCANE = ["#140a26", "#2b1252", "#481c88", "#6b2cc0", "#9a48ec", "#c684ff", "#ecc8ff", "#ffffff"]
GOLD = ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"]
GREEN = ["#0d1a0c", "#173a14", "#265e18", "#3f8a1e", "#6cb82a", "#a8e04a", "#e0ff8a"]

# nom : (effet pixelfx, options, i/s, largeur visée en unités monde)
SPECS = {
    'fire_arrow': ('fire/fireball', {}, 15, 48),
    'burn': ('fire/spirit-flame', {'palette': FIRE}, 12, 26),
    'zap': ('lightning/zap-hit', {'palette': VOLT}, 20, 84),
    'volt_arrow': ('projectiles/plasma-shot', {'palette': VOLT}, 15, 38),
    'homing_arrow': ('projectiles/laser-bolt', {'palette': ARCANE}, 15, 36),
    'bounce': ('impacts/bullet-impact', {'palette': ELEC}, 20, 90),
    'rico': ('impacts/hit-spark', {'palette': GOLD}, 20, 84),
    'crit': ('impacts/crit-hit', {}, 20, 100),
    'boom': ('explosions/plasma-explosion', {'palette': FIRE}, 18, 110),
    'portal': ('spawn/spawn-portal', {}, 15, 70),
    'poof': ('spawn/poof', {'palette': GREEN}, 15, 46),
    'boss_in': ('shadow/dark-explosion', {}, 15, 190),
    'boss_out': ('explosions/plasma-explosion', {}, 18, 220),
    # corps à corps : (effet, options, i/s, largeur, ancrage) ; 'center' = centre de l'effet,
    # 'front' = x d'origine (le combattant) et y au centre de l'effet, pour pouvoir le tourner vers la cible
    'spin': ('melee/spin-slash', {}, 20, 190, 'center'),
    'claw': ('melee/claw-swipe', {'palette': ARCANE}, 20, 80, 'front'),
    'hammer': ('melee/hammer-smash', {}, 18, 170, 'center'),
    'reap': ('melee/scythe-reap', {}, 18, 270, 'front'),
    'flurry': ('melee/dagger-flurry', {}, 20, 110, 'front'),
    'thrust': ('melee/thrust', {'palette': GOLD}, 20, 170, 'front'),
    'dagger_hit': ('melee/sword-slash', {}, 20, 54, 'center'),
    'mythic': ('arcane/mana-burst', {'palette': GOLD}, 18, 130, 'center'),
    'cursed': ('shadow/hex-sigil', {}, 15, 110, 'center'),
    # impacts et retours de jeu
    'hit': ('impacts/hit-spark', {}, 20, 44, 'center'),
    'death': ('spawn/poof', {'palette': ["#140a26", "#2b1252", "#481c88", "#6b2cc0", "#9a48ec", "#c684ff", "#ecc8ff"]}, 15, 50),
    'level_up': ('ui/level-up', {}, 15, 110),
    'heal': ('holy/heal', {}, 15, 54),
    'collect': ('pickups/collect-burst', {'palette': GOLD}, 18, 46, 'center'),
    'hurt': ('impacts/blunt-hit', {'palette': ["#2a0606", "#5a0c10", "#8c1418", "#c02424", "#ee4a3a", "#ff9a8a", "#ffffff"]}, 20, 60, 'center'),
    'slam': ('impacts/ground-slam', {}, 15, 120),
    'orb': ('arcane/arcane-orb', {'palette': ELEC}, 12, 30, 'center'),
    'eorb': ('projectiles/plasma-shot', {'palette': ARCANE}, 15, 26),
    'egreen': ('projectiles/plasma-shot', {'palette': GREEN}, 15, 26),
    # décor animé
    'brazier': ('fire/brazier', {}, 12, 64),
    'torch': ('fire/torch', {}, 12, 40),
    'candle': ('fire/candle', {}, 10, 26),
    'spirit_flame': ('fire/spirit-flame', {}, 10, 34),
    'shadow_flame': ('shadow/shadow-flames', {}, 10, 44),
    'toxic': ('nature/toxic-puddle', {}, 10, 110, 'center'),
    'rune_circle': ('arcane/rune-circle', {}, 10, 170, 'center'),
    'necro': ('shadow/necro-skulls', {}, 10, 70),
    'ice_crystal': ('ice/ice-crystal', {}, 10, 40),
}


def bake(name, fx, opts, fps, width, anchor='origin'):
    args = ['node', 'tools/render.mjs', fx, '--sheet', '--fps', str(fps), '--out', f'/tmp/pfx-bake/{name}']
    if opts:
        args += ['--opts', json.dumps(opts)]
    subprocess.run(args, cwd=PFX, check=True, capture_output=True)
    d = f'/tmp/pfx-bake/{name}'
    js = next(os.path.join(r, f) for r, _, fs in os.walk(d) for f in fs if f.endswith('.json'))
    meta = json.load(open(js))
    sheet = Image.open(os.path.join(os.path.dirname(js), meta['meta']['image'])).convert('RGBA')
    px = meta['meta']['pixelfx']
    fw, fh = px['frameSize']
    frames = [sheet.crop((f['frame']['x'], f['frame']['y'], f['frame']['x'] + fw, f['frame']['y'] + fh)) for f in meta['frames']]
    # zone utile commune à toutes les images
    box = None
    for f in frames:
        b = f.getbbox()
        if b: box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    if box is None: box = (0, 0, fw, fh)
    k = width / ART / fw  # pixels d'art par pixel pixelfx
    cw, ch = box[2] - box[0], box[3] - box[1]
    tw, th = max(2, round(cw * k)), max(2, round(ch * k))
    strip = Image.new('RGBA', (tw * len(frames), th))
    for i, f in enumerate(frames):
        strip.paste(f.crop(box).resize((tw, th), Image.LANCZOS), (i * tw, 0))
    strip.save(os.path.join(OUT, f'{name}.png'))
    ox, oy = px['pivot']
    if anchor != 'origin':  # centre de masse lumineuse de toutes les images
        cx = cy = w8 = 0
        for f in frames:
            a = f.getchannel('A').resize((fw // 4, fh // 4))
            for j, v in enumerate(a.tobytes()):
                if v > 40: cx += (j % (fw // 4)) * 4 * v; cy += (j // (fw // 4)) * 4 * v; w8 += v
        if w8:
            if anchor == 'center': ox = cx / w8
            oy = cy / w8
    return {'file': f'{name}.png', 'w': tw, 'h': th, 'n': len(frames), 'fps': px['fps'], 'loop': px['loop'],
            'px': round((ox - box[0]) * k, 2), 'py': round((oy - box[1]) * k, 2), 'src': fx}


def main():
    os.makedirs(OUT, exist_ok=True)
    man = {}
    for name, spec in SPECS.items():
        man[name] = bake(name, *spec)
        print(name, man[name]['w'], 'x', man[name]['h'], man[name]['n'], 'images')
    body = json.dumps(man, indent=2, ensure_ascii=False)
    with open(os.path.join(ROOT, 'src', 'game', 'render', 'fxManifest.js'), 'w') as f:
        f.write('// Généré par tools/fx/bake.py à partir de pixelfx (MIT). Ne pas modifier à la main.\n')
        f.write('// w, h : taille d\'une image en pixels d\'art ; px, py : point d\'ancrage ; n images à fps i/s.\n')
        f.write(f'export const FX_MANIFEST = {body};\n')


if __name__ == '__main__':
    sys.exit(main())
