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

## Animation des joueurs : debug et tests

- **Debug en jeu** : touche **F8** pendant un match, ou `?anim=1` à la fin de l'adresse. Un panneau montre, pour le joueur contrôlé (ou le plus proche du ballon), sa vitesse, la cadence de ses foulées, les clips d'animation actifs avec leur poids et leur vitesse de lecture, et l'état de chaque pied, puis la distance pied-ballon au départ des frappes (et la durée de l'élan) et à chaque touche de dribble. Sous ses pieds, un anneau vert indique un pied posé qui ne glisse pas, un anneau rouge un pied posé qui glisse (plus de 0,4 m/s). En bas du panneau : le glissement moyen de tous les joueurs qui courent.
- **Console du navigateur** : `__anim.selfTest()` fait courir un joueur seul de 0 à 8 m/s et renvoie le glissement des pieds, l'état dominant à chaque vitesse et le plus grand saut de poids entre deux images. `__anim.selfTest({ang:Math.PI/4})` fait la même chose en biais (angle entre l'avant du corps et le déplacement, positif vers la droite). `__anim.setAnchor(false)` coupe l'ancrage du pied d'appui pour comparer.
- **Verrouillage des pieds par IK** : un pied qui se pose est retenu à sa place ; la cuisse et la jambe se plient ou se tendent pour qu'il y reste (jusqu'à 26 cm d'écart avec l'animation, 40 cm pendant un geste), puis il est relâché en douceur quand il se lève. Le pied qui frappe n'est jamais verrouillé. Ligne « IK pieds » du panneau F8, `__anim.setIK(false)` pour comparer, `__anim.selfTest({ik:true})`.
- **Ancrage du pied d'appui** : quand un pied est posé, le corps entier est décalé de quelques centimètres (18 cm au plus, 5 cm pour le porteur du ballon) pour que ce pied reste fixe pendant les virages, les gestes joués sur place et la célébration. La ligne « ancrage » du panneau F8 montre ce décalage.
- **Tests automatiques** : `node outils/tests/test_animation.js` (Node 22 et Chrome ; variable `CHROME` pour indiquer le chemin de Chrome). Le script ouvre le jeu sans fenêtre et vérifie la calibration, le glissement à chaque vitesse, les états (arrêt, marche, footing, sprint) et l'absence de saut de poids. Il joue ensuite deux matchs IA contre IA image par image (ancien puis nouveau comportement) et compare la distance pied-ballon quand le ballon part, à chaque touche de dribble, et le glissement des pieds en jeu.

## Physique du ballon : debug et tests

- **Debug en jeu** : touche **F9** pendant un match, ou `?ball=1` à la fin de l'adresse. Traînée jaune (2 dernières secondes), trajectoire prévue en pointillés bleus, flèche de vitesse, points de contact colorés (vert touche, cyan virage, orange touche sous pression, rouge ballon perdu, blanc réception, magenta frappe) et panneau (vitesse, hauteur, effet, état, dernier contact).
- **Conduite de balle physique** : le ballon roule seul entre deux touches ; une touche part quand le pied du joueur arrive au ballon. `__ball.free = false` remet l'ancienne conduite (ballon collé) pour comparer.
- **Pied de frappe** : chaque joueur a un pied fort (environ un sur quatre est gaucher). Il frappe de son pied fort, sauf si le ballon est nettement du côté de l'autre pied. Une frappe enroulée part de l'intérieur du pied qui donne cet effet, sinon de l'extérieur du pied fort avec moins d'effet. Le pied faible est un peu moins précis. Les clips de passe et de tir sont joués en miroir pour l'autre pied (`hmMirror`).
- **Contact de frappe** : au chargement, `hmCalib` mesure dans chaque clip le pied qui frappe, l'instant et le point de contact de l'orteil (`HM.kc`, `HM.kf`). Pendant l'élan, le ballon est amené sous ce point, et il part quand l'orteil de la pose affichée le touche (ou passe au plus près), avec une seule impulsion.
- **Réception et récupération** : quand un joueur prend le ballon, celui-ci garde sa course jusqu'à ce qu'un pied le touche vraiment (au plus 0,45 s), puis le premier contact le dirige. Un ballon qui s'éloigne du joueur n'est pas pris tant qu'il ne l'a pas rattrapé.
- **Contrôle orienté (ballon aérien)** : un ballon haut est amorti de la tête, de la poitrine ou de la cuisse puis poussé vers l'attaque (sur le côté si un défenseur est dans le dos, protégé s'il est collé ; vers le stick pour un joueur humain). Sans stick, le joueur se retourne et part avec le ballon.
- **Console** : `__ball.sim({vx:10})`, `__ball.sim({vz:8})`, `__ball.sim({z:2})`… simulent un ballon seul avec la physique du jeu (pas fixe 1/120 s) et renvoient distance, hauteur max, rebonds, durée de vol, instant d'arrêt.
- **Tests automatiques** : `node outils/tests/test_ballon.js` (roulement, pluie, gravité, rebond, air, effet, déterminisme, clips de frappe et leur miroir, choix du pied, puis deux matchs IA : conduite, contact du pied, pertes, une seule impulsion par frappe, orteil au ballon au départ).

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
- Voix des commentateurs : synthèse [Piper](https://github.com/rhasspy/piper) (MIT). Commentateur principal : modèle « MLS » (lecteur 3190, données Multilingual LibriSpeech, CC BY 4.0), extraits `voix/pierre.js` sous CC BY 4.0. Consultante : modèle « UPMC » (voix Jessica, données MaryTTS UPMC, CC BY-SA 4.0), extraits `voix/jessica.js` sous CC BY-SA 4.0.
