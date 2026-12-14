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

## Contenu de la première version
Mode infini avec difficulté croissante, 5 ennemis (Charognard, Traqueur, Arbalétrier, Brute, Sorcier fendu), boss **Gardien du Rift** (charge, balayage, pluie) à 4 min 30 puis toutes les 4 min 30, 15 cartes à rangs (4 raretés), **deck favori** (5 max, tirage ~60/40), pièces et améliorations permanentes, sauvegarde `localStorage` versionnée, sons pré-rendus, mode effets réduits, PWA hors ligne.

## Où modifier quoi
- `src/game/config/balance.js` : **tous** les réglages (stats du héros, 60/40, plafonds, boss, scores…).
- `src/game/data/` : cartes, ennemis, vagues, améliorations permanentes (données pures).
- `src/game/systems/` : attaque automatique, tirage des cartes, directeur de difficulté, apparitions, sauvegarde, audio, entrées.
- `src/game/scenes/ArenaScene.js` : simulation du combat (sans DOM, testable). `src/game/render/` : rendu canvas pixel art.
- `src/app/` : écrans (menu, deck, améliorations, choix de carte, pause, résultats, HUD).

## Remplacer les sprites
Les sprites actuels sont dessinés par code (`src/game/render/spriteDefs.js`). Pour utiliser tes PNG, dépose-les dans `assets/sprites/` et déclare-les dans `assets/sprites/manifest.json` :

```json
{
  "player": "player.png",
  "charognard": { "file": "charognard.png", "unit": 1 }
}
```
Noms disponibles : `player`, `charognard`, `traqueur`, `arbaletrier`, `brute`, `sorcier`, `gardien`, `gem`, `coin`, `heart`.
`unit` = unités monde par pixel du PNG (défaut 2 ; le héros fait ~24 unités de haut, le boss ~48). Les sprites regardent **vers la droite** (retournés automatiquement). Les PNG sont centrés sur l'entité.

## Tests
- `npm test` : tests Node (tirage des cartes, sauvegarde, difficulté, simulation : attaque à l'arrêt, montée de niveau, boss, récompenses sans doublon…).
- `python3 tests/e2e/smoke.py [dossier_captures]` : parcours complet dans Chrome headless (Playwright) avec captures d'écran.

## Hors périmètre (pour plus tard)
Compte et sauvegarde cloud ; sprites définitifs ; équilibrage final (les valeurs sont des paramètres de prototype).

Documents de conception : `docs/superpowers/`.
