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
GET http://localhost:5168/health
```

Vérification technique de la base en développement :

```http
GET http://localhost:5168/health/database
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

### Build du client

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-client
yarn build
```

## Documentation complementaire

- [Index de la documentation](./README.md)
- [Specifications](./SPECS/README.md)

## Deployer sur Vercel

Le dépôt contient deux services Vercel conteneurisés : le client React et l'API ASP.NET Core. La configuration est définie dans `vercel.json` et les fichiers `Dockerfile.vercel` des deux projets.

Dans les paramètres Vercel, le Framework Preset du projet doit être réglé sur `Services` pour que les deux services et leurs conteneurs soient construits.

L'API est exposée sous le préfixe `/api`. En production, le client utilise automatiquement `/api` sur le même domaine Vercel. En local, il utilise `http://localhost:5168/api`.

Configurer dans Vercel les variables suivantes, sans les committer :

```text
Database__Host
Database__Port
Database__Name
Database__Username
Database__Password
Database__ServerVersion
BooksProvider__ApiKey
ClientApp__BaseUrl
Cors__AllowedOrigins__0
Firebase__ProjectId
Administration__FirebaseUids__0
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_APP_ID
```

`Firebase__ProjectId` doit être l’identifiant du projet Firebase. Les variables `VITE_FIREBASE_*` proviennent de la configuration Web du même projet ; elles sont publiques par conception mais doivent correspondre exactement à ce projet. Activer dans Firebase Authentication les fournisseurs E-mail/mot de passe et Google, puis ajouter les domaines locaux et de production aux domaines autorisés. Les migrations doivent être appliquées avec `dotnet ef database update` sur la base de production, sans utiliser une commande de suppression ou de recréation de base.

Pour accéder à l’administration privée, renseigner `Administration__FirebaseUids__0` avec l’UID Firebase du compte autorisé. Pour plusieurs comptes, utiliser les indices suivants (`__1`, `__2`, etc.). Cette liste est contrôlée uniquement par l’API et ne doit pas être ajoutée au client.

