/* Bus d'événements minimal : un module bas niveau (ballon, animation) prévient les modules plus hauts
   (audio, HUD) sans les importer, ce qui évite les dépendances circulaires.
   on('kick', fn) -> fonction de désabonnement ; emit('kick', données) appelle les abonnés dans l'ordre. */
const subs = new Map();

export function on(type, fn) {
  if (!subs.has(type)) subs.set(type, []);
  subs.get(type).push(fn);
  return () => off(type, fn);
}

export function off(type, fn) {
  const list = subs.get(type);
  if (!list) return;
  const i = list.indexOf(fn);
  if (i >= 0) list.splice(i, 1);
}

export function emit(type, data) {
  const list = subs.get(type);
  if (!list) return;
  for (const fn of list.slice()) fn(data);
}
