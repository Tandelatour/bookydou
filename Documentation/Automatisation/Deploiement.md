# Déploiement et sécurité GitLab

## Flux

- Une Merge Request déclenche les validations et les contrôles de sécurité.
- La branche `dev` déploie automatiquement un environnement staging après validation.
- La branche `main` déclenche un déploiement de production manuel.
- La production est vérifiée par `https://<domaine>/api/health` après déploiement.
- Le job manuel `rollback_production` restaure le dernier déploiement Vercel éligible.

Les branches `dev` et `main` doivent être protégées dans GitLab. Le compte utilisé par un agent ne doit disposer que du droit de créer une branche et une Merge Request. Il ne doit pas pouvoir pousser directement sur ces branches.

## Variables GitLab à configurer

À créer dans **Settings > CI/CD > Variables**, jamais dans le dépôt :

| Variable | Environnement | Protection |
| --- | --- | --- |
| `VERCEL_TOKEN` | staging et production | masquée, protégée |
| `VERCEL_SCOPE` | staging et production | masquée, protégée |
| `VERCEL_PROJECT_NAME` | staging et production | protégée |
| `STAGING_HEALTHCHECK_URL` | staging | protégée |
| `PRODUCTION_HEALTHCHECK_URL` | production | masquée, protégée |
| `PRODUCTION_URL` | production | protégée |
| `VERCEL_ROLLBACK_DEPLOYMENT_URL` | production, facultative | protégée |

La version utilisée par la CI est `vercel@59.11.2`. Elle est épinglée dans `.gitlab-ci.yml` et doit être mise à jour volontairement après vérification de compatibilité.

Les variables de production doivent être limitées à l’environnement GitLab `production`. Les secrets applicatifs de Vercel et de la base de données restent configurés dans Vercel ou dans le gestionnaire de secrets de l’hébergeur, pas dans les journaux CI.

## Registre et contrôles

Les images sont publiées dans le registre GitLab avec le SHA du commit. Trivy bloque le pipeline pour les vulnérabilités `HIGH` ou `CRITICAL` corrigibles. Les modèles GitLab activent également la détection de secrets, l’analyse SAST et l’analyse des dépendances. L’analyse d’images est exécutée par le job Trivy dédié après construction des images.

Si le runner ne permet pas Docker-in-Docker, il faut utiliser un runner GitLab dédié et durci ou remplacer la construction par un builder sans privilèges. Il ne faut pas activer un runner privilégié partagé pour un projet contenant des secrets de production.

## Rollback

Depuis GitLab, lancer manuellement `rollback_production`. Sans variable `VERCEL_ROLLBACK_DEPLOYMENT_URL`, Vercel restaure le déploiement précédent. Pour cibler un déploiement précis, renseigner son URL dans cette variable, puis lancer le job.

Après un rollback, vérifier `PRODUCTION_HEALTHCHECK_URL`, consulter les journaux Vercel et créer une Merge Request corrective. Vercel documente `vercel rollback` et `vercel promote` pour ces opérations de restauration et de promotion.
