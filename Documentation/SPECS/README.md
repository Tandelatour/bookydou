# Bookydou - Specs

Ce dossier contient les specifications de refonte de Bookydou.

Bookydou est le nom du produit final. `alpha-bookydou` est seulement le nom du projet de développement.

## Sources fusionnees

- `bookdou` : premiere version métier autour des utilisateurs, livres, collections et recherche ISBN.
- `bookydou` : version la plus recente, prioritaire pour la refonte quand elle enrichit ou corrige `bookdou`.

## Ecarts importants releves dans `bookydou`

- ajout d'un modele `Edition` rattache aux livres ;
- ajout d'un modele `Auteur` avec relation plusieurs-a-plusieurs avec les livres ;
- ajout d'une note sur les livres ;
- actions de lecture plus riches dans les collections : marquer lu, marquer non lu, inverser l'etat, marquer toute une collection comme lue ;
- gestion de compte plus complete : déconnexion, modification du compte, changement de mot de passe, suppression logique du compte ;
- base existante de type MySQL/MariaDB au lieu du PostgreSQL historique de `bookdou`.

## Documents

- [01 - Vision métier](./01-vision-metier.md)
- [02 - Domaine métier](./02-domaine-metier.md)
- [03 - Contraintes techniques](./03-contraintes-techniques.md)
- [04 - MVP et mise en prod](./04-mvp-mise-en-prod.md)
- [05 - Sécurité 2026](./05-securite-2026.md)
- [Spécification de déploiement VPS](./SpecDeploiement.md)

## Règle de lecture

Ces specs decrivent ce que Bookydou doit faire, pas encore comment le code sera organise en detail. Les decisions techniques sont posees uniquement quand elles structurent fortement le projet.

