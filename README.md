# RIFT HUNTER

**▶ Jouer en ligne : https://firetaleshy.github.io/RiftHunter/**

Roguelite d'action dark fantasy en vue du dessus, jouable sur mobile et ordinateur (navigateur, installable en PWA).
Le Veilleur se déplace pour esquiver ; **dès qu'il s'immobilise, il tire seul à l'arc** sur l'ennemi le plus proche. Chaque niveau offre le choix entre trois cartes.

## Jouer
- En ligne : [https://firetaleshy.github.io/RiftHunter/](https://firetaleshy.github.io/RiftHunter/) (GitHub Pages, branche `main`, racine). Également listé sur [GameBank](https://firetaleshy.github.io/WBwyzanfiret/rifthunter.html).
- En local : `npm start` (ou `python3 -m http.server 8080`) puis ouvrir `http://localhost:8080`

| Action | Mobile | Ordinateur |
|---|---|---|
| Déplacement | joystick tactile (zone gauche) | ZQSD / WASD / flèches |
| Attaque | automatique après ~0,2 s d'immobilité | idem |
| Onde tranchante | bouton à droite | Espace |
| Pause | bouton en haut à droite | Échap |

## Contenu
- **Manches de 5 vagues, puis un boss.** Chaque vague a un nombre d'ennemis fixe, annoncé à l'écran et suivi par le compteur en haut à droite (apparus, restants, total de la manche). La vague suivante ne commence qu'une fois la précédente vaincue.
- **Obstacles mobiles** : des blocs de pierre bloquent le héros, les ennemis et les tirs. Ils changent de disposition entre chaque vague (Ruines, Couloirs coulissants, Anneau tournant, Croix pulsante, Étau) et bougent pendant la vague. Les spectres les traversent.
- **3 boss en rotation** : Gardien du Rift (charge, balayage, pluie), Liche du Rift (spirale de projectiles, invocation de spectres, nova), Colosse de pierre (séisme, salve de pierres, charge).
- **11 ennemis** : Charognard, Traqueur, Arbalétrier, Brute, Sorcier fendu, Bombe rampante (explose), Chargeur cornu (charge en ligne), Gelée scindeuse (se divise), Chaman d'os (soigne), Spectre (traverse les obstacles).
- **32 cartes à rangs** : flèches (enflammées, électriques, rebondissantes, ricochets, explosives, chercheuses…) et **corps à corps** qui agit tout seul autour du héros (Dagues tournoyantes, Griffes d'ombre, Estoc fulgurant, Tourbillon d'acier, Marteau sismique, Danse des lames, Faux du néant, Nova de lames).
- **6 raretés** : commune, rare, épique, légendaire, plus deux spéciales : **Mythique** (très rare, cadre arc-en-ciel animé, effets plein écran) et **Maudite** (gros bonus avec un prix à payer : moins de PV ou plus de dégâts reçus).
- Gros impacts : gel d'impact (hit-stop), tremblement, éclair plein écran, exécution des ennemis affaiblis ; **deck favori** (5 max, tirage ~60/40), pièces et améliorations permanentes, sauvegarde `localStorage`, sons, mode effets réduits, PWA hors ligne.

## Effets visuels (pixelfx)
Les effets des nouvelles cartes, des portails d'apparition et des boss viennent de [pixelfx](https://github.com/patch-gg/pixelfx) (licence MIT, voir `assets/fx/LICENSE-pixelfx.txt`) : boule de feu, flamme, éclair, impacts, explosion, portail, etc. Ils sont précalculés en bandes de sprites à l'échelle du pixel art du jeu (`assets/fx/`, `src/game/render/fxManifest.js`).

Pour en changer ou en ajouter : modifier la liste `SPECS` de `tools/fx/bake.py` (effet, palette, largeur), puis
```bash
git clone https://github.com/patch-gg/pixelfx /tmp/pixelfx
PIXELFX=/tmp/pixelfx python3 tools/fx/bake.py
```

## Où modifier quoi
- `src/game/config/balance.js` : **tous** les réglages (stats du héros, 60/40, plafonds, boss, scores…).
- `src/game/data/` : cartes, ennemis et boss, composition des vagues (`waves.js`), dispositions d'obstacles (`layouts.js`), améliorations permanentes.
- `src/game/systems/` : attaque automatique, tirage des cartes, directeur de difficulté, apparitions, sauvegarde, audio, entrées.
- `src/game/scenes/ArenaScene.js` : simulation du combat (sans DOM, testable). `src/game/render/` : rendu canvas pixel art.
- `src/app/` : écrans (menu, deck, améliorations, choix de carte, pause, résultats, HUD).

## Graphismes
- **Héros, monstres et boss** : sprites ombrés à 4 images d'animation, générés par `tools/sprites/gen.py` (formes éclairées, contour, reflets, yeux lumineux) dans `assets/sprites/hd-*.png`. Relancer `python3 tools/sprites/gen.py` après modification. L'arc du héros est dessiné en code (`drawBow` dans `Renderer.js`).
- **Décor** : os, crânes, rochers, champignons et cristaux lumineux, herbes, épées plantées, bannières, stèles (`tools/sprites/decor.py` → `assets/decor/`), plus braseros, torches, bougies, flammes spectrales, flaques toxiques, cristaux de glace et cercle runique animés (pixelfx), halos de lumière et lucioles. Placement dans `src/game/render/Decor.js`.
- **Effets** : impacts, morts, montée de niveau, soins, pièces, coups reçus, ondes de choc, orbes, projectiles ennemis… tous issus de pixelfx (voir plus haut).

## Remplacer les sprites
Les sprites de secours sont dessinés par code (`src/game/render/spriteDefs.js`) ; les sprites HD sont déclarés dans `assets/sprites/manifest.json`. Pour utiliser tes PNG, dépose-les dans `assets/sprites/` et déclare-les dans `assets/sprites/manifest.json` :

```json
{
  "player": "player.png",
  "charognard": { "file": "charognard.png", "unit": 1, "frames": 4, "fps": 7 }
}
```
`frames` : nombre d'images d'animation alignées horizontalement dans le PNG.
Noms disponibles : `player`, `charognard`, `traqueur`, `arbaletrier`, `brute`, `sorcier`, `kamikaze`, `chargeur`, `scindeur`, `gelee`, `chaman`, `spectre`, `gardien`, `liche`, `colosse`, `gem`, `coin`, `heart`.
`unit` = unités monde par pixel du PNG (défaut 2 ; le héros fait ~24 unités de haut, le boss ~48). Les sprites regardent **vers la droite** (retournés automatiquement). Les PNG sont centrés sur l'entité.

## Tests
- `npm test` : tests Node (tirage des cartes, sauvegarde, difficulté, simulation : attaque à l'arrêt, montée de niveau, boss, récompenses sans doublon…).
- `python3 tests/e2e/smoke.py [dossier_captures]` : parcours complet dans Chrome headless (Playwright) avec captures d'écran.

## Hors périmètre (pour plus tard)
Compte et sauvegarde cloud ; sprites définitifs ; équilibrage final (les valeurs sont des paramètres de prototype).

Documents de conception : `docs/superpowers/`.
