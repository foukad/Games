/* Pont temporaire vers les couches supérieures.
   Un module bas niveau (ballon, animation) qui doit appeler une fonction d'un module plus haut (audio, HUD, IA, legacy.js)
   passe par BR.nom : le module propriétaire déclare ses noms avec provide({ get nom() {...} }) à son chargement.
   Aucun import vers le haut, donc aucun cycle. Le pont se réduit à mesure que legacy.js est découpé. */
export const BR = {};

export function provide(obj) {
  Object.defineProperties(BR, Object.getOwnPropertyDescriptors(obj));
}
