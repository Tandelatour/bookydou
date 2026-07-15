# Consignes Codex

Ce fichier definit les regles a appliquer par defaut pour toute intervention de Codex dans ce depot.

## Regles de travail

- Ne pas depasser 350 lignes pour une classe sauf necessite reelle.
- Si une classe doit depasser 350 lignes, prevenir avant la modification et expliquer pourquoi la decomposition n'est pas raisonnable.
- Utiliser des noms explicites et en francais pour les variables, fonctions, methodes, classes, composants et fichiers quand le contexte le permet.
- Eviter les abreviations non evidentes. Exceptions acceptees : `Id`, `URL`, `API`, `DTO`, `HTML`, `CSS`.
- Favoriser des methodes courtes avec une responsabilite claire.
- Si une nouvelle demande entre en conflit avec ces regles ou avec le code existant, expliquer le compromis avant de continuer.
- Si une regle ne peut pas etre appliquee proprement pour des raisons techniques ou de compatibilite, le signaler explicitement.

## Assets graphiques

- Ne jamais modifier, reecrire, optimiser, remplacer ou regenerer un fichier SVG sans demande explicite et precise de l'utilisateur.
- Les SVG de logo Bookydou sont consideres comme des assets source sensibles.
- Meme si l'utilisateur demande une modification d'un SVG, reposer une question de confirmation avant toute modification du fichier SVG.
- La confirmation doit nommer le fichier SVG concerne et resumer exactement le changement prevu.
- Si une modification visuelle semble necessaire, proposer d'abord le changement et attendre une validation claire.
- Changer l'usage d'un SVG dans le code est autorise seulement si le SVG lui-meme n'est pas modifie.

## Portee

- Ces regles s'appliquent a l'API, au client et a la documentation.
- En cas de doute, respecter ces consignes par defaut sans demander a l'utilisateur de les repeter.
