# RIFT HUNTER Implementation Plan

> Exécution native, tâche par tâche, avec tests Node (`npm test`) et test navigateur (`tests/e2e/smoke.py`).

**Goal:** prototype jouable complet de RIFT HUNTER.
**Architecture:** simulation pure (`ArenaScene`) + rendu canvas (`Renderer`) + écrans DOM (`src/app`). Réglages dans `game/config/balance.js`, contenu dans `game/data/`.
**Tech Stack:** JS ES modules, canvas 2D, WebAudio (buffers pré-rendus), localStorage, PWA.
**Spec:** `docs/superpowers/specs/2026-12-14-rift-hunter-design.md`

## Global Constraints
- Valeurs de départ du Veilleur : 100 PV, 18 dégâts, 0,75 s, portée 62 px, 220 px/s ; tout réglage dans `balance.js`.
- Attaque après 150–250 ms d'immobilité ; jamais de déplacement automatique.
- Pas de bouton sans fonction ; pause = simulation et minuteries figées.
- Favorites par défaut : Lame affûtée, Orbe gardien, Souverain du sang, Tempête d'acier (max 5), cible 60/40.

## Review Focus
- Sauvegarde corrompue ou d'un autre schéma -> valeurs par défaut sans plantage.
- Double clic sur une carte / sur Recommencer -> une seule récompense.
- Onglet masqué en plein combat -> pause automatique.
- Écran très étroit ou paysage large -> ennemis apparaissent hors écran.
- Plus aucune carte éligible -> cartes de réserve proposées.

## Tâches
1. Données, réglages, systèmes purs (cartes, difficulté, sauvegarde) + tests.
2. Simulation (déplacement, attaque à l'arrêt, ennemis, boss, XP, cartes, fin de partie) + tests.
3. Rendu pixel art, entrées (joystick/clavier), écrans DOM, HUD.
4. Audio pré-rendu, PWA, README.
5. Test navigateur headless (captures, parcours complet), corrections, publication.
