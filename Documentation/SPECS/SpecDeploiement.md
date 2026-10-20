# Spécification de déploiement — Bookydou

## Objet et périmètre

Ce document conserve les décisions et les étapes de préparation du déploiement de production de Bookydou sur le VPS OVH. Il couvre la migration progressive depuis Vercel vers l'architecture suivante :

```text
GitLab CI/CD → Docker Compose → Caddy → Client React + API ASP.NET Core
                                      └→ MariaDB existante chez Hostinger
```

Un seul environnement est prévu à ce stade : la production. Aucun changement de schéma, réinitialisation, suppression ou autre opération destructive ne doit être effectué sur la base MariaDB existante sans validation explicite.

## État de départ vérifié dans le dépôt

- L'API est une application ASP.NET Core ciblant `.NET 10`.
- Le client est une application React 19, TypeScript 7 et Vite 8, gérée avec Yarn 1.22.22.
- L'API utilise EF Core et Pomelo pour MariaDB ; la version attendue du serveur est `11.4.2-mariadb`.
- Les Dockerfiles, fichiers Docker Compose, Caddyfile et pipeline GitLab sont préparés localement. Ils ne sont pas encore installés sur le VPS.
- Les fichiers suivis `appsettings.json` et `appsettings.Development.json` ne contiennent pas de valeur secrète renseignée.
- Un fichier `.env` local du client est présent et correctement ignoré par Git. Son contenu n'est pas audité ni recopié.
- Deux fichiers de tests client existent. La configuration Vitest est préparée dans Vite, mais les dépendances et la commande `yarn test` ne sont pas encore ajoutées à cause du blocage d'intégrité Yarn. Aucun projet de tests .NET n'existe.

## Audit Vercel

L'audit porte sur les fichiers présents dans le dépôt. Il ne peut pas voir la configuration stockée uniquement dans le tableau de bord Vercel.

- Aucun fichier `vercel.json` n'est présent ou suivi par Git.
- Aucun dossier `.vercel` n'est présent.
- Aucune fonction serverless, règle Vercel de redirection, de réécriture, de route ou d'en-tête n'est définie dans le code versionné.
- Aucune variable ou référence `VERCEL_*` n'est utilisée par le code versionné.

La configuration éventuelle de Vercel doit être relevée dans son tableau de bord avant la bascule : domaine, variables d'environnement, domaine de prévisualisation, règles de redirection et paramètres de build. Le projet Vercel ne doit pas être supprimé avant la recette fonctionnelle complète sur OVH et une période de retour arrière validée.

## Variables d'environnement réellement utilisées

### Client React

| Variable | Moment de lecture | Valeur de production cible | Rôle |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Build de l'image du client | `/api` | Préfixe des appels vers l'API, sur le même domaine que le site. |

Vite injecte cette variable lors du build : elle ne peut pas être modifiée après la construction de l'image. La valeur `/api` évite de publier une URL d'API distincte et permet aux cookies d'authentification de rester sur le même domaine.

### API ASP.NET Core

| Variable | Rôle |
| --- | --- |
| `ASPNETCORE_ENVIRONMENT=Production` | Active la configuration de production. |
| `ASPNETCORE_URLS=http://+:8080` | Fait écouter l'API sur son port Docker interne. |
| `Database__Host`, `Database__Port`, `Database__Name`, `Database__Username`, `Database__Password`, `Database__ServerVersion` | Connexion MariaDB Hostinger. |
| `BooksProvider__ApiKey` | Clé éventuelle du fournisseur de livres. |
| `Authentication__Google__ClientId`, `Authentication__Google__ClientSecret` | Connexion Google, si activée. |
| `Authentication__Microsoft__ClientId`, `Authentication__Microsoft__ClientSecret` | Connexion Microsoft, si activée. |
| `ClientApp__BaseUrl` | URL publique du client, utilisée après une connexion externe. |
| `Cors__AllowedOrigins__0` | Origine autorisée si une requête inter-origine devient nécessaire. |

Les secrets seront conservés uniquement sur le VPS dans `/opt/webapp/bookydou/config/`, avec des permissions restreintes, jamais dans Git, les images Docker ou les journaux CI.

## Architecture de production cible

Le réseau Docker externe `web` relie les projets sans publier de port applicatif sur le VPS.

```text
Navigateur
    │ HTTPS : 443
    ▼
Caddy partagé (infrastructure)
    ├── /api/*                  → bookydou-api:8080
    ├── /signin-google          → bookydou-api:8080
    ├── /signin-microsoft       → bookydou-api:8080
    └── toutes les autres URLs  → bookydou-client:80
                                      │
                                      └── MariaDB Hostinger via TLS si disponible
```

Le client est servi par Nginx dans son propre conteneur. Caddy reste le seul service à publier les ports `80` et `443`. L'API, le client et MariaDB ne publient aucun port vers Internet.

Le premier domaine retenu est `bookydou.com`. Avant le démarrage de Caddy en production, son enregistrement DNS `A` doit viser `51.68.220.168`. Caddy obtiendra alors automatiquement le certificat TLS. `www.bookydou.com` n'est volontairement pas activé dans le premier Caddyfile : il pourra être ajouté avec une redirection vers le domaine racine après création de son enregistrement DNS.

Au 20 octobre 2026, `bookydou.com` résout encore vers l'infrastructure Vercel. Cet état est attendu : aucun changement DNS ne doit être effectué avant la validation du déploiement OVH.

Le routage `/api/*` devra retirer le préfixe `/api` avant de transmettre la requête à l'API, car les routes actuelles de l'application commencent à la racine, par exemple `/auth`, `/livres` et `/health`.

Les routes `/signin-google` et `/signin-microsoft` sont nécessaires aux retours OAuth. Elles devront être enregistrées chez les fournisseurs avec l'URL HTTPS définitive du domaine Bookydou. L'API devra aussi traiter les en-têtes transmis par Caddy afin de reconnaître correctement HTTPS derrière le reverse proxy.

## État vérifié sur le VPS

Audit réalisé le 20 octobre 2026, sans modification du VPS :

- Docker est accessible par l'utilisateur `ubuntu` et le réseau Docker externe `web` existe.
- Le conteneur Caddy `infrastructure-caddy-1` est démarré et seul connecté au réseau `web`.
- Caddy publie les ports `80` et `443`, mais son Caddyfile actuel ne déclare que `:80` et sert la page statique de test montée depuis `/opt/webapp/infrastructure/caddy/site`.
- Le port `443` n'est donc pas encore utilisé par une configuration HTTPS, ce qui est normal avant la bascule de Bookydou.
- Les dossiers `/opt/webapp/bookydou/` et `/opt/webapp/bookydou/config/` existent et sont vides.
- La configuration Caddy actuelle et ses volumes doivent être conservés jusqu'au déploiement des conteneurs Bookydou. Le Caddyfile de production sera appliqué après préparation de l'API et du client, jamais par écrasement aveugle du Compose existant.

## Fichiers à préparer dans le dépôt

| Fichier | Responsabilité |
| --- | --- |
| `bookydou-api/Dockerfile` | Compilation .NET 10 puis image d'exécution minimale de l'API. |
| `bookydou-client/Dockerfile` | Build Vite avec `VITE_API_BASE_URL=/api`, puis service statique Nginx. |
| `bookydou-client/nginx.conf` | Sert le client compilé et délègue les routes applicatives à React Router. |
| `.dockerignore` | Exclut notamment `.env`, Git, dépendances locales, sorties de build et journaux des contextes Docker. |
| `compose.yaml` | Décrit les services Bookydou et leur connexion au réseau externe `web`, sans secret. |
| `.gitlab-ci.yml` | Contrôles, construction des images, publication au registre GitLab et déploiement manuel. |
| `infrastructure/caddy/Caddyfile` | Routage HTTPS de `bookydou.com` vers le client, l'API et les retours OAuth. |
| `infrastructure/caddy/compose.yaml` | Modèle de service Caddy partagé, relié au réseau Docker externe `web`. |
| `Documentation/SPECS/SpecDeploiement.md` | Présente spécification, état de migration et procédure de bascule. |

Les fichiers Caddy présents sur le VPS ont été vérifiés. Ils diffèrent volontairement du modèle local sur le nom du projet, l'image et les volumes existants. Ils ne doivent donc pas être remplacés par copie : le prochain intervenant doit fusionner le routage Bookydou dans la configuration réellement présente, en conservant les volumes, le montage `site` et `no-new-privileges`.

## Configuration hors dépôt sur le VPS

Le fichier `/opt/webapp/bookydou/config/appsettings.Production.json` contiendra la configuration de production, notamment les paramètres MariaDB et OAuth. Il sera monté en lecture seule dans le conteneur API sous le nom `appsettings.Production.json`.

Exemple de structure, sans valeur secrète :

```json
{
  "Database": {
    "Host": "hôte-applicatif-hostinger",
    "Port": 3306,
    "Name": "nom-base-confirmé",
    "Username": "utilisateur-applicatif",
    "Password": "à-conserver-hors-du-dépôt",
    "ServerVersion": "11.4.2-mariadb"
  },
  "ClientApp": {
    "BaseUrl": "https://domaine-bookydou"
  },
  "Cors": {
    "AllowedOrigins": ["https://domaine-bookydou"]
  }
}
```

Le vrai hôte applicatif, le vrai nom de base et les identifiants Hostinger doivent être confirmés avant la première connexion de l'API. L'URL d'administration Hostinger et `127.0.0.1` ne doivent pas être utilisés comme hôte de production sans cette confirmation.

## Pipeline GitLab CI/CD

Sur la branche `master`, le pipeline comportera les étapes suivantes :

1. `qualite` : lint du client et analyse/build de l'API.
2. `tests` : exécution des tests automatisés disponibles.
3. `images` : construction et publication des images API et client dans le GitLab Container Registry.
4. `deploiement_production` : étape manuelle, disponible seulement après la réussite des étapes précédentes.

Le déploiement manuel se connectera au VPS avec une clé SSH dédiée, téléchargera les images validées et exécutera Docker Compose. Il ne construira pas le code sur le VPS. Les variables GitLab nécessaires seront masquées et protégées, notamment la clé SSH, l'hôte, l'utilisateur et les identifiants de lecture du registre si celui-ci est privé.

Les deux fichiers de tests existants importent déjà Vitest, mais les dépendances associées et la commande Yarn sont absentes. Le pipeline les bloque donc volontairement plutôt que de contourner ce contrôle. L'installation des dépendances a été interrompue par une erreur d'intégrité Yarn sur `react-easy-crop`, dépendance déjà verrouillée ; cette erreur doit être résolue sans désactiver le contrôle d'intégrité avant d'activer réellement les tests front.

## Bascule depuis Vercel et retour arrière

1. Préparer les images et fichiers Docker en local, puis les envoyer dans le registre GitLab après contrôles réussis.
2. Vérifier en lecture seule l'état réel de Caddy et du réseau `web` sur le VPS.
3. Créer la configuration de production hors dépôt et démarrer Bookydou sous une URL technique ou un domaine non encore basculé.
4. Vérifier manuellement l'accueil, l'inscription, la connexion, les appels `/api`, les images et les retours OAuth, sans migration de base.
5. Modifier le DNS du domaine vers le VPS seulement après validation fonctionnelle.
6. Conserver Vercel inchangé durant la période de surveillance convenue.
7. Supprimer le projet ou les variables Vercel uniquement après validation explicite du bon fonctionnement sur OVH et confirmation qu'un retour arrière n'est plus nécessaire.

En cas de problème après le changement DNS, restaurer le routage DNS vers Vercel reste le mécanisme de retour arrière tant que le projet Vercel est conservé. Aucune donnée MariaDB ne doit être modifiée pour réaliser ce retour arrière.

## Informations encore nécessaires

- La configuration actuellement présente dans le tableau de bord Vercel, si elle existe hors du dépôt.
- L'hôte MariaDB accessible depuis le VPS, le nom de base à conserver et la disponibilité de TLS côté Hostinger.
- La confirmation que les redirections OAuth Google et Microsoft doivent être activées en production.

## Prochaine reprise

1. Vérifier l'intégrité officielle de `react-easy-crop@6.2.3`, puis réparer le verrouillage Yarn sans désactiver son contrôle d'intégrité.
2. Ajouter les dépendances Vitest déjà visées par les fichiers de tests et le script `yarn test`, puis exécuter les tests existants.
3. Corriger l'alerte de sécurité `Microsoft.OpenApi` avant d'activer le pipeline de production.
4. Pousser ces fichiers sur GitLab et créer les variables protégées : accès SSH de déploiement, hôte, utilisateur et accès au Container Registry.
5. Confirmer les secrets et paramètres MariaDB dans `appsettings.Production.json`, exclusivement sur le VPS.
6. Construire les images dans GitLab. Après accord explicite, copier le Compose Bookydou sur le VPS, démarrer les conteneurs, puis fusionner le Caddyfile Bookydou dans la configuration existante.
7. Vérifier l'application, les cookies et les retours OAuth, puis seulement basculer le DNS de `bookydou.com` depuis Vercel vers `51.68.220.168`.
8. Conserver Vercel pendant la période de validation convenue ; ne le supprimer qu'après validation explicite.
