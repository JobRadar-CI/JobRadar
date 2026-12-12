# Maquettes de référence

Les 13 écrans `s01` à `s13` (390 × 844 px) sont découpés à partir de `planche-13-ecrans.png`, fournie par le responsable le 13/12/2026. Galerie : `maquettes.html`.

## Écrans à dériver

Ces écrans n'ont pas de maquette. On les construit en reprenant la même charte (tokens §6 de `CLAUDE.md`), les mêmes composants (boutons pilule, cartes 18 px, anneaux de score, pastilles, barre d'onglets) et le même ton. Chaque écran dérivé est signalé dans la PR qui l'introduit, avec une capture à 390 px, pour validation par le responsable.

| Écran | Route | Base visuelle |
| --- | --- | --- |
| Connexion | `/connexion` | s02 (numéro + code) |
| Profil, CV, réglages, suppression du compte | `/profil` | s07 (cartes) + s11 (listes) |
| Filtres des offres (panneau) | `/offres` | s08 (pastilles) |
| Détail d'une candidature | `/candidatures/[id]` | s11 + s10 |
| Confidentialité, CGU | `/confidentialite`, `/cgu` | s01 (en-tête public) |
| États vide, erreur, hors ligne, chargement | tous | s07 / s08 (squelettes, cartes) |
| Back-office admin | `/admin` | s07 (cartes chiffrées) + s08 (listes) |
| Versions ordinateur | toutes | maquettes mobiles, mise en page adaptative (§0 de `CLAUDE.md`) |
