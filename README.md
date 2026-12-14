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
- **6 héros jouables**, chacun avec son arme et son talent : le Veilleur (arc, 3★), Kaëlis (lame, 4★), Nyra (bâton magique à tête chercheuse, 4★), Brann (marteau de zone, 4★), Séraphine (lance, 5★), Vex (faux, vol de vie, 5★). Les doublons donnent de l'**Éveil** (jusqu'à 6, +8 % dégâts et PV par niveau).
- **Invocation façon gacha** : bannière vedette (héros 5★ qui change chaque semaine, 4★ mis en avant chaque jour, 50/50 puis garanti) et bannière permanente. Tirages ×1 (100 💎) et ×10, 5★ 1,5 % avec pitié douce dès 55 et garantie au 70e, 4★ ou mieux tous les 10. Animation d'invocation (portail, étoile filante de la couleur de la rareté, cartes révélées). **Aucun achat réel** : les cristaux se gagnent en jouant.
- **13 reliques** (3★ à 5★) à équiper sur 2 emplacements : dégâts, PV, cadence, brûlure, éclair, projectile supplémentaire, résurrection…
- **4 biomes** à débloquer (Cryptes du Rift, Glacier d'Ombre, Forge infernale, Jardin putride) avec leur sol, leurs obstacles, leurs ennemis, leurs boss et une difficulté croissante (et plus de cristaux).
- **Missions quotidiennes** (3 par jour), **20 succès**, **calendrier de connexion** sur 7 jours.
- **Manches de 5 vagues, puis un boss**, avec compteur exact et obstacles qui changent de place à chaque vague.
- **6 boss** : Gardien du Rift, Liche du Rift, Colosse de pierre, Reine de givre, Seigneur de la forge, Mère-racine.
- **17 ennemis**, dont Loup de givre (ralentit), Élémentaire de glace, Diablotin de lave (flaques de lave), Golem de magma (explose), Spore (nuage toxique), Liane carnivore (tourelle).
- **32 cartes** de flèches, d'éléments et de corps à corps, 6 raretés dont Mythique et Maudite ; les cartes de trajectoire de flèches ne sont proposées qu'aux héros à distance.
- Sauvegarde `localStorage` (version 2, les anciennes sauvegardes sont migrées), sons, mode effets réduits, PWA hors ligne.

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
- `src/app/` : écrans (accueil, invocation, héros et reliques, missions, expédition, deck, améliorations, choix de carte, pause, résultats, HUD) ; `styles/gacha.css` pour le style des menus.
- `src/game/data/heroes.js`, `relics.js`, `biomes.js`, `meta.js` (bannières, taux, missions, succès) ; `src/game/systems/Gacha.js` et `Progress.js`.

## Graphismes
- **Héros, monstres et boss** : sprites HD (double résolution) ombrés à 4 images d'animation, générés par `tools/sprites/gen.py` (formes éclairées, contour, reflets, yeux lumineux) dans `assets/sprites/hd-*.png`. Sols HD propres à chaque biome, caméra rapprochée. Relancer `python3 tools/sprites/gen.py` après modification. L'arc du héros est dessiné en code (`drawBow` dans `Renderer.js`).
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
- `python3 tests/e2e/gacha.py` : parcours invocation, héros, biome, missions dans un vrai navigateur.
- `npm test` : tests Node (tirage des cartes, sauvegarde, difficulté, simulation : attaque à l'arrêt, montée de niveau, boss, récompenses sans doublon…).
- `python3 tests/e2e/smoke.py [dossier_captures]` : parcours complet dans Chrome headless (Playwright) avec captures d'écran.

## Hors périmètre (pour plus tard)
Compte et sauvegarde cloud ; sprites définitifs ; équilibrage final (les valeurs sont des paramètres de prototype).

Documents de conception : `docs/superpowers/`.
