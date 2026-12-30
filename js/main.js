/* Point d'entrée : charge le jeu (l'import de core/loop.js évalue tous les modules dans l'ordre des couches)
   et expose les interfaces de test et de debug sur window.
   - window.__anim : animation (selfTest, run, stats, ADBG...), touche F8 ou ?anim=1   -> js/animation/mixer.js
   - window.__ball : physique du ballon (sim, DRS, KST...), touche F9 ou ?ball=1       -> js/physics/ball.js
   - window.__fc   : G (match en cours), cfg, startGame                                -> js/core/loop.js
   - window.__perf : diagnostic de performances, touche F7 ou ?perf=1                  -> js/core/perf.js
   - window.__ballErr : erreur de chargement du modèle 3D du ballon (lecture seule)   -> js/rendering/scene.js */
import './vendor/three-global.js';
import './animation/slerp.js';
import { ANIM_API } from './animation/mixer.js';
import { BALL_API } from './physics/ball.js';
import { BALLERR } from './rendering/scene.js';
import { FC_API } from './core/loop.js';
import { PERF } from './core/perf.js';
import './ui/icons.js';

window.__anim = ANIM_API;
window.__ball = BALL_API;
window.__fc = FC_API;
window.__perf = PERF;
Object.defineProperty(window, '__ballErr', { get: () => BALLERR.v, configurable: true });
