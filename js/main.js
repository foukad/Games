/* Point d'entrée : charge le jeu et expose les interfaces de test et de debug sur window.
   - window.__anim : animation (selfTest, run, stats, ADBG...), touche F8 ou ?anim=1
   - window.__ball : physique du ballon (sim, DRS, KST...), touche F9 ou ?ball=1
   - window.__fc   : G (match en cours), cfg, startGame
   Étape 2 du découpage : le reste du jeu est encore dans legacy.js (boucle requestAnimationFrame comprise). */
import { ANIM_API, BALL_API, FC_API } from './legacy.js';

window.__anim = ANIM_API;
window.__ball = BALL_API;
window.__fc = FC_API;
