# FC Star 27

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

Match rapide, Carrière (manager), Ligue des champions, Ligue 1, Liga, Serie A, Coupe des nations et 2 joueurs sur le même clavier. Les paramètres (durée, difficulté de l'IA, assistance, météo, moment de la journée, caméra, son, voix) sont dans la page Paramètres. Les noms des joueurs se modifient dans le menu « Modifier les joueurs ».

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
