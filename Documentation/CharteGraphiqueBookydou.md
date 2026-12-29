# Charte Graphique Bookydou

Source d’intention historique : `Bookydou - Charte Graphique.docx`.

La présente page est la référence opérationnelle du projet. En cas d’écart, les variables définies dans `bookydou-client/src/styles/index.css` font foi pour l’interface publiée.

## Objectif

Cette page regroupe les spécifications visuelles de Bookydou pour servir de référence lors de la création ou de la mise à jour de l’interface.

## Identité visuelle

### Logo

Le logo Bookydou est composé de :

- un fond principal jaune-vert
- quatre formes verticales evoquant des livres
- le mot-symbole `BookyDou`

### Police du logo

La police du mot-symbole `BookyDou` est:

- `Afacad`
- poids `400`

La police est fournie dans le client via:

- `bookydou-client/public/fonts/Afacad-Regular.woff2`
- licence : `OFL-1.1`

Attention: `Marcellus` et `EB Garamond` sont des polices d'interface, pas la police du logo.

### Couleurs du logo

| Élément | Couleur |
| --- | --- |
| Fond du logo | `#CFCF5A` |
| Premier livre | `#F3F4E8` |
| Deuxieme livre | `#052022` |
| Troisieme livre | `#587A33` |
| Quatrieme livre | `#FFFFFF` |
| Texte / lien normal | `#000000` |
| Texte / lien au survol | `#FFFFFF` |

## Palette générale

| Usage | Couleur |
| --- | --- |
| Fond principal | `#F8F8F0` |
| Fond haut de page | `#FBF8EE` |
| Fond bas de page | `#EEF0DF` |
| Navigation et en-tête | `#CFCF5A` |
| Action principale | `#587A33` |
| Vert d’accent | `#6F9B4E` |
| Texte principal | `#163B45` |

### Palette sur téléphone

Sur téléphone, l’en-tête est crème et le jaune-vert est réservé au logo et aux petits accents.

| Usage | Couleur |
| --- | --- |
| Fond et en-tête | `#F8F8F0` |
| Surface | `#FFFFFF` |
| Action principale | `#526D3E` |
| Sélection et élément actif | `#E3E9D8` |
| Texte principal | `#26392D` |

## Typographie

Ces polices concernent l'interface, pas le mot-symbole du logo.

### Titres

- Police: `'EB Garamond', serif`
- Poids mentionne dans la charte: `400`

Tailles historiques recommandées :

| Niveau | Taille |
| --- | --- |
| `h1` | `80px` |
| `h2` | `64px` |
| `h3` | `56px` |
| `h4` | `40px` |

### Corps de texte

- Police: `'Marcellus', serif`

## Intentions de style

La charte évoque une identité :

- littéraire
- élégante
- chaleureuse
- simple à lire

Le melange du fond clair, du vert naturel et du jaune-vert donne une ambiance de bibliothèque douce, lumineuse et accessible.

## Règles UI recommandées

### Header

- utiliser `#CFCF5A` comme couleur principale de bannière sur ordinateur ; sur téléphone, l’en-tête est crème (`#F8F8F0`)
- garder un contraste fort pour le logo et les actions principales
- éviter les effets trop sombres ou trop modernes qui cassent l’esprit éditorial

### Boutons et liens

- les liens conservent la couleur du contexte ; leur état interactif doit rester perceptible sans perdre le contraste
- boutons principaux de préférence en vert `#587A33`
- boutons secondaires sur fond clair avec contour discret

### Cartes et surfaces

- privilégier des fonds très clairs proches de `#F8F8F0` ou `#F3F4E8`
- ombres légères uniquement
- coins arrondis doux, sans effet trop agressif

## Référence d’implémentation

### Principes

- L’interface est éditoriale, calme et lisible : le contenu et les couvertures de livres restent prioritaires.
- Les surfaces sont claires et peu nombreuses. Une carte doit répondre à un besoin fonctionnel, pas seulement décorer.
- Le vert porte l’action, le jaune-vert identifie l’application et les tons parchemin apportent la chaleur.
- Les effets sont discrets : ombres légères, coins arrondis et animations courtes.

### Jetons de couleur

Utiliser les variables CSS existantes plutôt que répéter des valeurs hexadécimales dans les composants.

| Rôle | Variable | Valeur claire |
| --- | --- | --- |
| Fond de page | `--page-bg` | `#F8F8F0` |
| Surface forte | `--surface-strong` | `#F3F4E8` |
| Texte | `--ink` | `#163B45` |
| Texte secondaire | `--muted` | `#676753` |
| Action principale | `--green-action` | `#587A33` |
| Accent | `--green` | `#6F9B4E` |
| Accent profond | `--green-deep` | `#3F6538` |
| Or d’accent | `--gold` | `#D8B83F` |
| Navigation | `--nav-bg` | `#CFCF5A` |
| Focus accessible | `--focus-ring` | `#C94747` |

En thème sombre, les variables changent automatiquement. Les valeurs principales sont : fond `#101918`, surface `#1B302A`, texte `#F3F1DF`, accent vert `#A6CF7D` et action dorée `#D8B83F`.

### Typographie d’interface

| Usage | Police | Règle |
| --- | --- | --- |
| Titres | `EB Garamond` | Poids 400, hiérarchie par la taille et l’espace |
| Corps | `Marcellus` | Texte courant, libellés et contenus de lecture |
| Commandes compactes | `Afacad` | Navigation, boutons, menus et libellés courts |
| Logo | `Afacad` | Réservée au mot-symbole BookyDou |

- Éviter les majuscules prolongées, les graisses excessives et les tailles fixes qui nuisent à la lecture sur téléphone.
- Les titres doivent rester concis ; le texte explicatif doit utiliser une taille de lecture confortable.
- Ne pas employer `Afacad` comme police de paragraphe long.

### Espacements, rayons et ombres

| Élément | Règle |
| --- | --- |
| Espacement interne courant | Utiliser les espacements Mantine `sm`, `md`, `lg` ou leurs équivalents CSS cohérents |
| Carte | Rayon `--radius-card` (`0.875rem`) |
| Panneau | Rayon `--radius-panel` (`1rem`) |
| Action arrondie | Rayon `--radius-pill` (`999px`) |
| Ombre | `--shadow-soft` ou `--shadow-card` uniquement si elle apporte une séparation utile |

### Composants

**Boutons**

- L’action principale utilise `--green-action` avec un texte contrasté.
- L’action secondaire reste discrète : fond clair ou transparent, contour léger.
- Une action destructive utilise le rouge du système Mantine et doit être explicite.
- Un bouton ne doit pas être le seul moyen de comprendre une information importante.

**Cartes, tableaux et formulaires**

- Conserver un contraste net entre le fond et les champs saisissables.
- Regrouper les actions liées ; éviter les cadres imbriqués sans rôle fonctionnel.
- Les tableaux denses doivent proposer une lecture mobile simplifiée plutôt qu’un défilement horizontal subi.

**Icônes**

- Utiliser les icônes `lucide-react` déjà présentes dans le projet.
- Une icône seule nécessite un libellé accessible (`aria-label`).
- L’icône complète le texte ; elle ne le remplace que pour les actions universellement reconnaissables et correctement étiquetées.

### Règles par contexte d’affichage

| Contexte | Identification | Navigation |
| --- | --- | --- |
| PWA mobile | Application installée, mode autonome | Barre basse fixe, visible pendant le défilement ; le contenu réserve son espace inférieur |
| Navigateur mobile | Largeur mobile dans un navigateur | En-tête compact ; pas de barre basse persistante |
| Ordinateur | Largeur supérieure au seuil mobile | En-tête complet et pied de page visible |

Les trois contextes sont identifiés via l’attribut `data-mode-affichage` de la racine HTML. Ne pas contourner ce mécanisme avec une détection d’agent utilisateur.

### Images et médias

- Les images affichées au client sont des WebP redimensionnés, stockés dans `bookydou-client/public/imageSite`.
- Les JPG et PNG originaux sont conservés dans `bookydou-client/assets-sources/imageSite` et ne sont pas publiés.
- Préserver le cadrage, l’orientation EXIF et l’intention de l’image lors d’une conversion.
- Employer `loading="lazy"` pour les images hors zone visible et `decoding="async"` lorsque possible.
- Les logos SVG Bookydou sont des sources sensibles : ne jamais les modifier sans validation explicite.

### Accessibilité et mouvement

- Conserver un indicateur de focus visible fondé sur `--focus-ring` et `--focus-shadow`.
- Ne pas transmettre une information uniquement par la couleur.
- Respecter `prefers-reduced-motion` ; les animations ne doivent jamais empêcher une action.
- Garantir une cible tactile confortable pour les actions mobiles.

### Sources de référence technique

- Thème, couleurs et polices : `bookydou-client/src/styles/index.css`
- Structure générale : `bookydou-client/src/styles/main-view.css`
- Navigation PWA : `bookydou-client/src/styles/navigation.css`
- Assets publiés : `bookydou-client/public/imageSite`

## Checklist de revue visuelle

- Les couleurs utilisent-elles les jetons existants ?
- Le contenu reste-t-il lisible dans les thèmes clair et sombre ?
- Le mode PWA mobile laisse-t-il toujours le contenu accessible au-dessus de la barre basse ?
- Les actions importantes sont-elles compréhensibles sans dépendre uniquement d’une icône ou d’une couleur ?
- Les nouvelles images sont-elles converties, redimensionnées et chargées au bon moment ?

## Annexe : polices détectées dans le document historique

Les ressources incluses dans le document indiquent aussi la presence de ces polices:

- `Afacad`
- `EB Garamond`
- `Marcellus`
- `Caudex`

`Caudex` n’apparaît pas comme police principale dans le texte extrait. Elle n’est pas utilisée dans l’interface actuelle.

