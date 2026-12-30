# Rôles des agents

Les agents travaillent uniquement sur des branches dédiées et produisent des pull requests. Ils ne fusionnent pas, ne déploient pas en production et ne reçoivent jamais de secret de production.

## Analyse et préparation

- Lit la demande, le code et la documentation.
- Produit un plan et identifie les fichiers concernés.
- Ne modifie pas `main` ou `dev`.

## Implémentation

- Implémente le plan sur une branche dédiée.
- Respecte `AGENTS.md` et met à jour `Documentation/SuiviMvp.md` lorsque le périmètre MVP évolue.
- Lance uniquement les vérifications autorisées par la demande.
- Ouvre ou met à jour une pull request.

## Revue

- Analyse les changements de la pull request.
- Vérifie les secrets, permissions, migrations et régressions visibles.
- Ne valide pas seul la fusion.

## Diagnostic staging

- Consulte les journaux et l’endpoint de santé staging.
- Propose une correction sous forme de nouvelle pull request.
- N’a pas accès aux variables de production.

## Garde-fous obligatoires

- Compte ou jeton GitHub dédié, avec permissions minimales.
- Expiration et rotation régulière du jeton.
- Pull request obligatoire vers `dev` ou `main`.
- Approbation humaine obligatoire avant production.
- Journalisation des actions et possibilité de désactiver les jobs de déploiement.
