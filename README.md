# F2A Football Arena 27

*Allume le stade.*

Jeu de football 3D qui tourne directement dans le navigateur (HTML + JavaScript + [Three.js](https://threejs.org/) r128). Tout le jeu tient dans un seul fichier, `index.html`.

## Contenu

- `index.html` : le jeu complet (menus, moteur de match, IA, rendu 3D, sons).
- `ybot.glb` : modèle 3D des joueurs (personnage Y Bot de Mixamo, converti en glTF pour le jeu).

## Lancer le jeu en local

Le modèle `ybot.glb` est chargé avec `fetch`, ce qui ne marche pas en ouvrant le fichier directement (`file://`). Il faut un petit serveur web :

```bash
# avec Python
python3 -m http.server 8080
# ou avec Node
npx serve .
# ou avec Java 18+
jwebserver -p 8080
```

Puis ouvrir http://localhost:8080 dans le navigateur. Une connexion Internet est nécessaire au premier lancement (Three.js et les polices sont chargés depuis un CDN).

## Modes de jeu

La page d'accueil regroupe les modes par rubrique :

- **Jouer** : Match rapide et 2 joueurs sur le même clavier.
- **Carrières** : carrière entraîneur (manager) et carrière joueur (crée ton joueur, joue tes matchs en ne contrôlant que lui, progresse, change de club, sois appelé en sélection).
- **Championnats** : Ligue 1, Liga, Serie A.
- **Coupes** : Ligue des champions, Coupe des nations.
- **Trophées, équipes et joueurs** : palmarès, base de joueurs filtrable par équipe, pays et région, et création de ta propre équipe (nom, code, pays, couleurs, onze joueurs).
 Les paramètres (durée, difficulté de l'IA, assistance, météo, moment de la journée, caméra, son, voix) sont dans la page Paramètres. Les noms des joueurs se modifient dans le menu « Modifier les joueurs ».

## Commandes

| Action | Joueur 1 (clavier) | Joueur 2 (clavier) | Manette PS4 |
|---|---|---|---|
| Déplacement | Z Q S D | Flèches | Stick gauche |
| Passe / pressing | C | K | ✕ |
| Tir / tacle (glissé sans ballon) | Espace | L | ○ |
| Sprint | Maj | J | R2 |
| Changer de joueur | E | I | △ ou L1 |
| Geste technique | F | U | R1 |
| Tactique | T | H | L2 |

Sur téléphone (iPhone, Android), des commandes tactiles apparaissent : joystick à gauche, boutons Passe, Tir, Sprint, Changer et Geste à droite.

## Licences et crédits

- Three.js est sous licence MIT.
- Le personnage Y Bot vient de [Mixamo](https://www.mixamo.com/) (Adobe). Les personnages et animations Mixamo sont libres d'utilisation dans un jeu, mais ne doivent pas être redistribués seuls comme ressources brutes. Ici, le modèle est fourni uniquement converti et intégré pour faire tourner le jeu : ne le réutilisez pas séparément.
- Les noms d'équipes et de clubs sont des noms de pays ou de villes ; le jeu n'utilise aucun logo ni marque officielle.

## Crédits

- Logo F2A (flamme, ballon et texte en cercle) et nom du jeu en 3D : créés pour le jeu, police Saira Condensed (SIL OFL) convertie pour les lettres en relief.
- Drapeaux des sélections : flag-icons par Panayiotis Lipiridis (https://github.com/lipis/flag-icons), licence MIT. Les écussons des clubs sont inventés pour le jeu (aucun logo officiel).
- Ballon : « Football Design Blue » par NAEEMSADIQ (https://sketchfab.com/NAEEMSKT), licence CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Texture réduite et maillage simplifié.
- Trophée : « Football Trophy » par Lasercat (https://sketchfab.com/Lasercat), licence CC BY 4.0. Rendu en image dorée.
- Joueurs : personnage et animations Mixamo (Adobe).
- Sons du stade : Mixkit (licence gratuite).
- Voix des commentateurs : synthèse [Piper](https://github.com/rhasspy/piper) (MIT), modèle « UPMC » (voix Pierre et Jessica, données MaryTTS UPMC, CC BY-SA 4.0). Les extraits générés (`voix/pierre.js`, `voix/jessica.js`) sont sous CC BY-SA 4.0.
