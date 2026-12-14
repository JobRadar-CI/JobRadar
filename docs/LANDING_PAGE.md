# JobRadar · Landing page (page d'accueil publique `/`)

> Spécification de construction pour Claude Code / Codex. À lire avec `CLAUDE.md` (§6 design, §14 PWA et performance, §20 animations) et `MODULES_A_CONSTRUIRE.md` (le module M11 renvoie ici).
> Maquettes : `../maquettes/landing/` (une par section, mobile 390 px et ordinateur 1440 px, plus la page complète). Source modifiable : `landing.html`.

| Page complète mobile | Page complète ordinateur |
| --- | --- |
| ![mobile](../maquettes/landing/lp-page-complete-mobile.png) | ![ordinateur](../maquettes/landing/lp-page-complete-ordinateur.png) |

---

## 1. Objectif

- **But principal** : faire commencer l'inscription (« Commencer gratuitement ») ou la visite de démo, depuis un téléphone Android, en moins de 30 secondes de lecture.
- **But secondaire** : rassurer (pas d'arnaque, gratuit, données protégées), expliquer le prix, orienter les recruteurs vers `/recruteurs`.
- **Indicateurs** : taux de clic sur « Commencer gratuitement » et « Visiter en démo », inscriptions terminées, installations PWA (Vercel Web Analytics, sans donnée personnelle).

## 2. Public

- Chercheurs d'emploi en Côte d'Ivoire, 18 à 40 ans, francophones, **Android d'entrée ou milieu de gamme**, data mobile chère, souvent en 3G.
- Lisent vite, en faisant défiler ; viennent souvent d'un lien partagé sur WhatsApp ou Facebook.
- Ton : chaleureux, tutoiement, phrases courtes, zéro jargon (« score sur 100 », pas « matching vectoriel »).

## 3. Règles générales

- Mobile d'abord. Sur ordinateur, mise en page en colonnes (pas de colonne étroite centrée, §0 de `CLAUDE.md`).
- Charte : navy `#081D35`, menthe `#27D9A0`, bleu `#2563EB`, fond `#F5F7FA` ; Poppins (titres), Inter (texte) via `next/font`. Slogan « Détectez votre avenir. » en surtitre du héros et de l'appel final.
- Boutons pilule ≥ 44 px ; corps ≥ 16 px dans le code (les maquettes sont plus denses : le code garde 16 px).
- **Rien de fictif présenté comme réel** : pas de chiffres d'utilisateurs, pas de faux logos d'entreprises, pas de faux témoignages en production (voir §4.10).
- Tous les textes de la page dans un fichier unique `lib/landing/content.ts` (modifiables sans toucher la mise en page). Prix lus dans la table `plans`.
- Page **statique** (Server Component, revalidation 1 h pour les prix) ; composants clients seulement pour le bandeau d'installation, l'accordéon FAQ et les animations.

---

## 4. Sections

L'ordre ci-dessous est l'ordre d'affichage. Chaque section a un `id` (ancre) pour la navigation.

### 4.1 Bandeau d'installation (mobile seulement)
- **Texte** : « JobRadar · Installe l'appli · gratuit · 1 Mo » + bouton « INSTALLER ».
- **Comportement** : Android → `beforeinstallprompt` ; iPhone → feuille d'instructions « Partager › Sur l'écran d'accueil ». Caché si déjà installé (`display-mode: standalone`) ou fermé (préférence d'interface en `localStorage`, réaffiché après 7 jours). Jamais au-dessus du héros sur ordinateur.
- ![](../maquettes/landing/lp-00-install-mobile.png)

### 4.2 En-tête
- Logo (lien `/`), sur ordinateur : liens d'ancre « Comment ça marche », « Tarifs », « Recruteurs », « Aide » ; « CONNEXION » et bouton « S'INSCRIRE ».
- Collant en haut au défilement, avec ombre légère après 8 px. Sur mobile, pas de menu burger (2 actions suffisent).
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-01-nav-mobile.png) | ![](../maquettes/landing/lp-01-nav-ordinateur.png) |

### 4.3 Héros (`#accueil`)
- **Surtitre** : « DÉTECTEZ VOTRE AVENIR. »
- **Titre** : « Fini la recherche d'emploi en solo. Radar t'accompagne. » (« Radar » en menthe foncée).
- **Texte** : « Ton CV refait en PDF, les offres de Côte d'Ivoire qui te correspondent chaque jour et des candidatures prêtes en quelques minutes. »
- **Actions** : « Commencer gratuitement » (menthe → `/inscription`), « Visiter en démo » (secondaire → action du compte démo existante ; masqué si `DEMO_ACCOUNT_PASSWORD` absent). Sous les boutons : « Gratuit · sans carte · fonctionne sur tous les Android ».
- **Visuel** : conversation Radar (3 bulles) qui apparaissent en cascade (décalage 400 ms), à droite sur ordinateur, dessous sur mobile. HTML/CSS, pas d'image.
- Le titre est l'élément LCP : aucune animation d'opacité de départ sur lui (leçon du correctif PR #18).
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-02-hero-mobile.png) | ![](../maquettes/landing/lp-02-hero-ordinateur.png) |

### 4.4 Bandeau de confiance
- 4 arguments courts avec icône : « Pensé pour la Côte d'Ivoire », « Léger, même en 3G », « Offres vérifiées anti-arnaque », « Tes données restent à toi » (lien vers `/confidentialite`).
- 2 × 2 sur mobile, 4 colonnes sur ordinateur.
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-03-confiance-mobile.png) | ![](../maquettes/landing/lp-03-confiance-ordinateur.png) |

### 4.5 Comment ça marche (`#comment-ca-marche`)
- Titre « 3 étapes vers ton prochain emploi ». Cartes : 1 Dépose ton CV · 2 Radar le refait (« Rien n'est inventé ») · 3 Postule aux bonnes offres.
- Cartes en cascade à l'apparition (40 ms, `IntersectionObserver`, CSS seulement).
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-04-etapes-mobile.png) | ![](../maquettes/landing/lp-04-etapes-ordinateur.png) |

### 4.6 Fonctionnalités
- Titre « Un coach emploi dans ta poche ». 6 cartes : CV refait en PDF, Offres avec score sur 100, Lettre et message WhatsApp, Suivi des candidatures, Simulation d'entretien, Alerte arnaque.
- 1 colonne mobile, 3 colonnes ordinateur. Chaque carte peut mener à l'écran correspondant de la démo.
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-05-fonctions-mobile.png) | ![](../maquettes/landing/lp-05-fonctions-ordinateur.png) |

### 4.7 Avant / après
- Deux extraits de CV (Aya, fictive et présentée comme exemple) : avant 58/100, après 86/100, ajouts surlignés en menthe, mention « Surligné : reformulé à partir des réponses d'Aya ».
- Anneaux de score qui se remplissent à l'apparition.
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-06-avantapres-mobile.png) | ![](../maquettes/landing/lp-06-avantapres-ordinateur.png) |

### 4.8 Démo (`#demo`)
- Fond navy. « Visite JobRadar avec le compte d'Aya », texte, bouton menthe « Visiter en démo ». Section masquée si le compte démo n'est pas configuré.
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-07-demo-mobile.png) | ![](../maquettes/landing/lp-07-demo-ordinateur.png) |

### 4.9 Tarifs (`#tarifs`)
- « Gratuit pour commencer » ; 3 cartes lues dans `plans` (Gratuit, Pass 7 jours, Pass Mensuel « Le plus choisi »), opérateurs Wave / Orange Money / MTN MoMo / Moov Money en pastilles (texte, pas de logos officiels sans autorisation).
- Boutons : Gratuit → `/inscription` ; pass → `/inscription?pass=week|month` (après inscription, ouvre `/profil/abonnement` avec la formule présélectionnée).
- La section accepte n'importe quel nombre de formules (grille définitive non tranchée).
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-08-tarifs-mobile.png) | ![](../maquettes/landing/lp-08-tarifs-ordinateur.png) |

### 4.10 Témoignages
- 3 cartes (citation, initiales, métier, commune).
- **Avant l'ouverture** : textes d'exemple affichés **uniquement** hors production, avec la pastille « Exemple ». **En production** : section masquée tant que la table `testimonials` (texte, initiales, métier, ville, `consent_at`, `published`) n'a pas au moins 3 témoignages réels publiés avec accord écrit. Gestion dans le back-office (M10).
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-09-temoignages-mobile.png) | ![](../maquettes/landing/lp-09-temoignages-ordinateur.png) |

### 4.11 Recruteurs (`#recruteurs`)
- Carte navy : « Recrutez les bons profils, déjà préparés. », « Offres vérifiées, candidats triés par score, suivi des entretiens. », bouton « Publier une offre » → `/recruteurs`.
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-10-recruteurs-mobile.png) | ![](../maquettes/landing/lp-10-recruteurs-ordinateur.png) |

### 4.12 FAQ (`#faq`)
- Accordéon accessible (`<details>`/`<summary>` ou boutons `aria-expanded`), première question ouverte. Questions : C'est vraiment gratuit ? · Radar peut-il inventer des choses sur mon CV ? · Comment je paie un pass ? · D'où viennent les offres ? · Mes données sont-elles protégées ? · Ça marche sans beaucoup de data ? Réponses dans `content.ts`, lien « Toutes les questions » → `/aide`.
- Données structurées `FAQPage` (JSON-LD).
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-11-faq-mobile.png) | ![](../maquettes/landing/lp-11-faq-ordinateur.png) |

### 4.13 Appel final
- Surtitre « DÉTECTEZ VOTRE AVENIR. », « Ton prochain emploi commence ici », « Commencer gratuitement » + « Installer l'appli » (même logique que le bandeau ; masqué si déjà installé).
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-12-final-mobile.png) | ![](../maquettes/landing/lp-12-final-ordinateur.png) |

### 4.14 Pied de page
- Logo clair, slogan, « Abidjan, Côte d'Ivoire ». Colonnes Produit (Comment ça marche, Tarifs, Démo, Installer), Aide (FAQ, Reconnaître une arnaque, Contact), Légal (Confidentialité, CGU, Mentions légales). © année courante. Le lien « Voir la démo actuelle » (`/demo`) reste tant que le responsable n'a pas décidé de son sort.
- | Mobile | Ordinateur |
  | --- | --- |
  | ![](../maquettes/landing/lp-13-footer-mobile.png) | ![](../maquettes/landing/lp-13-footer-ordinateur.png) |

---

## 5. Comportements transverses

- **Utilisateur déjà connecté** : l'en-tête affiche « Mon espace » à la place de Connexion/S'inscrire ; les boutons « Commencer » mènent à `/accueil`.
- **Ancres** : défilement doux (désactivé avec `prefers-reduced-motion`), décalage de la hauteur de l'en-tête collant.
- **Animations** : 150 à 250 ms, `transform`/`opacity` seulement, aucune sur le titre du héros, toutes coupées avec `prefers-reduced-motion`.
- **Hors ligne** : la page est mise en cache par le service worker (comme aujourd'hui).
- **Mesure** : événements Vercel Analytics `cta_start`, `cta_demo`, `cta_pass`, `cta_recruiter`, `install_prompt`, sans donnée personnelle.

## 6. SEO et partage

- `title` : « JobRadar · Ton coach emploi en Côte d'Ivoire » ; `description` 150 caractères ; `lang="fr"`, `hreflang fr-CI`.
- Image Open Graph 1200 × 630 générée (`app/opengraph-image.tsx`) : logo, slogan, conversation Radar. Bel aperçu dans WhatsApp.
- JSON-LD `Organization` (sans coordonnées inventées : celles de `lib/legal.ts`), `WebSite`, `FAQPage`.
- `sitemap.xml` et `robots.txt` (exclure `/admin`, `/kit`, `/api`).

## 7. Performance et accessibilité

- JS du premier chargement < 200 Ko (budget `CLAUDE.md`), viser < 120 Ko. Aucune librairie d'animation sur cette page.
- Pas d'image matricielle au-dessus de la ligne de flottaison ; icônes en SVG inline ou lucide.
- Lighthouse mobile (3G simulée) : Performance ≥ 90, Accessibilité 100, Bonnes pratiques 100, SEO 100 (la page actuelle est à 95 : ne pas régresser).
- CLS < 0,05 ; LCP < 2,5 s ; contraste AA ; navigation clavier complète ; accordéon et bandeau annoncés aux lecteurs d'écran.

## 8. Critères de fin

- [ ] Chaque section ressemble à sa maquette à 390 px et à 1440 px (captures réelles jointes à la PR à côté des maquettes).
- [ ] Tous les textes viennent de `lib/landing/content.ts`, les prix de `plans`.
- [ ] Témoignages masqués en production tant qu'il n'y a pas 3 témoignages réels publiés ; pastille « Exemple » hors production.
- [ ] Boutons démo masqués si le compte démo n'est pas configuré.
- [ ] Utilisateur connecté → « Mon espace ».
- [ ] Tests Playwright 390 × 844 : pas de défilement horizontal, cibles ≥ 44 px, ancres, accordéon au clavier, `prefers-reduced-motion`.
- [ ] Lighthouse mobile atteint les seuils du §7 sur l'aperçu Vercel.
- [ ] `docs/PROGRESS.md` mis à jour.
