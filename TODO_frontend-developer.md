# Développement Frontend - Genenzis Academy

## Contexte
* **Framework Cible :** Vanilla HTML/CSS/JS (avec possibilité d'intégrer React/Vue via CDN pour des composants spécifiques si nécessaire, mais l'architecture actuelle est basée sur des fichiers statiques).
* **Source des spécifications :** Analyse du code existant et des exigences de la tâche.
* **Budget de performances :** FCP < 1.8s, TTI < 3.9s, CLS < 0.1, Bundle initial < 200Ko.
* **Accessibilité :** Conformité WCAG 2.1 AA.

## Plan d'Implémentation

### 1. Architecture des Composants et Qualité
[ ] FE-PLAN-1.1 **Système de Composants (Vanilla JS / Web Components) :**
    *   **Portée :** Transformer les éléments répétitifs (cartes de formation, témoignages, boutons) en composants réutilisables ou fonctions de génération de DOM.
    *   **Composants :** `CourseCard`, `TestimonialCard`, `Button`, `Navigation`.
    *   **État :** Gestion d'état local simple pour la navigation (menu mobile) et les modales potentielles.
    *   **Responsif :** S'assurer que les composants s'adaptent naturellement via CSS Grid/Flexbox sans requérir de JavaScript lourd.

### 2. Design Responsif et Style
[ ] FE-PLAN-2.1 **Mise à niveau CSS Moderne :**
    *   **Portée :** Optimiser `css/style.css` (ou créer une architecture modulaire) en utilisant les variables CSS pour les tokens de design, CSS Grid, et la typographie fluide.
    *   **Composants :** Fichiers CSS globaux et layouts.
    *   **État :** N/A
    *   **Responsif :** Approche mobile-first, utilisation de `clamp()` pour la typographie, media queries pour 320px, 768px, 1024px, 1440px.

### 3. Accessibilité (WCAG 2.1 AA)
[ ] FE-PLAN-3.1 **Amélioration de l'Accessibilité :**
    *   **Portée :** Auditer et corriger la sémantique HTML, le contraste, et la navigation au clavier sur toutes les pages publiques et protégées.
    *   **Composants :** Navigation, formulaires (login/register, contact), boutons.
    *   **État :** Gestion du focus pour les modales et le menu mobile.
    *   **Responsif :** S'assurer que les cibles tactiles sont suffisamment grandes (min 44x44px) sur mobile.

### 4. Optimisation des Performances
[ ] FE-PLAN-4.1 **Optimisation du Chargement et des Ressources :**
    *   **Portée :** Améliorer les Core Web Vitals.
    *   **Composants :** Images, polices, scripts tiers.
    *   **État :** N/A
    *   **Responsif :** Attributs `srcset` pour les images responsives.

## Éléments d'Implémentation

### 1. Architecture des Composants et Qualité
[ ] FE-ITEM-1.1 **Refactorisation de la Navigation (Web Component / JS Class) :**
    *   **Props :** Liens (titre, url, actif).
    *   **État :** `isOpen` (boolean pour le menu mobile).
    *   **Accessibilité :** `aria-expanded`, gestion du focus à l'intérieur du menu ouvert, touche 'Escape' pour fermer.
    *   **Performances :** Code léger, pas de re-rendu complet de la page.

### 2. Design Responsif et Style
[ ] FE-ITEM-2.1 **Mise en place des Variables CSS et Typographie Fluide :**
    *   **Props :** N/A
    *   **État :** Prise en charge de `prefers-color-scheme` (Mode sombre optionnel).
    *   **Accessibilité :** Respecter `prefers-reduced-motion` pour les animations.
    *   **Performances :** Réduction de la taille du CSS en évitant les redondances.

### 3. Accessibilité (WCAG 2.1 AA)
[ ] FE-ITEM-3.1 **Amélioration des Formulaires (Login/Register/Contact) :**
    *   **Props :** N/A
    *   **État :** États de validation (valide, invalide, chargement).
    *   **Accessibilité :** Lier `<label>` aux `<input>` via `id`, utiliser `aria-invalid` et `aria-describedby` pour les erreurs.
    *   **Performances :** Validation côté client légère (HTML5 + JS simple) avant soumission.

### 4. Optimisation des Performances
[ ] FE-ITEM-4.1 **Optimisation des Images :**
    *   **Props :** N/A
    *   **État :** N/A
    *   **Accessibilité :** Attributs `alt` pertinents.
    *   **Performances :** Utiliser `loading="lazy"` sur les images non visibles au chargement initial. Ajouter `width` et `height` pour éviter le CLS.

## Modifications de Code Proposées

```diff
<<<<<<< SEARCH
<!-- Exemple de modification dans index.html (à appliquer) -->
=======
<!-- Diff pour l'optimisation des images et accessibilité dans index.html -->
>>>>>>> REPLACE
```
*(Note : Les modifications de code détaillées seront ajoutées dans les étapes suivantes après avoir validé le plan global)*

## Commandes

```bash
# Vérification locale basique
npm start
```

## Liste de Contrôle des Tâches d'Assurance Qualité

[ ] Tous les composants compilent sans erreurs TypeScript (N/A ici car Vanilla JS, mais validation JS effectuée)
[ ] Design responsif testé à 320px, 768px, 1024px, 1440px et 2560px
[ ] La navigation au clavier atteint tous les éléments interactifs
[ ] Le contraste des couleurs respecte les minimums WCAG AA vérifiés avec des outils
[ ] Les Core Web Vitals passent l'audit Lighthouse avec des scores supérieurs à 90
[ ] L'impact de la taille du bundle est mesuré et respecte le budget de performance
[ ] Tests multi-navigateurs terminés sur Chrome, Firefox, Safari et Edge
