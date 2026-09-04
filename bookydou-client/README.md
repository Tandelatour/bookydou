# Bookydou Client

Client React/Vite de Bookydou. Le client doit migrer vers TypeScript et utiliser des composants `.tsx`.

## Stack

- React
- TypeScript
- Vite
- Mantine
- lucide-react
- Yarn

## Internationalisation

Les textes visibles doivent etre centralises dans le systeme i18n.

Langues ciblees :

- français
- anglais

## Commandes

```powershell
yarn install
yarn dev
yarn build
yarn lint
```

## Architecture

- `src/views` : ecrans applicatifs
- `src/components` : composants reutilisables
- `src/services` : initialisation et services techniques
- `src/modeles` : structures et definitions front
- `src/locales` : traductions
- `src/styles` : styles centralises

## Assets

Les assets de marque sont dans `public/imageSite` :

- `LogoBookydouFull.svg`
- `LogoBookydouBanner.svg`
- `LogoBookydouIcon.svg`
- `LogoBookydouIconNoText.svg`
- `image1_accueil.webp`
- `biblioIconBookydou.webp`

La banniere utilise le logo horizontal en SVG. Le favicon utilise l'icone carree sans texte en SVG avec fond jaune-vert. Le logo ne doit plus etre reference en PNG.

La police du mot-symbole BookyDou est `Afacad`, fournie via `public/fonts/Afacad-Regular.woff2`.

Les fichiers JPG et PNG source sont conservés dans `assets-sources/imageSite`. Le client publie uniquement leurs variantes WebP depuis `public/imageSite`.

