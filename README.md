# Alpha Bookydou

Projet de développement pour reconstruire Bookydou avec :

- `bookydou-api` : backend C# ASP.NET Core Web API ;
- `bookydou-client` : frontend React avec Vite, Mantine et lucide-react ;
- `Documentation` : documentation projet, guide de démarrage et specifications.

## Documentation

- [Guide de démarrage](./Documentation/GuideDemarrage.md)
- [Index de la documentation](./Documentation/README.md)
- [Conventions de développement](./Documentation/Conventions.md)
- [Specifications](./Documentation/SPECS/README.md)

## Lancer l'API

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-api
dotnet run --launch-profile http
```

## Lancer le client

```powershell
cd C:\Users\tande\source\alpha-bookydou\bookydou-client
yarn install
yarn dev
```

URL par defaut :

```text
http://localhost:5173
```

## Vérifier

```powershell
dotnet build C:\Users\tande\source\alpha-bookydou\Bookydou.slnx
cd C:\Users\tande\source\alpha-bookydou\bookydou-client
yarn build
```

