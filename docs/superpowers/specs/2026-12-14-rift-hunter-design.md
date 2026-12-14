# RIFT HUNTER — design du prototype v0.1

Source : `RIFT_HUNTER_Cahier_des_charges_v2.docx` (boucle de jeu, ennemis, cartes, sauvegarde, PWA).

## Intention
Roguelite d'action en vue du dessus, sessions courtes. Le Veilleur se déplace (joystick / ZQSD), attaque seul à l'épée quand il s'immobilise, gagne des niveaux et choisit une carte parmi trois. Mode infini, boss récurrent, récompenses permanentes.

## Décisions validées avec l'utilisateur
- Pile : JavaScript ES modules + canvas 2D, **sans dépendance** (testable ici, servi tel quel par GitHub Pages).
- Périmètre : les 8 étapes du plan (boucle complète, sauvegarde, polissage, sons, PWA).
- Graphismes : pixel art dessiné par code, remplaçable par des PNG (`assets/sprites/manifest.json`). Sons générés par code et pré-rendus.
- Emplacement : racine du dépôt, prêt pour GitHub Pages.

## Choix de conception (mes décisions)
- Les 14 compétences de la section 6 et le système de cartes sont **fusionnés** : une carte = une compétence à rangs. « Balayage » devient « Tempête d'acier ».
- Tirage : par emplacement, 60 % de chances de piocher dans les favorites éligibles, 40 % dans les autres, puis poids de rareté ; repli sur le autre groupe si vide ; cartes de réserve (soin, pièces) si plus rien d'éligible.
- Simulation indépendante du DOM (`ArenaScene`), pas fixe 1/60 s : testable sous Node.
- Cinq ennemis + boss (Gardien du Rift : charge, balayage, pluie).
- Boss à 4 min 30 puis toutes les 4 min 30 ; récompense : soin + carte rare minimum.

## Hors périmètre
Compte et sauvegarde cloud ; sprites définitifs (fournis plus tard par l'utilisateur).
