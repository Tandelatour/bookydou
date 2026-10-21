# Étape de compilation : l'image SDK ne sera pas livrée en production.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS compilation

WORKDIR /src

COPY bookydou-api/Bookydou.Api.csproj bookydou-api/
RUN dotnet restore bookydou-api/Bookydou.Api.csproj

COPY bookydou-api/ bookydou-api/
RUN dotnet publish bookydou-api/Bookydou.Api.csproj \
    --configuration Release \
    --no-restore \
    --output /app/publication

# Étape d'exécution : aucune source, dépendance de compilation ou configuration secrète.
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS execution

WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080

COPY --from=compilation /app/publication ./

# Le journal de recherche existant écrit dans /app/logs. Le répertoire est préparé
# pour l'utilisateur non privilégié fourni par l'image .NET.
RUN mkdir -p /app/logs && chown -R ${APP_UID}:${APP_UID} /app

USER ${APP_UID}

EXPOSE 8080

ENTRYPOINT ["dotnet", "Bookydou.Api.dll"]
