# Guide de démarrage

Ce guide decrit les commandes utiles pour lancer l'API et le client en local.

## Prerequis

- SDK .NET 10 installe
- Node.js installe
- Yarn 1.22.22 disponible

## Structure du projet

- `bookydou-api` : API ASP.NET Core
- `bookydou-client` : client React + Vite + Mantine

## Installer les dependances

### API

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-api
dotnet restore
```

### Configurer les secrets locaux de l'API

Les identifiants sensibles de la base ne doivent pas etre commites dans le depot.
Pour l'API .NET, utiliser `User Secrets` en local.

Exemple :

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-api
dotnet user-secrets set "Database:Host" "..."
dotnet user-secrets set "Database:Port" "3306"
dotnet user-secrets set "Database:Name" "u288085659_bddbookydou"
dotnet user-secrets set "Database:Username" "..."
dotnet user-secrets set "Database:Password" "..."
dotnet user-secrets set "Database:ServerVersion" "11.4.2-mariadb"
dotnet user-secrets set "Administration:FirebaseUids:0" "UID_FIREBASE_DU_COMPTE_ADMINISTRATEUR"
```

Ces valeurs sont stockees hors du depot, uniquement sur la machine locale.

### Client avec Yarn

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-client
yarn install
```

## Lancer l'API

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-api
dotnet run --launch-profile http
```

API disponible sur :

```text
http://localhost:5168
```

Endpoint de vérification :

```http
GET http://localhost:5168/api/health
```

Vérification de la connexion à la base (répond 503 si la base est injoignable ; la cause n'est détaillée qu'en développement) :

```http
GET http://localhost:5168/api/health/database
```

## Lancer le client

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-client
yarn dev
```

Client disponible sur :

```text
http://localhost:5173
```

## Verifications utiles

### Build global .NET

```powershell
dotnet build C:\Users\tande\source\alpha-bookydou\Bookydou.slnx
```

### Migrations EF Core

Toute évolution du modèle de données doit être accompagnée d'une migration dédiée. Après sa création, elle doit être appliquée à la base avant de considérer la fonctionnalité comme disponible.

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-api
dotnet-ef migrations add NomDeLaMigration --project Bookydou.Api.csproj --startup-project Bookydou.Api.csproj
dotnet-ef database update --project Bookydou.Api.csproj --startup-project Bookydou.Api.csproj
```

Vérifier ensuite l'état des migrations :

```powershell
dotnet-ef migrations list --project Bookydou.Api.csproj --startup-project Bookydou.Api.csproj
```

### Tests de l'API

Les tests de `bookydou-api-tests` démarrent l'API en mémoire, avec une base SQLite temporaire à la place de MariaDB et un utilisateur fictif à la place de Firebase : aucune configuration ni connexion n'est nécessaire. Ils vérifient les droits des collections partagées (lecture, enrichissement, gestion), le statut lu / non lu propre à chaque membre, et que chaque changement du modèle de données a bien sa migration. Ils tournent aussi automatiquement dans la CI, à chaque push et pull request.

```powershell
cd C:\Users\tande\source\alpha-bookydou
dotnet test --solution Bookydou.slnx
```

Un dernier test applique toutes les migrations sur une vraie base MariaDB vide. Il est ignoré par défaut ; pour le lancer, définir la variable `BOOKYDOU_TESTS_MARIADB` avec la chaîne de connexion d'une base jetable (jamais celle de production : la base est supprimée à la fin du test).

### Build du client

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-client
yarn build
```

## Documentation complementaire

- [Index de la documentation](./README.md)
- [Specifications](./SPECS/README.md)

## Déployer sur le VPS OVH

Le client React et l'API ASP.NET Core sont construits en images Docker par GitHub Actions, puis démarrés sur le VPS derrière Caddy. L'API est exposée sous le préfixe `/api` sur le même domaine que le client.

La procédure, les variables hors dépôt et la mise en service DNS sont décrites dans la [spécification de déploiement VPS](./SPECS/SpecDeploiement.md). En production, les migrations sont appliquées automatiquement à chaque déploiement, juste après une sauvegarde de la base. Une migration doit donc rester compatible avec la version précédente du code, et toute migration destructive (suppression ou renommage de colonne ou de table) doit être validée explicitement avant d'être poussée sur `main`.

