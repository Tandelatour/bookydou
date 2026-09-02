# Déploiement GitLab vers Vercel

## Flux actuel

- Chaque push sur la branche `main` déclenche automatiquement le job `deployer_production`.
- Le job transmet le projet à Vercel, qui construit et publie la version de production.
- Aucun contrôle de compilation, scan de sécurité, construction d’image Docker, staging, vérification de disponibilité ou rollback automatique n’est exécuté pour le moment.

Ce choix permet de publier rapidement pendant le MVP. Les contrôles pourront être réintroduits lorsque l’automatisation de livraison sera reprise.

## À réintroduire plus tard

Le flux actuel est volontairement minimal. Avant une mise en production stabilisée, rétablir les contrôles suivants dans `.gitlab-ci.yml` :

| Phase | Job | Rôle |
| --- | --- | --- |
| Validation | `verifier_client` | Installer les dépendances avec `yarn install --frozen-lockfile`, puis exécuter `yarn lint` et `yarn build` dans `bookydou-client`. |
| Validation | `verifier_api` | Restaurer puis compiler `bookydou-api/Bookydou.Api.csproj` en configuration `Release`. |
| Sécurité du code | `secret_detection` | Détecter les secrets publiés par erreur avec le modèle GitLab `Security/Secret-Detection.gitlab-ci.yml`. |
| Sécurité du code | `semgrep-sast` | Analyser les failles potentielles avec le modèle GitLab `Security/SAST.gitlab-ci.yml`. |
| Construction | `construire_images` | Construire et publier les images Docker du client et de l’API dans le registre GitLab. |
| Sécurité des images | `analyse_images` | Analyser les images avec Trivy et bloquer les vulnérabilités `HIGH` ou `CRITICAL` corrigibles. |
| Staging | `deployer_staging` | Déployer la branche `dev` dans Vercel. |
| Vérification staging | `verifier_staging` | Interroger l’endpoint de santé du staging après déploiement. |
| Production | `deployer_production` | Déployer `main`, d’abord manuellement si une validation humaine est souhaitée. |
| Vérification production | `verifier_production` | Interroger l’endpoint de santé de production après déploiement. |
| Retour arrière | `rollback_production` | Restaurer un déploiement Vercel depuis GitLab. |

L’ordre des étapes devra être le suivant :

```text
validation → test → build → security → deploy → verify → rollback
```

`analyse_images` dépend de `construire_images`. La phase `build` doit donc impérativement précéder la phase `security`, sinon GitLab rejette la configuration avant de lancer la pipeline.

La réintroduction de Trivy devra aussi inclure la mise à jour des dépendances vulnérables, notamment `Microsoft.OpenApi 2.0.0`, actuellement signalé par la compilation de l’API.

## Variables GitLab à configurer

À créer dans **Settings > CI/CD > Variables**, jamais dans le dépôt :

| Variable | Environnement | Protection |
| --- | --- | --- |
| `VERCEL_TOKEN` | production | masquée, protégée |
| `VERCEL_SCOPE` | production | masquée, protégée |
| `VERCEL_PROJECT_NAME` | production | protégée |
| `PRODUCTION_URL` | production | protégée |

Les variables supplémentaires ci-dessous seront nécessaires lors du rétablissement du flux complet :

| Variable | Usage |
| --- | --- |
| `STAGING_HEALTHCHECK_URL` | Vérification de disponibilité du staging. |
| `PRODUCTION_HEALTHCHECK_URL` | Vérification de disponibilité de la production. |
| `VERCEL_ROLLBACK_DEPLOYMENT_URL` | Cible facultative d’un retour arrière Vercel. |
| `CI_REGISTRY_USER` et `CI_REGISTRY_PASSWORD` | Publication des images Docker dans le registre GitLab. |

La version utilisée par la CI est `vercel@59.11.2`. Elle est épinglée dans `.gitlab-ci.yml` et doit être mise à jour volontairement après vérification de compatibilité.

Les secrets applicatifs de Vercel et de la base de données restent configurés dans Vercel ou dans le gestionnaire de secrets de l’hébergeur, pas dans les journaux CI.

## Retour arrière

En cas de problème, utiliser le menu `...` du déploiement concerné dans Vercel puis choisir `Redeploy` ou le déploiement précédent. Le rollback GitLab n’est pas actif dans le flux actuel.
