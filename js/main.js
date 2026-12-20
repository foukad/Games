/* Point d'entrée : charge le jeu et expose les interfaces de test et de debug sur window.
   - window.__anim : animation (selfTest, run, stats, ADBG...), touche F8 ou ?anim=1   -> js/animation/mixer.js
   - window.__ball : physique du ballon (sim, DRS, KST...), touche F9 ou ?ball=1       -> js/physics/ball.js
   - window.__fc   : G (match en cours), cfg, startGame
   - window.__ballErr : erreur de chargement du modèle 3D du ballon (posée par le rendu, inchangée)
   Étape 3 du découpage : le reste du jeu est encore dans legacy.js (boucle requestAnimationFrame comprise). */
import { ANIM_API } from './animation/mixer.js';
import { BALL_API } from './physics/ball.js';
import { FC_API } from './legacy.js';

window.__anim = ANIM_API;
window.__ball = BALL_API;
window.__fc = FC_API;
