# Déploiement direct Vercel

## Flux actuel

- Vercel est relié directement au dépôt GitLab.
- Chaque push sur la branche de production configurée dans Vercel déclenche un déploiement Vercel.
- Vercel construit et publie directement la version de production.
- GitLab CI est désactivé : il n’y a ni contrôle de compilation, ni scan de sécurité, ni image Docker, ni staging, ni vérification de disponibilité, ni rollback GitLab.

Ce choix permet de publier rapidement pendant le MVP. Les contrôles pourront être réintroduits plus tard, sans créer un second déploiement concurrent avec Vercel.

## À réintroduire plus tard

Avant une mise en production stabilisée, recréer un fichier `.gitlab-ci.yml` qui ajoute les contrôles suivants avant le déploiement :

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
| Production | `deployer_production` | Déployer `main`, manuellement si une validation humaine est souhaitée. |
| Vérification production | `verifier_production` | Interroger l’endpoint de santé de production après déploiement. |
| Retour arrière | `rollback_production` | Restaurer un déploiement Vercel depuis GitLab. |

L’ordre des étapes devra être le suivant :

```text
validation → test → build → security → deploy → verify → rollback
```

`analyse_images` dépend de `construire_images`. La phase `build` doit impérativement précéder la phase `security`, sinon GitLab rejette la configuration avant de lancer la pipeline.

La réintroduction de Trivy devra inclure la mise à jour des dépendances vulnérables, notamment `Microsoft.OpenApi 2.0.0`, actuellement signalé par la compilation de l’API.

## Variables GitLab

Le flux actuel n’utilise aucune variable GitLab. Les variables `VERCEL_TOKEN`, `VERCEL_PROJECT_NAME` et `VERCEL_SCOPE` peuvent être supprimées dans **Settings > CI/CD > Variables** : Vercel s’authentifie directement grâce à son intégration Git.

Les variables suivantes seront nécessaires si une CI GitLab est réintroduite :

| Variable | Usage |
| --- | --- |
| `VERCEL_TOKEN` | Déploiement Vercel depuis GitLab, si ce chemin est retenu. |
| `VERCEL_PROJECT_NAME` | Projet Vercel ciblé par une CI GitLab. |
| `VERCEL_SCOPE` | Équipe ou compte Vercel ciblé par une CI GitLab, si nécessaire. |
| `STAGING_HEALTHCHECK_URL` | Vérification de disponibilité du staging. |
| `PRODUCTION_HEALTHCHECK_URL` | Vérification de disponibilité de la production. |
| `VERCEL_ROLLBACK_DEPLOYMENT_URL` | Cible facultative d’un retour arrière Vercel. |
| `CI_REGISTRY_USER` et `CI_REGISTRY_PASSWORD` | Publication des images Docker dans le registre GitLab. |

Les secrets applicatifs de Vercel et de la base de données restent configurés dans Vercel ou dans le gestionnaire de secrets de l’hébergeur, pas dans le dépôt.

## Retour arrière

En cas de problème, utiliser le menu `...` du déploiement concerné dans Vercel puis choisir `Redeploy` ou le déploiement précédent.
