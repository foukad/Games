# F2A Football Arena 27

Jeu de football 3D utilisant JavaScript ES6,
Three.js r170 et WebGL 2.

## Objectif
Améliorer le réalisme d'une simulation de football.

## Règles de développement
- Préserver la physique à 120 Hz.
- Préserver les animations Mixamo et l'IK.
- Éviter les refactorings non demandés.
- Privilégier les corrections minimales.
- Ne jamais modifier directement main.

## Code Review Rules
- Rechercher les régressions physiques.
- Vérifier les contacts pied-ballon.
- Vérifier les collisions des gardiens.
- Vérifier la synchronisation animation/physique.
- Examiner les effets sur les performances.
- Signaler les anomalies reproductibles.
- Distinguer les bugs confirmés des hypothèses.
- Ne pas approuver une correction uniquement
  parce que les tests existants réussissent.
