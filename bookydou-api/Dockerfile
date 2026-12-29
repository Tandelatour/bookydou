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

# Programme autonome qui applique les migrations EF Core manquantes au déploiement.
# Étape séparée : l'image de l'API n'attend pas sa construction.
FROM compilation AS compilation_migrations

# dotnet-ef 9 cible .NET 8 : il est lancé sur le runtime .NET 10 de l'image SDK.
ENV DOTNET_ROLL_FORWARD=Major
RUN dotnet tool install --global dotnet-ef --version 9.0.23
RUN /root/.dotnet/tools/dotnet-ef migrations bundle \
    --project bookydou-api/Bookydou.Api.csproj \
    --configuration Release \
    --runtime linux-x64 \
    --output /app/efbundle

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

# Image des migrations : l'API, le programme de migrations et les outils de sauvegarde.
# Elle est construite avec --target migrations et n'est jamais exposée sur le réseau.
FROM execution AS migrations

USER root

RUN apt-get update \
    && apt-get install --yes --no-install-recommends mariadb-client jq \
    && rm -rf /var/lib/apt/lists/*

COPY --from=compilation_migrations /app/efbundle /app/efbundle
COPY infrastructure/migrations/appliquer-migrations.sh /usr/local/bin/appliquer-migrations

# Retire d'éventuels retours chariot Windows, puis prépare le dossier des sauvegardes.
RUN sed -i 's/\r$//' /usr/local/bin/appliquer-migrations \
    && chmod 0755 /usr/local/bin/appliquer-migrations /app/efbundle \
    && mkdir -p /sauvegardes \
    && chown ${APP_UID}:${APP_UID} /sauvegardes

USER ${APP_UID}

ENTRYPOINT ["/usr/local/bin/appliquer-migrations"]
